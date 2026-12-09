<script setup lang="ts">
defineProps<{
  title: string;
  click?: (...args: any) => any;
}>();
</script>

<template>
  <div class="actions-button w-100">
    <a-col :span="24">
      <button type="button" class="action-btn-item w-100" @click="click?.()">
        {{ title }}
      </button>
    </a-col>
  </div>
</template>

<style scoped lang="scss">
.action-btn-item {
  display: block;
  min-height: 36px;
  padding: 7px 10px;
  border: 1px solid var(--card-border-color);
  color: var(--text-color);
  background: #e2e3e1;
  font: inherit;
  text-align: left;
  cursor: pointer;
  user-select: none;

  &:hover {
    border-color: var(--card-border-hover-color);
    color: var(--color-primary);
    background: #eef1f3;
  }

  &:active {
    background: #d4d6d4;
  }
}
</style>
