<script setup lang="ts">
import { useAppConfigStore } from "@/stores/useAppConfigStore";
import zhCN from "ant-design-vue/es/locale/zh_CN";
import dayjs from "dayjs";
import "dayjs/locale/zh-cn";
import duration from "dayjs/plugin/duration";
import { onBeforeUnmount, onMounted, ref } from "vue";

import { ConfigProvider } from "ant-design-vue";

dayjs.extend(duration);

const { themeConfig } = useAppConfigStore();
const locale = ref(zhCN);
const closeActionLabel = "关闭";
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
  JSON.stringify("打开")
);
document.documentElement.style.setProperty(
  "--retro-increase-action",
  JSON.stringify("增加")
);
document.documentElement.style.setProperty(
  "--retro-decrease-action",
  JSON.stringify("减少")
);
const imageActionLabels = {
  close: "关闭",
  zoomIn: "放大",
  zoomOut: "缩小",
  rotateLeft: "向左旋转",
  rotateRight: "向右旋转",
  flipHorizontal: "水平翻转",
  flipVertical: "垂直翻转",
  previous: "上一个",
  next: "下一个"
} as const;
for (const [action, label] of Object.entries(imageActionLabels)) {
  document.documentElement.style.setProperty(
    `--retro-image-${action}`,
    JSON.stringify(label)
  );
}
</script>

<template>
  <ConfigProvider :theme="themeConfig" :locale="locale">
    <slot></slot>
  </ConfigProvider>
</template>
