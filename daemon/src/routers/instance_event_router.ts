import path from "path";

import fs from "fs-extra";
import RouterContext from "../entity/ctx";
import * as protocol from "../service/protocol";
import InstanceSubsystem from "../service/system_instance";

const MAX_LOG_SIZE = 512;
const MAX_PENDING_LOG_SIZE = 1024 * 1024;
const MAX_TOTAL_PENDING_LOG_SIZE = 16 * 1024 * 1024;
const MAX_CONCURRENT_LOG_WRITES = 8;
const LOG_FLUSH_INTERVAL_MS = 500;
const LOG_WRITE_WAIT_TIMEOUT_MS = 5000;
const MAX_FLUSH_ROUNDS = 8;
const LOG_TRUNCATE_NOTICE =
  "\n[XRAYMCSM] 输出过快，已丢弃部分旧日志，面板将继续保存最新日志。\n";
const LOG_WRITE_FAIL_NOTICE =
  "实例日志写入失败，已保留最新日志并将在后台重试，请检查磁盘空间和文件占用状态。";

const buffer = new Map<string, string>();
interface FlushTask {
  promise: Promise<void>;
  resolve: () => void;
}
const writingInstances = new Map<string, FlushTask>();
const flushQueue: string[] = [];
const lastWriteErrorAt = new Map<string, number>();
let totalPendingLogSize = 0;
let activeLogWrites = 0;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function copyTail(text: string, maxLength: number) {
  let start = Math.max(0, text.length - maxLength);
  const firstCodeUnit = text.charCodeAt(start);
  const previousCodeUnit = text.charCodeAt(start - 1);
  if (
    start > 0 &&
    firstCodeUnit >= 0xdc00 &&
    firstCodeUnit <= 0xdfff &&
    previousCodeUnit >= 0xd800 &&
    previousCodeUnit <= 0xdbff
  ) {
    start += 1;
  }

  const chunks: string[] = [];
  for (let offset = start; offset < text.length; offset += 8192) {
    chunks.push(text.slice(offset, Math.min(text.length, offset + 8192)));
  }
  return chunks.join("");
}

function limitPendingLog(text: string) {
  if (text.length <= MAX_PENDING_LOG_SIZE) return text;
  const keepSize = Math.max(0, MAX_PENDING_LOG_SIZE - LOG_TRUNCATE_NOTICE.length);
  return LOG_TRUNCATE_NOTICE + copyTail(text, keepSize);
}

function storePendingLog(instanceUuid: string, text: string, moveToNewest = false) {
  const previous = buffer.get(instanceUuid);
  if (previous) totalPendingLogSize -= previous.length;

  if (!text) {
    buffer.delete(instanceUuid);
    return;
  }

  if (moveToNewest) buffer.delete(instanceUuid);
  buffer.set(instanceUuid, text);
  totalPendingLogSize += text.length;
}

function enforcePendingLogLimit() {
  while (totalPendingLogSize > MAX_TOTAL_PENDING_LOG_SIZE) {
    const oldest = buffer.entries().next().value as [string, string] | undefined;
    if (!oldest) return;

    const [instanceUuid, text] = oldest;
    const targetLength = text.length - (totalPendingLogSize - MAX_TOTAL_PENDING_LOG_SIZE);
    if (targetLength <= LOG_TRUNCATE_NOTICE.length) {
      storePendingLog(instanceUuid, "");
      continue;
    }

    storePendingLog(
      instanceUuid,
      LOG_TRUNCATE_NOTICE + copyTail(text, targetLength - LOG_TRUNCATE_NOTICE.length)
    );
  }
}

function appendPendingLog(instanceUuid: string, text: string) {
  const current = buffer.get(instanceUuid) ?? "";
  let next: string;

  // An oversized incoming chunk already contains the newest output. Trim it
  // directly instead of first allocating current + the entire chunk.
  if (text.length >= MAX_PENDING_LOG_SIZE) {
    next = LOG_TRUNCATE_NOTICE + copyTail(text, MAX_PENDING_LOG_SIZE - LOG_TRUNCATE_NOTICE.length);
  } else {
    const combined = current + text;
    next = limitPendingLog(combined);
  }

  storePendingLog(instanceUuid, next, true);
  enforcePendingLogLimit();
}

function restorePendingLog(instanceUuid: string, text: string) {
  const combined = text + (buffer.get(instanceUuid) ?? "");
  storePendingLog(instanceUuid, limitPendingLog(combined), true);
  enforcePendingLogLimit();
}

function reportWriteError(instanceUuid: string) {
  const now = Date.now();
  const lastReportAt = lastWriteErrorAt.get(instanceUuid) ?? 0;
  if (now - lastReportAt < 30 * 1000) return;
  lastWriteErrorAt.set(instanceUuid, now);
  InstanceSubsystem.getInstance(instanceUuid)?.println("ERROR", LOG_WRITE_FAIL_NOTICE);
}

async function appendLogFile(instanceUuid: string, text: string) {
  const logFilePath = path.join(InstanceSubsystem.LOG_DIR, `${instanceUuid}.log`);
  await fs.ensureDir(InstanceSubsystem.LOG_DIR);

  try {
    const fileInfo = await fs.stat(logFilePath);
    if (fileInfo && fileInfo.size > 1024 * MAX_LOG_SIZE) await fs.remove(logFilePath);
  } catch (err: any) {}

  await fs.writeFile(logFilePath, text, { encoding: "utf-8", flag: "a" });
  lastWriteErrorAt.delete(instanceUuid);
  InstanceSubsystem.getInstance(instanceUuid)?.markLogFlushed();
}

async function drainInstanceLog(instanceUuid: string) {
  for (let i = 0; i < MAX_FLUSH_ROUNDS; i++) {
    const text = buffer.get(instanceUuid);
    if (!text) return;

    storePendingLog(instanceUuid, "");

    try {
      await appendLogFile(instanceUuid, text);
    } catch (err: any) {
      restorePendingLog(instanceUuid, text);
      reportWriteError(instanceUuid);
      return;
    }
  }
}

function startQueuedLogWrites() {
  while (activeLogWrites < MAX_CONCURRENT_LOG_WRITES && flushQueue.length > 0) {
    const instanceUuid = flushQueue.shift() as string;
    const task = writingInstances.get(instanceUuid);
    if (!task) continue;

    if (!buffer.has(instanceUuid)) {
      writingInstances.delete(instanceUuid);
      task.resolve();
      continue;
    }

    activeLogWrites += 1;
    void drainInstanceLog(instanceUuid)
      .catch(() => {})
      .finally(() => {
        if (writingInstances.get(instanceUuid) === task) writingInstances.delete(instanceUuid);
        task.resolve();
        activeLogWrites -= 1;
        startQueuedLogWrites();
      });
  }
}

function scheduleInstanceLogFlush(instanceUuid: string) {
  if (!instanceUuid) return undefined;
  let task = writingInstances.get(instanceUuid);
  if (!task) {
    if (!buffer.has(instanceUuid)) return undefined;
    let resolveTask!: () => void;
    const promise = new Promise<void>((resolve) => {
      resolveTask = resolve;
    });
    task = { promise, resolve: resolveTask };
    writingInstances.set(instanceUuid, task);
    flushQueue.push(instanceUuid);
    startQueuedLogWrites();
  }
  return task;
}

export async function flushInstanceLog(instanceUuid: string) {
  const task = scheduleInstanceLogFlush(instanceUuid);
  if (!task) return;
  await Promise.race([task.promise, sleep(LOG_WRITE_WAIT_TIMEOUT_MS)]);
}

setInterval(() => {
  buffer.forEach((text, instanceUuid) => {
    if (text) scheduleInstanceLogFlush(instanceUuid);
  });
}, LOG_FLUSH_INTERVAL_MS).unref?.();

function outputLog(instanceUuid: string, text: string) {
  appendPendingLog(instanceUuid, text);
  scheduleInstanceLogFlush(instanceUuid);
}

// instance output stream event
// By default, it is added to the data cache to control the sending rate to ensure its stability
InstanceSubsystem.on("data", (instanceUuid: string, text: string) => {
  outputLog(instanceUuid, text);

  InstanceSubsystem.forEachForward(instanceUuid, (socket) => {
    try {
      protocol.msg(new RouterContext(null, socket), "instance/stdout", {
        instanceUuid: instanceUuid,
        text: text
      });
    } catch (err: any) {}
  });
});

// instance exit event
InstanceSubsystem.on("exit", (obj: any) => {
  InstanceSubsystem.forEachForward(obj.instanceUuid, (socket) => {
    protocol.msg(new RouterContext(null, socket), "instance/stopped", {
      instanceUuid: obj.instanceUuid,
      instanceName: obj.instanceName
    });
  });
});

// instance start event
InstanceSubsystem.on("open", (obj: any) => {
  InstanceSubsystem.forEachForward(obj.instanceUuid, (socket) => {
    protocol.msg(new RouterContext(null, socket), "instance/opened", {
      instanceUuid: obj.instanceUuid,
      instanceName: obj.instanceName
    });
  });
});

// Instance failure event (usually used for startup failure, or other operation failures)
InstanceSubsystem.on("failure", (obj: any) => {
  InstanceSubsystem.forEachForward(obj.instanceUuid, (socket) => {
    protocol.msg(new RouterContext(null, socket), "instance/failure", {
      instanceUuid: obj.instanceUuid,
      instanceName: obj.instanceName
    });
  });
});
