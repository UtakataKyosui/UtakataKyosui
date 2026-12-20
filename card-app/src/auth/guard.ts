// 編集画面・設定 API 用のガード。/edit 配下と /api/* のハンドラーの先頭で呼ぶ。
//
//   const auth = await requireOwner(c.req.raw, "api");          // GET 系
//   const auth = await requireOwner(c.req.raw, "api", { csrf: true }); // PUT/POST/DELETE
//   if (!auth.ok) return auth.response;
//   auth.session.login / auth.session.csrf
import { env } from "void/env";
import type { Session } from "./core";
import { checkCsrf, isAllowed, parseAllowlist, readSession } from "./core";

export type AuthSettings = {
  clientId?: string;
  clientSecret?: string;
  sessionSecret?: string;
  allowlist: Array<string>;
};

export function authSettings(): AuthSettings {
  return {
    clientId: env.GITHUB_OAUTH_CLIENT_ID,
    clientSecret: env.GITHUB_OAUTH_CLIENT_SECRET,
    sessionSecret: env.SESSION_SECRET,
    allowlist: parseAllowlist(env.EDIT_ALLOWED_LOGINS ?? "UtakataKyosui"),
  };
}

export type OwnerResult = { ok: true; session: Session } | { ok: false; response: Response };

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function html(body: string, status: number): Response {
  return new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

/**
 * 許可ユーザーのセッションを要求する。
 * - page: 未ログイン → 302 /auth/login?next=…、許可外 → 403 HTML
 * - api : 未ログイン → 401 JSON、許可外 → 403 JSON、CSRF 不一致 → 403 JSON
 * SESSION_SECRET 未設定 → 503。
 */
export async function requireOwner(
  request: Request,
  kind: "page" | "api",
  opts: { csrf?: boolean; csrfToken?: string | null; settings?: AuthSettings } = {},
): Promise<OwnerResult> {
  const settings = opts.settings ?? authSettings();
  if (!settings.sessionSecret) {
    const msg = "editing is not configured (SESSION_SECRET is missing)";
    return { ok: false, response: kind === "api" ? json({ error: msg }, 503) : html(msg, 503) };
  }
  const session = await readSession(request, settings.sessionSecret);
  if (!session) {
    if (kind === "api") {
      return { ok: false, response: json({ error: "unauthorized" }, 401) };
    }
    const url = new URL(request.url);
    const next = encodeURIComponent(url.pathname + url.search);
    return {
      ok: false,
      response: new Response(null, {
        status: 302,
        headers: { location: `/auth/login?next=${next}`, "cache-control": "no-store" },
      }),
    };
  }
  if (!isAllowed(session.login, settings.allowlist)) {
    return {
      ok: false,
      response: kind === "api" ? json({ error: "forbidden" }, 403) : html("403 Forbidden", 403),
    };
  }
  if (opts.csrf && !checkCsrf(request, session, opts.csrfToken)) {
    return { ok: false, response: json({ error: "csrf token mismatch" }, 403) };
  }
  return { ok: true, session };
}
