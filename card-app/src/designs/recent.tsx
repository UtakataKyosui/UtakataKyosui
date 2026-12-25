// #43 最近の活動カード (GET /cards/recent.svg)。最近 push した公開リポジトリを 3 件、新しい順に並べる。
// 示すのは「いつ push したか」という事実だけで、力の入れ具合や優先度ではない (docs/profile-design.md)。
// SVG 画像の中のリンクは README では押せないので、リンクは README 側の実テキストに置く。
import { Card, Separator } from "@utakata-ui/react";
import { withAppearance } from "../config/appearance";
import type { CardConfig } from "../config/schema";
import { DEFAULT_CARD_CONFIG, resolveAppearance } from "../config/schema";
import type { CardData, RecentRepo } from "../data/types";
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

export const RECENT_SIZE = { width: 495, height: 256 } as const;

/** カードに出す件数。データは最大 5 件持っている。 */
export const RECENT_MAX = 3;

// 見出しの右の余白にだけ粒子を置く (文字と重ならないように)。
const STARS = makeStars(8, 19, (x, y) => x < 62 || y > 14);

const css = `
.rc{${SKY_VARS_DARK}
  --ui-card-background:linear-gradient(135deg,var(--sky-1) 0%,var(--sky-2) 100%);--ui-card-border:1px solid var(--line);--ui-card-padding:16px 22px 12px;--ui-card-gap:8px;
  position:relative;overflow:hidden;height:100%;color:var(--fg);isolation:isolate}
@media (prefers-color-scheme:light){.rc{${SKY_VARS_LIGHT}}}
${SKY_LAYER_CSS}
.rc .nebula{animation-duration:26s}
.rc .ui-card__title{font-size:14px;line-height:1.4;font-weight:700;color:var(--accent)}
.rc .ui-separator{--ui-separator-color:var(--line)}
.log{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;justify-content:space-evenly;flex:1;min-height:0}
.repo{display:grid;grid-template-columns:1fr auto;column-gap:12px;align-items:baseline}
.name{font-size:20px;line-height:1.3;font-weight:700;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.date{font-size:14px;color:var(--fg);font-variant-numeric:tabular-nums;white-space:nowrap}
.desc{grid-column:1/-1;font-size:14px;line-height:1.4;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.empty{flex:1;display:flex;align-items:center;justify-content:center;font-size:16px;color:var(--muted);text-align:center}
.foot{display:flex;justify-content:space-between;font-size:12px;color:var(--muted)}
${SKY_KEYFRAMES}
`;

function describe(r: RecentRepo): string {
  return `${r.name} (${formatDateJst(r.pushedAt) ?? "日付不明"}${r.description ? `, ${r.description}` : ""})`;
}

export function renderRecentSvg(
  data: CardData | null,
  config: CardConfig = DEFAULT_CARD_CONFIG,
): string {
  const login = data?.user.login ?? PROFILE.login;
  const fetched = data?.recentRepos;
  const repos = (fetched ?? []).slice(0, RECENT_MAX);
  const updated = formatDateJst(data?.updatedAt);
  const heading = "最近 push した公開リポジトリ";
  // 未取得 (古いデータ・初回) と、取得して 0 件だったことを区別する
  const emptyText = fetched
    ? "表示できる公開リポジトリはありません"
    : "まだ取得していません。次の更新で表示されます";
  const title =
    repos.length > 0
      ? `${login} が${heading}: ${repos.map(describe).join("、")}。${updated ? `${updated} 更新。` : ""}`
      : `${login} が${heading}: ${emptyText}。`;

  return renderSvgCard(
    <Card.Root className="rc">
      <div className="nebula" />
      <div className="sky">
        {STARS.map((s) => (
          <span key={s.key} className={starClass(s)} style={starStyle(s)} />
        ))}
      </div>
      <Card.Header>
        <Card.Title level="2" className={anim.fadeUp} style={delay(0)}>
          {heading}
        </Card.Title>
      </Card.Header>
      <Separator className={anim.grow} style={delay(1)} />
      {repos.length > 0 ? (
        <ul className="log">
          {repos.map((r, i) => (
            <li key={r.name} className={`repo ${anim.fadeUp}`} style={delay(i + 2)}>
              <span className="name">{r.name}</span>
              <span className="date">{formatDateJst(r.pushedAt) ?? "—"}</span>
              <span className="desc">{r.description ?? "説明はまだありません"}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">{emptyText}</div>
      )}
      <div className={`foot ${anim.fadeIn}`} style={delay(6)}>
        <span>日付は最後に push した日 (JST)</span>
        <span>{updated ? `${updated} 更新` : "未更新"}</span>
      </div>
    </Card.Root>,
    {
      ...RECENT_SIZE,
      title,
      ...withAppearance(css, "rc", resolveAppearance(config, "recent")),
    },
  );
}
