<script setup lang="ts">
import type { FunctionalComponent } from "vue";

defineProps<{
  icon: FunctionalComponent;
  title: string;
  placement?: string;
}>();

defineEmits(["click"]);
</script>

<template>
  <a-tooltip :placement="<any>(placement ? placement : 'top')">
    <template #title>
      <span>{{ title }}</span>
    </template>
    <span class="btn" @click="$emit('click')">
      <component :is="icon"></component>
    </span>
  </a-tooltip>
</template>

<style scoped lang="scss">
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  min-height: 26px;
  padding: 4px 6px;
  border: 1px solid transparent;
  cursor: pointer;
  user-select: none;
  border-radius: var(--button-radius);

  &:hover {
    background-color: var(--color-gray-3);
    border-color: var(--card-border-color);
  }
}
</style>
