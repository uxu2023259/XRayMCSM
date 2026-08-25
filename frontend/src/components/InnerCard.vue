<script setup lang="ts">
import type { FunctionalComponent } from "vue";

const props = defineProps<{
  icon?: FunctionalComponent;
}>();
</script>

<template>
  <div class="inner-card-wrapper">
    <div class="inner-card-container">
      <a-typography-text strong>
        <slot name="title"></slot>
      </a-typography-text>
      <div class="mt-10">
        <a-typography-text>
          <slot name="body"></slot>
        </a-typography-text>

        <div v-if="props.icon" class="bg-icon">
          <component :is="props.icon"></component>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.bg-icon {
  position: absolute;
  right: 12px;
  font-size: 36px;
  bottom: 10px;
  color: var(--color-gray-9);
  opacity: 0.06;
}

.inner-card-wrapper {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--card-border-color);
  background-color: var(--background-color-white);
  padding: 14px;
  cursor: pointer;
  border-radius: var(--card-radius);
}

.inner-card-wrapper:hover {
  border-color: var(--color-blue-3);
  background: var(--color-blue-1);
}
</style>
