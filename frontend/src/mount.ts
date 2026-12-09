import "ant-design-vue/dist/reset.css";
import "@/assets/base.scss";
import "@/assets/tools.scss";
import "@/assets/variables.scss";
import "@/assets/variables-dark.scss";
import "@/assets/global.scss";
import "@/assets/bg-extend-theme.scss";
import "@/assets/retro-1998.scss";

import "./initLib";

import { createApp } from "vue";
import { createPinia } from "pinia";

import { router } from "./config/router";
import { getI18nInstance } from "@/lang/i18n";
import App from "./App.vue";

import { userInfoApi } from "./services/apis";
import { useAppStateStore } from "./stores/useAppStateStore";

window.addEventListener("unhandledrejection", function (event) {
  console.error("Unhandled promise rejection:", event.reason);
});

const { updateUserInfo } = useAppStateStore();

function isExpectedGuestUserInfoError(error: unknown) {
  const message = String((error as Error)?.message || error || "");
  return message.includes("权限不足") || message.toLowerCase().includes("insufficient");
}

export async function mountApp() {
  try {
    const { execute: reqUserInfo } = userInfoApi();
    const info = await reqUserInfo();
    updateUserInfo(info.value);
  } catch (err) {
    if (!isExpectedGuestUserInfoError(err)) {
      console.error("初始化用户信息失败：", err);
    }
  } finally {
    const app = createApp(App);
    app.use(createPinia());
    app.use(router);
    app.use(getI18nInstance());
    app.mount("#app-mount-point");
  }
}
