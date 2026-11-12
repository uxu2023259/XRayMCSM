<script setup lang="ts">
import BetweenMenus from "@/components/BetweenMenus.vue";
import CardPanel from "@/components/CardPanel.vue";
import { useDownloadFileDialog } from "@/components/fc";
import { useLayoutCardTools } from "@/hooks/useCardTools";
import { useFileManager } from "@/hooks/useFileManager";
import { useRightClickMenu } from "@/hooks/useRightClickMenu";
import { useScreen } from "@/hooks/useScreen";
import { getCurrentLang, t } from "@/lang/i18n";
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
  emptyRecycleBin,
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
      title: t("TXT_CODE_94c193de"),
      dataIndex: "name",
      key: "name",
      minWidth: 200
    },
    {
      align: "center",
      title: t("TXT_CODE_67d68dd1"),
      dataIndex: "type",
      key: "type",
      customRender: (e: { text: number; record: { name: string } }) => {
        return e.text == 1 ? filterFileName(e.record.name) : t("TXT_CODE_e5f949c");
      },
      condition: () => !isPhone.value,
      minWidth: 120
    },
    {
      align: "center",
      title: t("TXT_CODE_94bb113a"),
      dataIndex: "size",
      key: "size",
      customRender: (e: { text: number }) =>
        e.text == 0 ? "--" : convertFileSize(e.text.toString()),
      minWidth: 120,
      condition: () => !isPhone.value
    },
    {
      align: "center",
      title: t("TXT_CODE_d3b29478"),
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
      title: t("TXT_CODE_511aea70"),
      dataIndex: "mode",
      key: "mode",
      minWidth: 100,
      condition: () => !isPhone.value && fileStatus.value?.platform !== "win32"
    },
    {
      align: isPhone.value ? "center" : "right",
      title: t("TXT_CODE_fe731dfc"),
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
      title: t("TXT_CODE_file.recycle.tablePath"),
      dataIndex: "path",
      key: "path",
      ellipsis: true,
      minWidth: isPhone.value ? 170 : 300
    },
    {
      align: "center",
      title: t("TXT_CODE_file.recycle.tableType"),
      dataIndex: "type",
      key: "type",
      width: 110,
      condition: () => !isPhone.value
    },
    {
      align: "center",
      title: t("TXT_CODE_file.recycle.tableDeletedAt"),
      dataIndex: "deletedAt",
      key: "deletedAt",
      width: 175,
      condition: () => !isPhone.value
    },
    {
      align: "right",
      title: t("TXT_CODE_file.recycle.tableSize"),
      dataIndex: "size",
      key: "size",
      width: 100,
      condition: () => !isPhone.value
    },
    {
      align: "center",
      title: t("TXT_CODE_fe731dfc"),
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
    return `(${t("TXT_CODE_59c0c994")})`;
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
    name += `[${t("TXT_CODE_e5f949c")}] ${folder.name}, `;
  }
  for (const file of files) {
    name += `${file.name}, `;
  }

  name = name.slice(0, -2); // trailing comma
  if (name.length > 40) name = name.slice(0, 37) + "..."; // cut if too long

  if (files.length + folders.length > 1) name += ` (${files.length + folders.length})`;

  Modal.confirm({
    title: t("TXT_CODE_52bc24ec"),
    content: `${t("TXT_CODE_52bc24ec")} ${name} ?`,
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
      label: t("TXT_CODE_b147fabc"),
      key: "new",
      children: [
        {
          label: t("TXT_CODE_cfc657db"),
          key: "newFolder",
          onClick: () => touchFile(true)
        },
        {
          label: t("TXT_CODE_1e0b63b6"),
          key: "newFile",
          onClick: () => touchFile()
        }
      ],
      condition: () => !isMultiple.value
    },
    {
      label: t("TXT_CODE_a64f3007"),
      key: "unzip",
      onClick: () => unzipFile(record.name),
      condition: () => record.type === 1 && isCompressFile(record.name)
    },
    {
      label: t("TXT_CODE_ad207008"),
      key: "edit",
      onClick: () => editFile(record.name),
      condition: () => !isMultiple.value && record.type === 1
    },
    {
      label: t("TXT_CODE_65b21404"),
      key: "download",
      onClick: () => downloadFile(record.name),
      condition: () => !isMultiple.value && record.type === 1
    },
    {
      label: t("TXT_CODE_46c4169b"),
      key: "cut",
      onClick: () => setClipBoard("move")
    },
    {
      label: t("TXT_CODE_13ae6a93"),
      key: "copy",
      onClick: () => setClipBoard("copy")
    },
    {
      label: t("TXT_CODE_c83551f5"),
      key: "rename",
      onClick: () => resetName(record.name),
      condition: () => !isMultiple.value
    },
    {
      label: t("TXT_CODE_16853efe"),
      key: "changePermission",
      onClick: () => changePermission(record.name, record.mode),
      condition: () => fileStatus.value?.platform !== "win32"
    },
    {
      label: t("TXT_CODE_88122886"),
      key: "zip",
      onClick: () => zipFile()
    },
    {
      label: t("TXT_CODE_ecbd7449"),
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
                `${t("TXT_CODE_7b2c5414")} ${String(selectedRowKeys.length)} ${t(
                  "TXT_CODE_5cd3b4bd"
                )}`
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
                  {{ t("TXT_CODE_e00c858c") }}
                </a-button>
              </a-upload>

              <a-button @click="triggerUploadFolder">
                {{ t("TXT_CODE_upload_folder") }}
              </a-button>

              <a-button @click="touchFile(true)">
                {{ t("TXT_CODE_cfc657db") }}
              </a-button>

              <a-button @click="touchFile()">
                {{ t("TXT_CODE_1e0b63b6") }}
              </a-button>

              <a-button @click="downloadFromURLFile">
                {{ t("TXT_CODE_5b364aef") }}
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
                {{ t("TXT_CODE_f0260e51") }}
              </a-button>
              <a-button @click="reloadList()">
                {{ t("TXT_CODE_a53573af") }}
              </a-button>
              <a-button @click="openRecycleBin">
                {{ t("TXT_CODE_file.recycle.open") }}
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
                  {{ t("TXT_CODE_5cb656b9") }}
                </a-button>
              </a-dropdown>
            </div>
          </template>
          <template #center>
            <div class="search-input">
              <a-input
                v-model:value.trim.lazy="operationForm.name"
                :placeholder="t('TXT_CODE_7cad42a5')"
                allow-clear
                @change="handleSearchChange()"
              >
                <template #clearIcon>{{ t("TXT_CODE_7333c7f7") }}</template>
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
                :aria-label="t('TXT_CODE_ed3fc23')"
                @click="uploadService.unsuspend()"
              >
                {{ t("TXT_CODE_ed3fc23") }}
              </a-button>
              <a-button
                v-else
                type="link"
                size="small"
                :aria-label="t('TXT_CODE_upload_pause')"
                @click="uploadService.suspend()"
              >
                {{ t("TXT_CODE_upload_pause") }}
              </a-button>
              <a-button
                type="link"
                size="small"
                :aria-label="t('TXT_CODE_7ec87e8a')"
                @click="uploadService.stop()"
              >
                {{ t("TXT_CODE_7ec87e8a") }}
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
                addAriaLabel: t('TXT_CODE_file.addTab'),
                removeAriaLabel: t('TXT_CODE_file.closeTab')
              }"
              @edit="onEditTabs"
              @change="(key) => handleChangeTab(key as string)"
            >
              <template #addIcon>{{ t("TXT_CODE_file.addTab") }}</template>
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
                <a-select-option value="/">{{ t("TXT_CODE_28124988") }}</a-select-option>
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
                  :aria-label="t('TXT_CODE_a0451c97')"
                  @click="stopDownloadFileFromUrl(dTask.taskId)"
                >
                  {{ t("TXT_CODE_a0451c97") }}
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
              {{ t("TXT_CODE_dd06dea2") + fileStatus?.instanceFileTask + t("TXT_CODE_3e959ce7") }}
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
                        {{ t("TXT_CODE_fe731dfc") }}
                      </a-button>
                    </a-dropdown>
                    <div v-else class="row-actions">
                      <a-button
                        v-if="record.type === 0"
                        type="link"
                        size="small"
                        @click="rowClickTable(record.name, record.type)"
                      >
                        {{ t("TXT_CODE_FILE_QUICK_OPEN") }}
                      </a-button>
                      <a-button v-else type="link" size="small" @click="editFile(record.name)">
                        {{ t("TXT_CODE_ad207008") }}
                      </a-button>
                      <a-button
                        type="link"
                        danger
                        size="small"
                        @click="deleteFile(record.name)"
                      >
                        {{ t("TXT_CODE_ecbd7449") }}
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
                          {{ t("TXT_CODE_FILE_MORE") }}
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
      :placeholder="t('TXT_CODE_4ea93630')"
    />

    <a-space v-if="dialog.mode == 'unzip'" direction="vertical" class="w-100">
      <a-typography-title :level="5">{{ t("TXT_CODE_a6453188") }}</a-typography-title>
      <a-radio-group v-model:value="dialog.unzipmode">
        <a-radio-button value="0">{{ t("TXT_CODE_7907c99") }}</a-radio-button>
        <a-radio-button value="1">{{ t("TXT_CODE_329fb904") }}</a-radio-button>
      </a-radio-group>

      <a-input
        v-if="dialog.unzipmode == '1'"
        v-model:value="dialog.value"
        :placeholder="t('TXT_CODE_377e5535')"
      />
    </a-space>

    <a-space v-if="dialog.mode == 'zip'" direction="vertical" class="w-100">
      <a-input
        :ref="dialog.ref"
        v-model:value="dialog.value"
        :placeholder="t('TXT_CODE_366bad15')"
        addon-after=". zip"
      />
    </a-space>

    <a-space v-if="dialog.mode == 'unzip'" direction="vertical" class="w-100 mt-16">
      <a-typography-title :level="5">{{ t("TXT_CODE_2841f4a") }}</a-typography-title>
      <a-typography-text v-if="getCurrentLang() == 'zh_cn'" type="secondary">
        {{ t("TXT_CODE_b278707d") }}
        <br />
        {{ t("TXT_CODE_48044fc2") }}
        <br />
        {{ t("TXT_CODE_76a82338") }}
      </a-typography-text>
      <a-radio-group v-model:value="dialog.code">
        <a-radio-button value="utf-8">UTF-8</a-radio-button>
        <a-radio-button value="gbk">GBK</a-radio-button>
        <a-radio-button value="big5">BIG5</a-radio-button>
      </a-radio-group>
    </a-space>

    <a-space v-if="dialog.mode == 'zip'" direction="vertical" class="w-100 mt-16">
      <a-typography-text>
        {{ t("TXT_CODE_92ebdc7f") }}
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
                <a-checkbox value="4">{{ t("TXT_CODE_798f592e") }}</a-checkbox>
              </a-col>
              <a-col class="mb-10 options">
                <a-checkbox value="2">{{ t("TXT_CODE_46c4e9ac") }}</a-checkbox>
              </a-col>
              <a-col class="mb-10 options">
                <a-checkbox value="1">{{ t("TXT_CODE_e97669d8") }}</a-checkbox>
              </a-col>
            </a-row>
          </a-checkbox-group>
        </div>
        <a-checkbox v-model:checked="permission.deep" class="mt-15">
          {{ t("TXT_CODE_74fd665e") }}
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
    :title="t('TXT_CODE_file.recycle.title')"
    :width="920"
    :footer="null"
  >
    <div class="recycle-bin-toolbar">
      <p class="recycle-bin-note">{{ t("TXT_CODE_file.recycle.description") }}</p>
      <a-button
        danger
        :disabled="recycleBin.total === 0 || recycleBin.loading || recycleBin.emptying"
        :loading="recycleBin.emptying"
        @click="emptyRecycleBin"
      >
        {{ t("TXT_CODE_file.recycle.emptyButton") }}
      </a-button>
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
            {{ t(`TXT_CODE_file.recycle.type.${record.type}`) }}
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
                {{ t("TXT_CODE_file.recycle.restore") }}
              </a-button>
            </div>
          </template>
        </template>
        <template #emptyText>
          <span>{{ t("TXT_CODE_file.recycle.empty") }}</span>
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
