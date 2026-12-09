import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  globalVariable: {
    get: vi.fn(() => 0),
    set: vi.fn()
  },
  setting: { enableApiKey: true as boolean | "ONLY_ADMIN" },
  getUuidByApiKey: vi.fn((key: string) => ({ uuid: `user-${key}`, permission: 10 })),
  userSystem: { getInstance: vi.fn() }
}));

vi.mock("mcsmanager-common", () => ({ GlobalVariable: mocks.globalVariable }));
vi.mock("../../i18n", () => ({ $t: (key: string) => key }));
vi.mock("../../service/passport_service", () => ({
  getApiKey: (ctx: any) => ctx.request?.header?.["x-request-api-key"] || ctx.query?.apikey || "",
  getUuidByApiKey: mocks.getUuidByApiKey,
  ILLEGAL_ACCESS_KEY: "illegalAccess",
  isAjax: () => true,
  logout: vi.fn()
}));
vi.mock("../../service/user_service", () => ({ default: mocks.userSystem }));
vi.mock("../../setting", () => ({ systemConfig: mocks.setting }));
vi.mock("../../utils/safe", () => ({ checkSafeName: (value: string) => /^[A-Za-z0-9_-]+$/.test(value) }));

import permission from "../permission";

function makeContext(options: { headerKey?: string; queryKey?: string } = {}) {
  return {
    request: { header: options.headerKey ? { "x-request-api-key": options.headerKey } : {} },
    query: options.queryKey ? { apikey: options.queryKey } : {},
    session: undefined,
    status: 200,
    body: undefined
  } as any;
}

describe("permission middleware API key compatibility", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.setting.enableApiKey = true;
    mocks.getUuidByApiKey.mockImplementation((key: string) => ({ uuid: `user-${key}`, permission: 10 }));
  });

  it("accepts the legacy apikey query parameter without a browser session", async () => {
    const ctx = makeContext({ queryKey: "legacy_key-123" });
    const next = vi.fn();

    await permission({ level: 1 })(ctx, next);

    expect(next).toHaveBeenCalledOnce();
    expect(ctx.status).toBe(200);
    expect(mocks.getUuidByApiKey).toHaveBeenCalledWith("legacy_key-123");
  });

  it("accepts X-Request-Api-Key without a browser session", async () => {
    const ctx = makeContext({ headerKey: "legacy_header_key" });
    const next = vi.fn();

    await permission({ level: 1 })(ctx, next);

    expect(next).toHaveBeenCalledOnce();
    expect(ctx.status).toBe(200);
  });

  it("rate-limits API-key users without requiring a session", async () => {
    const key = `rate_limit_${Date.now()}`;
    const middleware = permission({ level: 1 });
    const next = vi.fn();

    for (let i = 0; i < 8; i++) await middleware(makeContext({ queryKey: key }), next);
    const ctx = makeContext({ queryKey: key });
    await middleware(ctx, next);

    expect(next).toHaveBeenCalledTimes(8);
    expect(ctx.status).toBe(429);
  });

  it("still rejects keys when key access is disabled", async () => {
    mocks.setting.enableApiKey = false;
    const ctx = makeContext({ headerKey: "disabled_key" });
    const next = vi.fn();

    await permission({ level: 1 })(ctx, next);

    expect(next).not.toHaveBeenCalled();
    expect(ctx.status).toBe(403);
  });
});
