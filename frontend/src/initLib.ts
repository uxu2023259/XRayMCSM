import { notification, Spin } from "ant-design-vue";
import { t } from "@/lang/i18n";
import { defineComponent, h } from "vue";

const LoadingTextIndicator = defineComponent({
  setup() {
    return () =>
      h(
        "span",
        { class: "retro-loading-indicator", role: "status", "aria-live": "polite" },
        t("TXT_CODE_b197be11")
      );
  }
});

Spin.setDefaultIndicator({
  indicator: h(LoadingTextIndicator)
});

notification.config({
  closeIcon: () => h("span", { class: "retro-notification-close-text" }, t("TXT_CODE_a7e9d4e"))
});
