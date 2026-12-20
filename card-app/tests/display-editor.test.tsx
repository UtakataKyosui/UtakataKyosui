import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { LIMITS, defaultCardConfig } from "../src/config/schema";
import type { EditorCard } from "../src/editor/sections";
import { sectionsFor } from "../src/editor/sections";
import {
  displaySection,
  excludeAddProblem,
  toggleStat,
} from "../src/editor/sections/DisplaySection";

const builtin = (name: "card" | "stats" | "languages" | "streak"): EditorCard => ({
  kind: "builtin",
  name,
});

function render(card: EditorCard, config = defaultCardConfig(), languageNames: Array<string> = []) {
  const Section = displaySection.Component;
  return renderToStaticMarkup(
    <Section
      config={config}
      onChange={() => {}}
      errors={new Map()}
      card={card}
      languageNames={languageNames}
    />,
  );
}

describe("display section", () => {
  it("applies to stats / languages / streak only", () => {
    expect(sectionsFor(builtin("card")).map((s) => s.id)).not.toContain("display");
    expect(sectionsFor({ kind: "custom", slug: "x" }).map((s) => s.id)).not.toContain("display");
    for (const n of ["stats", "languages", "streak"] as const) {
      expect(sectionsFor(builtin(n)).map((s) => s.id)).toContain("display");
    }
  });

  it("shows only the subsection of the selected card", () => {
    const stats = render(builtin("stats"));
    expect(stats).toContain("統計カードの項目");
    expect(stats).not.toContain("言語カードの項目");
    expect(stats).not.toContain("ストリークカードの項目");
    expect(render(builtin("languages"))).toContain("言語カードの項目");
    expect(render(builtin("streak"))).toContain("総コントリビューション");
  });

  it("stats: checked items in order with reorder buttons (no delete), unchecked below", () => {
    const c = defaultCardConfig();
    c.display.stats.items = ["prs", "stars"];
    const html = render(builtin("stats"), c);
    expect(html.indexOf("Pull Requests")).toBeLessThan(html.indexOf("Total Stars"));
    expect(html.indexOf("Total Stars")).toBeLessThan(html.indexOf("Commits"));
    expect(html).toContain("を上へ");
    expect(html).not.toContain("を削除");
  });

  it("stats: the last item cannot be unchecked", () => {
    expect(toggleStat(["stars"], "stars", false)).toEqual(["stars"]);
    expect(toggleStat(["stars", "prs"], "stars", false)).toEqual(["prs"]);
    expect(toggleStat(["stars"], "issues", true)).toEqual(["stars", "issues"]);
    const c = defaultCardConfig();
    c.display.stats.items = ["stars"];
    expect(render(builtin("stats"), c)).toContain("最後の 1 項目は外せません");
  });

  it("languages: suggests data languages that are not excluded yet", () => {
    const c = defaultCardConfig();
    c.display.languages.exclude = ["html"];
    const html = render(builtin("languages"), c, ["TypeScript", "HTML", "Rust"]);
    expect(html).toContain("「TypeScript」を除外する");
    expect(html).not.toContain("「HTML」を除外する");
    expect(html).toContain("「html」の除外をやめる");
  });

  it("languages: validates names to exclude", () => {
    expect(excludeAddProblem([], " ")).toBe("");
    expect(excludeAddProblem(["HTML"], "html")).toContain("もう除外");
    expect(excludeAddProblem([], "x".repeat(LIMITS.excludeItem + 1))).toContain("文字以内");
    expect(
      excludeAddProblem(
        Array.from({ length: LIMITS.exclude }, (_, i) => `L${i}`),
        "Go",
      ),
    ).toContain(`${LIMITS.exclude} 個まで`);
    expect(excludeAddProblem([], "Jupyter Notebook")).toBeNull();
  });
});
