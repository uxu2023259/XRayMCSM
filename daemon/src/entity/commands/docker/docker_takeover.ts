import Instance from "../../instance/instance";
import logger from "../../../service/log";
import {
  DockerProcessAdapter,
  SetupDockerContainer,
  StartupDockerProcessError
} from "../../../service/docker_process_service";
import AbsStartCommand from "../start";
import { DefaultDocker } from "../../../service/docker_service";
import Docker from "dockerode";

export default class DockerTakeoverCommand extends AbsStartCommand {
  constructor(private containerInfo: Docker.ContainerInfo) {
    super();
  }

  protected async createProcess(instance: Instance) {
    // Docker docks to the process adapter
    const processAdapter = new DockerProcessAdapter(new SetupDockerContainer(instance));
    try {
      const docker = new DefaultDocker();
      const container = docker.getContainer(this.containerInfo.Id);
      if (this.containerInfo.State == "paused") {
        await container.unpause();
      }
      await processAdapter.start(
        {
          isTty: instance.config.terminalOption.pty,
          w: instance.config.terminalOption.ptyWindowCol,
          h: instance.config.terminalOption.ptyWindowRow
        },
        container
      );
    } catch (e) {
      logger.error(e);
      logger.error("uuid:", instance.instanceUuid);
      logger.error("container:", this.containerInfo.Id);
      throw new StartupDockerProcessError("容器接管失败");
    }

    instance.started(processAdapter);
    logger.info(
      `实例 ${`${instance.config.nickname} ${instance.instanceUuid}`} 启动成功`
    );
  }
}
