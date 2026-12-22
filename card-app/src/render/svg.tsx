// Utakata-UI の React コンポーネントを README 用 SVG に変換する描画レイヤー。
// 方式: SSR した HTML を <foreignObject> に入れ、必要な CSS を SVG 内の <style> に埋め込む。
// 理由と制約は docs/rendering.md を参照。
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fontFamily, tokenCss } from "./tokens";
import { utakataComponentCss } from "./utakata-css.generated";
import { motionCss } from "./motion";
import { scaleAnimationTimes } from "../config/appearance";

export type SvgCardOptions = {
  width: number;
  height: number;
  /** スクリーンリーダー向けの説明（<title> と aria-label）。 */
  title: string;
  /** カード固有の追加 CSS。アニメーションはクラス `.anim-*`（motion.ts）か、ここに書く。 */
  css?: string;
  /** アニメーションの時間の倍率 (見た目の設定の「速さ」)。1 または省略で変えない。 */
  speed?: number;
};

const ROOT = ".svg-root";

export function escapeXml(s: string): string {
  return s.replaceAll(/[<>&"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

function cdata(css: string): string {
  return `<![CDATA[${css.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;
}

/** SVG 内に埋め込むスタイル一式（トークン → コンポーネント → モーション → 個別）。 */
export function buildStyle(extra = ""): string {
  const base = `${ROOT}{box-sizing:border-box;width:100%;height:100%;margin:0;font-family:${fontFamily};font-size:16px;line-height:1.5;color:var(--ui-color-text)}${ROOT} *,${ROOT} *::before,${ROOT} *::after{box-sizing:border-box}${ROOT} h1,${ROOT} h2,${ROOT} h3,${ROOT} p{margin:0}`;
  return [tokenCss(ROOT), base, utakataComponentCss, motionCss, extra].join("\n");
}

/**
 * WebKit (iOS / macOS の Safari) 向けの縮小の補正。
 *
 * WebKit は foreignObject の中のレイヤー (position や animation のある要素) に SVG の拡大縮小を
 * 適用しないので、`<img>` が原寸と違う幅で表示されると中身だけ原寸で描かれ、右と下が切れる。
 * `<img>` の中では 100vw が表示幅になるため、その比率を自分で掛けて合わせる。
 *
 * - `@supports`: `-webkit-hyphens` を持つ WebKit だけに絞る (Chrome と Firefox は正しく縮小する)。
 * - 縦横比: SVG を直接開いたときは 100vw が窓の幅になるので、画像として表示されたときだけに絞る。
 * - `tan(atan2(100vw, …))` は WebKit で誤った値になるので使わない。長さ同士の割り算が使えない
 *   Safari (18.2 より前) では宣言ごと無視され、補正なしの表示になる。
 */
export function webkitScaleCss(width: number, height: number): string {
  const ratio = (percent: number) => `${width * percent}/${height * 100}`;
  return `@supports (-webkit-hyphens:none){@media (min-aspect-ratio:${ratio(97)}) and (max-aspect-ratio:${ratio(103)}){${ROOT}{transform:scale(calc(100vw / ${width}px));transform-origin:0 0}}}`;
}

/**
 * React ノード（Utakata-UI コンポーネント）を自己完結した SVG 文字列にする。
 * 外部リソース・スクリプトは含めない（camo / <img> では読み込まれないため）。
 */
export function renderSvgCard(node: ReactNode, opts: SvgCardOptions): string {
  const { width, height, title } = opts;
  const html = renderToStaticMarkup(
    <div {...{ xmlns: "http://www.w3.org/1999/xhtml" }} className="svg-root">
      {node}
    </div>,
  );
  const t = escapeXml(title);
  const css = scaleAnimationTimes(buildStyle(opts.css), opts.speed ?? 1);
  const style = cdata(`${css}\n${webkitScaleCss(width, height)}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${t}"><title>${t}</title><style>${style}</style><foreignObject x="0" y="0" width="${width}" height="${height}">${html}</foreignObject></svg>`;
}

/**
 * 編集画面のプレビュー用: SVG の配色を OS の設定に関係なくライト / ダークに固定する。
 * `prefers-color-scheme` のメディアクエリを、選んだ側は `all`、反対側は `not all` に置き換える。
 * 配信用のカードには使わない (README では閲覧者の設定に従う)。
 */
export function forceColorScheme(svg: string, scheme: "light" | "dark"): string {
  return svg.replaceAll(/@media ?\(prefers-color-scheme: ?(light|dark)\)/g, (_m, s: string) =>
    s === scheme ? "@media all" : "@media not all",
  );
}
