import { describe, expect, it } from "vite-plus/test";
import { renderCardSvg } from "../src/cards";
import { CARD_DATA_FIXTURE } from "../src/data/fixture";
import { formatRange, ringPercent } from "../src/designs/streak";

describe("streak card (streak.svg)", () => {
  it("renders total / current (ring) / longest with ranges", () => {
    const svg = renderCardSvg("streak", CARD_DATA_FIXTURE);
    expect(svg).toContain('width="495" height="195"');
    expect(svg).toContain("GitHub · Streak");
    for (const t of ["Total Contributions", "all time", "Current Streak", "Longest Streak"]) {
      expect(svg).toContain(t);
    }
    expect(svg).toContain("3,210");
    expect(svg).toContain("Apr 1, 2020 – Present");
    expect(svg).toContain("Dec 15 – Dec 20, 2026");
    expect(svg).toContain("Jan 1 – Feb 11, 2025");
    // 5 / 42 → 12% 描かれたリング
    expect(svg).toContain('class="arc"');
    expect(svg).toContain("--off:88");
    // foreignObject 内の <svg> は xmlns が必要
    expect(
      svg.match(/<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g)?.length,
    ).toBeGreaterThanOrEqual(3);
    expect(svg).toMatch(/Current streak: 5 days, Dec 15 – Dec 20, 2026\. Longest streak: 42 days/);
    expect(svg).toContain("ui-card");
    expect(svg).toContain("ui-badge");
    expect(svg).toContain("ui-separator");
    expect(svg).not.toMatch(/(src|href)="https?:/);
    expect(svg).not.toContain("<script");
  });

  it("handles a zero current streak", () => {
    const streak = { ...CARD_DATA_FIXTURE.streak, current: 0, currentStart: null };
    const svg = renderCardSvg("streak", { ...CARD_DATA_FIXTURE, streak });
    expect(svg).not.toContain('class="arc"');
    expect(svg).toContain("Start one today");
    expect(svg).toContain("flame off");
    expect(svg).toContain("Current streak: 0 days.");
  });

  it("falls back without data", () => {
    const svg = renderCardSvg("streak", null);
    expect(svg).toContain("data not available yet");
    expect(svg).toContain("Awaiting first sync");
  });

  it("helpers", () => {
    expect(formatRange("2024-12-30", "2025-01-05")).toBe("Dec 30, 2024 – Jan 5, 2025");
    expect(formatRange("2025-03-03", "2025-03-03")).toBe("Mar 3, 2025");
    expect(formatRange(null, "2025-03-03")).toBeNull();
    expect(ringPercent(0, 10)).toBe(0);
    expect(ringPercent(1, 1000)).toBe(4);
    expect(ringPercent(50, 20)).toBe(100);
  });
});
