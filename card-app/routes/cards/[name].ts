// GET /cards/:name.svg (card | stats | languages | streak)
import { defineHandler } from "void";
import { parseCardName, renderCardSvg, SVG_HEADERS } from "../../src/cards";
import { getCardConfig } from "../../src/config/store";
import { getOrFetchCardData } from "../../src/data/store";

export const GET = defineHandler(async (c) => {
  const name = parseCardName(c.req.param("name") ?? "");
  if (!name) {
    return c.text("Not Found", 404);
  }
  // KV の CardData (cron が 6 時間ごとに更新) からリクエスト時に描画する。
  // KV が空 (初回デプロイ直後) なら取得してから返す。取得できなければプレースホルダー。
  const [data, config] = await Promise.all([getOrFetchCardData(), getCardConfig()]);
  return c.body(renderCardSvg(name, data, config), 200, SVG_HEADERS);
});
