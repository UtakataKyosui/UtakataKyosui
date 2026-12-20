// POST /api/preview/:name の本体。保存前の設定 (JSON) を検証し、今のデータで描いた SVG を返す。
// 編集画面のプレビュー専用 (所有者のみ・CSRF 必須)。結果はキャッシュさせない。
import type { AuthSettings } from "../auth/guard";
import { requireOwner } from "../auth/guard";
import type { CardData } from "../data/types";
import { isBuiltinCard, parseCardFile, renderAnyCard } from "../cards";
import { validateCardConfig } from "../config/schema";
import { forceColorScheme } from "../render/svg";

export const PREVIEW_HEADERS = {
  "content-type": "image/svg+xml; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
} as const;

/** プレビューで受け付ける本文の上限 (設定 JSON は数 KB なので十分大きい)。 */
export const PREVIEW_MAX_BYTES = 64 * 1024;

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export async function previewCard(
  request: Request,
  name: string,
  loadData: () => Promise<CardData | null>,
  settings?: AuthSettings,
): Promise<Response> {
  const auth = await requireOwner(request, "api", { csrf: true, settings });
  if (!auth.ok) {
    return auth.response;
  }
  // 組み込みカードか、slug の形の名前 (カスタムカードは送られた未保存の設定から探す)
  const card = parseCardFile(`${name}.svg`);
  if (!card) {
    return json({ error: "unknown card" }, 404);
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > PREVIEW_MAX_BYTES) {
    return json({ errors: ["body: too large"] }, 413);
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ errors: ["body: invalid JSON"] }, 400);
  }
  const result = validateCardConfig(body);
  if (!result.ok) {
    return json({ errors: result.errors }, 400);
  }
  if (!isBuiltinCard(card) && !result.value.customCards.some((c) => c.slug === card)) {
    return json({ error: "unknown card" }, 404);
  }
  const data = await loadData();
  // ?scheme=light|dark でライト / ダークの見え方を固定する (省略時は閲覧者の設定に従う)
  const scheme = new URL(request.url).searchParams.get("scheme");
  const svg = renderAnyCard(card, data, result.value) ?? "";
  return new Response(
    scheme === "light" || scheme === "dark" ? forceColorScheme(svg, scheme) : svg,
    {
      status: 200,
      headers: PREVIEW_HEADERS,
    },
  );
}
