<script setup lang="ts">
import { ref, computed } from "vue";
import { useScreen } from "@/hooks/useScreen";
import type { InstanceDetail } from "@/types";
import { updateInstanceConfig } from "@/services/apis/instance";
import { message } from "ant-design-vue";
import { reportErrorMsg } from "@/tools/validator";
import { INSTANCE_STATUS_CODE, TERMINAL_CODE } from "@/types/const";

const props = defineProps<{
  instanceInfo?: InstanceDetail;
  instanceId?: string;
  daemonId?: string;
}>();
const emit = defineEmits(["update"]);
const options = ref<InstanceDetail>();
const initialPty = ref<boolean>();

const screen = useScreen();
const isPhone = computed(() => screen.isPhone.value);
const open = ref(false);
const openDialog = () => {
  open.value = true;
  options.value = props.instanceInfo;
  initialPty.value = props.instanceInfo?.config.terminalOption?.pty;
};

const { execute, isLoading } = updateInstanceConfig();

const isChangingPtyWhileRunning = () => {
  const previousPty = initialPty.value;
  const currentPty = options.value?.config.terminalOption?.pty;
  if (previousPty === undefined || currentPty === undefined || previousPty === currentPty) {
    return false;
  }
  const status = options.value?.status ?? props.instanceInfo?.status;
  if (status === undefined) return false;
  return status !== INSTANCE_STATUS_CODE.STOPPED && status !== INSTANCE_STATUS_CODE.BUSY;
};

const submit = async () => {
  try {
    if (isChangingPtyWhileRunning()) {
      return reportErrorMsg("正在运行时无法修改PTY模式");
    }

    await execute({
      params: {
        uuid: props.instanceId ?? "",
        daemonId: props.daemonId ?? ""
      },
      data: {
        terminalOption: options.value?.config.terminalOption,
        crlf: options.value?.config.crlf,
        ie: options.value?.config.ie,
        oe: options.value?.config.oe,
        stopCommand: options.value?.config.stopCommand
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
    width="auto"
    :title="'终端设置'"
    :confirm-loading="isLoading"
    :ok-text="'保存'"
    @ok="submit"
  >
    <a-form v-if="options" layout="vertical">
      <a-row :gutter="[10, 10]">
        <a-col :xs="24" :md="12" :offset="0">
          <a-form-item>
            <a-typography-title :level="5">{{ "仿真终端" }}</a-typography-title>
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "通过仿真终端转发程序来获得终端完全交互能力。包括使用 Tab，Ctrl 功能键等。" }}
                <br />
                {{ "如果使用有问题，建议关闭。" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-switch
              v-model:checked="options.config.terminalOption.pty"
              :checked-children="'是'"
              :un-checked-children="'否'"
            />
          </a-form-item>

          <a-form-item>
            <a-typography-title :level="5">{{ "前端颜色渲染" }}</a-typography-title>
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "网页自动给输出内容增加颜色渲染，渲染的颜色不一定完全正确。" }}
                <br />
                {{ "如果颜色渲染功能与软件自带的颜色功能冲突，可以关闭此功能。" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-switch
              v-model:checked="options.config.terminalOption.haveColor"
              :checked-children="'是'"
              :un-checked-children="'否'"
            />
          </a-form-item>

          <a-form-item>
            <a-typography-title :level="5">{{ "命令执行回车符" }}</a-typography-title>
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "如果您输入命令按回车没有反应，可以尝试调整此选项。" }}
                <br />
                {{ "Windows 平台下一般是“回车换行符”，Linux/MacOS 平台下一般是“换行符”。" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-select
              v-model:value="options.config.crlf"
              :placeholder="'请选择'"
              :style="'width: ' + (isPhone ? '100%' : '220px')"
            >
              <a-select-option :value="1"> {{ "换行符" }}</a-select-option>
              <a-select-option :value="2">{{ "回车换行符" }}</a-select-option>
            </a-select>
          </a-form-item>
        </a-col>
        <a-col :xs="24" :md="12" :offset="0">
          <a-form-item>
            <a-typography-title :level="5">{{ "关闭实例命令" }}</a-typography-title>
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "当点击“关闭实例”按钮时，会立刻执行此命令，^C 代表 Ctrl+C 信号。" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-input
              v-model:value="options.config.stopCommand"
              :style="'width: ' + (isPhone ? '100%' : '220px')"
            />
          </a-form-item>

          <a-form-item>
            <a-typography-title :level="5">{{ "输入输出编码" }}</a-typography-title>
            <a-typography-paragraph>
              <a-typography-text type="secondary">
                {{ "如果控制台中的内容出现乱码，您可以尝试修改此编码解决问题。" }}
              </a-typography-text>
            </a-typography-paragraph>
            <a-select
              v-model:value="options.config.ie"
              class="mr-10 mb-20"
              :placeholder="'终端输入编码'"
              :style="'width: ' + (isPhone ? '100%' : '220px')"
            >
              <a-select-option v-for="item in TERMINAL_CODE" :key="item" :value="item">
              </a-select-option>
            </a-select>
            <a-select
              v-model:value="options.config.oe"
              :placeholder="'终端输出编码'"
              :style="'width: ' + (isPhone ? '100%' : '220px')"
            >
              <a-select-option v-for="item in TERMINAL_CODE" :key="item" :value="item">
              </a-select-option>
            </a-select>
          </a-form-item>
        </a-col>
      </a-row>
    </a-form>
  </a-modal>
</template>
