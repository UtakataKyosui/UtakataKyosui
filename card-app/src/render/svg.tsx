// Utakata-UI の React コンポーネントを README 用 SVG に変換する描画レイヤー。
// 方式: SSR した HTML を <foreignObject> に入れ、必要な CSS を SVG 内の <style> に埋め込む。
// 理由と制約は docs/rendering.md を参照。
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { fontFamily, tokenCss } from "./tokens";
import { utakataComponentCss } from "./utakata-css.generated";
import { motionCss } from "./motion";

export type SvgCardOptions = {
  width: number;
  height: number;
  /** スクリーンリーダー向けの説明（<title> と aria-label）。 */
  title: string;
  /** カード固有の追加 CSS。アニメーションはクラス `.anim-*`（motion.ts）か、ここに書く。 */
  css?: string;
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
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${t}"><title>${t}</title><style>${cdata(buildStyle(opts.css))}</style><foreignObject x="0" y="0" width="${width}" height="${height}">${html}</foreignObject></svg>`;
}
