import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { LIMITS, defaultCardConfig, validateCardConfig } from "../src/config/schema";
import { addCustomCard } from "../src/editor/custom";
import NengaManager from "../src/nenga/NengaManager";
import { createNenga, deleteNenga, nengaCards, updateNenga } from "../src/nenga/ops";

const NOW = new Date("2026-12-21T00:00:00Z");

describe("nenga manager operations", () => {
  it("creates, updates and deletes only New Year cards", () => {
    let c = addCustomCard(defaultCardConfig())!.config; // メモのカード
    const created = createNenga(c, NOW)!;
    c = created.config;
    expect(created.slug).toBe("nenga-2027");
    expect(nengaCards(c).map((x) => x.slug)).toEqual(["nenga-2027"]);

    const card = nengaCards(c)[0];
    c = updateNenga(c, card.slug, { ...card, title: "迎春", nenga: { palette: "kon" } });
    expect(nengaCards(c)[0]).toMatchObject({ title: "迎春", nenga: { palette: "kon" } });
    expect(validateCardConfig(c).ok).toBe(true);

    const second = createNenga(c, NOW)!;
    expect(second.slug).toBe("nenga-2027-1");
    c = deleteNenga(second.config, "nenga-2027");
    expect(nengaCards(c).map((x) => x.slug)).toEqual(["nenga-2027-1"]);
    expect(c.customCards).toHaveLength(2); // メモのカードは残る
  });

  it("refuses to create past the card limit", () => {
    let c = defaultCardConfig();
    for (let i = 0; i < LIMITS.customCards; i++) {
      c = createNenga(c, NOW)!.config;
    }
    expect(createNenga(c, NOW)).toBeNull();
  });

  it("renders the list with edit and delete buttons", () => {
    const c = createNenga(defaultCardConfig(), NOW)!.config;
    const html = renderToStaticMarkup(
      <NengaManager login="someone" csrfToken="t" initialConfig={c} />,
    );
    expect(html).toContain("新しい年賀状を作る");
    expect(html).toContain("nenga-2027.svg");
    expect(html).toContain("編集");
    expect(html).toContain("削除");
  });
});
