// #13 言語カード (GET /cards/languages.svg)。github-readme-stats の Top languages を置き換える。
// stats.svg と同じ夜空テーマ・同じサイズで横に並べる。積み上げバーの各区間が順に伸び、
// 凡例 (色・言語名・割合) が 2 列でフェードインする。静止状態は完成形なので reduced-motion でも崩れない。
import { Card, Separator } from "@utakata-ui/react";
import type { CardData, LanguageShare } from "../data/types";
import { withAppearance } from "../config/appearance";
import type { CardConfig } from "../config/schema";
import { DEFAULT_CARD_CONFIG, resolveAppearance } from "../config/schema";
import { anim, delay } from "../render/motion";
import { renderSvgCard } from "../render/svg";
import { PROFILE } from "./profile";
import {
  SKY_KEYFRAMES,
  SKY_LAYER_CSS,
  SKY_VARS_DARK,
  SKY_VARS_LIGHT,
  formatDateJst,
  makeStars,
  starClass,
  starStyle,
} from "./sky";

/** stats.svg と横に並べる (同じ高さ)。 */
export const LANGUAGES_SIZE = { width: 495, height: 195 } as const;

const MAX_ITEMS = 9; // 上位 8 + Other

// 凡例の右上の余白にだけ星を置く (文字と重ならないように)。
const STARS = makeStars(10, 13, (x, y) => x < 70 || y > 30);

/** "#rrggbb" の相対輝度 (0..1)。読めなければ null。 */
export function luminance(hex: string | null): number | null {
  const m = hex ? /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(hex) : null;
  if (!m?.[1]) {
    return null;
  }
  const h =
    m[1].length === 3
      ? m[1]
          .split("")
          .map((c) => c + c)
          .join("")
      : m[1];
  const ch = [0, 2, 4].map((i) => {
    const v = Number.parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (ch[0] ?? 0) + 0.7152 * (ch[1] ?? 0) + 0.0722 * (ch[2] ?? 0);
}

/** ダーク背景で沈む色は "dk"、ライト背景で飛ぶ色は "lt" の輪郭をつける。 */
export function toneClass(color: string | null): string {
  const l = luminance(color);
  if (l === null) {
    return "";
  }
  return l < 0.06 ? " dk" : l > 0.75 ? " lt" : "";
}

export function safeColor(color: string | null): string | null {
  return color && /^#[0-9a-f]{3,8}$/i.test(color) ? color : null;
}

export function formatPercent(p: number): string {
  return `${(Number.isFinite(p) ? p : 0).toFixed(1)}%`;
}

const css = `
.lg{${SKY_VARS_DARK}
  --ui-card-background:linear-gradient(135deg,var(--sky-1) 0%,var(--sky-2) 100%);--ui-card-border:1px solid var(--line);--ui-card-padding:16px 22px 12px;--ui-card-gap:9px;
  --track:rgba(157,167,179,.14);--other:#6e7681;
  position:relative;overflow:hidden;height:100%;color:var(--fg);isolation:isolate}
@media (prefers-color-scheme:light){.lg{${SKY_VARS_LIGHT};--track:rgba(87,96,106,.12);--other:#8c959f}}
${SKY_LAYER_CSS}
.lg .nebula{animation-duration:24s}
.head{display:flex;align-items:baseline;gap:10px}
.eyebrow{font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:var(--accent);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.lg .ui-card__title{font-size:16px;line-height:1.2;font-weight:700;color:var(--fg)}
.lg .ui-separator{--ui-separator-color:var(--line)}
.bar{display:flex;gap:2px;height:10px;border-radius:5px;overflow:hidden;background:var(--track);box-shadow:inset 0 0 0 1px var(--line);flex:none}
.seg{height:100%;min-width:2px;transform-origin:left center;animation:ui-grow .8s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--delay,0s);background:var(--c,var(--other))}
.seg.dk{box-shadow:inset 0 0 0 1px rgba(201,209,217,.45)}
.legend{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;grid-auto-flow:column;grid-template-rows:repeat(var(--rows),1fr);column-gap:26px;flex:1;min-height:0;align-content:start}
.item{display:grid;grid-template-columns:10px 1fr auto;align-items:center;column-gap:8px;font-size:12.5px;line-height:17px;min-width:0}
.dot{width:9px;height:9px;border-radius:50%;background:var(--c,var(--other))}
.dot.dk{box-shadow:0 0 0 1px rgba(201,209,217,.55)}
.name{color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.item.other .name{color:var(--muted)}
.pct{color:var(--muted);font-variant-numeric:tabular-nums;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px}
.empty{font-size:12px;color:var(--muted)}
.foot{display:flex;justify-content:space-between;font-size:10px;color:var(--muted);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.04em}
@media (prefers-color-scheme:light){
  .seg.dk,.dot.dk{box-shadow:none}
  .seg.lt{box-shadow:inset 0 0 0 1px rgba(31,35,40,.25)}
  .dot.lt{box-shadow:0 0 0 1px rgba(31,35,40,.3)}
}
${SKY_KEYFRAMES}
`;

/** 区間の割合 (0.1% 単位) を computeLanguages と同じ丸めで出す。 */
const share = (size: number, sum: number) => Math.round((size / sum) * 1000) / 10;

/**
 * 表示する言語を選ぶ (#25)。
 *
 * - `exclude` の言語は「最初から無かった」扱いにして取り除き、残りで割合を 100% に正規化し直す
 *   (HTML などを除いたときに、他の言語の割合がその分大きく見えるのが自然なため)。
 * - 残りが `maxItems` を超えたら、上位 `maxItems - 1` 件を残し、あふれた言語は "Other" にまとめる
 *   (既存の "Other" とも合算)。合計はやはり 100%。`maxItems` が 1 のときは最上位の 1 件だけ。
 * - "Other" 自体も除外できる (その場合あふれた分は捨てて、残りで正規化する)。
 * - 何も取り除かず、あふれもしないときは保存済みの割合をそのまま使う (出力を変えない)。
 */
export function selectLanguages(
  languages: ReadonlyArray<LanguageShare>,
  opts: { maxItems: number; exclude: ReadonlyArray<string> },
): Array<LanguageShare> {
  const excluded = new Set(opts.exclude.map((n) => n.toLowerCase()));
  const positive = languages.filter((l) => l.percent > 0);
  const kept = positive.filter((l) => !excluded.has(l.name.toLowerCase()));
  const max = Math.max(1, Math.min(MAX_ITEMS, opts.maxItems));
  if (kept.length === positive.length && kept.length <= max) {
    return [...kept];
  }
  let shown: Array<LanguageShare> = kept;
  if (kept.length > max) {
    const named = kept.filter((l) => l.color !== null || l.name !== "Other");
    const otherHidden = excluded.has("other");
    if (max === 1 || otherHidden) {
      shown = named.slice(0, max);
    } else {
      const head = named.slice(0, max - 1);
      const rest = kept.filter((l) => !head.includes(l));
      shown = [
        ...head,
        {
          name: "Other",
          color: null,
          size: rest.reduce((s, l) => s + l.size, 0),
          percent: rest.reduce((s, l) => s + l.percent, 0),
        },
      ];
    }
  }
  // size が無い (0) データでも割合から正規化できるように、size が無ければ percent を重みに使う
  const useSize = kept.every((l) => l.size > 0);
  const weight = (l: LanguageShare) => (useSize ? l.size : l.percent);
  const sum = kept.reduce((s, l) => s + weight(l), 0);
  return sum > 0 ? shown.map((l) => ({ ...l, percent: share(weight(l), sum) })) : [];
}

// 表示設定で件数が変わったときは行の高さを固定して縦中央に寄せる (1fr だと少ない件数で行が間延びする)。
const COMPACT_CSS = `
.legend{grid-template-rows:repeat(var(--rows),22px);align-content:center}
`;

// 既定 (3 件以上) の出力を変えないよう、件数で変わる CSS は必要なときだけ足す。
const ONE_COL_CSS = `
.legend{grid-template-columns:1fr;max-width:48%}
.item{font-size:13.5px;line-height:20px}
.pct{font-size:12.5px}
`;

export function cVar(color: string | null): Record<string, string> {
  const c = safeColor(color);
  return c ? { "--c": c } : {};
}

export function renderLanguagesSvg(
  data: CardData | null,
  config: CardConfig = DEFAULT_CARD_CONFIG,
): string {
  const login = data?.user.login ?? PROFILE.login;
  const source = (data?.languages ?? []).filter((l) => l.percent > 0);
  const langs = selectLanguages(source, config.display.languages);
  // データはあるが、除外ですべて隠れた
  const allHidden = langs.length === 0 && source.length > 0;
  const updated = formatDateJst(data?.updatedAt);
  // 1〜2 件は 1 列 (2 列だと右が空いて間延びする)。3 件以上は 2 列で上から詰める
  const cols = langs.length <= 2 ? 1 : 2;
  const rows = Math.max(1, Math.ceil(langs.length / cols));
  // 最上位だけ表示などで合計が 100% に届かないときは、残りをバーの空き (トラック) として見せる
  const covered = langs.reduce((s, l) => s + l.percent, 0);
  const rest = langs.length > 0 && covered < 99.5 ? 100 - covered : 0;
  const altered = langs.length > 0 && langs.length !== source.length;
  const extraCss =
    (altered || (langs.length > 0 && cols === 1) ? COMPACT_CSS : "") +
    (langs.length > 0 && cols === 1 ? ONE_COL_CSS : "") +
    (allHidden ? ".empty{display:flex;align-items:center;justify-content:center}" : "");
  const title =
    langs.length > 0
      ? `${login}'s most used languages. ${langs.map((l) => `${l.name}: ${formatPercent(l.percent)}`).join(", ")}.${updated ? ` Updated ${updated}.` : ""}`
      : allHidden
        ? `${login}'s most used languages (all languages are hidden).`
        : `${login}'s most used languages (data not available yet).`;

  return renderSvgCard(
    <Card.Root className="lg">
      <div className="nebula" />
      <div className="sky">
        {STARS.map((s) => (
          <span key={s.key} className={starClass(s)} style={starStyle(s)} />
        ))}
      </div>
      <Card.Header className="head">
        <span className={`eyebrow ${anim.fadeUp}`} style={delay(0)}>
          ✦ GitHub · Languages
        </span>
        <Card.Title level="2" className={anim.fadeUp} style={delay(1)}>
          Most Used
        </Card.Title>
      </Card.Header>
      <Separator className={anim.grow} style={delay(1)} />
      <div className={`bar ${anim.fadeIn}`} style={delay(2)} aria-hidden="true">
        {langs.map((l, i) => (
          <span
            key={l.name}
            className={`seg${toneClass(safeColor(l.color))}`}
            style={{ flex: `${l.percent} 1 0`, ...cVar(l.color), ...delay(i + 3, 110) }}
          />
        ))}
        {rest > 0 ? <span className="gap" style={{ flex: `${rest} 1 0` }} /> : null}
      </div>
      {langs.length > 0 ? (
        <ul className="legend" style={{ "--rows": String(rows) } as Record<string, string>}>
          {langs.map((l, i) => (
            <li
              key={l.name}
              className={`item${l.color === null ? " other" : ""} ${anim.fadeUp}`}
              style={delay(i + 3, 90)}
            >
              <span className={`dot${toneClass(safeColor(l.color))}`} style={cVar(l.color)} />
              <span className="name">{l.name}</span>
              <span className="pct">{formatPercent(l.percent)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="legend empty">
          {allHidden
            ? "All languages are hidden by the display settings."
            : "Language data will appear after the first sync."}
        </div>
      )}
      <div className={`foot ${anim.fadeIn}`} style={delay(8)}>
        <span>spectrum · {login.toLowerCase()}</span>
        <span>{updated ? `Updated ${updated} JST` : "Awaiting first sync"}</span>
      </div>
    </Card.Root>,
    {
      ...LANGUAGES_SIZE,
      title,
      ...withAppearance(css + extraCss, "lg", resolveAppearance(config, "languages")),
    },
  );
}
