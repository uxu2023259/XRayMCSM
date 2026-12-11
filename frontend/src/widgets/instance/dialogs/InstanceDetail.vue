<script setup lang="ts">
import {
  useDockerCapabilityEditDialog,
  useDockerDeviceEditDialog,
  useDockerEnvEditDialog,
  useDockerLabelEditDialog,
  usePortEditDialog,
  useUploadFileDialog,
  useVolumeEditDialog
} from "@/components/fc";
import { INSTANCE_TYPE_TRANSLATION } from "@/hooks/useInstance";
import { useScreen } from "@/hooks/useScreen";
import { getNetworkModeList } from "@/services/apis/envImage";
import { updateAnyInstanceConfig } from "@/services/apis/instance";
import { dockerPortsArray } from "@/tools/common";
import { reportErrorMsg } from "@/tools/validator";
import type { DockerNetworkModes, InstanceDetail, QuickStartPackages } from "@/types";
import { defaultQuickStartPackages, TERMINAL_CODE } from "@/types/const";
import type { FormInstance } from "ant-design-vue";
import { message } from "ant-design-vue";
import type { Rule } from "ant-design-vue/es/form";
import { Dayjs } from "dayjs";
import _ from "lodash";
import { computed, defineComponent, ref, unref } from "vue";
import { GLOBAL_INSTANCE_NAME } from "../../../config/const";
import { dayjsToTimestamp, timestampToDayjs } from "../../../tools/time";
import DockerImageSelect from "./components/DockerImageSelect.vue";

interface FormDetail extends InstanceDetail {
  dayjsEndTime?: Dayjs;
  networkAliasesText: string;
  deviceReadBpsText: string;
  deviceWriteBpsText: string;
  imageSelectMethod: "SELECT" | "EDIT";
}

interface CombinedFormData {
  instance: Partial<FormDetail>;
  template: QuickStartPackages;
}

const props = defineProps<{
  instanceInfo?: InstanceDetail;
  instanceId?: string;
  daemonId?: string;
  gameTypeList?: FilterOption[];
  platformList?: FilterOption[];
  categoryList?: FilterOption[];
}>();

const emit = defineEmits(["update", "save-template"]);
const open = ref(false);

// eslint-disable-next-line no-unused-vars
enum TabSettings {
  // eslint-disable-next-line no-unused-vars
  Template,
  // eslint-disable-next-line no-unused-vars
  Basic,
  // eslint-disable-next-line no-unused-vars
  Docker,
  // eslint-disable-next-line no-unused-vars
  Advanced,
  // eslint-disable-next-line no-unused-vars
  ResLimit
}
const activeKey = ref<TabSettings>(TabSettings.Basic);

const formType = ref<"template" | "normal">("normal");
const isEditMode = ref(false);
const isTemplateMode = computed(() => formType.value === "template");
const title = computed(() =>
  isTemplateMode.value
    ? isEditMode.value
      ? "编辑模板"
      : "新增模板"
    : "应用实例设置"
);
const { isPhone } = useScreen();

// Unified form (merged instance + template)
const formRef = ref<FormInstance>();
const formData = ref<CombinedFormData>({
  instance: {},
  template: _.cloneDeep(defaultQuickStartPackages)
});

const formRules = computed<Record<string, any>>(() => ({
  instance: {
    config: {
      nickname: [{ required: true, message: "请输入实例名称" }],
      startCommand: [
        {
          required: true,
          validator: async (_rule: Rule, value: string) => {
            if (value.includes("\n")) throw new Error("启动命令中不可包含换行，这并非脚本文件，不可执行多条命令");
          },
          trigger: "change"
        }
      ],
      cwd: [{ required: true, message: "请输入工作目录" }],
      basePort: [
        {
          validator: async (_rule: Rule, value: number) => {
            if (value !== undefined && value !== null && value !== 0) {
              if (value < 0 || value > 65535) {
                throw new Error("端口号必须在 0-65535 范围内");
              }
            }
          },
          trigger: "change"
        }
      ],
      docker: {
        image: [
          {
            required: true,
            validator: async (_rule: Rule, value: string) => {
              if (!isDockerMode.value) return;
              const ErrMsg =
                formData.value?.instance?.imageSelectMethod === "EDIT"
                  ? "请输入镜像名称"
                  : "请选择实例镜像";
              if (value === "") throw new Error(ErrMsg);
            },
            trigger: "change"
          }
        ],
        networkMode: [
          {
            validator: async (_rule: Rule, value: string) => {
              if (!isDockerMode.value) return;
              if (value === "") throw new Error("请选择网络模式");
            }
          }
        ]
      }
    }
  },
  template: {
    title: [{ required: true, message: "请输入模板名称" }],
    language: [{ required: true, message: "请选择语言" }],
    platform: [{ required: true, message: "请选择运行平台" }],
    description: [{ required: true, message: "请输入模板介绍" }],
    image: [{ required: true, message: "请输入封面URL" }],
    author: [{ required: true, message: "请输入模板作者" }],
    gameType: [{ required: true, message: "请选择一级分类" }],
    category: [{ required: true, message: "请选择二级分类" }],
    runtime: [{ required: true, message: "请输入环境要求" }],
    hardware: [{ required: true, message: "请输入硬件要求" }],
    setupInfo: {
      type: [{ required: true, message: "请选择游戏类型" }]
    }
  }
}));

const SEARCH_ALL_KEY = "ALL";

interface FilterOption {
  label: string;
  value: string;
}

const templateIndex = ref<number>(-1);
const languageOptions = ref<FilterOption[]>([
  { label: "简体中文", value: "zh_cn" },
  { label: "English", value: "en_us" }
]);

const initFormDetail = () => {
  if (props.instanceInfo) {
    formData.value.instance = {
      ...props.instanceInfo,
      dayjsEndTime: timestampToDayjs(props.instanceInfo?.config?.endTime),
      networkAliasesText: props.instanceInfo?.config?.docker.networkAliases?.join(",") || "",
      deviceReadBpsText: props.instanceInfo?.config?.docker.deviceReadBps?.join(",") || "",
      deviceWriteBpsText: props.instanceInfo?.config?.docker.deviceWriteBps?.join(",") || "",
      imageSelectMethod: "SELECT"
    };
  } else {
    selectOptions.value.appGameTypeList = props.gameTypeList;
    selectOptions.value.appPlatformList = props.platformList;
    selectOptions.value.appCategoryList = props.categoryList;

    formData.value.instance = {
      config: formData.value.template!.setupInfo!,
      dayjsEndTime: timestampToDayjs(formData.value.template!.setupInfo!.endTime),
      networkAliasesText:
        formData.value.template!.setupInfo!.docker.networkAliases?.join(",") || "",
      deviceReadBpsText: formData.value.template!.setupInfo!.docker.deviceReadBps?.join(",") || "",
      deviceWriteBpsText:
        formData.value.template!.setupInfo!.docker.deviceWriteBps?.join(",") || "",
      imageSelectMethod: "SELECT"
    };
  }
  initGpuAllocMode();
  initGpuDeviceIdsText();
};

const VNodes = defineComponent({
  props: {
    vnodes: {
      type: Object,
      required: true
    }
  },
  render() {
    return this.vnodes;
  }
});
const selectOptions = ref({
  appGameTypeList: props.gameTypeList,
  appPlatformList: props.platformList,
  appCategoryList: props.categoryList
});
const searchFormData = ref<{
  appGameTypeList: string;
  appPlatformList: string;
  appCategoryList: string;
}>({
  appGameTypeList: "",
  appPlatformList: "",
  appCategoryList: ""
});
const addOption = (item: string, category: keyof typeof selectOptions.value) => {
  selectOptions.value![category]!.push({
    label: item,
    value: item
  });
  searchFormData.value[category] = "";
};

const networkModes = ref<DockerNetworkModes[]>([]);
const { execute: executeGetNetworkModeList } = getNetworkModeList();
const { execute, isLoading } = updateAnyInstanceConfig();

const isGlobalTerminal = computed(() => {
  return props.instanceInfo?.config.nickname === GLOBAL_INSTANCE_NAME;
});

const isDockerMode = computed(() => formData?.value?.instance?.config?.processType === "docker");

// GPU allocation mode: "all" | "count" | "deviceIds"
const gpuAllocMode = ref<"all" | "count" | "deviceIds">("all");

const initGpuAllocMode = () => {
  const docker = formData.value.instance?.config?.docker;
  if (!docker) return;
  if (docker.gpuDeviceIds && docker.gpuDeviceIds.length > 0) {
    gpuAllocMode.value = "deviceIds";
  } else if (typeof docker.gpuCount === "number" && docker.gpuCount >= 1) {
    gpuAllocMode.value = "count";
  } else {
    gpuAllocMode.value = "all";
  }
};

const gpuDeviceIdsText = ref("");
const initGpuDeviceIdsText = () => {
  const docker = formData.value.instance?.config?.docker;
  gpuDeviceIdsText.value = docker?.gpuDeviceIds?.join(",") || "";
};

const onGpuAllocModeChange = () => {
  const docker = formData.value.instance?.config?.docker;
  if (!docker) return;
  if (gpuAllocMode.value === "all") {
    docker.gpuCount = -1;
    docker.gpuDeviceIds = [];
    gpuDeviceIdsText.value = "";
  } else if (gpuAllocMode.value === "count") {
    docker.gpuCount = 1;
    docker.gpuDeviceIds = [];
    gpuDeviceIdsText.value = "";
  } else if (gpuAllocMode.value === "deviceIds") {
    docker.gpuCount = 0;
  }
};

const loadNetworkModes = async () => {
  try {
    const modes = await executeGetNetworkModeList({
      params: {
        daemonId: props.daemonId ?? ""
      }
    });
    if (modes.value) networkModes.value = modes.value;
  } catch (err: any) {
    // ignore
  }
};

const openDialog = async ({ item, i }: { item?: QuickStartPackages; i?: number } = {}) => {
  if (item) {
    formData.value.template = _.cloneDeep(item);
    if (!formData.value.template.setupInfo?.docker)
      formData.value.template.setupInfo!.docker = _.cloneDeep(
        defaultQuickStartPackages.setupInfo!.docker
      );
    isEditMode.value = true;
    templateIndex.value = Number(i);

    formType.value = "template";
    activeKey.value = TabSettings.Template;
  } else if (Number(i) < 0) {
    formData.value.template = _.cloneDeep(defaultQuickStartPackages);
    formData.value.template.language = "zh_cn";
    isEditMode.value = false;

    formType.value = "template";
    activeKey.value = TabSettings.Template;
  } else {
    await Promise.all([loadNetworkModes()]);
  }
  initFormDetail();
  open.value = true;
};

const submit = async () => {
  try {
    if (isTemplateMode.value) {
      await formRef.value?.validate();
      emit("save-template", _.cloneDeep(formData.value.template), templateIndex.value);
      open.value = false;
      message.success(isEditMode.value ? "保存成功" : "创建成功");
      formRef.value?.resetFields();
      formData.value.template = _.cloneDeep(defaultQuickStartPackages);
      return;
    } else {
      await formRef.value?.validate();
      const postData = encodeFormData();
      await execute({
        params: {
          uuid: props.instanceId ?? "",
          daemonId: props.daemonId ?? ""
        },
        data: postData?.config!
      });
      emit("update");
      open.value = false;
      return message.success("更新成功");
    }
  } catch (error: any) {
    console.error(error);
    return reportErrorMsg(error.message ?? "无法保存，请填写所有必填项");
  }
};

const encodeFormData = () => {
  const postData = _.cloneDeep(unref(formData.value.instance));
  if (postData?.config) {
    postData.config.endTime = dayjsToTimestamp(postData.dayjsEndTime);
    postData.config.docker.networkAliases = postData?.networkAliasesText
      ?.split(",")
      ?.map((v) => v.trim())
      ?.filter((v) => v !== "");

    postData.config.docker.deviceReadBps = postData?.deviceReadBpsText
      ?.split(",")
      ?.map((v) => v.trim())
      ?.filter((v) => v !== "");

    postData.config.docker.deviceWriteBps = postData?.deviceWriteBpsText
      ?.split(",")
      ?.map((v) => v.trim())
      ?.filter((v) => v !== "");

    // Encode GPU device IDs from comma-separated text
    if (gpuAllocMode.value === "deviceIds") {
      postData.config.docker.gpuDeviceIds = gpuDeviceIdsText.value
        .split(",")
        .map((v) => v.trim())
        .filter((v) => v !== "");
      postData.config.docker.gpuCount = 0;
    } else if (gpuAllocMode.value === "all") {
      postData.config.docker.gpuCount = -1;
      postData.config.docker.gpuDeviceIds = [];
    } else {
      // count mode: gpuCount is already set via input
      postData.config.docker.gpuDeviceIds = [];
    }

    // If GPU is disabled, clear all GPU sub-fields
    if (!postData.config.docker.gpuEnabled) {
      postData.config.docker.gpuCount = -1;
      postData.config.docker.gpuDeviceIds = [];
    }

    return postData;
  }
  throw new Error("Ref Options is null");
};

const handleEditDockerConfig = async (
  type: "port" | "volume" | "env" | "label" | "device" | "capability"
) => {
  if (type === "port" && formData.value?.instance?.config) {
    // "25565:25565/tcp 8080:8080/tcp" -> Array
    const portArray = dockerPortsArray(formData.value?.instance?.config.docker.ports || []);
    const result = await usePortEditDialog(portArray);
    const portsArray = result.map((v) => `${v.host}:${v.container}/${v.protocol}`);
    formData.value.instance.config.docker.ports = portsArray;
  }

  if (type === "volume" && formData.value?.instance?.config) {
    const volumes = formData.value.instance.config.docker.extraVolumes?.map((v) => {
      const tmp = v.split("|");
      return {
        host: tmp[0] || "",
        container: tmp[1] || ""
      };
    });
    const result = await useVolumeEditDialog(volumes);
    const volumesArray = result.map((v) => `${v.host}|${v.container}`);
    formData.value.instance.config.docker.extraVolumes = volumesArray;
  }

  if (type === "env" && formData.value?.instance?.config) {
    const envs = formData.value.instance.config.docker.env?.map((v) => {
      const tmp = v.split("=");
      return {
        label: tmp.shift() || "",
        value: tmp.join("=") || ""
      };
    });
    const result = await useDockerEnvEditDialog(envs);
    const envsArray = result.map((v) => `${v.label}=${v.value}`);
    formData.value.instance.config.docker.env = envsArray;
  }

  if (type === "label" && formData.value?.instance?.config) {
    const labels = formData.value.instance.config.docker.labels?.map((v) => {
      const tmp = v.split("=");
      return {
        label: tmp.shift() || "",
        value: tmp.join("=") || ""
      };
    });
    const result = await useDockerLabelEditDialog(labels);
    const labelsArray = result.map((v) => `${v.label}=${v.value}`);
    formData.value.instance.config.docker.labels = labelsArray;
  }

  if (type === "capability" && formData.value?.instance?.config) {
    const capAdd = formData.value.instance.config.docker.capAdd || [];
    const capDrop = formData.value.instance.config.docker.capDrop || [];

    const allLabels = [...new Set([...capAdd, ...capDrop])]; // Deduplication solve
    const dialogParams = allLabels.map((label) => ({
      label: label,
      value: capAdd.includes(label) ? "add" : "drop"
    }));

    const result = await useDockerCapabilityEditDialog(dialogParams);

    formData.value.instance.config.docker.capAdd = result
      .filter((item) => item.value === "add")
      .map((item) => item.label);
    formData.value.instance.config.docker.capDrop = result
      .filter((item) => item.value === "drop")
      .map((item) => item.label);
  }

  if (type === "device" && formData.value?.instance?.config) {
    const devices = (formData.value.instance.config.docker.devices || []).map((v) => {
      const tmp = v.split("|");
      return {
        PathOnHost: tmp[0] || "",
        PathInContainer: tmp[1] || "",
        CgroupPermissions: tmp[2] || ""
      };
    });
    const result = await useDockerDeviceEditDialog(devices);
    const devicesArray = result
      .map((v) => {
        if (!v.PathOnHost) return "";
        return !v.PathInContainer && !v.CgroupPermissions
          ? v.PathOnHost
          : !v.CgroupPermissions
          ? `${v.PathOnHost}|${v.PathInContainer}`
          : `${v.PathOnHost}|${v.PathInContainer}|${v.CgroupPermissions}`;
      })
      .filter(Boolean);
    formData.value.instance.config.docker.devices = devicesArray;
  }
};

const handleUploadImg = async () => {
  const url = await useUploadFileDialog();
  if (url && formData.value.template) formData.value.template.image = url;
};

defineExpose({
  openDialog
});
</script>

<template>
  <a-modal
    v-model:open="open"
    centered
    :mask-closable="false"
    :width="isPhone ? '100%' : '1200px'"
    :title="title"
    :confirm-loading="isLoading"
    :ok-text="'保存'"
    @ok="submit"
  >
    <div class="dialog-overflow-container">
      <a-tooltip v-if="!isTemplateMode" :title="'这些设置只有管理员能够查看与更改'" placement="top">
        <a-typography-text type="secondary" class="typography-text-ellipsis">
          {{ "这些设置只有管理员能够查看与更改" }}
        </a-typography-text>
      </a-tooltip>
      <div v-if="!formData?.instance?.config">
        <a-typography-title :level="5"> {{ "此实例配置存在问题，请刷新页面重试，或重新创建实例！" }}. </a-typography-title>
      </div>
      <a-form
        v-if="formData?.instance?.config"
        ref="formRef"
        :model="formData"
        :rules="formRules"
        layout="vertical"
        autocomplete="off"
      >
        <a-tabs v-model:activeKey="activeKey">
          <a-tab-pane
            v-if="isTemplateMode && formData.template"
            :key="TabSettings.Template"
            :tab="'模板信息'"
          >
            <a-row :gutter="10">
              <a-col :span="24" :sm="24" :md="12">
                <a-form-item :name="['template', 'image']">
                  <a-typography-title :level="5" class="require-field">
                    {{ "封面图" }}
                  </a-typography-title>
                  <a-image
                    fallback="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1700' height='800' viewBox='0 0 170 80'%3E%3Crect width='1700' height='800' fill='%230044ff' fill-opacity='0.1'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-size='20' fill='%23ffffff80'%3EEmpty%3C/text%3E%3C/svg%3E"
                    class="cursor-pointer"
                    style="border-radius: 8px"
                    width="100%"
                    :src="formData.template.image"
                    :placeholder="false"
                    :preview="false"
                    @click="handleUploadImg"
                  />
                  <a-input
                    v-model:value="formData.template.image"
                    class="mt-10"
                    :placeholder="'例如：https://example.com/image.png'"
                  />
                </a-form-item>
              </a-col>
              <a-col :span="24" :sm="24" :md="12">
                <a-form-item :name="['template', 'title']">
                  <a-typography-title :level="5" class="require-field">
                    {{ "模板名称" }}
                  </a-typography-title>
                  <a-input
                    v-model:value="formData.template.title"
                    :placeholder="'请输入模板名称'"
                  />
                </a-form-item>

                <a-form-item :name="['template', 'description']">
                  <a-typography-title :level="5" class="require-field">
                    {{ "介绍" }}
                  </a-typography-title>
                  <a-textarea
                    v-model:value="formData.template.description"
                    :placeholder="'建议不要超过 3 行'"
                    allow-clear
                    size="large"
                    :auto-size="{ minRows: 1 }"
                  >
                    <template #clearIcon>{{ "清空" }}</template>
                  </a-textarea>
                </a-form-item>

                <a-row :gutter="10">
                  <a-col :span="24" :lg="12">
                    <a-form-item :name="['template', 'language']">
                      <a-typography-title :level="5" class="require-field">
                        {{ "语言" }}
                      </a-typography-title>
                      <a-select
                        v-model:value="formData.template.language"
                        :placeholder="'请选择语言'"
                        :options="languageOptions"
                      />
                    </a-form-item>
                  </a-col>
                  <a-col :span="24" :lg="12">
                    <a-form-item :name="['template', 'author']">
                      <a-typography-title :level="5" class="require-field">
                        {{ "模板作者 / 提供者" }}
                      </a-typography-title>
                      <a-input
                        v-model:value="formData.template.author"
                        :placeholder="'请输入作者名称'"
                      />
                    </a-form-item>
                  </a-col>
                </a-row>
              </a-col>
            </a-row>

            <a-row :gutter="10">
              <a-col :span="24" :sm="12" :lg="6">
                <a-form-item :name="['template', 'setupInfo', 'type']">
                  <a-typography-title :level="5" class="require-field">
                    {{ "游戏类型" }}
                  </a-typography-title>
                  <a-select
                    v-if="formData.template.setupInfo"
                    v-model:value="formData.template.setupInfo.type"
                    :placeholder="'请选择'"
                    show-search
                  >
                    <a-select-option
                      v-for="(item, key) in INSTANCE_TYPE_TRANSLATION"
                      :key="key"
                      :value="key"
                    >
                      {{ item }}
                    </a-select-option>
                  </a-select>
                </a-form-item>
              </a-col>
              <a-col :span="24" :sm="12" :lg="6">
                <a-form-item :name="['template', 'gameType']">
                  <a-typography-title :level="5" class="require-field">
                    {{ "一级分类（游戏名称）" }}
                  </a-typography-title>
                  <a-select
                    v-model:value="formData.template.gameType"
                    show-search
                    :placeholder="'请选择'"
                    :options="
                      selectOptions.appGameTypeList?.filter((item) => item.value !== SEARCH_ALL_KEY)
                    "
                  >
                    <template #dropdownRender="{ menuNode: menu }">
                      <v-nodes :vnodes="menu" />
                      <a-divider style="margin: 4px 0" />
                      <a-space style="padding: 4px 8px">
                        <a-input
                          ref="inputRef"
                          v-model:value="searchFormData.appGameTypeList"
                          size="middle"
                        />
                        <a-button
                          type="text"
                          @click="addOption(searchFormData.appGameTypeList, 'appGameTypeList')"
                        >
                          {{ "添加" }}
                        </a-button>
                      </a-space>
                    </template>
                  </a-select>
                </a-form-item>
              </a-col>
              <a-col :span="24" :sm="12" :lg="6">
                <a-form-item :name="['template', 'platform']">
                  <a-typography-title :level="5" class="require-field">
                    {{ "运行平台" }}
                  </a-typography-title>
                  <a-select
                    v-model:value="formData.template.platform"
                    show-search
                    :placeholder="'请选择'"
                    :options="
                      selectOptions.appPlatformList?.filter((item) => item.value !== SEARCH_ALL_KEY)
                    "
                  >
                    <template #dropdownRender="{ menuNode: menu }">
                      <v-nodes :vnodes="menu" />
                      <a-divider style="margin: 4px 0" />
                      <a-space style="padding: 4px 8px">
                        <a-input
                          ref="inputRef"
                          v-model:value="searchFormData.appPlatformList"
                          size="middle"
                        />
                        <a-button
                          type="text"
                          @click="addOption(searchFormData.appPlatformList, 'appPlatformList')"
                        >
                          {{ "添加" }}
                        </a-button>
                      </a-space>
                    </template>
                  </a-select>
                </a-form-item>
              </a-col>
              <a-col :span="24" :sm="12" :lg="6">
                <a-form-item :name="['template', 'category']">
                  <a-typography-title :level="5" class="require-field">
                    {{ "二级分类（版本类型）" }}
                  </a-typography-title>
                  <a-select
                    v-model:value="formData.template.category"
                    show-search
                    :placeholder="'请选择'"
                    :options="
                      selectOptions.appCategoryList?.filter((item) => item.value !== SEARCH_ALL_KEY)
                    "
                  >
                    <template #dropdownRender="{ menuNode: menu }">
                      <v-nodes :vnodes="menu" />
                      <a-divider style="margin: 4px 0" />
                      <a-space style="padding: 4px 8px">
                        <a-input
                          ref="inputRef"
                          v-model:value="searchFormData.appCategoryList"
                          size="middle"
                        />
                        <a-button
                          type="text"
                          @click="addOption(searchFormData.appCategoryList, 'appCategoryList')"
                        >
                          {{ "添加" }}
                        </a-button>
                      </a-space>
                    </template>
                  </a-select>
                </a-form-item>
              </a-col>
            </a-row>

            <a-row :gutter="10">
              <a-col :span="24" :sm="12" :lg="8">
                <a-form-item :name="['template', 'runtime']">
                  <a-typography-title :level="5" class="require-field">
                    {{ "环境需求" }}
                  </a-typography-title>
                  <a-input
                    v-model:value="formData.template.runtime"
                    :placeholder="'例如：Java 18+'"
                  />
                </a-form-item>
              </a-col>
              <a-col :span="24" :sm="12" :lg="8">
                <a-form-item :name="['template', 'hardware']">
                  <a-typography-title :level="5" class="require-field">
                    {{ "硬件要求" }}
                  </a-typography-title>
                  <a-input
                    v-model:value="formData.template.hardware"
                    :placeholder="'例如：RAM 4G'"
                  />
                </a-form-item>
              </a-col>
              <a-col :span="24" :sm="12" :lg="8">
                <a-form-item :name="['template', 'size']">
                  <a-typography-title :level="5">
                    {{ "安装包体积（可选）" }}
                  </a-typography-title>
                  <a-input
                    v-model:value="formData.template.size"
                    placeholder="Example: 1024MB, 1GB"
                    allow-clear
                  >
                    <template #clearIcon>{{ "清空" }}</template>
                  </a-input>
                </a-form-item>
              </a-col>
            </a-row>

            <a-form-item :name="['template', 'targetLink']">
              <a-typography-title :level="5">
                {{ "安装包下载地址（可选）" }}
              </a-typography-title>
              <a-input
                v-model:value="formData.template.targetLink"
                :placeholder="'仅支持游戏官方下载地址及 ZIP 格式文件'"
              />
            </a-form-item>

            <a-form-item :name="['template', 'tags']">
              <a-typography-title :level="5">
                {{ "标签（可选）" }}
              </a-typography-title>
              <a-select
                v-model:value="formData.template.tags"
                mode="tags"
                :placeholder="'例如：apple, banana, cherry'"
                :token-separators="[',']"
              ></a-select>
            </a-form-item>
          </a-tab-pane>
          <a-tab-pane :key="TabSettings.Basic" :tab="'基础设置'">
            <a-row :gutter="10">
              <a-col v-if="!isTemplateMode" :xs="24" :lg="8" :offset="0">
                <a-form-item :name="['instance', 'config', 'nickname']">
                  <a-typography-title :level="5" class="require-field">
                    {{ "实例名称" }}
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'支持任何语言，尽可能保证唯一性'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "支持任何语言，尽可能保证唯一性" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-input
                    v-model:value="formData.instance.config.nickname"
                    :disabled="isGlobalTerminal"
                  />
                </a-form-item>
              </a-col>
              <a-col v-if="!isTemplateMode" :xs="24" :lg="8" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5" class="require-field">
                    {{ "实例类型" }}
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'不同的类型会在某些功能上有细微的差别'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "不同的类型会在某些功能上有细微的差别" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-select
                    v-model:value="formData.instance.config.type"
                    :placeholder="'请选择'"
                    :disabled="isGlobalTerminal"
                  >
                    <a-select-option
                      v-for="(item, key) in INSTANCE_TYPE_TRANSLATION"
                      :key="key"
                      :value="key"
                    >
                      {{ item }}
                    </a-select-option>
                  </a-select>
                </a-form-item>
              </a-col>

              <a-col v-if="!isTemplateMode" :xs="24" :lg="8" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5">{{ "到期时间" }}</a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'到期后实例将无法启动'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "到期后实例将无法启动" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-date-picker
                    v-model:value="formData.instance.dayjsEndTime"
                    size="large"
                    show-time
                    style="width: 100%"
                    :placeholder="'无限制'"
                    :disabled="isGlobalTerminal"
                    :clear-icon="'清空'"
                  >
                    <template #suffixIcon>{{ "打开" }}</template>
                    <template #superPrevIcon>
                      <span :title="'上一年'">{{ "上一个" }}</span>
                    </template>
                    <template #prevIcon>
                      <span :title="'上个月'">{{ "上一个" }}</span>
                    </template>
                    <template #nextIcon>
                      <span :title="'下个月'">{{ "下一个" }}</span>
                    </template>
                    <template #superNextIcon>
                      <span :title="'下一年'">{{ "下一个" }}</span>
                    </template>
                  </a-date-picker>
                </a-form-item>
              </a-col>

              <a-col :xs="24" :offset="0">
                <a-form-item :name="['instance', 'config', 'startCommand']">
                  <a-typography-title :level="5">
                    {{ "启动命令" }}
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-typography-text type="secondary" class="typography-text-ellipsis">
                      <!-- eslint-disable-next-line vue/no-v-html -->
                      <span v-html="'适用于任何控制台程序的启动命令，不支持脚本文件；<br />列如： \u0022C://Program Files/Java/bin/java.exe\u0022 -Dfile.encoding=utf-8 -Djline.terminal=jline.UnsupportedTerminal -jar my server.jar -nogui <br/>如果使用 Docker 容器，则可以不填写启动命令，将以镜像定义的命令启动'"></span>
                    </a-typography-text>
                  </a-typography-paragraph>
                  <a-input-group compact style="display: flex">
                    <a-textarea
                      v-model:value="formData.instance.config.startCommand"
                      :rows="5"
                      style="min-height: 40px"
                      :placeholder="isDockerMode ? '留空将使用 Docker 镜像自带命令启动' : '请填写启动命令'"
                    />
                  </a-input-group>
                </a-form-item>
              </a-col>

              <a-col :xs="24" :md="12" :offset="0">
                <a-form-item :name="['instance', 'config', 'stopCommand']">
                  <a-typography-title :level="5">
                    {{ "关闭实例命令" }}
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-typography-text type="secondary" class="typography-text-ellipsis">
                      {{ "当点击“关闭实例”按钮时，会立刻执行此命令，^C 代表 Ctrl+C 信号。" }}
                    </a-typography-text>
                  </a-typography-paragraph>
                  <a-input-group compact style="display: flex">
                    <a-input
                      v-model:value="formData.instance.config.stopCommand"
                      :placeholder="'请输入关闭实例命令，列如：stop、exit、^C、等'"
                    />
                  </a-input-group>
                </a-form-item>
              </a-col>

              <a-col :xs="24" :md="12" :offset="0">
                <a-form-item :name="['instance', 'config', 'stopTimeout']">
                  <a-typography-title :level="5">
                    {{ "停止超时（秒）" }}
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-typography-text type="secondary" class="typography-text-ellipsis">
                      {{ "发送关闭实例命令后，超过此秒数仍未关闭，将自动强制终止，设为 0 代表停用。" }}
                    </a-typography-text>
                  </a-typography-paragraph>
                  <a-input-number
                    v-model:value="formData.instance.config.stopTimeout"
                    size="large"
                    :min="0"
                    :max="86400"
                    :step="1"
                    :precision="0"
                    style="width: 100%"
                  />
                </a-form-item>
              </a-col>
            </a-row>
          </a-tab-pane>
          <a-tab-pane :key="TabSettings.Advanced" :tab="'高级设置'">
            <a-row :gutter="10">
              <a-col v-if="!isTemplateMode" :xs="24" :offset="0">
                <a-form-item :name="['instance', 'config', 'cwd']">
                  <a-typography-title :level="5" class="require-field">
                    {{ "工作目录" }}
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'实例运行的工作目录，可填绝对路径与相对路径'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "实例运行的工作目录，可填绝对路径与相对路径" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-input v-model:value="formData.instance.config.cwd" />
                </a-form-item>
              </a-col>
              <a-col :xs="24" :lg="6" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5" class="require-field">
                    {{ "文件管理编码" }}
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'文件管理功能的解压缩，编辑等编码'" placement="top">
                      <a-typography-text type="secondary" :class="['typography-text-ellipsis']">
                        {{ "文件管理功能的解压缩，编辑等编码" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-select
                    v-model:value="formData.instance.config.fileCode"
                    :placeholder="'请选择'"
                  >
                    <a-select-option v-for="item in TERMINAL_CODE" :key="item" :value="item">
                    </a-select-option>
                  </a-select>
                </a-form-item>
              </a-col>
              <a-col :xs="24" :lg="6" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5">{{ "使用其他系统用户" }}</a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip
                      :title="'设定启动进程使用的系统用户，您可能需要自行解决因为权限问题带来的问题。' + '\n' + '同时此选项也会影响实例 Docker 容器中的用户：留空则普通实例继承面板用户，Docker 实例使用镜像默认用户。不确定请勿修改。'"
                      placement="top"
                    >
                      <a-typography-text
                        type="secondary"
                        :class="[!isPhone && 'two-line-height', 'typography-text-ellipsis']"
                      >
                        <span>{{ "设定启动进程使用的系统用户，您可能需要自行解决因为权限问题带来的问题。" }}</span>
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-input
                    v-model:value="formData.instance.config.runAs"
                    :placeholder="'留空使用面板用户'"
                    :disabled="isGlobalTerminal"
                  />
                </a-form-item>
              </a-col>
            </a-row>
          </a-tab-pane>
          <a-tab-pane
            v-if="!isGlobalTerminal"
            :key="TabSettings.Docker"
            :tab="'容器化'"
          >
            <a-row :gutter="10">
              <a-col :xs="24" :lg="8" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5">
                    {{ "启用 Docker 容器" }}
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'启用后，实例将在“沙盒”环境中运行，大部分操作不会影响到宿主机安全'" placement="top">
                      <a-typography-text
                        type="secondary"
                        :class="[!isPhone && 'two-line-height', 'typography-text-ellipsis']"
                      >
                        {{ "启用后，实例将在“沙盒”环境中运行，大部分操作不会影响到宿主机安全" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <div class="ml-4">
                    <a-switch
                      v-model:checked="formData.instance.config.processType"
                      :disabled="isGlobalTerminal"
                      checked-value="docker"
                      un-checked-value="general"
                    >
                      <template #checkedChildren>{{ "是" }}</template>
                      <template #unCheckedChildren>{{ "否" }}</template>
                    </a-switch>
                  </div>
                </a-form-item>
              </a-col>
              <template v-if="isDockerMode">
                <a-col :xs="24" :lg="16" :offset="0">
                  <a-form-item :name="['instance', 'config', 'docker', 'image']">
                    <a-typography-title :level="5" :class="{ 'require-field': isDockerMode }">
                      {{
                        formData.instance.imageSelectMethod === "SELECT"
                          ? "Docker 镜像"
                          : "完整镜像名"
                      }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip
                        :title="
                          formData.instance.imageSelectMethod === 'SELECT'
                            ? '指定容器使用哪个镜像运行'
                            : '请自行确保此镜像存在，且需要携带 tag 等信息，实例运行前将自动拉取此镜像'
                        "
                        placement="top"
                      >
                        <a-typography-text
                          type="secondary"
                          :class="[!isPhone && 'two-line-height', 'typography-text-ellipsis']"
                        >
                          {{
                            formData.instance.imageSelectMethod === "SELECT"
                              ? "指定容器使用哪个镜像运行"
                              : "请自行确保此镜像存在，且需要携带 tag 等信息，实例运行前将自动拉取此镜像"
                          }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <DockerImageSelect
                      :model-value="formData.instance.config?.docker?.image ?? ''"
                      :image-select-method="formData.instance.imageSelectMethod ?? 'SELECT'"
                      :daemon-id="daemonId ?? ''"
                      @update:model-value="(v) => (formData.instance.config!.docker!.image = v)"
                      @update:image-select-method="(v) => (formData.instance.imageSelectMethod = v)"
                    />
                  </a-form-item>
                </a-col>

                <a-col :xs="24" :lg="8" :offset="0">
                  <a-form-item name="changeWorkdir">
                    <a-typography-title :level="5" :class="{ 'require-field': isDockerMode }">
                      {{ "更变容器默认工作目录" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'启动容器时，将自动忽略镜像默认的工作目录，强制切换到当前目录到“数据储存目录”'" placement="top">
                        <a-typography-text
                          type="secondary"
                          :class="[!isPhone && 'two-line-height', 'typography-text-ellipsis']"
                        >
                          {{ "启动容器时，将自动忽略镜像默认的工作目录，强制切换到当前目录到“数据储存目录”" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-switch
                      v-model:checked="formData.instance.config.docker.changeWorkdir"
                      :disabled="isGlobalTerminal"
                      :checked-value="true"
                      :un-checked-value="false"
                    >
                      <template #checkedChildren>{{ "是" }}</template>
                      <template #unCheckedChildren>{{ "否" }}</template>
                    </a-switch>
                  </a-form-item>
                </a-col>

                <a-col :xs="24" :lg="16" :offset="0">
                  <a-form-item>
                    <a-typography-title :level="5">{{ "容器内工作目录" }}</a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'请填写容器内部的目录路径，设置后，“文件管理”中的所有文件将挂载到填写的路径目录内'" placement="top">
                        <a-typography-text
                          type="secondary"
                          :class="[!isPhone && 'two-line-height', 'typography-text-ellipsis']"
                        >
                          {{ "请填写容器内部的目录路径，设置后，“文件管理”中的所有文件将挂载到填写的路径目录内" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.instance.config.docker.workingDir"
                      :placeholder="'注意：如果此处为空，则不会绑定文件管理中的文件到容器中！'"
                    />
                  </a-form-item>
                </a-col>

                <a-col :xs="24" :lg="8" :offset="0">
                  <a-form-item>
                    <a-typography-title :level="5">{{ "挂载更多目录" }}</a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'挂载额外路径到容器中'" placement="top">
                        <a-typography-text type="secondary" class="typography-text-ellipsis">
                          {{ "挂载额外路径到容器中" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-input-group compact>
                      <a-button type="default" @click="() => handleEditDockerConfig('volume')">
                        {{ "编辑" }}
                      </a-button>
                    </a-input-group>
                  </a-form-item>
                </a-col>

                <a-col :xs="24" :lg="8" :offset="0">
                  <a-form-item>
                    <a-typography-title :level="5">{{ "开放端口" }}</a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'通过映射让容器进程使用主机的真实端口'" placement="top">
                        <a-typography-text type="secondary" class="typography-text-ellipsis">
                          {{ "通过映射让容器进程使用主机的真实端口" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-input-group compact>
                      <a-button type="default" @click="() => handleEditDockerConfig('port')">
                        {{ "编辑" }}
                      </a-button>
                    </a-input-group>
                  </a-form-item>
                </a-col>

                <a-col v-if="!isTemplateMode" :xs="24" :lg="8" :offset="0">
                  <a-form-item :name="['instance', 'config', 'basePort']">
                    <a-typography-title :level="5">
                      {{ "分配的起始端口" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'这个数字对应 mcsm_port1 到 mcsm_port5 的变量，每次新增实例都会递增分配'" placement="top">
                        <a-typography-text type="secondary" class="typography-text-ellipsis">
                          {{ "这个数字对应 mcsm_port1 到 mcsm_port5 的变量，每次新增实例都会递增分配" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.instance.config.basePort"
                      :min="0"
                      :max="65535"
                      :placeholder="'请选择'"
                      :disabled="isGlobalTerminal"
                      style="width: 100%"
                    />
                  </a-form-item>
                </a-col>

                <a-col :xs="24" :lg="8" :offset="0">
                  <a-form-item>
                    <a-typography-title :level="5">{{ "环境变量" }}</a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'为容器传递环境变量'" placement="top">
                        <a-typography-text type="secondary" class="typography-text-ellipsis">
                          {{ "为容器传递环境变量" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-input-group compact>
                      <a-button type="default" @click="() => handleEditDockerConfig('env')">
                        {{ "编辑" }}
                      </a-button>
                    </a-input-group>
                  </a-form-item>
                </a-col>

                <a-col :xs="24" :lg="8" :offset="0">
                  <a-form-item>
                    <a-typography-title :level="5">{{ "标签" }}</a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'传递标签到容器'" placement="top">
                        <a-typography-text type="secondary" class="typography-text-ellipsis">
                          {{ "传递标签到容器" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-input-group compact>
                      <a-button type="default" @click="() => handleEditDockerConfig('label')">
                        {{ "编辑" }}
                      </a-button>
                    </a-input-group>
                  </a-form-item>
                </a-col>

                <a-col :xs="24" :lg="8" :offset="0">
                  <a-form-item :name="['instance', 'config', 'docker', 'networkMode']">
                    <a-typography-title :level="5" :class="{ 'require-field': isDockerMode }">
                      {{ "网络模式" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'选择容器接入的网络模式 如 bridge 网桥'" placement="top">
                        <a-typography-text type="secondary" class="typography-text-ellipsis">
                          {{ "选择容器接入的网络模式 如 bridge 网桥" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-select
                      v-model:value="formData.instance.config.docker.networkMode"
                      size="large"
                      style="width: 100%"
                      :placeholder="'请选择'"
                      @focus="loadNetworkModes"
                    >
                      <a-select-option
                        v-for="item in networkModes"
                        :key="item"
                        :value="item.Name"
                      ></a-select-option>
                    </a-select>
                  </a-form-item>
                </a-col>

                <a-col :xs="24" :lg="8" :offset="0">
                  <a-form-item>
                    <a-typography-title :level="5">{{ "网络别名" }}</a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'用于在自定义网络中容器互相访问，空格分隔'" placement="top">
                        <a-typography-text type="secondary" class="typography-text-ellipsis">
                          {{ "用于在自定义网络中容器互相访问，空格分隔" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.instance.networkAliasesText"
                      :placeholder="'选填，无特殊需求不建议填写此项'"
                    />
                  </a-form-item>
                </a-col>

                <a-col :xs="24" :lg="8" :offset="0">
                  <a-form-item>
                    <a-typography-title :level="5">{{ "容器名" }}</a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'容器创建使用的名字，为空随机生成'" placement="top">
                        <a-typography-text type="secondary" class="typography-text-ellipsis">
                          {{ "容器创建使用的名字，为空随机生成" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-tooltip placement="bottom">
                      <template #title>{{ "选填，无特殊需求不建议填写此项" }}</template>
                      <a-input
                        v-model:value="formData.instance.config.docker.containerName"
                        :placeholder="'选填，示例 lobby-1'"
                      />
                    </a-tooltip>
                  </a-form-item>
                </a-col>

                <a-col :xs="24" :lg="8" :offset="0">
                  <a-form-item name="privilegedMode">
                    <a-typography-title :level="5">
                      {{ "特权模式" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'特权模式允许容器访问宿主机上的所有设备，权限较高，存在安全风险。'" placement="top">
                        <a-typography-text
                          type="secondary"
                          :class="[!isPhone && 'two-line-height', 'typography-text-ellipsis']"
                        >
                          {{ "特权模式允许容器访问宿主机上的所有设备，权限较高，存在安全风险。" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <div class="ml-4">
                      <a-switch
                        v-model:checked="formData.instance.config.docker.privileged"
                        :disabled="isGlobalTerminal"
                        :checked-value="true"
                        :un-checked-value="false"
                      >
                        <template #checkedChildren>{{ "是" }}</template>
                        <template #unCheckedChildren>{{ "否" }}</template>
                      </a-switch>
                    </div>
                  </a-form-item>
                </a-col>

                <a-col :xs="24" :lg="8" :offset="0">
                  <a-form-item>
                    <a-typography-title :level="5">{{ "能力" }}</a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'管理容器能力'" placement="top">
                        <a-typography-text type="secondary" class="typography-text-ellipsis">
                          {{ "管理容器能力" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-input-group compact>
                      <a-button type="default" @click="() => handleEditDockerConfig('capability')">
                        {{ "编辑" }}
                      </a-button>
                    </a-input-group>
                  </a-form-item>
                </a-col>

                <a-col :xs="24" :lg="8" :offset="0">
                  <a-form-item>
                    <a-typography-title :level="5">{{ "设备" }}</a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'允许容器访问特定主机硬件设备'" placement="top">
                        <a-typography-text type="secondary" class="typography-text-ellipsis">
                          {{ "允许容器访问特定主机硬件设备" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-input-group compact>
                      <a-button type="default" @click="() => handleEditDockerConfig('device')">
                        {{ "编辑" }}
                      </a-button>
                    </a-input-group>
                  </a-form-item>
                </a-col>
              </template>
            </a-row>
          </a-tab-pane>
          <a-tab-pane
            v-if="!isGlobalTerminal"
            :key="TabSettings.ResLimit"
            :tab="'容器限制'"
          >
            <a-row :gutter="10">
              <a-col :xs="24" :lg="8" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5">{{ "限制 CPU 使用率（百分比）" }}</a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'限制所有 CPU 总和使用率，会有少许偏差'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "限制所有 CPU 总和使用率，会有少许偏差" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-tooltip placement="bottom">
                    <template #title>
                      {{ "填写 50 代表所有核心使用率和限制在 50%，若填写 200 则代表准许使用所有核心使用率总和为 200%" }}
                    </template>
                    <a-input
                      v-model:value="formData.instance.config.docker.cpuUsage"
                      :allow-clear="true"
                      :placeholder="'选填，0 到 无限大'"
                      suffix="%"
                    >
                      <template #clearIcon>{{ "清空" }}</template>
                    </a-input>
                  </a-tooltip>
                </a-form-item>
              </a-col>
              <a-col :xs="24" :lg="8" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5">{{ "指定 CPU 计算核心" }}</a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'限制容器在指定的 CPU 核心上运行'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "限制容器在指定的 CPU 核心上运行" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-tooltip placement="bottom">
                    <template #title>
                      {{ "指定进程在某些核心上运行，合理分配可以更好的利用您的系统硬件资源，例如 0,1 代表在第1，2核心上运作，逗号隔开" }}
                    </template>
                    <a-input
                      v-model:value="formData.instance.config.docker.cpusetCpus"
                      :allow-clear="true"
                      :placeholder="'选填，例如 0,1,2,3'"
                    >
                      <template #clearIcon>{{ "清空" }}</template>
                    </a-input>
                  </a-tooltip>
                </a-form-item>
              </a-col>
              <a-col :xs="24" :lg="8" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5">{{ "最大内存（MB）" }}</a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'例如 1024，2048 等，请勿加单位'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "例如 1024，2048 等，请勿加单位" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-input
                    v-model:value="formData.instance.config.docker.memory"
                    :allow-clear="true"
                    :placeholder="'选填，例如 1024'"
                    suffix="MB"
                  >
                    <template #clearIcon>{{ "清空" }}</template>
                  </a-input>
                </a-form-item>
              </a-col>

              <a-col :xs="24" :lg="8" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5">{{ "最大 Spawn 内存" }}</a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'在最大内存的基础上，额外分配的虚拟内存，使用此内存效率很低，留空代表自动分配'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "在最大内存的基础上，额外分配的虚拟内存，使用此内存效率很低，留空代表自动分配" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-input
                    v-model:value="formData.instance.config.docker.memorySwap"
                    :allow-clear="true"
                    :placeholder="'自动分配'"
                  >
                    <template #clearIcon>{{ "清空" }}</template>
                  </a-input>
                </a-form-item>
              </a-col>

              <a-col :xs="24" :lg="8" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5">
                    {{ "最大储存空间" }}
                    <a-tag color="blue">{{ "仅 Linux 系统" }}</a-tag>
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'此限制仅支持 Linux 系统，依靠系统命令 du 支持，启动前和运行时每隔 1～10 分钟会检查一次工作目录大小是否超出限额，超出后会自动停止实例。'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "此限制仅支持 Linux 系统，依靠系统命令 du 支持，启动前和运行时每隔 1～10 分钟会检查一次工作目录大小是否超出限额，超出后会自动停止实例。" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-input
                    v-model:value="formData.instance.config.docker.maxSpace"
                    :allow-clear="true"
                    :placeholder="'单位 GB，列如 60 代表 60GB，0 代表不限制'"
                    suffix="GB"
                  >
                    <template #clearIcon>{{ "清空" }}</template>
                  </a-input>
                </a-form-item>
              </a-col>

              <a-col :xs="24" :lg="8" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5">{{ "虚拟内存使用倾向" }}</a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'控制容器对虚拟内存页的使用倾向，范围为 0 到 100 的整数。'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "控制容器对虚拟内存页的使用倾向，范围为 0 到 100 的整数。" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-input
                    v-model:value="formData.instance.config.docker.memorySwappiness"
                    :allow-clear="true"
                    :placeholder="'自动分配'"
                  >
                    <template #clearIcon>{{ "清空" }}</template>
                  </a-input>
                </a-form-item>
              </a-col>
              <a-col :xs="24" :lg="8" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5">
                    {{ "上传速度限制" }}
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'设置容器上传带宽限制，0 表示不限制'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "设置容器上传带宽限制，0 表示不限制" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-input
                    v-model:value="formData.instance.config.docker.uploadSpeedLimit"
                    :allow-clear="true"
                    :placeholder="'例如：1024 (1 MB/s)'"
                    suffix="KB/s"
                  >
                    <template #clearIcon>{{ "清空" }}</template>
                  </a-input>
                </a-form-item>
              </a-col>
              <a-col :xs="24" :lg="8" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5">
                    {{ "下载速度限制" }}
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'设置容器下载带宽限制，0 表示不限制'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "设置容器下载带宽限制，0 表示不限制" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-input
                    v-model:value="formData.instance.config.docker.downloadSpeedLimit"
                    :allow-clear="true"
                    :placeholder="'例如：2048 (2 MB/s)'"
                    suffix="KB/s"
                  >
                    <template #clearIcon>{{ "清空" }}</template>
                  </a-input>
                </a-form-item>
              </a-col>

              <a-col :xs="24" :lg="8" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5">
                    {{ "设备读取速率限制 (BPS)" }}
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'限制容器对特定块设备的读取速率。格式如: /dev/sda:10MB。多个设备用逗号分隔。'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "限制容器对特定块设备的读取速率。格式如: /dev/sda:10MB。多个设备用逗号分隔。" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-input
                    v-model:value="formData.instance.deviceReadBpsText"
                    :allow-clear="true"
                    :placeholder="'例如: /dev/sda:10MB'"
                  >
                    <template #clearIcon>{{ "清空" }}</template>
                  </a-input>
                </a-form-item>
              </a-col>

              <a-col :xs="24" :lg="8" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5">
                    {{ "设备写入速率限制 (BPS)" }}
                  </a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'限制容器对特定块设备的写入速率。格式如: /dev/sda:5MB。多个设备用逗号分隔。'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "限制容器对特定块设备的写入速率。格式如: /dev/sda:5MB。多个设备用逗号分隔。" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-input
                    v-model:value="formData.instance.deviceWriteBpsText"
                    :allow-clear="true"
                    :placeholder="'例如: /dev/sda:5MB'"
                  >
                    <template #clearIcon>{{ "清空" }}</template>
                  </a-input>
                </a-form-item>
              </a-col>

              <!-- GPU Configuration -->
              <a-col :xs="24" :offset="0">
                <a-divider orientation="left">{{ "GPU 配置" }}</a-divider>
              </a-col>
              <a-col :xs="24" :lg="8" :offset="0">
                <a-form-item>
                  <a-typography-title :level="5">{{ "启用 GPU" }}</a-typography-title>
                  <a-typography-paragraph>
                    <a-tooltip :title="'为此 Docker 容器启用 GPU 透传，需要宿主机已安装 NVIDIA Container Toolkit。'" placement="top">
                      <a-typography-text type="secondary" class="typography-text-ellipsis">
                        {{ "为此 Docker 容器启用 GPU 透传，需要宿主机已安装 NVIDIA Container Toolkit。" }}
                      </a-typography-text>
                    </a-tooltip>
                  </a-typography-paragraph>
                  <a-switch
                    v-model:checked="formData.instance.config.docker.gpuEnabled"
                    :checked-children="'已启用'"
                    :un-checked-children="'已禁用'"
                  />
                </a-form-item>
              </a-col>
              <template v-if="formData.instance?.config?.docker?.gpuEnabled">
                <a-col :xs="24" :lg="8" :offset="0">
                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ "GPU 驱动" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'GPU 驱动名称，通常为 nvidia。仅允许字母和数字。'" placement="top">
                        <a-typography-text type="secondary" class="typography-text-ellipsis">
                          {{ "GPU 驱动名称，通常为 nvidia。仅允许字母和数字。" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="formData.instance.config.docker.gpuDriver"
                      :placeholder="'例如：nvidia'"
                    />
                  </a-form-item>
                </a-col>
                <a-col :xs="24" :lg="8" :offset="0">
                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ "GPU 分配模式" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'选择 GPU 分配方式：使用全部 GPU、指定数量、或指定设备 ID。三种模式互斥，只能选择其一。'" placement="top">
                        <a-typography-text type="secondary" class="typography-text-ellipsis">
                          {{ "选择 GPU 分配方式：使用全部 GPU、指定数量、或指定设备 ID。三种模式互斥，只能选择其一。" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-radio-group v-model:value="gpuAllocMode" @change="onGpuAllocModeChange">
                      <a-radio-button value="all">{{ "全部 GPU" }}</a-radio-button>
                      <a-radio-button value="count">
                        {{ "指定数量" }}
                      </a-radio-button>
                      <a-radio-button value="deviceIds">
                        {{ "指定设备 ID" }}
                      </a-radio-button>
                    </a-radio-group>
                  </a-form-item>
                </a-col>
                <a-col v-if="gpuAllocMode === 'count'" :xs="24" :lg="8" :offset="0">
                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ "GPU 数量" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'分配的 GPU 数量，必须为正整数。'" placement="top">
                        <a-typography-text type="secondary" class="typography-text-ellipsis">
                          {{ "分配的 GPU 数量，必须为正整数。" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-input-number
                      v-model:value="formData.instance.config.docker.gpuCount"
                      :min="1"
                      :max="128"
                      :precision="0"
                      style="width: 100%"
                      :placeholder="'例如：1'"
                    />
                  </a-form-item>
                </a-col>
                <a-col v-if="gpuAllocMode === 'deviceIds'" :xs="24" :lg="16" :offset="0">
                  <a-form-item>
                    <a-typography-title :level="5">
                      {{ "GPU 设备 ID" }}
                    </a-typography-title>
                    <a-typography-paragraph>
                      <a-tooltip :title="'以逗号分隔的 GPU 设备 ID。每个 ID 只允许包含字母、数字、连字符和下划线。例如：0,1 或 GPU-xxxx'" placement="top">
                        <a-typography-text type="secondary" class="typography-text-ellipsis">
                          {{ "以逗号分隔的 GPU 设备 ID。每个 ID 只允许包含字母、数字、连字符和下划线。例如：0,1 或 GPU-xxxx" }}
                        </a-typography-text>
                      </a-tooltip>
                    </a-typography-paragraph>
                    <a-input
                      v-model:value="gpuDeviceIdsText"
                      :placeholder="'例如：0,1 或 GPU-abc123'"
                    />
                  </a-form-item>
                </a-col>
              </template>
            </a-row>
          </a-tab-pane>
        </a-tabs>
      </a-form>
    </div>
  </a-modal>
</template>

<style scoped>
.typography-text-ellipsis {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
</style>
