// カスタムカード (#26) の作成・slug 変更・削除のための純粋関数 (テスト対象)。
import type { CardConfig, CustomCard } from "../config/schema";
import { BUILTIN_CARDS, LIMITS } from "../config/schema";

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

/** タイトルから slug の候補を作る (英数字以外は - に。日本語だけなら空文字)。 */
export function slugify(title: string): string {
  return title
    .normalize("NFKC")
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .slice(0, LIMITS.slug)
    .replaceAll(/^-+|-+$/g, "");
}

function taken(cards: ReadonlyArray<CustomCard>, slug: string, exceptIndex = -1): boolean {
  return (
    (BUILTIN_CARDS as ReadonlyArray<string>).includes(slug) ||
    cards.some((c, i) => i !== exceptIndex && c.slug === slug)
  );
}

/** 使われていない slug。タイトル由来の候補が使えなければ card-1, card-2, … */
export function uniqueSlug(cards: ReadonlyArray<CustomCard>, title = ""): string {
  const base = slugify(title);
  if (base !== "" && !taken(cards, base)) {
    return base;
  }
  const prefix = base === "" ? "card" : base.slice(0, LIMITS.slug - 3).replace(/-+$/, "");
  for (let n = 1; ; n++) {
    const s = `${prefix}-${n}`;
    if (!taken(cards, s)) {
      return s;
    }
  }
}

/** slug を変えてよいか。問題があれば日本語のメッセージ、なければ null。 */
export function slugProblem(
  cards: ReadonlyArray<CustomCard>,
  index: number,
  slug: string,
): string | null {
  if (slug === "") {
    return "空にはできません";
  }
  if (slug.length > LIMITS.slug) {
    return `${LIMITS.slug} 文字以内にしてください`;
  }
  if (!SLUG_RE.test(slug)) {
    return "半角英小文字・数字・ハイフンだけ (先頭と末尾はハイフン不可) にしてください";
  }
  if ((BUILTIN_CARDS as ReadonlyArray<string>).includes(slug)) {
    return `「${slug}」は組み込みカードの名前なので使えません`;
  }
  if (taken(cards, slug, index)) {
    return `「${slug}」は別のカードで使っています`;
  }
  return null;
}

/** カードを 1 枚足した設定と、その slug。上限に達していれば null。 */
export function addCustomCard(config: CardConfig): { config: CardConfig; slug: string } | null {
  if (config.customCards.length >= LIMITS.customCards) {
    return null;
  }
  const title = "新しいカード";
  const slug = uniqueSlug(config.customCards, title);
  const card: CustomCard = { slug, title, body: "", links: [], appearance: {} };
  return { config: { ...config, customCards: [...config.customCards, card] }, slug };
}

export function updateCustomCard(
  config: CardConfig,
  index: number,
  patch: Partial<CustomCard>,
): CardConfig {
  return {
    ...config,
    customCards: config.customCards.map((c, i) => (i === index ? { ...c, ...patch } : c)),
  };
}

export function removeCustomCard(config: CardConfig, index: number): CardConfig {
  return { ...config, customCards: config.customCards.filter((_, i) => i !== index) };
}

/** README に貼る <img> タグ。alt の文字は HTML 用にエスケープする。 */
export function readmeImgTag(origin: string, card: Pick<CustomCard, "slug" | "title">): string {
  const alt = card.title.replaceAll(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
  return `<img src="${origin}/cards/${card.slug}.svg" width="495" alt="${alt}" />`;
}
