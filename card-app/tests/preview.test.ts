import { describe, expect, it, vi } from "vite-plus/test";
import { defaultCardConfig } from "../src/config/schema";

vi.mock("void/kv", () => ({ kv: { get: vi.fn(async () => null), put: vi.fn() } }));
vi.mock("void/env", () => ({ env: {} }));

const core = await import("../src/auth/core");
const { previewCard, PREVIEW_MAX_BYTES } = await import("../src/api/preview");

const SECRET = "test-secret-test-secret-test-secret";
const ORIGIN = "https://card.example";
const settings = { sessionSecret: SECRET, allowlist: core.parseAllowlist("UtakataKyosui") };

async function owner(login = "UtakataKyosui") {
  const { session, cookie } = await core.createSession(login, SECRET);
  return { csrf: session.csrf, cookie: cookie.split(";")[0] };
}

const noData = vi.fn(async () => null);

async function preview(
  name: string,
  body: unknown,
  headers: Record<string, string> = {},
  query = "",
): Promise<Response> {
  return previewCard(
    new Request(`${ORIGIN}/api/preview/${name}${query}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN, ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    name,
    noData,
    settings,
  );
}

describe("POST /api/preview/:name", () => {
  it("401 without a session, 403 for non-owner", async () => {
    expect((await preview("card", defaultCardConfig())).status).toBe(401);
    const other = await owner("someone");
    const res = await preview("card", defaultCardConfig(), {
      cookie: other.cookie,
      "x-csrf-token": other.csrf,
    });
    expect(res.status).toBe(403);
  });

  it("403 without or with a wrong CSRF token", async () => {
    const me = await owner();
    expect((await preview("card", defaultCardConfig(), { cookie: me.cookie })).status).toBe(403);
    expect(
      (await preview("card", defaultCardConfig(), { cookie: me.cookie, "x-csrf-token": "nope" }))
        .status,
    ).toBe(403);
  });

  it("renders the unsaved config as an uncached SVG", async () => {
    const me = await owner();
    const config = defaultCardConfig();
    config.profile.title = "Preview Title Only";
    const res = await preview("card", config, { cookie: me.cookie, "x-csrf-token": me.csrf });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/svg+xml; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("no-store");
    const svg = await res.text();
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("Preview Title Only");
  });

  it("?scheme=light|dark pins the color scheme; anything else leaves it to the viewer", async () => {
    const me = await owner();
    const h = { cookie: me.cookie, "x-csrf-token": me.csrf };
    const c = defaultCardConfig();
    const light = await (await preview("stats", c, h, "?scheme=light")).text();
    const dark = await (await preview("stats", c, h, "?scheme=dark")).text();
    const auto = await (await preview("stats", c, h, "?scheme=evil")).text();
    expect(light).not.toContain("prefers-color-scheme");
    expect(light).toContain("@media all{.st{");
    expect(dark).toContain("@media not all{.st{");
    expect(auto).toContain("@media (prefers-color-scheme:light)");
  });

  it("400 with path errors for an invalid config, and for broken JSON", async () => {
    const me = await owner();
    const h = { cookie: me.cookie, "x-csrf-token": me.csrf };
    const d = defaultCardConfig();
    const links = d.profile.links.map((l, i) =>
      i === 0 ? { ...l, url: "http://insecure.example" } : l,
    );
    const bad = { ...d, profile: { ...d.profile, links } };
    const res = await preview("card", bad, h);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ errors: ["$.profile.links[0].url: must use https"] });
    expect((await preview("card", "{", h)).status).toBe(400);
    expect((await preview("card", "x".repeat(PREVIEW_MAX_BYTES + 1), h)).status).toBe(413);
  });

  it("404 for unknown cards (after auth)", async () => {
    const me = await owner();
    const h = { cookie: me.cookie, "x-csrf-token": me.csrf };
    expect((await preview("nope", defaultCardConfig(), h)).status).toBe(404);
    expect((await preview("nope", defaultCardConfig())).status).toBe(401);
  });
});

describe("POST /api/preview/:slug (custom cards, #26)", () => {
  it("renders an unsaved custom card from the posted config; 404 if not in it", async () => {
    const me = await owner();
    const h = { cookie: me.cookie, "x-csrf-token": me.csrf };
    const c = defaultCardConfig();
    c.customCards = [
      { slug: "draft-note", title: "Unsaved", body: "hi", links: [], appearance: {} },
    ];
    const res = await preview("draft-note", c, h);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("Unsaved");
    expect((await preview("other-note", c, h)).status).toBe(404);
    expect((await preview("Bad_Slug", c, h)).status).toBe(404);
  });
});
