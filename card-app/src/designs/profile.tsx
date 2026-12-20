// #11 名刺風プロフィールカード (GET /cards/card.svg)。
// 夜空 (観測所) をテーマにした名刺。Utakata-UI の Card / Badge / Separator で組み、
// 星のまたたき・表面を横切る光沢・ゆっくり動く星雲を CSS アニメーションだけで付ける。
// prefers-reduced-motion では全アニメーションが止まり、最終状態 (全要素表示) の静止画になる。
import { Badge, Card, Separator } from "@utakata-ui/react";
import { appearanceCss } from "../config/appearance";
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

export const PROFILE_SIZE = { width: 495, height: 240 } as const;

/** データ未取得時に表示するログイン名。名刺の文言は CardConfig.profile (#20)。 */
export const PROFILE = { login: "UtakataKyosui" } as const;

// 文字の上には星を置かない (名前・肩書き・スタック / リンク欄)
const STARS = makeStars(
  30,
  7,
  (x, y) => (x > 6 && x < 80 && y > 10 && y < 60) || (x > 6 && x < 70 && y > 68 && y < 95),
);

const css = `
.biz{${SKY_VARS_DARK}
  --ui-card-background:linear-gradient(135deg,var(--sky-1) 0%,var(--sky-2) 100%);--ui-card-border:1px solid var(--line);--ui-card-padding:22px 24px 18px;--ui-card-gap:14px;
  position:relative;overflow:hidden;height:100%;color:var(--fg);isolation:isolate}
@media (prefers-color-scheme:light){.biz{${SKY_VARS_LIGHT}}}
${SKY_LAYER_CSS}
.shine{position:absolute;top:-20%;bottom:-20%;left:0;width:38%;z-index:3;pointer-events:none;background:linear-gradient(100deg,transparent 0%,rgba(255,255,255,.0) 30%,rgba(255,255,255,.13) 50%,rgba(255,255,255,0) 70%,transparent 100%);transform:translateX(-160%) skewX(-12deg);animation:biz-shine 7s ease-in-out 1.2s infinite}
@media (prefers-color-scheme:light){.shine{background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.75) 50%,transparent 70%)}}
.orbit{position:absolute;right:-60px;top:-70px;width:220px;height:220px;border:1px dashed var(--line);border-radius:50%;z-index:-1}
.orbit::after{content:"";position:absolute;left:50%;top:-3px;width:6px;height:6px;margin-left:-3px;border-radius:50%;background:var(--accent);box-shadow:0 0 8px var(--accent)}
.orbit{animation:biz-spin 60s linear infinite}
.top{display:flex;align-items:center;gap:18px}
.avatar{flex:none;width:84px;height:84px;border-radius:50%;padding:3px;background:conic-gradient(from 200deg,var(--accent),transparent 40%,var(--accent) 70%,transparent);box-shadow:0 0 0 1px var(--ring),0 0 18px rgba(88,166,255,.25)}
.avatar img,.avatar .initials{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;background:var(--sky-2)}
.avatar .initials{display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:700;color:var(--accent);letter-spacing:.02em}
.id{display:grid;gap:4px;min-width:0}
.eyebrow{font-size:10.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--accent);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.biz .ui-card__title{font-size:26px;line-height:1.15;font-weight:700;letter-spacing:.01em;color:var(--fg)}
.biz .ui-card__description{font-size:14px;color:var(--muted)}
.stack{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}
.biz .ui-badge{--ui-badge-background:var(--chip);--ui-badge-color:var(--fg);--ui-badge-border:var(--line);font-size:11.5px;padding:1px 9px}
.biz .ui-separator{--ui-separator-color:var(--line)}
.links{display:grid;grid-template-columns:auto 1fr;column-gap:12px;row-gap:3px;font-size:12.5px;line-height:1.45}
.links dt{color:var(--accent);font-weight:600;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;padding-top:1px}
.links dd{margin:0;color:var(--fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.biz .ui-card__title,.biz .ui-card__description{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.stack{flex-wrap:nowrap;overflow:hidden}
.stack .ui-badge{flex:none;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stack.many{gap:4px}
.stack.many .ui-badge{font-size:10.5px;padding:1px 7px}
.links dt{max-width:9.5em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.links.dense{row-gap:1px;line-height:1.3}
${SKY_KEYFRAMES}
@keyframes biz-shine{0%{transform:translateX(-160%) skewX(-12deg)}35%,100%{transform:translateX(360%) skewX(-12deg)}}
@keyframes biz-spin{to{transform:rotate(360deg)}}
`;

/** 名前欄の幅 (px)。カード幅 − 左右の余白 − アバター − 間隔 − 余裕。 */
const NAME_WIDTH = PROFILE_SIZE.width - 48 - 84 - 18 - 10; // 10px は見積もり誤差の余裕
const NAME_FONT = { max: 26, min: 17 } as const;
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
  const em = estimateEm(name);
  if (em === 0) {
    return NAME_FONT.max;
  }
  return Math.max(NAME_FONT.min, Math.min(NAME_FONT.max, Math.floor(NAME_WIDTH / em)));
}

/**
 * スタックのバッジが 1 行 (名前欄の幅) に収まるよう、各バッジの最大幅 (px) を決める。
 * 短いバッジはそのまま、長いものから同じ幅に揃えて削る (水位を下げるように)。
 * 収まるなら null (制限なし)。見積もりが外れた分は CSS の … と overflow で吸収する。
 */
export function badgeMaxWidth(stack: ReadonlyArray<string>): number | null {
  const many = stack.length > 4;
  const font = many ? 10.5 : 11.5;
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
  const badgeCap = badgeMaxWidth(stack);
  return renderSvgCard(
    <Card.Root className="biz">
      <div className="nebula" />
      <div className="sky">
        {STARS.map((s) => (
          <span key={s.key} className={starClass(s)} style={starStyle(s)} />
        ))}
        <div className="orbit" />
      </div>
      <div className="shine" />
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
            ✦ GitHub · Profile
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
            <Card.Description className={anim.fadeUp} style={delay(3)}>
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
      css: css + appearanceCss("biz", resolveAppearance(config, "card")),
    },
  );
}
