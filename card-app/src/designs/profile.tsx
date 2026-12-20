// #11 名刺風プロフィールカード (GET /cards/card.svg)。
// 夜空 (観測所) をテーマにした名刺。Utakata-UI の Card / Badge / Separator で組み、
// 星のまたたき・表面を横切る光沢・ゆっくり動く星雲を CSS アニメーションだけで付ける。
// prefers-reduced-motion では全アニメーションが止まり、最終状態 (全要素表示) の静止画になる。
import { Badge, Card, Separator } from "@utakata-ui/react";
import type { CardData } from "../data/types";
import { anim, delay } from "../render/motion";
import { renderSvgCard } from "../render/svg";

export const PROFILE_SIZE = { width: 495, height: 240 } as const;

export const PROFILE = {
  login: "UtakataKyosui",
  title: "Web Frontend Engineer",
  stack: ["TypeScript", "Rust", "WebAssembly"],
  links: [
    { label: "Portfolio", value: "portfolio.utakata.workers.dev" },
    { label: "Zenn", value: "zenn.dev/ayaextech_fill" },
    { label: "Misskey", value: "@UtakataKyosui@misskey.systems" },
  ],
} as const;

// 決定的な疑似乱数で星の配置を作る (毎回同じ SVG になるように)。
function stars(count: number, seed = 7) {
  let s = seed;
  const rnd = () => {
    s = (s * 16_807) % 2_147_483_647;
    return s / 2_147_483_647;
  };
  const out = [];
  while (out.length < count) {
    const x = Math.round(rnd() * 1000) / 10;
    const y = Math.round(rnd() * 1000) / 10;
    const size = rnd() < 0.18 ? 3 : rnd() < 0.5 ? 2 : 1.5;
    const d = Math.round(rnd() * 40) / 10;
    const duration = 3 + Math.round(rnd() * 30) / 10;
    // 文字の上には置かない (名前・肩書き・スタック / リンク欄)
    const overText = (x > 6 && x < 80 && y > 10 && y < 60) || (x > 6 && x < 70 && y > 68 && y < 95);
    if (!overText) {
      out.push({ x, y, size, delay: d, duration, key: out.length });
    }
  }
  return out;
}
const STARS = stars(30);

function starStyle(s: (typeof STARS)[number]): Record<string, string> {
  return {
    left: `${s.x}%`,
    top: `${s.y}%`,
    width: `${s.size}px`,
    height: `${s.size}px`,
    "--d": `${s.duration}s`,
    "--sd": `${s.delay}s`,
  };
}

const css = `
.biz{--sky-1:#0d1117;--sky-2:#121d33;--neb-1:rgba(88,166,255,.22);--neb-2:rgba(163,113,247,.16);--fg:#e6edf3;--muted:#9da7b3;--accent:#58a6ff;--star:#cfe3ff;--line:rgba(88,166,255,.28);--ring:rgba(88,166,255,.55);--chip:rgba(88,166,255,.12);
  --ui-card-background:linear-gradient(135deg,var(--sky-1) 0%,var(--sky-2) 100%);--ui-card-border:1px solid var(--line);--ui-card-padding:22px 24px 18px;--ui-card-gap:14px;
  position:relative;overflow:hidden;height:100%;color:var(--fg);isolation:isolate}
@media (prefers-color-scheme:light){.biz{--sky-1:#f7f9fd;--sky-2:#e7eefb;--neb-1:rgba(9,105,218,.12);--neb-2:rgba(130,80,223,.10);--fg:#1f2328;--muted:#57606a;--accent:#0969da;--star:#6d8fc7;--line:rgba(9,105,218,.25);--ring:rgba(9,105,218,.45);--chip:rgba(9,105,218,.08)}}
.nebula{position:absolute;inset:-40%;z-index:-2;background:radial-gradient(40% 35% at 30% 40%,var(--neb-1),transparent 70%),radial-gradient(35% 30% at 75% 65%,var(--neb-2),transparent 70%);animation:biz-drift 18s ease-in-out infinite alternate}
.sky{position:absolute;inset:0;z-index:-1}
.star{position:absolute;border-radius:50%;background:var(--star);opacity:.7;animation:biz-twinkle var(--d) ease-in-out infinite;animation-delay:var(--sd)}
.star.big{box-shadow:0 0 6px var(--star)}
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
@keyframes biz-twinkle{0%,100%{opacity:.75;transform:scale(1)}50%{opacity:.15;transform:scale(.6)}}
@keyframes biz-drift{from{transform:translate(-4%,-3%)}to{transform:translate(4%,3%)}}
@keyframes biz-shine{0%{transform:translateX(-160%) skewX(-12deg)}35%,100%{transform:translateX(360%) skewX(-12deg)}}
@keyframes biz-spin{to{transform:rotate(360deg)}}
`;

function initials(name: string): string {
  const caps = name.match(/[A-Z]/g)?.slice(0, 2).join("");
  return caps && caps.length > 0 ? caps : name.slice(0, 2).toUpperCase();
}

export function renderProfileSvg(data: CardData | null): string {
  const login = data?.user.login ?? PROFILE.login;
  const avatar = data?.user.avatarDataUri ?? null;
  return renderSvgCard(
    <Card.Root className="biz">
      <div className="nebula" />
      <div className="sky">
        {STARS.map((s) => (
          <span key={s.key} className={s.size >= 3 ? "star big" : "star"} style={starStyle(s)} />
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
          <Card.Title level="1" className={anim.fadeUp} style={delay(2)}>
            {login}
          </Card.Title>
          <Card.Description className={anim.fadeUp} style={delay(3)}>
            {PROFILE.title}
          </Card.Description>
          <div className="stack">
            {PROFILE.stack.map((t, i) => (
              <Badge key={t} variant="outline" className={anim.fadeUp} style={delay(i + 4)}>
                {t}
              </Badge>
            ))}
          </div>
        </Card.Header>
      </div>
      <Separator className={anim.fadeIn} style={delay(6)} />
      <dl className={`links ${anim.fadeUp}`} style={delay(7)}>
        {PROFILE.links.map((l) => [
          <dt key={`t-${l.label}`}>{l.label}</dt>,
          <dd key={`d-${l.label}`}>{l.value}</dd>,
        ])}
      </dl>
    </Card.Root>,
    {
      ...PROFILE_SIZE,
      title: `${login} — ${PROFILE.title}. Stack: ${PROFILE.stack.join(", ")}. ${PROFILE.links.map((l) => `${l.label}: ${l.value}`).join(". ")}`,
      css,
    },
  );
}
