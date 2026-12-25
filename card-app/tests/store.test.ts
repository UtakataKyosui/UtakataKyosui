import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { CARD_DATA_FIXTURE } from "../src/data/fixture";
import type { CardData } from "../src/data/types";

const store = new Map<string, unknown>();
vi.mock("void/kv", () => ({
  kv: {
    get: vi.fn(async (k: string) => store.get(k) ?? null),
    put: vi.fn(async (k: string, v: unknown) => void store.set(k, v)),
  },
}));
const envMock: { GITHUB_TOKEN?: string } = { GITHUB_TOKEN: "t" };
vi.mock("void/env", () => ({ env: envMock }));
const fetchCardData = vi.fn<(opts: unknown) => Promise<CardData>>();
vi.mock("../src/data/github", () => ({
  fetchCardData: (opts: unknown) => fetchCardData(opts),
}));

const { getOrFetchCardData, refreshCardData, CARD_DATA_KEY } = await import("../src/data/store");

beforeEach(() => {
  store.clear();
  fetchCardData.mockReset();
});

describe("card data store", () => {
  it("fetches once when KV is empty, even with concurrent requests", async () => {
    fetchCardData.mockResolvedValue(CARD_DATA_FIXTURE);
    const [a, b] = await Promise.all([getOrFetchCardData(), getOrFetchCardData()]);
    expect(a).toEqual(CARD_DATA_FIXTURE);
    expect(b).toEqual(CARD_DATA_FIXTURE);
    expect(fetchCardData).toHaveBeenCalledTimes(1);
    expect(store.get(CARD_DATA_KEY)).toEqual(CARD_DATA_FIXTURE);
  });
  it("refreshes data saved before recentRepos existed, but only once per isolate", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.resetModules();
    const fresh = await import("../src/data/store");
    const { recentRepos: _, ...old } = CARD_DATA_FIXTURE;
    store.set(CARD_DATA_KEY, old);
    fetchCardData.mockRejectedValue(new Error("boom"));
    expect(await fresh.getOrFetchCardData()).toEqual(old);
    expect(await fresh.getOrFetchCardData()).toEqual(old);
    expect(fetchCardData).toHaveBeenCalledTimes(1);

    vi.resetModules();
    const next = await import("../src/data/store");
    fetchCardData.mockResolvedValue(CARD_DATA_FIXTURE);
    expect(await next.getOrFetchCardData()).toEqual(CARD_DATA_FIXTURE);
    expect(store.get(CARD_DATA_KEY)).toEqual(CARD_DATA_FIXTURE);
  });
  it("keeps previous value on failure", async () => {
    store.set(CARD_DATA_KEY, CARD_DATA_FIXTURE);
    fetchCardData.mockRejectedValue(new Error("boom"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await refreshCardData()).toEqual(CARD_DATA_FIXTURE);
    expect(store.get(CARD_DATA_KEY)).toEqual(CARD_DATA_FIXTURE);
  });
});
