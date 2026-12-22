# カードの描画方式

README の `<img>`（GitHub の camo 経由）で表示する SVG を、Utakata-UI の React コンポーネントから作る。

## 採用: `<foreignObject>` + インライン CSS

`renderToStaticMarkup` で Utakata-UI コンポーネントを HTML にし、SVG の `<foreignObject>` に入れる。必要な CSS は SVG 内の `<style>` に埋め込む。

|                   | foreignObject（採用）                                                | Satori                                                     |
| ----------------- | -------------------------------------------------------------------- | ---------------------------------------------------------- |
| Utakata-UI の利用 | コンポーネントとクラス (`ui-card` 等) をそのまま使える               | クラスを解釈しない。見た目を inline style に写す必要がある |
| `@keyframes`      | `<style>` に残り、`<img>` 表示でも動く                               | 出力は静的 SVG。後から style を差し込む必要がある          |
| Workers           | 追加依存なし（react-dom/server のみ）                                | yoga の WASM とフォントのバイナリが必要                    |
| 弱点              | ブラウザの HTML レンダリング任せ。文字の折り返しや字形が環境で変わる | レイアウトは決定的                                         |

「Utakata-UI が使えるコンポーネントだと示す」という目的と、アニメーションの要件から foreignObject を選んだ。camo は SVG を書き換えずに中継するだけで、`<img>` で読み込まれた SVG はスクリプトと外部リソースが無効になるが、`<style>`・CSS アニメーション・foreignObject は Chrome / Firefox / Safari で描画される。

## 制約（カードを作るときに守ること）

- 外部リソース禁止: `@import`、`url(...)`、Web フォント、外部画像は読み込まれない。画像が必要なら data URI。
- スクリプト・ホバー等の操作は効かない。Base UI に依存する対話的コンポーネントは使わない（静的な Card / Badge / Separator 等）。
- Lism のプロップ（`p="20"` などのユーティリティクラス）は Lism CSS を埋め込んでいないので効かない。`className` + カード側の `css` か `style` を使う。
- `prefers-color-scheme` は GitHub のテーマではなく閲覧者の OS / ブラウザ設定に従う。
- Safari (WebKit) は foreignObject の中のレイヤーに SVG の縮小を適用しない。スマホの README のように原寸より狭く表示されると右と下が切れるため、`webkitScaleCss` で WebKit だけに縮小を掛けている（Safari 18.2 以降）。`.svg-root` に別の `transform` を付けない。

## CSS の構成（`src/render/svg.tsx` の `buildStyle`）

1. トークン (`src/render/tokens.ts`): `--ui-color-*` などをライト / ダークで宣言。値は配布 CSS と一致することをテストで確認。
2. コンポーネント CSS (`src/render/utakata-css.generated.ts`): `styles.css`（Lism 込み 100KB 超）から `EMBEDDED_COMPONENTS` のルールだけを抜き出した約 2KB。`pnpm gen:css` で生成し、最新かどうかをテストで確認。
3. モーション (`src/render/motion.ts`): 共通の `@keyframes` とクラス、`prefers-reduced-motion: reduce` で全アニメーションを止める共通ルール（`fill-mode: both` なので最終状態で表示される）。
4. カード固有の CSS（`renderSvgCard` の `css` オプション）。見た目の設定 (`src/config/appearance.ts`) はここに足す: テーマのプリセット（`THEME_PRESETS`。`night` 以外はカードの scope にダーク / ライトの配色変数を上書き）、アクセント色、アニメーション停止。既定値なら何も足さない。
5. 速さ（`renderSvgCard` の `speed` オプション）: 上の 1〜4 を連結した CSS 全体に `scaleAnimationTimes` をかけ、`animation` / `animation-duration` / `animation-delay` の時間リテラルに倍率を掛け、`var(--delay)` などは `calc(var(...)*倍率)` で包む（遅い 1.6 / 標準 1 / 速い 0.6）。長さと遅延を同じ倍率で伸縮するので出る順番は変わらない。`prefers-reduced-motion` のルールは時間を含まないので影響を受けない。組み込み・カスタムカードとも `withAppearance(css, scope, appearance)` で `css` と `speed` をまとめて作る。

## フォント

埋め込まない。システムフォントのスタック（`tokens.fontFamily`、日本語は Hiragino / Noto Sans JP）に頼る。サブセットを base64 で埋め込むと 1 枚あたり数十 KB 増え、6 時間ごとの再生成と camo のキャッシュに不利なため。見た目を固定したい見出しが出てきたら、その文字だけをサブセットして `@font-face` の data URI で足す。
