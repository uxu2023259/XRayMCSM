import { beforeEach, describe, expect, it, vi } from "vitest";

const storage = vi.hoisted(() => ({
  load: vi.fn(),
  store: vi.fn()
}));

vi.mock("../common/system_storage", () => ({ default: storage }));
vi.mock("../i18n", () => ({ i18next: { changeLanguage: vi.fn() } }));
vi.mock("uuid", () => ({ v4: () => "panel-test-id" }));

import { initSystemConfig } from "../setting";
import SystemConfig from "../entity/setting";

describe("API key access policy migration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storage.load.mockReturnValue(null);
  });

  it("keeps API keys enabled for an existing config that predates the setting", () => {
    const oldConfig = new SystemConfig();
    oldConfig.language = "zh_cn";
    oldConfig.panelId = "existing-panel";
    oldConfig.enableApiKey = undefined;
    storage.load.mockReturnValue(oldConfig);

    initSystemConfig();

    expect(oldConfig.enableApiKey).toBe(true);
    expect(storage.store).toHaveBeenCalledWith(
      "SystemConfig",
      "config",
      expect.objectContaining({ enableApiKey: true, apiKeyAccessConfigured: true })
    );
  });

  it("restores the legacy behavior when an old release persisted its default false", () => {
    const config = new SystemConfig();
    config.language = "zh_cn";
    config.panelId = "existing-panel";
    config.enableApiKey = false;
    storage.load.mockReturnValue(config);

    initSystemConfig();

    expect(config.enableApiKey).toBe(true);
    expect(config.apiKeyAccessConfigured).toBe(true);
    expect(storage.store).toHaveBeenCalledWith(
      "SystemConfig",
      "config",
      expect.objectContaining({ enableApiKey: true, apiKeyAccessConfigured: true })
    );
  });

  it("preserves an explicit disabled policy after migration", () => {
    const config = new SystemConfig();
    config.language = "zh_cn";
    config.panelId = "existing-panel";
    config.enableApiKey = false;
    config.apiKeyAccessConfigured = true;
    storage.load.mockReturnValue(config);

    initSystemConfig();

    expect(config.enableApiKey).toBe(false);
    expect(config.apiKeyAccessConfigured).toBe(true);
    expect(storage.store).not.toHaveBeenCalled();
  });

  it("keeps API keys opt-in on a fresh installation", () => {
    initSystemConfig();

    expect(storage.store.mock.calls[0]?.[2]).toMatchObject({
      enableApiKey: false,
      apiKeyAccessConfigured: true
    });
  });
});
