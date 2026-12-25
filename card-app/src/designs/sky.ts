// カード共通の「海中の観測基地」テーマ部品。もとは夜空 (観測所) のテーマで、#41 で配色を海に変えた。
// 星 (.star) は海中を漂う粒子、星雲 (.nebula) は差し込む光として使う。クラス名・変数名 (--sky-* など) と
// 設定のテーマ ID "night" は、保存済みの設定と各カードの CSS のために変えていない。
// 配色の値とコントラスト比は docs/profile-design.md (リポジトリのルート) の「配色」と揃える。
// CSS 変数はカードのルート要素 (scope) に宣言し、ライトテーマでは浅い海の色に切り替える。

export type Star = {
  x: number;
  y: number;
  size: number;
  delay: number;
  duration: number;
  key: number;
};

/**
 * 決定的な疑似乱数で星の配置を作る (毎回同じ SVG になるように)。
 * `avoid(x, y)` が true の位置 (% 単位。文字の上など) には置かない。
 */
export function makeStars(
  count: number,
  seed = 7,
  avoid: (x: number, y: number) => boolean = () => false,
): Array<Star> {
  let s = seed;
  const rnd = () => {
    s = (s * 16_807) % 2_147_483_647;
    return s / 2_147_483_647;
  };
  const out: Array<Star> = [];
  while (out.length < count) {
    const x = Math.round(rnd() * 1000) / 10;
    const y = Math.round(rnd() * 1000) / 10;
    const size = rnd() < 0.18 ? 3 : rnd() < 0.5 ? 2 : 1.5;
    const d = Math.round(rnd() * 40) / 10;
    const duration = 3 + Math.round(rnd() * 30) / 10;
    if (!avoid(x, y)) {
      out.push({ x, y, size, delay: d, duration, key: out.length });
    }
  }
  return out;
}

export function starStyle(s: Star): Record<string, string> {
  return {
    left: `${s.x}%`,
    top: `${s.y}%`,
    width: `${s.size}px`,
    height: `${s.size}px`,
    "--d": `${s.duration}s`,
    "--sd": `${s.delay}s`,
  };
}

export function starClass(s: Star): string {
  return s.size >= 3 ? "star big" : "star";
}

/** ダーク (既定) の配色。scope の宣言ブロック内に入れる。 */
export const SKY_VARS_DARK =
  "--sky-1:#0a1626;--sky-2:#0d2a47;--neb-1:rgba(108,182,255,.22);--neb-2:rgba(127,224,232,.14);--fg:#e6f1fa;--muted:#a9bccd;--accent:#6cb6ff;--star:#cfe8ff;--line:rgba(108,182,255,.28);--ring:rgba(108,182,255,.55);--chip:rgba(108,182,255,.12);";
/** ライトテーマの配色。 */
export const SKY_VARS_LIGHT =
  "--sky-1:#f3f9fd;--sky-2:#d9ebf6;--neb-1:rgba(11,92,173,.12);--neb-2:rgba(11,107,120,.10);--fg:#12283c;--muted:#48607a;--accent:#0b5cad;--star:#5f94bd;--line:rgba(11,92,173,.25);--ring:rgba(11,92,173,.45);--chip:rgba(11,92,173,.08)";

/** 星雲・星空レイヤー (`.nebula` / `.sky` / `.star`) の CSS。 */
export const SKY_LAYER_CSS = `.nebula{position:absolute;inset:-40%;z-index:-2;background:radial-gradient(40% 35% at 30% 40%,var(--neb-1),transparent 70%),radial-gradient(35% 30% at 75% 65%,var(--neb-2),transparent 70%);animation:biz-drift 18s ease-in-out infinite alternate}
.sky{position:absolute;inset:0;z-index:-1}
.star{position:absolute;border-radius:50%;background:var(--star);opacity:.7;animation:biz-twinkle var(--d) ease-in-out infinite;animation-delay:var(--sd)}
.star.big{box-shadow:0 0 6px var(--star)}`;

export const SKY_KEYFRAMES = `@keyframes biz-twinkle{0%,100%{opacity:.75;transform:scale(1)}50%{opacity:.15;transform:scale(.6)}}
@keyframes biz-drift{from{transform:translate(-4%,-3%)}to{transform:translate(4%,3%)}}`;

function shortCount(v: number, unit: string): string {
  return `${(Math.floor(v * 10) / 10).toFixed(v < 100 ? 1 : 0).replace(/\.0$/, "")}${unit}`;
}

/** 1234 → "1,234"、16100 → "16.1k"、2_300_000 → "2.3M"。 */
export function formatCount(n: number): string {
  if (!Number.isFinite(n)) {
    return "—";
  }
  const abs = Math.abs(n);
  if (abs >= 1_000_000) {
    return shortCount(n / 1_000_000, "M");
  }
  if (abs >= 10_000) {
    return shortCount(n / 1000, "k");
  }
  return Math.round(n).toLocaleString("en-US");
}

/** ISO 8601 → "2026-12-20" (Asia/Tokyo)。不正な値は null。 */
export function formatDateJst(iso: string | null | undefined): string | null {
  if (!iso) {
    return null;
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(d);
}
