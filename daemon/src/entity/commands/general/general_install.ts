import fs from "fs-extra";
import { QuickInstallTask } from "../../../service/async_task_service/quick_install";
import Instance from "../../instance/instance";
import InstanceCommand from "../base/command";

export default class GeneralInstallCommand extends InstanceCommand {
  private installTask?: QuickInstallTask;

  constructor() {
    super("GeneralInstallCommand");
  }

  private stopped(instance: Instance) {
    instance.asynchronousTask = undefined;
    instance.setLock(false);
    instance.status(Instance.STATUS_STOP);
  }

  async exec(instance: Instance, params?: IQuickStartPackages) {
    if (instance.status() !== Instance.STATUS_STOP)
      return instance.failure(new Error("实例状态不正确，无法执行更新任务，必须停止实例"));
    if (instance.asynchronousTask)
      return instance.failure(new Error("实例状态不正确，有其他任务正在运行中"));
    if (!params) throw new Error("GeneralInstallCommand: No params");
    try {
      instance.setLock(true);
      instance.status(Instance.STATUS_BUSY);
      instance.println("安装", "正在清空实例现有文件，请耐心等待...");
      if (instance.hasCwdPath()) {
        await fs.remove(instance.absoluteCwdPath());
        await fs.mkdirs(instance.absoluteCwdPath());
      }
      instance.println("安装", "删除完成！");

      if (params.dockerOptional && instance.config.processType === "docker") {
        params.setupInfo.docker = {
          ...params.setupInfo.docker,
          ...params.dockerOptional
        };
        params.setupInfo.processType = "docker";
      }

      // The preset parameters have been checked before this install command is executed.
      // Ensure that there is no user-customized parameter injection.
      this.installTask = new QuickInstallTask(
        instance.config.nickname,
        params.targetLink,
        params.setupInfo,
        instance
      );

      instance.asynchronousTask = this;
      instance.println("安装", "正在安装实例文件，请耐心等待...");
      await this.installTask?.start();
      await this.installTask?.wait();
    } catch (err: any) {
      instance.println(
        "更新",
        `更新错误: ${err}`
      );
    } finally {
      this.stopped(instance);
    }
  }

  async stop(instance: Instance): Promise<void> {
    instance.println(
      "更新",
      "正在强制杀死任务进程..."
    );
    this.stopped(instance);
    await this.installTask?.stop();
    this.installTask = undefined;
  }
}
