import { renderSampleSvg } from "./designs/sample";

export const CARD_NAMES = ["card", "stats", "languages", "streak"] as const;
export type CardName = (typeof CARD_NAMES)[number];

export const SVG_HEADERS = {
  "Content-Type": "image/svg+xml; charset=utf-8",
  "Cache-Control": "public, max-age=1800, s-maxage=1800",
} as const;

/** `stats.svg` → `stats`。未知の名前や拡張子違いは null。 */
export function parseCardName(file: string): CardName | null {
  const match = /^([a-z]+)\.svg$/.exec(file);
  if (!match) {
    return null;
  }
  return CARD_NAMES.find((n) => n === match[1]) ?? null;
}

/** 名前に対応する SVG を描画する。各カードの実装 (#11〜#14) ができるまではサンプルを返す。 */
export function renderCardSvg(name: CardName): string {
  return renderSampleSvg(name);
}
