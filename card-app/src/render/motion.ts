// カード共通のアニメーション。CSS の @keyframes は SVG の <style> にそのまま残り、
// <img> として表示されても動く（JS・SMIL の scripting は不要）。

/** アニメーション用クラス名。`style={delay(i)}` と組み合わせて段差をつける。 */
export const anim = {
  fadeUp: "anim-fade-up",
  fadeIn: "anim-fade-in",
  shimmer: "anim-shimmer",
  float: "anim-float",
  grow: "anim-grow",
} as const;

export const motionCss = [
  "@keyframes ui-fade-up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
  "@keyframes ui-fade-in{from{opacity:0}to{opacity:1}}",
  "@keyframes ui-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}",
  "@keyframes ui-float{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}",
  "@keyframes ui-grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}",
  ".anim-fade-up{animation:ui-fade-up .6s ease-out both;animation-delay:var(--delay,0s)}",
  ".anim-fade-in{animation:ui-fade-in .8s ease-out both;animation-delay:var(--delay,0s)}",
  ".anim-shimmer{background-size:200% 100%;animation:ui-shimmer 6s linear infinite}",
  ".anim-float{animation:ui-float 4s ease-in-out infinite;animation-delay:var(--delay,0s)}",
  ".anim-grow{transform-origin:left center;animation:ui-grow .9s cubic-bezier(.2,.8,.2,1) both;animation-delay:var(--delay,0s)}",
  // 共通の reduced-motion 対応: 全アニメーションを止め、最終状態で表示する。
  "@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}",
].join("\n");

/** `--delay` を設定する style。順番に出す要素に使う。 */
export function delay(index: number, stepMs = 120): Record<string, string> {
  return { "--delay": `${index * stepMs}ms` };
}
