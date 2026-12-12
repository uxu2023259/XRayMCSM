import { setAllLayoutConfig } from "@/config/originLayoutConfig";
import { getLayoutConfig } from "./apis/layout";

export async function initLayoutConfig() {
  const { value } = await getLayoutConfig().execute();
  try {
    const cfg = JSON.parse(value!);
    if (cfg instanceof Array) {
      setAllLayoutConfig(cfg);
      const settingsConfig = cfg.find((v: any) => v.page === "__settings__");
      const title = settingsConfig?.theme?.pageTitle;
      const oldDefault = title === "XRayMC服务器管理面板" || title === "XRayMC 管理面板" || title === "MCSManager";
      document.title = !title || oldDefault ? "XRayMCSM 服务器管理面板" : title;
    }
  } catch (error: any) {
    console.error("init layout config error:", error);
  }
}
