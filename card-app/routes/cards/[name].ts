// GET /cards/:name.svg (組み込み: card | stats | languages | streak | recent | observation、カスタム: <slug>)
import { defineHandler } from "void";
import { serveCard } from "../../src/api/cards";
import { getCardConfig } from "../../src/config/store";
import { getCardData, getOrFetchCardData } from "../../src/data/store";

// KV の CardData (cron が 6 時間ごとに更新) からリクエスト時に描画する。
// KV が空 (初回デプロイ直後) なら取得してから返す。取得できなければプレースホルダー。
export const GET = defineHandler((c) =>
  serveCard(c.req.param("name") ?? "", {
    loadData: getOrFetchCardData,
    loadCachedData: getCardData,
    loadConfig: getCardConfig,
  }),
);
