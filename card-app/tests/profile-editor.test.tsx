import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { renderCardSvg } from "../src/cards";
import type { CardConfig } from "../src/config/schema";
import { LIMITS, defaultCardConfig, validateCardConfig } from "../src/config/schema";
import { CARD_DATA_FIXTURE } from "../src/data/fixture";
import { badgeMaxWidth, estimateEm, jobFontSize, nameFontSize } from "../src/designs/profile";
import { jaMessage } from "../src/editor/fields";
import { EDITOR_SECTIONS, sectionsFor } from "../src/editor/sections";
import { newLink, profileSection, stackAddProblem } from "../src/editor/sections/ProfileSection";
import { charCount, groupErrors, moveItem, removeAt, replaceAt } from "../src/editor/state";

function withProfile(profile: Partial<CardConfig["profile"]>): CardConfig {
  const c = defaultCardConfig();
  c.profile = { ...c.profile, ...profile };
  const v = validateCardConfig(c);
  if (!v.ok) {
    throw new Error(v.errors.join("\n"));
  }
  return v.value;
}

const count = (s: string, re: RegExp) => s.match(re)?.length ?? 0;
/** SVG のうち CSS を除いたマークアップ部分。 */
const body = (svg: string) => svg.slice(svg.indexOf("<foreignObject"));
/** aria-label を持つ要素の開きタグ。 */
const tagWith = (html: string, label: string) =>
  new RegExp(`<[^<>]*aria-label="${label}"[^<>]*>`).exec(html)?.[0] ?? "";

describe("list helpers", () => {
  it("moves, replaces and removes without mutating", () => {
    const a = ["a", "b", "c"];
    expect(moveItem(a, 0, 1)).toEqual(["b", "a", "c"]);
    expect(moveItem(a, 2, -1)).toEqual(["a", "c", "b"]);
    expect(moveItem(a, 0, -1)).toEqual(a);
    expect(moveItem(a, 2, 1)).toEqual(a);
    expect(replaceAt(a, 1, "x")).toEqual(["a", "x", "c"]);
    expect(removeAt(a, 0)).toEqual(["b", "c"]);
    expect(a).toEqual(["a", "b", "c"]);
  });

  it("counts characters like the validator (surrogate pairs = 1)", () => {
    expect(charCount("𠮷野家")).toBe(3);
    expect(charCount("日本語")).toBe(3);
  });
});

describe("profile section helpers", () => {
  it("rejects empty, duplicate, too long and over-limit stack items", () => {
    expect(stackAddProblem(["Rust"], "  ")).toBe("");
    expect(stackAddProblem(["Rust"], "Rust")).toContain("もうあります");
    expect(stackAddProblem([], "x".repeat(LIMITS.stackItem + 1))).toContain("文字以内");
    expect(stackAddProblem(["1", "2", "3", "4", "5", "6"], "Go")).toContain("6 個まで");
    expect(stackAddProblem(["Rust"], " Go ")).toBeNull();
  });

  it("creates a new link whose label does not collide", () => {
    const l = newLink([{ label: "Link 2", text: "a", url: null }]);
    expect(l.label).toBe("Link 3");
    expect(
      validateCardConfig(withProfile({ links: [newLink([]), newLink([newLink([])])] })).ok,
    ).toBe(true);
  });

  it("translates validator messages to Japanese", () => {
    expect(jaMessage("must be at most 40 characters")).toBe("40 文字以内にしてください");
    expect(jaMessage('duplicate value "Rust"')).toBe("「Rust」が重複しています");
    expect(jaMessage("must use https")).toContain("https://");
    expect(jaMessage("something else")).toBe("something else");
  });

  it("is registered first and only for the card", () => {
    expect(EDITOR_SECTIONS[0]).toBe(profileSection);
    expect(sectionsFor({ kind: "builtin", name: "card" }).map((s) => s.id)).toContain("profile");
    expect(sectionsFor({ kind: "builtin", name: "stats" }).map((s) => s.id)).not.toContain(
      "profile",
    );
  });

  it("renders labelled controls, counters and inline errors by path", () => {
    const config = withProfile({});
    config.profile.links[0].url = "http://insecure.example";
    const errors = groupErrors([
      "$.profile.links[0].url: must use https",
      "$.profile.title: must be at most 60 characters",
    ]);
    const Section = profileSection.Component;
    const html = renderToStaticMarkup(
      <Section
        config={config}
        onChange={() => {}}
        errors={errors}
        card={{ kind: "builtin", name: "card" }}
      />,
    );
    for (const text of [
      "GitHub のログイン名を名前に使う",
      "肩書き",
      "21/60",
      "スタック 1「TypeScript」を上へ",
      "スタック 3「WebAssembly」を削除",
      "リンク 1 の</span>URL (任意)",
      "https:// で始まる URL にしてください",
      "60 文字以内にしてください",
      "リンクを追加",
    ]) {
      expect(html).toContain(text);
    }
    // 先頭の「上へ」と末尾の「下へ」は押せない
    expect(tagWith(html, "スタック 1「TypeScript」を上へ")).toContain("disabled");
    expect(tagWith(html, "スタック 1「TypeScript」を下へ")).not.toContain("disabled");
    expect(tagWith(html, "スタック 3「WebAssembly」を下へ")).toContain("disabled");
  });

  it("disables adding at the limits", () => {
    const config = withProfile({
      stack: ["a", "b", "c", "d", "e", "f"],
      links: [1, 2, 3, 4].map((n) => ({ label: `L${n}`, text: "t", url: null })),
    });
    const Section = profileSection.Component;
    const html = renderToStaticMarkup(
      <Section
        config={config}
        onChange={() => {}}
        errors={new Map()}
        card={{ kind: "builtin", name: "card" }}
      />,
    );
    expect(html).toContain("リンクは 4 個まで");
    expect(html).toContain("6 個まで追加済み");
  });
});

describe("profile card with edited text (#23)", () => {
  it("shrinks long names and keeps the default size for short ones", () => {
    expect(nameFontSize("UtakataKyosui")).toBe(26);
    expect(nameFontSize("W".repeat(LIMITS.name))).toBe(17);
    expect(nameFontSize("泡沫京水")).toBe(26);
    expect(nameFontSize("泡沫京水のプロフィールカードです")).toBeLessThan(26);
    expect(estimateEm("日本")).toBe(2);
    const svg = renderCardSvg("card", CARD_DATA_FIXTURE, withProfile({ name: "W".repeat(40) }));
    expect(svg).toContain("font-size:17px");
  });

  it("shrinks long job titles down to 14px and keeps 20px for the default", () => {
    expect(jobFontSize("Web Frontend Engineer")).toBe(20);
    expect(jobFontSize("Webフロントエンドエンジニア")).toBe(20);
    expect(jobFontSize("W".repeat(LIMITS.title))).toBe(14);
    const svg = renderCardSvg(
      "card",
      CARD_DATA_FIXTURE,
      withProfile({ title: "W".repeat(LIMITS.title) }),
    );
    expect(svg).toContain("font-size:14px");
  });

  it("caps badge widths only when the stack does not fit on one line", () => {
    expect(badgeMaxWidth(["TypeScript", "Rust", "WebAssembly"])).toBeNull();
    const cap = badgeMaxWidth(["TypeScript", "Rust", "WebAssembly", "React", "Cloudflare", "Hono"]);
    expect(cap).toBeGreaterThan(50);
    // 短いバッジ (Rust) は削らない
    expect(cap).toBeGreaterThan(estimateEm("Rust") * 12 + 16);
    const longCap = badgeMaxWidth(Array.from({ length: 6 }, (_, i) => `${i}${"W".repeat(23)}`));
    expect(longCap).not.toBeNull();
    expect((longCap ?? 0) * 6 + 4 * 5).toBeLessThanOrEqual(495 - 48 - 84 - 18 - 10);
  });

  it("does not inline a font size for the default name (output unchanged)", () => {
    expect(body(renderCardSvg("card", CARD_DATA_FIXTURE))).not.toMatch(/style="[^"]*font-size/);
  });

  it("keeps one-line text with ellipsis styles", () => {
    const svg = renderCardSvg("card", CARD_DATA_FIXTURE);
    expect(svg).toMatch(
      /\.biz \.ui-card__title,\.biz \.ui-card__description\{white-space:nowrap;overflow:hidden;text-overflow:ellipsis/,
    );
    expect(svg).toMatch(/\.stack\{flex-wrap:nowrap;overflow:hidden\}/);
  });

  it.each([0, 1, 2, 3, 4])("renders %i links", (n) => {
    const links = Array.from({ length: n }, (_, i) => ({
      label: `L${i}`,
      text: `text-${i}`,
      url: null,
    }));
    const svg = body(renderCardSvg("card", CARD_DATA_FIXTURE, withProfile({ links })));
    expect(count(svg, /<dt>/g)).toBe(n);
    expect(svg.includes("ui-separator")).toBe(n > 0);
    expect(svg.includes('class="links dense')).toBe(n >= 4);
  });

  it.each([0, 1, 4, 5, 6])("renders %i stack badges", (n) => {
    const stack = Array.from({ length: n }, (_, i) => `S${i}`);
    const svg = body(renderCardSvg("card", CARD_DATA_FIXTURE, withProfile({ stack })));
    expect(count(svg, /ui-badge--outline/g)).toBe(n);
    expect(svg.includes('class="stack')).toBe(n > 0);
    expect(svg.includes('class="stack many"')).toBe(n > 4);
  });

  it("omits the title line when empty and renders Japanese text escaped as-is", () => {
    const svg = renderCardSvg(
      "card",
      CARD_DATA_FIXTURE,
      withProfile({
        name: "泡沫京水",
        title: "",
        stack: ["型安全", "ラスト"],
        links: [{ label: "作品集", text: "うたかたの作品 <&>", url: null }],
      }),
    );
    expect(body(svg)).not.toContain("ui-card__description");
    for (const t of ["泡沫京水", "型安全", "ラスト", "作品集", "うたかたの作品 &lt;&amp;&gt;"]) {
      expect(svg).toContain(t);
    }
  });
});
