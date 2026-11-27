import { t } from "i18next";
import fs from "fs-extra";
import os from "os";
import path from "path";
import { globalConfiguration, globalEnv } from "../entity/config";
import Instance, { GLOBAL_INSTANCE_UUID_KEY } from "../entity/instance/instance";
import { $t } from "../i18n";
import downloadManager, { DOWNLOAD_STATUS } from "../service/download_manager";
import { getFileManager, getWindowsDisks } from "../service/file_router_service";
import logger from "../service/log";
import * as protocol from "../service/protocol";
import { routerApp } from "../service/router";
import InstanceSubsystem from "../service/system_instance";
import uploadManager from "../service/upload_manager";
import { checkSafeUrl } from "../utils/url";

interface BatchFileOperationResult {
  target: string;
  success: boolean;
  error?: string;
}

function getErrorMessage(error: any) {
  return error?.message || String(error);
}

function isSameOrChildPath(parentPath: string, candidatePath: string) {
  const relative = path.relative(path.resolve(parentPath), path.resolve(candidatePath));
  return (
    relative === "" ||
    (relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))
  );
}

function getActiveTransfersWithinPath(targetPath: string, instanceUuid: string, fileManager: ReturnType<typeof getFileManager>) {
  const absoluteTarget = path.resolve(fileManager.toAbsolutePath(targetPath));
  const uploadTasks = Array.from(uploadManager.getUploads())
    .map(([id, writer]) => ({ id, writer, path: writer.path, instanceUuid: writer.instance.instanceUuid }))
    .filter(
      (task) =>
        task.instanceUuid === instanceUuid && isSameOrChildPath(absoluteTarget, task.path)
    );
  const downloadTasks = downloadManager.tasks.filter(
    (task) =>
      task.instanceUuid === instanceUuid &&
      task.status === DOWNLOAD_STATUS.DOWNLOADING &&
      isSameOrChildPath(absoluteTarget, task.path)
  );
  return { uploadTasks, downloadTasks };
}

function createBatchFileOperationResponse(results: BatchFileOperationResult[]) {
  const success = results.filter((result) => result.success).length;
  const failedResults = results.filter((result) => !result.success);
  return { success, failed: failedResults.length, total: results.length, results };
}

function logBatchFileOperation(
  operationName: string,
  instanceUuid: string,
  results: BatchFileOperationResult[]
) {
  const failedResults = results.filter((result) => !result.success);
  if (failedResults.length > 0) {
    logger.warn(
      $t("TXT_CODE_file_router.batchFailure", {
        operationName,
        count: failedResults.length,
        detail: failedResults
          .slice(0, 5)
          .map((result) => `${result.target}: ${result.error || $t("TXT_CODE_6a365d01")}`)
          .join("; ")
      }),
      instanceUuid
    );
  }
}

// Some routers operate router authentication middleware
routerApp.use((event, ctx, data, next) => {
  if (event.startsWith("file/")) {
    const instanceUuid = data.instanceUuid;
    const instance = InstanceSubsystem.getInstance(instanceUuid);
    if (!instance) {
      return protocol.error(ctx, event, {
        instanceUuid: instanceUuid,
        err: $t("TXT_CODE_file_router.instanceNotExist", { instanceUuid: instanceUuid })
      });
    }

    if (
      [Instance.STATUS_BUSY, Instance.STATUS_STARTING].includes(instance.status()) &&
      !["file/list", "file/status", "file/recycle_list"].includes(event)
    ) {
      return protocol.error(ctx, event, {
        instanceUuid: instanceUuid,
        err: $t("TXT_CODE_bbedcf29")
      });
    }
  }
  next();
});

// List the files in the specified instance working directory
routerApp.on("file/list", async (ctx, data) => {
  try {
    const fileManager = getFileManager(data.instanceUuid);
    const { page, pageSize, target, fileName } = data;
    fileManager.cd(target);
    const overview = await fileManager.list(page, pageSize, fileName);
    protocol.response(ctx, overview);
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

// File chmod (only Linux)
routerApp.on("file/chmod", async (ctx, data) => {
  try {
    const fileManager = getFileManager(data.instanceUuid);
    const { chmod, target, deep } = data;
    await fileManager.chmod(target, chmod, deep);
    protocol.response(ctx, true);
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

routerApp.on("file/chmod_batch", async (ctx, data) => {
  try {
    const fileManager = getFileManager(data.instanceUuid);
    const {
      chmod,
      targets,
      deep: rawDeep
    } = data as {
      chmod: number;
      deep?: boolean;
      targets: string[];
    };
    const deep = Boolean(rawDeep);
    const results: { target: string; success: boolean; error?: string }[] = [];
    let success = 0;
    let failed = 0;

    for (const target of targets || []) {
      const currentTarget = String(target);
      try {
        await fileManager.chmod(currentTarget, chmod, deep);
        success += 1;
        results.push({
          target: currentTarget,
          success: true
        });
      } catch (error: any) {
        failed += 1;
        results.push({
          target: currentTarget,
          success: false,
          error: error?.message || String(error)
        });
      }
    }

    protocol.response(ctx, {
      success,
      failed,
      total: results.length,
      results
    });
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

// Query the status of the file management system
routerApp.on("file/status", async (ctx, data) => {
  try {
    const instance = InstanceSubsystem.getInstance(data.instanceUuid);
    if (!instance) throw new Error($t("TXT_CODE_3bfb9e04"));

    const fileManager = getFileManager(data.instanceUuid);

    const downloadTasks = downloadManager.tasks
      .filter((t) => t.instanceUuid === data.instanceUuid && fileManager.checkPath(t.path))
      .map((t) => {
        let relativePath = path.relative(fileManager.toAbsolutePath(), t.path);
        relativePath = relativePath.replace(/\\/g, "/");
        if (!relativePath.startsWith("/")) relativePath = "/" + relativePath;

        return {
          taskId: t.id,
          path: relativePath,
          total: t.total,
          current: t.current,
          status: t.status,
          error: t.error
        };
      });

    protocol.response(ctx, {
      instanceFileTask: instance.info.fileLock ?? 0,
      globalFileTask: globalEnv.fileTaskCount ?? 0,
      downloadFileFromURLTask: downloadManager.downloadingCount,
      downloadTasks,
      platform: os.platform(),
      isGlobalInstance: data.instanceUuid === GLOBAL_INSTANCE_UUID_KEY,
      disks: getWindowsDisks()
    });
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

// Create a new file
routerApp.on("file/touch", async (ctx, data) => {
  try {
    const target = data.target;
    const fileManager = getFileManager(data.instanceUuid);
    await fileManager.newFile(target);
    protocol.response(ctx, true);
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

// Create a directory
routerApp.on("file/mkdir", async (ctx, data) => {
  try {
    const target = data.target;
    const fileManager = getFileManager(data.instanceUuid);
    await fileManager.mkdir(target);
    protocol.response(ctx, true);
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

// download a file from url
routerApp.on("file/download_from_url", async (ctx, data) => {
  try {
    const url = data.url;
    const fileName = data.fileName;

    if (!(await checkSafeUrl(url))) {
      protocol.responseError(ctx, t("TXT_CODE_3fe1b194"), {
        disablePrint: true
      });
      return;
    }

    const fileManager = getFileManager(data.instanceUuid);
    if (!fileManager.checkPath(fileName)) throw new Error($t("TXT_CODE_system_file.illegalAccess"));
    const targetPath = fileManager.toAbsolutePath(fileName);

    // Start download in background
    const fallbackUrl = data.fallbackUrl;
    if (fallbackUrl && !(await checkSafeUrl(fallbackUrl))) {
      protocol.responseError(ctx, t("TXT_CODE_3fe1b194"), { disablePrint: true });
      return;
    }

    const maxDownloadFromUrlFileCount = globalConfiguration.config.maxDownloadFromUrlFileCount;
    if (
      maxDownloadFromUrlFileCount > 0 &&
      downloadManager.downloadingCount >= maxDownloadFromUrlFileCount
    ) {
      protocol.responseError(ctx, t("TXT_CODE_821a742e", { count: maxDownloadFromUrlFileCount }), {
        disablePrint: true
      });
      return;
    }

    downloadManager.downloadFromUrl(url, targetPath, fileManager, data.instanceUuid, fallbackUrl).catch((err) => {
      if (err.name === "CanceledError") return;
      logger.error(`Download failed: ${url} -> ${targetPath}`, err);
    });

    protocol.response(ctx, {});
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

// stop download from url
routerApp.on("file/download_from_url_stop", async (ctx, data) => {
  try {
    if (data.taskId) {
      const result = await downloadManager.stopById(data.taskId, data.instanceUuid);
      protocol.response(ctx, result);
    } else if (data.instanceUuid) {
      const fileManager = getFileManager(data.instanceUuid);
      if (!fileManager.checkPath(data.fileName))
        throw new Error($t("TXT_CODE_system_file.illegalAccess"));
      const targetPath = fileManager.toAbsolutePath(data.fileName);

      const result = await downloadManager.stop(targetPath, data.instanceUuid);
      protocol.response(ctx, result);
    } else {
      protocol.responseError(ctx, "taskId or fileName is required");
    }
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

// copy the file
routerApp.on("file/copy", async (ctx, data) => {
  try {
    const targets = data.targets;
    if (!Array.isArray(targets) || targets.length > 100)
      throw new Error($t("TXT_CODE_file_router.tooManyFileOperations"));
    const fileManager = getFileManager(data.instanceUuid);
    const results: BatchFileOperationResult[] = [];
    for (const target of targets) {
      const source = Array.isArray(target) ? String(target[0]) : "";
      const dest = Array.isArray(target) ? String(target[1]) : "";
      try {
        const sourceTransfers = getActiveTransfersWithinPath(source, data.instanceUuid, fileManager);
        const destinationTransfers = getActiveTransfersWithinPath(dest, data.instanceUuid, fileManager);
        if (
          sourceTransfers.uploadTasks.length ||
          sourceTransfers.downloadTasks.length ||
          destinationTransfers.uploadTasks.length ||
          destinationTransfers.downloadTasks.length
        ) {
          throw new Error($t("TXT_CODE_file_router.activeTransferConflict"));
        }
        await fileManager.copy(source, dest);
        results.push({
          target: `${source} -> ${dest}`,
          success: true
        });
      } catch (error: any) {
        results.push({
          target: `${source} -> ${dest}`,
          success: false,
          error: getErrorMessage(error)
        });
      }
    }
    logBatchFileOperation($t("TXT_CODE_13ae6a93"), data.instanceUuid, results);
    protocol.response(ctx, createBatchFileOperationResponse(results));
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

// move the file
routerApp.on("file/move", async (ctx, data) => {
  try {
    const targets = data.targets;
    if (!Array.isArray(targets) || targets.length > 100)
      throw new Error($t("TXT_CODE_file_router.tooManyFileOperations"));
    const fileManager = getFileManager(data.instanceUuid);
    const results: BatchFileOperationResult[] = [];
    for (const target of targets) {
      const source = Array.isArray(target) ? String(target[0]) : "";
      const dest = Array.isArray(target) ? String(target[1]) : "";
      try {
        const sourceTransfers = getActiveTransfersWithinPath(source, data.instanceUuid, fileManager);
        const destinationTransfers = getActiveTransfersWithinPath(dest, data.instanceUuid, fileManager);
        if (
          sourceTransfers.uploadTasks.length ||
          sourceTransfers.downloadTasks.length ||
          destinationTransfers.uploadTasks.length ||
          destinationTransfers.downloadTasks.length
        ) {
          throw new Error($t("TXT_CODE_file_router.activeTransferConflict"));
        }
        await fileManager.move(source, dest);
        results.push({
          target: `${source} -> ${dest}`,
          success: true
        });
      } catch (error: any) {
        results.push({
          target: `${source} -> ${dest}`,
          success: false,
          error: getErrorMessage(error)
        });
      }
    }
    logBatchFileOperation($t("TXT_CODE_file_router.move"), data.instanceUuid, results);
    protocol.response(ctx, createBatchFileOperationResponse(results));
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

// Delete Files
routerApp.on("file/delete", async (ctx, data) => {
  try {
    const targets = data.targets;
    if (!Array.isArray(targets) || targets.length > 100)
      throw new Error($t("TXT_CODE_file_router.tooManyFileOperations"));
    const fileManager = getFileManager(data.instanceUuid);
    const results: BatchFileOperationResult[] = [];
    for (const target of targets) {
      const currentTarget = String(target);
      try {
        const { uploadTasks, downloadTasks } = getActiveTransfersWithinPath(
          currentTarget,
          data.instanceUuid,
          fileManager
        );
        for (const task of uploadTasks) await task.writer.stop();
        for (const task of downloadTasks) await downloadManager.stop(task.path, data.instanceUuid);
        await fileManager.delete(currentTarget);
        results.push({
          target: currentTarget,
          success: true
        });
      } catch (error: any) {
        results.push({
          target: currentTarget,
          success: false,
          error: getErrorMessage(error)
        });
      }
    }
    logBatchFileOperation($t("TXT_CODE_6f2c1806"), data.instanceUuid, results);
    protocol.response(ctx, createBatchFileOperationResponse(results));
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

routerApp.on("file/recycle_list", async (ctx, data) => {
  try {
    const fileManager = getFileManager(data.instanceUuid);
    const page = Number(data.page ?? 0);
    const pageSize = Number(data.pageSize ?? 40);
    const result = await fileManager.listRecycleBin(page, pageSize);
    protocol.response(ctx, result);
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

routerApp.on("file/recycle_restore", async (ctx, data) => {
  try {
    const fileManager = getFileManager(data.instanceUuid);
    const result = await fileManager.restoreFromRecycleBin(String(data.id || ""));
    protocol.response(ctx, result);
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

routerApp.on("file/recycle_empty", async (ctx, data) => {
  try {
    const fileManager = getFileManager(data.instanceUuid);
    const result = await fileManager.emptyRecycleBin();
    protocol.response(ctx, result);
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

// These events are available only on the daemon's authenticated panel connection.
routerApp.on("recycle/inventory", async (ctx) => {
  try {
    const sources = [];
    for (const instance of InstanceSubsystem.getInstances().values()) {
      const source = { uuid: instance.instanceUuid, name: instance.config.nickname };
      try {
        const bin = await getFileManager(source.uuid).listRecycleBin(0, 1);
        sources.push({ ...source, total: bin.total });
      } catch (error) {
        sources.push({ ...source, total: 0, error: getErrorMessage(error) });
      }
    }
    protocol.response(ctx, sources);
  } catch (error) {
    protocol.responseError(ctx, getErrorMessage(error));
  }
});

// edit file
routerApp.on("file/edit", async (ctx, data) => {
  try {
    const target = data.target;
    const text = data.text;
    const fileManager = getFileManager(data.instanceUuid);
    const result = await fileManager.edit(target, text);
    protocol.response(ctx, result ? result : true);
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});

// compress/decompress the file
routerApp.on("file/compress", async (ctx, data) => {
  const maxFileTask = globalConfiguration.config.maxFileTask;
  try {
    const source = data.source;
    const targets = data.targets;
    const type = data.type;
    const code = data.code;
    const fileManager = getFileManager(data.instanceUuid);
    const instance = InstanceSubsystem.getInstance(data.instanceUuid);
    if (!instance) throw new Error($t("TXT_CODE_3bfb9e04"));
    if (instance.info.fileLock >= maxFileTask) {
      throw new Error(
        $t("TXT_CODE_file_router.unzipLimit", {
          maxFileTask: maxFileTask,
          fileLock: instance.info.fileLock
        })
      );
    }

    // Statistics of the number of tasks in a single instance file and the number of tasks in the entire daemon process
    function fileTaskStart() {
      if (instance) {
        instance.info.fileLock++;
        globalEnv.fileTaskCount++;
      }
    }

    function fileTaskEnd() {
      if (instance) {
        instance.info.fileLock--;
        globalEnv.fileTaskCount--;
      }
    }

    // start decompressing or compressing the file
    fileTaskStart();
    try {
      if (type === 1) {
        await fileManager.zip(source, targets, code);
      } else {
        await fileManager.unzip(source, targets, code);
      }
      protocol.response(ctx, true);
    } catch (error: any) {
      throw error;
    } finally {
      fileTaskEnd();
    }
  } catch (error: any) {
    protocol.responseError(ctx, error);
  }
});
