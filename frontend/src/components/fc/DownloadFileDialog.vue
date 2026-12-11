<script setup lang="ts">
import { reportValidatorError } from "@/tools/validator";
import type { DownloadFileConfigItem } from "@/types/fileManager";
import { Flex } from "ant-design-vue";
import { ref, watch } from "vue";
import type { MountComponent } from "../../types/index";

const props = defineProps<MountComponent>();

const open = ref(true);
const dataSource = ref<DownloadFileConfigItem>({
  url: "",
  fileName: ""
});

const submit = async () => {
  if (!dataSource.value.url) return reportValidatorError("URL必须填写!");
  if (!dataSource.value.fileName) return reportValidatorError("文件名称必须填写!");
  try {
    new URL(dataSource.value.url);
  } catch (_) {
    return reportValidatorError("无效的URL");
  }
  props.emitResult(dataSource.value);
  await cancel();
};

const cancel = async () => {
  open.value = false;
  if (props.destroyComponent) props.destroyComponent();
};

const getFileNameFromUrl = (url: string | undefined): string | undefined => {
  if (!url) return undefined;
  try {
    const urlObject = new URL(url);
    const pathSegments = urlObject.pathname.split("/").filter(Boolean);
    const lastPathSegment = pathSegments.pop() || "";
    return decodeURIComponent(lastPathSegment);
  } catch (_) {
    return undefined;
  }
};

watch(
  () => dataSource.value.url,
  (newUrl, oldUrl) => {
    if (newUrl == oldUrl) return;
    const fileName = getFileNameFromUrl(newUrl);
    if (!fileName) return;
    dataSource.value.fileName = fileName;
  }
);
</script>

<template>
  <a-modal
    v-model:open="open"
    :title="'远程下载资源'"
    :closable="false"
    :destroy-on-close="true"
    width="400px"
    @cancel="cancel"
    @ok="submit"
  >
    <a-form layout="vertical">
      <a-form-item :label="'文件 URL 地址'">
        <Flex vertical :gap="4">
          <a-typography-text type="secondary" class="typography-text-ellipsis">
            {{ "只能下载暴露在公网的 URL，并且管理员可能对下载速度有限制。" }}
          </a-typography-text>
          <a-input v-model:value="dataSource.url" :placeholder="'请输入内容'" />
        </Flex>
      </a-form-item>
      <a-form-item :label="'文件名称'">
        <a-input v-model:value="dataSource.fileName" :placeholder="'请输入内容'" />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-button @click="cancel">{{ "取消" }}</a-button>
      <a-button type="primary" @click="submit">{{ "确定" }}</a-button>
    </template>
  </a-modal>
</template>

<style lang="scss" scoped></style>
