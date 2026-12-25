import { env } from "void/env";
import { kv } from "void/kv";
import { fetchCardData } from "./github";
import type { CardData } from "./types";

export const CARD_DATA_KEY = "data:v1";

/** KV に保存済みの CardData。無ければ null。 */
export async function getCardData(): Promise<CardData | null> {
  return (await kv.get<CardData>(CARD_DATA_KEY)) ?? null;
}

/**
 * GitHub から取得して KV に保存する。失敗時は前回値を残してログを出し、前回値 (なければ null) を返す。
 */
export async function refreshCardData(): Promise<CardData | null> {
  try {
    const token = env.GITHUB_TOKEN;
    if (!token) {
      throw new Error("GITHUB_TOKEN is not set");
    }
    const data = await fetchCardData({ token });
    await kv.put(CARD_DATA_KEY, data);
    return data;
  } catch (error) {
    // oxlint-disable-next-line no-console -- Workers のログに残す
    console.error("[card-data] refresh failed; keeping previous value", error);
    return getCardData();
  }
}

// 同一 isolate 内の同時リクエストで GitHub を多重に叩かないよう、取得中の Promise を共有する
let inflight: Promise<CardData | null> | null = null;
// 項目が足りない古いデータの取り直しは、失敗し続けても isolate ごとに 1 回だけにする
let backfillTried = false;

/**
 * KV にあればそれを、空なら (初回デプロイ直後) 取得してから返す。
 * 後から増えた項目 (recentRepos, #43) が無い古いデータなら、次の cron を待たずに 1 回だけ取り直す。
 */
export async function getOrFetchCardData(): Promise<CardData | null> {
  const cached = await getCardData();
  if (cached && (cached.recentRepos !== undefined || (backfillTried && !inflight))) {
    return cached;
  }
  backfillTried = true;
  inflight ??= refreshCardData().finally(() => {
    inflight = null;
  });
  return inflight;
}
