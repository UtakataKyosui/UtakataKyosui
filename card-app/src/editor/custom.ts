// カスタムカード (#26) の作成・slug 変更・削除のための純粋関数 (テスト対象)。
import type { CardConfig, CustomCard, CustomDesign } from "../config/schema";
import { NENGA_SIZE, nengaYear, reiwaLabel } from "../designs/nenga";
import { XMAS_SIZE, xmasYear } from "../designs/xmas";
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

export type CardTemplate = {
  id: "blank" | "nenga" | "xmas";
  /** 追加ボタンの文言。 */
  label: string;
  /** 新しいカードの中身 (slug 以外)。now は年の決まるテンプレート (お年賀・クリスマス) 用。 */
  make: (now: Date) => { slugHint: string; card: Omit<CustomCard, "slug"> };
};

/** カード作成のテンプレート。先頭が既定 (白紙のメモ)。 */
export const CARD_TEMPLATES: ReadonlyArray<CardTemplate> = [
  {
    id: "blank",
    label: "＋ カードを追加",
    make: () => ({
      slugHint: "新しいカード",
      card: { title: "新しいカード", body: "", links: [], appearance: {} },
    }),
  },
  {
    id: "xmas",
    label: "🎄 クリスマスカードを追加",
    make: (now) => {
      const year = xmasYear(now);
      return {
        slugHint: `xmas ${year}`,
        card: {
          design: "xmas",
          title: "Merry Christmas",
          body: "あたたかく、楽しいクリスマスを\nお過ごしください。\n\n今年も一年ありがとうございました。",
          links: [],
          appearance: {},
        },
      };
    },
  },
  {
    id: "nenga",
    label: "🎍 お年賀カードを追加",
    make: (now) => {
      const year = nengaYear(now);
      return {
        slugHint: `nenga ${year}`,
        card: {
          design: "nenga",
          title: "謹賀新年",
          body: `旧年中は大変お世話になりました。\n本年もどうぞよろしくお願いいたします。\n\n${reiwaLabel(year)} 元旦`,
          links: [],
          appearance: {},
        },
      };
    },
  },
];

/** デザインの表示名 (編集画面)。 */
export const DESIGN_LABELS: Record<CustomDesign, { label: string; description: string }> = {
  note: { label: "メモ", description: "夜空の星とメモ。いつでも使える既定のデザイン" },
  nenga: { label: "お年賀", description: "朱色と金、朝日と梅。年賀状向けのデザイン" },
  xmas: {
    label: "クリスマス",
    description: "ツリーと電飾、降る雪。クリスマスカード向けのデザイン",
  },
};

/** README に貼るときの幅 (px)。 */
export function customCardWidth(design: CustomDesign | undefined): number {
  if (design === "nenga") {
    return NENGA_SIZE.width;
  }
  return design === "xmas" ? XMAS_SIZE.width : 495;
}

/** カードを 1 枚足した設定と、その slug。上限に達していれば null。 */
export function addCustomCard(
  config: CardConfig,
  templateId: CardTemplate["id"] = "blank",
  now: Date = new Date(),
): { config: CardConfig; slug: string } | null {
  if (config.customCards.length >= LIMITS.customCards) {
    return null;
  }
  const template = CARD_TEMPLATES.find((t) => t.id === templateId) ?? CARD_TEMPLATES[0];
  const { slugHint, card: body } = template.make(now);
  const slug = uniqueSlug(config.customCards, slugHint);
  const card: CustomCard = { slug, ...body };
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
export function readmeImgTag(
  origin: string,
  card: Pick<CustomCard, "slug" | "title" | "design">,
): string {
  const alt = card.title.replaceAll(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
  return `<img src="${origin}/cards/${card.slug}.svg" width="${customCardWidth(card.design)}" alt="${alt}" />`;
}
