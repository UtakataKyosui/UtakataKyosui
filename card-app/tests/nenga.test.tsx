import { describe, expect, it } from "vite-plus/test";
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
      customCards: [{ slug: "a", title: "t", design: "xmas" }],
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
