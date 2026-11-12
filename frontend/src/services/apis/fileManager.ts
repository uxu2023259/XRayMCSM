import { useDefineApi } from "@/stores/useDefineApi";
import type { RemoteMappingEntry } from "@/tools/protocol";
import type {
  BatchFileOperationResult,
  RecycleBinEmptyResult,
  RecycleBinItem,
  RecycleBinPage
} from "@/types/fileManager";

export const fileList = useDefineApi<
  {
    params: {
      daemonId: string;
      uuid: string;
      target: string;
      page: number;
      page_size: number;
      file_name: string;
    };
  },
  {
    items: {
      name: string;
      size: number;
      time: string;
      type: number;
      mode: number;
    }[];
    page: number;
    pageSize: number;
    total: number;
    absolutePath: string;
  }
>({
  url: "/api/files/list",
  method: "GET"
});

export const getFileStatus = useDefineApi<
  {
    params: {
      uuid: string;
      daemonId: string;
    };
  },
  {
    instanceFileTask: number;
    globalFileTask: number;
    downloadFileFromURLTask: number;
    downloadTasks?: {
      taskId: string;
      path: string;
      total: number;
      current: number;
      status: number;
      error?: string;
    }[];
    platform: string;
    isGlobalInstance: boolean;
    disks: string[];
  }
>({
  url: "/api/files/status",
  method: "GET"
});

export const addFolder = useDefineApi<
  {
    data: {
      target: string;
    };
    params: {
      uuid: string;
      daemonId: string;
    };
  },
  boolean
>({
  url: "/api/files/mkdir",
  method: "POST"
});

export const touchFile = useDefineApi<
  {
    data: {
      target: string;
    };
    params: {
      uuid: string;
      daemonId: string;
    };
  },
  boolean
>({
  url: "/api/files/touch",
  method: "POST"
});

export const deleteFile = useDefineApi<
  {
    params: {
      uuid: string;
      daemonId: string;
    };
    data: {
      targets: string[];
    };
  },
  BatchFileOperationResult
>({
  url: "/api/files",
  method: "DELETE"
});

export const getRecycleBin = useDefineApi<
  {
    params: {
      uuid: string;
      daemonId: string;
      page: number;
      page_size: number;
    };
  },
  RecycleBinPage
>({
  url: "/api/files/recycle-bin",
  method: "GET"
});

export const restoreRecycleBinItem = useDefineApi<
  {
    params: {
      uuid: string;
      daemonId: string;
    };
    data: { id: string };
  },
  RecycleBinItem
>({
  url: "/api/files/recycle-bin/restore",
  method: "POST"
});

export const emptyRecycleBin = useDefineApi<
  {
    params: {
      uuid: string;
      daemonId: string;
    };
    data: Record<string, never>;
  },
  RecycleBinEmptyResult
>({
  url: "/api/files/recycle-bin/empty",
  method: "POST"
});

export const copyFile = useDefineApi<
  {
    params: {
      uuid: string;
      daemonId: string;
    };
    data: {
      targets: string[][];
    };
  },
  BatchFileOperationResult
>({
  url: "/api/files/copy",
  method: "POST"
});

export const moveFile = useDefineApi<
  {
    params: {
      uuid: string;
      daemonId: string;
    };
    data: {
      targets: string[][];
    };
  },
  BatchFileOperationResult
>({
  url: "/api/files/move",
  method: "PUT"
});

export const compressFile = useDefineApi<
  {
    params: {
      uuid: string;
      daemonId: string;
    };
    data: {
      type: number;
      targets: string[] | string;
      source: string;
      code: string;
    };
  },
  boolean
>({
  url: "/api/files/compress",
  method: "POST",
  timeout: Number.MAX_SAFE_INTEGER
});

export const downloadFromUrl = useDefineApi<
  {
    params: {
      daemonId: string;
      uuid: string;
    };
    data: {
      url: string;
      file_name: string;
    };
  },
  {
    error?: string;
  }
>({
  url: "/api/files/download_from_url",
  method: "POST"
});

export const downloadFromUrlStop = useDefineApi<
  {
    params: {
      daemonId: string;
      uuid: string;
    };
    data: {
      taskId?: string;
      fileName?: string;
    };
  },
  boolean
>({
  url: "/api/files/download_from_url_stop",
  method: "POST"
});

export const uploadAddress = useDefineApi<
  {
    params: {
      upload_dir: string;
      daemonId: string;
      uuid: string;
      file_name?: string;
    };
  },
  {
    password: string;
    addr: string;
    remoteMappings: RemoteMappingEntry[];
  }
>({
  url: "/api/files/upload",
  method: "POST"
});

export const uploadFile = useDefineApi<
  {
    params:
      | {
          overwrite: boolean;
          filename: string;
          size: number;
          sum: string;
          unzip?: boolean;
          code?: string;
        }
      | { stop: boolean };
  },
  {
    id?: string;
    received?: { start: number; end: number }[];
  }
>({
  method: "POST"
});

export const uploadFilePiece = useDefineApi<
  {
    data: FormData;
    params: {
      offset: number;
    };
  },
  any
>({
  method: "POST",
  headers: { "Content-Type": "multipart/form-data" },
  timeout: Number.MAX_SAFE_INTEGER
});

export const downloadAddress = useDefineApi<
  {
    params: {
      file_name: string;
      daemonId: string;
      uuid: string;
    };
  },
  {
    password: string;
    addr: string;
    remoteMappings: RemoteMappingEntry[];
  }
>({
  url: "/api/files/download",
  method: "POST"
});

export const fileContent = useDefineApi<
  {
    params: {
      daemonId: string;
      uuid: string;
    };
    data: {
      target: string;
      text?: string;
    };
  },
  string
>({
  url: "/api/files",
  method: "PUT",
  timeout: Number.MAX_SAFE_INTEGER
});

export const changePermission = useDefineApi<
  {
    params: {
      daemonId: string;
      uuid: string;
    };
    data: {
      chmod: number;
      deep: boolean;
      target: string;
    };
  },
  boolean
>({
  url: "/api/files/chmod",
  method: "PUT"
});

export const changePermissionBatch = useDefineApi<
  {
    params: {
      daemonId: string;
      uuid: string;
    };
    data: {
      chmod: number;
      deep: boolean;
      targets: string[];
    };
  },
  {
    success: number;
    failed: number;
    total: number;
    results: {
      target: string;
      success: boolean;
      error?: string;
    }[];
  }
>({
  url: "/api/files/chmod_batch",
  method: "PUT"
});
