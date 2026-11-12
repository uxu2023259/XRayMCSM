import type Koa from "koa";
import { $t } from "../i18n";
import { operationLogger } from "./operation_logger";
import { getUserNameBySession, getUserUuid } from "./passport_service";

type InstanceFileOperationType =
  | "instance_file_download_from_url"
  | "instance_file_download_from_url_stop"
  | "instance_file_upload"
  | "instance_file_update"
  | "instance_file_download"
  | "instance_file_delete"
  | "instance_file_restore"
  | "instance_file_touch"
  | "instance_file_mkdir"
  | "instance_file_chmod"
  | "instance_file_chmod_batch"
  | "instance_file_copy"
  | "instance_file_move"
  | "instance_file_compress"
  | "instance_file_unzip";

type FileOperationLogOptions = {
  type: InstanceFileOperationType;
  daemonId: string;
  instanceUuid: string;
  action: string;
  detail: string;
  file?: string | string[];
  source?: string;
  url?: string;
  fileName?: string;
  uploadDir?: string;
  taskId?: string;
  chmod?: number;
  deep?: boolean;
  size?: number;
  level?: "info" | "warning" | "error";
  success?: boolean;
  reason?: string;
};

export function getErrorMessage(err: unknown) {
  if (err instanceof Error) return err.message;
  return String(err);
}

function getOperatorName(ctx: Koa.ParameterizedContext) {
  return getUserNameBySession(ctx) || $t("TXT_CODE_operation_logger.unknownUser");
}

function trimLogText(text: string, maxLength = 4000) {
  if (text.length <= maxLength) return text;
  return (
    text.slice(0, maxLength) +
    $t("TXT_CODE_operation_logger.truncated", { count: text.length - maxLength })
  );
}

export function stringifyPath(value: unknown) {
  if (value === undefined || value === null || value === "")
    return $t("TXT_CODE_operation_logger.unknownPath");
  return String(value);
}

export function stringifyPathList(targets: unknown) {
  if (!Array.isArray(targets)) return stringifyPath(targets);
  const items = targets.map((target) => stringifyPath(target));
  const visibleItems = items.slice(0, 50);
  const suffix =
    items.length > visibleItems.length
      ? $t("TXT_CODE_operation_logger.moreItems", {
          count: items.length - visibleItems.length
        })
      : "";
  return trimLogText(visibleItems.join("；") + suffix);
}

export function stringifyPathPairs(targets: unknown) {
  if (!Array.isArray(targets)) return stringifyPath(targets);
  const items = targets.map((target) => {
    if (Array.isArray(target)) {
      return $t("TXT_CODE_operation_logger.pathPair", {
        source: stringifyPath(target[0]),
        target: stringifyPath(target[1])
      });
    }
    return stringifyPath(target);
  });
  const visibleItems = items.slice(0, 50);
  const suffix =
    items.length > visibleItems.length
      ? $t("TXT_CODE_operation_logger.moreItems", {
          count: items.length - visibleItems.length
        })
      : "";
  return trimLogText(visibleItems.join("；") + suffix);
}

export function logInstanceFileOperation(
  ctx: Koa.ParameterizedContext,
  options: FileOperationLogOptions
) {
  try {
    const operatorUuid = getUserUuid(ctx);
    const operatorName = getOperatorName(ctx);
    const resultText =
      options.success === false
        ? $t("TXT_CODE_operation_logger.resultFailed")
        : options.success === true
          ? $t("TXT_CODE_operation_logger.resultSuccess")
          : $t("TXT_CODE_operation_logger.resultSubmitted");
    const reasonText = options.reason
      ? $t("TXT_CODE_operation_logger.reason", { reason: options.reason })
      : "";
    const operationDetail = $t("TXT_CODE_operation_logger.detail", {
      operatorName,
      operatorUuid: operatorUuid || $t("TXT_CODE_operation_logger.unknownUser"),
      operatorIp: ctx.ip || $t("TXT_CODE_operation_logger.unknownIp"),
      daemonId: options.daemonId,
      instanceId: options.instanceUuid,
      action: options.action,
      result: resultText,
      detail: options.detail,
      reason: reasonText
    });
    const payload: Record<string, unknown> = {
      operator_ip: ctx.ip,
      operator_name: operatorName,
      operator_uuid: operatorUuid || undefined,
      instance_id: options.instanceUuid,
      daemon_id: options.daemonId,
      operation_detail: trimLogText(operationDetail),
      operation_result: resultText,
      operation_reason: options.reason,
      file: options.file
    };
    if (options.source !== undefined) payload.source = options.source;
    if (options.url !== undefined) payload.url = options.url;
    if (options.fileName !== undefined) payload.fileName = options.fileName;
    if (options.uploadDir !== undefined) payload.upload_dir = options.uploadDir;
    if (options.taskId !== undefined) payload.taskId = options.taskId;
    if (options.chmod !== undefined) payload.chmod = options.chmod;
    if (options.deep !== undefined) payload.deep = options.deep;
    if (options.size !== undefined) payload.size = options.size;

    operationLogger.log(options.type as any, payload as any, options.level);
  } catch {
    // 日志记录不能影响原本的文件操作结果。
  }
}
