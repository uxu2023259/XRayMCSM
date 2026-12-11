<script setup lang="ts">
import type { ButtonType } from "ant-design-vue/es/button";
import type { SizeType } from "ant-design-vue/es/config-provider";
import { toCopy } from "@/tools/copy";

const props = defineProps<{
  size?: string;
  type?: string;
  value: string;
}>();
</script>

<template>
  <a-tooltip>
    <template #title>{{ "复制" }}</template>
    <a-button :type="<ButtonType>type" :size="<SizeType>size" @click="toCopy(props.value)">
      {{ "复制" }}
    </a-button>
  </a-tooltip>
</template>
