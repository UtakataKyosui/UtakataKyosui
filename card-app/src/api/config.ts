// GET/PUT /api/config の本体 (ルートから薄く呼ぶ。テストしやすいよう Request を受ける)。
import type { AuthSettings } from "../auth/guard";
import { requireOwner } from "../auth/guard";
import { getCardConfig, saveCardConfig } from "../config/store";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export async function getConfig(request: Request, settings?: AuthSettings): Promise<Response> {
  const auth = await requireOwner(request, "api", { settings });
  if (!auth.ok) {
    return auth.response;
  }
  return json({ config: await getCardConfig() });
}

export async function putConfig(request: Request, settings?: AuthSettings): Promise<Response> {
  const auth = await requireOwner(request, "api", { csrf: true, settings });
  if (!auth.ok) {
    return auth.response;
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ errors: ["body: invalid JSON"] }, 400);
  }
  const result = await saveCardConfig(body);
  if (!result.ok) {
    return json({ errors: result.errors }, 400);
  }
  return json({ config: result.value });
}

/** GET /api/session: 編集 UI が login と CSRF トークンを得るため。 */
export async function getSession(request: Request, settings?: AuthSettings): Promise<Response> {
  const auth = await requireOwner(request, "api", { settings });
  if (!auth.ok) {
    return auth.response;
  }
  return json({ login: auth.session.login, csrfToken: auth.session.csrf });
}
