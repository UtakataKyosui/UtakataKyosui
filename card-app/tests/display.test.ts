import { describe, expect, it } from "vite-plus/test";
import { renderCardSvg } from "../src/cards";
import type { CardConfig } from "../src/config/schema";
import { STAT_KEYS, defaultCardConfig } from "../src/config/schema";
import type { CardData } from "../src/data/types";
import { CARD_DATA_FIXTURE } from "../src/data/fixture";
import { selectLanguages } from "../src/designs/languages";

const RAW: Array<[string, string | null, number]> = [
  ["TypeScript", "#3178c6", 400],
  ["Rust", "#dea584", 220],
  ["HTML", "#e34c26", 120],
  ["Python", "#3572A5", 80],
  ["Go", "#00ADD8", 60],
  ["CSS", "#663399", 40],
  ["Jupyter Notebook", "#DA5B0B", 30],
  ["Shell", "#89e051", 20],
  ["Other", null, 30],
];
const LANGS = RAW.map(([name, color, size]) => ({ name, color, size, percent: size / 10 }));
const DATA: CardData = { ...CARD_DATA_FIXTURE, languages: LANGS };

function cfg(f: (c: CardConfig) => void): CardConfig {
  const c = defaultCardConfig();
  f(c);
  return c;
}
const body = (svg: string) => svg.slice(svg.indexOf("<foreignObject"));
const count = (s: string, re: RegExp) => s.match(re)?.length ?? 0;

describe("selectLanguages", () => {
  it("returns stored shares unchanged when nothing is hidden", () => {
    expect(selectLanguages(LANGS, { maxItems: 9, exclude: [] })).toEqual(LANGS);
  });

  it("re-normalizes over the remaining languages after exclusion (case-insensitive)", () => {
    const out = selectLanguages(LANGS, { maxItems: 9, exclude: ["html", "JUPYTER notebook"] });
    expect(out.map((l) => l.name)).not.toContain("HTML");
    expect(out.find((l) => l.name === "TypeScript")?.percent).toBe(47.1);
    expect(out.reduce((s, l) => s + l.percent, 0)).toBeCloseTo(100, 0);
  });

  it("folds languages beyond maxItems into Other so the total stays 100%", () => {
    const out = selectLanguages(LANGS, { maxItems: 4, exclude: [] });
    expect(out.map((l) => l.name)).toEqual(["TypeScript", "Rust", "HTML", "Other"]);
    expect(out[3]?.percent).toBe(26);
    expect(out.reduce((s, l) => s + l.percent, 0)).toBeCloseTo(100, 5);
  });

  it("maxItems 1 / hidden Other show only named languages with their real share", () => {
    expect(selectLanguages(LANGS, { maxItems: 1, exclude: [] })).toEqual([
      { ...LANGS[0], percent: 40 },
    ]);
    const out = selectLanguages(LANGS, { maxItems: 3, exclude: ["Other"] });
    expect(out.map((l) => l.name)).toEqual(["TypeScript", "Rust", "HTML"]);
    expect(out[0]?.percent).toBe(41.2);
  });

  it("is empty when everything is excluded", () => {
    expect(selectLanguages(LANGS, { maxItems: 9, exclude: LANGS.map((l) => l.name) })).toEqual([]);
  });
});

describe("stats card with 0–5 items", () => {
  it.each([0, 1, 2, 3, 4, 5])("%i items: renders exactly those rows, in order", (n) => {
    const items = [...STAT_KEYS].slice(0, n).reverse();
    const svg = renderCardSvg(
      "stats",
      DATA,
      cfg((c) => (c.display.stats.items = items)),
    );
    const b = body(svg);
    expect(count(b, /class="row /g)).toBe(n);
    expect(b.includes('class="rows"')).toBe(n > 0);
    expect(svg).toContain('width="495" height="195"');
    expect(svg).toContain("contributions");
    if (n >= 2) {
      // 並び順どおり
      const labels = ["Total Stars", "Commits", "Pull Requests", "Issues"].slice(0, n).reverse();
      const pos = labels.map((l) => b.indexOf(l));
      expect([...pos].sort((a, z) => a - z)).toEqual(pos);
    }
  });
});

describe("languages card with 1–9 items", () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9])("maxItems %i", (n) => {
    const svg = renderCardSvg(
      "languages",
      DATA,
      cfg((c) => (c.display.languages.maxItems = n)),
    );
    const b = body(svg);
    expect(count(b, /class="seg/g)).toBe(n);
    expect(count(b, /class="item/g)).toBe(n);
    expect(b).toContain(`--rows:${Math.ceil(n / (n <= 2 ? 1 : 2))}`);
    // 1 件だけのときは残りをバーの空きにする
    expect(b.includes('class="gap"')).toBe(n === 1);
  });

  it("shows a distinct empty state when all languages are hidden", () => {
    const svg = renderCardSvg(
      "languages",
      DATA,
      cfg((c) => (c.display.languages.exclude = LANGS.map((l) => l.name))),
    );
    expect(svg).toContain("All languages are hidden");
    expect(svg).toContain("(all languages are hidden)");
    expect(count(body(svg), /class="seg/g)).toBe(0);
  });
});

describe("streak showTotal", () => {
  it("drops the total column and re-balances to 2 columns", () => {
    const svg = renderCardSvg(
      "streak",
      DATA,
      cfg((c) => (c.display.streak.showTotal = false)),
    );
    const b = body(svg);
    expect(b).not.toContain("Total Contributions");
    expect(svg).not.toContain("Total contributions (all time)");
    expect(b).toContain("Current Streak");
    expect(b).toContain("Longest Streak");
    expect(svg).toContain("grid-template-columns:1fr 1fr");
  });

  it("keeps 3 columns by default", () => {
    const svg = renderCardSvg("streak", DATA);
    expect(body(svg)).toContain("Total Contributions");
    expect(svg).not.toContain("grid-template-columns:1fr 1fr");
  });
});
