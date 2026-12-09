import { t } from "@/lang/i18n";
import { h } from "vue";

export function getLoadingIcon(fontSize = 24) {
  const label = h("span", {
    class: "retro-loading-indicator",
    role: "status",
    "aria-live": "polite",
    style: {
      fontSize: `${fontSize}px`
    }
  }, t("TXT_CODE_b197be11"));
  return label;
}
