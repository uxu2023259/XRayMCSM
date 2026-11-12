import axios from "axios";
import { createWriteStream } from "fs";
import fs from "fs-extra";
import { open } from "fs/promises";
import path from "path";
import { pipeline } from "stream";
import { Throttle } from "stream-throttle";
import { v4 } from "uuid";
import { getCommonHeaders } from "../common/network";
import { globalConfiguration } from "../entity/config";
import { $t } from "../i18n";
import FileManager from "./system_file";

export const DOWNLOAD_STATUS = {
  DOWNLOADING: 0,
  COMPLETED: 1,
  ERROR: 2
};

interface DownloadTask {
  id: string;
  instanceUuid: string;
  path: string;
  total: number;
  current: number;
  status: number;
  error?: string;
  controller: AbortController;
  publishing?: boolean;
  completion?: Promise<void>;
  stagingPath?: string;
  removeTimer?: NodeJS.Timeout;
}

class DownloadManager {
  public tasks: DownloadTask[] = [];

  public get downloadingCount() {
    return this.tasks.filter((task) => task.status === DOWNLOAD_STATUS.DOWNLOADING).length;
  }

  public downloadFromUrl(
    url: string,
    targetPath: string,
    fileManager: FileManager,
    instanceUuid: string,
    fallbackUrl?: string
  ): Promise<void> {
    if (this.tasks.some((task) => task.path === targetPath && task.status === DOWNLOAD_STATUS.DOWNLOADING))
      return Promise.reject(new Error($t("TXT_CODE_2bda9d65")));

    const task: DownloadTask = {
      id: v4(),
      instanceUuid,
      path: targetPath,
      total: 0,
      current: 0,
      status: DOWNLOAD_STATUS.DOWNLOADING,
      controller: new AbortController()
    };
    this.tasks.push(task);
    task.completion = this.runDownload(task, url, targetPath, fileManager, fallbackUrl);
    return task.completion;
  }

  private async runDownload(
    task: DownloadTask,
    url: string,
    targetPath: string,
    fileManager: FileManager,
    fallbackUrl?: string
  ) {
    const urls = [url, ...(fallbackUrl && fallbackUrl !== url ? [fallbackUrl] : [])];
    try {
      if (!fileManager.checkPath(targetPath)) throw new Error($t("TXT_CODE_system_file.illegalAccess"));
      await fs.ensureDir(path.dirname(targetPath));
      if (await this.pathExistsByLstat(targetPath))
        throw new Error($t("TXT_CODE_system_file.destinationExists"));

      for (let index = 0; index < urls.length; index++) {
        const stagingPath = fileManager.createStagingPath(targetPath, "download");
        task.stagingPath = stagingPath;
        task.current = 0;
        task.total = 0;

        try {
          const response = await this.requestWithRetry(urls[index], task.controller);
          const rawTotal = Number(response.headers["content-length"] || 0);
          task.total = Number.isFinite(rawTotal) && rawTotal > 0 ? rawTotal : 0;
          await this.writeResponse(response.data, task, stagingPath);

          if (task.total > 0 && task.current !== task.total) {
            throw new Error($t("TXT_CODE_system_file.downloadLengthMismatch"));
          }

          const file = await open(stagingPath, "r+");
          try {
            await file.sync();
          } finally {
            await file.close();
          }

          if (task.controller.signal.aborted) throw new Error("Download cancelled");
          task.publishing = true;
          await fileManager.publishStagedFile(stagingPath, targetPath, false);
          task.stagingPath = undefined;
          task.status = DOWNLOAD_STATUS.COMPLETED;
          if (task.total > 0) task.current = task.total;
          return;
        } catch (error: any) {
          await fs.remove(stagingPath).catch(() => {});
          task.stagingPath = undefined;
          if (task.controller.signal.aborted) throw error;
          if (index === urls.length - 1) throw error;
          task.error = error?.message || String(error);
        }
      }
    } catch (error: any) {
      if (task.controller.signal.aborted) {
        task.status = DOWNLOAD_STATUS.ERROR;
        task.error = $t("TXT_CODE_file_router.downloadCancelled");
        return;
      }
      task.status = DOWNLOAD_STATUS.ERROR;
      task.error = error?.message || String(error);
      throw error;
    } finally {
      if (task.stagingPath) {
        await fs.remove(task.stagingPath).catch(() => {});
        task.stagingPath = undefined;
      }
      task.removeTimer = setTimeout(
        () => this.removeTask(task.id),
        task.status === DOWNLOAD_STATUS.ERROR ? 30_000 : 1_000
      );
    }
  }

  private async writeResponse(stream: NodeJS.ReadableStream, task: DownloadTask, targetPath: string) {
    stream.on("data", (chunk: Buffer) => {
      task.current += chunk.length;
    });
    const onAbort = () => {
      const error: any = new Error("Download cancelled");
      error.name = "CanceledError";
      (stream as any).destroy(error);
    };
    const writeStream = createWriteStream(targetPath, { flags: "wx" });
    const speedLimit = globalConfiguration.config.uploadSpeedRate;
    try {
      await new Promise<void>((resolve, reject) => {
        const done = (error?: Error | null) => (error ? reject(error) : resolve());
        if (speedLimit <= 0) {
          pipeline(stream, writeStream, done);
        } else {
          const throttleStream = new Throttle({ rate: speedLimit * 64 * 1024 });
          pipeline(stream, throttleStream, writeStream, done);
        }
        task.controller.signal.addEventListener("abort", onAbort, { once: true });
        if (task.controller.signal.aborted) onAbort();
      });
    } finally {
      task.controller.signal.removeEventListener("abort", onAbort);
    }
  }

  private async pathExistsByLstat(targetPath: string) {
    try {
      await fs.lstat(targetPath);
      return true;
    } catch (error: any) {
      if (error?.code === "ENOENT") return false;
      throw error;
    }
  }

  public async stop(targetPath: string, instanceUuid: string) {
    const task = this.tasks.find(
      (item) =>
        item.path === targetPath &&
        item.instanceUuid === instanceUuid &&
        !item.publishing &&
        item.status === DOWNLOAD_STATUS.DOWNLOADING
    );
    if (!task) return false;
    task.controller.abort();
    try {
      await task.completion;
    } catch {}
    this.removeTask(task.id);
    return true;
  }

  public async stopById(taskId: string, instanceUuid: string) {
    const task = this.tasks.find(
      (item) =>
        item.id === taskId &&
        item.instanceUuid === instanceUuid &&
        !item.publishing &&
        item.status === DOWNLOAD_STATUS.DOWNLOADING
    );
    if (!task) return false;
    task.controller.abort();
    try {
      await task.completion;
    } catch {}
    this.removeTask(task.id);
    return true;
  }

  private removeTask(taskId: string) {
    const task = this.tasks.find((item) => item.id === taskId);
    if (task?.removeTimer) clearTimeout(task.removeTimer);
    this.tasks = this.tasks.filter((item) => item.id !== taskId);
  }

  private async requestWithRetry(
    url: string,
    controller: AbortController,
    retries = 2
  ): Promise<any> {
    try {
      return await axios({
        method: "get",
        url,
        responseType: "stream",
        decompress: false,
        timeout: 60000,
        headers: getCommonHeaders(url),
        maxRedirects: 10,
        signal: controller.signal
      });
    } catch (err: any) {
      if (controller.signal.aborted) throw err;

      const isNetworkError =
        !err.response &&
        (err.code === "ECONNRESET" || err.code === "ETIMEDOUT" || err.code === "ECONNABORTED");
      const isRetryableStatus = [500, 502, 503, 504].includes(err.response?.status);

      if (retries > 0 && (isNetworkError || isRetryableStatus)) {
        await new Promise<void>((resolve) => setTimeout(resolve, 2000));
        if (controller.signal.aborted) throw err;
        return await this.requestWithRetry(url, controller, retries - 1);
      }
      if (err.response?.status === 403) {
        throw new Error(
          `Access denied (403) for ${url}. This might be a premium plugin or Cloudflare protection.`
        );
      }
      throw err;
    }
  }
}

const downloadManager = new DownloadManager();

export default downloadManager;
