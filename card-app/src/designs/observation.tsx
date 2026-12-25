// #45 観測記録カード (GET /cards/observation.svg)。貢献の合計・継続・言語の割合を 1 枚にまとめる。
// README では 3D コントリビューションの下に置く補助カード。3D グラフにある「直近 1 年」の件数は重ねない。
// 新しい設定は増やさず、ストリークの showTotal と言語の表示数・除外をそのまま使う (単体カードと共通)。
import { Card, Separator } from "@utakata-ui/react";
import { withAppearance } from "../config/appearance";
import type { CardConfig } from "../config/schema";
import { DEFAULT_CARD_CONFIG, resolveAppearance } from "../config/schema";
import type { CardData } from "../data/types";
import { anim, delay } from "../render/motion";
import { renderSvgCard } from "../render/svg";
import { cVar, formatPercent, safeColor, selectLanguages, toneClass } from "./languages";
import { PROFILE } from "./profile";
import {
  SKY_KEYFRAMES,
  SKY_LAYER_CSS,
  SKY_VARS_DARK,
  SKY_VARS_LIGHT,
  formatCount,
  formatDateJst,
  makeStars,
  starClass,
  starStyle,
} from "./sky";

export const OBSERVATION_SIZE = { width: 495, height: 276 } as const;

/** 言語の行数の上限。設定の表示数がこれより多くても 6 件 (3 行 × 2 列) までにする。 */
export const OBSERVATION_LANGUAGES = 6;

// 数字と言語の間の余白にだけ粒子を置く。
const STARS = makeStars(8, 23, (_x, y) => y < 36 || y > 44);

const css = `
.ob{${SKY_VARS_DARK}
  --ui-card-background:linear-gradient(135deg,var(--sky-1) 0%,var(--sky-2) 100%);--ui-card-border:1px solid var(--line);--ui-card-padding:16px 22px 12px;--ui-card-gap:10px;
  --track:rgba(169,188,205,.16);--other:#6f8296;
  position:relative;overflow:hidden;height:100%;color:var(--fg);isolation:isolate}
@media (prefers-color-scheme:light){.ob{${SKY_VARS_LIGHT};--track:rgba(72,96,122,.14);--other:#7f92a5}}
${SKY_LAYER_CSS}
.ob .nebula{animation-duration:28s}
.ob .ui-separator{--ui-separator-color:var(--line)}
.nums{display:flex;margin:0}
.nums>div{flex:1 1 0;display:flex;flex-direction:column;align-items:center;text-align:center;min-width:0}
.nums>div:last-child{flex-grow:1.3}
.nums>div+div{border-left:1px solid var(--line)}
.nums dt{order:1;font-size:13px;line-height:1.4;font-weight:700;color:var(--accent);white-space:nowrap}
.nums dd{margin:0;order:2;font-size:28px;line-height:1.25;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.nums .unit{font-size:14px;font-weight:400;margin-left:2px}
.nums .range{order:3;font-size:12px;line-height:1.4;font-weight:400;color:var(--muted);white-space:nowrap}
.cap{font-size:13px;line-height:1.4;font-weight:700;color:var(--accent)}
.cap small{font-size:12px;font-weight:400;color:var(--muted);margin-left:6px}
.bar{display:flex;gap:2px;height:10px;border-radius:5px;overflow:hidden;background:var(--track);flex:none}
.seg{height:100%;min-width:2px;transform-origin:left center;animation:ui-grow .8s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--delay,0s);background:var(--c,var(--other))}
.legend{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;column-gap:26px;row-gap:2px;flex:1;min-height:0;align-content:center}
.item{display:grid;grid-template-columns:10px 1fr auto;align-items:center;column-gap:8px;font-size:14px;line-height:20px;min-width:0}
.dot{width:9px;height:9px;border-radius:50%;background:var(--c,var(--other))}
.seg.dk{box-shadow:inset 0 0 0 1px rgba(230,241,250,.45)}
.dot.dk{box-shadow:0 0 0 1px rgba(230,241,250,.55)}
.name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pct{color:var(--muted);font-variant-numeric:tabular-nums}
.empty{flex:1;display:flex;align-items:center;justify-content:center;font-size:14px;color:var(--muted)}
.foot{display:flex;justify-content:space-between;font-size:12px;color:var(--muted)}
@media (prefers-color-scheme:light){
  .seg.dk,.dot.dk{box-shadow:none}
  .seg.lt{box-shadow:inset 0 0 0 1px rgba(18,40,60,.25)}
  .dot.lt{box-shadow:0 0 0 1px rgba(18,40,60,.3)}
}
${SKY_KEYFRAMES}
`;

const slash = (day: string) => day.replaceAll("-", "/");

/** "2026-10-11", "2026-12-20" → "2026/10/11 〜 12/20"。年をまたぐときだけ終わりにも年を付ける。 */
export function formatSpan(start: string | null, end: string | null): string | null {
  if (!start || !end) {
    return null;
  }
  if (start === end) {
    return slash(start);
  }
  return `${slash(start)} 〜 ${slash(start.slice(0, 4) === end.slice(0, 4) ? end.slice(5) : end)}`;
}

type Num = { label: string; value: string; unit: string; range: string };

function numbers(data: CardData | null, showTotal: boolean): Array<Num> {
  const s = data?.streak;
  const since = formatDateJst(data?.user.createdAt);
  const none = "—";
  const out: Array<Num> = [
    {
      label: "いまの継続",
      value: s ? String(s.current) : none,
      unit: "日",
      range: s && s.current > 0 && s.currentStart ? `${slash(s.currentStart)} から` : none,
    },
    {
      label: "最長の継続",
      value: s ? String(s.longest) : none,
      unit: "日",
      range: (s && s.longest > 0 ? formatSpan(s.longestStart, s.longestEnd) : null) ?? none,
    },
  ];
  if (showTotal) {
    out.unshift({
      label: "これまでの貢献",
      value: s ? formatCount(s.totalContributions) : none,
      unit: "件",
      range: since ? `${slash(since)} から` : none,
    });
  }
  return out;
}

export function renderObservationSvg(
  data: CardData | null,
  config: CardConfig = DEFAULT_CARD_CONFIG,
): string {
  const login = data?.user.login ?? PROFILE.login;
  const nums = numbers(data, config.display.streak.showTotal);
  const source = (data?.languages ?? []).filter((l) => l.percent > 0);
  const { maxItems, exclude } = config.display.languages;
  const langs = selectLanguages(source, {
    maxItems: Math.min(maxItems, OBSERVATION_LANGUAGES),
    exclude,
  });
  // 1 件だけの表示などで 100% に届かないときは、残りをバーの空きとして見せる
  const covered = langs.reduce((sum, l) => sum + l.percent, 0);
  const rest = langs.length > 0 && covered < 99.5 ? 100 - covered : 0;
  const updated = formatDateJst(data?.updatedAt);
  const emptyText =
    source.length > 0
      ? "表示する言語がありません"
      : data
        ? "言語のデータがありません"
        : "まだ取得していません。次の更新で表示されます";
  const title = data
    ? `${login} の開発の観測記録。${nums.map((n) => `${n.label}: ${n.value}${n.unit} (${n.range})`).join("、")}。言語の割合 (公開リポジトリのコード量): ${langs.length > 0 ? langs.map((l) => `${l.name} ${formatPercent(l.percent)}`).join("、") : emptyText}。${updated ? `${updated} 更新。` : ""}`
    : `${login} の開発の観測記録: ${emptyText}。`;

  return renderSvgCard(
    <Card.Root className="ob">
      <div className="nebula" />
      <div className="sky">
        {STARS.map((s) => (
          <span key={s.key} className={starClass(s)} style={starStyle(s)} />
        ))}
      </div>
      <dl className="nums">
        {nums.map((n, i) => (
          <div key={n.label} className={anim.fadeUp} style={delay(i)}>
            <dt>{n.label}</dt>
            <dd>
              {n.value}
              <span className="unit">{n.unit}</span>
            </dd>
            <dd className="range">{n.range}</dd>
          </div>
        ))}
      </dl>
      <Separator className={anim.grow} style={delay(2)} />
      <div className={`cap ${anim.fadeUp}`} style={delay(3)}>
        言語の割合<small>公開リポジトリのコード量（バイト）</small>
      </div>
      {langs.length > 0 ? (
        <>
          <div className="bar" aria-hidden="true">
            {langs.map((l, i) => (
              <span
                key={l.name}
                className={`seg${toneClass(safeColor(l.color))}`}
                style={{ flex: `${l.percent} 1 0`, ...cVar(l.color), ...delay(i + 3, 110) }}
              />
            ))}
            {rest > 0 ? <span style={{ flex: `${rest} 1 0` }} /> : null}
          </div>
          <ul className="legend">
            {langs.map((l, i) => (
              <li key={l.name} className={`item ${anim.fadeUp}`} style={delay(i + 4, 90)}>
                <span className={`dot${toneClass(safeColor(l.color))}`} style={cVar(l.color)} />
                <span className="name">{l.name}</span>
                <span className="pct">{formatPercent(l.percent)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="empty">{emptyText}</div>
      )}
      <div className={`foot ${anim.fadeIn}`} style={delay(8)}>
        <span>日付は日本時間</span>
        <span>{updated ? `${updated} 更新` : "未更新"}</span>
      </div>
    </Card.Root>,
    {
      ...OBSERVATION_SIZE,
      title,
      ...withAppearance(css, "ob", resolveAppearance(config, "observation")),
    },
  );
}
