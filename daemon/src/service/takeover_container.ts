import { ContainerInfo } from "dockerode";
import DockerTakeoverCommand from "../entity/commands/docker/docker_takeover";
import { DefaultDocker } from "./docker_service";
import InstanceSubsystem from "./system_instance";

async function killContainer(containerInfo: ContainerInfo) {
  const docker = new DefaultDocker();
  const container = docker.getContainer(containerInfo.Id);
  container.kill().catch(() => {});
  container.remove().catch(() => {});
}

export default async function takeoverContainer() {
  const docker = new DefaultDocker();
  const containers = new Map<string, ContainerInfo>();
  (await docker.listContainers()).forEach((containerInfo) => {
    // New containers carry both labels; old containers only have the legacy one.
    const label =
      containerInfo.Labels["xraymcsm.instance.uuid"] ??
      containerInfo.Labels["xraymc.instance.uuid"] ??
      containerInfo.Labels["mcsmanager.instance.uuid"];
    if (label == null) {
      return;
    }
    if (containers.has(label)) {
      return; // Skip if already exists
    }
    containers.set(label, containerInfo);
  });

  for (const item of containers) {
    const [uuid, container] = item;
    const instance = InstanceSubsystem.getInstance(uuid);
    try {
      if (instance && instance.config.processType == "docker") {
        await instance.forceExec(new DockerTakeoverCommand(container));
      }
    } catch (e) {
      docker.getContainer(container.Id).kill();
      killContainer(container);
      throw e;
    }
  }
}
