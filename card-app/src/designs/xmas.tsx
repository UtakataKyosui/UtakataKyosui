// クリスマスカードのデザイン (GET /cards/<slug>.svg、design: "xmas")。
// 年賀状と同じ縦長のはがき。上に場面 (xmas-scenes.tsx)、手前の雪原に見出し・本文・フッターを載せる。
// 年賀状と同じくリンクは出さない (カードに保存されていても描かない)。
import { Card } from "@utakata-ui/react";
import { withAppearance } from "../config/appearance";
import type {
  Appearance,
  CardConfig,
  CustomCard,
  XmasOptions,
  XmasPalette,
  XmasScene,
} from "../config/schema";
import { DEFAULT_CARD_CONFIG, resolveCustomAppearance } from "../config/schema";
import { anim, delay } from "../render/motion";
import { renderSvgCard } from "../render/svg";
import type { CustomRenderOptions } from "./custom";
import { wrappedLineCount } from "./custom";
import { PROFILE } from "./profile";
import { XMAS_GROUND, XmasScenery, xmasSceneCss } from "./xmas-scenes";

/** はがきの比率 (100:148)。年賀状と同じ大きさ。 */
export const XMAS_SIZE = { width: 360, height: 532 } as const;

/** 寸法 (px)。行数の計算と CSS の両方で使う。 */
const M = {
  pad: 26,
  bottom: 22,
  text: XMAS_GROUND + 38, // 文字の始まり
  title: 44,
  gap: 6,
  bodyFont: 13.5,
  bodyLine: 21,
  footer: 14,
} as const;

const TEXT_WIDTH = XMAS_SIZE.width - M.pad * 2;
const TITLE_FONT = { max: 35, min: 13 } as const;
const TITLE_LINE = 1.15;
const TITLE_WIDTH = TEXT_WIDTH - 6;

/** 見出しが決まった高さに収まる最大の文字の大きさ (長ければ折り返して縮める)。 */
export function xmasTitleFontSize(title: string): number {
  for (let size: number = TITLE_FONT.max; size > TITLE_FONT.min; size--) {
    if (wrappedLineCount(title, size, TITLE_WIDTH) * size * TITLE_LINE <= M.title) {
      return size;
    }
  }
  return TITLE_FONT.min;
}

/** 本文に使える行数。 */
export function xmasBodyMaxLines(): number {
  const fixed = M.text + M.title + M.gap * 2 + M.footer + M.bottom;
  return Math.max(0, Math.floor((XMAS_SIZE.height - fixed) / M.bodyLine));
}

/** 本文の行数 (折り返し込み) と、はみ出して … になるか。 */
export function xmasBodyLayout(card: Pick<CustomCard, "body">): {
  lines: number;
  clamped: boolean;
} {
  const all =
    card.body.trim() === ""
      ? 0
      : card.body.split("\n").reduce((n, p) => n + wrappedLineCount(p, M.bodyFont, TEXT_WIDTH), 0);
  const max = xmasBodyMaxLines();
  return { lines: Math.min(all, max), clamped: all > max };
}

/** クリスマスの年。1 月は前の年 (年明けに配色などを直しても年が変わらないように)、それ以外はその年。 */
export function xmasYear(now: Date = new Date()): number {
  const y = now.getUTCFullYear();
  return now.getUTCMonth() === 0 ? y - 1 : y;
}

/** 場面の表示名 (編集欄)。 */
export const XMAS_SCENE_LABELS: Record<XmasScene, { label: string; description: string }> = {
  tree: { label: "ツリー", description: "電飾のついた大きなツリーと贈り物" },
  gift: { label: "プレゼント", description: "開いた箱から飾りが飛び出す" },
  village: { label: "雪の村", description: "窓に灯りのともる家と月" },
};

// 雪原と文字の色は地の色によらず共通。暗い表示では雪を少し沈ませる
const COMMON_DARK =
  "--x-snow:#e9f0f5;--x-snow-shade:#bccddb;--x-cast:rgba(28,58,84,.28);--x-fir:#2f7d57;--x-gold:#f2b63c;--x-window:#ffd36b;--x-moon:#fbf1d2;--x-smoke:rgba(233,240,245,.7);--x-flake:#fff;--fg:#21323f;--muted:#4d6272;";
const COMMON_LIGHT =
  "--x-snow:#ffffff;--x-snow-shade:#d6e3ec;--x-cast:rgba(40,80,110,.2);--x-fir:#37906a;--x-gold:#f4b93f;--x-window:#ffe08a;--x-moon:#fffbea;--x-smoke:rgba(255,255,255,.8);--x-flake:#fff;--fg:#21323f;--muted:#566b7a;";

/** 地の色 (空の色)。暗い表示では夜、明るい表示では夕暮れの明るさにする。 */
export const XMAS_PALETTE_PRESETS: Record<
  XmasPalette,
  { label: string; dark: string; light: string; swatch: [string, string, string] }
> = {
  green: {
    label: "緑",
    dark: "--sky-1:#0e3b36;--sky-2:#1f625a;--x-hill-far:#2f7a70;--x-hill:#5f9e95;--x-berry:#cf3b3f;--accent:#b02a30;",
    light:
      "--sky-1:#5fa79b;--sky-2:#9ccbc0;--x-hill-far:#b4d9d0;--x-hill:#cfe7e1;--x-berry:#d6413f;--accent:#b52b30;",
    swatch: ["#1f625a", "#e9f0f5", "#cf3b3f"],
  },
  red: {
    label: "赤",
    dark: "--sky-1:#7d1a26;--sky-2:#ad3038;--x-hill-far:#c25656;--x-hill:#d98d87;--x-berry:#c22f3a;--accent:#a3222d;",
    light:
      "--sky-1:#d8565a;--sky-2:#ee938a;--x-hill-far:#f3b0a6;--x-hill:#f8d0c8;--x-berry:#c9343d;--accent:#ad2631;",
    swatch: ["#ad3038", "#e9f0f5", "#2f7d57"],
  },
  night: {
    label: "夜空",
    dark: "--sky-1:#111d42;--sky-2:#2a4378;--x-hill-far:#3d5b93;--x-hill:#7090bd;--x-berry:#d2434a;--accent:#24427e;",
    light:
      "--sky-1:#6f9bd3;--sky-2:#adc9ea;--x-hill-far:#c0d6ef;--x-hill:#d8e6f5;--x-berry:#d6454b;--accent:#2b549b;",
    swatch: ["#2a4378", "#e9f0f5", "#f2b63c"],
  },
};

/**
 * 見た目の設定を重ねる。文字は雪の上に載るので、夜空向けのテーマの配色は使わず、
 * 選んだ地の色を必ず最後に置く。アクセント色を指定していれば見出しだけその色にする。
 */
function xmasStyle(palette: XmasPalette, a: Appearance): { css: string; speed: number } {
  const base = withAppearance(css, "xmas", a);
  const p = XMAS_PALETTE_PRESETS[palette];
  const accent = a.accent !== null && /^#[0-9a-fA-F]{6}$/.test(a.accent) ? a.accent : null;
  return {
    ...base,
    css: `${base.css}.xmas{${COMMON_DARK}${p.dark}}\n@media (prefers-color-scheme:light){.xmas{${COMMON_LIGHT}${p.light}}}\n${
      accent ? `.xmas{--accent:${accent}}\n` : ""
    }`,
  };
}

/** クリスマスカードの設定に既定値を埋めたもの。 */
export type ResolvedXmas = Required<XmasOptions>;

export function resolveXmas(
  card: Pick<CustomCard, "xmas">,
  opts: { login?: string; now?: Date } = {},
): ResolvedXmas {
  const o = card.xmas ?? {};
  return {
    year: o.year ?? xmasYear(opts.now),
    sender: o.sender ?? `@${opts.login ?? PROFILE.login}`,
    scene: o.scene ?? "tree",
    snow: o.snow ?? true,
    palette: o.palette ?? "green",
  };
}

// 丸ゴシック。iPhone / Mac では英字が SF Rounded、日本語がヒラギノ丸ゴになる
const ROUNDED = `ui-rounded,"SF Pro Rounded","Hiragino Maru Gothic ProN","Zen Maru Gothic","M PLUS Rounded 1c","Hiragino Sans","Noto Sans JP","Noto Sans CJK JP",system-ui,sans-serif`;

const css = `
.xmas{--ui-card-background:linear-gradient(var(--sky-1),var(--sky-2) 58%);--ui-card-border:0;--ui-card-padding:${M.text}px ${M.pad}px ${M.bottom}px;--ui-card-gap:${M.gap}px;
  position:relative;overflow:hidden;height:100%;color:var(--fg);isolation:isolate;display:flex;flex-direction:column;font-family:${ROUNDED}}
${xmasSceneCss}
.xmas::after{content:"";position:absolute;inset:0;z-index:2;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(40,70,95,.2);pointer-events:none}
.xmas-title.ui-card__title{position:relative;z-index:1;flex:none;height:${M.title}px;display:flex;align-items:center;
  font-size:${TITLE_FONT.max}px;line-height:${TITLE_LINE};font-weight:800;letter-spacing:-.01em;font-family:${ROUNDED};color:var(--accent);overflow-wrap:anywhere}
.xmas-body{position:relative;z-index:1;margin:0;font-size:${M.bodyFont}px;line-height:${M.bodyLine}px;color:var(--fg);white-space:pre-wrap;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}
.xmas-foot{position:relative;z-index:1;flex:none;margin-top:auto;display:flex;justify-content:space-between;gap:12px;font-size:12px;line-height:${M.footer}px;color:var(--muted);font-weight:600}
.xmas-foot > span{white-space:nowrap}
.xmas-foot > span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis}
`;

export type XmasRenderOptions = CustomRenderOptions & {
  /** 年の表示に使う日時。省略時は現在。テストで固定するため。 */
  now?: Date;
};

/** クリスマスのデザイン (縦長のはがき) でカスタムカードを描く。 */
export function renderXmasSvg(
  card: CustomCard,
  config: CardConfig = DEFAULT_CARD_CONFIG,
  opts: XmasRenderOptions = {},
): string {
  const body = xmasBodyLayout(card);
  const x = resolveXmas(card, opts);
  return renderSvgCard(
    <Card.Root className="xmas">
      <XmasScenery scene={x.scene} snow={x.snow} />
      <Card.Title
        level="1"
        className={`xmas-title ${anim.fadeIn}`}
        style={{ ...delay(2), fontSize: `${xmasTitleFontSize(card.title)}px` }}
      >
        <span>{card.title}</span>
      </Card.Title>
      {body.lines > 0 ? (
        <p
          className={`xmas-body ${anim.fadeIn}`}
          style={{ ...delay(4), WebkitLineClamp: body.lines }}
        >
          {card.body}
        </p>
      ) : null}
      <div className={`xmas-foot ${anim.fadeIn}`} style={delay(6)}>
        <span>{x.sender}</span>
        <span>{x.year}年12月25日</span>
      </div>
    </Card.Root>,
    {
      ...XMAS_SIZE,
      title: [card.title, card.body.replaceAll("\n", " "), x.sender]
        .filter((s) => s.trim() !== "")
        .join(". "),
      ...xmasStyle(x.palette, resolveCustomAppearance(config, card)),
    },
  );
}
