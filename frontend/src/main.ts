import { initI18n } from "@/lang/i18n";
import { initLayoutConfig } from "./services/layout";
import { useAppStateStore } from "./stores/useAppStateStore";
import { setAppLoadingError, setLoadingTitle } from "./tools/dom";

function handleLoadingError(error: any) {
  console.error("初始化应用失败：", error);
  const errorMessage = String(error?.message || error);
  if (errorMessage.toLowerCase().includes("request failed with status code 500")) {
    setAppLoadingError("后端服务暂时不可用，请稍后再试。");
    return;
  }
  setAppLoadingError(errorMessage);
}

async function initApp() {
  try {
    const { state, updatePanelStatus } = useAppStateStore();
    setLoadingTitle("正在初始化应用...");
    await updatePanelStatus();
    setLoadingTitle("正在初始化语言...");
    await initI18n(state.language);
    setLoadingTitle("正在初始化布局...");
    await initLayoutConfig();
    setLoadingTitle("正在加载页面资源...");
    const module = await import("./mount");
    setLoadingTitle("正在渲染应用...");
    await module.mountApp();
  } catch (error: any) {
    handleLoadingError(error);
  }
}

initApp();
