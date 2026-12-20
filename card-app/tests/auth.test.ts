import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { defaultCardConfig } from "../src/config/schema";

const kvStore = new Map<string, unknown>();
vi.mock("void/kv", () => ({
  kv: {
    get: vi.fn(async (k: string) => kvStore.get(k) ?? null),
    put: vi.fn(async (k: string, v: unknown) => void kvStore.set(k, v)),
  },
}));
vi.mock("void/env", () => ({ env: {} }));

const core = await import("../src/auth/core");
const { requireOwner } = await import("../src/auth/guard");
const { handleCallback, handleLogin, handleLogout } = await import("../src/auth/oauth");
const { getConfig, putConfig, getSession } = await import("../src/api/config");
const { editPage } = await import("../src/api/edit-page");
const { CARD_CONFIG_KEY } = await import("../src/config/store");

const SECRET = "test-secret-test-secret-test-secret";
const ORIGIN = "https://card.example";
const settings = {
  clientId: "cid",
  clientSecret: "csecret",
  sessionSecret: SECRET,
  allowlist: core.parseAllowlist("UtakataKyosui"),
};

function cookieValue(setCookie: string): string {
  return setCookie.split(";")[0].split("=").slice(1).join("=");
}

async function sessionFor(login: string) {
  const { session, cookie } = await core.createSession(login, SECRET);
  return { session, cookieHeader: `${core.SESSION_COOKIE}=${cookieValue(cookie)}` };
}

beforeEach(() => kvStore.clear());

function github(login: string) {
  return vi.fn<typeof fetch>(async (input) => {
    const url = typeof input === "string" ? input : String(input);
    if (url.includes("access_token")) {
      return Response.json({ access_token: "gho_x" });
    }
    return Response.json({ login });
  });
}

async function put(body: unknown, headers: Record<string, string>) {
  return putConfig(
    new Request(`${ORIGIN}/api/config`, {
      method: "PUT",
      headers: { "content-type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    settings,
  );
}

async function startLogin() {
  const res = await handleLogin(new Request(`${ORIGIN}/auth/login?next=/edit`), settings);
  expect(res.status).toBe(302);
  const loc = new URL(res.headers.get("location")!);
  expect(loc.origin + loc.pathname).toBe("https://github.com/login/oauth/authorize");
  expect(loc.searchParams.get("redirect_uri")).toBe(`${ORIGIN}/auth/callback`);
  return {
    state: loc.searchParams.get("state")!,
    stateCookie: `${core.STATE_COOKIE}=${cookieValue(res.headers.get("set-cookie")!)}`,
  };
}

describe("allowlist", () => {
  it("parses comma separated, case-insensitive", () => {
    const list = core.parseAllowlist(" UtakataKyosui , Other ");
    expect(list).toEqual(["utakatakyosui", "other"]);
    expect(core.isAllowed("utakatakyosui", list)).toBe(true);
    expect(core.isAllowed("UTAKATAKYOSUI", list)).toBe(true);
    expect(core.isAllowed("someone", list)).toBe(false);
    expect(core.isAllowed("x", core.parseAllowlist(""))).toBe(false);
  });
});

describe("signed cookie", () => {
  it("round-trips and rejects tampering, wrong key and expiry", async () => {
    const token = await core.sign({ login: "a", csrf: "c", exp: 2_000_000_000 }, SECRET);
    const v = (t: string, secret = SECRET, now?: number) =>
      core.verify(t, secret, core.parseSession, now);
    expect(await v(token)).toMatchObject({ login: "a" });
    const [body, sig] = token.split(".");
    const forged = btoa(JSON.stringify({ login: "UtakataKyosui", exp: 2_000_000_000 })).replaceAll(
      "=",
      "",
    );
    expect(await v(`${forged}.${sig}`, SECRET)).toBeUndefined();
    expect(await v(`${body}.${sig.slice(0, -2)}AA`, SECRET)).toBeUndefined();
    expect(await v(token, "other-secret")).toBeUndefined();
    expect(await v(token, SECRET, 2_000_000_001 * 1000)).toBeUndefined();
    expect(await v("garbage", SECRET)).toBeUndefined();
  });
  it("session cookie is HttpOnly, Secure, SameSite=Lax", async () => {
    const { cookie } = await core.createSession("UtakataKyosui", SECRET);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Secure/);
    expect(cookie).toMatch(/SameSite=Lax/);
  });
});

describe("OAuth flow", () => {
  it("rejects state mismatch / missing state cookie", async () => {
    const { stateCookie } = await startLogin();
    const f = github("UtakataKyosui");
    const bad = await handleCallback(
      new Request(`${ORIGIN}/auth/callback?code=c&state=wrong`, {
        headers: { cookie: stateCookie },
      }),
      settings,
      f,
    );
    expect(bad.status).toBe(400);
    const noCookie = await handleCallback(
      new Request(`${ORIGIN}/auth/callback?code=c&state=x`),
      settings,
      f,
    );
    expect(noCookie.status).toBe(400);
    expect(f).not.toHaveBeenCalled();
  });

  it("logs in the allowed user and redirects to next", async () => {
    const { state, stateCookie } = await startLogin();
    const res = await handleCallback(
      new Request(`${ORIGIN}/auth/callback?code=c&state=${state}`, {
        headers: { cookie: stateCookie },
      }),
      settings,
      github("UtakataKyosui"),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/edit");
    const sessionCookie = res.headers
      .getSetCookie()
      .find((c) => c.startsWith(core.SESSION_COOKIE))!;
    const req = new Request(`${ORIGIN}/edit`, {
      headers: { cookie: `${core.SESSION_COOKIE}=${cookieValue(sessionCookie)}` },
    });
    expect((await core.readSession(req, SECRET))?.login).toBe("UtakataKyosui");
  });

  it("returns 403 and no session for other users", async () => {
    const { state, stateCookie } = await startLogin();
    const res = await handleCallback(
      new Request(`${ORIGIN}/auth/callback?code=c&state=${state}`, {
        headers: { cookie: stateCookie },
      }),
      settings,
      github("someone"),
    );
    expect(res.status).toBe(403);
    expect(res.headers.getSetCookie().some((c) => c.startsWith(`${core.SESSION_COOKIE}=`))).toBe(
      false,
    );
  });

  it("only allows same-origin next paths", () => {
    expect(core.safeNext("//evil.example")).toBe("/edit");
    expect(core.safeNext("https://evil.example")).toBe("/edit");
    expect(core.safeNext("/edit?x=1")).toBe("/edit?x=1");
  });

  it("503 when not configured", async () => {
    const res = await handleLogin(new Request(`${ORIGIN}/auth/login`), { allowlist: [] });
    expect(res.status).toBe(503);
  });
});

describe("requireOwner", () => {
  it("page: redirects anonymous users to login", async () => {
    const res = await editPage(new Request(`${ORIGIN}/edit`), settings);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("/auth/login?next=%2Fedit");
  });
  it("page: 403 for non-allowed session, 200 for owner", async () => {
    const other = await sessionFor("someone");
    expect(
      (
        await editPage(
          new Request(`${ORIGIN}/edit`, { headers: { cookie: other.cookieHeader } }),
          settings,
        )
      ).status,
    ).toBe(403);
    const me = await sessionFor("UtakataKyosui");
    const ok = await editPage(
      new Request(`${ORIGIN}/edit`, { headers: { cookie: me.cookieHeader } }),
      settings,
    );
    expect(ok.status).toBe(200);
    expect(await ok.text()).toContain("UtakataKyosui");
  });
  it("api: 401 anonymous, 403 non-allowed, tampered cookie is anonymous", async () => {
    expect((await getConfig(new Request(`${ORIGIN}/api/config`), settings)).status).toBe(401);
    const other = await sessionFor("someone");
    expect(
      (
        await getConfig(
          new Request(`${ORIGIN}/api/config`, { headers: { cookie: other.cookieHeader } }),
          settings,
        )
      ).status,
    ).toBe(403);
    const me = await sessionFor("UtakataKyosui");
    const tampered = me.cookieHeader.slice(0, -3) + "xyz";
    expect(
      (
        await getConfig(
          new Request(`${ORIGIN}/api/config`, { headers: { cookie: tampered } }),
          settings,
        )
      ).status,
    ).toBe(401);
  });
  it("api: 503 without SESSION_SECRET", async () => {
    const r = await requireOwner(new Request(`${ORIGIN}/api/config`), "api", {
      settings: { allowlist: [] },
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.response.status).toBe(503);
    }
  });
});

describe("config API", () => {
  it("GET returns the current config and session returns csrf token", async () => {
    const me = await sessionFor("UtakataKyosui");
    const res = await getConfig(
      new Request(`${ORIGIN}/api/config`, { headers: { cookie: me.cookieHeader } }),
      settings,
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ config: defaultCardConfig() });
    const s = await getSession(
      new Request(`${ORIGIN}/api/session`, { headers: { cookie: me.cookieHeader } }),
      settings,
    );
    expect(await s.json()).toEqual({ login: "UtakataKyosui", csrfToken: me.session.csrf });
  });

  it("PUT rejects missing/wrong CSRF token and cross-origin", async () => {
    const me = await sessionFor("UtakataKyosui");
    const cfg = defaultCardConfig();
    expect((await put(cfg, { cookie: me.cookieHeader, origin: ORIGIN })).status).toBe(403);
    expect(
      (await put(cfg, { cookie: me.cookieHeader, origin: ORIGIN, "x-csrf-token": "nope" })).status,
    ).toBe(403);
    expect(
      (
        await put(cfg, {
          cookie: me.cookieHeader,
          origin: "https://evil.example",
          "x-csrf-token": me.session.csrf,
        })
      ).status,
    ).toBe(403);
    expect(
      (await put(cfg, { cookie: me.cookieHeader, "x-csrf-token": me.session.csrf })).status,
    ).toBe(403);
    expect(kvStore.has(CARD_CONFIG_KEY)).toBe(false);
  });

  it("PUT validates (400 with errors) and saves valid config", async () => {
    const me = await sessionFor("UtakataKyosui");
    const h = { cookie: me.cookieHeader, origin: ORIGIN, "x-csrf-token": me.session.csrf };
    const bad = await put({ version: 2 }, h);
    expect(bad.status).toBe(400);
    expect(await bad.json()).toMatchObject({
      errors: expect.arrayContaining([expect.any(String)]),
    });
    expect((await put("{not json", h)).status).toBe(400);
    expect(kvStore.has(CARD_CONFIG_KEY)).toBe(false);

    const cfg = defaultCardConfig();
    const saved = await put(cfg, h);
    expect(saved.status).toBe(200);
    expect(kvStore.get(CARD_CONFIG_KEY)).toEqual(cfg);
  });

  it("PUT 401 for anonymous", async () => {
    expect((await put(defaultCardConfig(), { origin: ORIGIN })).status).toBe(401);
  });
});

describe("logout", () => {
  it("requires CSRF token and clears the session cookie", async () => {
    const me = await sessionFor("UtakataKyosui");
    const form = (csrf: string) =>
      new Request(`${ORIGIN}/auth/logout`, {
        method: "POST",
        headers: {
          cookie: me.cookieHeader,
          origin: ORIGIN,
          "content-type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ csrf }),
      });
    expect((await handleLogout(form("bad"), settings)).status).toBe(403);
    const ok = await handleLogout(form(me.session.csrf), settings);
    expect(ok.status).toBe(303);
    expect(ok.headers.get("set-cookie")).toMatch(/card_session=; .*Max-Age=0/);
  });
});
