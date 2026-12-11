<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{
  count?: number;
  fileName: string;
  all: boolean;
  action: string;
}>();

const emit = defineEmits<{
  (e: "update:action", value: string): void;
  (e: "update:all", value: boolean): void;
}>();

const actionModel = computed({
  get: () => props.action,
  set: (v) => emit("update:action", v)
});

const allModel = computed({
  get: () => props.all,
  set: (v) => emit("update:all", v)
});
</script>

<template>
  <div class="overwrite-popup-content">
    <div class="mb-10">
      {{ `文件 ${props.fileName} 已经在目录中存在` }}
    </div>

    <a-radio-group v-model:value="actionModel" class="flex-col" style="gap: 8px">
      <a-radio value="rename">
        {{ "重命名" }}
      </a-radio>

      <a-radio value="overwrite">
        {{ "覆盖" }}
      </a-radio>

      <a-radio value="skip">
        {{ "跳过" }}
      </a-radio>
    </a-radio-group>

    <div v-if="props.count && props.count > 1" class="mt-16">
      <a-checkbox v-model:checked="allModel">
        {{ `应用于所有冲突 (剩余 ${props.count - 1} 个)` }}
      </a-checkbox>
    </div>
  </div>
</template>

<style scoped lang="scss"></style>
