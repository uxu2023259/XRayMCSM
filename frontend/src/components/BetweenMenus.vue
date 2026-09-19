<template>
  <div style="height: 100%" class="between-menus-container">
    <div v-if="$slots.left" class="menus-item-left">
      <slot name="left"></slot>
    </div>
    <div v-if="$slots.center" class="menus-item-center">
      <slot name="center"></slot>
    </div>
    <div
      v-if="$slots.right"
      class="menus-item-right"
      :class="{ 'phone-menus-item-right': $slots.center }"
    >
      <slot name="right"></slot>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.between-menus-container,
.menus-item-center,
.menus-item-left,
.menus-item-right {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  flex: 1;
}

.between-menus-container {
  flex: unset !important;
  justify-content: space-between;
  min-height: 32px;
  padding: 0;
}

.menus-item-center {
  justify-content: center;
  flex: 0 1 380px;
  width: auto;
}
.menus-item-left {
  justify-content: flex-start;
  min-width: 120px;
}
.menus-item-right {
  justify-content: flex-end;

  :deep(.ant-btn) {
    margin: 0;
  }
}

@media (max-width: 992px) {
  .between-menus-container {
    align-items: stretch;
    gap: 10px;
    width: 100%;
  }

  .menus-item-center {
    flex: unset !important;
    width: 100% !important;
    order: 3;
    justify-content: flex-start;
  }

  .menus-item-left,
  .menus-item-right {
    flex: 1 1 100%;
    min-width: 0;
  }

  .phone-menus-item-right {
    justify-content: flex-start !important;
  }

  .menus-item-right {
    overflow-x: auto;
    overscroll-behavior-x: contain;
    padding-bottom: 2px;
  }

  :deep(.ant-pagination) {
    min-width: max-content;
  }
}
</style>
