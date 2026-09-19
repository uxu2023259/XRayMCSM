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
  padding: 16px 15px;
  border: 1px solid var(--card-border-color);
  background-color: rgba(255, 255, 255, 0.025);
  cursor: pointer;
  user-select: none;
  border-radius: var(--card-radius-small);
  transition:
    transform var(--duration-base) var(--ease-standard),
    border-color var(--duration-base) ease,
    background-color var(--duration-base) ease,
    box-shadow var(--duration-base) ease;

  &:hover {
    transform: translateY(-2px);
    border-color: var(--card-border-hover-color);
    background-color: var(--inner-card-hover-bg);
    box-shadow: 0 14px 32px rgba(0, 0, 0, 0.2);
  }
}
</style>
