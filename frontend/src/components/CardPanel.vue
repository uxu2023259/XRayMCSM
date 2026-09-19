<script setup lang="ts">
import { useLayoutContainerStore } from "@/stores/useLayoutContainerStore";

const props = defineProps({
  fullHeight: {
    type: Boolean,
    default: true
  },
  padding: {
    type: Boolean,
    default: true
  }
});

const { containerState } = useLayoutContainerStore();
</script>

<template>
  <div
    :class="{
      'card-panel': true,
      'global-card-container-shadow': true,
      'h-100': props.fullHeight,
      padding: props.padding
    }"
  >
    <div v-if="$slots.title" class="card-panel-title">
      <div>
        <a-typography-title :level="5" style="margin-bottom: 0px">
          <slot name="title"></slot>
        </a-typography-title>
      </div>
      <div>
        <a-typography-text>
          <slot name="operator"></slot>
          <slot v-if="containerState.isDesignMode" name="operator-design"></slot>
        </a-typography-text>
      </div>
    </div>
    <div class="card-panel-content">
      <slot name="body"></slot>
      <slot v-if="containerState.isDesignMode" name="body-design"></slot>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.padding {
  padding: 20px;
}

.card-panel {
  border: 1px solid var(--card-border-color);
  background:
    linear-gradient(145deg, rgba(255, 255, 255, 0.024), transparent 46%),
    var(--background-color-white);
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    background: radial-gradient(circle at 18% 0%, rgba(122, 162, 255, 0.05), transparent 32%);
    opacity: 0;
    transition: opacity var(--duration-base) ease;
  }

  &:hover::before {
    opacity: 1;
  }

  .card-panel-title {
    position: relative;
    z-index: 1;
    font-weight: 650;
    color: var(--text-color);
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    min-height: 28px;

    :deep(.ant-typography) {
      color: var(--text-color);
      font-size: var(--font-h5);
      font-weight: 650;
      line-height: 1.3;
      letter-spacing: -0.025em;
    }
  }

  .card-panel-content {
    flex-grow: 1;
    color: var(--text-color);
    position: relative;
    z-index: 1;
  }
}

.card-panel-content {
  overflow: hidden;
  zoom: 1;
  word-break: break-all;
}

@media (max-width: 992px) {
  .padding {
    padding: 16px;
  }

  .card-panel .card-panel-title {
    margin-bottom: 12px;
  }
}
</style>
