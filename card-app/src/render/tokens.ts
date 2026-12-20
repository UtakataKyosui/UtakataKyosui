// Utakata-UI のデザイントークン（@utakata-ui/react@1.1.0 styles.css の `@layer utakata.tokens`）。
// 値は tests/render.test.ts で配布 CSS と突き合わせ、パッケージ更新時のずれを検出する。

export type ColorTokens = {
  primary: string;
  onPrimary: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  danger: string;
  series: readonly [string, string, string, string, string, string];
};

export const lightColors: ColorTokens = {
  primary: "#2357c6",
  onPrimary: "#fff",
  surface: "#fff",
  text: "#1c2432",
  muted: "#596579",
  border: "#8993a5",
  danger: "#b42318",
  series: ["#2357c6", "#b54708", "#067647", "#7e22ce", "#c11574", "#596579"],
};

export const darkColors: ColorTokens = {
  primary: "#9bb9ff",
  onPrimary: "#101a30",
  surface: "#1c2432",
  text: "#f0f3f9",
  muted: "#c1cad8",
  border: "#748099",
  danger: "#ffb4ab",
  series: ["#9bb9ff", "#fdb022", "#6ce9a6", "#d6bbfb", "#fda29b", "#c1cad8"],
};

/** コンポーネント CSS に書かれている寸法（rem は 16px 換算）。 */
export const space = { xs: 4, sm: 8, md: 16, card: 20 } as const;
export const radius = { control: 6, card: 12, pill: 999 } as const;
export const fontSize = { xs: 12, sm: 14, md: 16, lg: 18, xl: 24 } as const;

/** Web フォントは camo 経由の <img> では読み込めないため、システムフォントに頼る。 */
export const fontFamily =
  'system-ui, -apple-system, "Segoe UI", "Hiragino Sans", "Noto Sans JP", sans-serif';
export const monoFontFamily = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

function vars(c: ColorTokens): string {
  return [
    `--ui-color-primary:${c.primary}`,
    `--ui-color-on-primary:${c.onPrimary}`,
    `--ui-color-surface:${c.surface}`,
    `--ui-color-text:${c.text}`,
    `--ui-color-muted:${c.muted}`,
    `--ui-color-border:${c.border}`,
    `--ui-color-danger:${c.danger}`,
    ...c.series.map((v, i) => `--ui-chart-series-${i + 1}:${v}`),
    `--ui-radius-control:${radius.control}px`,
  ].join(";");
}

/**
 * トークンを CSS 変数として宣言する。`<img>` 内の SVG でも prefers-color-scheme は
 * 表示側（GitHub のテーマ設定ではなく OS/ブラウザ）に従う。
 */
export function tokenCss(scope: string): string {
  return `${scope}{${vars(lightColors)}}@media (prefers-color-scheme:dark){${scope}{${vars(darkColors)}}}`;
}
