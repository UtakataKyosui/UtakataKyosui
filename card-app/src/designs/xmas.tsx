// クリスマスカードのデザイン (GET /cards/<slug>.svg、design: "xmas")。
// 年賀状と同じ縦長のはがき。上から電飾、ツリー、見出し (横書き)、本文、フッター。
// 年賀状と同じくリンクは出さない (カードに保存されていても描かない)。
import { Card, Separator } from "@utakata-ui/react";
import { withAppearance } from "../config/appearance";
import type {
  Appearance,
  CardConfig,
  CustomCard,
  XmasOptions,
  XmasPalette,
} from "../config/schema";
import { DEFAULT_CARD_CONFIG, resolveCustomAppearance } from "../config/schema";
import { anim, delay } from "../render/motion";
import { renderSvgCard } from "../render/svg";
import type { CustomRenderOptions } from "./custom";
import { wrappedLineCount } from "./custom";
import { PROFILE } from "./profile";
import { makeStars, starStyle } from "./sky";

/** はがきの比率 (100:148)。年賀状と同じ大きさ。 */
export const XMAS_SIZE = { width: 360, height: 532 } as const;

/** 寸法 (px)。行数の計算と CSS の両方で使う。 */
const M = {
  pad: 26,
  eyebrow: 14,
  hero: 206, // 電飾とツリーの領域
  title: 54,
  gap: 11,
  bodyFont: 13,
  bodyLine: 21,
  footer: 14,
} as const;

const TEXT_WIDTH = XMAS_SIZE.width - M.pad * 2;
const TITLE_FONT = { max: 38, min: 14 } as const;
const TITLE_LINE = 1.2;
// 斜体は右にはみ出すので、少し狭く見積もる
const TITLE_WIDTH = TEXT_WIDTH - 20;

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
  const fixed = M.pad * 2 + M.eyebrow + M.hero + M.title + 1 + M.footer + M.gap * 5;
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

/** 上の英文の既定値。 */
export function xmasGreeting(year: number): string {
  return `DECEMBER 25, ${year}`;
}

const GREEN_DARK =
  "--sky-1:#12402f;--sky-2:#07211a;--neb-1:rgba(255,214,130,.20);--neb-2:rgba(255,255,255,.06);--fg:#f7f3e8;--muted:#bcd0c0;--accent:#f0cd7a;--star:#ffffff;--line:rgba(240,205,122,.42);--ring:rgba(240,205,122,.7);--chip:rgba(240,205,122,.14);--tree-1:#3f9c69;--tree-2:#2a7a50;--snow:#e9f2ee;--gift:#d8433b;";
const GREEN_LIGHT =
  "--sky-1:#fbfaf3;--sky-2:#e6f0e4;--neb-1:rgba(240,190,90,.22);--neb-2:rgba(18,64,47,.06);--fg:#17372a;--muted:#4c6a5b;--accent:#94690f;--star:#a9c4b6;--line:rgba(148,105,15,.4);--ring:rgba(148,105,15,.6);--chip:rgba(148,105,15,.1);--tree-1:#2f8a59;--tree-2:#1f6b43;--snow:#ffffff;--gift:#c5322b;";

/** 地の色 (緑 / 赤 / 夜空)。それぞれダーク (既定) とライトの配色を持つ。 */
export const XMAS_PALETTE_PRESETS: Record<
  XmasPalette,
  { label: string; dark: string; light: string; swatch: [string, string, string] }
> = {
  green: { label: "緑", dark: "", light: "", swatch: ["#12402f", "#f0cd7a", "#d8433b"] },
  red: {
    label: "赤",
    dark: "--sky-1:#8a1a22;--sky-2:#430a10;--neb-1:rgba(255,214,130,.20);--neb-2:rgba(255,255,255,.06);--fg:#fff5ea;--muted:#eac6bb;--accent:#f5d283;--star:#ffffff;--line:rgba(245,210,131,.45);--ring:rgba(245,210,131,.7);--chip:rgba(245,210,131,.14);--tree-1:#3f9c69;--tree-2:#2a7a50;--snow:#f8ebe6;--gift:#f5d283;",
    light:
      "--sky-1:#fffaf5;--sky-2:#fbe3de;--neb-1:rgba(240,190,90,.22);--neb-2:rgba(138,26,34,.06);--fg:#4a1216;--muted:#85504f;--accent:#a81f29;--star:#e3b1ab;--line:rgba(168,31,41,.35);--ring:rgba(168,31,41,.55);--chip:rgba(168,31,41,.08);--tree-1:#2f8a59;--tree-2:#1f6b43;--snow:#ffffff;--gift:#c5322b;",
    swatch: ["#8a1a22", "#f5d283", "#3f9c69"],
  },
  night: {
    label: "夜空",
    dark: "--sky-1:#182a55;--sky-2:#0a1230;--neb-1:rgba(150,190,255,.20);--neb-2:rgba(255,255,255,.06);--fg:#eef3ff;--muted:#b4c1de;--accent:#ffdf94;--star:#ffffff;--line:rgba(180,205,255,.38);--ring:rgba(180,205,255,.6);--chip:rgba(180,205,255,.12);--tree-1:#4b93a0;--tree-2:#2f6f80;--snow:#dfe9fb;--gift:#d8566a;",
    light:
      "--sky-1:#f7faff;--sky-2:#dde8f8;--neb-1:rgba(255,220,140,.25);--neb-2:rgba(24,42,85,.06);--fg:#182a55;--muted:#50618a;--accent:#33589c;--star:#a9bfe3;--line:rgba(51,88,156,.35);--ring:rgba(51,88,156,.55);--chip:rgba(51,88,156,.08);--tree-1:#3c8492;--tree-2:#286473;--snow:#ffffff;--gift:#c8455a;",
    swatch: ["#182a55", "#ffdf94", "#4b93a0"],
  },
};

/** デザインの CSS に見た目の設定を重ねる。順番は年賀状と同じ (テーマ → 地の色 → アクセント)。 */
function xmasStyle(palette: XmasPalette, a: Appearance): { css: string; speed: number } {
  const base = withAppearance(css, "xmas", a);
  const p = XMAS_PALETTE_PRESETS[palette];
  if (!p.dark) {
    return base;
  }
  const accent = a.accent !== null && /^#[0-9a-fA-F]{6}$/.test(a.accent) ? a.accent : null;
  return {
    ...base,
    css: `${base.css}.xmas{${p.dark}}\n@media (prefers-color-scheme:light){.xmas{${p.light}}}\n${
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
  const year = o.year ?? xmasYear(opts.now);
  return {
    year,
    sender: o.sender ?? `@${opts.login ?? PROFILE.login}`,
    greeting: o.greeting ?? xmasGreeting(year),
    tree: o.tree ?? true,
    lights: o.lights ?? true,
    snow: o.snow ?? true,
    palette: o.palette ?? "green",
  };
}

// 雪。見出しと本文の上は避ける
const SNOW = makeStars(34, 1225, (x, y) => (y > 54 && y < 95) || (x > 30 && x < 70 && y > 14));

// 電飾の玉 (コードに沿って等間隔)
const BULB_COLORS = ["#ff6b5e", "#ffd166", "#6fd39b", "#7fb8ff"] as const;
const BULBS = Array.from({ length: 11 }, (_, i) => {
  const t = (i + 0.5) / 11;
  // コードの 2 次ベジェ曲線 (0,4)-(154,40)-(308,4) の上の点
  const y = 4 * (1 - t) ** 2 + 2 * 40 * t * (1 - t) + 4 * t ** 2;
  return { x: Math.round(t * 3080) / 10, y: Math.round(y * 10) / 10, i };
});

// ツリーの飾り玉
const ORNAMENTS = [
  { x: 74, y: 58, c: "#ff6b5e" },
  { x: 89, y: 66, c: "#ffd166" },
  { x: 62, y: 91, c: "#7fb8ff" },
  { x: 81, y: 97, c: "#ff6b5e" },
  { x: 100, y: 92, c: "#ffd166" },
  { x: 50, y: 128, c: "#ffd166" },
  { x: 70, y: 133, c: "#ff6b5e" },
  { x: 92, y: 132, c: "#7fb8ff" },
  { x: 111, y: 127, c: "#ff6b5e" },
] as const;

const SERIF = `Georgia,"Times New Roman","Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","Noto Serif CJK JP",serif`;
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

const css = `
.xmas{${GREEN_DARK}
  --ui-card-background:radial-gradient(70% 38% at 50% 30%,var(--neb-1) 0%,transparent 70%),linear-gradient(175deg,var(--sky-1) 0%,var(--sky-2) 100%);--ui-card-border:1px solid var(--line);--ui-card-padding:${M.pad}px;--ui-card-gap:${M.gap}px;
  position:relative;overflow:hidden;height:100%;color:var(--fg);isolation:isolate;display:flex;flex-direction:column}
@media (prefers-color-scheme:light){.xmas{${GREEN_LIGHT}}}
.xmas-frame{position:absolute;inset:8px;border:1.5px solid var(--line);border-radius:10px;pointer-events:none;z-index:0}
.xmas-frame::after{content:"";position:absolute;inset:4px;border:.5px solid var(--line);border-radius:7px}
.xmas-snow{position:absolute;inset:0;z-index:1;pointer-events:none}
.xmas-snow span{position:absolute;border-radius:50%;background:var(--star);opacity:.75;animation:xmas-fall calc(var(--d,4s)*2) linear var(--sd,0s) infinite}
.xmas-eyebrow{position:relative;z-index:2;flex:none;height:${M.eyebrow}px;text-align:center;font-size:10.5px;line-height:${M.eyebrow}px;letter-spacing:.26em;color:var(--accent);font-family:${MONO};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.xmas-hero{position:relative;z-index:2;flex:none;height:${M.hero}px}
.xmas-lights{position:absolute;left:0;top:0;width:${TEXT_WIDTH}px;height:44px;overflow:visible}
.xmas-bulb{animation:xmas-blink 2.4s ease-in-out infinite;animation-delay:var(--delay,0s)}
.xmas-tree{position:absolute;left:50%;bottom:0;width:152px;height:171px;margin-left:-76px;overflow:visible}
.xmas-ornament{animation:xmas-blink 3.2s ease-in-out infinite;animation-delay:var(--delay,0s)}
.xmas-glow{animation:xmas-glow 4s ease-in-out infinite}
.xmas-title.ui-card__title{position:relative;z-index:2;flex:none;height:${M.title}px;display:flex;align-items:center;justify-content:center;text-align:center;
  font-size:${TITLE_FONT.max}px;line-height:${TITLE_LINE};font-weight:700;font-style:italic;font-family:${SERIF};color:var(--accent);overflow-wrap:anywhere;overflow:hidden}
.xmas .ui-separator{position:relative;z-index:2;--ui-separator-color:var(--line);flex:none}
.xmas-body{position:relative;z-index:2;margin:0;text-align:center;font-size:${M.bodyFont}px;line-height:${M.bodyLine}px;font-family:${SERIF};color:var(--fg);white-space:pre-wrap;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}
.xmas-foot{position:relative;z-index:2;flex:none;margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:10.5px;line-height:${M.footer}px;color:var(--muted);font-family:${MONO};letter-spacing:.06em}
.xmas-foot > span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@keyframes xmas-fall{0%{opacity:0;transform:translate(-4px,-34px)}25%,75%{opacity:.85}100%{opacity:0;transform:translate(6px,34px)}}
@keyframes xmas-blink{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes xmas-glow{0%,100%{opacity:.35}50%{opacity:.75}}
`;

const svgNs = "http://www.w3.org/2000/svg"; // foreignObject 内なので明示する

function Lights() {
  return (
    <svg xmlns={svgNs} className="xmas-lights" viewBox="0 0 308 44" aria-hidden="true">
      <path d="M0 4Q154 40 308 4" fill="none" stroke="var(--line)" strokeWidth="1.5" />
      {BULBS.map((b) => (
        <ellipse
          key={b.i}
          className="xmas-bulb"
          style={delay(b.i % 4, 600)}
          cx={b.x}
          cy={b.y + 6}
          rx="3.6"
          ry="5"
          fill={BULB_COLORS[b.i % BULB_COLORS.length]}
        />
      ))}
    </svg>
  );
}

function Tree() {
  return (
    <svg xmlns={svgNs} className="xmas-tree" viewBox="0 0 160 180" aria-hidden="true">
      <ellipse cx="80" cy="172" rx="78" ry="9" fill="var(--snow)" opacity=".9" />
      <rect x="72" y="146" width="16" height="25" rx="2" fill="#7a4f2f" />
      <path d="M80 78L128 146Q80 158 32 146Z" fill="var(--tree-2)" />
      <path d="M80 48L118 108Q80 119 42 108Z" fill="var(--tree-1)" />
      <path d="M80 22L107 74Q80 83 53 74Z" fill="var(--tree-2)" />
      <path
        d="M59 68Q82 74 101 62M49 101Q82 108 112 97M38 138Q82 148 123 137"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.6"
        opacity=".75"
      />
      {ORNAMENTS.map((o, i) => (
        <circle
          key={`${o.x}-${o.y}`}
          className="xmas-ornament"
          style={delay(i % 5, 500)}
          cx={o.x}
          cy={o.y}
          r="4"
          fill={o.c}
        />
      ))}
      <circle className="xmas-glow" cx="80" cy="20" r="17" fill="#ffe29a" opacity=".35" />
      <path
        d="M80 6l4.1 8.6 9.4 1.2-6.9 6.5 1.8 9.4-8.4-4.6-8.4 4.6 1.8-9.4-6.9-6.5 9.4-1.2z"
        fill="#ffd45e"
      />
      <g>
        <rect x="108" y="150" width="25" height="20" rx="2" fill="var(--gift)" />
        <path d="M120.5 150v20M108 157h25" stroke="var(--snow)" strokeWidth="3" fill="none" />
        <path
          d="M120.5 150c-9-9-13 0 0 0c13 0 9-9 0 0"
          stroke="var(--snow)"
          strokeWidth="2"
          fill="none"
        />
        <rect x="32" y="156" width="20" height="15" rx="2" fill="var(--accent)" />
        <path d="M42 156v15" stroke="var(--tree-2)" strokeWidth="3" />
      </g>
    </svg>
  );
}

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
  const titleSize = xmasTitleFontSize(card.title);
  const x = resolveXmas(card, opts);
  return renderSvgCard(
    <Card.Root className="xmas">
      <div className="xmas-frame" />
      {x.snow ? (
        <div className="xmas-snow">
          {SNOW.map((s) => (
            <span key={s.key} style={starStyle({ ...s, size: s.size + 1 })} />
          ))}
        </div>
      ) : null}
      <span className={`xmas-eyebrow ${anim.fadeIn}`} style={delay(0)}>
        {x.greeting}
      </span>
      <div className={`xmas-hero ${anim.fadeIn}`} style={delay(1)}>
        {x.lights ? <Lights /> : null}
        {x.tree ? <Tree /> : null}
      </div>
      <Card.Title
        level="1"
        className={`xmas-title ${anim.fadeUp}`}
        style={{ ...delay(3), fontSize: `${titleSize}px` }}
      >
        <span>{card.title}</span>
      </Card.Title>
      <Separator className={anim.fadeIn} style={delay(4)} />
      {body.lines > 0 ? (
        <p
          className={`xmas-body ${anim.fadeUp}`}
          style={{ ...delay(5), WebkitLineClamp: body.lines }}
        >
          {card.body}
        </p>
      ) : null}
      <div className={`xmas-foot ${anim.fadeIn}`} style={delay(7)}>
        <span>{x.sender}</span>
        <span>{x.year}</span>
      </div>
    </Card.Root>,
    {
      ...XMAS_SIZE,
      title: [x.greeting, card.title, card.body.replaceAll("\n", " "), x.sender]
        .filter((s) => s.trim() !== "")
        .join(". "),
      ...xmasStyle(x.palette, resolveCustomAppearance(config, card)),
    },
  );
}
