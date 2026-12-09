<script setup lang="ts">
defineProps<{
  title: string;
  value: string;
}>();
</script>

<template>
  <div class="container">
    <div class="title">
      <span style="opacity: 0.7">{{ title }}</span>
    </div>
    <div class="content">
      {{ value }}
    </div>
  </div>
</template>

<style lang="scss" scoped>
.container {
  min-height: 64px;
  padding: 8px 10px;
  border: 1px solid var(--card-border-color);
  border-radius: var(--card-radius-small);
  background: #fff;
  transition: border-color 0.12s linear, background-color 0.12s linear;

  &:hover {
    border-color: var(--card-border-hover-color);
    background: #f3f6f8;
  }

  .title {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--text-color-secondary);
    font-size: 12px;
    margin-bottom: 4px;
  }
  .content {
    color: var(--text-color);
    font-size: 16px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
</style>
