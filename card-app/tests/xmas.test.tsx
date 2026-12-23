import { describe, expect, it } from "vite-plus/test";
import { renderAnyCard } from "../src/cards";
import { defaultCardConfig, validateCardConfig } from "../src/config/schema";
import {
  XMAS_SIZE,
  renderXmasSvg,
  xmasBodyLayout,
  xmasTitleFontSize,
  xmasYear,
} from "../src/designs/xmas";
import { addCustomCard, readmeImgTag } from "../src/editor/custom";
import { galleryItems } from "../src/home/gallery";

const NOW = new Date("2026-12-23T00:00:00Z");
const base = () => addCustomCard(defaultCardConfig(), "xmas", NOW)!.config;

const check = (xmas: unknown) =>
  validateCardConfig({
    version: 1,
    customCards: [{ slug: "a", title: "t", design: "xmas", xmas }],
  });

describe("Christmas card", () => {
  it("is created from the template and validates", () => {
    const c = base();
    expect(c.customCards[0]).toMatchObject({
      slug: "xmas-2026",
      design: "xmas",
      title: "Merry Christmas",
    });
    expect(validateCardConfig(c)).toMatchObject({ ok: true, value: c });
    expect(xmasYear(new Date("2027-01-03T00:00:00Z"))).toBe(2026);
  });

  it("is a portrait postcard drawn without links", () => {
    const c = base();
    const card = {
      ...c.customCards[0],
      links: [{ label: "Zenn", text: "zenn.dev/x", url: null }],
    };
    const svg = renderXmasSvg(card, c, { now: NOW, login: "someone" });
    expect(svg).toContain(`width="${XMAS_SIZE.width}" height="${XMAS_SIZE.height}"`);
    expect(XMAS_SIZE.height).toBeGreaterThan(XMAS_SIZE.width);
    expect(svg).toContain("DECEMBER 25, 2026");
    expect(svg).toContain("@someone");
    expect(svg).toContain('class="xmas-tree"');
    expect(svg).not.toContain("zenn.dev/x");
    expect(renderAnyCard("xmas-2026", null, c)).toContain("Merry Christmas");
    expect(readmeImgTag("https://x.dev", card)).toContain('width="360"');
    expect(galleryItems(c).at(-1)).toMatchObject({ kind: "クリスマス", width: 360 });
  });

  it("applies the options", () => {
    const c = base();
    c.appearance.theme = "mono";
    c.customCards[0].xmas = {
      year: 2030,
      sender: "泡沫京水",
      greeting: "",
      tree: false,
      lights: false,
      snow: false,
      palette: "night",
    };
    expect(validateCardConfig(c)).toMatchObject({ ok: true, value: c });
    const svg = renderXmasSvg(c.customCards[0], c, { now: NOW });
    expect(svg).toContain("泡沫京水");
    expect(svg).toContain("<span>2030</span>");
    expect(svg).not.toContain("DECEMBER 25");
    expect(svg).not.toMatch(/class="xmas-(tree|lights|snow)"/);
    expect(svg.lastIndexOf("--sky-1:#182a55")).toBeGreaterThan(svg.lastIndexOf("--sky-1:#111111"));
  });

  it("rejects bad options and drops an empty object", () => {
    for (const bad of [{ year: 1999 }, { palette: "pink" }, { snow: 1 }, { x: 1 }]) {
      expect(check(bad).ok).toBe(false);
    }
    const empty = check({});
    expect(empty.ok && empty.value.customCards[0]).not.toHaveProperty("xmas");
  });

  it("shrinks long titles and clamps long bodies", () => {
    expect(xmasTitleFontSize("Merry Christmas")).toBeGreaterThan(30);
    expect(xmasTitleFontSize("メ".repeat(60))).toBeLessThan(20);
    expect(xmasBodyLayout({ body: "あ\n".repeat(40) }).clamped).toBe(true);
    expect(xmasBodyLayout(base().customCards[0]).clamped).toBe(false);
  });
});
