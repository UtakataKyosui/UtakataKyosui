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
