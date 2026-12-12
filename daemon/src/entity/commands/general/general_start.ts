import { ChildProcess, spawn } from "child_process";
import EventEmitter from "events";
import fs from "fs-extra";
import { killProcess } from "mcsmanager-common";
import logger from "../../../service/log";
import { getRunAsUserParams } from "../../../tools/system_user";
import Instance from "../../instance/instance";
import { IInstanceProcess } from "../../instance/interface";
import { BoundedOutputQueue } from "../../instance/output_queue";
import { commandStringToArray } from "../base/command_parser";
import AbsStartCommand from "../start";

// Error exception at startup
class StartupError extends Error {
  constructor(msg: string) {
    super(msg);
  }
}

// Docker process adapter
class ProcessAdapter extends EventEmitter implements IInstanceProcess {
  pid?: number | string;
  private pendingData = new BoundedOutputQueue();
  private hasPendingExit = false;
  private pendingExitCode: any;

  constructor(private process: ChildProcess) {
    super();
    this.pid = this.process.pid;
    process.stdout?.on("data", (text) => this.emitOrBufferData(text));
    process.stderr?.on("data", (text) => this.emitOrBufferData(text));
    process.on("exit", (code) => {
      if (this.listenerCount("exit") > 0) this.emit("exit", code);
      else {
        this.hasPendingExit = true;
        this.pendingExitCode = code;
      }
    });
  }

  private emitOrBufferData(text: any) {
    if (this.listenerCount("data") > 0) {
      this.emitData(text);
      return;
    }
    this.pendingData.push(text);
  }

  private emitData(text: any) {
    try {
      this.emit("data", text);
    } catch (error: any) {
      logger.error(`实例进程输出转发失败: ${error?.message ?? error}`);
    }
  }

  public replayPendingEvents() {
    const { items, droppedBytes } = this.pendingData.drain();
    if (droppedBytes > 0) {
      this.emitData(
        Buffer.from(`\n[XRAYMCSM] 输出过快，已丢弃 ${droppedBytes} 字节旧输出。\n`, "utf-8")
      );
    }
    if (items.length) {
      for (const text of items) this.emitData(text);
    }
    if (this.hasPendingExit) {
      this.hasPendingExit = false;
      this.emit("exit", this.pendingExitCode);
    }
  }

  public isAlive() {
    return this.process.exitCode === null && !this.process.killed;
  }

  public getOutputBacklogSize() {
    return this.pendingData.getSizeBytes();
  }

  public getOutputDroppedBytes() {
    return this.pendingData.getDroppedBytes();
  }

  public write(data?: string) {
    return this.process.stdin?.write(data);
  }

  public kill(s?: any) {
    if (this.pid) return killProcess(this.pid, this.process, s);
  }

  public async destroy() {
    // remove all dynamically added event listeners
    for (const n of this.eventNames()) this.removeAllListeners(n);
    if (this.process.stdout)
      for (const eventName of this.process.stdout.eventNames())
        this.process.stdout.removeAllListeners(eventName);
    if (this.process.stderr)
      for (const eventName of this.process.stderr.eventNames())
        this.process.stderr.removeAllListeners(eventName);
    if (this.process)
      for (const eventName of this.process.eventNames()) this.process.removeAllListeners(eventName);
    this.process?.stdout?.destroy();
    this.process?.stderr?.destroy();
    if (this.process?.exitCode === null) {
      this.process.kill("SIGTERM");
      this.process.kill("SIGKILL");
    }
  }
}

export default class GeneralStartCommand extends AbsStartCommand {
  async createProcess(instance: Instance, source = "") {
    if (!instance.config.ie || !instance.config.oe) {
      instance.config.ie = "utf-8";
      instance.config.oe = "utf-8";
    }
    if (
      (!instance.config.startCommand && instance.config.processType === "general") ||
      !instance.hasCwdPath()
    )
      throw new StartupError("启动命令，输入输出编码或工作目录为空值");
    if (!fs.existsSync(instance.absoluteCwdPath())) fs.mkdirpSync(instance.absoluteCwdPath());

    // command parsing
    const tmpStartCmd = await instance.parseTextParams(instance.config.startCommand);
    const commandList = commandStringToArray(tmpStartCmd);
    const commandExeFile = commandList[0];
    const commandParameters = commandList.slice(1);
    if (commandList.length === 0) {
      throw new StartupError("无法启动实例，启动命令为空");
    }

    const runAsConfig = await getRunAsUserParams(instance);

    logger.info("----------------");
    logger.info(`会话 ${source}: 请求开启实例.`);
    logger.info(`实例标识符: [${instance.instanceUuid}]`);
    logger.info(`启动命令: ${JSON.stringify(commandList)}`);
    logger.info(`工作目录: ${instance.absoluteCwdPath()}`);
    logger.info(`尝试使用系统用户启动子进程，用户名：${runAsConfig.runAsName}`);
    logger.info("----------------");

    if (runAsConfig.isEnableRunAs) {
      instance.println("INFO", `正在尝试使用 Linux 用户 ${runAsConfig.runAsName} 启动子进程...`);
    }

    // create child process
    const subProcess = spawn(commandExeFile, commandParameters, {
      ...runAsConfig,
      cwd: instance.absoluteCwdPath(),
      stdio: "pipe",
      windowsHide: true,
      env: instance.generateEnv(),
      // Do not detach the child process;
      // otherwise, an abnormal exit of the parent process may cause the child process to continue running,
      // leading to an abnormal instance state.
      detached: false
    });

    // child process creation result check
    if (!subProcess || !subProcess.pid) {
      instance.println(
        "ERROR",
        `检测到实例进程/容器启动失败（PID 为空），其可能的原因是：
1. 实例启动命令编写错误，请前往实例设置界面检查启动命令与参数。
2. 系统主机环境不正确或缺少环境，如 Java 环境等。

原生启动命令：
${instance.config.startCommand}

启动命令解析体:
程序：${commandExeFile}
参数：${JSON.stringify(commandParameters)}

请将此信息报告给管理员，技术人员或自行排查故障。`
      );
      throw new StartupError("实例启动失败，请检查启动命令，主机环境和配置文件等");
    }

    // create process adapter
    const processAdapter = new ProcessAdapter(subProcess);

    // generate open event
    instance.started(processAdapter);
    logger.info(
      `实例 ${instance.instanceUuid} 成功启动 PID: ${subProcess.pid}`
    );
    instance.println("INFO", "应用实例已运行，您可以在底部的命令输入框发送命令，如果您需要支持 Ctrl，Tab 等快捷键等高级控制台功能，请前往终端设置开启仿真终端功能");
    instance.println("INFO", "实例已启动...");
  }
}
