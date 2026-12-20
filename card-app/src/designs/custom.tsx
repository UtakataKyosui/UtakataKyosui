// #26 自由なテキストとリンクのカード (GET /cards/<slug>.svg)。
// 名刺 (profile.tsx) と同じ夜空テーマで、見出し (タイトル) → 本文 → リンク → フッターの順に並べる。
// 幅は他のカードと同じ 495px。高さは本文の折り返し行数とリンクの数から決める (上限あり)。
// 文字はすべて React が エスケープする (利用者の値を CSS / 属性に直接書かない)。
import { Card, Separator } from "@utakata-ui/react";
import { withAppearance } from "../config/appearance";
import type { CardConfig, CustomCard } from "../config/schema";
import { DEFAULT_CARD_CONFIG, resolveCustomAppearance } from "../config/schema";
import { anim, delay } from "../render/motion";
import { renderSvgCard } from "../render/svg";
import { estimateEm, PROFILE } from "./profile";
import {
  SKY_KEYFRAMES,
  SKY_LAYER_CSS,
  SKY_VARS_DARK,
  SKY_VARS_LIGHT,
  makeStars,
  starClass,
  starStyle,
} from "./sky";

export const CUSTOM_WIDTH = 495;

/** 寸法 (px)。高さの計算と CSS の両方で使う。 */
const M = {
  padTop: 20,
  padBottom: 16,
  padX: 24,
  header: 46, // eyebrow (14) + 間隔 (4) + タイトル (28)
  gap: 12,
  separator: 1,
  bodyFont: 13.5,
  bodyLine: 22, // 13.5px × 約 1.63
  linkRow: 19,
  footer: 14,
} as const;

/** 本文の最大行数。超えた分は … で切る (CSS の line-clamp)。 */
export const BODY_MAX_LINES = 12;
export const CUSTOM_HEIGHT = { min: 140, max: 480 } as const;

const TEXT_WIDTH = CUSTOM_WIDTH - M.padX * 2;
const TITLE_FONT = { max: 22, min: 16 } as const;
const TITLE_WIDTH = TEXT_WIDTH - 14; // 左のアクセントバーと間隔

// 全角 (CJK など) は 1 文字ずつ、それ以外は空白で区切った語を単位に折り返す
const WIDE_RE =
  /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]|[\u{20000}-\u{3fffd}]/u;

function tokens(line: string): Array<string> {
  const out: Array<string> = [];
  let word = "";
  for (const ch of line) {
    if (WIDE_RE.test(ch)) {
      if (word) {
        out.push(word);
        word = "";
      }
      out.push(ch);
    } else {
      word += ch;
      if (ch === " ") {
        out.push(word);
        word = "";
      }
    }
  }
  if (word) {
    out.push(word);
  }
  return out;
}

/**
 * 1 段落 (改行を含まない) が幅 widthPx に何行で入るかを見積もる。
 * 貪欲に詰める。1 語が 1 行より長ければ CSS (overflow-wrap:anywhere) と同じく途中で折る。
 * 見積もりは少し大きめ (estimateEm は太字基準) なので、実際より行数が少なくなることはまずない。
 */
export function wrappedLineCount(paragraph: string, fontPx: number, widthPx: number): number {
  const limit = widthPx / fontPx; // em
  let lines = 1;
  let used = 0;
  for (const t of tokens(paragraph)) {
    let w = estimateEm(t);
    if (used + w <= limit) {
      used += w;
      continue;
    }
    if (used > 0 && t.trim() === "") {
      continue; // 行末の空白は次の行に送らない
    }
    if (used > 0) {
      lines++;
    }
    while (w > limit) {
      lines++;
      w -= limit;
    }
    used = w;
  }
  return lines;
}

/** 本文全体の行数 (改行ごとの段落の合計)。空なら 0。 */
export function bodyLineCount(body: string): number {
  if (body.trim() === "") {
    return 0;
  }
  return body.split("\n").reduce((n, p) => n + wrappedLineCount(p, M.bodyFont, TEXT_WIDTH), 0);
}

export type CustomLayout = { height: number; bodyLines: number; clamped: boolean };

/** 本文の行数とリンクの数からカードの高さを決める。 */
export function customLayout(card: Pick<CustomCard, "body" | "links">): CustomLayout {
  const lines = bodyLineCount(card.body);
  const bodyLines = Math.min(lines, BODY_MAX_LINES);
  let h = M.padTop + M.header + M.gap + M.separator;
  if (bodyLines > 0) {
    h += M.gap + bodyLines * M.bodyLine;
  }
  if (card.links.length > 0) {
    h += M.gap + card.links.length * M.linkRow;
  }
  h += M.gap + 4 + M.footer + M.padBottom;
  return {
    height: Math.max(CUSTOM_HEIGHT.min, Math.min(CUSTOM_HEIGHT.max, Math.ceil(h))),
    bodyLines,
    clamped: lines > BODY_MAX_LINES,
  };
}

/** タイトルが 1 行に収まるよう 22px から 16px まで縮める (それでも長ければ …)。 */
export function titleFontSize(title: string): number {
  const em = estimateEm(title);
  if (em === 0) {
    return TITLE_FONT.max;
  }
  return Math.max(TITLE_FONT.min, Math.min(TITLE_FONT.max, Math.floor(TITLE_WIDTH / em)));
}

const STARS = makeStars(26, 11, (x, y) => x > 4 && x < 96 && y > 22 && y < 92);

const css = `
.note{${SKY_VARS_DARK}
  --ui-card-background:linear-gradient(150deg,var(--sky-1) 0%,var(--sky-2) 100%);--ui-card-border:1px solid var(--line);--ui-card-padding:${M.padTop}px ${M.padX}px ${M.padBottom}px;--ui-card-gap:${M.gap}px;
  position:relative;overflow:hidden;height:100%;color:var(--fg);isolation:isolate;display:flex;flex-direction:column}
@media (prefers-color-scheme:light){.note{${SKY_VARS_LIGHT}}}
${SKY_LAYER_CSS}
.note-shine{position:absolute;top:-20%;bottom:-20%;left:0;width:34%;z-index:3;pointer-events:none;background:linear-gradient(100deg,transparent 0%,rgba(255,255,255,0) 30%,rgba(255,255,255,.11) 50%,rgba(255,255,255,0) 70%,transparent 100%);transform:translateX(-160%) skewX(-12deg);animation:note-shine 8s ease-in-out 1.6s infinite}
@media (prefers-color-scheme:light){.note-shine{background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.7) 50%,transparent 70%)}}
.note-head{display:grid;grid-template-columns:4px minmax(0,1fr);column-gap:10px;row-gap:4px;height:${M.header}px;align-content:center}
.note-bar{grid-row:1 / span 2;border-radius:2px;background:linear-gradient(var(--accent),transparent);transform-origin:top center}
.note-eyebrow{font-size:10.5px;line-height:14px;letter-spacing:.22em;text-transform:uppercase;color:var(--accent);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.note .ui-card__title{font-size:${TITLE_FONT.max}px;line-height:28px;font-weight:700;letter-spacing:.01em;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.note .ui-separator{--ui-separator-color:var(--line);flex:none}
.note-body{margin:0;font-size:${M.bodyFont}px;line-height:${M.bodyLine}px;color:var(--fg);opacity:.92;white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal;display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}
.note-links{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:12px;row-gap:0;margin:0;font-size:12.5px;line-height:${M.linkRow}px}
.note-links dt{color:var(--accent);font-weight:600;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;max-width:9.5em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.note-links dd{margin:0;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.note-foot{margin-top:auto;display:flex;justify-content:space-between;gap:12px;font-size:10.5px;line-height:${M.footer}px;color:var(--muted);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.06em}
.note-foot span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.note-dot{display:inline-block;width:6px;height:6px;margin-right:6px;border-radius:50%;background:var(--accent);box-shadow:0 0 6px var(--accent);vertical-align:1px;animation:note-pulse 3.2s ease-in-out infinite}
${SKY_KEYFRAMES}
@keyframes note-shine{0%{transform:translateX(-160%) skewX(-12deg)}35%,100%{transform:translateX(360%) skewX(-12deg)}}
@keyframes note-pulse{0%,100%{opacity:1}50%{opacity:.35}}
`;

export type CustomRenderOptions = {
  /** フッターに出す名前 (GitHub のログイン名)。 */
  login?: string;
};

/** カスタムカードを描く。見た目は共通設定にカード自身の appearance を重ねたもの。 */
export function renderCustomSvg(
  card: CustomCard,
  config: CardConfig = DEFAULT_CARD_CONFIG,
  opts: CustomRenderOptions = {},
): string {
  const layout = customLayout(card);
  const titleSize = titleFontSize(card.title);
  const login = opts.login ?? PROFILE.login;
  const hasBody = layout.bodyLines > 0;
  return renderSvgCard(
    <Card.Root className="note">
      <div className="nebula" />
      <div className="sky">
        {STARS.map((s) => (
          <span key={s.key} className={starClass(s)} style={starStyle(s)} />
        ))}
      </div>
      <div className="note-shine" />
      <Card.Header className="note-head">
        <span className={`note-bar ${anim.grow}`} style={delay(0)} />
        <span className={`note-eyebrow ${anim.fadeUp}`} style={delay(0)}>
          ✦ Note
        </span>
        <Card.Title
          level="1"
          className={anim.fadeUp}
          style={
            titleSize === TITLE_FONT.max ? delay(1) : { ...delay(1), fontSize: `${titleSize}px` }
          }
        >
          {card.title}
        </Card.Title>
      </Card.Header>
      <Separator className={anim.fadeIn} style={delay(2)} />
      {hasBody ? (
        <p
          className={`note-body ${anim.fadeUp}`}
          style={{ ...delay(3), WebkitLineClamp: layout.bodyLines }}
        >
          {card.body}
        </p>
      ) : null}
      {card.links.length === 0 ? null : (
        <dl className={`note-links ${anim.fadeUp}`} style={delay(hasBody ? 4 : 3)}>
          {card.links.map((l, i) => [
            <dt key={`t-${i}`}>{l.label}</dt>,
            <dd key={`d-${i}`}>{l.text}</dd>,
          ])}
        </dl>
      )}
      <div className={`note-foot ${anim.fadeIn}`} style={delay(5)}>
        <span>
          <span className="note-dot" />@{login}
        </span>
        <span>{card.slug}.svg</span>
      </div>
    </Card.Root>,
    {
      width: CUSTOM_WIDTH,
      height: layout.height,
      title: [
        card.title,
        card.body.replaceAll("\n", " "),
        ...card.links.map((l) => `${l.label}: ${l.text}`),
      ]
        .filter((s) => s.trim() !== "")
        .join(". "),
      ...withAppearance(css, "note", resolveCustomAppearance(config, card)),
    },
  );
}
