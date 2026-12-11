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
        eventTask: options.value?.config.eventTask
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
    :title="'事件触发型任务'"
    :confirm-loading="isLoading"
    :ok-text="'保存'"
    @ok="submit"
  >
    <a-form v-if="options" layout="vertical">
      <a-form-item>
        <a-typography-title :level="5">{{ "自动重启" }}</a-typography-title>
        <a-typography-paragraph>
          <a-typography-text type="secondary">
            {{ "若实例状态在未经面板操作的情况下变为非运行状态将立刻发起启动实例操作。" }}
            <br />
            {{ "可用于崩溃后自动重启功能。" }}
          </a-typography-text>
        </a-typography-paragraph>
        <a-switch
          v-model:checked="options.config.eventTask.autoRestart"
          :checked-children="'是'"
          :un-checked-children="'否'"
        />
      </a-form-item>
      
      <template v-if="options.config.eventTask.autoRestart">
        <a-form-item>
          <a-typography-title :level="5">{{ "最大自动重启次数" }}</a-typography-title>
          <a-typography-paragraph>
            <a-typography-text type="secondary">
              {{ "若达到自动重启次数，就不进行自动重启。(设定为-1则不限制)" }}
            </a-typography-text>
          </a-typography-paragraph>
          <a-input
            v-model:value="options.config.eventTask.autoRestartMaxTimes"
            :style="'width: 220px'"
          />
        </a-form-item>
      </template>

      <a-form-item>
        <a-typography-title :level="5">{{ "自动启动" }}</a-typography-title>
        <a-typography-paragraph>
          <a-typography-text type="secondary">
            {{ "只要远程节点（远程节点）运行，就自动发起一次启动实例操作。" }}
            <br />
            {{ "如果将远程节点开机自启则可用于开机自启实例。" }}
          </a-typography-text>
        </a-typography-paragraph>
        <a-switch
          v-model:checked="options.config.eventTask.autoStart"
          :checked-children="'是'"
          :un-checked-children="'否'"
        />
      </a-form-item>
    </a-form>
  </a-modal>
</template>
