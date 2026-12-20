// 編集画面の認証 (GitHub OAuth + 署名付き Cookie) のうち、環境変数に依存しない部分。
// WebCrypto だけで動くので Workers でもテスト (Node) でもそのまま使える。

export const SESSION_COOKIE = "card_session";
export const STATE_COOKIE = "card_oauth_state";
export const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 日
export const STATE_TTL_SEC = 60 * 10; // 10 分
export const CSRF_HEADER = "x-csrf-token";

export type Session = { login: string; csrf: string; exp: number };
type StatePayload = { state: string; next: string; exp: number };

const enc = new TextEncoder();

export function parseSession(v: object): Session | undefined {
  if (
    "login" in v &&
    typeof v.login === "string" &&
    "csrf" in v &&
    typeof v.csrf === "string" &&
    "exp" in v &&
    typeof v.exp === "number"
  ) {
    return { login: v.login, csrf: v.csrf, exp: v.exp };
  }
  return undefined;
}

function parseState(v: object): StatePayload | undefined {
  if (
    "state" in v &&
    typeof v.state === "string" &&
    "next" in v &&
    typeof v.next === "string" &&
    "exp" in v &&
    typeof v.exp === "number"
  ) {
    return { state: v.state, next: v.next, exp: v.exp };
  }
  return undefined;
}

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) {
    s += String.fromCharCode(b);
  }
  return btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array<ArrayBuffer> | undefined {
  try {
    const bin = atob(s.replaceAll("-", "+").replaceAll("_", "/"));
    const out = new Uint8Array(new ArrayBuffer(bin.length));
    for (let i = 0; i < bin.length; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  } catch {
    return undefined;
  }
}

export function randomToken(bytes = 32): string {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

/** `payload.signature` 形式 (どちらも base64url) に署名する。 */
export async function sign(value: unknown, secret: string): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify(value)));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(body));
  return `${body}.${b64url(new Uint8Array(sig))}`;
}

/** 署名と `exp` (UNIX 秒) を確かめて中身を返す。改ざん・期限切れ・形式不正は undefined。 */
export async function verify<T extends { exp: number }>(
  token: string,
  secret: string,
  parse: (value: object) => T | undefined,
  now = Date.now(),
): Promise<T | undefined> {
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined) {
    return undefined;
  }
  const sigBytes = fromB64url(sig);
  const bodyBytes = fromB64url(body);
  if (!sigBytes || !bodyBytes) {
    return undefined;
  }
  // crypto.subtle.verify は定数時間比較
  const ok = await crypto.subtle.verify("HMAC", await hmacKey(secret), sigBytes, enc.encode(body));
  if (!ok) {
    return undefined;
  }
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder().decode(bodyBytes));
  } catch {
    return undefined;
  }
  if (typeof value !== "object" || value === null) {
    return undefined;
  }
  const parsed = parse(value);
  if (!parsed || parsed.exp * 1000 <= now) {
    return undefined;
  }
  return parsed;
}

export function parseCookies(header: string | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (header ?? "").split(";")) {
    const i = part.indexOf("=");
    if (i < 0) {
      continue;
    }
    const k = part.slice(0, i).trim();
    if (k && !(k in out)) {
      out[k] = part.slice(i + 1).trim();
    }
  }
  return out;
}

export function serializeCookie(name: string, value: string, maxAge: number, path = "/"): string {
  return `${name}=${value}; Path=${path}; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

export function clearCookie(name: string, path = "/"): string {
  return serializeCookie(name, "", 0, path);
}

/** `"a, B"` → `["a", "b"]` (小文字化)。 */
export function parseAllowlist(raw: string | undefined): Array<string> {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowed(login: string, allowlist: ReadonlyArray<string>): boolean {
  return allowlist.includes(login.toLowerCase());
}

/** オープンリダイレクトを防ぐ: 同一オリジンの `/` 始まりのパスだけ通す。 */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return "/edit";
  }
  return next;
}

export async function createSession(
  login: string,
  secret: string,
  now = Date.now(),
): Promise<{
  session: Session;
  cookie: string;
}> {
  const session: Session = {
    login,
    csrf: randomToken(),
    exp: Math.floor(now / 1000) + SESSION_TTL_SEC,
  };
  return {
    session,
    cookie: serializeCookie(SESSION_COOKIE, await sign(session, secret), SESSION_TTL_SEC),
  };
}

export async function readSession(
  request: Request,
  secret: string,
  now = Date.now(),
): Promise<Session | undefined> {
  const raw = parseCookies(request.headers.get("cookie"))[SESSION_COOKIE];
  if (!raw) {
    return undefined;
  }
  return verify(raw, secret, parseSession, now);
}

export async function createState(
  next: string,
  secret: string,
  now = Date.now(),
): Promise<{
  state: string;
  cookie: string;
}> {
  const state = randomToken();
  const payload: StatePayload = {
    state,
    next: safeNext(next),
    exp: Math.floor(now / 1000) + STATE_TTL_SEC,
  };
  return {
    state,
    cookie: serializeCookie(STATE_COOKIE, await sign(payload, secret), STATE_TTL_SEC, "/auth"),
  };
}

/** コールバックの `state` が Cookie の署名済み state と一致すれば戻り先を返す。 */
export async function checkState(
  request: Request,
  state: string | null | undefined,
  secret: string,
  now = Date.now(),
): Promise<{ next: string } | undefined> {
  const raw = parseCookies(request.headers.get("cookie"))[STATE_COOKIE];
  if (!raw || !state) {
    return undefined;
  }
  const p = await verify(raw, secret, parseState, now);
  if (!p || typeof p.state !== "string" || !timingSafeEqual(p.state, state)) {
    return undefined;
  }
  return { next: safeNext(p.next) };
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * 状態を変えるリクエストの CSRF 検査 (二重)。
 * 1. Origin (無ければ Sec-Fetch-Site) が同一オリジンであること
 * 2. セッションの csrf トークンがヘッダー (`x-csrf-token`) かフォーム値と一致すること
 */
export function checkCsrf(request: Request, session: Session, submitted?: string | null): boolean {
  const origin = request.headers.get("origin");
  const self = new URL(request.url).origin;
  if (origin !== null) {
    if (origin !== self) {
      return false;
    }
  } else if (request.headers.get("sec-fetch-site") !== "same-origin") {
    return false;
  }
  const token = request.headers.get(CSRF_HEADER) ?? submitted;
  return typeof token === "string" && timingSafeEqual(token, session.csrf);
}
