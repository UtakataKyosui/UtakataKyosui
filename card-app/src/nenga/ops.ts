// 年賀状の管理画面 (/nenga) の操作 (純粋関数、テスト対象)。
// 設定全体のうち、お年賀デザインのカスタムカードだけを作成・更新・削除する。
import type { CardConfig, CustomCard } from "../config/schema";
import { addCustomCard } from "../editor/custom";

/** お年賀デザインのカード (設定の並び順のまま)。 */
export function nengaCards(config: CardConfig): Array<CustomCard> {
  return config.customCards.filter((c) => c.design === "nenga");
}

/** 年賀状を 1 枚足した設定と slug。カードの上限に達していれば null。 */
export function createNenga(
  config: CardConfig,
  now: Date = new Date(),
): { config: CardConfig; slug: string } | null {
  return addCustomCard(config, "nenga", now);
}

/** slug のカードを差し替えた設定 (slug の変更も可)。見つからなければそのまま。 */
export function updateNenga(config: CardConfig, slug: string, card: CustomCard): CardConfig {
  return {
    ...config,
    customCards: config.customCards.map((c) => (c.slug === slug ? card : c)),
  };
}

/** slug のカードを消した設定。 */
export function deleteNenga(config: CardConfig, slug: string): CardConfig {
  return { ...config, customCards: config.customCards.filter((c) => c.slug !== slug) };
}
