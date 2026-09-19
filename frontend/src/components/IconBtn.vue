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
  width: 34px;
  height: 34px;
  padding: 0;
  border: 1px solid transparent;
  cursor: pointer;
  user-select: none;
  border-radius: 50%;
  transition:
    transform var(--duration-fast) var(--ease-standard),
    border-color var(--duration-fast) ease,
    background-color var(--duration-fast) ease;

  &:hover {
    transform: translateY(-1px);
    background-color: rgba(122, 162, 255, 0.1);
    border-color: var(--card-border-hover-color);
  }
}
</style>
