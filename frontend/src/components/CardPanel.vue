<script setup lang="ts">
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
        </a-typography-text>
      </div>
    </div>
    <div class="card-panel-content">
      <slot name="body"></slot>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.padding {
  padding: 14px;
}

.card-panel {
  border: 1px solid var(--card-border-color);
  border-radius: var(--card-radius);
  background: var(--background-color-white);
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
  box-shadow: none;

  .card-panel-title {
    position: relative;
    z-index: 1;
    font-weight: 700;
    color: var(--text-color);
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
    min-height: 22px;
    padding-bottom: 6px;
    border-bottom: 1px solid var(--card-border-color);

    :deep(.ant-typography) {
      color: var(--text-color);
      font-size: var(--font-h5);
      font-weight: 700;
      line-height: 1.3;
      letter-spacing: 0;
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
  overflow-wrap: anywhere;
  word-break: normal;
}

@media (max-width: 992px) {
  .padding {
    padding: 12px;
  }

  .card-panel .card-panel-title {
    margin-bottom: 12px;
  }
}
</style>
