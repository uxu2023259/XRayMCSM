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
  background: rgba(255, 255, 255, 0.025);
  padding: 16px;
  cursor: pointer;
  border-radius: var(--card-radius-small);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.025);
  transition:
    transform var(--duration-base) var(--ease-standard),
    border-color var(--duration-base) ease,
    background-color var(--duration-base) ease,
    box-shadow var(--duration-base) ease;
}

.inner-card-wrapper:hover {
  transform: translateY(-2px);
  border-color: var(--card-border-hover-color);
  background: var(--inner-card-hover-bg);
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.2);
}
</style>
