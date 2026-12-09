import { spawn } from "child_process";
import Instance from "../../instance/instance";
import { ILifeCycleTask } from "../../instance/life_cycle";
import logger from "../../../service/log";

export const PROCESS_GUARD_INTERVAL_MS = 5 * 60 * 1000;
export const PROCESS_GUARD_RESPONSE_TIMEOUT_MS = 60 * 1000;
const PROCESS_GUARD_RESTART_WINDOW_MS = 15 * 60 * 1000;
const PROCESS_GUARD_MAX_RESTARTS = 2;
const PROCESS_GUARD_STOP_TIMEOUT_MS = 15 * 1000;
const PROCESS_GUARD_OUTPUT_BUFFER_SIZE = 8 * 1024;
type ProcessResumeResult = "resumed" | "unsupported" | "failed";

interface IPendingProbe {
  resolve: (received: boolean) => void;
  timer: NodeJS.Timeout;
  startedAt: number;
}

export function normalizeProcessOutput(text: string) {
  return text
    .replace(/\x1B(?:\[[0-?]*[ -/]*[@-~]|\][^\x07]*(?:\x07|\x1B\\))/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

export function isUnknownMinecraftCommandOutput(text: string) {
  return /unknown(?:\s+or)?\s+incomplete\s+command|unknown\s+command|command\s+not\s+found|未知(?:或不完整)?的?(?:命令|指令)|(?:没有|沒有)(?:这个|该|這個|該)(?:命令|指令)/i.test(text);
}

async function resumeWindowsProcess(pid: number): Promise<ProcessResumeResult> {
  if (process.platform !== "win32") return "unsupported";
  if (!Number.isSafeInteger(pid) || pid <= 0) return "failed";

  const script = `
$ErrorActionPreference = "Stop"
$source = @'
using System;
using System.Runtime.InteropServices;
public static class XRayMCProcessGuardNative {
  [DllImport("kernel32.dll", SetLastError = true)]
  public static extern IntPtr OpenProcess(uint access, bool inheritHandle, uint processId);
  [DllImport("kernel32.dll", SetLastError = true)]
  public static extern bool CloseHandle(IntPtr handle);
  [DllImport("ntdll.dll")]
  public static extern int NtResumeProcess(IntPtr processHandle);
}
'@
Add-Type -TypeDefinition $source
$handle = [XRayMCProcessGuardNative]::OpenProcess(0x0800, $false, ${pid})
if ($handle -eq [IntPtr]::Zero) { exit 2 }
try {
  $status = [XRayMCProcessGuardNative]::NtResumeProcess($handle)
  if ($status -ne 0) { exit 3 }
} finally {
  [XRayMCProcessGuardNative]::CloseHandle($handle) | Out-Null
}
`;

  return await new Promise((resolve) => {
    let completed = false;
    const finish = (result: "resumed" | "failed") => {
      if (completed) return;
      completed = true;
      clearTimeout(timeoutTask);
      resolve(result);
    };
    const child = spawn(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script],
      { windowsHide: true }
    );
    const timeoutTask = setTimeout(() => {
      child.kill();
      finish("failed");
    }, 10 * 1000);
    timeoutTask.unref?.();

    child.once("error", () => finish("failed"));
    child.once("close", (code) => finish(code === 0 ? "resumed" : "failed"));
  });
}

export default class ProcessGuardTask implements ILifeCycleTask {
  public status = 0;
  public name = "ProcessGuard";

  private task?: NodeJS.Timeout;
  private instance?: Instance;
  private active = false;
  private probing = false;
  private restarting = false;
  private autoRestartDisabled = false;
  private pendingProbe?: IPendingProbe;
  private outputBuffer = "";
  private restartTimestamps: number[] = [];

  constructor(private readonly resumeProcess: (pid: number) => Promise<ProcessResumeResult> = resumeWindowsProcess) {}

  private readonly onProcessOutput = (text: string, emittedAt = Date.now()) => {
    const pendingProbe = this.pendingProbe;
    if (!pendingProbe || emittedAt < pendingProbe.startedAt) return;
    this.outputBuffer = (this.outputBuffer + normalizeProcessOutput(text)).slice(
      -PROCESS_GUARD_OUTPUT_BUFFER_SIZE
    );
    if (isUnknownMinecraftCommandOutput(this.outputBuffer)) this.finishProbe(true);
  };

  async start(instance: Instance) {
    this.instance = instance;
    this.active = true;
    this.probing = false;
    this.restarting = false;
    this.autoRestartDisabled = false;
    this.outputBuffer = "";
    instance.on("processOutput", this.onProcessOutput);
    instance.updateProcessGuard({
      state: "normal",
      restartCount: this.getRestartCount()
    });
    this.task = setInterval(() => {
      void this.runProbe(instance);
    }, PROCESS_GUARD_INTERVAL_MS);
    this.task.unref?.();
  }

  async stop(instance: Instance) {
    if (this.instance !== instance) return;
    this.active = false;
    if (this.task) clearInterval(this.task);
    this.task = undefined;
    instance.off("processOutput", this.onProcessOutput);
    this.finishProbe(false);
    if (!this.restarting) this.probing = false;
  }

  private isActiveFor(instance: Instance) {
    return (
      this.active &&
      this.instance === instance &&
      instance.status() === Instance.STATUS_RUNNING &&
      instance.config.processType !== "docker"
    );
  }

  private async runProbe(instance: Instance) {
    if (!this.isActiveFor(instance) || this.probing || this.restarting) return;

    this.probing = true;
    try {
      instance.updateProcessGuard({ state: "checking", restartCount: this.getRestartCount() });
      const received = await this.sendProbe(instance);
      if (!this.isActiveFor(instance)) return;
      if (received) {
        instance.updateProcessGuard({ state: "normal", restartCount: this.getRestartCount() });
        return;
      }
      await this.recoverFromProbeTimeout(instance);
    } finally {
      this.probing = false;
    }
  }

  private sendProbe(instance: Instance) {
    this.outputBuffer = "";
    return new Promise<boolean>((resolve) => {
      const startedAt = Date.now();
      const timer = setTimeout(() => this.finishProbe(false), PROCESS_GUARD_RESPONSE_TIMEOUT_MS);
      timer.unref?.();
      this.pendingProbe = { resolve, timer, startedAt };
      try {
        instance.sendConsoleCommand("1");
      } catch {
        this.finishProbe(false);
      }
    });
  }

  private finishProbe(received: boolean) {
    const pendingProbe = this.pendingProbe;
    if (!pendingProbe) return;
    this.pendingProbe = undefined;
    clearTimeout(pendingProbe.timer);
    pendingProbe.resolve(received);
  }

  private async recoverFromProbeTimeout(instance: Instance) {
    if (!instance.isProcessAlive()) {
      this.markIncident(instance, "crash");
      await this.forceRestart(instance);
      return;
    }

    this.markIncident(instance, "hang");
    instance.updateProcessGuard({ state: "recovering", restartCount: this.getRestartCount() });
    this.report(instance, "ERROR", "进程保护未收到 Minecraft 命令反馈，正在尝试解除进程挂起。");

    const pid = Number(instance.process?.pid);
    const resumeResult = await this.resumeProcess(pid);
    if (!this.isActiveFor(instance)) return;
    if (resumeResult === "resumed") {
      this.report(instance, "INFO", "进程保护已执行解除挂起操作，正在重新验证实例响应。");
    } else if (resumeResult === "unsupported") {
      this.report(instance, "ERROR", "当前系统不支持自动解除进程挂起，正在重新验证实例响应。");
    } else {
      this.report(instance, "ERROR", "进程保护无法解除进程挂起，正在重新验证实例响应。");
    }

    const recovered = await this.sendProbe(instance);
    if (!this.isActiveFor(instance)) return;
    if (recovered) {
      instance.updateProcessGuard({
        state: "normal",
        lastRecovery: "resumed",
        lastRecoveryAt: Date.now(),
        restartCount: this.getRestartCount()
      });
      this.report(instance, "INFO", "进程保护已确认实例恢复正常。");
      return;
    }

    this.markIncident(instance, instance.isProcessAlive() ? "hang" : "crash");
    await this.forceRestart(instance);
  }

  private markIncident(instance: Instance, incident: "hang" | "crash") {
    instance.updateProcessGuard({
      state: incident === "hang" ? "suspected_hang" : "crashed",
      lastIncident: incident,
      lastIncidentAt: Date.now(),
      restartCount: this.getRestartCount()
    });
    this.report(
      instance,
      "ERROR",
      incident === "hang" ? "进程保护判定实例疑似假死。" : "进程保护判定实例进程已崩溃。"
    );
  }

  private async forceRestart(instance: Instance) {
    this.pruneRestartTimestamps();
    if (this.autoRestartDisabled) return;
    if (this.restartTimestamps.length >= PROCESS_GUARD_MAX_RESTARTS) {
      this.autoRestartDisabled = true;
      instance.updateProcessGuard({
        state: "restart_limited",
        lastRecovery: "failed",
        lastRecoveryAt: Date.now(),
        restartCount: this.getRestartCount()
      });
      this.report(instance, "ERROR", "进程保护已达到 15 分钟内最多 2 次自动重启的限制，已停止自动重启。");
      return;
    }

    this.restarting = true;
    this.restartTimestamps.push(Date.now());
    instance.updateProcessGuard({ state: "restarting", restartCount: this.getRestartCount() });
    this.report(instance, "ERROR", "进程保护将强制终止并重启实例。");

    try {
      const stopped = this.waitForStopped(instance);
      instance.ignoreEventTaskOnce();
      await instance.execPreset("kill");
      if (!(await stopped)) throw new Error("进程未在限定时间内停止");
      await instance.execPreset("start");
      instance.updateProcessGuard({
        state: "normal",
        lastRecovery: "restarted",
        lastRecoveryAt: Date.now(),
        restartCount: this.getRestartCount()
      });
      this.report(instance, "INFO", "进程保护已完成实例强制重启。");
    } catch {
      instance.updateProcessGuard({
        state: "recovery_failed",
        lastRecovery: "failed",
        lastRecoveryAt: Date.now(),
        restartCount: this.getRestartCount()
      });
      this.report(instance, "ERROR", "进程保护自动重启失败，请检查实例进程和启动命令。");
    } finally {
      this.restarting = false;
    }
  }

  private waitForStopped(instance: Instance) {
    if (instance.status() === Instance.STATUS_STOP) return Promise.resolve(true);
    return new Promise<boolean>((resolve) => {
      let finished = false;
      const finish = (stopped: boolean) => {
        if (finished) return;
        finished = true;
        clearTimeout(timeoutTask);
        instance.off("exit", onExit);
        resolve(stopped);
      };
      const onExit = () => finish(true);
      const timeoutTask = setTimeout(() => finish(instance.status() === Instance.STATUS_STOP), PROCESS_GUARD_STOP_TIMEOUT_MS);
      timeoutTask.unref?.();
      instance.once("exit", onExit);
    });
  }

  private pruneRestartTimestamps() {
    const threshold = Date.now() - PROCESS_GUARD_RESTART_WINDOW_MS;
    this.restartTimestamps = this.restartTimestamps.filter((timestamp) => timestamp >= threshold);
  }

  private getRestartCount() {
    this.pruneRestartTimestamps();
    return this.restartTimestamps.length;
  }

  private report(instance: Instance, level: "INFO" | "ERROR", message: string) {
    instance.println(level, message);
    const logMessage = `实例 ${instance.instanceUuid}：${message}`;
    if (level === "ERROR") logger.error(logMessage);
    else logger.info(logMessage);
  }
}
