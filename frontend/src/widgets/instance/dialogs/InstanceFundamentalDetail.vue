<script setup lang="ts">
import { ref, computed, unref } from "vue";
import { useScreen } from "@/hooks/useScreen";
import type { InstanceDetail } from "@/types";
import type { FormInstance } from "ant-design-vue";
import type { Rule } from "ant-design-vue/es/form";
import { updateInstanceConfig } from "@/services/apis/instance";
import { useAppStateStore } from "@/stores/useAppStateStore";
import { message } from "ant-design-vue";
import { reportErrorMsg } from "@/tools/validator";
import { TERMINAL_CODE } from "@/types/const";
import { INSTANCE_TYPE_TRANSLATION } from "@/hooks/useInstance";
import { Dayjs } from "dayjs";
import _ from "lodash";
import { dayjsToTimestamp, timestampToDayjs } from "../../../tools/time";
import { useDockerEnvEditDialog } from "@/components/fc";

interface FormDetail extends InstanceDetail {
  dayjsEndTime?: Dayjs;
}

const props = defineProps<{
  instanceInfo?: InstanceDetail;
  instanceId?: string;
  daemonId?: string;
}>();

const emit = defineEmits(["update"]);

const options = ref<FormDetail>();
const screen = useScreen();
const appState = useAppStateStore();
const isPhone = computed(() => screen.isPhone.value);
const isAdmin = computed(() => appState.isAdmin.value);
const open = ref(false);
const { execute, isLoading } = updateInstanceConfig();
const formRef = ref<FormInstance>();

const initFormDetail = () => {
  if (props.instanceInfo) {
    options.value = {
      ...props.instanceInfo,
      dayjsEndTime: timestampToDayjs(props.instanceInfo?.config?.endTime)
    };
    if (options.value?.config && options.value.config.group == null) {
      options.value.config.group = "";
    }
  }
};

const isDockerMode = computed(() => options.value?.config.processType === "docker");

const openDialog = async () => {
  open.value = true;
  initFormDetail();
};

const rules: Record<string, any> = {
  startCommand: [
    {
      required: true,
      validator: async (_rule: Rule, value: string) => {
        if (value.includes("\n")) throw new Error("启动命令中不可包含换行，这并非脚本文件，不可执行多条命令");
      },
      trigger: "change"
    }
  ]
};

const submit = async () => {
  try {
    await formRef.value?.validateFields();
    if (!options.value?.config) throw new Error("");
    const postData = encodeFormData();
    await execute({
      params: {
        uuid: props.instanceId ?? "",
        daemonId: props.daemonId ?? ""
      },
      data: postData.config
    });
    emit("update");
    open.value = false;
    return message.success("更新成功");
  } catch (error: any) {
    console.error(error);
    return reportErrorMsg(error.message ?? "无法保存，请填写所有必填项");
  }
};

const encodeFormData = () => {
  const postData = _.cloneDeep(unref(options));
  if (postData) {
    postData.config.endTime = dayjsToTimestamp(postData.dayjsEndTime);
    return postData;
  }
  throw new Error("Ref Options is null");
};

const handleEditDockerEnv = async () => {
  if (!options.value?.config) return;

  const envs = options.value.config.docker.env?.map((v) => {
    const tmp = v.split("=");
    return {
      label: tmp[0] || "",
      value: tmp[1] || ""
    };
  });
  const result = await useDockerEnvEditDialog(envs);
  const envsArray = result.map((v) => `${v.label}=${v.value}`);
  options.value.config.docker.env = envsArray;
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
    :title="'应用实例设置'"
    :confirm-loading="isLoading"
    :ok-text="'保存'"
    @ok="submit"
  >
    <div class="dialog-overflow-container">
      <a-typography-paragraph>
        <a-typography-text type="secondary">
          {{ "普通用户仅可修改部分设置" }}
        </a-typography-text>
      </a-typography-paragraph>

      <a-form
        v-if="options"
        ref="formRef"
        :model="options.config"
        :rules="rules"
        layout="vertical"
        autocomplete="off"
      >
        <a-row :gutter="10">
          <a-col :xs="24" :lg="6" :offset="0">
            <a-form-item name="nickname">
              <a-typography-title :level="5">
                {{ "实例名称" }}
              </a-typography-title>
              <a-typography-paragraph>
                <a-typography-text type="secondary">
                  {{ "支持任何语言，尽可能保证唯一性" }}
                </a-typography-text>
              </a-typography-paragraph>
              <a-input v-model:value="options.config.nickname" disabled />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :lg="6" :offset="0">
            <a-form-item name="group">
              <a-typography-title :level="5">
                {{ "实例分组" }}
              </a-typography-title>
              <a-typography-paragraph>
                <a-typography-text type="secondary">
                  {{ "用于按用途或权限归类实例，留空会归入未分组。" }}
                </a-typography-text>
              </a-typography-paragraph>
              <a-input
                v-model:value="options.config.group"
                :disabled="!isAdmin"
                :placeholder="'未分组'"
              />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :lg="6" :offset="0">
            <a-form-item>
              <a-typography-title :level="5">
                {{ "实例类型" }}
              </a-typography-title>
              <a-typography-paragraph>
                <a-typography-text type="secondary">
                  {{ "不同的类型会在某些功能上有细微的差别" }}
                </a-typography-text>
              </a-typography-paragraph>
              <a-input :value="INSTANCE_TYPE_TRANSLATION[options.config.type]" disabled />
            </a-form-item>
          </a-col>

          <a-col :xs="24" :lg="6" :offset="0">
            <a-form-item>
              <a-typography-title :level="5">{{ "到期时间" }}</a-typography-title>
              <a-typography-paragraph>
                <a-typography-text type="secondary">
                  {{ "到期后实例将无法启动" }}
                </a-typography-text>
              </a-typography-paragraph>
              <a-date-picker
                v-model:value="options.dayjsEndTime"
                size="large"
                show-time
                style="width: 100%"
                :placeholder="'无限制'"
                :clear-icon="'清空'"
                disabled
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

          <a-col :xs="24" :lg="6" :offset="0">
            <a-form-item>
              <a-typography-title :level="5" class="require-field">
                {{ "文件管理编码" }}
              </a-typography-title>
              <a-typography-paragraph>
                <a-typography-text type="secondary">
                  {{ "文件管理功能的解压缩，编辑等编码" }}
                </a-typography-text>
              </a-typography-paragraph>
              <a-select
                v-model:value="options.config.fileCode"
                :placeholder="'请选择'"
              >
                <a-select-option v-for="item in TERMINAL_CODE" :key="item" :value="item">
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>

          <a-col :xs="24" :offset="0">
            <a-form-item name="startCommand">
              <a-typography-title :level="5" :class="{ 'require-field': isDockerMode }">
                {{ "启动命令" }}
              </a-typography-title>
              <a-typography-paragraph>
                <a-typography-text type="secondary">
                  <!-- eslint-disable-next-line vue/no-v-html -->
                  <span v-html="'适用于任何控制台程序的启动命令，不支持脚本文件；<br />列如： \u0022C://Program Files/Java/bin/java.exe\u0022 -Dfile.encoding=utf-8 -Djline.terminal=jline.UnsupportedTerminal -jar my server.jar -nogui <br/>如果使用 Docker 容器，则可以不填写启动命令，将以镜像定义的命令启动'"></span>
                </a-typography-text>
              </a-typography-paragraph>
              <a-input-group compact style="display: flex">
                <a-textarea
                  v-model:value="options.config.startCommand"
                  :rows="5"
                  style="min-height: 40px"
                  :placeholder="isDockerMode ? '留空将使用 Docker 镜像自带命令启动' : '请填写启动命令'"
                  :disabled="!isDockerMode"
                />
              </a-input-group>
            </a-form-item>
          </a-col>

          <a-col :xs="24" :lg="6" :offset="0">
            <a-form-item>
              <a-typography-title :level="5">{{ "环境变量" }}</a-typography-title>
              <a-typography-paragraph>
                <a-typography-text type="secondary" :class="!isPhone && 'two-line-height'">
                  {{ "为容器传递环境变量" }}
                </a-typography-text>
              </a-typography-paragraph>
              <a-input-group compact>
                <a-button type="default" @click="handleEditDockerEnv">
                  {{ "编辑" }}
                </a-button>
              </a-input-group>
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </div>
  </a-modal>
</template>

<style scoped>
.two-line-height {
  display: block;
  height: 44px;
}
</style>
