import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const axios = vi.fn();
  Object.assign(axios, {
    defaults: { headers: { common: {} } },
    interceptors: { request: { use: vi.fn() } }
  });
  return {
    axios,
    store: { state: { userInfo: { token: "session-a" } } }
  };
});

vi.mock("axios", () => ({ default: mocks.axios }));
vi.mock("@/stores/useAppStateStore", () => ({ useAppStateStore: () => mocks.store }));
vi.mock("@/tools/validator", () => ({ reportErrorMsg: vi.fn() }));

import { apiService } from "../apiService";

function packet(data: unknown) {
  return { data: { status: 200, data, time: Date.now() } };
}

describe("ApiService cache boundaries", () => {
  beforeEach(() => {
    mocks.axios.mockReset();
    mocks.axios.mockResolvedValue(packet("ok"));
    mocks.store.state.userInfo.token = "session-a";
  });

  it("always sends repeated state-changing POST requests", async () => {
    const config = {
      url: `/api/java_manager/using?test=${Date.now()}`,
      method: "POST",
      params: { daemonId: "daemon-a", instanceId: "instance-a" },
      data: { id: "java-21" }
    };

    await apiService.subscribe(config);
    await apiService.subscribe(config);

    expect(mocks.axios).toHaveBeenCalledTimes(2);
  });

  it("does not share cached GET responses across API keys", async () => {
    mocks.axios
      .mockResolvedValueOnce(packet("key-a-response"))
      .mockResolvedValueOnce(packet("key-b-response"));
    const url = `/api/overview?test=${Date.now()}`;

    const first = await apiService.subscribe({
      url,
      method: "GET",
      headers: { "X-Request-Api-Key": "key-a" }
    });
    const second = await apiService.subscribe({
      url,
      method: "GET",
      headers: { "X-Request-Api-Key": "key-b" }
    });

    expect(first).toBe("key-a-response");
    expect(second).toBe("key-b-response");
    expect(mocks.axios).toHaveBeenCalledTimes(2);
  });

  it("includes the injected session token in the GET cache key", async () => {
    mocks.axios
      .mockResolvedValueOnce(packet("session-a-response"))
      .mockResolvedValueOnce(packet("session-b-response"));
    const url = `/api/auth?test=${Date.now()}`;

    const first = await apiService.subscribe({ url, method: "GET" });
    mocks.store.state.userInfo.token = "session-b";
    const second = await apiService.subscribe({ url, method: "GET" });

    expect(first).toBe("session-a-response");
    expect(second).toBe("session-b-response");
    expect(mocks.axios).toHaveBeenCalledTimes(2);
  });

  it("preserves explicit legacy tokens and isolates their cached responses", async () => {
    mocks.axios
      .mockResolvedValueOnce(packet("explicit-a-response"))
      .mockResolvedValueOnce(packet("explicit-b-response"));
    const url = `/api/legacy?test=${Date.now()}`;

    const first = await apiService.subscribe({
      url,
      method: "GET",
      params: { token: "explicit-a" }
    });
    const second = await apiService.subscribe({
      url,
      method: "GET",
      params: { token: "explicit-b" }
    });

    expect(first).toBe("explicit-a-response");
    expect(second).toBe("explicit-b-response");
    expect(mocks.axios).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ params: expect.objectContaining({ token: "explicit-a" }) })
    );
    expect(mocks.axios).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ params: expect.objectContaining({ token: "explicit-b" }) })
    );
    expect(mocks.axios).toHaveBeenCalledTimes(2);
  });
});
