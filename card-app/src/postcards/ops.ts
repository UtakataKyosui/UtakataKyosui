// はがき型のカード (年賀状・クリスマスカード) の管理画面の操作 (純粋関数、テスト対象)。
// 設定全体のうち、指定したデザインのカスタムカードだけを作成・更新・削除する。
import type { CardConfig, CustomCard, PostcardDesign } from "../config/schema";
import { addCustomCard } from "../editor/custom";

/** 指定したデザインのカード (設定の並び順のまま)。 */
export function postcardsOf(config: CardConfig, design: PostcardDesign): Array<CustomCard> {
  return config.customCards.filter((c) => c.design === design);
}

/** カードを 1 枚足した設定と slug。カードの上限に達していれば null。 */
export function createPostcard(
  config: CardConfig,
  design: PostcardDesign,
  now: Date = new Date(),
): { config: CardConfig; slug: string } | null {
  return addCustomCard(config, design, now);
}

/** slug のカードを差し替えた設定 (slug の変更も可)。見つからなければそのまま。 */
export function updatePostcard(config: CardConfig, slug: string, card: CustomCard): CardConfig {
  return {
    ...config,
    customCards: config.customCards.map((c) => (c.slug === slug ? card : c)),
  };
}

/** slug のカードを消した設定。 */
export function deletePostcard(config: CardConfig, slug: string): CardConfig {
  return { ...config, customCards: config.customCards.filter((c) => c.slug !== slug) };
}
