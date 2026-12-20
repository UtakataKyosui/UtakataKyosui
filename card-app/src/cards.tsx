import { renderLanguagesSvg } from "./designs/languages";
import { renderProfileSvg } from "./designs/profile";
import { renderSampleSvg } from "./designs/sample";
import { renderStatsSvg } from "./designs/stats";
import { renderStreakSvg } from "./designs/streak";
import type { CardData } from "./data/types";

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

/**
 * 名前に対応する SVG を描画する。`data` が null のときはプレースホルダー。
 * 各カードの実装 (#11〜#14) ができるまではサンプルを返す。
 */
export function renderCardSvg(name: CardName, data: CardData | null = null): string {
  if (name === "card") {
    return renderProfileSvg(data);
  }
  if (name === "stats") {
    return renderStatsSvg(data);
  }
  if (name === "languages") {
    return renderLanguagesSvg(data);
  }
  if (name === "streak") {
    return renderStreakSvg(data);
  }
  return renderSampleSvg(name);
}
