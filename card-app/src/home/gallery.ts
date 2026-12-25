// `/` のカード一覧に並べる内容 (純粋関数、テスト対象)。
import type { BuiltinCard, CardConfig } from "../config/schema";
import { BUILTIN_CARDS } from "../config/schema";
import { DESIGN_LABELS, customCardWidth } from "../editor/custom";

export const BUILTIN_CARD_LABELS: Record<BuiltinCard, string> = {
  card: "名刺",
  stats: "統計",
  languages: "言語",
  streak: "ストリーク",
  recent: "最近の活動",
  observation: "観測記録",
};

export type GalleryItem = {
  /** /cards/<name>.svg の <name>。 */
  name: string;
  /** 一覧に出す見出し。 */
  label: string;
  /** 種類 (組み込み / メモ / お年賀 / クリスマス)。 */
  kind: string;
  /** README に貼るときの幅 (px)。 */
  width: number;
};

/** 配信中のカードを一覧の順 (組み込み → カスタム) に並べる。 */
export function galleryItems(config: CardConfig): Array<GalleryItem> {
  return [
    ...BUILTIN_CARDS.map((name) => ({
      name,
      label: BUILTIN_CARD_LABELS[name],
      kind: "組み込み",
      width: 495,
    })),
    ...config.customCards.map((c) => ({
      name: c.slug,
      label: c.title || c.slug,
      kind: DESIGN_LABELS[c.design ?? "note"].label,
      width: customCardWidth(c.design),
    })),
  ];
}

/** README に貼る <img> タグ。alt の文字は HTML 用にエスケープする。 */
export function galleryImgTag(origin: string, item: GalleryItem): string {
  const alt = item.label.replaceAll(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
  return `<img src="${origin}/cards/${item.name}.svg" width="${item.width}" alt="${alt}" />`;
}
