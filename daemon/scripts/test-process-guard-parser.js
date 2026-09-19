const assert = require("assert");
const { EventEmitter } = require("events");
const fs = require("fs");
const path = require("path");
const ts = require("typescript");

const sourcePath = path.join(__dirname, "..", "src", "entity", "commands", "task", "process_guard.ts");
const source = fs.readFileSync(sourcePath, "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022
  }
});
const testModule = { exports: {} };
class InstanceStub {
  static STATUS_STOP = 0;
  static STATUS_RUNNING = 3;
}
const loggerStub = { info: () => undefined, error: () => undefined };

new Function("exports", "require", "module", compiled.outputText)(
  testModule.exports,
  (moduleName) => {
    if (moduleName === "child_process") return { spawn: () => undefined };
    if (moduleName.includes("instance/instance")) return { __esModule: true, default: InstanceStub };
    if (moduleName.includes("service/log")) return { __esModule: true, default: loggerStub };
    return {};
  },
  testModule
);

const { normalizeProcessOutput, isUnknownMinecraftCommandOutput } = testModule.exports;
const shouldMatch = [
  "Unknown or incomplete command, see below for error",
  "Unknown command",
  "Command not found",
  "未知或不完整的命令",
  "未知命令",
  "没有这个命令",
  "没有该命令",
  "未知或不完整的指令",
  "沒有這個指令",
  "沒有該命令"
];

for (const output of shouldMatch) {
  assert.equal(isUnknownMinecraftCommandOutput(output), true, `未识别命令反馈：${output}`);
}

const ansiOutput = normalizeProcessOutput("\u001b[31mUnknown command\u001b[0m");
assert.equal(ansiOutput, "Unknown command", "未正确清理 ANSI 控制码");
assert.equal(isUnknownMinecraftCommandOutput(ansiOutput), true, "ANSI 清理后的命令反馈未被识别");
const oscOutput = normalizeProcessOutput("\u001b]0;Minecraft\u0007未知命令");
assert.equal(oscOutput, "未知命令", "未正确清理 ANSI 标题控制码");
assert.equal(isUnknownMinecraftCommandOutput(oscOutput), true, "ANSI 标题清理后的命令反馈未被识别");

const chunkedOutput = ["Unknown or incom", "plete command"].join("");
assert.equal(isUnknownMinecraftCommandOutput(chunkedOutput), true, "未识别分片拼接后的命令反馈");
assert.equal(isUnknownMinecraftCommandOutput("[INFO] 已保存区块并完成自动备份。"), false, "普通日志被误判为命令反馈");

function testProcessOutputListenerIsolation() {
  const instanceSourcePath = path.join(__dirname, "..", "src", "entity", "instance", "instance.ts");
  const instanceSource = fs.readFileSync(instanceSourcePath, "utf8");
  const instanceCompiled = ts.transpileModule(instanceSource, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022
    }
  });
  const instanceModule = { exports: {} };
  const listenerErrors = [];

  new Function("exports", "require", "module", instanceCompiled.outputText)(
    instanceModule.exports,
    (moduleName) => {
      if (moduleName === "events" || moduleName === "crypto" || moduleName === "path") {
        return require(moduleName);
      }
      if (moduleName === "iconv-lite") {
        const iconvLite = require(moduleName);
        return { __esModule: true, default: iconvLite, encode: iconvLite.encode, decode: iconvLite.decode };
      }
      if (moduleName.includes("service/log")) {
        return {
          __esModule: true,
          default: { info: () => undefined, warn: () => undefined, error: (message) => listenerErrors.push(message) }
        };
      }
      if (moduleName === "i18next") return { t: () => "" };
      if (moduleName.includes("mcsmanager-common")) return { configureEntityParams: () => undefined };
      if (moduleName.includes("i18n")) return { $t: () => "" };
      return { __esModule: true, default: class {} };
    },
    instanceModule
  );

  const InstanceClass = instanceModule.exports.default;
  const instance = Object.create(InstanceClass.prototype);
  EventEmitter.call(instance);
  instance.instanceUuid = "listener-isolation";
  instance.config = { terminalOption: { pty: false }, oe: "utf-8" };
  instance.stopOutputLoop = () => undefined;
  instance.startOutputLoop = () => undefined;
  instance.lifeCycleTaskManager = { execLifeCycleTask: () => undefined };
  const outputs = [];
  instance.pushOutput = (output) => outputs.push(output);
  instance.on("processOutput", () => {
    throw new Error("监听器异常");
  });

  const process = new EventEmitter();
  process.replayPendingEvents = () => undefined;
  instance.started(process);
  process.emit("data", Buffer.from("仅应写入一次", "utf8"));

  assert.deepEqual(outputs, ["仅应写入一次"], "监听器异常时原始输出不应重复写入");
  assert.equal(listenerErrors.length, 1, `监听器异常未被单独记录：${JSON.stringify(listenerErrors)}`);
}

testProcessOutputListenerIsolation();

class FakeInstance extends EventEmitter {
  constructor() {
    super();
    this.config = { processType: "general" };
    this.process = { pid: 1234 };
    this.info = { processGuard: { state: "normal", updatedAt: Date.now(), restartCount: 0 } };
    this.alive = true;
    this.restartCalls = 0;
  }

  status() {
    return this.stopped ? InstanceStub.STATUS_STOP : InstanceStub.STATUS_RUNNING;
  }

  updateProcessGuard(update) {
    this.info.processGuard = { ...this.info.processGuard, ...update, updatedAt: Date.now() };
  }

  sendConsoleCommand() {}
  isProcessAlive() { return this.alive; }
  println() {}
  ignoreEventTaskOnce() {}
  async execPreset() { this.restartCalls++; }
}

async function runSimulationChecks() {
  const Guard = testModule.exports.default;
  const instance = new FakeInstance();
  const task = new Guard(async () => "resumed");
  await task.start(instance);
  let probes = [true];
  task.sendProbe = async () => probes.shift();
  await task.runProbe(instance);
  assert.equal(instance.info.processGuard.state, "normal", "正常反馈未保持正常状态");
  assert.equal(instance.restartCalls, 0, "正常反馈不应触发重启");
  await task.stop(instance);
  assert.equal(instance.listenerCount("processOutput"), 0, "任务停止后未清理输出监听器");

  const timestampInstance = new FakeInstance();
  const timestampTask = new Guard(async () => "resumed");
  await timestampTask.start(timestampInstance);
  const probePromise = timestampTask.sendProbe(timestampInstance);
  const pendingProbe = timestampTask.pendingProbe;
  timestampInstance.emit("processOutput", "Unknown command", pendingProbe.startedAt - 1);
  assert.equal(timestampTask.pendingProbe, pendingProbe, "旧输出不应完成当前探测");
  timestampInstance.emit("processOutput", "Unknown command", pendingProbe.startedAt);
  assert.equal(await probePromise, true, "本次探测后的命令反馈未被识别");
  await timestampTask.stop(timestampInstance);

  const recoveryInstance = new FakeInstance();
  const recoveryTask = new Guard(async () => "resumed");
  await recoveryTask.start(recoveryInstance);
  probes = [false, true];
  recoveryTask.sendProbe = async () => probes.shift();
  await recoveryTask.runProbe(recoveryInstance);
  assert.equal(recoveryInstance.info.processGuard.lastRecovery, "resumed", "解除挂起成功未记录恢复结果");
  await recoveryTask.stop(recoveryInstance);

  const hangInstance = new FakeInstance();
  const hangTask = new Guard(async () => "failed");
  await hangTask.start(hangInstance);
  probes = [false, false];
  hangTask.sendProbe = async () => probes.shift();
  let forcedRestarts = 0;
  hangTask.forceRestart = async () => { forcedRestarts++; };
  await hangTask.runProbe(hangInstance);
  assert.equal(hangInstance.info.processGuard.lastIncident, "hang", "假死分支未记录异常");
  assert.equal(forcedRestarts, 1, "假死复检失败未触发重启");
  await hangTask.stop(hangInstance);

  const crashInstance = new FakeInstance();
  crashInstance.alive = false;
  const crashTask = new Guard(async () => "failed");
  await crashTask.start(crashInstance);
  crashTask.sendProbe = async () => false;
  forcedRestarts = 0;
  crashTask.forceRestart = async () => { forcedRestarts++; };
  await crashTask.runProbe(crashInstance);
  assert.equal(crashInstance.info.processGuard.lastIncident, "crash", "崩溃分支未记录异常");
  assert.equal(forcedRestarts, 1, "崩溃分支未触发重启");
  await crashTask.stop(crashInstance);

  const mutexInstance = new FakeInstance();
  const mutexTask = new Guard(async () => "failed");
  await mutexTask.start(mutexInstance);
  mutexTask.probing = true;
  let mutexProbeCount = 0;
  mutexTask.sendProbe = async () => { mutexProbeCount++; return true; };
  await mutexTask.runProbe(mutexInstance);
  assert.equal(mutexProbeCount, 0, "探测进行中不应并发发起探测");
  await mutexTask.stop(mutexInstance);

  const limitedInstance = new FakeInstance();
  const limitedTask = new Guard(async () => "failed");
  await limitedTask.start(limitedInstance);
  limitedTask.restartTimestamps = [Date.now(), Date.now()];
  await limitedTask.forceRestart(limitedInstance);
  assert.equal(limitedInstance.info.processGuard.state, "restart_limited", "达到上限后未进入停止自动重启状态");
  const limitedCalls = limitedInstance.restartCalls;
  await limitedTask.forceRestart(limitedInstance);
  assert.equal(limitedInstance.restartCalls, limitedCalls, "达到上限后仍继续尝试自动重启");
  await limitedTask.stop(limitedInstance);

  console.log("进程保护模拟流程测试通过。");
}

runSimulationChecks().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

console.log("进程保护命令反馈解析测试通过。");
