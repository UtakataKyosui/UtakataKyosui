// クリスマスカードの場面 (ツリー / プレゼント / 雪の村)。1 枚の SVG でカード全体に描く。
// 描き方の決まり: 光は左上から 1 つ。どの形も明・中・暗の 3 段で塗り、地面に触れる所に影を置く。
// 奥 (空・丘) → 中 (主役) → 手前 (雪原) の順に重ねる。文字は手前の雪原の上に載る。
import type { ReactNode } from "react";
import type { XmasScene } from "../config/schema";
import { delay } from "../render/motion";
import { makeStars } from "./sky";

const W = 360;
const H = 532;
/** 雪原の始まる高さ (この下が文字の場所)。 */
export const XMAS_GROUND = 300;

const r = (n: number) => Math.round(n * 10) / 10;
const SHADE = "#04121c"; // 暗い面と影 (不透明度で濃さを変える)

/** もみの木。(x, y) は根元の中央。段ごとに右を暗く、上に雪を積もらせる。 */
function Fir({
  x,
  y,
  h,
  w,
  tiers = 3,
  lights = false,
}: {
  x: number;
  y: number;
  h: number;
  w: number;
  tiers?: number;
  lights?: boolean;
}) {
  const foliage = h * 0.9;
  const th = (foliage / tiers) * 1.5;
  const step = (foliage - th) / (tiers - 1);
  const out: Array<ReactNode> = [];
  for (let i = tiers - 1; i >= 0; i--) {
    const a = y - h + i * step;
    const b = a + th;
    const hw = (w / 2) * (0.46 + (0.54 * i) / (tiers - 1));
    const n = 4 + i;
    const dip = th * 0.13;
    const seg = (hw * 2) / n;
    let hem = "";
    for (let k = 0; k < n; k++) {
      hem += `Q${r(x + hw - seg * (k + 0.5))} ${r(b + dip)} ${r(x + hw - seg * (k + 1))} ${r(b)}`;
    }
    // 右半分の影
    const side = `M${r(x)} ${r(a)}Q${r(x + hw * 0.4)} ${r(a + th * 0.62)} ${r(x + hw)} ${r(b)}`;
    const t = 0.46;
    const px = 2 * (1 - t) * t * 0.4 * hw + t * t * hw;
    const py = a + 2 * (1 - t) * t * 0.62 * th + t * t * th;
    const cx = 0.4 * hw * t;
    const cy = a + 0.62 * th * t;
    const wave = [0, 1, 2]
      .map(
        (k) =>
          `Q${r(x + px - (px * 2 * (k + 0.5)) / 3)} ${r(py + dip * 1.5)} ${r(x + px - (px * 2 * (k + 1)) / 3)} ${r(py)}`,
      )
      .join("");
    out.push(
      <g key={i}>
        {/* 下の段に落ちる影 */}
        {i < tiers - 1 ? (
          <ellipse
            cx={r(x + hw * 0.1)}
            cy={r(b + dip * 0.6)}
            rx={r(hw * 0.86)}
            ry={r(dip * 1.1)}
            fill={SHADE}
            opacity=".13"
          />
        ) : null}
        <path
          d={`${side}${hem}Q${r(x - hw * 0.4)} ${r(a + th * 0.62)} ${r(x)} ${r(a)}Z`}
          fill="var(--x-fir)"
        />
        <path
          d={`${side}Q${r(x + hw * 0.6)} ${r(b + dip)} ${r(x + hw * 0.22)} ${r(b + dip * 0.4)}Q${r(x + hw * 0.2)} ${r(a + th * 0.5)} ${r(x)} ${r(a)}Z`}
          fill={SHADE}
          opacity=".24"
        />
        <path
          d={`M${r(x)} ${r(a)}Q${r(x + cx)} ${r(cy)} ${r(x + px)} ${r(py)}${wave}Q${r(x - cx)} ${r(cy)} ${r(x)} ${r(a)}Z`}
          fill="var(--x-snow)"
        />
        <path
          d={`M${r(x)} ${r(a)}Q${r(x + cx)} ${r(cy)} ${r(x + px)} ${r(py)}Q${r(x + px * 0.66)} ${r(py + dip * 1.5)} ${r(x + px * 0.33)} ${r(py)}Z`}
          fill="var(--x-snow-shade)"
        />
        {lights
          ? Array.from({ length: n - 1 }, (_, k) => {
              const lx = x - hw + seg * (k + 1);
              const c = ["var(--x-gold)", "var(--x-berry)", "var(--x-snow)"][(k + i) % 3];
              return (
                <g key={k}>
                  <circle cx={r(lx)} cy={r(b + 1)} r="5.4" fill={c} />
                  <path
                    d={`M${r(lx + 3.8)} ${r(b - 2.8)}a5.4 5.4 0 0 1-7.6 7.6a7 7 0 0 0 7.6-7.6Z`}
                    fill={SHADE}
                    opacity=".26"
                  />
                  <circle
                    className="xmas-blink"
                    style={delay((k * 2 + i) % 5, 520)}
                    cx={r(lx - 1.7)}
                    cy={r(b - 0.8)}
                    r="1.6"
                    fill="#fff"
                  />
                </g>
              );
            })
          : null}
      </g>,
    );
  }
  const tw = h * 0.07;
  return (
    <g>
      <ellipse
        cx={r(x + w * 0.1)}
        cy={r(y)}
        rx={r(w * 0.5)}
        ry={r(h * 0.035)}
        fill="var(--x-cast)"
      />
      <rect
        x={r(x - tw / 2)}
        y={r(y - h * 0.14)}
        width={r(tw)}
        height={r(h * 0.14)}
        fill="#7b5237"
      />
      <rect x={r(x)} y={r(y - h * 0.14)} width={r(tw / 2)} height={r(h * 0.14)} fill="#553522" />
      {out}
    </g>
  );
}

/** 蝶結び。(x, y) は結び目。 */
function Bow({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  return (
    <g transform={`translate(${r(x)} ${r(y)}) scale(${s})`}>
      <path d="M-2 2L-13 21L-7 19L-4 25L3 4Z M2 2L13 21L7 19L4 25L-3 4Z" fill={fill} />
      <path d="M2 2L13 21L7 19L4 25L-3 4Z" fill={SHADE} opacity=".22" />
      <path
        d="M0 0C-8-17-27-19-27-6C-27 6-10 5 0 0Z M0 0C8-17 27-19 27-6C27 6 10 5 0 0Z"
        fill={fill}
      />
      <path
        d="M-4-1C-10-10-20-12-21-6C-21 1-11 1-4-1Z M4-1C10-10 20-12 21-6C21 1 11 1 4-1Z"
        fill={SHADE}
        opacity=".3"
      />
      <rect x="-5" y="-6" width="10" height="11" rx="3.5" fill={fill} />
      <path
        d="M1-6h.5a3.5 3.5 0 0 1 3.5 3.5v4a3.5 3.5 0 0 1-3.5 3.5H1Z"
        fill={SHADE}
        opacity=".22"
      />
    </g>
  );
}

/** ふたの閉じた箱。(x, y) は正面の左下。 */
function Gift({
  x,
  y,
  w,
  h,
  fill,
  ribbon,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  ribbon: string;
}) {
  const d = w * 0.26; // 奥行き
  const lid = h * 0.24;
  const rw = w * 0.17;
  const m = x + w / 2;
  const top = y - h;
  return (
    <g>
      <ellipse
        cx={r(x + w * 0.72)}
        cy={r(y)}
        rx={r(w * 0.78)}
        ry={r(w * 0.09)}
        fill="var(--x-cast)"
      />
      <path
        d={`M${r(x + w)} ${r(y)}l${r(d)} ${r(-d * 0.55)}V${r(top - d * 0.55)}L${r(x + w)} ${r(top)}Z`}
        fill={fill}
      />
      <path
        d={`M${r(x + w)} ${r(y)}l${r(d)} ${r(-d * 0.55)}V${r(top - d * 0.55)}L${r(x + w)} ${r(top)}Z`}
        fill={SHADE}
        opacity=".34"
      />
      <rect x={r(x)} y={r(top)} width={r(w)} height={r(h)} fill={fill} />
      <rect x={r(m - rw / 2)} y={r(top)} width={r(rw)} height={r(h)} fill={ribbon} />
      <rect
        x={r(x)}
        y={r(top + lid)}
        width={r(w)}
        height={r(h * 0.07)}
        fill={SHADE}
        opacity=".22"
      />
      <path
        d={`M${r(x)} ${r(top)}l${r(d)} ${r(-d * 0.55)}h${r(w)}l${r(-d)} ${r(d * 0.55)}Z`}
        fill={fill}
      />
      <path
        d={`M${r(x)} ${r(top)}l${r(d)} ${r(-d * 0.55)}h${r(w)}l${r(-d)} ${r(d * 0.55)}Z`}
        fill="#fff"
        opacity=".24"
      />
      <path
        d={`M${r(m - rw / 2)} ${r(top)}l${r(d)} ${r(-d * 0.55)}h${r(rw)}l${r(-d)} ${r(d * 0.55)}Z`}
        fill={ribbon}
      />
      <Bow x={m + d / 2} y={top - d * 0.28} s={w / 66} fill={ribbon} />
    </g>
  );
}

/** 面取りした五角星。 */
function Star({ x, y, s }: { x: number; y: number; s: number }) {
  const pt = (i: number) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const q = i % 2 === 0 ? s : s * 0.46;
    return [r(x + Math.cos(a) * q), r(y + Math.sin(a) * q)] as const;
  };
  const pts = Array.from({ length: 10 }, (_, i) => pt(i));
  return (
    <g>
      <path d={`M${pts.map((p) => p.join(" ")).join("L")}Z`} fill="var(--x-gold)" />
      {/* 各先端の右側だけ暗くして折り目に見せる */}
      <path
        d={[0, 2, 4, 6, 8]
          .map((i) => `M${x} ${y}L${pts[i].join(" ")}L${pts[(i + 1) % 10].join(" ")}Z`)
          .join("")}
        fill="#8a4b00"
        opacity=".34"
      />
    </g>
  );
}

/** 雪の結晶 (6 本の枝)。 */
function Flake({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${s})`}
      stroke="var(--x-snow)"
      strokeWidth="2.6"
      strokeLinecap="round"
      fill="none"
    >
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <path key={a} transform={`rotate(${a})`} d="M0 0V-16M0-10L-5-14M0-10L5-14" />
      ))}
    </g>
  );
}

function CandyCane({ x, y, rot }: { x: number; y: number; rot: number }) {
  const d = "M0 34V-10a10 10 0 0 1 20 0v3";
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} fill="none" strokeLinecap="round">
      <path d={d} stroke="var(--x-snow)" strokeWidth="9" />
      <path
        d={d}
        stroke="var(--x-berry)"
        strokeWidth="9"
        strokeDasharray="5 8"
        strokeLinecap="butt"
      />
      <path d="M2.5 34V-10a7.5 7.5 0 0 1 15 0v3" stroke={SHADE} strokeWidth="3" opacity=".16" />
    </g>
  );
}

function Bauble({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-4" y="-21" width="8" height="7" rx="1.5" fill="var(--x-gold)" />
      <circle r="15" fill={fill} />
      <path
        d="M10.6-10.6A15 15 0 0 1-10.6 10.6A19 19 0 0 0 10.6-10.6Z"
        fill={SHADE}
        opacity=".28"
      />
      <ellipse
        cx="-5.5"
        cy="-6.5"
        rx="3.6"
        ry="2.5"
        transform="rotate(-40 -5.5 -6.5)"
        fill="#fff"
        opacity=".85"
      />
    </g>
  );
}

/** 家。(x, y) は正面の壁の左下。正面は明るく、右の側面は暗い。窓に灯りがつく。 */
function House({ x, y, w, h, wall }: { x: number; y: number; w: number; h: number; wall: string }) {
  const d = w * 0.75;
  const gable = w * 0.62;
  const top = y - h;
  const m = x + w / 2;
  const win = w * 0.2;
  const lift = d * 0.1;
  return (
    <g>
      <path
        d={`M${r(x)} ${r(y)}h${r(w + d)}l${r(w * 0.3)} ${r(w * 0.16)}H${r(x + w * 0.35)}Z`}
        fill="var(--x-cast)"
      />
      {/* 煙突 */}
      <rect
        x={r(x + w + d * 0.4)}
        y={r(top - gable * 1.12)}
        width={r(w * 0.17)}
        height={r(gable * 0.8)}
        fill="#8d5a49"
      />
      <rect
        x={r(x + w + d * 0.36)}
        y={r(top - gable * 1.2)}
        width={r(w * 0.25)}
        height={r(w * 0.09)}
        rx="2"
        fill="var(--x-snow)"
      />
      <path
        d={`M${r(x + w)} ${r(y)}l${r(d)} ${r(-lift)}V${r(top - lift)}L${r(x + w)} ${r(top)}Z`}
        fill={wall}
      />
      <path
        d={`M${r(x + w)} ${r(y)}l${r(d)} ${r(-lift)}V${r(top - lift)}L${r(x + w)} ${r(top)}Z`}
        fill={SHADE}
        opacity=".38"
      />
      <path
        d={`M${r(x)} ${r(y)}V${r(top)}L${r(m)} ${r(top - gable)}L${r(x + w)} ${r(top)}V${r(y)}Z`}
        fill={wall}
      />
      {/* 雪の積もった屋根: 側面側は影の色 */}
      <path
        d={`M${r(m)} ${r(top - gable - 5)}L${r(m + d)} ${r(top - gable - lift - 5)}L${r(x + w + d + 5)} ${r(top - lift + 4)}L${r(x + w + 6)} ${r(top + 5)}Z`}
        fill="var(--x-snow-shade)"
      />
      <path
        d={`M${r(x - 6)} ${r(top + 5)}L${r(m)} ${r(top - gable - 6)}L${r(x + w + 6)} ${r(top + 5)}l-5 3L${r(m)} ${r(top - gable + 5)}L${r(x - 1)} ${r(top + 8)}Z`}
        fill="var(--x-snow)"
      />
      <g fill="var(--x-window)">
        <rect
          className="xmas-lamp"
          x={r(x + w * 0.16)}
          y={r(top + h * 0.2)}
          width={r(win)}
          height={r(win * 1.2)}
        />
        <rect
          x={r(m - win * 0.4)}
          y={r(top - gable * 0.42)}
          width={r(win * 0.8)}
          height={r(win * 0.9)}
        />
        <path
          d={`M${r(x + w + d * 0.3)} ${r(top + h * 0.2)}l${r(d * 0.36)} ${r(-lift * 0.36)}v${r(win * 1.2)}l${r(-d * 0.36)} ${r(lift * 0.36)}Z`}
        />
      </g>
      <rect
        x={r(x + w * 0.56)}
        y={r(y - h * 0.62)}
        width={r(w * 0.26)}
        height={r(h * 0.62)}
        rx="2"
        fill="var(--x-berry)"
      />
      <rect
        x={r(x + w * 0.7)}
        y={r(y - h * 0.62)}
        width={r(w * 0.12)}
        height={r(h * 0.62)}
        fill={SHADE}
        opacity=".22"
      />
    </g>
  );
}

function Hills() {
  return (
    <>
      <path d="M0 226Q70 178 150 214T360 184V340H0Z" fill="var(--x-hill-far)" />
      <path d="M0 262Q100 222 210 250T360 236V340H0Z" fill="var(--x-hill)" />
    </>
  );
}

function TreeScene() {
  return (
    <>
      <Hills />
      <Fir x={34} y={272} h={84} w={56} />
      <Fir x={326} y={266} h={96} w={62} />
      <Ground />
      <Fir x={176} y={308} h={264} w={214} tiers={4} lights />
      <Star x={176} y={42} s={25} />
      <Gift x={226} y={322} w={62} h={52} fill="var(--x-berry)" ribbon="var(--x-gold)" />
      <Gift x={62} y={320} w={46} h={36} fill="var(--x-gold)" ribbon="var(--x-berry)" />
    </>
  );
}

/** 箱から順に飛び出し、そのあとゆっくり浮き沈みする。 */
const pop = (i: number, child: ReactNode) => (
  <g className="xmas-pop" style={delay(i + 3, 130)}>
    <g className="xmas-bob" style={delay(i, 700)}>
      {child}
    </g>
  </g>
);

function GiftScene() {
  return (
    <>
      <Hills />
      <Ground />
      <ellipse cx="206" cy="316" rx="150" ry="13" fill="var(--x-cast)" />
      {/* 箱の内側 → 中身 → 正面の順に重ねて、箱から出てくるように見せる */}
      <path d="M78 196L124 170H296L250 196Z" fill="var(--x-berry)" />
      <path d="M78 196L124 170H296L250 196Z" fill={SHADE} opacity=".55" />
      {pop(0, <Bauble x={116} y={128} s={1.5} fill="var(--x-fir)" />)}
      {pop(1, <CandyCane x={212} y={138} rot={16} />)}
      {pop(2, <Star x={166} y={92} s={36} />)}
      {pop(3, <Flake x={84} y={62} s={1.25} />)}
      {pop(4, <Bauble x={268} y={146} s={1.1} fill="var(--x-gold)" />)}
      {pop(5, <Flake x={228} y={46} s={0.85} />)}
      <path d="M250 318L296 292V170L250 196Z" fill="var(--x-berry)" />
      <path d="M250 318L296 292V170L250 196Z" fill={SHADE} opacity=".34" />
      <rect x="78" y="196" width="172" height="122" fill="var(--x-berry)" />
      <rect x="149" y="196" width="30" height="122" fill="var(--x-gold)" />
      <rect x="171" y="196" width="8" height="122" fill="#8a4b00" opacity=".24" />
      <rect x="78" y="196" width="172" height="7" fill="#fff" opacity=".22" />
      {/* 立てかけたふた */}
      <g transform="translate(262 316) rotate(-66)">
        <path d="M0 0H122L138-14H16Z" fill="var(--x-berry)" />
        <path d="M0 0H122L138-14H16Z" fill="#fff" opacity=".22" />
        <rect width="122" height="26" fill="var(--x-berry)" />
        <rect width="122" height="26" fill={SHADE} opacity=".16" />
        <rect x="50" width="22" height="26" fill="var(--x-gold)" />
        <path d="M50 0H72L88-14H66Z" fill="var(--x-gold)" />
      </g>
    </>
  );
}

function VillageScene() {
  return (
    <>
      <circle cx="76" cy="64" r="27" fill="var(--x-moon)" />
      <path d="M95 45a27 27 0 0 1-38 38a33 33 0 0 0 38-38Z" fill={SHADE} opacity=".12" />
      <Hills />
      <Fir x={26} y={258} h={92} w={56} />
      <Fir x={64} y={262} h={70} w={44} />
      <Fir x={330} y={250} h={112} w={68} />
      <House x={204} y={258} w={48} h={38} wall="#b8644a" />
      <Ground />
      <g fill="var(--x-smoke)">
        <circle className="xmas-smoke" cx="209" cy="160" r="7" />
        <circle className="xmas-smoke" style={delay(3, 1000)} cx="214" cy="146" r="9" />
      </g>
      <House x={82} y={314} w={92} h={74} wall="#d9a05f" />
      <Fir x={302} y={322} h={150} w={104} tiers={4} lights />
      <Fir x={34} y={322} h={118} w={78} />
    </>
  );
}

/** 手前の雪原。雪はこの後ろに降り、文字はこの上に載る。 */
function Ground() {
  return (
    <>
      <path d={`M0 292Q90 262 190 286T360 276V${H}H0Z`} fill="var(--x-snow-shade)" />
      <path d={`M0 304Q120 282 230 302T360 296V${H}H0Z`} fill="var(--x-snow)" />
    </>
  );
}

const FALL = 340;
const flakes = (n: number, seed: number, size: number) =>
  makeStars(n, seed).map((s) => ({
    x: r((s.x / 100) * W),
    y: r((s.y / 100) * FALL),
    r: r(size * (0.7 + s.size / 4)),
  }));
// 奥は小さく遅く、手前は大きく速い (奥行き)
const LAYERS = [
  { flakes: flakes(26, 24, 1), dur: 26, opacity: 0.65 },
  { flakes: flakes(18, 1225, 1.7), dur: 17, opacity: 0.85 },
  { flakes: flakes(9, 77, 2.7), dur: 11, opacity: 0.95 },
];

/** 降る雪。同じ模様を縦に 2 枚つなぎ、1 枚ぶん下げて繰り返すので継ぎ目が出ない。 */
function Snowfall() {
  return (
    <g className="xmas-snow" fill="var(--x-flake)">
      {LAYERS.map((l) => (
        <g
          key={l.dur}
          className="xmas-fall"
          style={{ animationDuration: `${l.dur}s` }}
          opacity={l.opacity}
        >
          {[0, -FALL].flatMap((dy) =>
            l.flakes.map((f) => (
              <circle key={`${dy}-${f.x}-${f.y}`} cx={f.x} cy={r(f.y + dy)} r={f.r} />
            )),
          )}
        </g>
      ))}
    </g>
  );
}

const SCENES: Record<XmasScene, () => ReactNode> = {
  tree: TreeScene,
  gift: GiftScene,
  village: VillageScene,
};

export function XmasScenery({ scene, snow }: { scene: XmasScene; snow: boolean }) {
  const Scene = SCENES[scene];
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="xmas-scene"
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      aria-hidden="true"
    >
      <Scene />
      {snow ? <Snowfall /> : null}
      {/* 文字の場所には雪を降らせない */}
      <path d={`M0 336Q120 324 230 334T360 330V${H}H0Z`} fill="var(--x-snow)" />
    </svg>
  );
}

export const xmasSceneCss = `
.xmas-scene{position:absolute;inset:0;width:100%;height:100%;display:block}
.xmas-fall{animation:xmas-fall 17s linear infinite}
.xmas-blink{animation:xmas-blink 2.6s ease-in-out infinite;animation-delay:var(--delay,0s)}
.xmas-lamp{animation:xmas-lamp 7s ease-in-out infinite}
.xmas-pop{animation:xmas-pop .9s cubic-bezier(.2,1.3,.4,1) both;animation-delay:var(--delay,0s)}
.xmas-bob{animation:xmas-bob 5s ease-in-out infinite;animation-delay:var(--delay,0s)}
.xmas-smoke{animation:xmas-smoke 6s ease-out infinite;animation-delay:var(--delay,0s)}
@keyframes xmas-fall{to{transform:translateY(${FALL}px)}}
@keyframes xmas-blink{0%,100%{opacity:1}50%{opacity:.15}}
@keyframes xmas-lamp{0%,100%{opacity:1}46%{opacity:1}50%{opacity:.82}54%{opacity:1}}
@keyframes xmas-pop{from{opacity:0;transform:translateY(120px)}to{opacity:1;transform:none}}
@keyframes xmas-bob{0%,100%{transform:none}50%{transform:translateY(-5px)}}
@keyframes xmas-smoke{0%{opacity:0;transform:translateY(12px)}35%{opacity:.8}100%{opacity:0;transform:translate(10px,-26px)}}
`;
