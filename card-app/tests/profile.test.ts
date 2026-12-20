import { describe, expect, it, vi } from "vite-plus/test";
import { renderCardSvg } from "../src/cards";
import { fetchAvatarDataUri } from "../src/data/github";
import { CARD_DATA_FIXTURE } from "../src/data/fixture";

describe("profile card (card.svg)", () => {
  it("renders name, title, stack and links with the embedded avatar", () => {
    const svg = renderCardSvg("card", CARD_DATA_FIXTURE);
    for (const text of [
      "UtakataKyosui",
      "Web Frontend Engineer",
      "TypeScript",
      "WebAssembly",
      "portfolio.utakata.workers.dev",
      "zenn.dev/ayaextech_fill",
      "@UtakataKyosui@misskey.systems",
    ]) {
      expect(svg).toContain(text);
    }
    expect(svg).toContain(`src="${CARD_DATA_FIXTURE.user.avatarDataUri}"`);
    expect(svg).toContain("ui-card");
    expect(svg).toContain("ui-badge");
    // 外部リソースを参照しない
    expect(svg).not.toMatch(/(src|href)="https?:/);
  });

  it("falls back to initials without data or avatar", () => {
    for (const data of [
      null,
      { ...CARD_DATA_FIXTURE, user: { ...CARD_DATA_FIXTURE.user, avatarDataUri: null } },
    ]) {
      const svg = renderCardSvg("card", data);
      expect(svg).toContain(">UK<");
      expect(svg).not.toContain("<img");
    }
  });
});

describe("fetchAvatarDataUri", () => {
  it("requests 128px and returns a data URI", async () => {
    const fetchImpl = vi.fn(
      async (_url: string) =>
        new Response(new Uint8Array([1, 2, 3]), { headers: { "Content-Type": "image/png" } }),
    );
    const uri = await fetchAvatarDataUri(
      "https://avatars.githubusercontent.com/u/1?v=4",
      fetchImpl,
    );
    expect(uri).toBe("data:image/png;base64,AQID");
    expect(fetchImpl.mock.calls[0]?.[0]).toContain("s=128");
  });
  it("returns null on failure", async () => {
    const bad = vi.fn(async () => new Response("x", { status: 404 }));
    expect(await fetchAvatarDataUri("https://example.com/a", bad)).toBeNull();
    const html = vi.fn(async () => new Response("x", { headers: { "Content-Type": "text/html" } }));
    expect(await fetchAvatarDataUri("https://example.com/a", html)).toBeNull();
  });
});
