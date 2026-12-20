// GitHub OAuth App のフロー (/auth/login → GitHub → /auth/callback)。
// Void の認証機能 (Better Auth) は D1 が要るため使わず、OAuth App を直接扱う (README 参照)。
import type { AuthSettings } from "./guard";
import {
  checkState,
  checkCsrf,
  clearCookie,
  createSession,
  createState,
  isAllowed,
  readSession,
  SESSION_COOKIE,
  STATE_COOKIE,
} from "./core";

function accessTokenOf(v: unknown): string | undefined {
  return typeof v === "object" &&
    v !== null &&
    "access_token" in v &&
    typeof v.access_token === "string"
    ? v.access_token
    : undefined;
}

function loginOf(v: unknown): string | undefined {
  return typeof v === "object" && v !== null && "login" in v && typeof v.login === "string"
    ? v.login
    : undefined;
}

export const CALLBACK_PATH = "/auth/callback";

function text(body: string, status: number, headers: Record<string, string> = {}): Response {
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      ...headers,
    },
  });
}

function notConfigured(): Response {
  return text("GitHub login is not configured (see card-app/README.md)", 503);
}

/** GET /auth/login?next=/edit */
export async function handleLogin(request: Request, s: AuthSettings): Promise<Response> {
  if (!s.clientId || !s.clientSecret || !s.sessionSecret) {
    return notConfigured();
  }
  const url = new URL(request.url);
  const { state, cookie } = await createState(
    url.searchParams.get("next") ?? "/edit",
    s.sessionSecret,
  );
  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", s.clientId);
  authorize.searchParams.set("redirect_uri", `${url.origin}${CALLBACK_PATH}`);
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("scope", ""); // 公開プロフィール (login) だけで足りる
  authorize.searchParams.set("allow_signup", "false");
  const headers = new Headers({ location: authorize.toString(), "cache-control": "no-store" });
  headers.append("set-cookie", cookie);
  return new Response(null, { status: 302, headers });
}

/** GET /auth/callback?code&state */
export async function handleCallback(
  request: Request,
  s: AuthSettings,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  if (!s.clientId || !s.clientSecret || !s.sessionSecret) {
    return notConfigured();
  }
  const url = new URL(request.url);
  const checked = await checkState(request, url.searchParams.get("state"), s.sessionSecret);
  const clearState = clearCookie(STATE_COOKIE, "/auth");
  if (!checked) {
    return text("invalid OAuth state", 400, { "set-cookie": clearState });
  }
  const code = url.searchParams.get("code");
  if (!code) {
    return text("missing code", 400, { "set-cookie": clearState });
  }

  const tokenRes = await fetcher("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({
      client_id: s.clientId,
      client_secret: s.clientSecret,
      code,
      redirect_uri: `${url.origin}${CALLBACK_PATH}`,
    }),
  });
  const accessToken = accessTokenOf(await tokenRes.json().catch(() => ({})));
  if (!tokenRes.ok || !accessToken) {
    return text("GitHub token exchange failed", 502, { "set-cookie": clearState });
  }
  const userRes = await fetcher("https://api.github.com/user", {
    headers: {
      authorization: `Bearer ${accessToken}`,
      accept: "application/vnd.github+json",
      "user-agent": "card-app",
    },
  });
  const login = loginOf(await userRes.json().catch(() => ({})));
  if (!userRes.ok || !login) {
    return text("GitHub user lookup failed", 502, { "set-cookie": clearState });
  }
  // アクセストークンは保存しない (ログイン名の確認にだけ使う)。
  if (!isAllowed(login, s.allowlist)) {
    return text(`403 Forbidden: ${login} is not allowed to edit`, 403, {
      "set-cookie": clearState,
    });
  }
  const { cookie } = await createSession(login, s.sessionSecret);
  const headers = new Headers({ location: checked.next, "cache-control": "no-store" });
  headers.append("set-cookie", cookie);
  headers.append("set-cookie", clearState);
  return new Response(null, { status: 302, headers });
}

/** POST /auth/logout (フォームの `csrf` かヘッダーでトークンを送る) */
export async function handleLogout(request: Request, s: AuthSettings): Promise<Response> {
  const headers = new Headers({ location: "/", "cache-control": "no-store" });
  headers.append("set-cookie", clearCookie(SESSION_COOKIE));
  if (!s.sessionSecret) {
    return new Response(null, { status: 303, headers });
  }
  const session = await readSession(request, s.sessionSecret);
  if (session) {
    let submitted: string | null = null;
    const type = request.headers.get("content-type") ?? "";
    if (type.includes("form")) {
      const v = (await request.formData()).get("csrf");
      submitted = typeof v === "string" ? v : null;
    }
    if (!checkCsrf(request, session, submitted)) {
      return text("csrf token mismatch", 403);
    }
  }
  return new Response(null, { status: 303, headers });
}
