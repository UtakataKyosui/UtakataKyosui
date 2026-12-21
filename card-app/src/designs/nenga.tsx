// お年賀 (年賀状) デザインのカスタムカード (GET /cards/<slug>.svg、design: "nenga")。
// 並びと高さの計算はメモ (custom.tsx) と同じ: 見出し → 本文 → リンク → フッター。
// 見た目だけを変える: 朱色の地に金の二重枠、昇る朝日、梅の花、金の粉が舞う。
// 配色はメモと同じ CSS 変数 (--sky-1 … --accent) で持つので、テーマ・アクセントの設定もそのまま効く。
import { Card, Separator } from "@utakata-ui/react";
import { withAppearance } from "../config/appearance";
import type { CardConfig, CustomCard } from "../config/schema";
import { DEFAULT_CARD_CONFIG, resolveCustomAppearance } from "../config/schema";
import { anim, delay } from "../render/motion";
import { renderSvgCard } from "../render/svg";
import type { CustomRenderOptions } from "./custom";
import { CUSTOM_WIDTH, customLayout, titleFontSize } from "./custom";
import { PROFILE } from "./profile";
import { makeStars, starStyle } from "./sky";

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

// 金の粉。文字の上は避けて、四隅寄りに散らす
const DUST = makeStars(18, 2027, (x, y) => x > 6 && x < 70 && y > 14 && y < 90);

// 梅の花 (右下)。位置は % 、大きさは px
const PLUM = [
  { x: 84, y: 76, size: 26, delay: 0 },
  { x: 92.5, y: 62, size: 18, delay: 1 },
  { x: 74, y: 66, size: 14, delay: 2 },
] as const;

const NENGA_DARK =
  "--sky-1:#7a1020;--sky-2:#3d0710;--neb-1:rgba(255,196,92,.22);--neb-2:rgba(255,120,120,.14);--fg:#fff5e6;--muted:#e8c9a8;--accent:#f2c14e;--star:#ffd98a;--line:rgba(242,193,78,.45);--ring:rgba(242,193,78,.7);--chip:rgba(242,193,78,.14);--sun:#e8352b;--petal:#ffd3dc;";
const NENGA_LIGHT =
  "--sky-1:#fffaf0;--sky-2:#fbe9d7;--neb-1:rgba(232,53,43,.10);--neb-2:rgba(242,193,78,.18);--fg:#3a1410;--muted:#7a4a3a;--accent:#b8860b;--star:#d4a62a;--line:rgba(184,134,11,.45);--ring:rgba(184,134,11,.6);--chip:rgba(184,134,11,.1);--sun:#d7261e;--petal:#e85b7a;";

const SERIF = `"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","Noto Serif CJK JP",serif`;

const css = `
.nenga{${NENGA_DARK}
  --ui-card-background:radial-gradient(120% 90% at 85% 0%,var(--neb-1) 0%,transparent 55%),linear-gradient(160deg,var(--sky-1) 0%,var(--sky-2) 100%);--ui-card-border:1px solid var(--line);--ui-card-padding:20px 24px 16px;--ui-card-gap:12px;
  position:relative;overflow:hidden;height:100%;color:var(--fg);isolation:isolate;display:flex;flex-direction:column}
@media (prefers-color-scheme:light){.nenga{${NENGA_LIGHT}}.nenga .ui-card__title{text-shadow:none}}
.nenga-frame{position:absolute;inset:6px;border:1.5px solid var(--line);border-radius:10px;pointer-events:none;z-index:0}
.nenga-frame::after{content:"";position:absolute;inset:3px;border:.5px solid var(--line);border-radius:8px}
.nenga-sun{position:absolute;top:-38px;right:-30px;width:150px;height:150px;border-radius:50%;z-index:0;pointer-events:none;
  background:radial-gradient(circle at 50% 50%,var(--sun) 0%,var(--sun) 52%,transparent 53%);
  box-shadow:0 0 60px 10px rgba(232,53,43,.35);animation:nenga-rise 1.6s cubic-bezier(.2,.8,.2,1) both,nenga-glow 6s ease-in-out 1.6s infinite}
.nenga-rays{position:absolute;top:-38px;right:-30px;width:150px;height:150px;z-index:0;pointer-events:none;opacity:.35;
  background:repeating-conic-gradient(from 0deg,var(--accent) 0deg 4deg,transparent 4deg 18deg);border-radius:50%;
  -webkit-mask:radial-gradient(circle,transparent 58%,#000 60%,transparent 100%);mask:radial-gradient(circle,transparent 58%,#000 60%,transparent 100%);
  animation:nenga-spin 60s linear infinite}
.nenga-dust{position:absolute;inset:0;z-index:1;pointer-events:none}
.nenga-dust span{position:absolute;border-radius:50%;background:var(--star);box-shadow:0 0 4px var(--star);animation:nenga-twinkle var(--d,4s) ease-in-out var(--sd,0s) infinite}
.nenga-plum{position:absolute;z-index:1;pointer-events:none;transform:translate(-50%,-50%);animation:nenga-bloom 1.2s cubic-bezier(.2,.8,.2,1) both,nenga-sway 7s ease-in-out infinite;animation-delay:var(--delay,0s),calc(var(--delay,0s) + 1.2s)}
.nenga-plum i{position:absolute;left:50%;top:50%;width:46%;height:46%;margin:-23% 0 0 -23%;border-radius:50%;background:var(--petal);opacity:.92}
.nenga-plum i:nth-child(1){transform:translateY(-52%)}
.nenga-plum i:nth-child(2){transform:rotate(72deg) translateY(-52%)}
.nenga-plum i:nth-child(3){transform:rotate(144deg) translateY(-52%)}
.nenga-plum i:nth-child(4){transform:rotate(216deg) translateY(-52%)}
.nenga-plum i:nth-child(5){transform:rotate(288deg) translateY(-52%)}
.nenga-plum b{position:absolute;left:50%;top:50%;width:26%;height:26%;margin:-13% 0 0 -13%;border-radius:50%;background:var(--accent)}
.nenga > :not(.nenga-frame):not(.nenga-sun):not(.nenga-rays):not(.nenga-dust):not(.nenga-plum){position:relative;z-index:2}
.nenga-head{display:grid;grid-template-columns:4px minmax(0,1fr);column-gap:10px;row-gap:4px;height:46px;align-content:center}
.nenga-bar{grid-row:1 / span 2;border-radius:2px;background:linear-gradient(var(--accent),transparent)}
.nenga-eyebrow{font-size:10.5px;line-height:14px;letter-spacing:.22em;color:var(--accent);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.nenga .ui-card__title{font-size:22px;line-height:28px;font-weight:700;letter-spacing:.18em;font-family:${SERIF};color:var(--accent);text-shadow:0 1px 0 rgba(0,0,0,.25);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.nenga .ui-separator{--ui-separator-color:var(--line);flex:none}
.nenga-body{margin:0;max-width:72%;font-size:13.5px;line-height:22px;font-family:${SERIF};color:var(--fg);white-space:pre-wrap;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}
.nenga-links{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:12px;margin:0;max-width:72%;font-size:12.5px;line-height:19px}
.nenga-links dt{color:var(--accent);font-weight:600;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;max-width:9.5em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nenga-links dd{margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nenga-foot{margin-top:auto;display:flex;justify-content:space-between;gap:12px;font-size:10.5px;line-height:14px;color:var(--muted);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.06em}
.nenga-foot span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nenga-seal{display:inline-block;margin-right:6px;padding:0 3px;border:1px solid var(--sun);border-radius:2px;color:var(--sun);font-family:${SERIF};font-weight:700}
@media (prefers-color-scheme:dark){.nenga-seal{color:var(--accent);border-color:var(--accent)}}
@keyframes nenga-rise{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
@keyframes nenga-glow{0%,100%{box-shadow:0 0 60px 10px rgba(232,53,43,.35)}50%{box-shadow:0 0 80px 18px rgba(232,53,43,.5)}}
@keyframes nenga-spin{to{transform:rotate(360deg)}}
@keyframes nenga-twinkle{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:1;transform:scale(1.15)}}
@keyframes nenga-bloom{from{opacity:0;transform:translate(-50%,-50%) scale(.2) rotate(-40deg)}to{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(0)}}
@keyframes nenga-sway{0%,100%{rotate:0deg}50%{rotate:8deg}}
`;

export type NengaRenderOptions = CustomRenderOptions & {
  /** 年の表示に使う日時。省略時は現在。テストで固定するため。 */
  now?: Date;
};

/** お年賀デザインでカスタムカードを描く。 */
export function renderNengaSvg(
  card: CustomCard,
  config: CardConfig = DEFAULT_CARD_CONFIG,
  opts: NengaRenderOptions = {},
): string {
  const layout = customLayout(card);
  const titleSize = titleFontSize(card.title);
  const login = opts.login ?? PROFILE.login;
  const year = nengaYear(opts.now);
  const hasBody = layout.bodyLines > 0;
  return renderSvgCard(
    <Card.Root className="nenga">
      <div className="nenga-frame" />
      <div className="nenga-rays" />
      <div className="nenga-sun" />
      <div className="nenga-dust">
        {DUST.map((s) => (
          <span key={s.key} style={starStyle(s)} />
        ))}
      </div>
      {PLUM.map((p, i) => (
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
      <Card.Header className="nenga-head">
        <span className={`nenga-bar ${anim.grow}`} style={delay(0)} />
        <span className={`nenga-eyebrow ${anim.fadeUp}`} style={delay(0)}>
          HAPPY NEW YEAR {year}
        </span>
        <Card.Title
          level="1"
          className={anim.fadeUp}
          style={titleSize === 22 ? delay(1) : { ...delay(1), fontSize: `${titleSize}px` }}
        >
          {card.title}
        </Card.Title>
      </Card.Header>
      <Separator className={anim.fadeIn} style={delay(2)} />
      {hasBody ? (
        <p
          className={`nenga-body ${anim.fadeUp}`}
          style={{ ...delay(3), WebkitLineClamp: layout.bodyLines }}
        >
          {card.body}
        </p>
      ) : null}
      {card.links.length === 0 ? null : (
        <dl className={`nenga-links ${anim.fadeUp}`} style={delay(hasBody ? 4 : 3)}>
          {card.links.map((l, i) => [
            <dt key={`t-${i}`}>{l.label}</dt>,
            <dd key={`d-${i}`}>{l.text}</dd>,
          ])}
        </dl>
      )}
      <div className={`nenga-foot ${anim.fadeIn}`} style={delay(5)}>
        <span>
          <span className="nenga-seal">{zodiacOf(year)}</span>@{login}
        </span>
        <span>
          {year} · {reiwaLabel(year)}
        </span>
      </div>
    </Card.Root>,
    {
      width: CUSTOM_WIDTH,
      height: layout.height,
      title: [
        `Happy New Year ${year}`,
        card.title,
        card.body.replaceAll("\n", " "),
        ...card.links.map((l) => `${l.label}: ${l.text}`),
      ]
        .filter((s) => s.trim() !== "")
        .join(". "),
      ...withAppearance(css, "nenga", resolveCustomAppearance(config, card)),
    },
  );
}
