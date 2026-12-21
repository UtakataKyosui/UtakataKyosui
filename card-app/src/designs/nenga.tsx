// お年賀 (年賀状) デザインのカスタムカード (GET /cards/<slug>.svg、design: "nenga")。
// 縦長のはがき (100 × 148 mm) の比率で描く: 上に朝日と縦書きの賀詞 (タイトル)、下に本文とフッター。
// 年賀状なのでリンクは出さない (カードに保存されていても描かない)。
// 朱色の地に金の二重枠、昇る朝日、梅の花、金の粉が舞う。
// 配色はメモと同じ CSS 変数 (--sky-1 … --accent) で持つので、テーマ・アクセントの設定もそのまま効く。
import { Card, Separator } from "@utakata-ui/react";
import { withAppearance } from "../config/appearance";
import type {
  Appearance,
  CardConfig,
  CustomCard,
  NengaOptions,
  NengaPalette,
} from "../config/schema";
import { DEFAULT_CARD_CONFIG, resolveCustomAppearance } from "../config/schema";
import { anim, delay } from "../render/motion";
import { renderSvgCard } from "../render/svg";
import type { CustomRenderOptions } from "./custom";
import { wrappedLineCount } from "./custom";
import { PROFILE } from "./profile";
import { makeStars, starStyle } from "./sky";

/** はがきの比率 (100:148)。 */
export const NENGA_SIZE = { width: 360, height: 532 } as const;

/** 寸法 (px)。行数の計算と CSS の両方で使う。 */
const M = {
  pad: 26,
  eyebrow: 14,
  hero: 236, // 朝日と縦書きの賀詞の領域
  gap: 12,
  bodyFont: 13,
  bodyLine: 21,
  footer: 14,
} as const;

const TEXT_WIDTH = NENGA_SIZE.width - M.pad * 2;
/** 縦書きの賀詞の文字の大きさ。長い賀詞は縮める (上限〜下限 px)。 */
const TITLE_FONT = { max: 46, min: 22 } as const;
const TITLE_SPACE = M.hero - 16; // 縦方向に使える長さ

/** 縦書きの賀詞が 1 列に収まる文字の大きさ。 */
export function nengaTitleFontSize(title: string): number {
  const n = Array.from(title).length;
  if (n === 0) {
    return TITLE_FONT.max;
  }
  // 字間 (letter-spacing .12em) を含めて 1 文字 1.12em
  return Math.max(TITLE_FONT.min, Math.min(TITLE_FONT.max, Math.floor(TITLE_SPACE / (n * 1.12))));
}

/** 本文に使える行数。 */
export function nengaBodyMaxLines(): number {
  const fixed = M.pad * 2 + M.eyebrow + M.gap + M.hero + M.gap + 1 + M.gap * 2 + M.footer;
  return Math.max(0, Math.floor((NENGA_SIZE.height - fixed) / M.bodyLine));
}

/** 本文の行数 (折り返し込み) と、はみ出して … になるか。 */
export function nengaBodyLayout(card: Pick<CustomCard, "body">): {
  lines: number;
  clamped: boolean;
} {
  const all =
    card.body.trim() === ""
      ? 0
      : card.body.split("\n").reduce((n, p) => n + wrappedLineCount(p, M.bodyFont, TEXT_WIDTH), 0);
  const max = nengaBodyMaxLines();
  return { lines: Math.min(all, max), clamped: all > max };
}

/**
 * 年賀状に書く年。10 月以降は翌年 (年末に作って元旦に出す)、それ以外はその年。
 */
export function nengaYear(now: Date = new Date()): number {
  const y = now.getUTCFullYear();
  return now.getUTCMonth() >= 9 ? y + 1 : y;
}

/** 西暦を和暦 (令和) の表記にする。令和元年 = 2019 年。 */
export function reiwaLabel(year: number): string {
  const n = year - 2018;
  return n === 1 ? "令和元年" : `令和${n}年`;
}

const ZODIAC = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"] as const;

/** その年の干支 (十二支) の漢字。2020 年 = 子。 */
export function zodiacOf(year: number): string {
  return ZODIAC[(((year - 2020) % 12) + 12) % 12];
}

// 金の粉。文字の上は避けて、縁寄りに散らす
const DUST = makeStars(22, 2027, (x, y) => x > 8 && x < 92 && y > 50 && y < 92);

// 梅の花 (朝日の下、左寄り)。位置は % 、大きさは px
const PLUM = [
  { x: 20, y: 40, size: 30, delay: 0 },
  { x: 34, y: 45, size: 20, delay: 1 },
  { x: 12, y: 47, size: 16, delay: 2 },
] as const;

/** 地の色 (朱 / 紺 / 白)。それぞれダーク (既定) とライトの配色を持つ。 */
export const NENGA_PALETTE_PRESETS: Record<
  NengaPalette,
  { label: string; dark: string; light: string; swatch: [string, string, string] }
> = {
  shu: {
    label: "朱",
    dark: "",
    light: "",
    swatch: ["#7a1020", "#f2c14e", "#e8352b"],
  },
  kon: {
    label: "紺",
    dark: "--sky-1:#14234a;--sky-2:#0a1229;--neb-1:rgba(242,193,78,.18);--neb-2:rgba(120,160,255,.14);--fg:#f3f0e6;--muted:#b9c0d6;--accent:#e9c46a;--star:#ffe3a0;--line:rgba(233,196,106,.42);--ring:rgba(233,196,106,.7);--chip:rgba(233,196,106,.14);--sun:#e8352b;--petal:#ffd3dc;",
    light:
      "--sky-1:#f4f6fb;--sky-2:#dfe6f3;--neb-1:rgba(20,35,74,.10);--neb-2:rgba(233,196,106,.18);--fg:#14234a;--muted:#4a587a;--accent:#9a7414;--star:#c9a23a;--line:rgba(20,35,74,.3);--ring:rgba(20,35,74,.5);--chip:rgba(20,35,74,.08);--sun:#d7261e;--petal:#e85b7a;",
    swatch: ["#14234a", "#e9c46a", "#e8352b"],
  },
  shiro: {
    label: "白",
    // 白は閲覧者の設定に関係なく白地にする
    dark: "--sky-1:#fffdf7;--sky-2:#f6efe2;--neb-1:rgba(232,53,43,.08);--neb-2:rgba(242,193,78,.14);--fg:#2b1a12;--muted:#6f5a4b;--accent:#a8781a;--star:#d4a62a;--line:rgba(168,120,26,.4);--ring:rgba(168,120,26,.6);--chip:rgba(168,120,26,.1);--sun:#d7261e;--petal:#e85b7a;",
    light: "",
    swatch: ["#fffdf7", "#2b1a12", "#d7261e"],
  },
};

/** 地の色の CSS (既定の朱なら空文字)。 */
function paletteCss(palette: NengaPalette): string {
  const p = NENGA_PALETTE_PRESETS[palette];
  const out: Array<string> = [];
  if (p.dark) {
    out.push(`.nenga{${p.dark}}`);
  }
  if (p.light) {
    out.push(`@media (prefers-color-scheme:light){.nenga{${p.light}}}`);
  } else if (p.dark) {
    out.push(`@media (prefers-color-scheme:light){.nenga{${p.dark}}}`);
  }
  if (palette === "shiro") {
    out.push(
      ".nenga .nenga-title.ui-card__title{text-shadow:none}.nenga .nenga-seal{color:var(--sun);border-color:var(--sun)}",
    );
  }
  return out.length > 0 ? `${out.join("\n")}\n` : "";
}

/**
 * デザインの CSS に見た目の設定と地の色を重ねる。
 * 地の色はテーマ (夜明け・モノクロ) より後に置いて、選んだ色が必ず効くようにする。
 * アクセント色を指定していれば、地の色のアクセントよりさらに後に置いて優先する。
 */
function nengaStyle(palette: NengaPalette, a: Appearance): { css: string; speed: number } {
  const base = withAppearance(css, "nenga", a);
  const accent = a.accent !== null && /^#[0-9a-fA-F]{6}$/.test(a.accent) ? a.accent : null;
  const pal = paletteCss(palette);
  return {
    ...base,
    css: base.css + pal + (pal !== "" && accent ? `.nenga{--accent:${accent}}\n` : ""),
  };
}

/** お年賀の設定に既定値を埋めたもの。 */
export type ResolvedNenga = Required<Omit<NengaOptions, "sender" | "greeting">> & {
  sender: string;
  greeting: string;
};

export function resolveNenga(
  card: Pick<CustomCard, "nenga">,
  opts: { login?: string; now?: Date } = {},
): ResolvedNenga {
  const o = card.nenga ?? {};
  const year = o.year ?? nengaYear(opts.now);
  return {
    year,
    zodiac: o.zodiac ?? true,
    sender: o.sender ?? `@${opts.login ?? PROFILE.login}`,
    greeting: o.greeting ?? `HAPPY NEW YEAR ${year}`,
    sun: o.sun ?? true,
    plum: o.plum ?? true,
    dust: o.dust ?? true,
    palette: o.palette ?? "shu",
  };
}

const NENGA_DARK =
  "--sky-1:#7a1020;--sky-2:#3d0710;--neb-1:rgba(255,196,92,.22);--neb-2:rgba(255,120,120,.14);--fg:#fff5e6;--muted:#e8c9a8;--accent:#f2c14e;--star:#ffd98a;--line:rgba(242,193,78,.45);--ring:rgba(242,193,78,.7);--chip:rgba(242,193,78,.14);--sun:#e8352b;--petal:#ffd3dc;";
const NENGA_LIGHT =
  "--sky-1:#fffaf0;--sky-2:#fbe9d7;--neb-1:rgba(232,53,43,.10);--neb-2:rgba(242,193,78,.18);--fg:#3a1410;--muted:#7a4a3a;--accent:#b8860b;--star:#d4a62a;--line:rgba(184,134,11,.45);--ring:rgba(184,134,11,.6);--chip:rgba(184,134,11,.1);--sun:#d7261e;--petal:#e85b7a;";

const SERIF = `"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","Noto Serif CJK JP",serif`;
const MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";

const css = `
.nenga{${NENGA_DARK}
  --ui-card-background:radial-gradient(90% 50% at 30% 22%,var(--neb-1) 0%,transparent 60%),linear-gradient(170deg,var(--sky-1) 0%,var(--sky-2) 100%);--ui-card-border:1px solid var(--line);--ui-card-padding:${M.pad}px;--ui-card-gap:${M.gap}px;
  position:relative;overflow:hidden;height:100%;color:var(--fg);isolation:isolate;display:flex;flex-direction:column}
@media (prefers-color-scheme:light){.nenga{${NENGA_LIGHT}}.nenga .nenga-title.ui-card__title{text-shadow:none}}
.nenga-frame{position:absolute;inset:8px;border:1.5px solid var(--line);border-radius:10px;pointer-events:none;z-index:0}
.nenga-frame::after{content:"";position:absolute;inset:4px;border:.5px solid var(--line);border-radius:7px}
.nenga-dust{position:absolute;inset:0;z-index:1;pointer-events:none}
.nenga-dust span{position:absolute;border-radius:50%;background:var(--star);box-shadow:0 0 4px var(--star);animation:nenga-twinkle var(--d,4s) ease-in-out var(--sd,0s) infinite}
.nenga-plum{position:absolute;z-index:3;pointer-events:none;transform:translate(-50%,-50%);animation:nenga-bloom 1.2s cubic-bezier(.2,.8,.2,1) both,nenga-sway 7s ease-in-out infinite;animation-delay:var(--delay,0s),calc(var(--delay,0s) + 1.2s)}
.nenga-plum i{position:absolute;left:50%;top:50%;width:46%;height:46%;margin:-23% 0 0 -23%;border-radius:50%;background:var(--petal);opacity:.92}
.nenga-plum i:nth-child(1){transform:translateY(-52%)}
.nenga-plum i:nth-child(2){transform:rotate(72deg) translateY(-52%)}
.nenga-plum i:nth-child(3){transform:rotate(144deg) translateY(-52%)}
.nenga-plum i:nth-child(4){transform:rotate(216deg) translateY(-52%)}
.nenga-plum i:nth-child(5){transform:rotate(288deg) translateY(-52%)}
.nenga-plum b{position:absolute;left:50%;top:50%;width:26%;height:26%;margin:-13% 0 0 -13%;border-radius:50%;background:var(--accent)}
.nenga-eyebrow{position:relative;z-index:2;flex:none;text-align:center;font-size:10.5px;line-height:${M.eyebrow}px;letter-spacing:.3em;color:var(--accent);font-family:${MONO}}
.nenga-hero{position:relative;z-index:2;flex:none;height:${M.hero}px}
.nenga-sun{position:absolute;left:8px;top:18px;width:150px;height:150px;border-radius:50%;
  background:radial-gradient(circle,var(--sun) 0%,var(--sun) 50%,transparent 51%);
  animation:nenga-rise 1.6s cubic-bezier(.2,.8,.2,1) both,nenga-glow 6s ease-in-out 1.6s infinite}
.nenga-rays{position:absolute;left:8px;top:18px;width:150px;height:150px;border-radius:50%;opacity:.4;
  background:repeating-conic-gradient(from 0deg,var(--accent) 0deg 3deg,transparent 3deg 15deg);
  -webkit-mask:radial-gradient(circle,transparent 56%,#000 58%,transparent 100%);mask:radial-gradient(circle,transparent 56%,#000 58%,transparent 100%);
  animation:nenga-spin 60s linear infinite}
.nenga-title.ui-card__title{position:absolute;right:4px;top:0;height:100%;display:flex;flex-direction:column;align-items:center;
  font-size:${TITLE_FONT.max}px;line-height:1;font-weight:700;font-family:${SERIF};color:var(--accent);
  text-shadow:0 2px 0 rgba(0,0,0,.3);overflow:hidden}
.nenga-title span{display:block;height:1.12em;line-height:1.12em}
.nenga .ui-separator{position:relative;z-index:2;--ui-separator-color:var(--line);flex:none}
.nenga-body{position:relative;z-index:2;margin:0;font-size:${M.bodyFont}px;line-height:${M.bodyLine}px;font-family:${SERIF};color:var(--fg);white-space:pre-wrap;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}
.nenga-foot{position:relative;z-index:2;margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:10.5px;line-height:${M.footer}px;color:var(--muted);font-family:${MONO};letter-spacing:.06em}
.nenga-foot > span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nenga-seal{display:inline-block;margin-right:6px;padding:0 3px;border:1px solid var(--sun);border-radius:2px;color:var(--sun);font-family:${SERIF};font-weight:700}
@media (prefers-color-scheme:dark){.nenga-seal{color:var(--accent);border-color:var(--accent)}}
@keyframes nenga-rise{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
@keyframes nenga-glow{0%,100%{box-shadow:0 0 50px 8px rgba(232,53,43,.35)}50%{box-shadow:0 0 70px 16px rgba(232,53,43,.5)}}
@keyframes nenga-spin{to{transform:rotate(360deg)}}
@keyframes nenga-twinkle{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:1;transform:scale(1.15)}}
@keyframes nenga-bloom{from{opacity:0;transform:translate(-50%,-50%) scale(.2) rotate(-40deg)}to{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(0)}}
@keyframes nenga-sway{0%,100%{rotate:0deg}50%{rotate:8deg}}
`;

export type NengaRenderOptions = CustomRenderOptions & {
  /** 年の表示に使う日時。省略時は現在。テストで固定するため。 */
  now?: Date;
};

/** お年賀デザイン (縦長のはがき) でカスタムカードを描く。 */
export function renderNengaSvg(
  card: CustomCard,
  config: CardConfig = DEFAULT_CARD_CONFIG,
  opts: NengaRenderOptions = {},
): string {
  const body = nengaBodyLayout(card);
  const titleSize = nengaTitleFontSize(card.title);
  const n = resolveNenga(card, opts);
  const year = n.year;
  const hasBody = body.lines > 0;
  return renderSvgCard(
    <Card.Root className="nenga">
      <div className="nenga-frame" />
      {n.dust ? (
        <div className="nenga-dust">
          {DUST.map((s) => (
            <span key={s.key} style={starStyle(s)} />
          ))}
        </div>
      ) : null}
      {(n.plum ? PLUM : []).map((p, i) => (
        <span
          key={`plum-${i}`}
          className="nenga-plum"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            ...delay(p.delay + 3, 200),
          }}
        >
          <i />
          <i />
          <i />
          <i />
          <i />
          <b />
        </span>
      ))}
      <span className={`nenga-eyebrow ${anim.fadeIn}`} style={delay(0)}>
        {n.greeting}
      </span>
      <Card.Header className="nenga-hero">
        {n.sun ? <div className="nenga-rays" /> : null}
        {n.sun ? <div className="nenga-sun" /> : null}
        <Card.Title
          level="1"
          className={`nenga-title ${anim.fadeIn}`}
          style={
            titleSize === TITLE_FONT.max ? delay(2) : { ...delay(2), fontSize: `${titleSize}px` }
          }
        >
          {Array.from(card.title).map((ch, i) => (
            // 縦書き: 1 文字ずつ縦に積む (writing-mode は描画環境で崩れることがあるため)
            <span key={i}>{ch}</span>
          ))}
        </Card.Title>
      </Card.Header>
      <Separator className={anim.fadeIn} style={delay(3)} />
      {hasBody ? (
        <p
          className={`nenga-body ${anim.fadeUp}`}
          style={{ ...delay(4), WebkitLineClamp: body.lines }}
        >
          {card.body}
        </p>
      ) : null}
      <div className={`nenga-foot ${anim.fadeIn}`} style={delay(6)}>
        <span>
          {n.zodiac ? <span className="nenga-seal">{zodiacOf(year)}</span> : null}
          {n.sender}
        </span>
        <span>
          {year} · {reiwaLabel(year)}
        </span>
      </div>
    </Card.Root>,
    {
      width: NENGA_SIZE.width,
      height: NENGA_SIZE.height,
      title: [n.greeting, card.title, card.body.replaceAll("\n", " "), n.sender]
        .filter((s) => s.trim() !== "")
        .join(". "),
      ...nengaStyle(n.palette, resolveCustomAppearance(config, card)),
    },
  );
}
