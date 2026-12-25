import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { renderCardSvg } from "../src/cards";
import type { CardConfig } from "../src/config/schema";
import { defaultCardConfig } from "../src/config/schema";
import { CARD_DATA_FIXTURE } from "../src/data/fixture";
import type { CardData } from "../src/data/types";
import { formatSpan } from "../src/designs/observation";
import { sectionsFor } from "../src/editor/sections";

const render = (patch: Partial<CardData> = {}, edit?: (c: CardConfig) => void) => {
  const config = defaultCardConfig();
  edit?.(config);
  return renderCardSvg("observation", { ...CARD_DATA_FIXTURE, ...patch }, config);
};

const languages = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    name: `Lang${i}`,
    color: "#3178c6",
    size: 100 - i,
    percent: 100 / n,
  }));

describe("formatSpan", () => {
  it("omits the year of the end date within one year", () => {
    expect(formatSpan("2026-10-11", "2026-12-20")).toBe("2026/10/11 〜 12/20");
    expect(formatSpan("2025-12-30", "2026-01-02")).toBe("2025/12/30 〜 2026/01/02");
    expect(formatSpan("2026-12-20", "2026-12-20")).toBe("2026/12/20");
    expect(formatSpan(null, "2026-12-20")).toBeNull();
  });
});

describe("observation card (observation.svg)", () => {
  it("labels every number with its period and explains the language share", () => {
    const svg = render();
    for (const text of [
      "これまでの貢献",
      "3,210",
      "2020/04/01 から",
      "いまの継続",
      "2026/12/15 から",
      "最長の継続",
      "2025/01/01 〜 02/11",
      "公開リポジトリのコード量（バイト）",
      "TypeScript",
      "60.0%",
    ]) {
      expect(svg).toContain(text);
    }
  });

  it("shows zero streaks and missing values without a period", () => {
    const svg = render({
      streak: {
        current: 0,
        currentStart: null,
        longest: 0,
        longestStart: null,
        longestEnd: null,
        totalContributions: 0,
      },
    });
    expect(svg).toContain('<dd>0<span class="unit">日</span></dd><dd class="range">—</dd>');
    expect(svg).toContain('<dd>0<span class="unit">件</span></dd>');
  });

  it("shares the streak and language settings with the single cards", () => {
    const svg = render({}, (c) => {
      c.display.streak.showTotal = false;
      c.display.languages.exclude = ["TypeScript"];
    });
    expect(svg).not.toContain("これまでの貢献");
    expect(svg).not.toContain("TypeScript");
  });

  it("shows at most 6 languages and folds the rest into Other", () => {
    const svg = render({ languages: languages(9) });
    expect(svg.match(/<li class="item/g)).toHaveLength(6);
    expect(svg).toContain(">Other<");
  });

  it("tells apart: no data yet, no languages, all languages hidden", () => {
    expect(renderCardSvg("observation", null)).toContain("まだ取得していません");
    expect(render({ languages: [] })).toContain("言語のデータがありません");
    const hidden = render({}, (c) => {
      c.display.languages.exclude = CARD_DATA_FIXTURE.languages.map((l) => l.name);
    });
    expect(hidden).toContain("表示する言語がありません");
  });

  it("escapes long language names", () => {
    const svg = render({
      languages: [{ name: `<b>${"x".repeat(60)}`, color: null, size: 1, percent: 100 }],
    });
    expect(svg).not.toContain("<b>x");
    expect(svg).toContain("&lt;b&gt;x");
  });
});

it("the editor offers the shared streak and language fields for this card", () => {
  const card = { kind: "builtin", name: "observation" } as const;
  const section = sectionsFor(card).find((s) => s.id === "display");
  const Section = section!.Component;
  const html = renderToStaticMarkup(
    <Section config={defaultCardConfig()} onChange={() => {}} errors={new Map()} card={card} />,
  );
  expect(html).toContain("その 2 枚も変わります");
  expect(html).toContain("ストリークカードの項目");
  expect(html).toContain("言語カードの項目");
});
