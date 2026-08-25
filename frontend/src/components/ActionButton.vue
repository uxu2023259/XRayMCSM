<script setup lang="ts">
import { LinkOutlined } from "@ant-design/icons-vue";

defineProps<{
  icon?: any;
  title: string;
  click?: (...args: any) => any;
}>();
</script>

<template>
  <div class="actions-button w-100">
    <a-col :span="24">
      <div class="action-btn-item w-100 flex" @click="click">
        <div>
          <component :is="icon || LinkOutlined" />
        </div>
        <div class="ml-8">
          {{ title }}
        </div>
      </div>
    </a-col>
  </div>
</template>

<style scoped lang="scss">
.action-btn-item {
  align-items: center;
  padding: 14px 12px;
  border: 1px solid var(--card-border-color);
  background-color: var(--background-color-white);
  cursor: pointer;
  user-select: none;
  border-radius: var(--card-radius);

  &:hover {
    border-color: var(--color-blue-3);
    background-color: var(--color-blue-1);
  }
}
</style>
