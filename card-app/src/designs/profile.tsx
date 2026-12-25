// #11 名刺風プロフィールカード (GET /cards/card.svg)。
// 海中の観測基地をテーマにした名刺 (#41)。Utakata-UI の Card / Badge / Separator で組み、
// 右上の観測窓・昇る泡・差し込む光を CSS だけで描く。動きは泡と光のゆっくりしたものに限る。
// prefers-reduced-motion では全アニメーションが止まり、最終状態 (全要素表示) の静止画になる。
// README では幅 240px ほどまで縮むので、名前・肩書きは大きく、補足も 12px 以上にする
// (docs/profile-design.md の「大きさ・余白・リンク」)。
import { Badge, Card, Separator } from "@utakata-ui/react";
import { withAppearance } from "../config/appearance";
import type { CardConfig } from "../config/schema";
import { DEFAULT_CARD_CONFIG, resolveAppearance } from "../config/schema";
import type { CardData } from "../data/types";
import { anim, delay } from "../render/motion";
import { renderSvgCard } from "../render/svg";
import {
  SKY_KEYFRAMES,
  SKY_LAYER_CSS,
  SKY_VARS_DARK,
  SKY_VARS_LIGHT,
  makeStars,
  starClass,
  starStyle,
} from "./sky";

export const PROFILE_SIZE = { width: 495, height: 256 } as const;

/** データ未取得時に表示するログイン名。名刺の文言は CardConfig.profile (#20)。 */
export const PROFILE = { login: "UtakataKyosui" } as const;

// 文字の上には粒子を置かない (名前・肩書き・スタック / リンク欄)
const STARS = makeStars(
  22,
  7,
  (x, y) => (x > 6 && x < 80 && y > 10 && y < 60) || (x > 6 && x < 70 && y > 68 && y < 95),
);

// 右端の余白を昇る泡。[左 %, 上 %, 直径 px, 周期 s]。文字の上には置かない。
const BUBBLES: ReadonlyArray<readonly [number, number, number, number]> = [
  [76, 60, 10, 15],
  [82, 82, 16, 19],
  [87, 50, 8, 13],
  [91, 70, 12, 17],
  [95, 88, 7, 12],
];

const css = `
.biz{${SKY_VARS_DARK}
  --ui-card-background:linear-gradient(135deg,var(--sky-1) 0%,var(--sky-2) 100%);--ui-card-border:1px solid var(--line);--ui-card-padding:20px 24px 16px;--ui-card-gap:12px;
  position:relative;overflow:hidden;height:100%;color:var(--fg);isolation:isolate}
@media (prefers-color-scheme:light){.biz{${SKY_VARS_LIGHT}}}
${SKY_LAYER_CSS}
.ray{position:absolute;top:-20%;bottom:-20%;left:44%;width:26%;z-index:-1;background:linear-gradient(180deg,var(--neb-1),transparent 85%);transform:skewX(-22deg);animation:biz-ray 14s ease-in-out infinite alternate}
.ray.thin{left:74%;width:10%;animation-duration:18s}
.porthole{position:absolute;right:-46px;top:-58px;width:188px;height:188px;border:2px solid var(--line);border-radius:50%;background:radial-gradient(circle at 40% 62%,var(--neb-2),transparent 70%);box-shadow:inset 0 0 0 9px var(--chip)}
.porthole::after{content:"";position:absolute;inset:18px;border:1px solid var(--line);border-radius:50%}
.bubble{position:absolute;border-radius:50%;border:1px solid var(--ring);background:radial-gradient(circle at 35% 30%,var(--star),transparent 45%);opacity:.7;animation:biz-rise var(--d) linear infinite;animation-delay:var(--sd)}
.top{display:flex;align-items:center;gap:18px}
.avatar{flex:none;width:84px;height:84px;border-radius:50%;padding:3px;background:conic-gradient(from 200deg,var(--accent),transparent 40%,var(--accent) 70%,transparent);box-shadow:0 0 0 1px var(--ring),0 0 18px rgba(88,166,255,.25)}
.avatar img,.avatar .initials{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;background:var(--sky-2)}
.avatar .initials{display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:700;color:var(--accent);letter-spacing:.02em}
.id{display:grid;gap:4px;min-width:0}
.eyebrow{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--accent);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.biz .ui-card__title{font-size:26px;line-height:1.15;font-weight:700;letter-spacing:.01em;color:var(--fg)}
.biz .ui-card__description{font-size:20px;line-height:1.3;color:var(--muted)}
.stack{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}
.biz .ui-badge{--ui-badge-background:var(--chip);--ui-badge-color:var(--fg);--ui-badge-border:var(--line);font-size:13px;padding:1px 9px}
.biz .ui-separator{--ui-separator-color:var(--line)}
.links{display:grid;grid-template-columns:auto 1fr;column-gap:12px;row-gap:2px;font-size:13px;line-height:1.4}
.links dt{color:var(--accent);font-weight:600;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;padding-top:1px}
.links dd{margin:0;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.biz .ui-card__title,.biz .ui-card__description{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.stack{flex-wrap:nowrap;overflow:hidden}
.stack .ui-badge{flex:none;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stack.many{gap:4px}
.stack.many .ui-badge{font-size:12px;padding:1px 7px}
.links dt{max-width:9.5em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.links.dense{row-gap:1px;line-height:1.3}
${SKY_KEYFRAMES}
@keyframes biz-ray{from{opacity:.45}to{opacity:1}}
@keyframes biz-rise{0%{transform:translateY(60px);opacity:0}20%,75%{opacity:.7}100%{transform:translateY(-150px);opacity:0}}
`;

/** 名前欄の幅 (px)。カード幅 − 左右の余白 − アバター − 間隔 − 余裕。 */
const NAME_WIDTH = PROFILE_SIZE.width - 48 - 84 - 18 - 10; // 10px は見積もり誤差の余裕
const NAME_FONT = { max: 26, min: 17 } as const;
const JOB_FONT = { max: 20, min: 14 } as const;
// 全角 (CJK・かな・ハングル・全角記号) は 1em として数える
const WIDE_RE =
  /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]|[\u{20000}-\u{3fffd}]/u;

/** 太字での文字列の幅を em で見積もる (全角 1em、大文字 0.72em、それ以外 0.58em)。 */
export function estimateEm(text: string): number {
  let em = 0;
  for (const ch of text) {
    em += WIDE_RE.test(ch) ? 1 : /[A-Z@]/.test(ch) ? 0.72 : 0.58;
  }
  return em;
}

/** 名前が 1 行に収まるよう 26px から 17px まで縮める。それでも長ければ CSS で省略記号 (…) になる。 */
export function nameFontSize(name: string): number {
  return fitFontSize(name, NAME_FONT);
}

/** 肩書きも同じように 20px から 14px まで縮める。 */
export function jobFontSize(title: string): number {
  return fitFontSize(title, JOB_FONT);
}

function fitFontSize(text: string, font: { max: number; min: number }): number {
  const em = estimateEm(text);
  if (em === 0) {
    return font.max;
  }
  return Math.max(font.min, Math.min(font.max, Math.floor(NAME_WIDTH / em)));
}

/**
 * スタックのバッジが 1 行 (名前欄の幅) に収まるよう、各バッジの最大幅 (px) を決める。
 * 短いバッジはそのまま、長いものから同じ幅に揃えて削る (水位を下げるように)。
 * 収まるなら null (制限なし)。見積もりが外れた分は CSS の … と overflow で吸収する。
 */
export function badgeMaxWidth(stack: ReadonlyArray<string>): number | null {
  const many = stack.length > 4;
  const font = many ? 12 : 13;
  const pad = (many ? 7 : 9) * 2 + 2;
  const gap = many ? 4 : 6;
  const avail = NAME_WIDTH - gap * Math.max(0, stack.length - 1);
  const widths = stack.map((t) => estimateEm(t) * font + pad).sort((a, b) => a - b);
  if (widths.reduce((a, b) => a + b, 0) <= avail) {
    return null;
  }
  let rest = avail;
  for (let i = 0; i < widths.length; i++) {
    const cap = rest / (widths.length - i);
    if (widths[i] > cap) {
      return Math.floor(cap);
    }
    rest -= widths[i];
  }
  return null;
}

function bubbleStyle(
  x: number,
  y: number,
  size: number,
  duration: number,
  index: number,
): Record<string, string> {
  return {
    left: `${x}%`,
    top: `${y}%`,
    width: `${size}px`,
    height: `${size}px`,
    "--d": `${duration}s`,
    // 負の遅延で、表示した瞬間から泡が散らばっているようにする
    "--sd": `-${index * 3}s`,
  };
}

function initials(name: string): string {
  const caps = name.match(/[A-Z]/g)?.slice(0, 2).join("");
  return caps && caps.length > 0 ? caps : name.slice(0, 2).toUpperCase();
}

export function renderProfileSvg(
  data: CardData | null,
  config: CardConfig = DEFAULT_CARD_CONFIG,
): string {
  const login = config.profile.name ?? data?.user.login ?? PROFILE.login;
  const { title: jobTitle, stack, links } = config.profile;
  const avatar = data?.user.avatarDataUri ?? null;
  const nameSize = nameFontSize(login);
  const jobSize = jobFontSize(jobTitle);
  const badgeCap = badgeMaxWidth(stack);
  return renderSvgCard(
    <Card.Root className="biz">
      <div className="nebula" />
      <div className="sky">
        {STARS.map((s) => (
          <span key={s.key} className={starClass(s)} style={starStyle(s)} />
        ))}
        <div className="ray" />
        <div className="ray thin" />
        <div className="porthole" />
        {BUBBLES.map(([x, y, size, duration], i) => (
          <span key={x} className="bubble" style={bubbleStyle(x, y, size, duration, i)} />
        ))}
      </div>
      <div className="top">
        <div className={`avatar ${anim.fadeIn}`} style={delay(0)}>
          {avatar ? (
            <img src={avatar} alt="" width={78} height={78} />
          ) : (
            <span className="initials">{initials(login)}</span>
          )}
        </div>
        <Card.Header className="id">
          <span className={`eyebrow ${anim.fadeUp}`} style={delay(1)}>
            Underwater Observatory
          </span>
          <Card.Title
            level="1"
            className={anim.fadeUp}
            style={
              nameSize === NAME_FONT.max ? delay(2) : { ...delay(2), fontSize: `${nameSize}px` }
            }
          >
            {login}
          </Card.Title>
          {jobTitle.trim() === "" ? null : (
            <Card.Description
              className={anim.fadeUp}
              style={
                jobSize === JOB_FONT.max ? delay(3) : { ...delay(3), fontSize: `${jobSize}px` }
              }
            >
              {jobTitle}
            </Card.Description>
          )}
          {stack.length === 0 ? null : (
            <div className={stack.length > 4 ? "stack many" : "stack"}>
              {stack.map((t, i) => (
                <Badge
                  key={t}
                  variant="outline"
                  className={anim.fadeUp}
                  style={
                    badgeCap === null
                      ? delay(i + 4)
                      : { ...delay(i + 4), maxWidth: `${badgeCap}px` }
                  }
                >
                  {t}
                </Badge>
              ))}
            </div>
          )}
        </Card.Header>
      </div>
      {links.length === 0 ? null : (
        <>
          <Separator className={anim.fadeIn} style={delay(6)} />
          <dl
            className={`links${links.length >= 4 ? " dense" : ""} ${anim.fadeUp}`}
            style={delay(7)}
          >
            {links.map((l) => [
              <dt key={`t-${l.label}`}>{l.label}</dt>,
              <dd key={`d-${l.label}`}>{l.text}</dd>,
            ])}
          </dl>
        </>
      )}
    </Card.Root>,
    {
      ...PROFILE_SIZE,
      title: `${login} — ${jobTitle}. Stack: ${stack.join(", ")}. ${links.map((l) => `${l.label}: ${l.text}`).join(". ")}`,
      ...withAppearance(css, "biz", resolveAppearance(config, "card")),
    },
  );
}
