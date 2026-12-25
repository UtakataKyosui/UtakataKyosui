import type { CardData } from "./types";

/** テスト・ローカル開発用の CardData。 */
export const CARD_DATA_FIXTURE: CardData = {
  updatedAt: "2026-12-20T00:00:00.000Z",
  user: {
    login: "UtakataKyosui",
    name: "Utakata Kyosui",
    avatarUrl: "https://avatars.githubusercontent.com/u/0?v=4",
    // 1x1 の透明 GIF。描画テスト用
    avatarDataUri: "data:image/gif;base64,R0lGODlhAQABAAAAACw=",
    bio: "fixture",
    createdAt: "2020-04-01T00:00:00Z",
  },
  stats: { stars: 123, commits: 4567, prs: 89, issues: 34, contributedTo: 12 },
  languages: [
    { name: "TypeScript", color: "#3178c6", size: 600, percent: 60 },
    { name: "Rust", color: "#dea584", size: 250, percent: 25 },
    { name: "Other", color: null, size: 150, percent: 15 },
  ],
  streak: {
    current: 5,
    currentStart: "2026-12-15",
    longest: 42,
    longestStart: "2025-01-01",
    longestEnd: "2025-02-11",
    totalContributions: 3210,
  },
  recentRepos: [
    {
      name: "Utakata-UI",
      description: "Lism CSS × Base UI を使った UI フレームワーク",
      pushedAt: "2026-12-19T16:30:00.000Z",
    },
    {
      name: "voice-compass",
      description: "ASMR風の音源を作成するためのソフトウェア",
      pushedAt: "2026-12-18T03:00:00.000Z",
    },
    { name: "GearMesh", description: null, pushedAt: "2026-12-15T09:00:00.000Z" },
  ],
};
