// 編集画面のブラウザ側ロジックのうち、DOM に依存しない部分 (テスト対象)。

/** 検証エラーを「パス → メッセージ一覧」にしたもの。パスは `$.profile.links[0].url` の形。 */
export type FieldErrors = ReadonlyMap<string, ReadonlyArray<string>>;

/**
 * `validateCardConfig` / API の `errors` (`"<path>: <message>"`) をパスごとにまとめる。
 * パスの形でない文字列 (例: `"body: invalid JSON"`) は `"$"` (全体のエラー) に入れる。
 */
export function groupErrors(errors: ReadonlyArray<string>): FieldErrors {
  const out = new Map<string, Array<string>>();
  for (const e of errors) {
    const m = /^(\$[^\s:]*): (.*)$/s.exec(e);
    const path = m ? m[1] : "$";
    const msg = m ? m[2] : e;
    const list = out.get(path) ?? [];
    list.push(msg);
    out.set(path, list);
  }
  return out;
}

/** そのパスちょうどのエラー。 */
export function errorsAt(errors: FieldErrors, path: string): ReadonlyArray<string> {
  return errors.get(path) ?? [];
}

/**
 * そのパスとその配下 (`$.profile` なら `$.profile.title` や `$.profile.links[0].url`) のエラー。
 * セクション単位で「ここにエラーがある」と出すのに使う。
 */
export function errorsUnder(
  errors: FieldErrors,
  prefix: string,
): Array<{ path: string; message: string }> {
  const out: Array<{ path: string; message: string }> = [];
  for (const [path, msgs] of errors) {
    if (path === prefix || path.startsWith(`${prefix}.`) || path.startsWith(`${prefix}[`)) {
      for (const message of msgs) {
        out.push({ path, message });
      }
    }
  }
  return out;
}

/** キーの順序に依存しない比較用の文字列 (JSON 互換の値のみ想定)。 */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) => {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
    }
    return v;
  });
}

/** 保存済みの設定から変わっているか。 */
export function isDirty(saved: unknown, draft: unknown): boolean {
  return canonicalJson(saved) !== canonicalJson(draft);
}

// ---- 一覧 (スタック・リンクなど) を編集するための純粋関数 ----

/** 文字数 (サロゲートペアを 1 文字と数える。検証の数え方と同じ)。 */
export function charCount(text: string): number {
  return Array.from(text).length;
}

/** i 番目を delta (-1 = 上へ / +1 = 下へ) だけ動かした新しい配列。範囲外なら元の配列を返す。 */
export function moveItem<T>(list: ReadonlyArray<T>, index: number, delta: number): Array<T> {
  const to = index + delta;
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) {
    return [...list];
  }
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(to, 0, item);
  return next;
}

/** i 番目を置き換えた新しい配列。 */
export function replaceAt<T>(list: ReadonlyArray<T>, index: number, item: T): Array<T> {
  return list.map((x, i) => (i === index ? item : x));
}

/** i 番目を除いた新しい配列。 */
export function removeAt<T>(list: ReadonlyArray<T>, index: number): Array<T> {
  return list.filter((_, i) => i !== index);
}

/** 保存の応答を受けたときの下書き。保存中に編集が続いていたら、その下書きを残す。 */
export function draftAfterSave<T>(current: T, submitted: T, saved: T): T {
  return current === submitted ? saved : current;
}
