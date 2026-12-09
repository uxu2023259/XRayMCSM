<script setup lang="ts">
import ActionButton from "@/components/ActionButton.vue";
import { $t as t } from "@/lang/i18n";
import { useLayoutCardTools } from "@/hooks/useCardTools";

import type { LayoutCard } from "@/types/index";

interface LinkCardType {
  title: string;
  link: string;
}

const props = defineProps<{
  card: LayoutCard;
}>();

const { getMetaValue } = useLayoutCardTools(props.card);

const cardData: LinkCardType[] = getMetaValue("linkCardData", [
  {
    title: t("TXT_CODE_458c34db"),
    link: "https://example.com/"
  }
]);

const openLink = (url: string) => {
  window.open(url, "_blank");
};

</script>

<template>
  <card-panel>
    <template #title>
      <div class="flex">
        {{ card.title }}
      </div>
    </template>
    <template #body>
      <a-row :gutter="[0, 16]">
        <div v-for="item in cardData" :key="item.title" class="h-100 w-100 button">
          <action-button :title="item.title" :click="() => openLink(item.link)" />
        </div>
      </a-row>
    </template>
  </card-panel>
</template>

<style scoped lang="scss">
.button {
  position: relative;
}
</style>
