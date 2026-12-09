<!-- eslint-disable vue/no-v-html -->
<!-- eslint-disable no-unused-vars -->
<script setup lang="ts">
import { ref } from "vue";
import CardPanel from "@/components/CardPanel.vue";
import { useLayoutCardTools } from "@/hooks/useCardTools";
import type { LayoutCard } from "@/types/index";
import { markdownToHTML as mdToHTML } from "@/tools/safe";

const props = defineProps<{
  card: LayoutCard;
}>();

const { getMetaValue } = useLayoutCardTools(props.card);

const textContent = ref<string>(getMetaValue("textContent", ""));

const markdownTextToHTML = (md: string) => {
  return mdToHTML(md);
};
</script>

<template>
  <CardPanel>
    <template #title>
      <div class="flex">{{ card.title }}</div>
    </template>
    <template #body>
      <div class="full-card-body-container">
        <div
          class="previews global-markdown-html h-100"
          v-html="markdownTextToHTML(textContent)"
        ></div>
      </div>
    </template>
  </CardPanel>
</template>
