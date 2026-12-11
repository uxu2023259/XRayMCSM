import { ChildProcessWithoutNullStreams, spawn } from "child_process";
import iconv from "iconv-lite";
import { killProcess } from "mcsmanager-common";
import { commandStringToArray } from "../entity/commands/base/command_parser";
import Instance from "../entity/instance/instance";
import { AsyncTask, IAsyncTaskJSON } from "../service/async_task_service";
import logger from "../service/log";
import { SetupDockerContainer } from "./docker_process_service";

export class InstanceUpdateAction extends AsyncTask {
  public pid?: number;

  private process?: ChildProcessWithoutNullStreams;
  private containerWrapper?: SetupDockerContainer;

  constructor(public readonly instance: Instance) {
    super();
  }

  public async onStart() {
    const updateCommand = await this.instance.parseTextParams(this.instance.config.updateCommand);
    logger.info(
      `实例 ${this.instance.instanceUuid} 正在准备进行更新操作...`
    );
    logger.info(
      `实例 ${this.instance.instanceUuid} 执行更新命令如下:`
    );
    logger.info(updateCommand);

    this.instance.print("\n");
    this.instance.println(
      "更新",
      `实例 ${this.instance.instanceUuid} 正在准备进行更新操作...`
    );
    this.instance.println("更新", `${updateCommand}`);

    // Docker Update Command Mode: Prefer using docker.updateCommandImage,
    // otherwise, if the instance is in Docker mode, use docker.image
    const updateImage =
      this.instance.config.docker?.updateCommandImage?.trim() ||
      (this.instance.config.processType === "docker" && this.instance.config.docker?.image
        ? this.instance.config.docker.image
        : "");
    if (updateImage) {
      const imageOverride = this.instance.config.docker?.updateCommandImage?.trim() || undefined;
      this.containerWrapper = new SetupDockerContainer(this.instance, updateCommand, imageOverride);
      await this.containerWrapper.start();
      await this.containerWrapper.attach(this.instance);
      await this.containerWrapper.wait();
      this.stop();
      return;
    }

    const commandList = commandStringToArray(updateCommand);
    const commandExeFile = commandList[0];
    const commandParameters = commandList.slice(1);
    if (commandList.length === 0) {
      throw new Error("更新命令格式错误，请联系管理员");
    }

    // start the update command
    const process = spawn(commandExeFile, commandParameters, {
      cwd: this.instance.absoluteCwdPath(),
      stdio: "pipe",
      windowsHide: true
    });
    if (!process || !process.pid) {
      throw new Error("更新失败，更新命令启动失败，请联系管理员");
    }

    // process & pid
    this.pid = process.pid;
    this.process = process;

    process.stdout.on("data", (text) => {
      this.instance.print(iconv.decode(text, this.instance.config.oe));
    });
    process.stderr.on("data", (text) => {
      this.instance.print(iconv.decode(text, this.instance.config.oe));
    });

    process.on("exit", (code) => {
      if (code === 0) {
        this.stop();
      } else {
        this.error(new Error("更新程序结束，但结果不正确，可能文件更新损坏或网络不畅通"));
      }
    });
  }

  public async onStop() {
    if (this.containerWrapper) {
      await this.containerWrapper.stop();
    }
    if (this.pid && this.process) {
      killProcess(this.pid, this.process);
    }
  }

  public async onError(err: Error) {}
  public toObject(): IAsyncTaskJSON {
    throw new Error("Method not implemented.");
  }
}
