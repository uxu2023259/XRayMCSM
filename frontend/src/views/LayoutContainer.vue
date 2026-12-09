<script setup lang="ts">
import LayoutCardComponent from "@/components/LayoutCard.vue";
import { PLACE_HOLDER_CARD, useCardLayoutComputed } from "@/hooks/useCardLayoutComputed";
import { useScreen } from "@/hooks/useScreen";
import { useLayoutConfigStore } from "@/stores/useLayoutConfig";
import { useRouterParams } from "../hooks/useRouterParams";

const { currentRoutePath } = useRouterParams();
const { getPageLayoutConfig } = useLayoutConfigStore();
const currentLayoutConfig = getPageLayoutConfig(currentRoutePath.value);
const { computedLayout } = useCardLayoutComputed(currentLayoutConfig);
const { isPhone } = useScreen();
</script>

<template>
  <main class="main-layout-container">
    <a-row v-if="currentLayoutConfig.length > 1" :gutter="[16, 16]">
      <a-col
        v-for="card in computedLayout"
        :key="card.id"
        :span="24"
        :md="24"
        :lg="card.width * 2"
        class="layout-card-col"
        :data-card-type="card.type"
        :style="{ minHeight: card.height }"
      >
        <LayoutCardComponent v-if="card.type !== PLACE_HOLDER_CARD" :card="card" />
      </a-col>
    </a-row>

    <div
      v-if="currentLayoutConfig.length <= 1 && currentLayoutConfig.length != 0"
      :class="{ 'main-flex-center': !isPhone }"
    >
      <a-row :gutter="[0, 0]" :align="'center' as any" style="width: 100%">
        <a-col
          :span="24"
          :md="24"
          :lg="currentLayoutConfig[0].width * 2"
          class="layout-card-col"
        >
          <LayoutCardComponent
            :card="currentLayoutConfig[0]"
            :style="{ minHeight: currentLayoutConfig[0].height }"
          />
        </a-col>
      </a-row>
    </div>
  </main>
</template>

<style lang="scss">
@import "../assets/variables.scss";

// 移动端隐藏空白卡片，减少无效占位。
@media (max-width: 992px) {
  .layout-card-col[data-card-type="EmptyCard"] {
    display: none;
  }
  .layout-card-col[data-card-type="PLACEHOLDER"] {
    display: none;
  }
}
</style>

<style lang="scss" scoped>
.main-flex-center {
  margin-top: 2vh;
  height: 100%;
  width: 100%;
  text-align: center;
}
.main-layout-container {
  position: relative;
  min-height: 100%;
  margin: auto;
  padding-bottom: var(--layout-gap);
}

@media (max-width: 992px) {
  .main-layout-container {
    padding-bottom: 10px;
  }
}
</style>
