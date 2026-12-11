<script setup lang="ts">
import BetweenMenus from "@/components/BetweenMenus.vue";
import CardPanel from "@/components/CardPanel.vue";
import { useDownloadFileDialog } from "@/components/fc";
import { useLayoutCardTools } from "@/hooks/useCardTools";
import { useFileManager } from "@/hooks/useFileManager";
import { useRightClickMenu } from "@/hooks/useRightClickMenu";
import { useScreen } from "@/hooks/useScreen";
import uploadService from "@/services/uploadService";
import { arrayFilter } from "@/tools/array";
import { filterFileName, getFileExtName, isCompressFile } from "@/tools/fileManager";
import { convertFileSize } from "@/tools/fileSize";
import type { LayoutCard } from "@/types";
import type { AntColumnsType } from "@/types/ant";
import type { DataType, RecycleBinItem } from "@/types/fileManager";
import { Modal, type ItemType, type UploadChangeParam, type UploadProps } from "ant-design-vue";
import dayjs from "dayjs";
import { computed, nextTick, onMounted, onUnmounted, ref, watch, type CSSProperties } from "vue";
import FileEditor from "./dialogs/FileEditor.vue";

const props = defineProps<{
  card: LayoutCard;
}>();

const { getMetaOrRouteValue } = useLayoutCardTools(props.card);
const instanceId = getMetaOrRouteValue("instanceId");
const daemonId = getMetaOrRouteValue("daemonId");

const { isPhone } = useScreen();

const {
  dialog,
  spinning,
  fileStatus,
  permission,
  selectedRowKeys,
  operationForm,
  dataSource,
  breadcrumbs,
  currentPath,
  clipboard,
  currentDisk,
  isMultiple,
  recycleBin,
  activeTab,
  currentTabs,
  onEditTabs,
  handleChangeTab,
  selectChanged,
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
  zipFile,
  unzipFile,
  downloadFile,
  downloadFromUrl,
  stopDownloadFileFromUrl,
  handleChangeDir,
  handleSearchChange,
  handleFolderUpload,
  selectedFiles,
  rowClickTable,
  getFileStatus,
  changePermission,
  toDisk,
  oneSelected,
  isImage,
  showImage
} = useFileManager(instanceId, daemonId);

const { openRightClickMenu } = useRightClickMenu();

const safeDisks = computed(() => {
  const disks = fileStatus.value?.disks;
  return Array.isArray(disks) ? disks : [];
});

const isShowDiskList = computed(
  () =>
    safeDisks.value.length &&
    fileStatus.value?.platform === "win32" &&
    fileStatus.value?.isGlobalInstance
);

const columns = computed(() => {
  return arrayFilter<AntColumnsType>([
    {
      align: "left",
      title: "文件名",
      dataIndex: "name",
      key: "name",
      minWidth: 200
    },
    {
      align: "center",
      title: "类型",
      dataIndex: "type",
      key: "type",
      customRender: (e: { text: number; record: { name: string } }) => {
        return e.text == 1 ? filterFileName(e.record.name) : "文件夹";
      },
      condition: () => !isPhone.value,
      minWidth: 120
    },
    {
      align: "center",
      title: "大小",
      dataIndex: "size",
      key: "size",
      customRender: (e: { text: number }) =>
        e.text == 0 ? "--" : convertFileSize(e.text.toString()),
      minWidth: 120,
      condition: () => !isPhone.value
    },
    {
      align: "center",
      title: "修改时间",
      dataIndex: "time",
      key: "time",
      customRender: (e: { text: string }) => {
        return dayjs(e.text).format("YYYY-MM-DD HH:mm:ss");
      },
      minWidth: 160,
      condition: () => !isPhone.value
    },
    {
      align: "center",
      title: "权限",
      dataIndex: "mode",
      key: "mode",
      minWidth: 100,
      condition: () => !isPhone.value && fileStatus.value?.platform !== "win32"
    },
    {
      align: isPhone.value ? "center" : "right",
      title: "操作",
      dataIndex: "action",
      key: "action",
      minWidth: 180,
      condition: () => !isMultiple.value
    }
  ]);
});

const recycleColumns = computed<AntColumnsType[]>(() =>
  arrayFilter<AntColumnsType>([
    {
      align: "left",
      title: "原位置",
      dataIndex: "path",
      key: "path",
      ellipsis: true,
      minWidth: isPhone.value ? 170 : 300
    },
    {
      align: "center",
      title: "类型",
      dataIndex: "type",
      key: "type",
      width: 110,
      condition: () => !isPhone.value
    },
    {
      align: "center",
      title: "删除时间",
      dataIndex: "deletedAt",
      key: "deletedAt",
      width: 175,
      condition: () => !isPhone.value
    },
    {
      align: "right",
      title: "大小",
      dataIndex: "size",
      key: "size",
      width: 100,
      condition: () => !isPhone.value
    },
    {
      align: "center",
      title: "操作",
      dataIndex: "actions",
      key: "actions",
      width: isPhone.value ? 104 : 190
    }
  ])
);

let uploading = false;
const uploadProgress = computed(() => {
  if (uploadService.uiData.value.current) {
    return (uploadService.uiData.value.current[0] * 100) / uploadService.uiData.value.current[1];
  }
  return 0;
});
const uploadData = uploadService.uiData;
const uploadInstanceTag = computed(() => {
  if (
    !uploadData.value.instanceInfo ||
    uploadData.value.instanceInfo.instanceId != instanceId ||
    uploadData.value.instanceInfo.daemonId != daemonId
  ) {
    return `(${"正在往其他实例上传"})`;
  }
  return "";
});
watch(
  () => uploadService.uiData.value,
  (newValue) => {
    if (newValue.current) {
      uploading = true;
    } else if (uploading) {
      uploading = false;
      getFileList();
    }
  },
  { immediate: true }
);

const downloadProgress = (dTask: any) => {
  return dTask.total > 0 ? Number(((dTask.current / dTask.total) * 100).toFixed(2)) : 0;
};

const hasRunningFileTask = computed(() =>
  Boolean(
    uploadData.value.current ||
      fileStatus.value?.downloadTasks?.some((item: any) => item.status === 0) ||
      (fileStatus.value?.instanceFileTask || 0) > 0
  )
);

let task: ReturnType<typeof setTimeout> | undefined;
let isUnmounted = false;
const startFileStatusLoop = () => {
  if (isUnmounted) return;
  if (task) clearTimeout(task);
  task = setTimeout(async () => {
    try {
      await getFileStatus();
    } finally {
      startFileStatusLoop();
    }
  }, hasRunningFileTask.value ? 3000 : 12000);
};

watch(hasRunningFileTask, () => startFileStatusLoop());

const FileEditorDialog = ref<InstanceType<typeof FileEditor>>();

const isEditingPath = ref(false);
const pathInputRef = ref();
const tempPath = ref("");

const enterEditPath = () => {
  tempPath.value = currentPath.value;
  isEditingPath.value = true;
  nextTick(() => {
    pathInputRef.value?.focus();
  });
};

const submitPathEdit = async () => {
  if (!isEditingPath.value) return;

  let targetPath = tempPath.value.trim().replace(/\\/g, "/");
  targetPath = targetPath.endsWith("/") ? targetPath : targetPath + "/";

  if (targetPath === currentPath.value || !tempPath.value.trim()) {
    isEditingPath.value = false;
    return;
  }

  isEditingPath.value = false;
  await handleChangeDir(targetPath);
};

const opacity = ref(false);
const handleDragover = (e: DragEvent) => {
  e.preventDefault();
  opacity.value = true;
};

const handleDragleave = (e: DragEvent) => {
  e.preventDefault();
  opacity.value = false;
};

const processUploadItems = (files: File[], folders: FileSystemEntry[]) => {
  if (files.length === 0 && folders.length === 0) return;

  let name = "";
  for (const folder of folders) {
    name += `[${"文件夹"}] ${folder.name}, `;
  }
  for (const file of files) {
    name += `${file.name}, `;
  }

  name = name.slice(0, -2); // trailing comma
  if (name.length > 40) name = name.slice(0, 37) + "..."; // cut if too long

  if (files.length + folders.length > 1) name += ` (${files.length + folders.length})`;

  Modal.confirm({
    title: "确认上传",
    content: `${"确认上传"} ${name} ?`,
    onOk() {
      if (files.length > 0) {
        selectedFiles(files);
      }
      for (const folder of folders) {
        handleFolderUpload(folder);
      }
    }
  });
};

const handleDrop = (e: DragEvent) => {
  e.preventDefault();
  opacity.value = false;

  const items = e.dataTransfer?.items;
  if (!items) return;

  const files: File[] = [];
  const folders: FileSystemEntry[] = [];

  for (let i = 0; i < items.length; i++) {
    const entry = items[i].webkitGetAsEntry();
    if (!entry) continue;

    if (entry.isDirectory) {
      folders.push(entry);
    } else {
      const file = items[i].getAsFile();
      if (file) {
        files.push(file);
      }
    }
  }

  processUploadItems(files, folders);
};

const folderInputRef = ref<HTMLInputElement>();

const triggerUploadFolder = () => {
  folderInputRef.value?.click();
};

const onFolderInputChange = (e: Event) => {
  const target = e.target as HTMLInputElement;
  const files = Array.from(target.files || []);
  if (files.length === 0) return;

  const rootName = files[0].webkitRelativePath.split("/")[0];

  const scanItems = files.map((f) => ({
    path: f.webkitRelativePath,
    file: f,
    isDir: false
  }));

  handleFolderUpload(scanItems, rootName);

  target.value = "";
};

const fileList = ref<UploadProps["fileList"]>([]);
const onFileSelect = (info: UploadChangeParam) => {
  if (!info.fileList) return;
  if (info.fileList[info.fileList.length - 1].uid != info.file.uid) return;
  if (!fileList.value) return;
  const files = [...fileList.value].map((v) => v.originFileObj as File);
  fileList.value = [];
  selectedFiles(files);
};

const editFile = (fileName: string) => {
  const path = currentPath.value + fileName;
  FileEditorDialog.value?.openDialog(path, fileName);
};

const handleClickFile = async (file: DataType) => {
  if (file.type === 0) return rowClickTable(file.name, file.type);
  const fileExtName = getFileExtName(file.name);
  if (isImage(fileExtName)) return showImage(file);
  return editFile(file.name);
};

const menuList = (record: DataType, options: { hideDelete?: boolean } = {}) =>
  arrayFilter<ItemType & { style?: CSSProperties }>([
    {
      label: "新建",
      key: "new",
      children: [
        {
          label: "目录",
          key: "newFolder",
          onClick: () => touchFile(true)
        },
        {
          label: "空白文件",
          key: "newFile",
          onClick: () => touchFile()
        }
      ],
      condition: () => !isMultiple.value
    },
    {
      label: "解压",
      key: "unzip",
      onClick: () => unzipFile(record.name),
      condition: () => record.type === 1 && isCompressFile(record.name)
    },
    {
      label: "编辑",
      key: "edit",
      onClick: () => editFile(record.name),
      condition: () => !isMultiple.value && record.type === 1
    },
    {
      label: "下载",
      key: "download",
      onClick: () => downloadFile(record.name),
      condition: () => !isMultiple.value && record.type === 1
    },
    {
      label: "剪切",
      key: "cut",
      onClick: () => setClipBoard("move")
    },
    {
      label: "复制",
      key: "copy",
      onClick: () => setClipBoard("copy")
    },
    {
      label: "重命名",
      key: "rename",
      onClick: () => resetName(record.name),
      condition: () => !isMultiple.value
    },
    {
      label: "更改权限",
      key: "changePermission",
      onClick: () => changePermission(record.name, record.mode),
      condition: () => fileStatus.value?.platform !== "win32"
    },
    {
      label: "压缩",
      key: "zip",
      onClick: () => zipFile()
    },
    {
      label: "删除",
      key: "delete",
      style: {
        color: "var(--color-red-5)"
      },
      onClick: () => deleteFile(record.name),
      condition: () => !options.hideDelete
    }
  ]);

const handleRightClickRow = (e: MouseEvent, record: DataType) => {
  e.preventDefault();
  e.stopPropagation();
  oneSelected(record.name, record);
  openRightClickMenu(e.clientX, e.clientY, menuList(record));
  return false;
};

const downloadFromURLFile = async () => {
  const data = await useDownloadFileDialog();
  if (!data) return;
  await downloadFromUrl(data);
};

onMounted(async () => {
  await getFileStatus();
  startFileStatusLoop();
  dialog.value.loading = true;

  if (currentTabs.value.length) {
    const thisTab = currentTabs.value[0];
    activeTab.value = thisTab.key;
    await getFileList(false, thisTab.path);
  } else {
    await getFileList(false);
  }

  dialog.value.loading = false;
});

onUnmounted(() => {
  isUnmounted = true;
  if (task) clearTimeout(task);
  task = undefined;
});
</script>

<template>
  <div style="height: 100%" class="container">
    <a-row :gutter="[12, 12]" style="height: 100%">
      <a-col :span="24">
        <BetweenMenus>
          <template v-if="!isPhone" #left>
            <a-typography-title class="mb-0" :level="4">
              {{ card.title }}
            </a-typography-title>
          </template>
          <template #right>
            <div class="file-toolbar">
              <a-typography-text v-if="selectedRowKeys.length" class="file-selected-info">
              {{
                `${"选择"} ${String(selectedRowKeys.length)} ${"项"}`
              }}
              </a-typography-text>

              <a-upload
                v-model:file-list="fileList"
                :before-upload="() => false"
                multiple
                :on-change="onFileSelect"
                :show-upload-list="false"
              >
                <a-button type="primary">
                  {{ "上传文件" }}
                </a-button>
              </a-upload>

              <a-button @click="triggerUploadFolder">
                {{ "上传文件夹" }}
              </a-button>

              <a-button @click="touchFile(true)">
                {{ "目录" }}
              </a-button>

              <a-button @click="touchFile()">
                {{ "空白文件" }}
              </a-button>

              <a-button @click="downloadFromURLFile">
                {{ "远程下载" }}
              </a-button>

            <input
              ref="folderInputRef"
              type="file"
              style="display: none"
              webkitdirectory
              directory
              @change="onFolderInputChange"
            />

              <a-button
                v-if="clipboard?.value && clipboard.value.length > 0"
                danger
                @click="paste()"
              >
                {{ "粘贴文件" }}
              </a-button>
              <a-button @click="reloadList()">
                {{ "刷新列表" }}
              </a-button>
              <a-button @click="openRecycleBin">
                {{ "回收站" }}
              </a-button>

              <a-dropdown v-if="isMultiple">
                <template #overlay>
                  <a-menu
                    mode="vertical"
                    :items="
                      menuList({
                        name: '',
                        type: 0,
                        size: 0,
                        time: '',
                        mode: 0
                      })
                    "
                  >
                  </a-menu>
                </template>
                <a-button type="primary">
                  {{ "批量操作" }}
                </a-button>
              </a-dropdown>
            </div>
          </template>
          <template #center>
            <div class="search-input">
              <a-input
                v-model:value.trim.lazy="operationForm.name"
                :placeholder="'根据文件名搜索'"
                allow-clear
                @change="handleSearchChange()"
              >
                <template #clearIcon>{{ "清空" }}</template>
              </a-input>
            </div>
          </template>
        </BetweenMenus>
      </a-col>

      <a-col :span="24">
        <CardPanel
          style="height: 100%"
          :style="opacity && 'opacity: 0.4'"
          @dragover="handleDragover"
          @dragleave="handleDragleave"
          @drop="handleDrop"
        >
          <template #body>
            <div v-if="uploadData.current" class="flex-nowrap w-100">
              <a-typography-text
                :ellipsis="true"
                :content="`${uploadData.currentFile} ${uploadInstanceTag}`.trim()"
              />
              <a-typography-text style="padding-left: 5px; white-space: nowrap">
                ({{ uploadData.files[0] }}/{{ uploadData.files[1] }})
              </a-typography-text>
              <div class="flex" style="margin-left: 5px; padding: 3px; gap: 3px">
                <upload-task-progress
                  v-for="(uTask, i) in uploadService.task.filter((v) => v)"
                  :key="i"
                  :progress="uTask!.progress / (uTask!.rangeEnd - uTask!.rangeStart)"
                  :retries="uTask!.retries"
                />
              </div>
              <a-button
                v-if="uploadData.suspending"
                type="link"
                size="small"
                :aria-label="'继续'"
                @click="uploadService.unsuspend()"
              >
                {{ "继续" }}
              </a-button>
              <a-button
                v-else
                type="link"
                size="small"
                :aria-label="'暂停上传'"
                @click="uploadService.suspend()"
              >
                {{ "暂停上传" }}
              </a-button>
              <a-button
                type="link"
                size="small"
                :aria-label="'取消上传'"
                @click="uploadService.stop()"
              >
                {{ "取消上传" }}
              </a-button>
            </div>
            <div v-if="uploadData.current" class="flex-nowrap w-100">
              <a-progress
                :stroke-color="{
                  '0%': '#49b3ff',
                  '100%': '#25f5b9'
                }"
                :percent="uploadProgress"
                :show-info="false"
                class="mb-20 no-animation"
              />
              <a-typography-text style="padding-left: 2px; white-space: nowrap">
                {{ convertFileSize(uploadData.current![0].toString()) }} /
                {{ convertFileSize(uploadData.current![1].toString()) }}
              </a-typography-text>
            </div>
            <a-tabs
              v-model:activeKey="activeTab"
              type="editable-card"
              class="file-tabs"
              :locale="{
                addAriaLabel: '新建标签页',
                removeAriaLabel: '关闭标签页'
              }"
              @edit="onEditTabs"
              @change="(key) => handleChangeTab(key as string)"
            >
              <template #addIcon>{{ "新建标签页" }}</template>
              <a-tab-pane v-for="b in currentTabs" :key="b.key" :tab="b.name" :closable="true">
              </a-tab-pane>
            </a-tabs>

            <div class="file-path-row">
              <a-select
                v-if="isShowDiskList"
                v-model:value="currentDisk"
                :class="isPhone ? 'w-100 mb-10' : 'mr-10'"
                style="width: 110px"
                @change="toDisk(currentDisk)"
              >
                <a-select-option value="/">{{ "程序根目录" }}</a-select-option>
                <a-select-option v-for="disk in safeDisks" :key="disk" :value="disk">
                  {{ disk }}
                </a-select-option>
              </a-select>
              <div v-if="!isEditingPath" class="file-breadcrumbs" @click="enterEditPath">
                <a-breadcrumb separator=">">
                  <a-breadcrumb-item v-for="item in breadcrumbs" :key="item.path">
                    <div class="file-breadcrumbs-item" @click.stop="handleChangeDir(item.path)">
                      {{ item.name }}
                    </div>
                  </a-breadcrumb-item>
                </a-breadcrumb>
              </div>
              <a-input
                v-else
                ref="pathInputRef"
                v-model:value="tempPath"
                class="file-breadcrumbs-input"
                @blur="submitPathEdit"
                @keyup.enter="submitPathEdit"
              />
            </div>

            <div v-for="(dTask, index) in fileStatus?.downloadTasks" :key="index">
              <div class="flex-nowrap w-100">
                <a-typography-text :ellipsis="true" :content="dTask.path.split(/[\\/]/).pop()" />
                <a-button
                  v-if="dTask.status === 0"
                  type="link"
                  size="small"
                  :aria-label="'取消'"
                  @click="stopDownloadFileFromUrl(dTask.taskId)"
                >
                  {{ "取消" }}
                </a-button>
              </div>
              <div class="flex-nowrap w-100">
                <a-progress
                  :stroke-color="{
                    '0%': '#49b3ff',
                    '100%': '#25f5b9'
                  }"
                  :percent="downloadProgress(dTask)"
                  :show-info="false"
                  class="mb-20"
                />
                <a-typography-text style="padding-left: 2px; white-space: nowrap">
                  {{ convertFileSize(dTask.current.toString()) }} /
                  {{ convertFileSize(dTask.total.toString()) }}
                </a-typography-text>
              </div>
              <a-typography-text v-if="dTask.error" type="danger" class="file-transfer-error">
                {{ dTask.error }}
              </a-typography-text>
            </div>

            <p
              v-if="fileStatus?.instanceFileTask && fileStatus.instanceFileTask > 0"
              style="color: #1677ff"
            >
              <a-spin />
              {{ "当前有 " + fileStatus?.instanceFileTask + " 个压缩 / 解压任务正在运行中..." }}
            </p>
            <a-spin :spinning="spinning">
              <a-table
                :row-selection="{
                  selectedRowKeys: selectedRowKeys,
                  onChange: selectChanged
                }"
                :row-key="(record: DataType) => record.name"
                :data-source="dataSource"
                :columns="columns"
                :scroll="{
                  x: 'max-content'
                }"
                size="small"
                :pagination="false"
                :custom-row="
                  (record: DataType) => {
                    return {
                      onDblclick: () => handleClickFile(record as DataType),
                      onContextmenu: (e: MouseEvent) => handleRightClickRow(e, record as DataType)
                    };
                  }
                "
              >
                <template #bodyCell="{ column, record }">
                  <template v-if="column.key === 'name'">
                    <a-button
                      type="link"
                      class="file-name"
                      @click="handleClickFile(record as DataType)"
                    >
                      {{ record.name }}
                    </a-button>
                  </template>
                  <template v-if="column.key === 'action'">
                    <a-dropdown v-if="isPhone">
                      <template #overlay>
                        <a-menu mode="vertical" :items="menuList(record as DataType)"></a-menu>
                      </template>
                      <a-button size="middle">
                        {{ "操作" }}
                      </a-button>
                    </a-dropdown>
                    <div v-else class="row-actions">
                      <a-button
                        v-if="record.type === 0"
                        type="link"
                        size="small"
                        @click="rowClickTable(record.name, record.type)"
                      >
                        {{ "进入" }}
                      </a-button>
                      <a-button v-else type="link" size="small" @click="editFile(record.name)">
                        {{ "编辑" }}
                      </a-button>
                      <a-button
                        type="link"
                        danger
                        size="small"
                        @click="deleteFile(record.name)"
                      >
                        {{ "删除" }}
                      </a-button>
                      <a-dropdown>
                        <template #overlay>
                          <a-menu
                            mode="vertical"
                            :items="menuList(record as DataType, { hideDelete: true })"
                          ></a-menu>
                        </template>
                        <a-button
                          type="link"
                          size="small"
                          @click="oneSelected(record.name, record as DataType)"
                        >
                          {{ "更多" }}
                        </a-button>
                      </a-dropdown>
                    </div>
                  </template>
                </template>
              </a-table>
            </a-spin>
          </template>
        </CardPanel>
      </a-col>
    </a-row>
  </div>

  <a-modal
    v-model:open="dialog.show"
    :title="dialog.title"
    :confirm-loading="dialog.loading"
    :style="dialog.style"
    @ok="dialog.ok()"
    @cancel="dialog.cancel()"
  >
    <p>{{ dialog.info }}</p>

    <a-input
      v-if="dialog.mode == ''"
      :ref="dialog.ref"
      v-model:value="dialog.value"
      :placeholder="'请输入内容'"
    />

    <a-space v-if="dialog.mode == 'unzip'" direction="vertical" class="w-100">
      <a-typography-title :level="5">{{ "请选择解压模式" }}</a-typography-title>
      <a-radio-group v-model:value="dialog.unzipmode">
        <a-radio-button value="0">{{ "解压到当前目录" }}</a-radio-button>
        <a-radio-button value="1">{{ "解压到新文件夹" }}</a-radio-button>
      </a-radio-group>

      <a-input
        v-if="dialog.unzipmode == '1'"
        v-model:value="dialog.value"
        :placeholder="'请输入文件夹名'"
      />
    </a-space>

    <a-space v-if="dialog.mode == 'zip'" direction="vertical" class="w-100">
      <a-input
        :ref="dialog.ref"
        v-model:value="dialog.value"
        :placeholder="'请输入压缩后的文件名'"
        addon-after=". zip"
      />
    </a-space>

    <a-space v-if="dialog.mode == 'unzip'" direction="vertical" class="w-100 mt-16">
      <a-typography-title :level="5">{{ "请选择压缩文件的格式" }}</a-typography-title>
      <a-typography-text type="secondary">
        {{ "在解压/压缩文件时发现文件名存在乱码现象时，可以修改此选项解决。" }}
        <br />
        {{ "如果压缩包来源是中国大陆，一般可选 GBK;" }}
        <br />
        {{ "如果是来自台湾，香港地区，可以选择BIG5，如果来自其他地区可以选择 UTF-8。" }}
      </a-typography-text>
      <a-radio-group v-model:value="dialog.code">
        <a-radio-button value="utf-8">UTF-8</a-radio-button>
        <a-radio-button value="gbk">GBK</a-radio-button>
        <a-radio-button value="big5">BIG5</a-radio-button>
      </a-radio-group>
    </a-space>

    <a-space v-if="dialog.mode == 'zip'" direction="vertical" class="w-100 mt-16">
      <a-typography-text>
        {{ "面板压缩后的 ZIP 文件，将全部以 UTF-8 编码打包，如需要进行解压操作，请选择 UTF-8 编码进行解压！" }}
      </a-typography-text>
    </a-space>

    <a-space v-if="dialog.mode == 'permission'" direction="vertical" class="w-100 select-none">
      <a-spin :spinning="permission.loading">
        <div class="flex-between permission">
          <a-checkbox-group
            v-for="item in permission.item"
            :key="item.key"
            v-model:value="permission.data[item.role]"
          >
            <a-row class="direction-column son">
              <a-typography-text class="mb-10">
                <strong>{{ item.key }}</strong>
              </a-typography-text>
              <a-col class="mb-10 options">
                <a-checkbox value="4">{{ "读取" }}</a-checkbox>
              </a-col>
              <a-col class="mb-10 options">
                <a-checkbox value="2">{{ "写入" }}</a-checkbox>
              </a-col>
              <a-col class="mb-10 options">
                <a-checkbox value="1">{{ "执行" }}</a-checkbox>
              </a-col>
            </a-row>
          </a-checkbox-group>
        </div>
        <a-checkbox v-model:checked="permission.deep" class="mt-15">
          {{ "应用到子目录" }}
        </a-checkbox>
      </a-spin>
    </a-space>
  </a-modal>

  <FileEditor
    v-if="daemonId && instanceId"
    ref="FileEditorDialog"
    :daemon-id="daemonId"
    :instance-id="instanceId"
    @save="getFileList"
  />

  <a-modal
    v-model:open="recycleBin.open"
    :title="'实例回收站'"
    :width="920"
    :footer="null"
  >
    <div class="recycle-bin-toolbar">
      <p class="recycle-bin-note">{{ "本实例各目录中已删除的文件和文件夹会统一存放在此处。" }}</p>
    </div>
    <a-spin :spinning="recycleBin.loading || recycleBin.emptying">
      <a-table
        :data-source="recycleBin.items"
        :columns="recycleColumns"
        :row-key="(item: RecycleBinItem) => item.id"
        :pagination="false"
        :scroll="isPhone ? { y: 360 } : { x: 'max-content', y: 360 }"
        size="small"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'type'">
            {{ ({ file: "文件", directory: "目录", link: "符号链接", other: "其他" } as Record<string, string>)[record.type] ?? "其他" }}
          </template>
          <template v-else-if="column.key === 'deletedAt'">
            {{ dayjs(record.deletedAt).format("YYYY-MM-DD HH:mm:ss") }}
          </template>
          <template v-else-if="column.key === 'size'">
            {{ record.size > 0 ? convertFileSize(String(record.size)) : "--" }}
          </template>
          <template v-else-if="column.key === 'actions'">
            <div class="recycle-bin-actions">
              <a-button
                type="link"
                size="small"
                :disabled="recycleBin.loading || recycleBin.emptying"
                @click="restoreRecycleItem(record as RecycleBinItem)"
              >
                {{ "恢复" }}
              </a-button>
            </div>
          </template>
        </template>
        <template #emptyText>
          <span>{{ "回收站为空" }}</span>
        </template>
      </a-table>
      <div class="recycle-bin-pagination" v-if="recycleBin.total > recycleBin.pageSize">
        <a-pagination
          :current="recycleBin.page + 1"
          :page-size="recycleBin.pageSize"
          :total="recycleBin.total"
          size="small"
          @change="(page: number) => changeRecycleBinPage(page - 1)"
        />
      </div>
    </a-spin>
  </a-modal>
</template>

<style lang="scss" scoped>
.search-input {
  text-align: center;
  width: 100%;
  max-width: 340px;
}

.file-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;

  :deep(.ant-btn) {
    padding: 0 8px;
  }
}

.file-selected-info {
  margin-right: 2px;
  font-size: 12px;
  white-space: nowrap;
}

.file-name {
  color: inherit;
  max-width: 100%;
  padding: 0;
  height: auto;
  line-height: 1.25;
  white-space: normal;
  text-align: left;

  &:hover {
    color: #1677ff;
  }
}

.row-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 2px;
  white-space: nowrap;

  :deep(.ant-btn-link) {
    padding: 0 4px;
    height: 24px;
  }
}

.file-tabs {
  margin-bottom: 4px;

  :deep(.ant-tabs-nav) {
    margin-bottom: 6px;
  }

  // Editable-card tabs already render their own borders. The global tabs
  // container border would create a second, overlapping frame around them.
  :deep(.ant-tabs-nav-list) {
    border: 0;
    padding: 0;
    background: transparent;
  }
}

.file-path-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

@media (max-width: 992px) {
  .search-input {
    text-align: center;
    width: 100% !important;
    max-width: none;
  }
}

.file-breadcrumbs {
  border: 1px solid var(--card-border-color);
  border-radius: var(--button-radius);
  flex: 1;
  background: var(--background-color-white);
  min-width: 0;
  overflow-x: auto;
  white-space: nowrap;

  .file-breadcrumbs-item {
    padding: 4px 7px;
    cursor: pointer;
    display: inline-block;
    min-width: 28px;
    text-align: center;
  }

  .file-breadcrumbs-item:hover {
    background-color: var(--color-gray-4);
  }
}

.file-breadcrumbs-input {
  flex: 1;
  border-radius: var(--button-radius);
}

.file-transfer-error {
  display: block;
  overflow-wrap: anywhere;
  margin: -12px 0 8px;
}

.recycle-bin-note {
  flex: 1;
  margin: 0;
  padding: 7px 9px;
  border-left: 3px solid var(--color-primary-6);
  background: var(--background-color-white);
}

.recycle-bin-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.recycle-bin-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;

  :deep(.ant-btn-link) {
    padding: 0 4px;
    height: 24px;
  }
}

.recycle-bin-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 10px;
}

@media (max-width: 560px) {
  .recycle-bin-toolbar {
    align-items: stretch;
    flex-direction: column;
  }
}

:global(.file-delete-confirmation .file-delete-confirm-warning) {
  margin: 0 0 8px;
  color: #842323;
  font-weight: 600;
}

:global(.file-delete-confirm-list) {
  max-height: 240px;
  overflow: auto;
  margin: 0;
  padding: 7px 8px 7px 30px;
  border-top: 1px solid #9d9d9d;
  border-bottom: 1px solid #9d9d9d;
  background: #fff;
  color: #202020;
  font-family: var(--font-family-mono, "Courier New", monospace);
  overflow-wrap: anywhere;
}

:global(.file-delete-confirm-list li + li) {
  margin-top: 3px;
}

:deep(.ant-table-small .ant-table-cell) {
  padding: 5px 8px !important;
}

@media (max-width: 350px) {
  .permission {
    flex-direction: column;

    .son {
      width: 100%;
    }
  }
}
</style>
