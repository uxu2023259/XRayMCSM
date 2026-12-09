<script setup lang="ts">
import { t } from "@/lang/i18n";
import uploadService from "@/services/uploadService";
import { computed } from "vue";

const uploadData = uploadService.uiData;
const uploadCount = computed(() => uploadData.value.files[1] - uploadData.value.files[0] + 1);
const uploadProgress = computed(() => {
  if (uploadData.value.current) {
    return ((uploadData.value.current[0] * 100) / uploadData.value.current[1]).toFixed(0);
  }
  return "0";
});
</script>

<template>
  <div
    v-if="uploadData.current && !uploadData.suspending"
    class="upload-status"
    role="status"
    aria-live="polite"
  >
    {{ t("TXT_CODE_b0ff4172", { n: uploadCount }) }} ({{ uploadProgress }}%)
  </div>
</template>

<style scoped lang="scss">
.upload-status {
  position: fixed;
  right: 14px;
  bottom: 14px;
  z-index: 1000;
  padding: 6px 10px;
  border: 1px solid #8493a0;
  color: #1d2a36;
  background: #fff;
  font: 12px Tahoma, Verdana, Arial, sans-serif;
}
</style>
