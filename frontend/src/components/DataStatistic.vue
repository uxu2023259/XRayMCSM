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
  .title {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--color-gary-4);
    font-size: var(--font-body);
    margin-bottom: 8px;
  }
  .content {
    color: var(--color-gary-6);
    font-size: var(--font-h5);
  }
}
</style>
