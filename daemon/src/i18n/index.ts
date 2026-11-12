// The daemon uses the same fixed Simplified Chinese locale as the panel.

import zh_cn from "@languages/zh_CN.json";
import i18next from "i18next";

i18next.init({
  interpolation: {
    escapeValue: false
  },
  lng: "zh_cn",
  fallbackLng: "zh_cn",
  resources: {
    zh_cn: {
      translation: zh_cn
    }
  }
});

const $t = i18next.t;

export { $t, i18next };
