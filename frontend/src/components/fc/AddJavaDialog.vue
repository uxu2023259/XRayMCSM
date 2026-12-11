<script setup lang="ts">
import type { AddJavaConfigItem } from "@/types/javaManager";
import { ref } from "vue";
import type { MountComponent } from "../../types/index";

const props = defineProps<MountComponent>();
const dataSource = ref<AddJavaConfigItem>({
  name: "",
  path: ""
});

const open = ref(true);

const cancel = async () => {
  open.value = false;
  if (props.destroyComponent) props.destroyComponent();
};

const submit = async () => {
  props.emitResult(dataSource.value);
  await cancel();
};
</script>

<template>
  <a-modal
    v-model:open="open"
    width="400px"
    centered
    :title="'添加现有Java'"
    :closable="false"
    :destroy-on-close="true"
    @cancel="cancel"
    @ok="submit"
  >
    <a-form layout="vertical">
      <a-form-item :label="'Java 名称'">
        <a-input v-model:value="dataSource.name" :placeholder="'请输入内容'" />
      </a-form-item>
      <a-form-item :label="'Java 路径'">
        <a-input v-model:value="dataSource.path" :placeholder="'请输入内容'" />
      </a-form-item>
    </a-form>

    <template #footer>
      <a-button @click="cancel">{{ "取消" }}</a-button>
      <a-button type="primary" @click="submit">{{ "确定" }}</a-button>
    </template>
  </a-modal>
</template>
