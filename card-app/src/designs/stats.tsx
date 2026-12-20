// #12 統計カード (GET /cards/stats.svg)。github-readme-stats の統計カードを置き換える。
// 名刺 (profile.tsx) と同じ夜空テーマ。項目は順にフェードインし、数値は桁ごとに 0 から
// 最終値まで回るオドメーター風 (CSS の transform だけ、JS なし) でカウントアップして見せる。
// 静止状態の transform を最終値にしてあるので、prefers-reduced-motion では完成形の静止画になる。
import type { ReactNode } from "react";
import { Badge, Card, Separator } from "@utakata-ui/react";
import type { CardData } from "../data/types";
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
  formatCount,
  formatDateJst,
  makeStars,
  starClass,
  starStyle,
} from "./sky";

/** languages カードと横に並べる想定 (github-readme-stats と同じ高さ)。 */
export const STATS_SIZE = { width: 495, height: 195 } as const;

type Item = { key: keyof CardData["stats"]; label: string; icon: ReactNode; note?: string };

// 16x16 の簡単なアイコン (Octicons 風、stroke のみ)。
// foreignObject 内は XHTML として解釈されるため、xmlns を明示しないと SVG として描画されない。
const svgProps = {
  xmlns: "http://www.w3.org/2000/svg",
  width: 16,
  height: 16,
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const ITEMS: Array<Item> = [
  {
    key: "stars",
    label: "Total Stars",
    icon: (
      <svg {...svgProps}>
        <path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" />
      </svg>
    ),
  },
  {
    key: "commits",
    label: "Commits",
    icon: (
      <svg {...svgProps}>
        <circle cx="8" cy="8" r="2.6" />
        <path d="M1 8h4.4M10.6 8H15" />
      </svg>
    ),
  },
  {
    key: "prs",
    label: "Pull Requests",
    icon: (
      <svg {...svgProps}>
        <circle cx="4" cy="3.5" r="1.6" />
        <circle cx="4" cy="12.5" r="1.6" />
        <circle cx="12" cy="12.5" r="1.6" />
        <path d="M4 5.1v5.8M12 10.9V6.5a2 2 0 0 0-2-2H7.5M9 3l-1.5 1.5L9 6" />
      </svg>
    ),
  },
  {
    key: "issues",
    label: "Issues",
    icon: (
      <svg {...svgProps}>
        <circle cx="8" cy="8" r="6.2" />
        <circle cx="8" cy="8" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    key: "contributedTo",
    label: "Contributed to",
    note: "last year",
    icon: (
      <svg {...svgProps}>
        <path d="M2.5 2.5h8.5v9.5H4a1.5 1.5 0 0 0-1.5 1.5zM2.5 13.5A1.5 1.5 0 0 1 4 12M6 14.5v-2h3v2l-1.5-1z" />
      </svg>
    ),
  },
];

// 右側の観測窓の内側だけに星を置く。
const STARS = makeStars(14, 11, (x) => x < 66);

const DIGIT_H = 1.25; // em

const css = `
.st{${SKY_VARS_DARK}
  --ui-card-background:linear-gradient(135deg,var(--sky-1) 0%,var(--sky-2) 100%);--ui-card-border:1px solid var(--line);--ui-card-padding:16px 22px 12px;--ui-card-gap:8px;
  position:relative;overflow:hidden;height:100%;color:var(--fg);isolation:isolate}
@media (prefers-color-scheme:light){.st{${SKY_VARS_LIGHT}}}
${SKY_LAYER_CSS}
.st .nebula{animation-duration:22s}
.head{display:flex;align-items:baseline;gap:10px}
.eyebrow{font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:var(--accent);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.st .ui-card__title{font-size:16px;line-height:1.2;font-weight:700;color:var(--fg)}
.st .ui-separator{--ui-separator-color:var(--line)}
.body{display:flex;gap:18px;align-items:center;flex:1;min-height:0}
.rows{list-style:none;margin:0;padding:0;display:grid;gap:1px;flex:1;min-width:0}
.row{display:grid;grid-template-columns:18px 1fr auto;align-items:center;column-gap:8px;font-size:13px;line-height:22px}
.row svg{display:block;color:var(--accent)}
.label{color:var(--muted);white-space:nowrap}
.st .ui-badge{--ui-badge-background:var(--chip);--ui-badge-color:var(--muted);--ui-badge-border:var(--line);font-size:9.5px;line-height:1.3;padding:0 6px;margin-left:6px;vertical-align:1px}
.num{font-weight:700;color:var(--fg);font-variant-numeric:tabular-nums;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13.5px;display:inline-flex;height:${DIGIT_H}em;line-height:${DIGIT_H}em;overflow:hidden}
.dg{display:inline-block;height:${DIGIT_H}em;overflow:hidden}
.roll{display:flex;flex-direction:column;transform:translateY(var(--to));animation:st-roll 1.4s cubic-bezier(.16,.84,.3,1) both;animation-delay:var(--delay,0s)}
.roll span{display:block;height:${DIGIT_H}em}
.sep{animation:ui-fade-in .4s ease-out both;animation-delay:var(--delay,0s)}
.scope{position:relative;flex:none;width:128px;height:128px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;border:1px solid var(--line);box-shadow:inset 0 0 22px var(--chip),0 0 18px rgba(88,166,255,.12)}
.scope::before{content:"";position:absolute;inset:7px;border-radius:50%;border:1px dashed var(--line);animation:biz-spin 50s linear infinite}
.scope::after{content:"";position:absolute;left:50%;top:3px;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:var(--accent);box-shadow:0 0 8px var(--accent);transform-origin:2.5px 61px;animation:biz-spin 12s linear infinite}
.scope .big{font-size:24px;font-weight:700;line-height:1.1;color:var(--fg)}
.scope .big .num{font-size:24px}
.scope .cap{font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-top:3px;line-height:1.3}
.foot{display:flex;justify-content:space-between;font-size:10px;color:var(--muted);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.04em}
@keyframes st-roll{from{transform:translateY(0)}}
${SKY_KEYFRAMES}
@keyframes biz-spin{to{transform:rotate(360deg)}}
`;

// 項目数で変わる CSS (#25)。既定 (5 項目) の出力を変えないよう、必要なときだけ足す。
// 4 項目は行間を少し広げ、1〜3 項目は文字も大きくして、空いた縦の余白を埋める。
const ROWS_CSS: Record<number, string> = {
  4: `.rows{gap:4px}`,
  3: `.rows{gap:6px}.row{font-size:14px;line-height:26px;grid-template-columns:20px 1fr auto}.row svg{width:18px;height:18px}.num{font-size:15.5px}`,
  2: `.rows{gap:10px}.row{font-size:15px;line-height:30px;grid-template-columns:20px 1fr auto}.row svg{width:18px;height:18px}.num{font-size:18px}`,
  1: `.row{font-size:15px;line-height:30px;grid-template-columns:20px 1fr auto}.row svg{width:18px;height:18px}.num{font-size:22px}`,
  0: `.body{justify-content:center}`,
};

/**
 * 数値をオドメーター風に描画する。数字 1 桁ごとに 0..d の縦列を作り、
 * 静止状態は最終桁 (translateY(-d)) 、アニメーションは 0 から回り込む。
 */
/** `start` はアニメーション開始の遅延 (ms)。 */
function Odometer({ value, start }: { value: string; start: number }) {
  return (
    <span className="num" aria-hidden="true">
      {value.split("").map((ch, i) => {
        const key = `${i}-${ch}`;
        const d: Record<string, string> = { "--delay": `${start + i * 60}ms` };
        if (!/\d/.test(ch)) {
          return (
            <span key={key} className="sep" style={d}>
              {ch}
            </span>
          );
        }
        const n = Number(ch);
        return (
          <span key={key} className="dg">
            <span
              className="roll"
              style={{ ...d, "--to": `-${n * DIGIT_H}em` } as Record<string, string>}
            >
              {Array.from({ length: n + 1 }, (_, k) => (
                <span key={k}>{k}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function renderStatsSvg(
  data: CardData | null,
  config: CardConfig = DEFAULT_CARD_CONFIG,
): string {
  const login = data?.user.login ?? PROFILE.login;
  const stats = data?.stats ?? null;
  const items = config.display.stats.items
    .map((k) => ITEMS.find((it) => it.key === k))
    .filter((it): it is Item => it !== undefined);
  const values = items.map((it) => (stats ? formatCount(stats[it.key]) : "—"));
  const total = data ? formatCount(data.streak.totalContributions) : "—";
  const updated = formatDateJst(data?.updatedAt);
  const title = stats
    ? `${login}'s GitHub stats. ${items.map((it, i) => `${it.label}${it.note ? ` (${it.note})` : ""}: ${values[i]}`).join(", ")}. Total contributions (all time): ${total}.${updated ? ` Updated ${updated}.` : ""}`
    : `${login}'s GitHub stats (data not available yet).`;

  return renderSvgCard(
    <Card.Root className="st">
      <div className="nebula" />
      <div className="sky">
        {STARS.map((s) => (
          <span key={s.key} className={starClass(s)} style={starStyle(s)} />
        ))}
      </div>
      <Card.Header className="head">
        <span className={`eyebrow ${anim.fadeUp}`} style={delay(0)}>
          ✦ GitHub · Stats
        </span>
        <Card.Title level="2" className={anim.fadeUp} style={delay(1)}>
          {login}
        </Card.Title>
      </Card.Header>
      <Separator className={anim.grow} style={delay(1)} />
      <div className="body">
        {items.length > 0 ? (
          <ul className="rows">
            {items.map((it, i) => (
              <li key={it.key} className={`row ${anim.fadeUp}`} style={delay(i + 2)}>
                {it.icon}
                <span className="label">
                  {it.label}
                  {it.note ? <Badge variant="outline">{it.note}</Badge> : null}
                </span>
                {stats ? (
                  <Odometer value={values[i] ?? "—"} start={(i + 2) * 120} />
                ) : (
                  <span className="num">—</span>
                )}
              </li>
            ))}
          </ul>
        ) : null}
        <div className={`scope ${anim.fadeIn}`} style={delay(3)}>
          <span className="big">{data ? <Odometer value={total} start={500} /> : "—"}</span>
          <span className="cap">
            contributions
            <br />
            all time
          </span>
        </div>
      </div>
      <div className={`foot ${anim.fadeIn}`} style={delay(8)}>
        <span>observatory · {login.toLowerCase()}</span>
        <span>{updated ? `Updated ${updated} JST` : "Awaiting first sync"}</span>
      </div>
    </Card.Root>,
    {
      ...STATS_SIZE,
      title,
      ...withAppearance(
        css + (ROWS_CSS[items.length] ?? ""),
        "st",
        resolveAppearance(config, "stats"),
      ),
    },
  );
}
