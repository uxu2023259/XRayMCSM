import fs from "fs-extra";
import disk_limit_service from "../../service/disk_limit_service";
import Instance from "../instance/instance";
import InstanceCommand from "./base/command";

export class StartupError extends Error {
  constructor(msg: string) {
    super(msg);
  }
}

export default abstract class AbsStartCommand extends InstanceCommand {
  private async sleep() {
    return new Promise((ok) => {
      setTimeout(ok, 1000 * 2);
    });
  }

  async exec(instance: Instance) {
    if (instance.status() !== Instance.STATUS_STOP)
      return instance.failure(new StartupError("实例未处于关闭状态，无法再进行启动"));

    // Create the instance directory if it doesn't exist
    if (!fs.existsSync(instance.absoluteCwdPath())) {
      await fs.mkdirs(instance.absoluteCwdPath());
    }

    try {
      instance.setLock(true);
      instance.status(Instance.STATUS_STARTING);
      instance.startCount++;

      instance.startTimestamp = Date.now();

      if (instance.config.endTime) {
        const endTime = instance.config.endTime;
        if (endTime) {
          if (endTime <= instance.startTimestamp) {
            throw new Error("实例使用到期时间已到，无法再启动实例");
          }
        }
      }

      instance.println("INFO", "正在启动...");

      // prevent the dead-loop from starting
      await this.sleep();

      // check the disk space
      if (instance.config.docker?.maxSpace && instance.config.docker.maxSpace > 0) {
        instance.println("INFO", "正在计算已使用的储存空间，请耐心等待...");
        const result = await disk_limit_service.checkDiskNow(
          {
            instance,
            workspace: instance.absoluteCwdPath(),
            maxSpace: instance.config.docker.maxSpace
          },
          false
        );
        if (result?.isFull) {
          throw new StartupError(
            `无法启动！储存空间不足，您的储存额度为 ${result?.storageLimit}GB，当前已使用 ${result?.storageUsage}GB`
          );
        } else {
          instance.println(
            "INFO",
            `储存空间充足，当前已使用 ${result?.storageUsage}GB/${result?.storageLimit}GB`
          );
        }
      }

      return await this.createProcess(instance);
    } catch (error: any) {
      instance.execPreset("kill");
      instance.releaseResources();
      instance.status(Instance.STATUS_STOP);
      instance.failure(error);
    } finally {
      instance.setLock(false);
    }
  }

  protected abstract createProcess(instance: Instance): Promise<void>;
}
