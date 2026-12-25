import { describe, expect, it, vi } from "vite-plus/test";
import { renderCardSvg } from "../src/cards";
import type { RepoCandidate } from "../src/data/compute";
import { cleanDescription, selectRecentRepos } from "../src/data/compute";
import { CARD_DATA_FIXTURE } from "../src/data/fixture";
import { fetchCardData } from "../src/data/github";
import type { CardData } from "../src/data/types";

const LOGIN = "UtakataKyosui";

function repo(patch: Partial<RepoCandidate> = {}): RepoCandidate {
  return {
    name: "repo",
    description: "説明",
    pushedAt: "2026-12-20T00:00:00Z",
    isArchived: false,
    isFork: false,
    isPrivate: false,
    owner: { login: LOGIN },
    ...patch,
  };
}

const names = (repos: Array<RepoCandidate>) => selectRecentRepos(repos, LOGIN).map((r) => r.name);

describe("selectRecentRepos", () => {
  it("keeps only the user's own public, active, non-fork repositories", () => {
    expect(
      names([
        repo({ name: "ok" }),
        repo({ name: "private", isPrivate: true }),
        repo({ name: "fork", isFork: true }),
        repo({ name: "archived", isArchived: true }),
        repo({ name: "org", owner: { login: "some-org" } }),
        repo({ name: "utakatakyosui" }),
        repo({ name: "never-pushed", pushedAt: null }),
        repo({ name: "broken-date", pushedAt: "nope" }),
      ]),
    ).toEqual(["ok"]);
  });

  it("sorts by push time (newest first), then by name, and caps the count", () => {
    const same = "2026-12-01T00:00:00Z";
    expect(
      names([
        repo({ name: "b", pushedAt: same }),
        repo({ name: "a", pushedAt: same }),
        repo({ name: "new", pushedAt: "2026-12-24T00:00:00+09:00" }),
        repo({ name: "c", pushedAt: same }),
        repo({ name: "d", pushedAt: same }),
        repo({ name: "e", pushedAt: same }),
      ]),
    ).toEqual(["new", "a", "b", "c", "d"]);
  });

  it("cleans descriptions", () => {
    expect(cleanDescription(" a\n\tb  c ")).toBe("a b c");
    expect(cleanDescription("a\u0000b")).toBe("a b");
    expect(cleanDescription("  ")).toBeNull();
    expect(cleanDescription(null)).toBeNull();
    expect(cleanDescription("あ".repeat(100))).toBe("あ".repeat(100));
    expect(cleanDescription("😀".repeat(101))).toBe(`${"😀".repeat(99)}…`);
  });
});

const json = (user: unknown) => new Response(JSON.stringify({ data: { user } }));

/** GraphQL の応答を偽装する。リポジトリは `pages` のとおりにページを分けて返す。 */
function fakeGitHub(pages: Array<Array<RepoCandidate>>, failAtPage = -1) {
  const cursors: Array<string | null> = [];
  const fetchImpl = vi.fn(async (_url: unknown, init?: RequestInit) => {
    if (!init?.body) {
      return new Response("x", { status: 404 }); // アバター
    }
    const body = String(init.body);
    const after = /"after":"(\d+)"/.exec(body)?.[1] ?? null;
    if (body.includes("repositories(")) {
      const page = Number(after ?? 0);
      cursors.push(after);
      if (page === failAtPage) {
        return new Response("rate limited", { status: 403 });
      }
      return json({
        repositories: {
          pageInfo: { hasNextPage: page + 1 < pages.length, endCursor: String(page + 1) },
          nodes: pages[page].map((r) => ({ ...r, stargazerCount: 1, languages: { edges: [] } })),
        },
      });
    }
    if (body.includes("contributionsCollection(")) {
      return json({
        contributionsCollection: {
          totalCommitContributions: 0,
          contributionCalendar: { weeks: [] },
        },
      });
    }
    return json({
      login: LOGIN,
      name: null,
      avatarUrl: "https://avatars.githubusercontent.com/u/0?v=4",
      bio: null,
      createdAt: "2026-12-01T00:00:00Z",
      pullRequests: { totalCount: 0 },
      issues: { totalCount: 0 },
      repositoriesContributedTo: { totalCount: 0 },
    });
  });
  const load = () =>
    fetchCardData({
      token: "t",
      now: new Date("2026-12-25T00:00:00Z"),
      fetchImpl,
    });
  return { load, cursors };
}

describe("fetchCardData: recentRepos", () => {
  it("looks at every page, without extra repository requests", async () => {
    const gh = fakeGitHub([
      [repo({ name: "old", pushedAt: "2026-01-01T00:00:00Z" })],
      [repo({ name: "new", pushedAt: "2026-12-24T00:00:00Z" })],
    ]);
    const data = await gh.load();
    expect(data.recentRepos?.map((r) => r.name)).toEqual(["new", "old"]);
    expect(data.stats.stars).toBe(2);
    expect(gh.cursors).toEqual([null, "1"]);
  });
  it("returns an empty list (not undefined) when there is nothing to show", async () => {
    expect((await fakeGitHub([[]]).load()).recentRepos).toEqual([]);
  });
  it("fails as a whole when a later page fails, so the stored value is kept", async () => {
    await expect(fakeGitHub([[repo()], [repo()]], 1).load()).rejects.toThrow("403");
  });
});

const withRepos = (recentRepos: CardData["recentRepos"]): CardData => ({
  ...CARD_DATA_FIXTURE,
  recentRepos,
});

describe("recent card (recent.svg)", () => {
  it("shows at most 3 repositories with JST dates", () => {
    const svg = renderCardSvg("recent", CARD_DATA_FIXTURE);
    // 2026-12-19T16:30Z は日本時間では翌日
    expect(svg).toContain('<span class="date">2026-12-20</span>');
    expect(svg).toContain("説明はまだありません");
    const many = Array.from({ length: 5 }, (_, i) => ({
      name: `r${i}`,
      description: null,
      pushedAt: "2026-12-20T00:00:00.000Z",
    }));
    expect(renderCardSvg("recent", withRepos(many)).match(/class="name"/g)).toHaveLength(3);
  });

  it("escapes names and descriptions", () => {
    const svg = renderCardSvg(
      "recent",
      withRepos([
        {
          name: "a",
          description: `<script>alert("x")</script> & ]]>`,
          pushedAt: "2026-12-20T00:00:00.000Z",
        },
      ]),
    );
    expect(svg).not.toContain("<script");
    expect(svg).toContain("&lt;script&gt;");
  });

  it("tells 'not fetched yet' apart from 'no repositories'", () => {
    const notYet = "まだ取得していません";
    const none = "表示できる公開リポジトリはありません";
    for (const data of [null, withRepos(undefined)]) {
      const svg = renderCardSvg("recent", data);
      expect(svg).toContain(notYet);
      expect(svg).not.toContain(none);
    }
    const empty = renderCardSvg("recent", withRepos([]));
    expect(empty).toContain(none);
    expect(empty).not.toContain(notYet);
  });
});
