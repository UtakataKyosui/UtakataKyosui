import { describe, expect, it } from "vite-plus/test";
import { computeLanguages, computeStreak, tokyoDate } from "../src/data/compute";

const d = (date: string, count: number) => ({ date, count });

describe("tokyoDate", () => {
  it("uses Asia/Tokyo", () => {
    expect(tokyoDate(new Date("2026-12-19T15:30:00Z"))).toBe("2026-12-20");
    expect(tokyoDate(new Date("2026-12-19T14:59:00Z"))).toBe("2026-12-19");
  });
});

describe("computeStreak", () => {
  it("counts current streak including today", () => {
    const r = computeStreak(
      [d("2026-12-17", 0), d("2026-12-18", 1), d("2026-12-19", 2), d("2026-12-20", 1)],
      "2026-12-20",
    );
    expect(r.current).toBe(3);
    expect(r.currentStart).toBe("2026-12-18");
    expect(r.totalContributions).toBe(4);
  });
  it("today with 0 does not break the streak yet", () => {
    const r = computeStreak(
      [d("2026-12-18", 1), d("2026-12-19", 2), d("2026-12-20", 0)],
      "2026-12-20",
    );
    expect(r.current).toBe(2);
  });
  it("yesterday 0 breaks the streak", () => {
    const r = computeStreak(
      [d("2026-12-18", 1), d("2026-12-19", 0), d("2026-12-20", 0)],
      "2026-12-20",
    );
    expect(r.current).toBe(0);
    expect(r.currentStart).toBeNull();
  });
  it("finds longest streak across year boundary and dedupes overlapping days", () => {
    const r = computeStreak(
      [
        d("2025-12-30", 1),
        d("2025-12-31", 1),
        d("2026-01-01", 1),
        d("2026-01-01", 1),
        d("2026-01-02", 0),
        d("2026-01-03", 1),
      ],
      "2026-01-05",
    );
    expect(r.longest).toBe(3);
    expect(r.longestStart).toBe("2025-12-30");
    expect(r.longestEnd).toBe("2026-01-01");
    expect(r.current).toBe(0);
  });
  it("ignores future days and handles empty", () => {
    expect(computeStreak([d("2026-12-21", 5)], "2026-12-20").longest).toBe(0);
    expect(computeStreak([], "2026-12-20").current).toBe(0);
  });
});

describe("computeLanguages", () => {
  it("merges, sorts, keeps top N and groups the rest", () => {
    const r = computeLanguages(
      [
        { name: "TS", color: "#1", size: 50 },
        { name: "Rust", color: "#2", size: 30 },
        { name: "TS", color: "#1", size: 10 },
        { name: "Go", color: null, size: 6 },
        { name: "C", color: null, size: 4 },
      ],
      2,
    );
    expect(r.map((l) => [l.name, l.percent])).toEqual([
      ["TS", 60],
      ["Rust", 30],
      ["Other", 10],
    ]);
  });
  it("returns [] for no data", () => {
    expect(computeLanguages([])).toEqual([]);
  });
});
