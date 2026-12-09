// global configuration initialization

import SystemConfig from "./entity/setting";
import StorageSystem from "./common/system_storage";
import { i18next } from "./i18n";
import { v4 } from "uuid";
let systemConfig: SystemConfig | null = null;

// System persistence configuration table
export function initSystemConfig() {
  systemConfig = StorageSystem.load("SystemConfig", SystemConfig, "config");
  if (!systemConfig) {
    systemConfig = new SystemConfig();
    // Keep API keys opt-in on fresh installs.
    systemConfig.enableApiKey = false;
    systemConfig.apiKeyAccessConfigured = true;
    StorageSystem.store("SystemConfig", "config", systemConfig);
  } else if (!systemConfig.apiKeyAccessConfigured) {
    // Older versions may already have persisted the new field's false default,
    // even though the administrator never changed the policy. Restore the
    // legacy behavior once, then preserve explicit choices made from Settings.
    if (systemConfig.enableApiKey == null || systemConfig.enableApiKey === false)
      systemConfig.enableApiKey = true;
    systemConfig.apiKeyAccessConfigured = true;
    saveSystemConfig(systemConfig);
  }
  if (systemConfig.language !== "zh_cn") {
    systemConfig.language = "zh_cn";
    saveSystemConfig(systemConfig);
  }
  i18next.changeLanguage("zh_cn");
  if (!systemConfig.panelId) {
    systemConfig.panelId = v4();
    saveSystemConfig(systemConfig);
  }
}

export function saveSystemConfig(_systemConfig: SystemConfig) {
  StorageSystem.store("SystemConfig", "config", _systemConfig);
}

export { systemConfig };
