import { openLoadingDialog, useImageViewerDialog } from "@/components/fc";
import OverwriteFilesPopUpContent from "@/components/OverwriteFilesPopUpContent.vue";

import {
  addFolder as addFolderApi,
  changePermission as changePermissionApi,
  changePermissionBatch as changePermissionBatchApi,
  compressFile as compressFileApi,
  copyFile as copyFileApi,
  deleteFile as deleteFileApi,
  downloadAddress,
  downloadFromUrl as downloadFromUrlApi,
  downloadFromUrlStop as downloadFromUrlStopApi,
  emptyRecycleBin as emptyRecycleBinApi,
  getRecycleBin as getRecycleBinApi,
  fileList as getFileListApi,
  getFileStatus as getFileStatusApi,
  moveFile as moveFileApi,
  restoreRecycleBinItem as restoreRecycleBinItemApi,
  touchFile as touchFileApi,
  uploadAddress
} from "@/services/apis/fileManager";
import uploadService from "@/services/uploadService";
import { convertFileSize } from "@/tools/fileSize";
import { compressFolder, scanDirectory, type ScanItem } from "@/tools/folderUploader";
import { number2permission, permission2number } from "@/tools/permission";
import { mapDaemonAddress, parseForwardAddress, type RemoteMappingEntry } from "@/tools/protocol";
import { removeTrail } from "@/tools/string";
import { reportErrorMsg } from "@/tools/validator";
import type {
  Breadcrumb,
  DataType,
  DownloadFileConfigItem,
  FileStatus,
  OperationForm,
  Permission,
  RecycleBinItem
} from "@/types/fileManager";
import { useLocalStorage } from "@vueuse/core";
import { message, Modal } from "ant-design-vue";
import type { Key } from "ant-design-vue/es/table/interface";
import { v4 } from "uuid";
import { computed, createVNode, onMounted, reactive, ref, type VNodeRef } from "vue";

export function getFileConfigAddr(config: { addr: string; remoteMappings?: RemoteMappingEntry[] }) {
  let addr = config.addr;
  if (config.remoteMappings) {
    const mapped = mapDaemonAddress(config.remoteMappings);
    if (mapped) {
      addr = mapped.addr + mapped.prefix;
    }
  }
  return addr;
}

interface TabItem {
  name: string;
  path: string;
  closable: boolean;
  key: string;
  pushedTime: number;
}

interface TabsMap {
  [key: string]: TabItem[];
}

const TAB_LIST_KEY = "FileManagerTabMap";
const MAX_FOLDER_SIZE = 250 * 1024 * 1024; // 250MB

export const useFileManager = (instanceId: string = "", daemonId: string = "") => {
  const tabList = useLocalStorage<TabsMap>(TAB_LIST_KEY, {});
  const dataSource = ref<DataType[]>();
  const fileStatus = ref<FileStatus>();
  const selectedRowKeys = ref<Key[]>([]);
  const selectionData = ref<DataType[]>();
  const isMultiple = computed(() => (selectionData.value?.length || 0) > 1);
  const operationForm = ref<OperationForm>({
    name: "",
    current: 1,
    pageSize: 100,
    total: 0
  });

  const breadcrumbs = reactive<Breadcrumb[]>([]);
  breadcrumbs.push({
    path: "/",
    name: "/",
    disabled: false
  });
  const currentPath = computed(
    () => removeTrail(breadcrumbs[breadcrumbs.length - 1].path, "/") + "/"
  );

  const currentTabKey = instanceId + daemonId;
  const currentTabs = computed(() => tabList.value[currentTabKey] ?? []);
  const activeTab = ref<string>("");

  const getInstanceParams = () => ({
    daemonId: daemonId || "",
    uuid: instanceId || ""
  });

  const joinCurrentPath = (name = "") => currentPath.value + name;

  const getSelectedPaths = () =>
    selectionData.value?.map((item) => joinCurrentPath(item.name)) ?? [];

  const getSingleOrSelectedPaths = (file?: string) => {
    if (file) return [joinCurrentPath(file)];
    return getSelectedPaths();
  };

  const initDefaultTab = (path = "/") => {
    const key = v4();
    tabList.value[currentTabKey] ||= [];
    tabList.value[currentTabKey].push({
      key,
      path,
      name: path,
      pushedTime: 0,
      closable: false
    });
    activeTab.value = key;
    currentDisk.value = "程序根目录";
    handleChangeTab(key);
  };

  // clear old tabs
  onMounted(() => {
    const oneDayInMs = 1000 * 60 * 60 * 24;
    const now = Date.now();

    Object.keys(tabList.value).forEach((key) => {
      const tabs = tabList.value[key];
      if (tabs && tabs.length > 0) {
        tabList.value[key] = tabs.filter((tab) => {
          if (!tab.pushedTime) return true;
          return now - tab.pushedTime < oneDayInMs;
        });

        if (tabList.value[key].length === 0) {
          delete tabList.value[key];
        }
      }
    });
  });

  const handleRemoveTab = (key: string) => {
    const index = currentTabs.value.findIndex((tab) => tab.key === key);
    if (index !== -1) {
      currentTabs.value.splice(index, 1);
      if (!currentTabs.value.length) {
        initDefaultTab();
        return;
      }

      if (activeTab.value === key) {
        // Prefer to switch to the previous tab; if none exists, take the last one
        const prevIndex = index > 0 ? index - 1 : currentTabs.value.length - 1;
        const nextKey = currentTabs.value[prevIndex]?.key || "";
        activeTab.value = nextKey;
        handleChangeTab(nextKey);
      }
    }
  };

  const onEditTabs = (targetKey: MouseEvent | Key | KeyboardEvent, action: "remove" | "add") => {
    if (action === "add") {
      if (currentTabs.value.length >= 10) {
        message.warning("最多同时打开10个选项卡，请关闭其他选项卡后再打开！");
        return;
      }
      const path = "/";
      const key = v4();
      currentTabs.value.push({
        name: path,
        path,
        closable: true,
        key,
        pushedTime: Date.now()
      });
      activeTab.value = key;
      currentDisk.value = "程序根目录";
      handleChangeTab(key);
    } else {
      handleRemoveTab(targetKey as string);
    }
  };

  const updateBreadcrumbs = (path: string) => {
    const breadcrumbPaths = parsePath(path);
    breadcrumbs.length = 0;

    if (breadcrumbPaths[0] !== "/") {
      // win
      currentDisk.value = breadcrumbPaths[0];
      breadcrumbPaths[0] = "/";
      breadcrumbPaths.forEach((p) => {
        breadcrumbs.push({
          path: `${currentDisk.value}:${p}`,
          name: getLastNameFromPath(p),
          disabled: false
        });
      });
    } else {
      currentDisk.value = "程序根目录";
      breadcrumbPaths.forEach((p) => {
        breadcrumbs.push({
          path: p,
          name: getLastNameFromPath(p),
          disabled: false
        });
      });
    }
  };

  const handleChangeTab = async (key: string) => {
    const path = currentTabs.value.find((tab) => tab.key === key)?.path || "";
    activeTab.value = key;
    updateBreadcrumbs(path);

    spinning.value = true;
    operationForm.value.name = "";
    operationForm.value.current = 1;
    await getFileList();
    spinning.value = false;
  };

  const parsePath = (path: string) => {
    if (!path) return [];

    const normalizedPath = path.replace(/\\/g, "/");
    const driveMatch = normalizedPath.match(/^([a-zA-Z]):/);
    const driveLetter = driveMatch ? driveMatch[1] : "";
    const pathPart = driveLetter ? normalizedPath.slice(2) : normalizedPath;

    const parts = pathPart.split("/").filter(Boolean);
    const result = driveLetter ? [driveLetter] : ["/"];

    parts.forEach((_, index) => {
      const _currentPath = "/" + parts.slice(0, index + 1).join("/");
      result.push(index < parts.length - 1 ? _currentPath + "/" : _currentPath);
    });

    return result;
  };

  const getLastNameFromPath = (path: string) => {
    if (path === "/") return "/";
    const cleanPath = path.endsWith("/") ? path.slice(0, -1) : path;
    const parts = cleanPath.split("/").filter((part) => part !== "");
    return parts.length > 0 ? parts[parts.length - 1] : "/";
  };

  const clipboard = ref<{
    type: "copy" | "move";
    value: string[];
  }>();
  const recycleBin = reactive({
    open: false,
    loading: false,
    emptying: false,
    page: 0,
    pageSize: 40,
    total: 0,
    items: [] as RecycleBinItem[]
  });

  const dialog = ref({
    show: false,
    title: "Dialog",
    loading: false,
    value: "",
    info: "",
    mode: "",
    unzipmode: "0",
    code: "utf-8",
    ref: ref<VNodeRef>(),
    ok: () => {},
    cancel: () => {
      dialog.value.value = "";
    },
    style: {}
  });

  const openDialog = (
    title: string,
    info: string,
    defaultValue?: string,
    mode?: string,
    style?: object
  ): Promise<string> => {
    dialog.value.style = style || {};
    dialog.value.value = defaultValue || "";
    dialog.value.mode = mode || "";

    dialog.value.title = title;
    dialog.value.info = info;
    dialog.value.show = true;

    (dialog.value?.ref as any)?.focus();

    return new Promise((resolve) => {
      dialog.value.ok = () => {
        if (
          dialog.value.value == "" &&
          dialog.value.mode != "unzip" &&
          dialog.value.mode != "permission"
        ) {
          return reportErrorMsg("请输入内容");
        }
        resolve(dialog.value.value);
        dialog.value.show = false;
        dialog.value.value = "";
        dialog.value.info = "";
        dialog.value.mode = "";
        dialog.value.style = {};
        dialog.value.ok = () => {};
      };
    });
  };

  const getFileList = async (throwErr = false, initPath?: string) => {
    const { execute } = getFileListApi();
    const thisTab = currentTabs.value.find((e) => e.key === activeTab.value);

    try {
      clearSelected();
      let path;
      if (initPath) {
        path = initPath;
        updateBreadcrumbs(initPath);
      } else {
        path = currentPath.value;
      }
      const pageSize = operationForm.value.pageSize || 100;
      const items: DataType[] = [];
      let page = 0;
      let total = 0;

      do {
        const res = await execute({
          params: {
            ...getInstanceParams(),
            page,
            page_size: pageSize,
            file_name: operationForm.value.name,
            target: path
          }
        });
        const pageItems = res.value?.items || [];
        items.push(...pageItems);
        total = res.value?.total || items.length;
        page += 1;
        if (pageItems.length === 0) break;
      } while (items.length < total);

      dataSource.value = items;
      operationForm.value.total = total;
      operationForm.value.current = 1;
      if (!thisTab) {
        initDefaultTab(path);
      }
    } catch (error: any) {
      // if (thisTab) {
      //   handleRemoveTab(thisTab.key);
      // } else {
      //   initDefaultTab();
      // }

      if (throwErr) throw error;
      return reportErrorMsg(error.message);
    }
  };

  const reloadList = async () => {
    await getFileList();
    return message.success("刷新文件列表成功");
  };

  const touchFile = async (dir?: boolean) => {
    clearSelected();
    const dirname = dir
      ? await openDialog("新建目录", "请输入目录名称")
      : await openDialog("新建文件", "请输入文件名");
    const execute = dir ? addFolderApi().execute : touchFileApi().execute;

    try {
      await execute({
        params: {
          ...getInstanceParams()
        },
        data: {
          target: joinCurrentPath(dirname)
        }
      });
      await getFileList();
      message.success("创建成功");
    } catch (error: any) {
      return reportErrorMsg(error.message);
    }
  };

  const setClipBoard = (type: "copy" | "move", file?: string) => {
    if (file) {
      clipboard.value = {
        type,
        value: [joinCurrentPath(file)]
      };
    } else {
      if (!selectionData.value || selectionData.value.length === 0)
        return reportErrorMsg("请先选择文件");
      clipboard.value = {
        type,
        value: getSelectedPaths()
      };
    }
    message.success("已保存至剪切板");
    clearSelected();
  };

  const paste = async () => {
    if (!clipboard?.value?.type || !clipboard.value.value)
      return reportErrorMsg("请先选择文件");
    const api = clipboard.value.type == "copy" ? copyFileApi() : moveFileApi();
    const { state: resultState, execute } = api;
    const pairs = clipboard.value.value.map((source) => [
      source,
      joinCurrentPath(source.split("/")[source.split("/").length - 1])
    ]);
    try {
      await execute({
        params: {
          ...getInstanceParams()
        },
        data: {
          targets: pairs
        }
      });
      const result = resultState.value;
      if (!result || !Array.isArray(result.results))
        throw new Error("服务器返回了无法识别的批量操作结果。");
      await getFileList();
      const failures = result.results.filter((item) => !item.success);
      if (failures.length > 0) {
        clipboard.value.value = pairs
          .filter(([source, destination]) => failures.some((item) => item.target === `${source} -> ${destination}`))
          .map(([source]) => source);
        message.warning(
          `部分操作成功：成功 ${result.success} 项，失败 ${result.failed} 项。`
        );
        Modal.error({
          icon: null,
          title: "部分文件操作失败",
          content: createVNode("ul", { class: "file-delete-confirm-list" }, [
            ...failures.map((item) =>
              createVNode("li", { title: item.target }, `${item.target}: ${item.error || ""}`)
            )
          ])
        });
      } else {
        message.success("文件操作任务开始，如果文件数量过多，则需要一定时间");
        clearSelected();
        clipboard.value.value = [];
      }
    } catch (error: any) {
      await getFileList().catch(() => {});
      reportErrorMsg(error.message);
    }
  };

  const resetName = async (file: string) => {
    const newname = await openDialog("重命名", "请输入新名称", file);
    try {
      const { execute } = moveFileApi();
      await execute({
        params: {
          ...getInstanceParams()
        },
        data: {
          targets: [[joinCurrentPath(file), joinCurrentPath(newname)]]
        }
      });
      message.success("重命名成功");
      await getFileList();
    } catch (error: any) {
      return error.message;
    }
  };

  const deleteFile = async (file?: string) => {
    const { state: resultState, execute } = deleteFileApi();
    const useDeleteFileApi = async (files: string[]) => {
      if (files.length === 0) return reportErrorMsg("请选择要删除的内容");
      try {
        await execute({
          params: {
            ...getInstanceParams()
          },
          data: {
            targets: files
          }
        });
        const result = resultState.value;
        if (!result || !Array.isArray(result.results))
          throw new Error("服务器返回了无法识别的批量操作结果。");

        const succeeded = Number(result.success) || 0;
        const failures = result.results.filter((item) => !item.success);
        if (succeeded > 0) {
          clearSelected();
          await getFileList();
        }
        if (failures.length > 0) {
          message.warning(
            `部分项目已移入回收站：成功 ${succeeded} 项，失败 ${failures.length} 项。`
          );
          Modal.error({
            icon: null,
            title: "移入回收站失败",
            content: createVNode("ul", { class: "file-delete-confirm-list" }, [
              ...failures.map((item) =>
                createVNode("li", { title: item.target }, `${item.target}: ${item.error || ""}`)
              )
            ])
          });
        } else {
          message.success(`已将 ${succeeded} 项移入回收站。`);
        }
      } catch (error: any) {
        reportErrorMsg(error.message);
      }
    };

    const files = getSingleOrSelectedPaths(file);
    Modal.confirm({
      title: "确认移入回收站？",
      content: createVNode("div", { class: "file-delete-confirmation" }, [
        createVNode(
          "p",
          { class: "file-delete-confirm-warning" },
          `将删除所选的 ${files.length} 项，并移入回收站。`
        ),
        createVNode(
          "ul",
          { class: "file-delete-confirm-list" },
          files.map((filePath) => createVNode("li", { title: filePath }, filePath))
        )
      ]),
      async onOk() {
        await useDeleteFileApi(files);
      },
      okType: "danger",
      okText: "移入回收站",
      cancelText: "取消"
    });
    return;
  };

  const reloadRecycleBin = async () => {
    const { state: resultState, execute } = getRecycleBinApi();
    recycleBin.loading = true;
    try {
      await execute({
        params: {
          ...getInstanceParams(),
          page: recycleBin.page,
          page_size: recycleBin.pageSize
        }
      });
      const result = resultState.value;
      if (!result) throw new Error("操作失败");
      recycleBin.items = result.items;
      recycleBin.total = result.total;
      return result;
    } catch (error: any) {
      reportErrorMsg(error.message);
      throw error;
    } finally {
      recycleBin.loading = false;
    }
  };

  const openRecycleBin = async () => {
    recycleBin.open = true;
    recycleBin.page = 0;
    try {
      await reloadRecycleBin();
    } catch {}
  };

  const changeRecycleBinPage = async (page: number) => {
    recycleBin.page = Math.max(0, page);
    try {
      await reloadRecycleBin();
    } catch {}
  };

  const restoreRecycleItem = async (item: RecycleBinItem) => {
    const { execute } = restoreRecycleBinItemApi();
    try {
      await execute({
        params: { ...getInstanceParams() },
        data: { id: item.id }
      });
      message.success(`已恢复：${item.path}`);
      await reloadRecycleBin();
      await getFileList();
    } catch (error: any) {
      reportErrorMsg(error.message);
    }
  };

  const emptyRecycleBin = () => {
    if (recycleBin.loading || recycleBin.emptying || recycleBin.total === 0) return;

    const itemCount = recycleBin.total;
    Modal.confirm({
      title: "确认永久清空回收站？",
      content: createVNode("div", { class: "file-delete-confirmation" }, [
        createVNode(
          "p",
          { class: "file-delete-confirm-warning" },
          `将永久删除当前实例回收站中的全部 ${itemCount} 项，包含此实例各目录下已删除的文件和文件夹。`
        ),
        createVNode("p", null, "此操作无法撤销。")
      ]),
      async onOk() {
        recycleBin.emptying = true;
        let refreshAfterOperation = false;
        try {
          const { state: resultState, execute } = emptyRecycleBinApi();
          await execute({ params: { ...getInstanceParams() }, data: {} });
          const result = resultState.value;
          if (!result) throw new Error("清空回收站失败，请刷新后重试。");

          refreshAfterOperation = true;
          recycleBin.page = 0;
          if (result.failed > 0) {
            message.error(
              `回收站未能完全清空：已永久删除 ${result.removed}/${result.total} 项，${result.failed} 项删除失败，可重试。`
            );
          } else {
            message.success(`已永久删除 ${result.removed} 项回收内容。`);
          }
        } catch (error: any) {
          refreshAfterOperation = true;
          reportErrorMsg(error?.message || "清空回收站失败。");
        } finally {
          recycleBin.emptying = false;
          if (refreshAfterOperation) {
            recycleBin.page = 0;
            await reloadRecycleBin().catch(() => {});
          }
        }
      },
      okType: "danger",
      okText: "永久删除",
      cancelText: "取消"
    });
  };

  const zipFile = async () => {
    if (!selectionData.value || selectionData.value.length === 0)
      return reportErrorMsg("请先选择文件");
    const filename = await openDialog("压缩文件", "请输入压缩后的文件名", "", "zip");
    const { execute } = compressFileApi();
    const loadingDialog = await openLoadingDialog(
      "处理中..",
      "正在压缩文件，请耐心等待...",
      "我们正在全力处理文件中！"
    );
    try {
      await execute({
        params: {
          ...getInstanceParams()
        },
        data: {
          type: 1,
          code: "utf-8",
          source: joinCurrentPath(`${filename}.zip`),
          targets: getSelectedPaths()
        }
      });
      message.success("任务执行完毕！");
      await getFileList();
    } catch (error: any) {
      message.error("压缩任务执行失败！");
      reportErrorMsg(error.message);
    } finally {
      loadingDialog.cancel();
    }
  };

  const unzipFile = async (name: string) => {
    const dirname = await openDialog("解压文件", "", "", "unzip");
    const { execute } = compressFileApi();
    const loadingDialog = await openLoadingDialog(
      "处理中..",
      "正在解压文件，请耐心等待...",
      "我们正在全力处理文件！"
    );
    try {
      await execute({
        params: {
          ...getInstanceParams()
        },
        data: {
          type: 2,
          code: dialog.value.code,
          source: joinCurrentPath(name),
          targets: dialog.value.unzipmode == "0" ? currentPath.value : joinCurrentPath(dirname)
        }
      });
      message.success("任务执行完毕！");
      await getFileList();
    } catch (error: any) {
      message.error("解压任务执行失败！");
      reportErrorMsg(error.message);
    } finally {
      loadingDialog.cancel();
    }
  };

  const spinning = ref(false);

  type SelectedUploadFile = {
    file: File;
    overwrite: boolean;
  };

  type UploadConflictDecision = {
    keep: boolean;
    action: string;
    applyToAll: boolean;
  };

  const getExistingUploadNames = async (files: SelectedUploadFile[], targetPath: string) => {
    const targetNames = new Set(files.map((item) => item.file.name));
    const existingNames = new Set<string>();
    if (targetNames.size === 0) return existingNames;

    const { execute } = getFileListApi();
    const pageSize = 100;
    let page = 0;
    let total = 0;

    do {
      const res = await execute({
        params: {
          ...getInstanceParams(),
          page,
          page_size: pageSize,
          file_name: "",
          target: targetPath
        }
      });

      const items = res.value?.items || [];
      total = res.value?.total || 0;

      for (const item of items) {
        if (!targetNames.has(item.name)) continue;
        existingNames.add(item.name);
        targetNames.delete(item.name);
      }

      page += 1;
      if (targetNames.size === 0 || items.length === 0) break;
    } while (page * pageSize < total);

    return existingNames;
  };

  const countRemainingUploadConflicts = (
    files: SelectedUploadFile[],
    startIndex: number,
    occupiedNames: Set<string>
  ) => {
    const simulatedOccupiedNames = new Set(occupiedNames);
    let count = 0;

    for (let i = startIndex; i < files.length; i++) {
      const fileName = files[i].file.name;
      if (simulatedOccupiedNames.has(fileName)) count += 1;
      simulatedOccupiedNames.add(fileName);
    }

    return count;
  };

  const confirmUploadConflict = async (
    fileName: string,
    conflictCount: number
  ): Promise<UploadConflictDecision> => {
    const all = ref(false);
    const action = ref("skip");
    const keep = await new Promise<boolean>((onComplete) => {
      Modal.confirm({
        title: "文件冲突",
        content: createVNode(OverwriteFilesPopUpContent, {
          count: conflictCount,
          fileName: fileName,
          action: action,
          all: all,

          "onUpdate:action": (val: string) => {
            action.value = val;
          },
          "onUpdate:all": (val: boolean) => {
            all.value = val;
          }
        }),
        onOk() {
          onComplete(true);
        },
        onCancel() {
          onComplete(false);
        }
      });
    });

    return {
      keep,
      action: action.value,
      applyToAll: all.value
    };
  };

  const selectedFiles = async (files: File[], overridePath?: string) => {
    const { state: missionCfg, execute: getUploadMissionCfg } = uploadAddress();
    const targetPath = overridePath || currentPath.value;
    const uploadQueue: SelectedUploadFile[] = files.map((file) => ({ file, overwrite: false }));

    try {
      const occupiedNames = await getExistingUploadNames(uploadQueue, targetPath);
      const confirmedFiles: SelectedUploadFile[] = [];
      let sharedDecision: Omit<UploadConflictDecision, "applyToAll"> | undefined;

      for (let i = 0; i < uploadQueue.length; i++) {
        const item = uploadQueue[i];
        const fileName = item.file.name;
        const hasConflict = occupiedNames.has(fileName);

        if (hasConflict) {
          const decision = sharedDecision
            ? { ...sharedDecision, applyToAll: true }
            : await confirmUploadConflict(
                fileName,
                countRemainingUploadConflicts(uploadQueue, i, occupiedNames)
              );

          if (decision.applyToAll) {
            sharedDecision = {
              keep: decision.keep,
              action: decision.action
            };
          }

          if (!decision.keep || decision.action === "skip") continue;
          item.overwrite = decision.action === "overwrite";
        }

        confirmedFiles.push(item);
        occupiedNames.add(fileName);
      }

      for (const f of confirmedFiles) {
        try {
          await getUploadMissionCfg({
            params: {
              upload_dir: targetPath,
              ...getInstanceParams(),
              file_name: f.file.name
            }
          });
          if (!missionCfg.value) throw new Error("获取上传地址失败");

          const addr = parseForwardAddress(getFileConfigAddr(missionCfg.value), "http");
          uploadService.append(
            f.file,
            addr,
            missionCfg.value.password,
            {
              overwrite: f.overwrite
            },
            (task) => {
              task.instanceInfo = {
                instanceId: instanceId || "",
                daemonId: daemonId || ""
              };
            }
          );
        } catch (err: any) {
          console.error(err);
          return reportErrorMsg(err.response?.data || err.message);
        }
      }
    } catch (err: any) {
      console.error(err);
      return reportErrorMsg(err.response?.data || err.message);
    }
  };

  const handleFolderUpload = async (
    entryOrItems: FileSystemEntry | ScanItem[],
    manualFolderName?: string
  ) => {
    const isManual = Array.isArray(entryOrItems);
    const folderName = isManual ? manualFolderName : (entryOrItems as FileSystemEntry).name;

    if (!folderName) return;

    const occupiedNames = await getExistingUploadNames(
      [{ file: { name: folderName } as File, overwrite: false }],
      currentPath.value
    );
    const hasConflict = occupiedNames.has(folderName);

    const startUpload = async () => {
      try {
        spinning.value = true;
        const zipKey = `zip_${folderName}`;

        message.loading({
          content: "处理中..",
          key: zipKey
        });

        const allItems = isManual
          ? (entryOrItems as ScanItem[])
          : await scanDirectory(entryOrItems as FileSystemEntry);

        const totalSize = allItems.reduce((sum, item) => sum + (item.file?.size || 0), 0);
        // prevent files from being too large causing excessive memory usage in the browser
        if (totalSize > MAX_FOLDER_SIZE) {
          return message.error(
            `文件夹过大（超过 ${convertFileSize(MAX_FOLDER_SIZE.toString())}），请手动压缩后上传。`
          );
        }

        message.loading({
          content: "正在压缩文件，请耐心等待...",
          key: zipKey
        });

        const zipUint8 = await compressFolder(allItems);
        const zipFileName = `upload_tmp_${folderName}_${Date.now()}.zip`;
        const zipFile = new File([zipUint8 as any], zipFileName, { type: "application/zip" });

        const { execute: getUploadMissionCfg } = uploadAddress();
        const res = await getUploadMissionCfg({
          params: {
            upload_dir: currentPath.value,
            ...getInstanceParams(),
            file_name: zipFileName
          }
        });

        if (!res.value) throw new Error("获取上传地址失败");

        const addr = parseForwardAddress(getFileConfigAddr(res.value), "http");

        uploadService.append(zipFile, addr, res.value.password, {
          overwrite: true,
          unzip: true,
          code: "utf-8",
          deleteAfterUnzip: true
        });

        message.loading({ content: "正在解压文件，请耐心等待...", key: zipKey });
      } catch (error: any) {
        reportErrorMsg(error.message);
      } finally {
        spinning.value = false;
      }
    };

    if (hasConflict) {
      Modal.confirm({
        title: "文件冲突",
        content: `文件 ${folderName} 已经在目录中存在`,
        onOk: () => { startUpload(); },
        okText: "覆盖",
        cancelText: "跳过"
      });
    } else {
      await startUpload();
    }
  };

  const selectChanged = (_selectedRowKeys: Key[], selectedRows: DataType[]) => {
    selectionData.value = selectedRows;
    selectedRowKeys.value = _selectedRowKeys;
  };

  const pushSelected = (key: Key, row: DataType) => {
    const index = selectedRowKeys.value.indexOf(key);
    if (index > -1) return;
    selectionData.value?.push(row);
    selectedRowKeys.value.push(key);
  };

  const oneSelected = (key: Key, row: DataType) => {
    const index = selectedRowKeys.value.indexOf(key);
    if (index > -1) return;
    selectionData.value = [row];
    selectedRowKeys.value = [key];
  };

  const clearSelected = () => {
    selectionData.value = [];
    selectedRowKeys.value = [];
  };

  const rowClickTable = async (item: string, type: number) => {
    if (type === 1) return;
    try {
      spinning.value = true;
      const target = joinCurrentPath(item);

      breadcrumbs.push({
        path: target,
        name: item,
        disabled: false
      });
      operationForm.value.name = "";
      operationForm.value.current = 1;
      await getFileList(true);

      const thisTab = currentTabs.value.find((e) => e.key === activeTab.value);
      if (thisTab) {
        thisTab.path = target;
        thisTab.name = item;
        return;
      }
    } catch (error: any) {
      breadcrumbs.splice(breadcrumbs.length - 1, 1);
      return reportErrorMsg(error.message);
    } finally {
      spinning.value = false;
    }
  };

  const getFileLink = async (fileName: string, frontDir?: string) => {
    frontDir = frontDir || currentPath.value;
    const { state: downloadCfg, execute: getDownloadCfg } = downloadAddress();

    try {
      await getDownloadCfg({
        params: {
          file_name: frontDir + fileName,
          ...getInstanceParams()
        }
      });
      if (!downloadCfg.value) return null;
      const addr = parseForwardAddress(getFileConfigAddr(downloadCfg.value), "http");
      const path = `/download/${downloadCfg.value.password}/${fileName}`;
      return addr + path;
    } catch (err: any) {
      console.error(err);
      return reportErrorMsg(err.message);
    }
  };

  const downloadFromUrl = async (downloadConfig: DownloadFileConfigItem) => {
    if (!downloadConfig.url) throw new Error("URL必须填写!");
    if (!downloadConfig.fileName) throw new Error("文件名称必须填写!");

    const targetPath = joinCurrentPath(downloadConfig.fileName);
    if (fileStatus.value?.downloadTasks?.some((t) => t.path === targetPath))
      return reportErrorMsg("已经有一个下载请求在这个位置下载文件了！");

    const { execute } = downloadFromUrlApi();
    const loadingDialog = await openLoadingDialog(
      "处理中..",
      "正在下载文件，请耐心等待...",
      "我们正在全力处理文件！"
    );
    try {
      await execute({
        params: {
          ...getInstanceParams()
        },
        data: {
          url: downloadConfig.url,
          file_name: targetPath
        }
      });
      message.success("任务执行完毕！");
      await getFileList();
    } catch (error: any) {
      message.error("下载失败!");
      reportErrorMsg(error.message);
    } finally {
      loadingDialog.cancel();
    }
  };

  const downloadFile = async (fileName: string) => {
    const link = await getFileLink(fileName);
    if (!link) throw new Error("获取下载地址失败");
    window.open(link);
  };

  const stopDownloadFileFromUrl = async (taskId: string) => {
    const { execute } = downloadFromUrlStopApi();
    try {
      await execute({
        params: {
          ...getInstanceParams()
        },
        data: {
          taskId: taskId
        }
      });
      await getFileList();
    } catch (error: any) {
      reportErrorMsg(error.message);
    }
  };

  const handleChangeDir = async (dir: string) => {
    if (!dir) return;

    const oldPath = currentPath.value;
    const oldBreadcrumbs = [...breadcrumbs];
    const oldDisk = currentDisk.value;

    spinning.value = true;
    try {
      updateBreadcrumbs(dir);

      operationForm.value.name = "";
      operationForm.value.current = 1;

      await getFileList(true);

      const thisTab = currentTabs.value.find((e) => e.key === activeTab.value);
      if (thisTab) {
        thisTab.path = dir;
        thisTab.name = getLastNameFromPath(dir);
      }
    } catch (error: any) {
      console.error("Path jump failed:", error);

      breadcrumbs.length = 0;
      oldBreadcrumbs.forEach((item) => breadcrumbs.push(item));
      currentDisk.value = oldDisk;

      await getFileList(false, oldPath).catch((err) =>
        console.error("Failed to revert to old path after jump failure:", err)
      );

      const errorMsg = `${"找不到路径"} ${
        error.response?.data?.message || error.message || ""
      }`;
      return reportErrorMsg(errorMsg);
    } finally {
      spinning.value = false;
    }
  };

  const handleSearchChange = () => {
    operationForm.value.current = 1;
    getFileList();
  };

  const getFileStatus = async () => {
    const { state, execute } = getFileStatusApi();
    try {
      await execute({
        params: {
          ...getInstanceParams()
        }
      });
      if (state.value) {
        fileStatus.value = state.value;
      }
    } catch (err: any) {
      console.error(err);
      return reportErrorMsg(err.message);
    }
  };

  const permission = reactive<Permission>({
    data: {
      owner: [],
      usergroup: [],
      everyone: []
    },
    deep: false,
    loading: false,
    item: [
      {
        key: "所有者",
        role: "owner"
      },
      {
        key: "用户组",
        role: "usergroup"
      },
      {
        key: "任何人",
        role: "everyone"
      }
    ]
  });

  const changePermission = async (name: string, mode: number) => {
    permission.loading = true;
    permission.data = number2permission(mode);
    permission.loading = false;
    await openDialog("更改权限", "", "", "permission", {
      maxWidth: "400px"
    });
    try {
      const chmod = permission2number(
        permission.data.owner,
        permission.data.usergroup,
        permission.data.everyone
      );
      if (isMultiple.value) {
        if (!selectionData.value || selectionData.value.length === 0)
          return reportErrorMsg("请先选择文件");
        const { state, execute } = changePermissionBatchApi();
        await execute({
          params: {
            ...getInstanceParams()
          },
          data: {
            chmod,
            deep: permission.deep,
            targets: getSelectedPaths()
          }
        });
        const summary = state.value;
        if (!summary || summary.failed === 0) {
          message.success("更改权限成功");
        } else if (summary.success === 0) {
          message.error(`${summary.total} 个目标权限修改失败`);
        } else {
          message.warning(
            `权限修改完成：成功 ${summary.success} 项，失败 ${summary.failed} 项`
          );
        }
      } else {
        const { execute } = changePermissionApi();
        await execute({
          params: {
            ...getInstanceParams()
          },
          data: {
            chmod,
            deep: permission.deep,
            target: joinCurrentPath(name)
          }
        });
        message.success("更改权限成功");
      }
      await getFileList();
    } catch (err: any) {
      return reportErrorMsg(err.message);
    }
    permission.deep = false;
  };

  const currentDisk = ref("程序根目录");

  const toDisk = async (disk: string) => {
    const diskName = disk === "/" ? disk : disk + ":\\";
    breadcrumbs.splice(0, breadcrumbs.length);
    breadcrumbs.push({
      path: diskName,
      name: "/",
      disabled: false
    });
    spinning.value = true;
    operationForm.value.name = "";
    operationForm.value.current = 1;
    const thisTab = currentTabs.value.find((e) => e.key === activeTab.value);
    if (thisTab) {
      thisTab.name = thisTab.path = diskName;
    }
    await getFileList();
    spinning.value = false;
  };

  const isImage = (extName: string) => {
    if (!extName) return;
    return ["JPG", "JPEG", "PNG", "GIF", "BMP", "WEBP", "ICO"].includes(extName.toUpperCase());
  };

  const showImage = (file: DataType) => {
    useImageViewerDialog(instanceId || "", daemonId || "", file.name, currentPath.value);
  };

  return {
    fileStatus,
    dialog,
    spinning,
    operationForm,
    dataSource,
    breadcrumbs,
    currentPath,
    recycleBin,
    permission,
    clipboard,
    selectedRowKeys,
    currentDisk,
    selectionData,
    selectChanged,
    isMultiple,
    tabList,
    currentTabKey,
    currentTabs,
    activeTab,
    onEditTabs,
    handleChangeTab,
    openDialog,
    getFileList,
    touchFile,
    reloadList,
    setClipBoard,
    paste,
    resetName,
    deleteFile,
    openRecycleBin,
    changeRecycleBinPage,
    restoreRecycleItem,
    emptyRecycleBin,
    zipFile,
    unzipFile,
    selectedFiles,
    rowClickTable,
    downloadFile,
    getFileLink,
    downloadFromUrl,
    stopDownloadFileFromUrl,
    handleChangeDir,
    handleSearchChange,
    handleFolderUpload,
    getFileStatus,
    changePermission,
    toDisk,
    pushSelected,
    oneSelected,
    isImage,
    showImage
  };
};
