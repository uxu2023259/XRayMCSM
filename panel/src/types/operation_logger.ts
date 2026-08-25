export enum OperationLoggerAction {
  InstanceStart = "instance_start",
  InstanceStop = "instance_stop",
  InstanceRestart = "instance_restart",
  InstanceUpdate = "instance_update",
  InstanceKill = "instance_kill",
  InstanceConfigChange = "instance_config_change",
  InstanceCreate = "instance_create",
  InstanceDelete = "instance_delete",
  InstanceFileDownloadFromUrl = "instance_file_download_from_url",
  InstanceFileDownloadFromUrlStop = "instance_file_download_from_url_stop",
  InstanceFileUpload = "instance_file_upload",
  InstanceFileUpdate = "instance_file_update",
  InstanceFileDownload = "instance_file_download",
  InstanceFileDelete = "instance_file_delete",
  InstanceFileTouch = "instance_file_touch",
  InstanceFileMkdir = "instance_file_mkdir",
  InstanceFileChmod = "instance_file_chmod",
  InstanceFileChmodBatch = "instance_file_chmod_batch",
  InstanceFileCopy = "instance_file_copy",
  InstanceFileMove = "instance_file_move",
  InstanceFileCompress = "instance_file_compress",
  InstanceFileUnzip = "instance_file_unzip",
  InstanceTaskCreate = "instance_task_create",
  InstanceTaskDelete = "instance_task_delete",
  DaemonCreate = "daemon_create",
  DaemonRemove = "daemon_remove",
  DaemonConfigChange = "daemon_config_change",
  UserCreate = "user_create",
  UserDelete = "user_delete",
  UserConfigChange = "user_config_change",
  UserLogin = "user_login",
  SystemConfigChange = "system_config_change"
}

export type GlobalGeneralOptions = {
  operation_id: string;
  operation_time: string;
  operation_level: "info" | "warning" | "error";
  operator_ip: string;
  operator_name?: string;
  operator_uuid?: string;
  operation_detail?: string;
  operation_result?: string;
  operation_reason?: string;
};

export type InstanceGeneralOptions = {
  instance_id: string;
  daemon_id: string;
  instance_name?: string;
} & GlobalGeneralOptions;

export type InstanceStartOptions = {
  type: "instance_start";
} & InstanceGeneralOptions;

export type InstanceStopOptions = {
  type: "instance_stop";
} & InstanceGeneralOptions;

export type InstanceRestartOptions = {
  type: "instance_restart";
} & InstanceGeneralOptions;

export type InstanceUpdateOptions = {
  type: "instance_update";
} & InstanceGeneralOptions;

export type InstanceKillOptions = {
  type: "instance_kill";
} & InstanceGeneralOptions;

export type InstanceConfigChangeOptions = {
  type: "instance_config_change";
} & InstanceGeneralOptions;

export type InstanceCreateOptions = {
  type: "instance_create";
} & InstanceGeneralOptions;

export type InstanceDeleteOptions = {
  type: "instance_delete";
} & InstanceGeneralOptions;

export type InstanceFileDownloadFromUrlOptions = {
  type: "instance_file_download_from_url";
  url?: string;
  fileName?: string;
} & InstanceGeneralOptions;

export type InstanceFileDownloadFromUrlStopOptions = {
  type: "instance_file_download_from_url_stop";
  taskId?: string;
  file?: string;
} & InstanceGeneralOptions;

export type InstanceFileUploadOptions = {
  type: "instance_file_upload";
  file?: string;
  upload_dir?: string;
} & InstanceGeneralOptions;

export type InstanceFileUpdateOptions = {
  type: "instance_file_update";
  file?: string;
  size?: number;
} & InstanceGeneralOptions;

export type InstanceFileDownloadOptions = {
  type: "instance_file_download";
  file: string;
} & InstanceGeneralOptions;

export type InstanceFileDeleteOptions = {
  type: "instance_file_delete";
  file: string | string[];
} & InstanceGeneralOptions;

export type InstanceFileTouchOptions = {
  type: "instance_file_touch";
  file: string;
} & InstanceGeneralOptions;

export type InstanceFileMkdirOptions = {
  type: "instance_file_mkdir";
  file: string;
} & InstanceGeneralOptions;

export type InstanceFileChmodOptions = {
  type: "instance_file_chmod";
  file: string;
  chmod?: number;
  deep?: boolean;
} & InstanceGeneralOptions;

export type InstanceFileChmodBatchOptions = {
  type: "instance_file_chmod_batch";
  file: string | string[];
  chmod?: number;
  deep?: boolean;
} & InstanceGeneralOptions;

export type InstanceFileCopyOptions = {
  type: "instance_file_copy";
  file: string;
} & InstanceGeneralOptions;

export type InstanceFileMoveOptions = {
  type: "instance_file_move";
  file: string;
} & InstanceGeneralOptions;

export type InstanceFileCompressOptions = {
  type: "instance_file_compress";
  file: string;
  source?: string;
} & InstanceGeneralOptions;

export type InstanceFileUnzipOptions = {
  type: "instance_file_unzip";
  file: string;
  source?: string;
} & InstanceGeneralOptions;

export type InstanceTaskCreateOptions = {
  type: "instance_task_create";
  task_name: string;
} & InstanceGeneralOptions;

export type InstanceTaskDeleteOptions = {
  type: "instance_task_delete";
  task_name: string;
} & InstanceGeneralOptions;

export type DaemonCreateOptions = {
  type: "daemon_create";
  daemon_id: string;
} & GlobalGeneralOptions;

export type DaemonRemoveOptions = {
  type: "daemon_remove";
  daemon_id: string;
} & GlobalGeneralOptions;

export type DaemonConfigChangeOptions = {
  type: "daemon_config_change";
  daemon_id: string;
} & GlobalGeneralOptions;

export type UserCreateOptions = {
  type: "user_create";
  target_user_name: string;
} & GlobalGeneralOptions;

export type UserDeleteOptions = {
  type: "user_delete";
  target_user_name: string;
} & GlobalGeneralOptions;

export type UserConfigChangeOptions = {
  type: "user_config_change";
} & GlobalGeneralOptions;

export type UserLoginOptions = {
  type: "user_login";
  login_result: boolean;
  login_method?: string;
} & GlobalGeneralOptions;

export type SystemConfigChangeOptions = {
  type: "system_config_change";
} & GlobalGeneralOptions;

export type OperationLoggerItem =
  | InstanceStartOptions
  | InstanceStopOptions
  | InstanceRestartOptions
  | InstanceUpdateOptions
  | InstanceKillOptions
  | InstanceConfigChangeOptions
  | InstanceCreateOptions
  | InstanceDeleteOptions
  | InstanceFileDownloadFromUrlOptions
  | InstanceFileDownloadFromUrlStopOptions
  | InstanceFileUploadOptions
  | InstanceFileUpdateOptions
  | InstanceFileDownloadOptions
  | InstanceFileDeleteOptions
  | InstanceFileTouchOptions
  | InstanceFileMkdirOptions
  | InstanceFileChmodOptions
  | InstanceFileChmodBatchOptions
  | InstanceFileCopyOptions
  | InstanceFileMoveOptions
  | InstanceFileCompressOptions
  | InstanceFileUnzipOptions
  | InstanceTaskCreateOptions
  | InstanceTaskDeleteOptions
  | DaemonCreateOptions
  | DaemonRemoveOptions
  | DaemonConfigChangeOptions
  | UserCreateOptions
  | UserDeleteOptions
  | UserConfigChangeOptions
  | UserLoginOptions
  | SystemConfigChangeOptions;

export type OperationLoggerItemPayload = {
  [T in OperationLoggerItem["type"]]: Omit<Extract<OperationLoggerItem, { type: T }>, "type">
};
