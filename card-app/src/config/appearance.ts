import { SKY_VARS_DARK, SKY_VARS_LIGHT } from "../designs/sky";
import type { Appearance } from "./schema";
import { DEFAULT_APPEARANCE } from "./schema";

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export type Theme = Appearance["theme"];
export type Speed = Appearance["speed"];

export type ThemePreset = {
  /** 編集画面での表示名。 */
  label: string;
  description: string;
  /** ダーク (既定) の配色。カード共通の CSS 変数 (--sky-1 … --chip) を全部定義する。 */
  dark: string;
  /** ライト (prefers-color-scheme:light) の配色。 */
  light: string;
  /** 編集画面の見本色 [背景, 文字, アクセント]。ダーク / ライト。 */
  swatch: { dark: [string, string, string]; light: [string, string, string] };
};

/**
 * テーマのプリセット。各プリセットはダーク / ライト両方の配色を持つ。
 * "night" はデザイン側 (sky.ts) の既定と同じなので、選んでも CSS は足さない。
 */
export const THEME_PRESETS: Record<Theme, ThemePreset> = {
  night: {
    label: "海中",
    description: "既定。深い海の紺と青いアクセント",
    dark: SKY_VARS_DARK,
    light: SKY_VARS_LIGHT,
    swatch: { dark: ["#0a1626", "#e6f1fa", "#6cb6ff"], light: ["#f3f9fd", "#12283c", "#0b5cad"] },
  },
  dawn: {
    label: "夜明け",
    description: "紫からばら色へ。暖かいアクセント",
    dark: "--sky-1:#1a1426;--sky-2:#2d1c33;--neb-1:rgba(255,138,101,.20);--neb-2:rgba(196,120,255,.16);--fg:#f5ebf0;--muted:#bba9b6;--accent:#ff9e7a;--star:#ffe1d1;--line:rgba(255,158,122,.28);--ring:rgba(255,158,122,.55);--chip:rgba(255,158,122,.12);",
    light:
      "--sky-1:#fff8f2;--sky-2:#fde6e1;--neb-1:rgba(232,98,62,.12);--neb-2:rgba(160,80,200,.09);--fg:#2a1f24;--muted:#6b5560;--accent:#b8401f;--star:#d79a86;--line:rgba(184,64,31,.25);--ring:rgba(184,64,31,.45);--chip:rgba(184,64,31,.08)",
    swatch: { dark: ["#1a1426", "#f5ebf0", "#ff9e7a"], light: ["#fff8f2", "#2a1f24", "#b8401f"] },
  },
  mono: {
    label: "モノクロ",
    description: "色を抑えた白黒。星雲は控えめ",
    dark: "--sky-1:#111111;--sky-2:#1d1d1d;--neb-1:rgba(255,255,255,.06);--neb-2:rgba(255,255,255,.04);--fg:#ededed;--muted:#a3a3a3;--accent:#e5e5e5;--star:#d4d4d4;--line:rgba(255,255,255,.18);--ring:rgba(255,255,255,.45);--chip:rgba(255,255,255,.08);",
    light:
      "--sky-1:#ffffff;--sky-2:#f3f3f3;--neb-1:rgba(0,0,0,.04);--neb-2:rgba(0,0,0,.03);--fg:#171717;--muted:#525252;--accent:#262626;--star:#a3a3a3;--line:rgba(0,0,0,.14);--ring:rgba(0,0,0,.4);--chip:rgba(0,0,0,.05)",
    swatch: { dark: ["#111111", "#ededed", "#e5e5e5"], light: ["#ffffff", "#171717", "#262626"] },
  },
};

/** アニメーションの時間に掛ける倍率。遅い = 時間を長く。 */
export const SPEED_FACTOR: Record<Speed, number> = { slow: 1.6, normal: 1, fast: 0.6 };

/**
 * 見た目の設定を、カード CSS の末尾に足す CSS にする。既定値なら空文字 (出力は変わらない)。
 * CSS に入る利用者の値は検証済みの #rrggbb だけ (念のためここでも再確認する)。
 * 速さは CSS 全体の時間を書き換えるので、ここではなく scaleAnimationTimes で扱う。
 */
export function appearanceCss(scope: string, a: Appearance): string {
  const out: Array<string> = [];
  if (a.theme !== DEFAULT_APPEARANCE.theme && a.theme in THEME_PRESETS) {
    const p = THEME_PRESETS[a.theme];
    out.push(`.${scope}{${p.dark}}`, `@media (prefers-color-scheme:light){.${scope}{${p.light}}}`);
  }
  if (a.accent !== DEFAULT_APPEARANCE.accent && a.accent !== null && HEX_RE.test(a.accent)) {
    // ライト / ダーク両方の --accent を上書きする (後に書いたものが勝つ)
    out.push(`.${scope}{--accent:${a.accent}}`);
  }
  if (!a.animation) {
    out.push(".svg-root *,.svg-root *::before,.svg-root *::after{animation:none!important}");
  }
  return out.length > 0 ? `${out.join("\n")}\n` : "";
}

const ANIM_DECL_RE = /(animation(?:-duration|-delay)?\s*:)([^;}]*)/g;
const TIME_RE = /(^|[\s,(])(\d*\.?\d+)(ms|s)(?![\w-])/g;
const VAR_RE = /var\(--[\w-]+(?:,[^()]*)?\)/g;

/**
 * CSS 中のすべての animation / animation-duration / animation-delay の時間に factor を掛ける。
 * 時間のリテラル (`.6s`, `120ms`) は値を書き換え、`var(--delay,0s)` のような変数
 * (インライン style で段差をつける値) は `calc(var(...)*factor)` で包む。
 * 長さと遅延を同じ倍率で伸縮するので、要素が出る順番と間合いは保たれる。
 * factor が 1 なら入力をそのまま返す (既定の出力は 1 バイトも変わらない)。
 * prefers-reduced-motion の `animation:none!important` は時間を含まないので影響しない。
 */
export function scaleAnimationTimes(css: string, factor: number): string {
  if (factor === 1 || !Number.isFinite(factor) || factor <= 0) {
    return css;
  }
  return css.replaceAll(ANIM_DECL_RE, (_m, prop: string, value: string) => {
    const scaled = value
      .replaceAll(
        TIME_RE,
        (_t, pre: string, num: string, unit: string) =>
          `${pre}${Number((Number(num) * factor).toFixed(3))}${unit}`,
      )
      .replaceAll(VAR_RE, (v) => `calc(${v}*${factor})`);
    return `${prop}${scaled}`;
  });
}

/** 速さの設定を倍率にする。 */
export function speedFactor(a: Pick<Appearance, "speed">): number {
  return SPEED_FACTOR[a.speed] ?? 1;
}

/**
 * デザインの CSS に見た目の設定を重ね、renderSvgCard に渡すオプション (css / speed) にする。
 * 組み込みカードもカスタムカード (#26) もこれを通せば、テーマ・アクセント・アニメーション・速さが揃って効く。
 */
export function withAppearance(
  css: string,
  scope: string,
  a: Appearance,
): { css: string; speed: number } {
  return { css: css + appearanceCss(scope, a), speed: speedFactor(a) };
}
