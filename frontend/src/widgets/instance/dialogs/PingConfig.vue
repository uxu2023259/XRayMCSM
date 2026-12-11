<script setup lang="ts">
import { ref } from "vue";
import type { InstanceDetail } from "@/types";
import { updateInstanceConfig } from "@/services/apis/instance";
import { message } from "ant-design-vue";
import { reportErrorMsg } from "@/tools/validator";

const props = defineProps<{
  instanceInfo?: InstanceDetail;
  instanceId?: string;
  daemonId?: string;
}>();
const emit = defineEmits(["update"]);
const options = ref<InstanceDetail>();

const open = ref(false);
const openDialog = () => {
  open.value = true;
  options.value = props.instanceInfo;
};

const { execute, isLoading } = updateInstanceConfig();

const submit = async () => {
  try {
    await execute({
      params: {
        uuid: props.instanceId ?? "",
        daemonId: props.daemonId ?? ""
      },
      data: {
        pingConfig: options.value?.config.pingConfig
      }
    });
    emit("update");
    open.value = false;
    return message.success("更新成功");
  } catch (err: any) {
    return reportErrorMsg(err.message);
  }
};

defineExpose({
  openDialog
});
</script>

<template>
  <a-modal
    v-model:open="open"
    centered
    :title="'实例状态查询协议配置'"
    :confirm-loading="isLoading"
    :ok-text="'保存'"
    @ok="submit"
  >
    <a-form v-if="options" layout="vertical">
      <a-form-item>
        <a-typography-title :level="5">{{ "更好的监控服务端状态" }}</a-typography-title>
        <a-typography-paragraph>
          <a-typography-text type="secondary">
            {{ "此功能将根据管理员设置的实例类型自动选择相应协议，获取服务端进程的具体信息和参数（如：游戏人数，版本等）" }}
          </a-typography-text>
        </a-typography-paragraph>
      </a-form-item>

      <a-form-item>
        <a-typography-title :level="5">{{ "服务端访问地址" }}</a-typography-title>
        <a-typography-paragraph>
          <a-typography-text type="secondary">
            {{ "必填，支持域名与 IP 地址，不填写则不会查询服务端信息，人数，版本等。" }}
          </a-typography-text>
        </a-typography-paragraph>
        <a-input v-model:value="options.config.pingConfig.ip" />
      </a-form-item>

      <a-form-item>
        <a-typography-title :level="5">{{ "服务端访问端口" }}</a-typography-title>
        <a-typography-paragraph>
          <a-typography-text type="secondary">
            {{ "必填，仅可输入数字端口号" }}
          </a-typography-text>
        </a-typography-paragraph>
        <a-input v-model:value="options.config.pingConfig.port" type="number" />
      </a-form-item>
    </a-form>
  </a-modal>
</template>
