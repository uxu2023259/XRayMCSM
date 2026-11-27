import Router from "@koa/router";
import type Koa from "koa";
import { ROLE } from "../entity/user";
import { $t } from "../i18n";
import { speedLimit } from "../middleware/limit";
import permission from "../middleware/permission";
import validator from "../middleware/validator";
import {
  getErrorMessage,
  logInstanceFileOperation,
  stringifyPath,
  stringifyPathList,
  stringifyPathPairs
} from "../service/file_operation_logger";
import { getUserPermission, getUserUuid } from "../service/passport_service";
import { timeUuid } from "../service/password";
import { isHaveInstanceByUuid, isTopPermissionByUuid } from "../service/permission_service";
import RemoteRequest from "../service/remote_command";
import RemoteServiceSubsystem from "../service/remote_service";
import { systemConfig } from "../setting";

const router = new Router({ prefix: "/files" });

function getFileIds(ctx: Koa.ParameterizedContext) {
  return {
    daemonId: String(ctx.query.daemonId),
    instanceUuid: String(ctx.query.uuid)
  };
}

function getFileContext(ctx: Koa.ParameterizedContext) {
  const { daemonId, instanceUuid } = getFileIds(ctx);
  const remoteService = RemoteServiceSubsystem.getInstance(daemonId);
  return {
    daemonId,
    instanceUuid,
    remoteService,
    request: new RemoteRequest(remoteService)
  };
}

function getBatchFailureSummary(result: any) {
  const failedItems = Array.isArray(result?.results)
    ? result.results.filter((item: any) => !item.success)
    : [];
  return failedItems
    .slice(0, 20)
    .map((item: any) => `${item.target}: ${item.error || $t("TXT_CODE_6a365d01")}`)
    .join("; ");
}

function isBatchOperationSuccessful(result: any) {
  return typeof result?.failed === "number" ? result.failed === 0 : true;
}

router.use(async (ctx, next) => {
  const { daemonId, instanceUuid } = getFileIds(ctx);
  const userUuid = getUserUuid(ctx);
  if (systemConfig?.canFileManager === false && getUserPermission(ctx) < 10) {
    ctx.status = 403;
    ctx.body = new Error($t("TXT_CODE_router.file.off"));
    return;
  }
  if (isHaveInstanceByUuid(userUuid, daemonId, instanceUuid)) {
    await next();
  } else {
    ctx.status = 403;
    ctx.body = $t("TXT_CODE_permission.forbiddenInstance");
  }
});

router.get(
  "/status",
  speedLimit(0.1),
  permission({ level: ROLE.USER, speedLimit: false }),
  validator({
    query: { daemonId: String, uuid: String }
  }),
  async (ctx) => {
    try {
      const { instanceUuid, request } = getFileContext(ctx);
      const result = await request.request("file/status", {
        instanceUuid
      });
      if (!Array.isArray(result.disks)) result.disks = [];
      if (!isTopPermissionByUuid(getUserUuid(ctx))) result.disks = [];
      ctx.body = result;
    } catch (err) {
      ctx.body = err;
    }
  }
);

router.get(
  "/list",
  speedLimit(0.1),
  permission({ level: ROLE.USER, speedLimit: false }),
  validator({
    query: { daemonId: String, uuid: String, target: String, page: Number, page_size: Number }
  }),
  async (ctx) => {
    try {
      const target = String(ctx.query.target);
      const { instanceUuid, request } = getFileContext(ctx);
      const page = Math.max(0, Number(ctx.query.page) || 0);
      const pageSize = Math.min(100, Math.max(1, Number(ctx.query.page_size) || 10));
      const fileName = String(ctx.query.file_name);
      const result = await request.request("file/list", {
        instanceUuid,
        target,
        pageSize,
        page,
        fileName
      });
      ctx.body = result;
    } catch (err) {
      ctx.body = err;
    }
  }
);

router.get(
  "/recycle-bin",
  speedLimit(0.1),
  permission({ level: ROLE.USER, speedLimit: false }),
  validator({ query: { daemonId: String, uuid: String, page: Number, page_size: Number } }),
  async (ctx) => {
    try {
      const { instanceUuid, request } = getFileContext(ctx);
      const result = await request.request("file/recycle_list", {
        instanceUuid,
        page: Math.max(0, Number(ctx.query.page) || 0),
        pageSize: Math.min(100, Math.max(1, Number(ctx.query.page_size) || 40))
      });
      ctx.body = result;
    } catch (err) {
      ctx.body = err;
    }
  }
);

interface RecycleSource {
  uuid: string;
  name: string;
  total: number;
  error?: string;
}

type RecycleClearResult = { total: number; removed: number; failed: number };

async function visitRecycleNodes<T>(
  visit: (daemonId: string, request: RemoteRequest, sources: RecycleSource[]) => Promise<T>
) {
  const nodes = Array.from(RemoteServiceSubsystem.services.values());
  const results = [];
  for (let index = 0; index < nodes.length; index += 4) {
    results.push(...await Promise.all(nodes.slice(index, index + 4).map(async (node) => {
      const id = node.uuid;
      const name = node.config.remarks || id;
      try {
        const request = new RemoteRequest(node);
        const sources = await request.request<RecycleSource[]>("recycle/inventory", {}, 12000);
        if (!Array.isArray(sources)) throw new Error("节点返回的回收站列表无效");
        return { id, name, data: await visit(id, request, sources) };
      } catch (error) {
        return { id, name, error: getErrorMessage(error) };
      }
    })));
  }
  return results;
}

router.get("/recycle-bin/all", permission({ level: ROLE.ADMIN }), async (ctx) => {
  ctx.body = await visitRecycleNodes(async (_id, _request, sources) => sources);
});

router.get(
  "/recycle-bin/all/items",
  permission({ level: ROLE.ADMIN }),
  validator({ query: { daemonId: String, uuid: String, page: Number } }),
  async (ctx) => {
    try {
      const { instanceUuid, request } = getFileContext(ctx);
      const page = Number(ctx.query.page);
      if (!Number.isSafeInteger(page) || page < 0) throw new Error("无效的页码");
      ctx.body = await request.request("file/recycle_list", { instanceUuid, page, pageSize: 40 });
    } catch (error) {
      ctx.body = error;
    }
  }
);

let clearingAllRecycleBins = false;
router.post("/recycle-bin/all/empty", permission({ level: ROLE.ADMIN }), async (ctx) => {
  if (clearingAllRecycleBins) {
    ctx.throw(409, "正在清空回收站，请稍后重试");
  }
  clearingAllRecycleBins = true;
  try {
    ctx.body = await visitRecycleNodes(async (daemonId, request, sources) => {
      const results = [];
      for (const source of sources) {
        if (!source.error && source.total === 0) continue;
        let result: RecycleClearResult | undefined;
        let error = source.error;
        if (!error) {
          try {
            result = await request.request<RecycleClearResult>(
              "file/recycle_empty", { instanceUuid: source.uuid }, 60000
            );
            if (!result || ![result.total, result.removed, result.failed].every(
              (count) => Number.isSafeInteger(count) && count >= 0
            ) || result.removed + result.failed !== result.total) {
              result = undefined;
              throw new Error("节点返回的清空结果无效");
            }
          } catch (failure) {
            error = getErrorMessage(failure);
          }
        }
        logInstanceFileOperation(ctx, {
          type: "instance_file_delete",
          daemonId,
          instanceUuid: source.uuid,
          action: $t("TXT_CODE_operation_logger.actionFileRecycleBinEmpty"),
          detail: result ? `永久删除 ${result.removed} 项，失败 ${result.failed} 项` : "清空结果未确认",
          file: "回收站",
          success: result?.failed === 0,
          reason: error
        });
        results.push({ uuid: source.uuid, name: source.name, result, error });
      }
      return results;
    });
  } finally {
    clearingAllRecycleBins = false;
  }
});

router.post(
  "/recycle-bin/restore",
  speedLimit(3),
  permission({ level: ROLE.USER }),
  validator({ query: { daemonId: String, uuid: String }, body: { id: String } }),
  async (ctx) => {
    try {
      const { daemonId, instanceUuid, request } = getFileContext(ctx);
      const id = String(ctx.request.body.id);
      const result = await request.request("file/recycle_restore", { instanceUuid, id });
      logInstanceFileOperation(ctx, {
        type: "instance_file_restore",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileRestore"),
        detail: $t("TXT_CODE_operation_logger.fileTargetDetail", { target: result.path }),
        file: result.path,
        success: true
      });
      ctx.body = result;
    } catch (err) {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const id = String(ctx.request.body?.id ?? "");
      logInstanceFileOperation(ctx, {
        type: "instance_file_restore",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileRestore"),
        detail: $t("TXT_CODE_operation_logger.fileTargetDetail", { target: id }),
        file: id,
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

router.post(
  "/recycle-bin/empty",
  speedLimit(3),
  permission({ level: ROLE.USER }),
  validator({ query: { daemonId: String, uuid: String } }),
  async (ctx) => {
    const { daemonId, instanceUuid } = getFileIds(ctx);
    try {
      const { request } = getFileContext(ctx);
      const result = await request.request("file/recycle_empty", { instanceUuid });
      if (
        !result ||
        !Number.isInteger(result.total) ||
        !Number.isInteger(result.removed) ||
        !Number.isInteger(result.failed)
      ) {
        throw new Error("回收站清空结果无效");
      }

      logInstanceFileOperation(ctx, {
        type: "instance_file_delete",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileRecycleBinEmpty"),
        detail: `共 ${result.total} 项，永久删除 ${result.removed} 项，失败 ${result.failed} 项`,
        file: "回收站",
        success: result.failed === 0,
        level: result.failed > 0 ? "warning" : "info",
        reason: result.failed > 0 ? `${result.failed} 项删除失败` : undefined
      });
      ctx.body = result;
    } catch (err) {
      logInstanceFileOperation(ctx, {
        type: "instance_file_delete",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileRecycleBinEmpty"),
        detail: "清空回收站请求失败",
        file: "回收站",
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

router.put(
  "/chmod",
  permission({ level: ROLE.USER }),
  speedLimit(3),
  validator({
    query: { daemonId: String, uuid: String },
    body: { target: String, chmod: Number, deep: Boolean }
  }),
  async (ctx) => {
    try {
      const { daemonId, instanceUuid, request } = getFileContext(ctx);
      const target = String(ctx.request.body.target);
      const chmod = Number(ctx.request.body.chmod);
      const deep = Boolean(ctx.request.body.deep);
      const result = await request.request("file/chmod", {
        target,
        instanceUuid,
        chmod,
        deep
      });
      logInstanceFileOperation(ctx, {
        type: "instance_file_chmod",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileChmod"),
        detail: $t("TXT_CODE_operation_logger.fileChmodDetail", {
          target,
          chmod,
          deep: deep
            ? $t("TXT_CODE_operation_logger.yes")
            : $t("TXT_CODE_operation_logger.no")
        }),
        file: target,
        chmod,
        deep,
        success: true
      });
      ctx.body = result;
    } catch (err) {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const target = stringifyPath(ctx.request.body?.target);
      const chmod = Number(ctx.request.body?.chmod);
      const deep = Boolean(ctx.request.body?.deep);
      logInstanceFileOperation(ctx, {
        type: "instance_file_chmod",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileChmod"),
        detail: $t("TXT_CODE_operation_logger.fileChmodDetail", {
          target,
          chmod,
          deep: deep
            ? $t("TXT_CODE_operation_logger.yes")
            : $t("TXT_CODE_operation_logger.no")
        }),
        file: target,
        chmod,
        deep,
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

router.put(
  "/chmod_batch",
  permission({ level: ROLE.USER }),
  speedLimit(3),
  validator({
    query: { daemonId: String, uuid: String },
    body: { targets: Array, chmod: Number, deep: Boolean }
  }),
  async (ctx) => {
    try {
      const { daemonId, instanceUuid, request } = getFileContext(ctx);
      const targets = (ctx.request.body.targets as string[]).map((target) => String(target));
      const chmod = Number(ctx.request.body.chmod);
      const deep = Boolean(ctx.request.body.deep);
      const timeout = Math.min(5 * 60 * 1000, Math.max(15 * 1000, targets.length * 2 * 1000));
      const result = await request.request(
        "file/chmod_batch",
        {
          targets,
          instanceUuid,
          chmod,
          deep
        },
        timeout
      );
      logInstanceFileOperation(ctx, {
        type: "instance_file_chmod_batch",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileChmodBatch"),
        detail: $t("TXT_CODE_operation_logger.fileChmodBatchDetail", {
          targets: stringifyPathList(targets),
          chmod,
          deep: deep
            ? $t("TXT_CODE_operation_logger.yes")
            : $t("TXT_CODE_operation_logger.no")
        }),
        file: targets,
        chmod,
        deep,
        success: true
      });
      ctx.body = result;
    } catch (err) {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const targets = Array.isArray(ctx.request.body?.targets)
        ? (ctx.request.body.targets as unknown[]).map((target) => String(target))
        : [];
      const chmod = Number(ctx.request.body?.chmod);
      const deep = Boolean(ctx.request.body?.deep);
      logInstanceFileOperation(ctx, {
        type: "instance_file_chmod_batch",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileChmodBatch"),
        detail: $t("TXT_CODE_operation_logger.fileChmodBatchDetail", {
          targets: stringifyPathList(targets),
          chmod,
          deep: deep
            ? $t("TXT_CODE_operation_logger.yes")
            : $t("TXT_CODE_operation_logger.no")
        }),
        file: targets,
        chmod,
        deep,
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

router.post(
  "/touch",
  permission({ level: ROLE.USER }),
  speedLimit(3),
  validator({ query: { daemonId: String, uuid: String }, body: { target: String } }),
  async (ctx) => {
    try {
      const { daemonId, instanceUuid, request } = getFileContext(ctx);
      const target = String(ctx.request.body.target);
      const result = await request.request("file/touch", {
        target,
        instanceUuid
      });
      logInstanceFileOperation(ctx, {
        type: "instance_file_touch",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileTouch"),
        detail: $t("TXT_CODE_operation_logger.fileTargetDetail", { target }),
        file: target,
        success: true
      });
      ctx.body = result;
    } catch (err) {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const target = stringifyPath(ctx.request.body?.target);
      logInstanceFileOperation(ctx, {
        type: "instance_file_touch",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileTouch"),
        detail: $t("TXT_CODE_operation_logger.fileTargetDetail", { target }),
        file: target,
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

router.post(
  "/mkdir",
  permission({ level: ROLE.USER }),
  speedLimit(3),
  validator({ query: { daemonId: String, uuid: String }, body: { target: String } }),
  async (ctx) => {
    try {
      const { daemonId, instanceUuid, request } = getFileContext(ctx);
      const target = String(ctx.request.body.target);
      const result = await request.request("file/mkdir", {
        target,
        instanceUuid
      });
      logInstanceFileOperation(ctx, {
        type: "instance_file_mkdir",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileMkdir"),
        detail: $t("TXT_CODE_operation_logger.fileTargetDetail", { target }),
        file: target,
        success: true
      });
      ctx.body = result;
    } catch (err) {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const target = stringifyPath(ctx.request.body?.target);
      logInstanceFileOperation(ctx, {
        type: "instance_file_mkdir",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileMkdir"),
        detail: $t("TXT_CODE_operation_logger.fileTargetDetail", { target }),
        file: target,
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

router.put(
  "/",
  speedLimit(1),
  permission({ level: ROLE.USER }),
  validator({ query: { daemonId: String, uuid: String }, body: { target: String } }),
  async (ctx) => {
    try {
      const { daemonId, instanceUuid, request } = getFileContext(ctx);
      const target = String(ctx.request.body.target);
      const text = ctx.request.body.text;
      const result = await request.request(
        "file/edit",
        {
          instanceUuid,
          target,
          text
        },
        100000
      );
      logInstanceFileOperation(ctx, {
        type: "instance_file_update",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileUpdate"),
        detail: $t("TXT_CODE_operation_logger.fileUpdateDetail", {
          target,
          size: typeof text === "string" ? text.length : 0
        }),
        file: target,
        size: typeof text === "string" ? text.length : undefined,
        success: true
      });
      ctx.body = result;
    } catch (err) {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const target = stringifyPath(ctx.request.body?.target);
      const text = ctx.request.body?.text;
      logInstanceFileOperation(ctx, {
        type: "instance_file_update",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileUpdate"),
        detail: $t("TXT_CODE_operation_logger.fileUpdateDetail", {
          target,
          size: typeof text === "string" ? text.length : 0
        }),
        file: target,
        size: typeof text === "string" ? text.length : undefined,
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

router.post(
  "/copy",
  permission({ level: ROLE.USER }),
  speedLimit(3),
  validator({ query: { daemonId: String, uuid: String }, body: { targets: Array } }),
  async (ctx) => {
    try {
      const { daemonId, instanceUuid, request } = getFileContext(ctx);
      const targets = ctx.request.body.targets as [];
      const result = await request.request("file/copy", {
        instanceUuid,
        targets
      });
      logInstanceFileOperation(ctx, {
        type: "instance_file_copy",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileCopy"),
        detail: $t("TXT_CODE_operation_logger.filePairsDetail", {
          targets: stringifyPathPairs(targets)
        }),
        file: stringifyPathPairs(targets),
        success: isBatchOperationSuccessful(result),
        level: isBatchOperationSuccessful(result) ? "info" : "warning",
        reason: getBatchFailureSummary(result) || undefined
      });
      ctx.body = result;
    } catch (err) {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const targets = ctx.request.body?.targets;
      logInstanceFileOperation(ctx, {
        type: "instance_file_copy",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileCopy"),
        detail: $t("TXT_CODE_operation_logger.filePairsDetail", {
          targets: stringifyPathPairs(targets)
        }),
        file: stringifyPathPairs(targets),
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

router.post(
  "/download_from_url",
  permission({ level: ROLE.USER }),
  speedLimit(3),
  validator({
    query: { uuid: String, daemonId: String },
    body: { url: String, file_name: String }
  }),
  async (ctx) => {
    try {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const url = String(ctx.request.body.url);
      const fileName = String(ctx.request.body.file_name);

      const remoteService = RemoteServiceSubsystem.getInstance(daemonId);
      if (!remoteService) throw new Error($t("TXT_CODE_dd559000") + ` Daemon ID: ${daemonId}`);

      const downloadId = timeUuid();
      ctx.body = downloadId;

      logInstanceFileOperation(ctx, {
        type: "instance_file_download_from_url",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileDownloadFromUrl"),
        detail: $t("TXT_CODE_operation_logger.fileDownloadFromUrlDetail", {
          url,
          fileName
        }),
        file: fileName,
        url,
        fileName,
        taskId: downloadId,
        success: true
      });

      await new RemoteRequest(remoteService).request("file/download_from_url", {
        url,
        fileName,
        instanceUuid
      });
    } catch (err) {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const url = stringifyPath(ctx.request.body?.url);
      const fileName = stringifyPath(ctx.request.body?.file_name);
      logInstanceFileOperation(ctx, {
        type: "instance_file_download_from_url",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileDownloadFromUrl"),
        detail: $t("TXT_CODE_operation_logger.fileDownloadFromUrlDetail", {
          url,
          fileName
        }),
        file: fileName,
        url,
        fileName,
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

router.post(
  "/download_from_url_stop",
  speedLimit(3),
  permission({ level: ROLE.USER }),
  validator({
    query: { uuid: String, daemonId: String },
    body: { taskId: String }
  }),
  async (ctx) => {
    try {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const taskId = String(ctx.request.body.taskId);

      const remoteService = RemoteServiceSubsystem.getInstance(daemonId);
      if (!remoteService) throw new Error($t("TXT_CODE_dd559000") + ` Daemon ID: ${daemonId}`);

      const result = await new RemoteRequest(remoteService).request("file/download_from_url_stop", {
        taskId,
        instanceUuid
      });
      logInstanceFileOperation(ctx, {
        type: "instance_file_download_from_url_stop",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileDownloadFromUrlStop"),
        detail: $t("TXT_CODE_operation_logger.fileDownloadStopDetail", { taskId }),
        taskId,
        success: true
      });
      ctx.body = result;
    } catch (err) {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const taskId = stringifyPath(ctx.request.body?.taskId);
      logInstanceFileOperation(ctx, {
        type: "instance_file_download_from_url_stop",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileDownloadFromUrlStop"),
        detail: $t("TXT_CODE_operation_logger.fileDownloadStopDetail", { taskId }),
        taskId,
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

router.put(
  "/move",
  speedLimit(3),
  permission({ level: ROLE.USER }),
  validator({ query: { daemonId: String, uuid: String }, body: { targets: Array } }),
  async (ctx) => {
    try {
      const { daemonId, instanceUuid, request } = getFileContext(ctx);
      const targets = ctx.request.body.targets as [];
      const result = await request.request("file/move", {
        instanceUuid,
        targets
      });
      logInstanceFileOperation(ctx, {
        type: "instance_file_move",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileMove"),
        detail: $t("TXT_CODE_operation_logger.filePairsDetail", {
          targets: stringifyPathPairs(targets)
        }),
        file: stringifyPathPairs(targets),
        success: isBatchOperationSuccessful(result),
        level: isBatchOperationSuccessful(result) ? "info" : "warning",
        reason: getBatchFailureSummary(result) || undefined
      });
      ctx.body = result;
    } catch (err) {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const targets = ctx.request.body?.targets;
      logInstanceFileOperation(ctx, {
        type: "instance_file_move",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileMove"),
        detail: $t("TXT_CODE_operation_logger.filePairsDetail", {
          targets: stringifyPathPairs(targets)
        }),
        file: stringifyPathPairs(targets),
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

router.delete(
  "/",
  speedLimit(3),
  permission({ level: ROLE.USER }),
  validator({ query: { daemonId: String, uuid: String }, body: { targets: Object } }),
  async (ctx) => {
    try {
      const { daemonId, instanceUuid, request } = getFileContext(ctx);
      const targets = ctx.request.body.targets;
      const result = await request.request("file/delete", {
        instanceUuid,
        targets
      });
      logInstanceFileOperation(ctx, {
        type: "instance_file_delete",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileDelete"),
        detail: $t("TXT_CODE_operation_logger.fileTargetsDetail", {
          targets: stringifyPathList(targets)
        }),
        file: Array.isArray(targets) ? targets.map((target) => String(target)) : stringifyPath(targets),
        success: isBatchOperationSuccessful(result),
        level: isBatchOperationSuccessful(result) ? "warning" : "error",
        reason: getBatchFailureSummary(result) || undefined
      });
      ctx.body = result;
    } catch (err) {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const targets = ctx.request.body?.targets;
      logInstanceFileOperation(ctx, {
        type: "instance_file_delete",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileDelete"),
        detail: $t("TXT_CODE_operation_logger.fileTargetsDetail", {
          targets: stringifyPathList(targets)
        }),
        file: Array.isArray(targets) ? targets.map((target) => String(target)) : stringifyPath(targets),
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

router.post(
  "/compress",
  speedLimit(3),
  permission({ level: ROLE.USER }),
  validator({
    query: { daemonId: String, uuid: String },
    body: { source: String, targets: Object, type: Number, code: String }
  }),
  async (ctx) => {
    try {
      const { daemonId, instanceUuid, request } = getFileContext(ctx);
      const source = String(ctx.request.body.source);
      const targets = ctx.request.body.targets;
      const type = Number(ctx.request.body.type);
      const code = String(ctx.request.body.code);
      const res = await request.request(
        "file/compress",
        {
          instanceUuid,
          targets,
          source,
          type,
          code
        },
        0
      );
      const isCompress = type === 1;
      const action = isCompress
        ? $t("TXT_CODE_operation_logger.actionFileCompress")
        : $t("TXT_CODE_operation_logger.actionFileUnzip");
      logInstanceFileOperation(ctx, {
        type: isCompress ? "instance_file_compress" : "instance_file_unzip",
        daemonId,
        instanceUuid,
        action,
        detail: $t("TXT_CODE_operation_logger.fileCompressDetail", {
          source,
          targets: stringifyPathList(targets),
          code
        }),
        file: stringifyPathList(targets),
        source,
        success: true
      });
      ctx.body = res;
    } catch (err) {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const source = stringifyPath(ctx.request.body?.source);
      const targets = ctx.request.body?.targets;
      const type = Number(ctx.request.body?.type);
      const code = String(ctx.request.body?.code || "");
      const isCompress = type === 1;
      const action = isCompress
        ? $t("TXT_CODE_operation_logger.actionFileCompress")
        : $t("TXT_CODE_operation_logger.actionFileUnzip");
      logInstanceFileOperation(ctx, {
        type: isCompress ? "instance_file_compress" : "instance_file_unzip",
        daemonId,
        instanceUuid,
        action,
        detail: $t("TXT_CODE_operation_logger.fileCompressDetail", {
          source,
          targets: stringifyPathList(targets),
          code
        }),
        file: stringifyPathList(targets),
        source,
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

router.all(
  "/download",
  permission({ level: ROLE.USER }),
  speedLimit(3),
  validator({ query: { uuid: String, daemonId: String, file_name: String } }),
  async (ctx) => {
    try {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const fileName = String(ctx.query.file_name);
      const remoteService = RemoteServiceSubsystem.getInstance(daemonId);
      if (!remoteService) throw new Error($t("TXT_CODE_dd559000") + ` Daemon ID: ${daemonId}`);
      const addr = remoteService.config.fullAddr;
      const remoteMappings = remoteService.config.getConvertedRemoteMappings();
      const password = timeUuid();
      await new RemoteRequest(remoteService).request("passport/register", {
        name: "download",
        password: password,
        parameter: {
          fileName,
          instanceUuid
        }
      });
      logInstanceFileOperation(ctx, {
        type: "instance_file_download",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileDownload"),
        detail: $t("TXT_CODE_operation_logger.fileTargetDetail", { target: fileName }),
        file: fileName,
        success: true
      });
      ctx.body = {
        password,
        addr,
        remoteMappings
      };
    } catch (err) {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const fileName = stringifyPath(ctx.query.file_name);
      logInstanceFileOperation(ctx, {
        type: "instance_file_download",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileDownload"),
        detail: $t("TXT_CODE_operation_logger.fileTargetDetail", { target: fileName }),
        file: fileName,
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

router.all(
  "/upload",
  permission({ level: ROLE.USER }),
  validator({ query: { uuid: String, daemonId: String, upload_dir: String } }),
  async (ctx) => {
    try {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const uploadDir = String(ctx.query.upload_dir);
      const remoteService = RemoteServiceSubsystem.getInstance(daemonId);
      if (!remoteService) throw new Error($t("TXT_CODE_dd559000") + ` Daemon ID: ${daemonId}`);
      const addr = remoteService.config.fullAddr;
      const remoteMappings = remoteService.config.getConvertedRemoteMappings();
      const password = timeUuid();
      await new RemoteRequest(remoteService).request("passport/register", {
        name: "upload",
        password: password,
        parameter: {
          uploadDir,
          instanceUuid
        }
      });
      logInstanceFileOperation(ctx, {
        type: "instance_file_upload",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileUpload"),
        detail: $t("TXT_CODE_operation_logger.fileUploadDetail", { uploadDir }),
        file: uploadDir,
        uploadDir,
        success: true
      });
      ctx.body = {
        password,
        addr,
        remoteMappings
      };
    } catch (err) {
      const { daemonId, instanceUuid } = getFileIds(ctx);
      const uploadDir = stringifyPath(ctx.query.upload_dir);
      logInstanceFileOperation(ctx, {
        type: "instance_file_upload",
        daemonId,
        instanceUuid,
        action: $t("TXT_CODE_operation_logger.actionFileUpload"),
        detail: $t("TXT_CODE_operation_logger.fileUploadDetail", { uploadDir }),
        file: uploadDir,
        uploadDir,
        success: false,
        level: "error",
        reason: getErrorMessage(err)
      });
      ctx.body = err;
    }
  }
);

export default router;
