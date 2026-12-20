// #14 ストリークカード (GET /cards/streak.svg)。streak-stats.demolab.com を置き換える。
// stats / languages と同じ夜空テーマ・同じ 495×195 (元のストリークカードと同じ寸法で、
// README で単独中央寄せでも他カードと横並びでも収まる)。
// 3 列: 総コントリビューション (全期間) / 現在のストリーク (リングが描かれる + 炎) / 最長ストリーク。
// 静止状態はすべて完成形なので reduced-motion でも崩れない。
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

export const STREAK_SIZE = { width: 495, height: 195 } as const;

// ヘッダー右側の余白だけに星を置く。
const STARS = makeStars(10, 17, (x, y) => x < 55 || y > 24);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parseDay(s: string | null | undefined): { y: number; m: number; d: number } | null {
  const m = s ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(s) : null;
  if (!m) {
    return null;
  }
  return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
}

function md(p: { m: number; d: number }): string {
  return `${MONTHS[p.m - 1]} ${p.d}`;
}

/**
 * "2025-01-01", "2025-02-11" → "Jan 1 – Feb 11, 2025"。
 * 年をまたぐと両方に年をつけ、同じ日なら 1 日だけ。`end` が null なら "– Present"。
 */
export function formatRange(start: string | null, end: string | null): string | null {
  const a = parseDay(start);
  if (!a) {
    return null;
  }
  const b = parseDay(end);
  if (!b) {
    return `${md(a)}, ${a.y} – Present`;
  }
  if (start === end) {
    return `${md(a)}, ${a.y}`;
  }
  return a.y === b.y ? `${md(a)} – ${md(b)}, ${b.y}` : `${md(a)}, ${a.y} – ${md(b)}, ${b.y}`;
}

/** リングの塗り (0..100)。最長に対する現在の割合。0 日でなければ見えるように最低 4。 */
export function ringPercent(current: number, longest: number): number {
  if (!(current > 0)) {
    return 0;
  }
  const best = Math.max(longest, current);
  return Math.max(4, Math.min(100, Math.round((current / best) * 100)));
}

const svgNs = "http://www.w3.org/2000/svg";

const css = `
.sk{${SKY_VARS_DARK}
  --ui-card-background:linear-gradient(135deg,var(--sky-1) 0%,var(--sky-2) 100%);--ui-card-border:1px solid var(--line);--ui-card-padding:16px 22px 12px;--ui-card-gap:8px;
  --fire:#f85149;--fire-2:#ffa657;--track:rgba(157,167,179,.16);
  position:relative;overflow:hidden;height:100%;color:var(--fg);isolation:isolate}
@media (prefers-color-scheme:light){.sk{${SKY_VARS_LIGHT};--fire:#cf222e;--fire-2:#d1631c;--track:rgba(87,96,106,.14)}}
${SKY_LAYER_CSS}
.sk .nebula{animation-duration:26s}
.head{display:flex;align-items:baseline;gap:10px}
.eyebrow{font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:var(--accent);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.sk .ui-card__title{font-size:16px;line-height:1.2;font-weight:700;color:var(--fg)}
.sk .ui-separator{--ui-separator-color:var(--line)}
.body{display:grid;grid-template-columns:1fr 132px 1fr;align-items:center;flex:1;min-height:0}
.col{display:flex;flex-direction:column;align-items:center;text-align:center;gap:2px;min-width:0;position:relative}
.mid::before,.mid::after{content:"";position:absolute;top:22px;height:56px;width:1px;background:var(--line)}
.mid::before{left:-6px}
.mid::after{right:-6px}
.val{font-size:26px;line-height:1.1;font-weight:700;color:var(--fg);font-variant-numeric:tabular-nums}
.lbl{font-size:11.5px;color:var(--muted);white-space:nowrap}
.range{font-size:9.5px;color:var(--muted);opacity:.85;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:nowrap}
.sk .ui-badge{--ui-badge-background:var(--chip);--ui-badge-color:var(--muted);--ui-badge-border:var(--line);font-size:9px;line-height:1.3;padding:0 6px;margin-left:5px;vertical-align:1px}
.ring{position:relative;width:72px;height:72px;margin-top:6px}
.ring .dial{position:absolute;inset:0;display:block;transform:rotate(-90deg)}
.ring .trk{stroke:var(--track)}
.ring .arc{stroke:url(#sk-grad);stroke-dasharray:100;stroke-dashoffset:var(--off);animation:sk-draw 1.6s cubic-bezier(.3,.7,.2,1) both;animation-delay:.45s;filter:drop-shadow(0 0 3px rgba(248,81,73,.45))}
.ring .in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.ring .cur{font-size:24px;font-weight:700;line-height:1;color:var(--fg);font-variant-numeric:tabular-nums}
.ring .unit{font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-top:2px}
.flame{position:absolute;left:50%;top:-9px;width:18px;height:18px;margin-left:-9px;display:block;color:var(--fire);background:var(--sky-1);border-radius:50%;animation:sk-flicker 2.4s ease-in-out infinite;animation-delay:2s;transform-origin:50% 80%}
.flame.off{color:var(--muted);animation:none}
.flame.off path{fill:var(--muted);opacity:.8}
.mid .lbl{color:var(--fire);font-weight:600;margin-top:1px}
.mid.zero .lbl{color:var(--muted)}
.foot{display:flex;justify-content:space-between;font-size:10px;color:var(--muted);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.04em}
@keyframes sk-draw{from{stroke-dashoffset:100}}
@keyframes sk-flicker{0%,100%{transform:scale(1) rotate(0)}30%{transform:scale(1.08,.94) rotate(-4deg)}60%{transform:scale(.95,1.07) rotate(3deg)}}
${SKY_KEYFRAMES}
`;

// showTotal=false (#25) のときだけ足す。2 列 (現在 | 最長) にして、仕切りは間の 1 本だけにする。
// 既定 (3 列) の出力を変えないよう、css 本体には入れない。
const TWO_COL_CSS = `
.body{grid-template-columns:1fr 1fr;padding:0 28px}
.mid::before{display:none}
.mid::after{right:0}
.side .val{font-size:30px}
`;

function Flame({ off }: { off: boolean }) {
  // 炎 (外側) + 小さな芯。foreignObject 内なので xmlns を明示する。
  return (
    <svg
      xmlns={svgNs}
      className={`flame${off ? " off" : ""}`}
      viewBox="0 0 18 18"
      aria-hidden="true"
    >
      <path
        d="M9 2.2c.6 2.3 3.9 3.9 3.9 7.6A3.9 3.9 0 0 1 5.1 9.8c0-1.6.8-2.6 1.6-3.4.1 1 .6 1.7 1.3 2C8 6.4 8.2 4.2 9 2.2z"
        fill="currentColor"
      />
      <path
        d="M9 9.2c.9.9 1.6 1.6 1.6 2.6a1.6 1.6 0 0 1-3.2 0c0-1 .7-1.7 1.6-2.6z"
        fill="var(--fire-2)"
      />
    </svg>
  );
}

export function renderStreakSvg(
  data: CardData | null,
  config: CardConfig = DEFAULT_CARD_CONFIG,
): string {
  const login = data?.user.login ?? PROFILE.login;
  const s = data?.streak ?? null;
  const today = formatDateJst(data?.updatedAt);
  const since = formatDateJst(data?.user.createdAt);
  const total = s ? formatCount(s.totalContributions) : "—";
  const current = s?.current ?? 0;
  const longest = s?.longest ?? 0;
  const totalRange = since ? formatRange(since, null) : null;
  const currentRange = current > 0 ? formatRange(s?.currentStart ?? null, today) : null;
  const longestRange =
    longest > 0 ? formatRange(s?.longestStart ?? null, s?.longestEnd ?? null) : null;
  const pct = ringPercent(current, longest);
  const zero = !s || current === 0;
  const showTotal = config.display.streak.showTotal;

  const title = s
    ? `${login}'s contribution streak.${showTotal ? ` Total contributions (all time): ${total}${totalRange ? `, ${totalRange}` : ""}.` : ""} Current streak: ${current} ${current === 1 ? "day" : "days"}${currentRange ? `, ${currentRange}` : ""}. Longest streak: ${longest} ${longest === 1 ? "day" : "days"}${longestRange ? `, ${longestRange}` : ""}.${today ? ` Updated ${today}.` : ""}`
    : `${login}'s contribution streak (data not available yet).`;

  return renderSvgCard(
    <Card.Root className="sk">
      <div className="nebula" />
      <div className="sky">
        {STARS.map((st) => (
          <span key={st.key} className={starClass(st)} style={starStyle(st)} />
        ))}
      </div>
      <Card.Header className="head">
        <span className={`eyebrow ${anim.fadeUp}`} style={delay(0)}>
          ✦ GitHub · Streak
        </span>
        <Card.Title level="2" className={anim.fadeUp} style={delay(1)}>
          Daily Orbit
        </Card.Title>
      </Card.Header>
      <Separator className={anim.grow} style={delay(1)} />
      <div className="body">
        {showTotal ? (
          <div className={`col side ${anim.fadeUp}`} style={delay(2)}>
            <span className="val">{total}</span>
            <span className="lbl">
              Total Contributions
              <Badge variant="outline">all time</Badge>
            </span>
            <span className="range">{totalRange ?? "—"}</span>
          </div>
        ) : null}
        <div className={`col mid${zero ? " zero" : ""} ${anim.fadeIn}`} style={delay(2)}>
          <div className="ring">
            <svg xmlns={svgNs} className="dial" viewBox="0 0 76 76" aria-hidden="true">
              <defs>
                <linearGradient id="sk-grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="var(--fire-2)" />
                  <stop offset="1" stopColor="var(--fire)" />
                </linearGradient>
              </defs>
              <circle className="trk" cx="38" cy="38" r="33" fill="none" strokeWidth="5" />
              {pct > 0 ? (
                <circle
                  className="arc"
                  cx="38"
                  cy="38"
                  r="33"
                  fill="none"
                  strokeWidth="5"
                  strokeLinecap="round"
                  pathLength={100}
                  style={{ "--off": String(100 - pct) } as Record<string, string>}
                />
              ) : null}
            </svg>
            <Flame off={zero} />
            <div className="in">
              <span className="cur">{s ? current : "—"}</span>
              <span className="unit">{current === 1 ? "day" : "days"}</span>
            </div>
          </div>
          <span className="lbl">Current Streak</span>
          <span className="range">{currentRange ?? (s ? "Start one today ✦" : "—")}</span>
        </div>
        <div className={`col side ${anim.fadeUp}`} style={delay(4)}>
          <span className="val">{s ? longest : "—"}</span>
          <span className="lbl">Longest Streak</span>
          <span className="range">{longestRange ?? "—"}</span>
        </div>
      </div>
      <div className={`foot ${anim.fadeIn}`} style={delay(8)}>
        <span>orbit · {login.toLowerCase()}</span>
        <span>{today ? `Updated ${today} JST` : "Awaiting first sync"}</span>
      </div>
    </Card.Root>,
    {
      ...STREAK_SIZE,
      title,
      ...withAppearance(
        showTotal ? css : css + TWO_COL_CSS,
        "sk",
        resolveAppearance(config, "streak"),
      ),
    },
  );
}
