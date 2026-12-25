import { kv } from "void/kv";
import type { CardConfig } from "./schema";
import { defaultCardConfig, renameReservedSlugs, validateCardConfig } from "./schema";

export const CARD_CONFIG_KEY = "config:v1";

/** 保存済みの設定。未保存・読み込み失敗・不正な値なら既定値 (不正な値はログに残す)。 */
export async function getCardConfig(): Promise<CardConfig> {
  let stored: unknown;
  try {
    stored = await kv.get<unknown>(CARD_CONFIG_KEY);
  } catch (error) {
    // oxlint-disable-next-line no-console -- Workers のログに残す
    console.error("[card-config] read failed; using defaults", error);
    return defaultCardConfig();
  }
  if (stored === null || stored === undefined) {
    return defaultCardConfig();
  }
  const { value, renamed } = renameReservedSlugs(stored);
  if (renamed.length > 0) {
    // oxlint-disable-next-line no-console -- Workers のログに残す
    console.warn("[card-config] custom cards renamed to avoid built-in names", renamed);
  }
  const result = validateCardConfig(value);
  if (!result.ok) {
    // oxlint-disable-next-line no-console -- Workers のログに残す
    console.error("[card-config] stored value is invalid; using defaults", result.errors);
    return defaultCardConfig();
  }
  return result.value;
}

export type SaveResult = { ok: true; value: CardConfig } | { ok: false; errors: Array<string> };

/** 検証してから保存する。不正なら保存せずエラーを返す。 */
export async function saveCardConfig(input: unknown): Promise<SaveResult> {
  const result = validateCardConfig(input);
  if (!result.ok) {
    return result;
  }
  await kv.put(CARD_CONFIG_KEY, result.value);
  return result;
}
