<script setup lang="ts">
defineProps<{
  title: string;
}>();

defineEmits(["click"]);
</script>

<template>
  <button type="button" class="btn" :aria-label="title" :title="title" @click="$emit('click')">
    {{ title }}
  </button>
</template>

<style scoped lang="scss">
.btn {
  display: inline-block;
  min-height: 26px;
  padding: 3px 8px;
  border: 1px solid #8493a0;
  cursor: pointer;
  user-select: none;
  border-radius: 0;
  color: #1d2a36;
  background: #dedfdd;
  font: inherit;
  font-size: 12px;

  &:hover {
    border-color: #406c91;
    background: #eaf1f7;
  }
}
</style>
