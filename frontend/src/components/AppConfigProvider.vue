<script setup lang="ts">
import { useAppConfigStore } from "@/stores/useAppConfigStore";
import zhCN from "ant-design-vue/es/locale/zh_CN";
import dayjs from "dayjs";
import "dayjs/locale/zh-cn";
import duration from "dayjs/plugin/duration";
import { onBeforeUnmount, onMounted, ref } from "vue";

import { ConfigProvider } from "ant-design-vue";
import { t } from "@/lang/i18n";

dayjs.extend(duration);

const { themeConfig } = useAppConfigStore();
const locale = ref(zhCN);
const closeActionLabel = t("TXT_CODE_UI_NAV_CLOSE");
let closeButtonObserver: MutationObserver | undefined;

const localizeCloseButtons = () => {
  document
    .querySelectorAll<HTMLElement>(".ant-modal-close, .ant-drawer-close")
    .forEach((button) => {
      if (button.getAttribute("aria-label") !== closeActionLabel) {
        button.setAttribute("aria-label", closeActionLabel);
      }
    });
};

onMounted(() => {
  localizeCloseButtons();
  closeButtonObserver = new MutationObserver(localizeCloseButtons);
  closeButtonObserver.observe(document.body, { childList: true, subtree: true });
});

onBeforeUnmount(() => closeButtonObserver?.disconnect());

dayjs.locale("zh-cn");
document.documentElement.lang = "zh-CN";
document.documentElement.style.setProperty(
  "--retro-close-action",
  JSON.stringify(closeActionLabel)
);
document.documentElement.style.setProperty(
  "--retro-open-action",
  JSON.stringify(t("TXT_CODE_UI_OPEN"))
);
document.documentElement.style.setProperty(
  "--retro-increase-action",
  JSON.stringify(t("TXT_CODE_UI_INCREASE"))
);
document.documentElement.style.setProperty(
  "--retro-decrease-action",
  JSON.stringify(t("TXT_CODE_UI_DECREASE"))
);
const imageActionLabels = {
  close: "TXT_CODE_UI_NAV_CLOSE",
  zoomIn: "TXT_CODE_UI_ZOOM_IN",
  zoomOut: "TXT_CODE_UI_ZOOM_OUT",
  rotateLeft: "TXT_CODE_UI_ROTATE_LEFT",
  rotateRight: "TXT_CODE_UI_ROTATE_RIGHT",
  flipHorizontal: "TXT_CODE_UI_FLIP_HORIZONTAL",
  flipVertical: "TXT_CODE_UI_FLIP_VERTICAL",
  previous: "TXT_CODE_UI_PREVIOUS",
  next: "TXT_CODE_UI_NEXT"
} as const;
for (const [action, key] of Object.entries(imageActionLabels)) {
  document.documentElement.style.setProperty(
    `--retro-image-${action}`,
    JSON.stringify(t(key))
  );
}
</script>

<template>
  <ConfigProvider :theme="themeConfig" :locale="locale">
    <slot></slot>
  </ConfigProvider>
</template>
