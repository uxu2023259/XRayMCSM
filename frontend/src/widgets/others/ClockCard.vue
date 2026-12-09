<script setup lang="ts">
import CardPanel from "@/components/CardPanel.vue";
import type { LayoutCard } from "@/types";
import { onMounted, onUnmounted, ref } from "vue";
import dayjs from "dayjs";
import { useLayoutCardTools } from "@/hooks/useCardTools";

import Style1 from "@/components/time/Style1.vue";
import Style2 from "@/components/time/Style2.vue";

const prop = defineProps<{
  card: LayoutCard;
}>();

const { getMetaValue } = useLayoutCardTools(prop.card);

const showStyle = ref(getMetaValue("style", 2));
const styleList = [Style1, Style2];
const getTime = () => dayjs().format("HH:mm:ss");
const getDate = () => dayjs().format("YYYY/MM/DD dddd");

const time = ref(getTime());
const date = ref(getDate());

let timer: ReturnType<typeof setInterval> | null;

onMounted(() => {
  timer = setInterval(() => {
    time.value = getTime();
  }, 1000);
});

onUnmounted(() => {
  if (timer) clearInterval(timer);
  timer = null;
});
</script>

<template>
  <div class="h-100">
    <card-panel>
      <template #title>{{ card.title }}</template>
      <template #body>
        <component :is="styleList[showStyle - 1]" :date="date" :time="time" :card="card" />
      </template>
    </card-panel>
  </div>
</template>

<style lang="scss" scoped>
.value {
  font-weight: bolder;
}
</style>
