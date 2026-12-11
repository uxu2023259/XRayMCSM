import { h } from "vue";

export function getLoadingIcon(fontSize = 24) {
  const label = h("span", {
    class: "retro-loading-indicator",
    role: "status",
    "aria-live": "polite",
    style: {
      fontSize: `${fontSize}px`
    }
  }, "数据加载中...");
  return label;
}
