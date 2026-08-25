import path from "path";

import fs from "fs-extra";
import RouterContext from "../entity/ctx";
import * as protocol from "../service/protocol";
import InstanceSubsystem from "../service/system_instance";

const MAX_LOG_SIZE = 512;
const MAX_PENDING_LOG_SIZE = 1024 * 1024;
const LOG_FLUSH_INTERVAL_MS = 500;
const LOG_WRITE_WAIT_TIMEOUT_MS = 5000;
const MAX_FLUSH_ROUNDS = 8;
const LOG_TRUNCATE_NOTICE =
  "\n[MCSMANAGER] 输出过快，已丢弃部分旧日志，面板将继续保存最新日志。\n";
const LOG_WRITE_FAIL_NOTICE =
  "实例日志写入失败，已保留最新日志并将在后台重试，请检查磁盘空间和文件占用状态。";

const buffer = new Map<string, string>();
const writingInstances = new Map<string, Promise<void>>();
const lastWriteErrorAt = new Map<string, number>();

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function limitPendingLog(text: string) {
  if (text.length <= MAX_PENDING_LOG_SIZE) return text;
  const keepSize = Math.max(0, MAX_PENDING_LOG_SIZE - LOG_TRUNCATE_NOTICE.length);
  return LOG_TRUNCATE_NOTICE + text.slice(-keepSize);
}

function appendPendingLog(instanceUuid: string, text: string) {
  const next = limitPendingLog((buffer.get(instanceUuid) ?? "") + text);
  buffer.set(instanceUuid, next);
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
  InstanceSubsystem.getInstance(instanceUuid)?.markLogFlushed();
}

async function drainInstanceLog(instanceUuid: string) {
  for (let i = 0; i < MAX_FLUSH_ROUNDS; i++) {
    const text = buffer.get(instanceUuid);
    if (!text) return;

    buffer.set(instanceUuid, "");

    try {
      await appendLogFile(instanceUuid, text);
    } catch (err: any) {
      appendPendingLog(instanceUuid, text);
      reportWriteError(instanceUuid);
      return;
    }
  }
}

export async function flushInstanceLog(instanceUuid: string) {
  if (!instanceUuid) return;

  const runningTask = writingInstances.get(instanceUuid);
  if (runningTask) {
    await Promise.race([runningTask, sleep(LOG_WRITE_WAIT_TIMEOUT_MS)]);
    return;
  }

  const task = drainInstanceLog(instanceUuid).finally(() => {
    if (writingInstances.get(instanceUuid) === task) writingInstances.delete(instanceUuid);
  });
  writingInstances.set(instanceUuid, task);

  await Promise.race([task, sleep(LOG_WRITE_WAIT_TIMEOUT_MS)]);
}

setInterval(() => {
  buffer.forEach((text, instanceUuid) => {
    if (text) flushInstanceLog(instanceUuid).catch(() => {});
  });
}, LOG_FLUSH_INTERVAL_MS).unref?.();

function outputLog(instanceUuid: string, text: string) {
  appendPendingLog(instanceUuid, text);
  flushInstanceLog(instanceUuid).catch(() => {});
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
