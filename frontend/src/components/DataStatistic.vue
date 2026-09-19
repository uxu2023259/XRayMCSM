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
  min-height: 82px;
  padding: 14px;
  border: 1px solid var(--card-border-color);
  border-radius: var(--card-radius-small);
  background: rgba(255, 255, 255, 0.022);
  transition:
    border-color var(--duration-fast) ease,
    background-color var(--duration-fast) ease,
    transform var(--duration-fast) var(--ease-standard);

  &:hover {
    transform: translateY(-1px);
    border-color: var(--card-border-hover-color);
    background: rgba(255, 255, 255, 0.036);
  }

  .title {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--text-color-secondary);
    font-size: 12px;
    margin-bottom: 8px;
  }
  .content {
    color: var(--text-color);
    font-size: var(--font-h5);
    font-weight: 620;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
</style>
