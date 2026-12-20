import { describe, expect, it } from "vite-plus/test";
import { renderCardSvg } from "../src/cards";
import { CARD_DATA_FIXTURE } from "../src/data/fixture";
import { formatCount, formatDateJst } from "../src/designs/sky";

describe("stats card (stats.svg)", () => {
  it("renders every stat with Utakata-UI components and an accessible title", () => {
    const svg = renderCardSvg("stats", CARD_DATA_FIXTURE);
    expect(svg).toContain('width="495" height="195"');
    for (const label of [
      "Total Stars",
      "Commits",
      "Pull Requests",
      "Issues",
      "Contributed to",
      "last year",
    ]) {
      expect(svg).toContain(label);
    }
    // 数値は <title> (スクリーンリーダー) にそのまま入る
    expect(svg).toMatch(
      /Total Stars: 123, Commits: 4,567, Pull Requests: 89, Issues: 34, Contributed to \(last year\): 12/,
    );
    expect(svg).toContain("Total contributions (all time): 3,210");
    expect(svg).toContain("Updated 2026-12-20 JST");
    expect(svg).toContain("ui-card");
    expect(svg).toContain("ui-badge");
    expect(svg).toContain("ui-separator");
    expect(svg).not.toMatch(/(src|href)="https?:/);
    expect(svg).not.toContain("<script");
  });

  it("rolls digits but keeps the final value as the static state", () => {
    const svg = renderCardSvg("stats", CARD_DATA_FIXTURE);
    // 4,567 の "7" の列は 0..7 の 8 個で、静止位置は -7 桁分
    expect(svg).toContain("--to:-8.75em");
    expect(svg).toContain("@keyframes st-roll{from{transform:translateY(0)}}");
    expect(svg).toContain("prefers-reduced-motion:reduce");
  });

  it("falls back without data", () => {
    const svg = renderCardSvg("stats", null);
    expect(svg).toContain("data not available yet");
    expect(svg).toContain("Awaiting first sync");
    expect(svg).not.toContain('class="roll"');
  });
});

describe("formatters", () => {
  it("formats counts", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(4567)).toBe("4,567");
    expect(formatCount(16_100)).toBe("16.1k");
    expect(formatCount(16_199)).toBe("16.1k");
    expect(formatCount(20_000)).toBe("20k");
    expect(formatCount(123_456)).toBe("123k");
    expect(formatCount(2_340_000)).toBe("2.3M");
  });
  it("formats dates in Asia/Tokyo", () => {
    expect(formatDateJst("2026-12-19T15:30:00Z")).toBe("2026-12-20");
    expect(formatDateJst("bad")).toBeNull();
    expect(formatDateJst(null)).toBeNull();
  });
});
