import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { renderCardSvg } from "../src/cards";
import type { CardConfig } from "../src/config/schema";
import { defaultCardConfig, LIMITS, validateCardConfig } from "../src/config/schema";
import { CARD_DATA_FIXTURE } from "../src/data/fixture";

const kvStore = new Map<string, unknown>();
vi.mock("void/kv", () => ({
  kv: {
    get: vi.fn(async (k: string) => kvStore.get(k) ?? null),
    put: vi.fn(async (k: string, v: unknown) => void kvStore.set(k, v)),
  },
}));
const { CARD_CONFIG_KEY, getCardConfig, saveCardConfig } = await import("../src/config/store");

function errorsOf(input: unknown): Array<string> {
  const r = validateCardConfig(input);
  return r.ok ? [] : r.errors;
}

function withConfig(patch: (c: CardConfig) => void): CardConfig {
  const c = defaultCardConfig();
  patch(c);
  const r = validateCardConfig(c);
  if (!r.ok) {
    throw new Error(r.errors.join("\n"));
  }
  return r.value;
}

describe("validateCardConfig", () => {
  it("accepts the defaults and fills missing fields", () => {
    expect(validateCardConfig(defaultCardConfig())).toEqual({
      ok: true,
      value: defaultCardConfig(),
    });
    expect(validateCardConfig({ version: 1 })).toEqual({ ok: true, value: defaultCardConfig() });
  });

  it.each([
    ["not an object", "x", "$"],
    ["wrong version", { version: 2 }, "$.version"],
    ["unknown key", { version: 1, evil: 1 }, "$.evil"],
    [
      "accent not #rrggbb",
      { version: 1, appearance: { accent: "red;}x{" } },
      "$.appearance.accent",
    ],
    ["short hex", { version: 1, appearance: { accent: "#fff" } }, "$.appearance.accent"],
    ["bad theme", { version: 1, overrides: { stats: { theme: "x" } } }, "$.overrides.stats.theme"],
    ["unknown card override", { version: 1, overrides: { foo: {} } }, "$.overrides.foo"],
    [
      "too long title",
      { version: 1, profile: { title: "a".repeat(LIMITS.title + 1) } },
      "$.profile.title",
    ],
    ["control chars", { version: 1, profile: { title: "a\nb" } }, "$.profile.title"],
    [
      "too many stack",
      { version: 1, profile: { stack: ["a", "b", "c", "d", "e", "f", "g"] } },
      "$.profile.stack",
    ],
    ["duplicate stack", { version: 1, profile: { stack: ["a", "a"] } }, "$.profile.stack"],
    [
      "http url",
      { version: 1, profile: { links: [{ label: "x", text: "x", url: "http://a.example" }] } },
      "$.profile.links[0].url",
    ],
    [
      "javascript url",
      { version: 1, profile: { links: [{ label: "x", text: "x", url: "javascript:alert(1)" }] } },
      "$.profile.links[0].url",
    ],
    [
      "unknown stat",
      { version: 1, display: { stats: { items: ["followers"] } } },
      "$.display.stats.items[0]",
    ],
    [
      "maxItems out of range",
      { version: 1, display: { languages: { maxItems: 0 } } },
      "$.display.languages.maxItems",
    ],
    [
      "bad slug",
      { version: 1, customCards: [{ slug: "Bad_Slug", title: "t" }] },
      "$.customCards[0].slug",
    ],
    [
      "reserved slug",
      { version: 1, customCards: [{ slug: "stats", title: "t" }] },
      "$.customCards[0].slug",
    ],
    [
      "too many custom cards",
      {
        version: 1,
        customCards: Array.from({ length: 11 }, (_, i) => ({ slug: `c${i}`, title: "t" })),
      },
      "$.customCards",
    ],
    [
      "too long body",
      { version: 1, customCards: [{ slug: "a", title: "t", body: "x".repeat(281) }] },
      "$.customCards[0].body",
    ],
  ])("rejects %s", (_, input, path) => {
    expect(errorsOf(input).some((e) => e.startsWith(`${path}:`))).toBe(true);
  });

  it("counts characters, not UTF-16 units, and allows Japanese text", () => {
    expect(
      errorsOf({ version: 1, profile: { name: "泡沫京水", title: "🌟".repeat(LIMITS.title) } }),
    ).toEqual([]);
  });

  it("accepts a custom card with newlines in the body", () => {
    const r = validateCardConfig({
      version: 1,
      customCards: [{ slug: "now-playing", title: "Now", body: "line1\nline2", links: [] }],
    });
    expect(r.ok && r.value.customCards[0]).toEqual({
      slug: "now-playing",
      title: "Now",
      body: "line1\nline2",
      links: [],
      appearance: {},
    });
  });
});

describe("config store", () => {
  beforeEach(() => kvStore.clear());

  it("returns defaults when unset", async () => {
    expect(await getCardConfig()).toEqual(defaultCardConfig());
  });

  it("returns defaults and logs when the stored value is invalid", async () => {
    kvStore.set(CARD_CONFIG_KEY, { version: 9 });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await getCardConfig()).toEqual(defaultCardConfig());
    expect(spy).toHaveBeenCalled();
  });

  it("saves only valid values", async () => {
    expect((await saveCardConfig({ version: 1, appearance: { accent: "x" } })).ok).toBe(false);
    expect(kvStore.has(CARD_CONFIG_KEY)).toBe(false);
    const cfg = withConfig((c) => {
      c.profile.title = "Engineer";
    });
    expect((await saveCardConfig(cfg)).ok).toBe(true);
    expect(await getCardConfig()).toEqual(cfg);
  });

  it("keeps the rest of the config when a saved custom slug becomes a built-in name", async () => {
    const card = { title: "t", body: "", links: [], appearance: {} };
    const saved = {
      ...defaultCardConfig(),
      profile: { ...defaultCardConfig().profile, title: "Saved title" },
      customCards: [
        { ...card, slug: "recent" },
        { ...card, slug: "recent-custom" },
        { ...card, slug: "memo" },
      ],
    };
    kvStore.set(CARD_CONFIG_KEY, saved);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const config = await getCardConfig();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
    expect(config.profile.title).toBe("Saved title");
    expect(config.customCards.map((c) => c.slug)).toEqual([
      "recent-custom-2",
      "recent-custom",
      "memo",
    ]);
    // 読み替えた設定はそのまま保存できる。重なる名前での新しい保存は今までどおり拒否する
    expect((await saveCardConfig(config)).ok).toBe(true);
    expect((await saveCardConfig(saved)).ok).toBe(false);
  });
});

describe("rendering with config", () => {
  it("uses profile text and escapes it", () => {
    const cfg = withConfig((c) => {
      c.profile.name = "泡沫<script>";
      c.profile.title = `"><img onerror=x>`;
      c.profile.stack = ["Go"];
      c.profile.links = [{ label: "Blog", text: "blog.example", url: "https://blog.example" }];
    });
    const svg = renderCardSvg("card", CARD_DATA_FIXTURE, cfg);
    expect(svg).toContain("泡沫&lt;script&gt;");
    expect(svg).not.toContain("<script>");
    expect(svg).not.toContain("<img onerror");
    expect(svg).toContain(">Go<");
    expect(svg).toContain("blog.example");
    expect(svg).not.toContain("WebAssembly");
  });

  it("applies accent (global and per-card override) and animation off", () => {
    const cfg = withConfig((c) => {
      c.appearance.accent = "#ff8800";
      c.overrides.stats = { accent: "#00aa11", animation: false };
    });
    expect(renderCardSvg("card", CARD_DATA_FIXTURE, cfg)).toContain(".biz{--accent:#ff8800}");
    const stats = renderCardSvg("stats", CARD_DATA_FIXTURE, cfg);
    expect(stats).toContain(".st{--accent:#00aa11}");
    expect(stats).toContain(".svg-root *::after{animation:none!important}");
    expect(renderCardSvg("streak", CARD_DATA_FIXTURE, cfg)).not.toContain(
      ".svg-root *::after{animation:none!important}",
    );
  });

  it("selects and orders stats items", () => {
    const cfg = withConfig((c) => {
      c.display.stats.items = ["prs", "stars"];
    });
    const svg = renderCardSvg("stats", CARD_DATA_FIXTURE, cfg);
    expect(svg).not.toContain("Commits");
    expect(svg.indexOf("Pull Requests")).toBeLessThan(svg.indexOf("Total Stars"));
  });

  it("excludes and limits languages", () => {
    const cfg = withConfig((c) => {
      c.display.languages.exclude = ["rust"];
      c.display.languages.maxItems = 1;
    });
    const svg = renderCardSvg("languages", CARD_DATA_FIXTURE, cfg);
    expect(svg).toContain("TypeScript");
    expect(svg).not.toContain("Rust");
    expect(svg).not.toContain(">Other<");
  });
});
