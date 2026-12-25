import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vite-plus/test";
import type { CardConfig, CustomCard } from "../src/config/schema";
import { LIMITS, defaultCardConfig, validateCardConfig } from "../src/config/schema";
import { CARD_DATA_FIXTURE } from "../src/data/fixture";
import {
  BODY_MAX_LINES,
  CUSTOM_HEIGHT,
  bodyLineCount,
  customLayout,
  renderCustomSvg,
  titleFontSize,
  wrappedLineCount,
} from "../src/designs/custom";
import { listCards, serveCard } from "../src/api/cards";
import { parseCardFile } from "../src/cards";
import {
  addCustomCard,
  readmeImgTag,
  removeCustomCard,
  slugProblem,
  slugify,
  uniqueSlug,
  updateCustomCard,
} from "../src/editor/custom";
import { sectionsFor } from "../src/editor/sections";
import { customCardSection } from "../src/editor/sections/CustomCardSection";

const card = (p: Partial<CustomCard> = {}): CustomCard => ({
  slug: "note",
  title: "メモ",
  body: "",
  links: [],
  appearance: {},
  ...p,
});

function withCards(cards: Array<CustomCard>): CardConfig {
  const c = defaultCardConfig();
  c.customCards = cards;
  const v = validateCardConfig(c);
  if (!v.ok) {
    throw new Error(v.errors.join("\n"));
  }
  return v.value;
}

const heightOf = (svg: string) => Number(/height="(\d+)"/.exec(svg)?.[1]);

describe("custom card design", () => {
  it("wraps Latin by words and CJK by characters", () => {
    expect(wrappedLineCount("short", 13.5, 447)).toBe(1);
    expect(wrappedLineCount("word ".repeat(40), 13.5, 447)).toBeGreaterThanOrEqual(3);
    // 全角 1em = 13.5px → 1 行 33 文字
    expect(wrappedLineCount("あ".repeat(33), 13.5, 447)).toBe(1);
    expect(wrappedLineCount("あ".repeat(34), 13.5, 447)).toBe(2);
    expect(wrappedLineCount("x".repeat(200), 13.5, 447)).toBeGreaterThan(2); // 長い語は途中で折る
    expect(bodyLineCount("a\nb\n\nc")).toBe(4);
    expect(bodyLineCount("  ")).toBe(0);
  });

  it("grows with content and stays within bounds", () => {
    const empty = customLayout(card());
    expect(empty.height).toBe(CUSTOM_HEIGHT.min);
    const some = customLayout(card({ body: "一行目\n二行目\n三行目" }));
    expect(some.bodyLines).toBe(3);
    const max = customLayout(
      card({
        body: "\n".repeat(LIMITS.customBody - 1) + "x",
        links: Array.from({ length: LIMITS.links }, (_, i) => ({
          label: `L${i}`,
          text: "t",
          url: null,
        })),
      }),
    );
    expect(max.bodyLines).toBe(BODY_MAX_LINES);
    expect(max.clamped).toBe(true);
    expect(max.height).toBeLessThanOrEqual(CUSTOM_HEIGHT.max);
    expect(max.height).toBeGreaterThan(some.height);
    expect(customLayout(card({ body: "あ".repeat(LIMITS.customBody) })).bodyLines).toBe(9);
  });

  it("renders title, body with breaks, links and footer; escapes everything", () => {
    const svg = renderCustomSvg(
      card({
        title: `<script>alert(1)</script>`,
        body: "line1\n<b>&</b>",
        links: [{ label: "Zenn", text: "zenn.dev/x\"'", url: null }],
      }),
      defaultCardConfig(),
      { login: "someone" },
    );
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).not.toContain("<script>");
    expect(svg).not.toContain("<b>");
    expect(svg).toContain("&lt;script&gt;");
    expect(svg).toContain("line1\n&lt;b&gt;&amp;&lt;/b&gt;");
    expect(svg).toContain("@someone");
    expect(svg).toContain("note.svg");
    expect(svg).toContain('width="495"');
  });

  it("omits the body when empty and applies the card's own appearance", () => {
    const svg = renderCustomSvg(card({ appearance: { accent: "#ff0000", speed: "slow" } }));
    expect(svg).not.toContain('class="note-body');
    expect(svg).toContain(".note{--accent:#ff0000}");
    expect(heightOf(svg)).toBe(CUSTOM_HEIGHT.min);
  });

  it("shrinks long titles", () => {
    expect(titleFontSize("Short")).toBe(22);
    expect(titleFontSize("あ".repeat(60))).toBe(16);
  });
});

describe("GET /cards/:name.svg with custom cards", () => {
  const config = withCards([card({ slug: "hello", title: "Hello" })]);
  const loaders = {
    loadData: vi.fn(async () => CARD_DATA_FIXTURE),
    loadCachedData: vi.fn(async () => null),
    loadConfig: async () => config,
  };

  it("parses builtin names and slugs only", () => {
    expect(parseCardFile("stats.svg")).toBe("stats");
    expect(parseCardFile("my-card-2.svg")).toBe("my-card-2");
    expect(parseCardFile("-bad.svg")).toBeNull();
    expect(parseCardFile("Bad.svg")).toBeNull();
    expect(parseCardFile(`${"a".repeat(33)}.svg`)).toBeNull();
    expect(parseCardFile("hello.png")).toBeNull();
  });

  it("200 for a saved custom card, 404 otherwise; builtins still work", async () => {
    const ok = await serveCard("hello.svg", loaders);
    expect(ok.status).toBe(200);
    expect(ok.headers.get("content-type")).toBe("image/svg+xml; charset=utf-8");
    expect(await ok.text()).toContain("Hello");
    expect(loaders.loadData).not.toHaveBeenCalled(); // カスタムは GitHub を取りに行かない
    expect((await serveCard("missing.svg", loaders)).status).toBe(404);
    expect((await serveCard("hello", loaders)).status).toBe(404);
    expect((await serveCard("stats.svg", loaders)).status).toBe(200);
  });

  it("deleting a card makes it 404", async () => {
    const after = removeCustomCard(config, 0);
    expect(
      (await serveCard("hello.svg", { ...loaders, loadConfig: async () => after })).status,
    ).toBe(404);
  });

  it("reserved names cannot be custom slugs", () => {
    const c = defaultCardConfig();
    c.customCards = [card({ slug: "stats" })];
    expect(validateCardConfig(c).ok).toBe(false);
  });
});

describe("GET /api/cards", () => {
  it("lists builtins then custom slugs, with a short cache", async () => {
    const res = await listCards(async () => withCards([card({ slug: "a" }), card({ slug: "b" })]));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("public, max-age=60, s-maxage=60");
    expect(await res.json()).toEqual({
      cards: ["card", "stats", "languages", "streak", "recent", "observation", "a", "b"],
    });
  });
});

describe("editor: custom cards", () => {
  it("slugify / uniqueSlug", () => {
    expect(slugify("Hello, World!")).toBe("hello-world");
    expect(slugify("新しいカード")).toBe("");
    expect(uniqueSlug([], "新しいカード")).toBe("card-1");
    expect(uniqueSlug([card({ slug: "card-1" })], "")).toBe("card-2");
    expect(uniqueSlug([], "Stats")).toBe("stats-1");
    expect(uniqueSlug([card({ slug: "hello" })], "Hello")).toBe("hello-1");
    expect(uniqueSlug([], "x".repeat(50)).length).toBeLessThanOrEqual(LIMITS.slug);
  });

  it("creates up to the limit with valid configs", () => {
    let c = defaultCardConfig();
    for (let i = 0; i < LIMITS.customCards; i++) {
      const r = addCustomCard(c);
      expect(r).not.toBeNull();
      c = r!.config;
    }
    expect(validateCardConfig(c).ok).toBe(true);
    expect(new Set(c.customCards.map((x) => x.slug)).size).toBe(LIMITS.customCards);
    expect(addCustomCard(c)).toBeNull();
  });

  it("validates renames", () => {
    const cards = [card({ slug: "a" }), card({ slug: "b" })];
    expect(slugProblem(cards, 0, "c")).toBeNull();
    expect(slugProblem(cards, 0, "a")).toBeNull();
    expect(slugProblem(cards, 0, "b")).toContain("別のカード");
    expect(slugProblem(cards, 0, "card")).toContain("組み込み");
    expect(slugProblem(cards, 0, "-x")).not.toBeNull();
    expect(slugProblem(cards, 0, "")).not.toBeNull();
    const renamed = updateCustomCard(withCards(cards), 0, { slug: "c" });
    expect(renamed.customCards.map((x) => x.slug)).toEqual(["c", "b"]);
    expect(removeCustomCard(renamed, 0).customCards.map((x) => x.slug)).toEqual(["b"]);
  });

  it("builds the README tag with an escaped alt", () => {
    expect(readmeImgTag("https://x.dev", { slug: "a", title: 'A "q" <b>' })).toBe(
      '<img src="https://x.dev/cards/a.svg" width="495" alt="A &#34;q&#34; &#60;b&#62;" />',
    );
  });

  it("shows the content section only for custom cards", () => {
    expect(sectionsFor({ kind: "custom", slug: "a" }).map((s) => s.id)).toContain("custom");
    expect(sectionsFor({ kind: "builtin", name: "card" }).map((s) => s.id)).not.toContain("custom");
    const config = withCards([card({ slug: "a", title: "T", body: "本文" })]);
    const Section = customCardSection.Component;
    const html = renderToStaticMarkup(
      <Section
        config={config}
        onChange={() => {}}
        errors={new Map()}
        card={{ kind: "custom", slug: "a" }}
      />,
    );
    expect(html).toContain("2/280");
    expect(html).toContain("/cards/a.svg");
    expect(html).toContain("削除");
  });
});
