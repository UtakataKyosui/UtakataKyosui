import { describe, expect, it } from "vite-plus/test";
import { renderCardSvg } from "../src/cards";
import { CARD_DATA_FIXTURE } from "../src/data/fixture";
import { formatPercent, luminance } from "../src/designs/languages";

describe("languages card (languages.svg)", () => {
  it("renders bar segments and a legend with linguist colors", () => {
    const svg = renderCardSvg("languages", CARD_DATA_FIXTURE);
    expect(svg).toContain('width="495" height="195"');
    expect(svg).toContain("GitHub · Languages");
    for (const t of ["TypeScript", "Rust", "Other", "60.0%", "25.0%", "15.0%"]) {
      expect(svg).toContain(t);
    }
    expect(svg).toContain("--c:#3178c6");
    expect(svg.match(/class="seg/g)).toHaveLength(3);
    expect(svg).toMatch(/TypeScript: 60\.0%, Rust: 25\.0%, Other: 15\.0%/);
    expect(svg).toContain("Updated 2026-12-20 JST");
    expect(svg).toContain("ui-card");
    expect(svg).toContain("ui-separator");
    expect(svg).not.toContain("<script");
  });

  it("outlines very dark colors and caps at 9 entries", () => {
    const languages = Array.from({ length: 12 }, (_, i) => ({
      name: `L${i}`,
      color: i === 0 ? "#000000" : "#3178c6",
      size: 12 - i,
      percent: 12 - i,
    }));
    const svg = renderCardSvg("languages", { ...CARD_DATA_FIXTURE, languages });
    expect(svg).toContain('class="seg dk');
    expect(svg.match(/class="seg/g)).toHaveLength(9);
    expect(svg).not.toContain(">L9<");
  });

  it("falls back without data", () => {
    const svg = renderCardSvg("languages", null);
    expect(svg).toContain("data not available yet");
    expect(svg).toContain("Awaiting first sync");
  });

  it("helpers", () => {
    expect(formatPercent(33.333)).toBe("33.3%");
    expect(luminance("#000")).toBe(0);
    expect(luminance("#ffffff")).toBeCloseTo(1);
    expect(luminance(null)).toBeNull();
  });
});
