// GET /cards/:name.svg と GET /api/cards の本体 (公開)。テストしやすいよう読み込み関数を受け取る。
import type { CardConfig } from "../config/schema";
import type { CardData } from "../data/types";
import { isBuiltinCard, listCardNames, parseCardFile, renderAnyCard, SVG_HEADERS } from "../cards";

export type Loaders = {
  /** 組み込みカード用。KV が空なら GitHub から取得する。 */
  loadData: () => Promise<CardData | null>;
  /** カスタムカード用 (フッターのログイン名だけに使う)。取得はしない。 */
  loadCachedData?: () => Promise<CardData | null>;
  loadConfig: () => Promise<CardConfig>;
};

/** `/cards/<file>` を返す。組み込み → カスタムの順に探し、無ければ 404。 */
export async function serveCard(file: string, loaders: Loaders): Promise<Response> {
  const name = parseCardFile(file);
  if (!name) {
    return new Response("Not Found", { status: 404 });
  }
  const config = await loaders.loadConfig();
  if (!isBuiltinCard(name) && !config.customCards.some((c) => c.slug === name)) {
    return new Response("Not Found", { status: 404 });
  }
  const data = isBuiltinCard(name)
    ? await loaders.loadData()
    : await (loaders.loadCachedData ?? loaders.loadData)();
  const svg = renderAnyCard(name, data, config);
  if (svg === null) {
    return new Response("Not Found", { status: 404 });
  }
  return new Response(svg, { status: 200, headers: SVG_HEADERS });
}

export const CARD_LIST_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "public, max-age=60, s-maxage=60",
} as const;

/** GET /api/cards: 配信中のカード名の一覧 (#27 のバックアップが使う)。 */
export async function listCards(loadConfig: () => Promise<CardConfig>): Promise<Response> {
  const config = await loadConfig();
  return new Response(JSON.stringify({ cards: listCardNames(config) }), {
    status: 200,
    headers: CARD_LIST_HEADERS,
  });
}
