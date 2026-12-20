// /edit の仮ページ (本番の編集 UI は #22)。
import type { AuthSettings } from "../auth/guard";
import { requireOwner } from "../auth/guard";

const esc = (s: string) => s.replaceAll(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

export async function editPage(request: Request, settings?: AuthSettings): Promise<Response> {
  const auth = await requireOwner(request, "page", { settings });
  if (!auth.ok) {
    return auth.response;
  }
  const { login, csrf } = auth.session;
  const body = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>カード編集</title>
<meta name="robots" content="noindex"></head><body>
<h1>カード編集</h1><p>ログイン中: <strong>${esc(login)}</strong></p>
<p>編集 UI は準備中です (#22)。</p>
<form method="post" action="/auth/logout"><input type="hidden" name="csrf" value="${esc(csrf)}"><button type="submit">ログアウト</button></form>
</body></html>`;
  return new Response(body, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}
