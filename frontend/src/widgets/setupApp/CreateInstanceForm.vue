<script setup lang="ts">
import { getFileConfigAddr } from "@/hooks/useFileManager";
import { INSTANCE_TYPE_TRANSLATION, TYPE_MINECRAFT_BUNGEECORD } from "@/hooks/useInstance";
import { QUICKSTART_ACTION_TYPE, QUICKSTART_METHOD } from "@/hooks/widgets/quickStartFlow";
import { createInstance as createInstanceApi, uploadAddress } from "@/services/apis/instance";
import uploadService, { UploadFiles } from "@/services/uploadService";
import { parseForwardAddress } from "@/tools/protocol";
import { reportErrorMsg } from "@/tools/validator";
import { defaultInstanceInfo } from "@/types/const";
import type { FormInstance } from "ant-design-vue";
import { message, Modal, type UploadProps } from "ant-design-vue";
import type { Rule } from "ant-design-vue/es/form";
import { computed, onUnmounted, reactive, ref } from "vue";
import DockerImageSelect from "../instance/dialogs/components/DockerImageSelect.vue";
import SelectUnzipCode from "../instance/dialogs/SelectUnzipCode.vue";
import _ from "lodash";

const selectUnzipCodeDialog = ref<InstanceType<typeof SelectUnzipCode>>();
const emit = defineEmits(["nextStep"]);

const props = defineProps<{
  createMethod: QUICKSTART_METHOD;
  daemonId: string;
}>();

const zipCode = ref("utf-8");
const formRef = ref<FormInstance>();
const formData = reactive<IGlobalInstanceConfig>({
  ..._.cloneDeep(defaultInstanceInfo),
  createDatetime: Date.now()
});

const isImportMode = props.createMethod === QUICKSTART_METHOD.IMPORT;
const isFileMode = props.createMethod === QUICKSTART_METHOD.FILE;
const needUpload = isImportMode || isFileMode;

function changeInstanceType(appType: string) {
  if (appType.includes(QUICKSTART_ACTION_TYPE.Minecraft)) {
    if (appType === TYPE_MINECRAFT_BUNGEECORD) {
      formData.stopCommand = "end";
    } else {
      formData.stopCommand = "stop";
    }
  }

  if (appType.includes(QUICKSTART_ACTION_TYPE.Bedrock)) {
    formData.stopCommand = "stop";
  }

  if (appType.includes(QUICKSTART_ACTION_TYPE.Terraria)) {
    formData.stopCommand = "stop";
  }

  if (
    appType.includes(QUICKSTART_ACTION_TYPE.SteamGameServer) ||
    appType.includes(QUICKSTART_ACTION_TYPE.AnyApp)
  ) {
    formData.stopCommand = "^c";
  }
}

const rules: Record<string, Rule[]> = {
  nickname: [{ required: true, message: "请输入实例名称" }],
  stopCommand: [{ required: true, message: "请输入关闭实例命令，列如：stop、exit、^C、等" }]
};

const uFile = ref<File>();

const beforeUpload: UploadProps["beforeUpload"] = async (file) => {
  uFile.value = file;

  if (isImportMode) {
    const extName = file.name.split(".").pop()?.toLowerCase() || "";
    if (!["zip", "jar"].includes(extName)) return reportErrorMsg("只能上传zip压缩文件");
    selectUnzipCodeDialog.value?.openDialog();
  } else {
    finalConfirm();
  }

  return false;
};

const setUnzipCode = async (code: string) => {
  zipCode.value = code;
  finalConfirm();
};

const finalConfirm = async () => {
  try {
    await formRef.value?.validate();
  } catch (err: any) {
    return reportErrorMsg("请先完善基本参数再进行操作");
  }
  const thisModal = Modal.confirm({
    title: "最终确认",
    content: needUpload ? "上传文件时将同时创建实例，此操作不可逆，是否继续？" : "实例将创建，是否继续？",
    okText: "确定",
    async onOk() {
      thisModal.destroy();
      try {
        needUpload ? await selectedFile() : await createInstance();
      } catch (err: any) {
        return reportErrorMsg(err);
      }
    },
    onCancel() {}
  });
};

const uploadStarted = ref(false);
const uploadFileInstance = ref<UploadFiles>();
let uploadStartCallback: (() => void) | undefined = undefined;
let uploadEndCallback: (() => void) | undefined = undefined;
onUnmounted(() => {
  if (uploadFileInstance.value) {
    if (uploadStartCallback) uploadFileInstance.value.removeCallback("start", uploadStartCallback);
    if (uploadEndCallback) uploadFileInstance.value.removeCallback("end", uploadEndCallback);
  }
});

const { state: cfg, execute: getCfg } = uploadAddress();
const percentComplete = computed(() => {
  if (!uploadStarted.value) return 0;
  const uploadData = uploadService.uiData.value;
  if (!uploadData.current) return 0;
  return (uploadData.current[0] / uploadData.current[1]) * 100;
});

const percentText = () => {
  if (!uploadFileInstance.value) {
    return "选择 zip 文件";
  }

  if (uploadStarted.value) {
    return "正在上传：" + percentComplete.value.toFixed(0) + "%";
  } else {
    return `正在排队等待上传，剩余 ${uploadService.getFileNth(uploadFileInstance.value.id || "")} 个`;
  }
};

const selectedFile = async () => {
  try {
    if (!formData.cwd) formData.cwd = ".";
    if (formData.docker.image) formData.processType = "docker";
    if (isFileMode)
      formData.startCommand = formData.startCommand.replace("${ProgramName}", uFile.value!.name);
    await getCfg({
      params: {
        upload_dir: ".",
        daemonId: props.daemonId
      },
      data: formData
    });
    if (!cfg.value) throw new Error("获取上传地址失败");

    uploadStartCallback = () => {
      uploadStarted.value = true;
    };
    const addr = parseForwardAddress(getFileConfigAddr(cfg.value), "http");
    const task = uploadService.append(
      uFile.value!,
      addr,
      cfg.value.password,
      {
        overwrite: false,
        unzip: isImportMode,
        code: zipCode.value
      },
      (task) => {
        task.addCallback("start", uploadStartCallback!);
      }
    );
    uploadFileInstance.value = task;
    const instanceUuid = cfg.value.instanceUuid;
    uploadEndCallback = () => {
      emit("nextStep", instanceUuid);
      return message.success("创建成功");
    };
    task.addCallback("end", uploadEndCallback);
  } catch (err: any) {
    console.error(err);
    return reportErrorMsg(err.message);
  }
};

const {
  state: newInstanceInfo,
  execute: executeCreateInstance,
  isLoading: createInstanceLoading
} = createInstanceApi();
const createInstance = async () => {
  try {
    if (!formData.cwd) formData.cwd = ".";
    if (formData.docker.image) formData.processType = "docker";
    await executeCreateInstance({
      params: {
        daemonId: props.daemonId
      },
      data: formData
    });
    if (newInstanceInfo.value) emit("nextStep", newInstanceInfo.value.instanceUuid);
    return message.success("创建成功");
  } catch (err: any) {
    return reportErrorMsg(err.message);
  }
};
</script>

<template>
  <div style="text-align: left">
    <a-typography-paragraph v-if="createMethod === QUICKSTART_METHOD.DOCKER" :level="5">
      {{ "使用 Docker 镜像创建实例，您必须确保 Docker 已正确安装！" }}
    </a-typography-paragraph>
    <a-form ref="formRef" :rules="rules" :model="formData" layout="vertical" autocomplete="off">
      <a-row :gutter="10">
        <a-col :xs="24" :md="12">
          <a-form-item name="nickname">
            <a-typography-title :level="5" class="require-field">
              {{ "实例名称" }}
            </a-typography-title>
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "支持任何语言，尽可能保证唯一性" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-input v-model:value="formData.nickname" :placeholder="'列如：我的第一个服务器'" />
          </a-form-item>
        </a-col>

        <a-col :xs="24" :md="12">
          <a-form-item>
            <a-typography-title :level="5" class="require-field">
              {{ "实例类型" }}
            </a-typography-title>
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "不同的类型会在某些功能上有细微的差别" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-select
              v-model:value="formData.type"
              :placeholder="'请选择'"
              @change="(value) => changeInstanceType(value?.toString() ?? '')"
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
      </a-row>

      <a-row v-if="createMethod === QUICKSTART_METHOD.DOCKER" :gutter="10">
        <a-col :xs="24" :md="12">
          <a-form-item>
            <a-typography-title :level="5" class="require-field">
              {{ "Docker 镜像名" }}
            </a-typography-title>
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                <span>
                  {{ "实例将在运行时拉取镜像，并且使用镜像创建容器，此镜像名必须存在云端或本地" }}
                </span>
              </a-typography-text>
            </a-typography-paragraph>
            <DockerImageSelect
              :model-value="formData.docker.image ?? ''"
              :daemon-id="daemonId ?? ''"
              @update:model-value="(v: string) => (formData.docker.image = v)"
            />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12">
          <a-form-item>
            <a-typography-title :level="5" class="require-field">
              {{ "更变容器默认工作目录" }}
            </a-typography-title>
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "启动容器时，将自动忽略镜像默认的工作目录，强制切换到当前目录到“数据储存目录”" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-switch
              v-model:checked="formData.docker.changeWorkdir"
              :checked-value="true"
              :un-checked-value="false"
            >
              <template #checkedChildren>
                {{ "是" }}
              </template>
              <template #unCheckedChildren>
                {{ "否" }}
              </template>
            </a-switch>
          </a-form-item>
        </a-col>
      </a-row>

      <a-row v-if="createMethod === QUICKSTART_METHOD.DOCKER" :gutter="10">
        <a-col :xs="24" :sm="12">
          <a-form-item name="cwd">
            <a-typography-title :level="5">
              {{ "宿主机工作目录" }}
            </a-typography-title>
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "选填，默认自动创建与管理，如需填写请写完整绝对路径" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-input v-model:value="formData.cwd" :placeholder="'默认自动分配'" />
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12">
          <a-form-item>
            <a-typography-title :level="5">
              {{ "容器内工作目录" }}
            </a-typography-title>
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "设置后，将挂载宿主机的实例工作目录到容器中，以实现数据持久化" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-input
              v-model:value="formData.docker.workingDir"
              :placeholder="'注意：如果此处为空，则不会绑定文件管理中的文件到容器中！'"
            />
          </a-form-item>
        </a-col>
      </a-row>

      <a-form-item name="startCommand">
        <a-typography-title :level="5">
          {{ "启动命令" }}
        </a-typography-title>
        <a-typography-paragraph>
          <a-typography-text type="secondary">
            <span v-if="createMethod === QUICKSTART_METHOD.IMPORT">
              {{ "因为无法识别压缩包中的服务端文件名，请您自行填写启动命令" }}
            </span>
            <span v-else-if="createMethod === QUICKSTART_METHOD.DOCKER">
              {{ "可以填写启动命令，如 java -jar demo.jar，不填写启动命令将以镜像内部定义的命令为准" }}
            </span>
            <span v-else>
              {{ "请您自行填写启动命令" }}
            </span>
          </a-typography-text>
        </a-typography-paragraph>
        <a-input-group compact style="display: flex">
          <a-textarea
            v-model:value="formData.startCommand"
            :rows="2"
            :placeholder="'可选，如果不填写，则使用镜像自带的启动命令；如果填写启动命令，则会在容器运行时启动。'"
            style="min-height: 30px"
          />
        </a-input-group>
      </a-form-item>

      <a-form-item v-if="createMethod === QUICKSTART_METHOD.EXIST">
        <a-form-item name="cwd">
          <a-typography-title :level="5">
            {{ "工作目录" }}
          </a-typography-title>
          <a-typography-paragraph>
            <a-typography-text type="secondary">
              {{ "选填，默认自动创建与管理，如需填写请写完整绝对路径" }}
            </a-typography-text>
          </a-typography-paragraph>
          <a-input v-model:value="formData.cwd" :placeholder="'默认自动分配'" />
        </a-form-item>
      </a-form-item>

      <a-row :gutter="10">
        <a-col :xs="24" :sm="12">
          <a-form-item name="stopCommand">
            <a-typography-title :level="5" class="require-field">
              {{ "关闭实例命令" }}
            </a-typography-title>
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "当点击“关闭实例”按钮时，会立刻执行此命令，^C 代表 Ctrl+C 信号。" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-input v-model:value="formData.stopCommand" :placeholder="'请输入关闭实例命令，列如：stop、exit、^C、等'" />
          </a-form-item>
        </a-col>
      </a-row>

      <a-form-item v-if="createMethod === QUICKSTART_METHOD.FILE">
        <a-typography-title :level="5" class="require-field">
          {{ "上传单个服务端软件" }}
        </a-typography-title>
        <a-typography-paragraph>
          <a-typography-text type="secondary">
            {{ "上传文件后实例将自动创建" }}
          </a-typography-text>
        </a-typography-paragraph>
        <a-upload
          accept=".jar"
          :before-upload="beforeUpload"
          :max-count="1"
          :change="selectedFile"
          :disabled="percentComplete > 0"
        >
          <a-button type="primary" :loading="percentComplete > 0">
            {{
              percentComplete > 0
                ? "正在上传：" + percentComplete + "%"
                : "选择文件"
            }}
          </a-button>
        </a-upload>
      </a-form-item>

      <a-form-item v-else-if="createMethod === QUICKSTART_METHOD.IMPORT">
        <a-typography-title :level="5" class="require-field">
          {{ "上传服务端压缩包" }}
        </a-typography-title>
        <a-typography-paragraph>
          <a-typography-text type="secondary">
            {{ "仅支持 ZIP 格式，上传后压缩包会自动解压到 “文件目录”" }}
            <br />
            {{ "上传文件后实例将自动创建并解压文件，可能需要一段时间才能完成解压任务" }}
          </a-typography-text>
        </a-typography-paragraph>
        <a-upload
          accept=".zip"
          :before-upload="beforeUpload"
          :max-count="1"
          :change="selectedFile"
          :disabled="percentComplete > 0 || uploadFileInstance != undefined"
        >
          <a-button
            :disabled="!formData.nickname"
            type="primary"
            :loading="percentComplete > 0 || uploadFileInstance != undefined"
          >
            {{ percentText() }}
          </a-button>
        </a-upload>
      </a-form-item>

      <a-form-item v-else>
        <a-typography-paragraph class="mt-10">
          <a-typography-text>
            <span>{{ "完善所有必填项后即可创建，更多其他设置请创建完成后，在应用实例设置中可以编辑！" }}</span>
          </a-typography-text>
        </a-typography-paragraph>
        <a-button type="primary" :loading="createInstanceLoading" @click="finalConfirm">
          {{ "创建实例" }}
        </a-button>
      </a-form-item>
    </a-form>
  </div>

  <SelectUnzipCode ref="selectUnzipCodeDialog" @select-code="setUnzipCode" />
</template>

<style lang="scss" scoped>
.CardWrapper {
  min-height: 500px;
}

.btn-area {
  position: absolute;
  bottom: 16px;
  right: 16px;
}
</style>
