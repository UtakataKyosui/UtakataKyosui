import type { Appearance } from "./schema";
import { DEFAULT_APPEARANCE } from "./schema";

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

/**
 * 見た目の設定を、カード CSS の末尾に足す CSS にする。既定値なら空文字 (出力は変わらない)。
 * CSS に入る利用者の値は検証済みの #rrggbb だけ (念のためここでも再確認する)。
 */
export function appearanceCss(scope: string, a: Appearance): string {
  const out: Array<string> = [];
  if (a.accent !== DEFAULT_APPEARANCE.accent && a.accent !== null && HEX_RE.test(a.accent)) {
    // ライト / ダーク両方の --accent を上書きする (後に書いたものが勝つ)
    out.push(`.${scope}{--accent:${a.accent}}`);
  }
  if (!a.animation) {
    out.push(".svg-root *,.svg-root *::before,.svg-root *::after{animation:none!important}");
  }
  return out.length > 0 ? `${out.join("\n")}\n` : "";
}
