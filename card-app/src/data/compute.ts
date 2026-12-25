import type { ContributionDay, LanguageShare, RecentRepo, StreakResult } from "./types";

export const TIME_ZONE = "Asia/Tokyo";

/** Asia/Tokyo での日付 (YYYY-MM-DD)。 */
export function tokyoDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * 現在 / 最長ストリークを計算する。日付は GitHub カレンダー (ユーザーのタイムゾーン = Asia/Tokyo 想定) の YYYY-MM-DD。
 * 今日がまだ 0 件でも現在ストリークは途切れない (昨日まで続いていれば継続扱い)。
 * 今日より後の日は無視する。
 */
export function computeStreak(days: Array<ContributionDay>, today: string): StreakResult {
  const sorted = [...new Map(days.map((d) => [d.date, d.count])).entries()]
    .filter(([date]) => date <= today)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

  let total = 0;
  let longest = 0;
  let longestStart: string | null = null;
  let longestEnd: string | null = null;
  let run = 0;
  let runStart: string | null = null;
  let prev: string | null = null;

  for (const [date, count] of sorted) {
    total += count;
    const contiguous = prev !== null && addDays(prev, 1) === date;
    if (count > 0) {
      if (run > 0 && contiguous) {
        run += 1;
      } else {
        run = 1;
        runStart = date;
      }
      if (run > longest) {
        longest = run;
        longestStart = runStart;
        longestEnd = date;
      }
    } else {
      run = 0;
    }
    prev = date;
  }

  // 現在ストリーク: 今日 (>0 なら) または昨日で終わる連続区間
  const counts = new Map(sorted);
  let cursor = (counts.get(today) ?? 0) > 0 ? today : addDays(today, -1);
  let current = 0;
  let currentStart: string | null = null;
  while ((counts.get(cursor) ?? 0) > 0) {
    current += 1;
    currentStart = cursor;
    cursor = addDays(cursor, -1);
  }

  return { current, currentStart, longest, longestStart, longestEnd, totalContributions: total };
}

export function addDays(date: string, delta: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** 言語サイズを集計し、上位 `top` 件 + "Other" の割合にする。 */
export function computeLanguages(
  entries: Array<{ name: string; color: string | null; size: number }>,
  top = 8,
): Array<LanguageShare> {
  const totals = new Map<string, { color: string | null; size: number }>();
  for (const e of entries) {
    const cur = totals.get(e.name);
    totals.set(e.name, { color: cur?.color ?? e.color, size: (cur?.size ?? 0) + e.size });
  }
  const all = [...totals.entries()]
    .flatMap(([name, v]) => (v.size > 0 ? [{ name, ...v }] : []))
    .sort((a, b) => b.size - a.size || a.name.localeCompare(b.name));
  const sum = all.reduce((s, l) => s + l.size, 0);
  if (sum === 0) {
    return [];
  }
  const pct = (n: number) => Math.round((n / sum) * 1000) / 10;
  const head = all.slice(0, top).map((l) => ({ ...l, percent: pct(l.size) }));
  const restSize = all.slice(top).reduce((s, l) => s + l.size, 0);
  if (restSize > 0) {
    head.push({ name: "Other", color: null, size: restSize, percent: pct(restSize) });
  }
  return head;
}

/** 最近 push したリポジトリを選ぶための入力 (GraphQL の Repository の一部)。 */
export interface RepoCandidate {
  name: string;
  description: string | null;
  pushedAt: string | null;
  isArchived: boolean;
  isFork: boolean;
  isPrivate: boolean;
  owner: { login: string };
}

const DESCRIPTION_MAX = 100;

/** 改行と連続した空白を 1 つの空白にし、100 文字を超えたら先頭 99 文字 + "…" にする。空なら null。 */
export function cleanDescription(text: string | null): string | null {
  // 制御文字は XML に入れられないので空白として扱う
  // oxlint-disable-next-line no-control-regex -- 制御文字の置き換えが目的
  const chars = Array.from((text ?? "").replaceAll(/[\s\u0000-\u001f\u007f]+/g, " ").trim());
  if (chars.length === 0) {
    return null;
  }
  return chars.length > DESCRIPTION_MAX
    ? `${chars.slice(0, DESCRIPTION_MAX - 1).join("")}…`
    : chars.join("");
}

/**
 * 最近 push した順に最大 `max` 件を選ぶ (#43)。
 * 本人が所有する公開リポジトリだけを対象にし、fork・アーカイブ・プロフィール自身 (ログイン名と同名) は除く。
 * GraphQL の引数でも絞っているが、公開カードに載る値なので 1 件ずつ確かめる。
 * 同じ時刻なら名前の順にして、データが同じなら結果も同じになるようにする。
 */
export function selectRecentRepos(
  repos: ReadonlyArray<RepoCandidate>,
  login: string,
  max = 5,
): Array<RecentRepo> {
  const self = login.toLowerCase();
  return repos
    .flatMap((r) => {
      const time = r.pushedAt === null ? Number.NaN : Date.parse(r.pushedAt);
      const listed =
        !r.isPrivate &&
        !r.isFork &&
        !r.isArchived &&
        r.owner.login.toLowerCase() === self &&
        r.name.toLowerCase() !== self &&
        Number.isFinite(time);
      return listed ? [{ time, name: r.name, description: r.description }] : [];
    })
    .sort((a, b) => b.time - a.time || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .slice(0, max)
    .map((r) => ({
      name: r.name,
      description: cleanDescription(r.description),
      pushedAt: new Date(r.time).toISOString(),
    }));
}
