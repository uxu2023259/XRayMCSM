import { InstanceUpdateAction } from "../../../service/instance_update_action";
import logger from "../../../service/log";
import Instance from "../../instance/instance";
import InstanceCommand from "../base/command";

export default class GeneralUpdateCommand extends InstanceCommand {
  private updateTask?: InstanceUpdateAction;

  constructor() {
    super("GeneralUpdateCommand");
  }

  private stopped(instance: Instance) {
    instance.asynchronousTask = undefined;
    instance.setLock(false);
    instance.status(Instance.STATUS_STOP);
  }

  async exec(instance: Instance) {
    if (instance.status() !== Instance.STATUS_STOP && instance.status() !== Instance.STATUS_BUSY)
      return instance.failure(new Error("实例状态不正确，无法执行更新任务，必须停止实例"));
    if (instance.asynchronousTask)
      return instance.failure(new Error("实例状态不正确，有其他任务正在运行中"));

    try {
      instance.setLock(true);
      instance.asynchronousTask = this;
      instance.status(Instance.STATUS_BUSY);

      this.updateTask = new InstanceUpdateAction(instance);
      await this.updateTask?.start();
      await this.updateTask?.wait();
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
    instance.asynchronousTask = undefined;
    logger.info(
      `用户请求终止实例 ${instance.instanceUuid} 的 update 异步任务`
    );
    instance.println(
      "更新",
      `用户请求终止实例 ${instance.instanceUuid} 的 update 异步任务`
    );
    instance.println(
      "更新",
      "正在强制杀死任务进程..."
    );
    await this.updateTask?.stop();
    this.updateTask = undefined;
  }
}
