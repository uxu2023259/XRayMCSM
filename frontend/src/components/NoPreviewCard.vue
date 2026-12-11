<script lang="ts" setup>
import type { LayoutCard } from "../types/index";

defineProps<{
  card: LayoutCard;
}>();
</script>

<template>
  <CardPanel>
    <template #title>{{ card.title }}</template>
    <template #body>
      <div class="flex justify-center align-center h-100">
        <a-typography-paragraph style="max-width: 320px; margin: auto; text-align: center">
          {{ "此卡片无法在设计模式下预览。" }}
        </a-typography-paragraph>
      </div>
    </template>
  </CardPanel>
</template>
