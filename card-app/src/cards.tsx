import { renderCustomSvg } from "./designs/custom";
import { renderNengaSvg } from "./designs/nenga";
import { renderXmasSvg } from "./designs/xmas";
import { renderLanguagesSvg } from "./designs/languages";
import { renderObservationSvg } from "./designs/observation";
import { renderProfileSvg } from "./designs/profile";
import { renderRecentSvg } from "./designs/recent";
import { renderSampleSvg } from "./designs/sample";
import { renderStatsSvg } from "./designs/stats";
import { renderStreakSvg } from "./designs/streak";
import type { CardConfig } from "./config/schema";
import { DEFAULT_CARD_CONFIG } from "./config/schema";
import type { CardData } from "./data/types";

export const CARD_NAMES = [
  "card",
  "stats",
  "languages",
  "streak",
  "recent",
  "observation",
] as const;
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

const SLUG_FILE_RE = /^([a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?)\.svg$/;

/**
 * `<name>.svg` のファイル名から名前を取り出す。組み込みカードの名前か、
 * カスタムカード (#26) の slug の形 ([a-z0-9-]、32 文字まで) なら返す。それ以外は null。
 */
export function parseCardFile(file: string): string | null {
  return SLUG_FILE_RE.exec(file)?.[1] ?? null;
}

export function isBuiltinCard(name: string): name is CardName {
  return (CARD_NAMES as ReadonlyArray<string>).includes(name);
}

/**
 * 組み込みカードかカスタムカードを描く。組み込みの名前が優先 (カスタムの slug には予約済み)。
 * どちらでもなければ null (404)。
 */
export function renderAnyCard(
  name: string,
  data: CardData | null,
  config: CardConfig,
): string | null {
  if (isBuiltinCard(name)) {
    return renderCardSvg(name, data, config);
  }
  const custom = config.customCards.find((c) => c.slug === name);
  if (!custom) {
    return null;
  }
  const opts = { login: data?.user.login };
  if (custom.design === "nenga") {
    return renderNengaSvg(custom, config, opts);
  }
  if (custom.design === "xmas") {
    return renderXmasSvg(custom, config, opts);
  }
  return renderCustomSvg(custom, config, opts);
}

/** 配信しているカードの名前 (組み込み → カスタムの順)。 */
export function listCardNames(config: CardConfig): Array<string> {
  return [...CARD_NAMES, ...config.customCards.map((c) => c.slug)];
}

/**
 * 名前に対応する SVG を描画する。`data` が null のときはプレースホルダー。
 * `config` は KV の設定 (#20)。省略時は既定値で、既定値なら設定導入前と同じ出力。
 * 各カードの実装 (#11〜#14) ができるまではサンプルを返す。
 */
export function renderCardSvg(
  name: CardName,
  data: CardData | null = null,
  config: CardConfig = DEFAULT_CARD_CONFIG,
): string {
  if (name === "card") {
    return renderProfileSvg(data, config);
  }
  if (name === "stats") {
    return renderStatsSvg(data, config);
  }
  if (name === "languages") {
    return renderLanguagesSvg(data, config);
  }
  if (name === "streak") {
    return renderStreakSvg(data, config);
  }
  if (name === "recent") {
    return renderRecentSvg(data, config);
  }
  if (name === "observation") {
    return renderObservationSvg(data, config);
  }
  return renderSampleSvg(name);
}
