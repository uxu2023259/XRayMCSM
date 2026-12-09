<script setup lang="ts">
import { t } from "@/lang/i18n";
import CardPanel from "@/components/CardPanel.vue";
import type { LayoutCard } from "@/types/index";
import { Empty } from "ant-design-vue";
import { useLayoutCardTools } from "@/hooks/useCardTools";

const props = defineProps<{
  card: LayoutCard;
}>();

const { getMetaValue } = useLayoutCardTools(props.card);
const imgList = getMetaValue<{ url: string }[]>("images", []);
</script>

<template>
  <div style="width: 100%; height: 100%; position: relative">
    <a-carousel v-if="imgList.length !== 0" class="h-100" arrows autoplay :adaptive-height="false">
      <template #prevArrow>
        <div class="custom-slick-arrow" style="left: 10px; z-index: 1">
          {{ t("TXT_CODE_c14b2ea3") }}
        </div>
      </template>
      <template #nextArrow>
        <div class="custom-slick-arrow" style="right: 10px">
          {{ t("TXT_CODE_5e9022f8") }}
        </div>
      </template>
      <div v-for="item in imgList" :key="item.url" class="h-100">
        <img :src="item.url" :style="{ height: '100%' }" />
      </div>
    </a-carousel>
    <CardPanel v-if="imgList.length === 0" style="height: 100%">
      <template #body>
        <a-empty :image="Empty.PRESENTED_IMAGE_SIMPLE">
          <template #description>
            <span>{{ t("TXT_CODE_635d051") }}</span>
          </template>
        </a-empty>
      </template>
    </CardPanel>
  </div>
</template>

<style scoped lang="scss">
img {
  border: 0;
  border-radius: 6px;
  width: 100%;
  box-shadow: 0 1px 2px 1px var(--card-shadow-color);
  height: 100%;
  object-fit: cover;
  aspect-ratio: 16/9;
}
.app-dark-theme {
  img {
    filter: brightness(0.7);
  }
}
:deep(.slick-slider) {
  border-radius: 6px;
  background: #364d79;
  overflow: hidden;
  box-shadow: 0 1px 2px 1px var(--card-shadow-color);
  transition: box-shadow 0.4s ease-in-out;

  &:hover {
    box-shadow:
      0 4px 8px 0 var(--card-shadow-color),
      0 1px 2px 1px var(--card-shadow-color);
  }
}

:deep(.slick-arrow.custom-slick-arrow) {
  width: 25px;
  height: 25px;
  font-size: 25px;
  color: #fff;
  background-color: rgba(31, 45, 61, 0.11);
  transition: ease all 0.3s;
  opacity: 0.3;
  z-index: 1;
}
:deep(.slick-arrow.custom-slick-arrow:before) {
  display: none;
}
:deep(.slick-arrow.custom-slick-arrow:hover) {
  color: #fff;
  opacity: 0.5;
}

:deep(.slick-slide h3) {
  color: #fff;
}
</style>

<style lang="scss">
// For antdv carousel
.ant-carousel {
  height: 100% !important;
  div {
    height: 100% !important;
  }
}
</style>
