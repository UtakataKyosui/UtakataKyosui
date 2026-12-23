import { describe, expect, it } from "vite-plus/test";
import type { NengaOptions } from "../src/config/schema";
import { defaultCardConfig, validateCardConfig } from "../src/config/schema";
import { renderAnyCard } from "../src/cards";
import { nengaYear, reiwaLabel, renderNengaSvg, zodiacOf } from "../src/designs/nenga";
import { addCustomCard } from "../src/editor/custom";

const NOW = new Date("2026-12-21T00:00:00Z");

describe("nenga (New Year) design", () => {
  it("computes the greeting year, era and zodiac", () => {
    expect(nengaYear(NOW)).toBe(2027);
    expect(nengaYear(new Date("2027-01-01T00:00:00Z"))).toBe(2027);
    expect(nengaYear(new Date("2027-06-01T00:00:00Z"))).toBe(2027);
    expect(reiwaLabel(2027)).toBe("令和9年");
    expect(reiwaLabel(2019)).toBe("令和元年");
    expect(zodiacOf(2027)).toBe("未");
    expect(zodiacOf(2020)).toBe("子");
    expect(zodiacOf(2019)).toBe("亥");
  });

  it("adds a New Year card from the template", () => {
    const r = addCustomCard(defaultCardConfig(), "nenga", NOW);
    expect(r?.slug).toBe("nenga-2027");
    const card = r?.config.customCards[0];
    expect(card?.design).toBe("nenga");
    expect(card?.title).toBe("謹賀新年");
    expect(card?.body).toContain("令和9年 元旦");
    const v = validateCardConfig(r?.config);
    expect(v.ok).toBe(true);
  });

  it("keeps blank cards without a design key", () => {
    const r = addCustomCard(defaultCardConfig());
    expect(r?.config.customCards[0]).not.toHaveProperty("design");
  });

  it("validates the design field", () => {
    const bad = validateCardConfig({
      version: 1,
      customCards: [{ slug: "a", title: "t", design: "halloween" }],
    });
    expect(bad.ok).toBe(false);
    const note = validateCardConfig({
      version: 1,
      customCards: [{ slug: "a", title: "t", design: "note" }],
    });
    expect(note.ok && note.value.customCards[0]).not.toHaveProperty("design");
  });

  it("renders the nenga design through renderAnyCard", () => {
    const r = addCustomCard(defaultCardConfig(), "nenga", NOW);
    const config = r?.config ?? defaultCardConfig();
    const svg = renderAnyCard("nenga-2027", null, config) ?? "";
    expect(svg).toContain("nenga-sun");
    expect(svg).toContain("謹賀新年");
    const fixed = renderNengaSvg(config.customCards[0], config, { now: NOW });
    expect(fixed).toContain("HAPPY NEW YEAR 2027");
    expect(fixed).toContain("令和9年");
    expect(fixed).toContain(">未<");
  });
});

describe("nenga postcard layout", () => {
  it("is a portrait postcard", async () => {
    const { NENGA_SIZE, nengaTitleFontSize, nengaBodyLayout } =
      await import("../src/designs/nenga");
    expect(NENGA_SIZE.height).toBeGreaterThan(NENGA_SIZE.width);
    const r = addCustomCard(defaultCardConfig(), "nenga", NOW)!;
    const svg = renderNengaSvg(r.config.customCards[0], r.config, { now: NOW });
    expect(svg).toContain(`width="${NENGA_SIZE.width}"`);
    expect(svg).toContain(`height="${NENGA_SIZE.height}"`);
    expect(nengaTitleFontSize("謹賀新年")).toBe(46);
    expect(nengaTitleFontSize("あけましておめでとうございます")).toBeLessThan(46);
    expect(nengaBodyLayout({ body: "あ\n".repeat(40) }).clamped).toBe(true);
  });
});

it("does not draw links on the New Year card", () => {
  const r = addCustomCard(defaultCardConfig(), "nenga", NOW)!;
  const c = {
    ...r.config.customCards[0],
    links: [{ label: "Zenn", text: "zenn.dev/x", url: null }],
  };
  expect(renderNengaSvg(c, r.config, { now: NOW })).not.toContain("zenn.dev/x");
});

const base = () => addCustomCard(defaultCardConfig(), "nenga", NOW)!.config;

describe("nenga options", () => {
  it("validates and keeps only given options", () => {
    const c = base();
    c.customCards[0].nenga = {
      year: 2030,
      sender: "泡沫京水",
      greeting: "",
      sun: false,
      palette: "kon",
    };
    const v = validateCardConfig(c);
    expect(v.ok && v.value.customCards[0].nenga).toEqual({
      year: 2030,
      sender: "泡沫京水",
      greeting: "",
      sun: false,
      palette: "kon",
    });
    const bad = validateCardConfig({
      version: 1,
      customCards: [{ slug: "a", title: "t", nenga: { year: 1999, palette: "pink", x: 1 } }],
    });
    expect(bad.ok ? [] : bad.errors.join("\n")).toMatch(/year[\s\S]*palette|palette[\s\S]*year/);
    const empty = validateCardConfig({
      version: 1,
      customCards: [{ slug: "a", title: "t", nenga: {} }],
    });
    expect(empty.ok && empty.value.customCards[0]).not.toHaveProperty("nenga");
  });

  it("renders the options", () => {
    const c = base();
    const card = {
      ...c.customCards[0],
      nenga: {
        year: 2030,
        sender: "泡沫京水",
        greeting: "迎春",
        zodiac: false,
        sun: false,
        plum: false,
        dust: false,
        palette: "kon" as const,
      },
    };
    const svg = renderNengaSvg(card, c, { now: NOW });
    expect(svg).toContain("泡沫京水");
    expect(svg).toContain("迎春");
    expect(svg).toContain("2030 · 令和12年");
    expect(svg).not.toContain('nenga-seal">');
    expect(svg).not.toContain('class="nenga-sun"');
    expect(svg).not.toContain('class="nenga-plum"');
    expect(svg).not.toContain('class="nenga-dust"');
    expect(svg).toContain("#14234a");
    const def = renderNengaSvg(c.customCards[0], c, { now: NOW, login: "someone" });
    expect(def).toContain("@someone");
    expect(def).toContain("HAPPY NEW YEAR 2027");
    expect(def).not.toContain("#14234a");
  });

  it("patches options and drops defaults", async () => {
    const { patchOptions } = await import("../src/editor/PostcardFields");
    const patchNenga = patchOptions<NengaOptions>;
    expect(patchNenga(undefined, { sun: false })).toEqual({ sun: false });
    expect(patchNenga({ sun: false }, { sun: undefined })).toBeUndefined();
    expect(patchNenga({ year: 2030 }, { palette: "shiro" })).toEqual({
      year: 2030,
      palette: "shiro",
    });
  });
});

describe("nenga review fixes", () => {
  it("rejects years before Reiwa", () => {
    for (const year of [2000, 2018]) {
      const v = validateCardConfig({
        version: 1,
        customCards: [{ slug: "a", title: "t", design: "nenga", nenga: { year } }],
      });
      expect(v.ok).toBe(false);
    }
    const ok = validateCardConfig({
      version: 1,
      customCards: [{ slug: "a", title: "t", design: "nenga", nenga: { year: 2019 } }],
    });
    expect(ok.ok).toBe(true);
  });

  it("keeps the selected palette over the theme, and the accent over the palette", () => {
    const c = base();
    c.appearance.theme = "mono";
    const card = { ...c.customCards[0], nenga: { palette: "shiro" as const } };
    const svg = renderNengaSvg(card, c, { now: NOW });
    expect(svg.lastIndexOf("#fffdf7")).toBeGreaterThan(svg.lastIndexOf("--sky-1:#111111"));
    c.appearance.accent = "#00ff00";
    const withAccent = renderNengaSvg(card, c, { now: NOW });
    expect(withAccent.lastIndexOf("--accent:#00ff00")).toBeGreaterThan(
      withAccent.lastIndexOf("#fffdf7"),
    );
  });
});
