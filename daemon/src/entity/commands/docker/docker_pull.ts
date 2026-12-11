import { DefaultDocker } from "../../../service/docker_service";
import logger from "../../../service/log";
import { sleep } from "../../../tools/time";
import Instance from "../../instance/instance";
import InstanceCommand from "../base/command";

export function checkDockerName(name: string) {
  const asciiRegex = /^[\x00-\x7F]+$/;
  return asciiRegex.test(name);
}

export async function checkImage(name: string) {
  try {
    if (!checkDockerName(name)) {
      logger.warn(`Invalid Docker image name format: ${name}`);
      return false;
    }
    const docker = new DefaultDocker();
    const image = docker.getImage(name);
    const info = await image.inspect();
    return info.Size > 0 ? true : false;
  } catch (error: any) {
    // Image doesn't exist locally or Docker daemon error
    if (error?.statusCode === 404) {
      // Image not found - this is expected if image hasn't been pulled yet
      return false;
    }
    logger.debug(`Failed to check image ${name}:`, error?.message || error);
    return false;
  }
}

export default class DockerPullCommand extends InstanceCommand {
  constructor(private imageName?: string) {
    super("DockerPullCommand");
  }

  private stopFlag = false;

  private stopped(instance: Instance) {
    this.stopFlag = true;
    instance.asynchronousTask = undefined;
  }

  private async awaitImageDone(instance: Instance, name: string) {
    let count = 0;
    const maxAttempts = 20 * 30; // 20 minutes total (30 attempts * 3 seconds)

    while (true) {
      count++;
      instance.println("CONTAINER", "等待下载完毕事件中...");

      if (await checkImage(name)) {
        logger.info(`Image ${name} successfully pulled and verified`);
        return true;
      }

      if (count >= maxAttempts) {
        const errorMsg = "下载 Docker 镜像超时！请检查网络后，手动下载或重试！";
        logger.error(
          `Timeout waiting for image ${name} to be available after ${maxAttempts} attempts`
        );
        instance.println("ERROR", errorMsg);
        throw new Error(errorMsg);
      }

      if (this.stopFlag) {
        const errorMsg = "镜像下载已终止！";
        logger.warn(`Image pull for ${name} was stopped by user`);
        instance.println("ERROR", errorMsg);
        throw new Error(errorMsg);
      }

      await sleep(3000);
    }
  }

  async exec(instance: Instance) {
    const imageName = this.imageName || instance.config.docker.image;
    if (!imageName) {
      const errorMsg = "镜像名字不能为空！";
      logger.error(`Docker pull failed: ${errorMsg}`);
      throw new Error(errorMsg);
    }

    const cachedStartCount = instance.startCount;

    // If the image exists, there is no need to pull again.
    if (await checkImage(imageName)) {
      logger.info(`Image ${imageName} already exists locally, skipping pull`);
      instance.println("CONTAINER", `镜像 ${imageName} 已存在，正在跳过下载`);
      return;
    }

    try {
      const docker = new DefaultDocker();
      instance.println("CONTAINER", "正在下载镜像文件，请耐心等待。镜像名：" + imageName);
      instance.asynchronousTask = this;

      logger.info(`Starting Docker pull for image: ${imageName}`);

      const stream = await docker.pull(imageName, {});

      let streamError: Error | null = null;
      let hasError = false;

      // wait for the stream to complete and handle errors
      await new Promise<void>((resolve, reject) => {
        stream.on("data", (data: Buffer | string) => {
          try {
            // Docker pull stream sends JSON objects as strings (one per line)
            const dataStr = data.toString();
            const lines = dataStr.split("\n").filter((line) => line.trim());

            for (const line of lines) {
              try {
                const jsonData = JSON.parse(line);

                // progress information
                if (jsonData.status) {
                  const progress = jsonData.progress
                    ? `${jsonData.status} ${jsonData.progress}`
                    : jsonData.status;
                  instance.println("CONTAINER", progress);
                  logger.debug(`Docker pull progress: ${progress}`);
                }

                if (jsonData.error) {
                  hasError = true;
                  const errorMsg = jsonData.error;
                  const errorDetail = jsonData.errorDetail?.message || jsonData.error;

                  logger.error(`Docker pull stream error: ${errorMsg}`, errorDetail);

                  // handle specific error types
                  if (
                    errorMsg.includes("no matching manifest") ||
                    errorMsg.includes("manifest unknown") ||
                    errorDetail?.includes("no matching manifest")
                  ) {
                    // extract platform information if available
                    const platformMatch =
                      errorMsg.match(/linux\/(\w+)/) || errorDetail?.match(/linux\/(\w+)/);
                    const platform = platformMatch
                      ? platformMatch[0]
                      : "所请求的平台";

                    streamError = new Error(
                      `清单列表中没有与 ${platform} 匹配的清单。
映像 ${imageName} 可能不支持此平台/架构。
请检查镜像是否支持您的系统架构。`
                    );
                  } else if (
                    errorMsg.includes("404") ||
                    errorMsg.includes("not found") ||
                    errorMsg.includes("repository does not exist")
                  ) {
                    streamError = new Error(
                      `未找到图像：${imageName}。
请检查图像名称和标签。`
                    );
                  } else if (
                    errorMsg.includes("401") ||
                    errorMsg.includes("unauthorized") ||
                    errorMsg.includes("authentication required")
                  ) {
                    streamError = new Error(`镜像身份验证失败：${imageName}。
请检查您的凭据。`);
                  } else if (errorMsg.includes("403") || errorMsg.includes("forbidden")) {
                    streamError = new Error(
                      `禁止访问：${imageName}。
您可能没有拉取此映像的权限。`
                    );
                  } else {
                    const errorText = errorDetail
                      ? `Docker 拉取失败：${errorMsg} (${errorDetail})`
                      : `Docker 拉取失败：${errorMsg}`;
                    streamError = new Error(errorText);
                  }
                }
              } catch (parseError) {
                // not JSON, just log it as a string message
                logger.debug(`Docker pull non-JSON data: ${line}`);
              }
            }
          } catch (error: any) {
            logger.debug(`Error parsing Docker pull stream data:`, error);
          }
        });

        stream.on("error", (error: any) => {
          hasError = true;
          logger.error(`Docker pull stream error event:`, error);
          streamError = new Error(
            `Docker pull stream error: ${error?.message || error?.toString() || String(error)}`
          );
        });

        stream.on("end", () => {
          logger.info(`Docker pull stream ended for image: ${imageName}`);
          if (streamError) {
            reject(streamError);
          } else {
            resolve();
          }
        });

        stream.on("close", () => {
          if (!hasError && !streamError) {
            logger.info(`Docker pull stream closed for image: ${imageName}`);
            resolve();
          }
        });
      });

      await this.awaitImageDone(instance, imageName);
      if (cachedStartCount !== instance.startCount) {
        logger.warn(`Instance ${instance.instanceUuid} start count changed during pull, aborting`);
        return;
      }
      instance.println("CONTAINER", "镜像下载完毕！");
      logger.info(`Successfully pulled Docker image: ${imageName}`);
    } catch (err: any) {
      if (cachedStartCount !== instance.startCount) {
        logger.warn(
          `Instance ${instance.instanceUuid} start count changed during pull, ignoring error`
        );
        return;
      }

      const errMsg = err?.message || err?.toString() || String(err);
      let errorMessage: string;

      // common docker pull errors
      if (
        errMsg.includes("404") ||
        errMsg.includes("not found") ||
        errMsg.includes("repository does not exist")
      ) {
        errorMessage = `未找到图像：${imageName}。
请检查图像名称和标签。`;
        logger.error(`Docker pull failed - image not found: ${imageName}`);
        instance.println("ERROR", errorMessage);
      } else if (
        errMsg.includes("401") ||
        errMsg.includes("unauthorized") ||
        errMsg.includes("authentication required")
      ) {
        errorMessage = `镜像身份验证失败：${imageName}。
请检查您的凭据。`;
        logger.error(`Docker pull failed - authentication error: ${imageName}`);
        instance.println("ERROR", errorMessage);
      } else if (errMsg.includes("403") || errMsg.includes("forbidden")) {
        errorMessage = `禁止访问：${imageName}。
您可能没有拉取此映像的权限。`;
        logger.error(`Docker pull failed - access forbidden: ${imageName}`);
        instance.println("ERROR", errorMessage);
      } else if (
        errMsg.includes("network") ||
        errMsg.includes("ECONNREFUSED") ||
        errMsg.includes("ENOTFOUND")
      ) {
        errorMessage = `拉取映像时出现网络错误：${imageName}。
请检查您的互联网连接和 Docker 注册表的可访问性。`;
        logger.error(`Docker pull failed - network error: ${imageName}`, err);
        instance.println("ERROR", errorMessage);
      } else if (errMsg.includes("no space left") || errMsg.includes("disk full")) {
        errorMessage = `磁盘空间不足，无法提取映像：${imageName}。
请释放磁盘空间。`;
        logger.error(`Docker pull failed - disk space: ${imageName}`);
        instance.println("ERROR", errorMessage);
      } else if (
        errMsg.includes("no matching manifest") ||
        errMsg.includes("platform") ||
        errMsg.includes("architecture") ||
        errMsg.includes("os/arch") ||
        errMsg.includes("manifest unknown")
      ) {
        // extract platform info if available
        const platformMatch = errMsg.match(/linux\/(\w+)/);
        const platform = platformMatch
          ? platformMatch[0]
          : "所请求的平台";
        errorMessage = `清单列表中没有与 ${platform} 匹配的清单。
映像 ${imageName} 可能不支持此平台/架构。
请检查镜像是否支持您的系统架构。`;
        logger.error(`Docker pull failed - platform mismatch: ${imageName}`, errMsg);
        instance.println("ERROR", errorMessage);
      } else {
        // generic error with original message
        errorMessage = `镜像下载错误，请确保镜像名称正确，或者通过节点管理终端使用 docker pull 手动拉取所需镜像，错误信息：

${errMsg}`;
        logger.error(`Docker pull failed for ${imageName}:`, err);
        instance.println("ERROR", errorMessage);
      }

      throw new Error(errorMessage);
    } finally {
      this.stopped(instance);
    }
  }

  async stop(instance: Instance): Promise<void> {
    this.stopped(instance);
  }
}
