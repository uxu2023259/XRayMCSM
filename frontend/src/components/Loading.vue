<script setup lang="ts">
defineProps<{ fontSize?: number }>();
</script>

<template>
  <div class="loading-text" role="status" aria-live="polite">
    <span>加载中</span>
    <span class="loading-ellipsis" aria-hidden="true">...</span>
  </div>
</template>

<style scoped lang="scss">
.loading-text {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 48px;
  color: #465564;
  font-family: Tahoma, Verdana, Arial, sans-serif;
  font-size: 13px;
}

.loading-ellipsis {
  display: inline-block;
  width: 0;
  overflow: hidden;
  vertical-align: bottom;
  animation: retro-loading-ellipsis 900ms steps(4, end) infinite;
}

@keyframes retro-loading-ellipsis {
  to {
    width: 1.25em;
  }
}
</style>
