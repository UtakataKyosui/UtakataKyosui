import type { RepoCandidate } from "./compute";
import { computeLanguages, computeStreak, selectRecentRepos, tokyoDate } from "./compute";
import type { CardData, ContributionDay } from "./types";

export const GITHUB_LOGIN = "UtakataKyosui";
const ENDPOINT = "https://api.github.com/graphql";

type Fetch = typeof fetch;

export interface FetchOptions {
  token: string;
  login?: string;
  now?: Date;
  fetchImpl?: Fetch;
}

async function gql<T>(
  opts: FetchOptions,
  query: string,
  variables: Record<string, string | null>,
): Promise<T> {
  const res = await (opts.fetchImpl ?? fetch)(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `bearer ${opts.token}`,
      "Content-Type": "application/json",
      "User-Agent": "card-app",
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) {
    throw new Error(`GitHub GraphQL HTTP ${res.status}`);
  }
  const json = await res.json<{ data?: T; errors?: Array<{ message: string }> }>();
  if (json.errors?.length || !json.data) {
    throw new Error(
      `GitHub GraphQL error: ${json.errors?.map((e) => e.message).join("; ") ?? "no data"}`,
    );
  }
  return json.data;
}

const USER_QUERY = /* GraphQL */ `
  query ($login: String!) {
    user(login: $login) {
      login
      name
      avatarUrl
      bio
      createdAt
      pullRequests {
        totalCount
      }
      issues {
        totalCount
      }
      repositoriesContributedTo(
        contributionTypes: [COMMIT, PULL_REQUEST, ISSUE, PULL_REQUEST_REVIEW]
        includeUserRepositories: false
      ) {
        totalCount
      }
    }
  }
`;

const REPOS_QUERY = /* GraphQL */ `
  query ($login: String!, $after: String) {
    user(login: $login) {
      repositories(
        first: 100
        after: $after
        ownerAffiliations: OWNER
        isFork: false
        privacy: PUBLIC
      ) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          description
          pushedAt
          isArchived
          isFork
          isPrivate
          owner {
            login
          }
          stargazerCount
          languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

const CALENDAR_QUERY = /* GraphQL */ `
  query ($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        contributionCalendar {
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }
`;

interface UserRes {
  user: {
    login: string;
    name: string | null;
    avatarUrl: string;
    bio: string | null;
    createdAt: string;
    pullRequests: { totalCount: number };
    issues: { totalCount: number };
    repositoriesContributedTo: { totalCount: number };
  } | null;
}
interface ReposRes {
  user: {
    repositories: {
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
      nodes: Array<
        RepoCandidate & {
          stargazerCount: number;
          languages: {
            edges: Array<{ size: number; node: { name: string; color: string | null } }>;
          };
        }
      >;
    };
  };
}
interface CalendarRes {
  user: {
    contributionsCollection: {
      totalCommitContributions: number;
      contributionCalendar: {
        weeks: Array<{ contributionDays: Array<{ date: string; contributionCount: number }> }>;
      };
    };
  };
}

/** アバターを 128px で取得し data URI にする。失敗時は null (カード側でイニシャル表示)。 */
export async function fetchAvatarDataUri(
  avatarUrl: string,
  fetchImpl: (url: string, init?: RequestInit) => Promise<Response> = fetch,
): Promise<string | null> {
  try {
    const url = new URL(avatarUrl);
    url.searchParams.set("s", "128");
    const res = await fetchImpl(url.toString(), { headers: { "User-Agent": "card-app" } });
    const type = res.headers.get("Content-Type")?.split(";")[0]?.trim() ?? "";
    if (!res.ok || !type.startsWith("image/")) {
      return null;
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length === 0 || bytes.length > 200_000) {
      return null;
    }
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x80_00) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x80_00));
    }
    return `data:${type};base64,${btoa(bin)}`;
  } catch {
    return null;
  }
}

/** GitHub GraphQL から CardData を組み立てる。 */
export async function fetchCardData(opts: FetchOptions): Promise<CardData> {
  const login = opts.login ?? GITHUB_LOGIN;
  const now = opts.now ?? new Date();

  const { user } = await gql<UserRes>(opts, USER_QUERY, { login });
  if (!user) {
    throw new Error(`GitHub user not found: ${login}`);
  }

  // リポジトリ (所有・fork 以外・公開) をページング
  let stars = 0;
  const langs: Array<{ name: string; color: string | null; size: number }> = [];
  const candidates: Array<RepoCandidate> = [];
  let after: string | null = null;
  for (let page = 0; page < 20; page++) {
    const data: ReposRes = await gql<ReposRes>(opts, REPOS_QUERY, { login, after });
    const repos = data.user.repositories;
    for (const r of repos.nodes) {
      stars += r.stargazerCount;
      candidates.push(r);
      for (const e of r.languages.edges) {
        langs.push({ name: e.node.name, color: e.node.color, size: e.size });
      }
    }
    if (!repos.pageInfo.hasNextPage) {
      break;
    }
    after = repos.pageInfo.endCursor;
  }

  // contributionsCollection は 1 回 1 年まで。作成日から 1 年ずつ取得
  const days: Array<ContributionDay> = [];
  let commits = 0;
  let from = new Date(user.createdAt);
  while (from < now) {
    const to = new Date(Math.min(from.getTime() + 365 * 86_400_000, now.getTime()));
    const data = await gql<CalendarRes>(opts, CALENDAR_QUERY, {
      login,
      from: from.toISOString(),
      to: to.toISOString(),
    });
    const cc = data.user.contributionsCollection;
    commits += cc.totalCommitContributions;
    for (const w of cc.contributionCalendar.weeks) {
      for (const d of w.contributionDays) {
        days.push({ date: d.date, count: d.contributionCount });
      }
    }
    from = to;
  }

  const avatarDataUri = await fetchAvatarDataUri(user.avatarUrl, opts.fetchImpl);

  return {
    updatedAt: now.toISOString(),
    user: {
      login: user.login,
      name: user.name,
      avatarUrl: user.avatarUrl,
      avatarDataUri,
      bio: user.bio,
      createdAt: user.createdAt,
    },
    stats: {
      stars,
      commits,
      prs: user.pullRequests.totalCount,
      issues: user.issues.totalCount,
      contributedTo: user.repositoriesContributedTo.totalCount,
    },
    languages: computeLanguages(langs),
    streak: computeStreak(days, tokyoDate(now)),
    recentRepos: selectRecentRepos(candidates, user.login),
  };
}
