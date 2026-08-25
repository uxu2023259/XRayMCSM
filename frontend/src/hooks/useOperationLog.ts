import { computed, ref } from "vue";
import { getOperationLog } from "@/services/apis/operationLog";
import { t } from "@/lang/i18n";
import type { OperationLoggerItem } from "@/types/operationLog";

type TextRenderResult = {
  text: string;
  data: string[];
};

type OperationRenderer = {
  [K in OperationLoggerItem["type"]]: (
    // This variable is actually used internally. Fix the plugin's false positive error.
    // eslint-disable-next-line no-unused-vars
    item: Extract<OperationLoggerItem, { type: K }>
  ) => TextRenderResult;
};

const toLogText = (value: unknown) => {
  if (Array.isArray(value)) return value.map((item) => String(item)).join("；");
  if (value === undefined || value === null || value === "") return "--";
  return String(value);
};

const renderMap: OperationRenderer = {
  instance_start: (item) => ({
    text: t("TXT_CODE_e4605c4"),
    data: [item.operator_name || item.operation_id, item.instance_name || item.instance_id]
  }),
  instance_stop: (item) => ({
    text: t("TXT_CODE_48c286cc"),
    data: [item.operator_name || item.operation_id, item.instance_name || item.instance_id]
  }),
  instance_restart: (item) => ({
    text: t("TXT_CODE_fa7002ef"),
    data: [item.operator_name || item.operation_id, item.instance_name || item.instance_id]
  }),
  instance_update: (item) => ({
    text: t("TXT_CODE_e1454ba7"),
    data: [item.operator_name || item.operation_id, item.instance_name || item.instance_id]
  }),
  instance_kill: (item) => ({
    text: t("TXT_CODE_ee54440"),
    data: [item.operator_name || item.operation_id, item.instance_name || item.instance_id]
  }),
  instance_config_change: (item) => ({
    text: t("TXT_CODE_30fcc19a"),
    data: [item.operator_name || item.operation_id, item.instance_name || item.instance_id]
  }),
  instance_create: (item) => ({
    text: t("TXT_CODE_9ab6fd"),
    data: [item.operator_name || item.operation_id, item.instance_name || item.instance_id]
  }),
  instance_delete: (item) => ({
    text: t("TXT_CODE_61b6facb"),
    data: [item.operator_name || item.operation_id, item.instance_name || item.instance_id]
  }),
  instance_file_download_from_url: (item) => ({
    text: t("TXT_CODE_operation_logger.frontendDownloadFromUrl"),
    data: [
      item.operator_name || item.operation_id,
      item.instance_name || item.instance_id,
      item.url || "--",
      item.fileName || "--"
    ]
  }),
  instance_file_download_from_url_stop: (item) => ({
    text: t("TXT_CODE_operation_logger.frontendDownloadStop"),
    data: [
      item.operator_name || item.operation_id,
      item.instance_name || item.instance_id,
      item.taskId || item.file || "--"
    ]
  }),
  instance_file_upload: (item) => ({
    text: t("TXT_CODE_58e4a9bd"),
    data: [
      item.operator_name || item.operation_id,
      item.instance_name || item.instance_id,
      item.file || item.upload_dir || ""
    ]
  }),
  instance_file_update: (item) => ({
    text: t("TXT_CODE_c5687e56"),
    data: [
      item.operator_name || item.operation_id,
      item.instance_name || item.instance_id,
      item.file || "--"
    ]
  }),
  instance_file_download: (item) => ({
    text: t("TXT_CODE_6f43f95f"),
    data: [
      item.operator_name || item.operation_id,
      item.instance_name || item.instance_id,
      item.file
    ]
  }),
  instance_file_delete: (item) => ({
    text: t("TXT_CODE_de567e84"),
    data: [
      item.operator_name || item.operation_id,
      item.instance_name || item.instance_id,
      toLogText(item.file)
    ]
  }),
  instance_file_touch: (item) => ({
    text: t("TXT_CODE_operation_logger.frontendTouch"),
    data: [item.operator_name || item.operation_id, item.instance_name || item.instance_id, item.file]
  }),
  instance_file_mkdir: (item) => ({
    text: t("TXT_CODE_operation_logger.frontendMkdir"),
    data: [item.operator_name || item.operation_id, item.instance_name || item.instance_id, item.file]
  }),
  instance_file_chmod: (item) => ({
    text: t("TXT_CODE_operation_logger.frontendChmod"),
    data: [
      item.operator_name || item.operation_id,
      item.instance_name || item.instance_id,
      item.file,
      toLogText(item.chmod)
    ]
  }),
  instance_file_chmod_batch: (item) => ({
    text: t("TXT_CODE_operation_logger.frontendChmodBatch"),
    data: [
      item.operator_name || item.operation_id,
      item.instance_name || item.instance_id,
      toLogText(item.file),
      toLogText(item.chmod)
    ]
  }),
  instance_file_copy: (item) => ({
    text: t("TXT_CODE_operation_logger.frontendCopy"),
    data: [item.operator_name || item.operation_id, item.instance_name || item.instance_id, item.file]
  }),
  instance_file_move: (item) => ({
    text: t("TXT_CODE_operation_logger.frontendMove"),
    data: [item.operator_name || item.operation_id, item.instance_name || item.instance_id, item.file]
  }),
  instance_file_compress: (item) => ({
    text: t("TXT_CODE_operation_logger.frontendCompress"),
    data: [item.operator_name || item.operation_id, item.instance_name || item.instance_id, item.file]
  }),
  instance_file_unzip: (item) => ({
    text: t("TXT_CODE_operation_logger.frontendUnzip"),
    data: [
      item.operator_name || item.operation_id,
      item.instance_name || item.instance_id,
      item.source || item.file
    ]
  }),
  instance_task_create: (item) => ({
    text: t("TXT_CODE_5ddb00f2"),
    data: [
      item.operator_name || item.operation_id,
      item.instance_name || item.instance_id,
      item.task_name
    ]
  }),
  instance_task_delete: (item) => ({
    text: t("TXT_CODE_41f86ac"),
    data: [
      item.operator_name || item.operation_id,
      item.instance_name || item.instance_id,
      item.task_name
    ]
  }),
  daemon_create: (item) => ({
    text: t("TXT_CODE_f7969e5a"),
    data: [item.operator_name || item.operation_id, item.daemon_id]
  }),
  daemon_remove: (item) => ({
    text: t("TXT_CODE_384d278f"),
    data: [item.operator_name || item.operation_id, item.daemon_id]
  }),
  daemon_config_change: (item) => ({
    text: t("TXT_CODE_b6ac7af4"),
    data: [item.operator_name || item.operation_id, item.daemon_id]
  }),
  user_create: (item) => ({
    text: t("TXT_CODE_faa1962b"),
    data: [item.operator_name || item.operation_id, item.target_user_name]
  }),
  user_delete: (item) => ({
    text: t("TXT_CODE_cd76bc9"),
    data: [item.operator_name || item.operation_id, item.target_user_name]
  }),
  user_config_change: (item) => ({
    text: t("TXT_CODE_5564bc4c"),
    data: [item.operator_name || item.operation_id]
  }),
  user_login: (item) => ({
    text: t("TXT_CODE_31a48870") + ` (${item.operator_ip})`,
    data: [
      item.operator_name || item.operation_id,
      item.login_result ? t("TXT_CODE_43fcaf94") : t("TXT_CODE_56c686f8")
    ]
  }),
  system_config_change: (item) => ({
    text: t("TXT_CODE_d6312bd5"),
    data: [item.operator_name || item.operation_id]
  })
};

export const useOperationLog = () => {
  const logs = ref<OperationLoggerItem[]>([]);

  const levelColors = {
    info: "blue",
    warning: "orange",
    error: "red",
    unknown: "gray"
  };

  const fetchData = async (limit?: number) => {
    const { execute } = getOperationLog();
    const data = await execute({
      params: limit ? { limit } : undefined,
      forceRequest: true
    });
    logs.value = [...(data.value || [])].reverse();
  };

  const generateTextByItem = (item: OperationLoggerItem) => {
    if (item.operation_detail) return item.operation_detail;
    const handler = renderMap[item.type];
    if (!handler) return t("TXT_CODE_43df9305");
    const { text, data } = handler(item as any);
    let i = 0;
    return text.replace(/\<\<\s*[\w_]+\s*\>\>/g, () => data[i++] ?? "--");
  };

  const getColorByLevel = (level: OperationLoggerItem["operation_level"]) => {
    return levelColors[level] ?? levelColors.unknown;
  };

  const formattedLogs = computed(() => {
    return logs.value.map((item) => {
      return {
        ...item,
        color: getColorByLevel(item.operation_level),
        text: generateTextByItem(item)
      };
    });
  });

  return { fetchData, logs, getColorByLevel, generateTextByItem, formattedLogs };
};
