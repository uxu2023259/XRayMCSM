<script setup lang="ts">
defineProps<{
  title: string;
  textStyle?: any;
  isActive?: boolean;
}>();
</script>

<template>
  <div :class="{ btn: true, isActive: isActive }">
    <a-typography-text class="text" :style="textStyle">
      {{ title }}
    </a-typography-text>
  </div>
</template>

<style lang="scss" scoped>
.isActive {
  background-color: var(--color-blue-1);
  color: var(--color-blue-6) !important;
  border-color: var(--color-blue-2) !important;
}
.btn {
  display: flex;
  align-items: center;
  height: 36px;
  padding: 0 10px;
  min-width: 40px;
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: var(--button-radius);
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  width: 100%;

  .text {
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--color-gray-9);
  }

  &:hover {
    background-color: var(--color-gray-3);
  }
}
</style>
