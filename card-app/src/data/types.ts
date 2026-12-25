/** KV (`data:v1`) に保存するカード用データ。#11〜#14 はこれを読んで描画する。 */
export interface CardData {
  /** 取得に成功した時刻 (ISO 8601)。失敗時は前回値のまま残る。 */
  updatedAt: string;
  user: {
    login: string;
    name: string | null;
    avatarUrl: string;
    /** アバター (128px) の data URI。camo 経由の <img> は外部画像を読まないため埋め込む。取得失敗時は null / 未設定 (data:v1 の旧データ)。 */
    avatarDataUri?: string | null;
    bio: string | null;
    createdAt: string;
  };
  stats: {
    /** 自分が所有する fork 以外のリポジトリの Star 合計 */
    stars: number;
    /** 全期間のコミット数（トークンで参照できるリポジトリ分のみ） */
    commits: number;
    prs: number;
    issues: number;
    /** コミット / PR / Issue / レビューで貢献したリポジトリ数 (直近 1 年, GitHub の仕様) */
    contributedTo: number;
  };
  /** 上位 8 言語 + "Other"。percent の合計はおよそ 100。 */
  languages: Array<LanguageShare>;
  streak: StreakResult;
  /**
   * 最近 push した公開リポジトリ (#43)。新しい順に最大 5 件。
   * undefined はまだ取得していない (この項目が無かった頃の data:v1)、空配列は取得して 0 件だったことを表す。
   */
  recentRepos?: Array<RecentRepo>;
}

export interface RecentRepo {
  name: string;
  /** 公開の Description。改行と連続した空白は詰めてある。無ければ null */
  description: string | null;
  /** 最終 push の時刻 (ISO 8601)。表示は Asia/Tokyo の日付 */
  pushedAt: string;
}

export interface LanguageShare {
  name: string;
  color: string | null;
  size: number;
  percent: number;
}

export interface StreakResult {
  current: number;
  /** 現在ストリークの開始日 (YYYY-MM-DD, Asia/Tokyo)。0 日なら null */
  currentStart: string | null;
  longest: number;
  longestStart: string | null;
  longestEnd: string | null;
  totalContributions: number;
}

export interface ContributionDay {
  date: string; // YYYY-MM-DD
  count: number;
}
