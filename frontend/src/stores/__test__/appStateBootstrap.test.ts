import { describe, expect, it, vi } from "vitest";
import { useAppStateStore } from "../useAppStateStore";

const fixtures = vi.hoisted(() => ({
  resolveEndpoints: vi.fn(),
  panelStatus: vi.fn(async () => ({ value: { isInstall: false } })),
  loginInfo: vi.fn(async () => ({ value: { permission: 10, token: "test-session" } }))
}));

vi.mock("@/services/apis", () => {
  fixtures.resolveEndpoints();
  return {
    panelStatus: () => ({ execute: fixtures.panelStatus }),
    userInfoApi: () => ({ execute: fixtures.loginInfo })
  };
});

describe("app state bootstrap", () => {
  it("initializes state without evaluating the API module, then loads endpoints on demand", async () => {
    const store = useAppStateStore();
    expect(fixtures.resolveEndpoints).not.toHaveBeenCalled();
    expect(store.state.userInfo).toBeNull();

    await store.updatePanelStatus();
    expect(fixtures.resolveEndpoints).toHaveBeenCalledTimes(1);
    expect(store.state.isInstall).toBe(false);

    await store.updateUserInfo();
    expect(fixtures.loginInfo).toHaveBeenCalledTimes(1);
    expect(store.isAdmin.value).toBe(true);
  });
});
