import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { LIMITS, defaultCardConfig, validateCardConfig } from "../src/config/schema";
import { addCustomCard } from "../src/editor/custom";
import { NENGA_KIND, XMAS_KIND } from "../src/postcards/kinds";
import { createPostcard, deletePostcard, postcardsOf, updatePostcard } from "../src/postcards/ops";
import PostcardManager from "../src/postcards/PostcardManager";

const NOW = new Date("2026-12-21T00:00:00Z");

describe("nenga manager operations", () => {
  it("creates, updates and deletes only New Year cards", () => {
    let c = addCustomCard(defaultCardConfig())!.config; // メモのカード
    const created = createPostcard(c, "nenga", NOW)!;
    c = created.config;
    expect(created.slug).toBe("nenga-2027");
    expect(postcardsOf(c, "nenga").map((x) => x.slug)).toEqual(["nenga-2027"]);

    const card = postcardsOf(c, "nenga")[0];
    c = updatePostcard(c, card.slug, { ...card, title: "迎春", nenga: { palette: "kon" } });
    expect(postcardsOf(c, "nenga")[0]).toMatchObject({ title: "迎春", nenga: { palette: "kon" } });
    expect(validateCardConfig(c).ok).toBe(true);

    const second = createPostcard(c, "nenga", NOW)!;
    expect(second.slug).toBe("nenga-2027-1");
    c = deletePostcard(second.config, "nenga-2027");
    expect(postcardsOf(c, "nenga").map((x) => x.slug)).toEqual(["nenga-2027-1"]);
    expect(c.customCards).toHaveLength(2); // メモのカードは残る
  });

  it("refuses to create past the card limit", () => {
    let c = defaultCardConfig();
    for (let i = 0; i < LIMITS.customCards; i++) {
      c = createPostcard(c, "nenga", NOW)!.config;
    }
    expect(createPostcard(c, "nenga", NOW)).toBeNull();
  });

  it("renders the list with edit and delete buttons", () => {
    const c = createPostcard(defaultCardConfig(), "nenga", NOW)!.config;
    const html = renderToStaticMarkup(
      <PostcardManager kind={NENGA_KIND} login="someone" csrfToken="t" initialConfig={c} />,
    );
    expect(html).toContain("新しい年賀状を作る");
    expect(html).toContain("nenga-2027.svg");
    expect(html).toContain("編集");
    expect(html).toContain("削除");
  });

  it("manages Christmas cards without touching New Year cards", () => {
    let c = createPostcard(defaultCardConfig(), "nenga", NOW)!.config;
    const created = createPostcard(c, "xmas", NOW)!;
    c = created.config;
    expect(created.slug).toBe("xmas-2026");
    expect(postcardsOf(c, "xmas").map((x) => x.slug)).toEqual(["xmas-2026"]);
    const html = renderToStaticMarkup(
      <PostcardManager kind={XMAS_KIND} login="someone" csrfToken="t" initialConfig={c} />,
    );
    expect(html).toContain("新しいクリスマスカードを作る");
    expect(html).toContain("xmas-2026.svg");
    expect(html).not.toContain("nenga-2027.svg");
    c = deletePostcard(c, "xmas-2026");
    expect(c.customCards.map((x) => x.slug)).toEqual(["nenga-2027"]);
  });
});
