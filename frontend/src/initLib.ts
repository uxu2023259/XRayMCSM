import { notification, Spin } from "ant-design-vue";
import { defineComponent, h } from "vue";

const LoadingTextIndicator = defineComponent({
  setup() {
    return () =>
      h(
        "span",
        { class: "retro-loading-indicator", role: "status", "aria-live": "polite" },
        "数据加载中..."
      );
  }
});

Spin.setDefaultIndicator({
  indicator: h(LoadingTextIndicator)
});

notification.config({
  closeIcon: () => h("span", { class: "retro-notification-close-text" }, "关闭此窗口")
});
