<script lang="ts" setup>
import { t } from "@/lang/i18n";

defineProps<{
  title: string;
  error: Error;
}>();
</script>

<template>
  <CardPanel>
    <template #title>{{ title }}</template>
    <template #body>
      <div class="flex justify-center align-center h-100">
        <div class="">
          <div>
            <a-typography-paragraph>
              {{ t("TXT_CODE_4e627613") }}
            </a-typography-paragraph>

            <a-typography-paragraph>
              <div>
                {{ t("TXT_CODE_9c95b60f") }}
              </div>
              <pre>{{ error.message ? error.message : error }}</pre>
            </a-typography-paragraph>
          </div>
        </div>
      </div>
    </template>
  </CardPanel>
</template>
