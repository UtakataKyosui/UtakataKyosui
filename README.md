<p align="center">
  <img src="./assets/header.svg" width="100%" alt="" />
</p>

<p align="center">
  <a href="https://portfolio.utakata.workers.dev/"><img src="https://card-app.utakata.workers.dev/cards/card.svg" width="495" alt="UtakataKyosui — Web Frontend Engineer" /></a>
</p>

<p align="center">
  <strong>アイデアは、日常に転がっている。</strong><br/>
  日常の面倒や不便をプログラムで解消し、そこで得た知見や成果を共有しています。
</p>

<p align="center">
  <a href="https://portfolio.utakata.workers.dev/"><strong>Portfolio</strong></a> ・
  <a href="https://zenn.dev/ayaextech_fill"><strong>Zenn</strong></a> ・
  <a href="https://github.com/UtakataKyosui?tab=repositories"><strong>GitHub</strong></a>
</p>

<p align="center">
  <img src="https://card-app.utakata.workers.dev/cards/xmas-2026.svg" width="360" alt="Merry Christmas" />
  <img src="https://card-app.utakata.workers.dev/cards/nenga-2027.svg" width="360" alt="Happy New Year 2027" />
</p>

<p align="center"><img src="./assets/wave.svg" width="100%" alt="" /></p>

## 代表作 / Featured Creations

### [Utakata-UI](https://github.com/UtakataKyosui/Utakata-UI)

人と AI が、同じ仕様を見ながら画面を組み立てられる React の UI フレームワークです。

- **課題:** AI に画面を書いてもらうと、部品の使い方がずれたり、ラベルを付け忘れたりする。
- **解決:** 部品の仕様を、AI エージェントが Skill と MCP から読める形で公開する。名前やラベルの付け忘れには、型で気づける。
- **できること:** キーボード操作とフォーカス管理が入った部品で、React の画面を作れる。上の名刺カードも Utakata-UI の部品でできている（[ソース](./card-app)）。

**[Docs を読む](https://utakata-ui-docs.vercel.app)** ・ [![npm の @utakata-ui/react](https://img.shields.io/npm/v/@utakata-ui/react?label=%40utakata-ui%2Freact&color=0b5cad&labelColor=0a1626)](https://www.npmjs.com/package/@utakata-ui/react)

### ほかの作品

- **[zenn-book-studio](https://github.com/UtakataKyosui/zenn-book-studio)（執筆）**<br/>
  1 つの Markdown から、Zenn の画面と技術同人誌の本文 PDF を確かめながら書けるエディタ。[オンライン版を開く](https://zenn-book-studio.utakata.workers.dev)
- **[GearMesh](https://github.com/UtakataKyosui/GearMesh)（型安全）**<br/>
  Rust と TypeScript に同じ型を二度書かずに済むクレート。Rust の型から、TypeScript の型と Zod スキーマを生成する。[crates.io](https://crates.io/crates/gear-mesh)
- **[utakata-cc-mod](https://github.com/UtakataKyosui/utakata-cc-mod)（開発環境）**<br/>
  Claude Code に、作業の分担・調査・検証の仕組みを足す Mod 集。必要なものだけ選んで入れられる。[使い方](https://utakatakyosui.github.io/utakata-cc-mod/)
- **[entities-models](https://github.com/UtakataKyosui/entities-models)（生活のモデル）**<br/>
  持ち物・服・定期タスク・支出の予定を扱う TypeScript のパッケージ集。生活アプリのたびに同じ型と処理を作り直さずに済む。[Docs](https://entities-models-docs.utakata.workers.dev/)

詳しい紹介は [Portfolio](https://portfolio.utakata.workers.dev/) に、ほかの公開リポジトリは [GitHub の一覧](https://github.com/UtakataKyosui?tab=repositories) にあります。

## 現在の活動 / Current Signals

<p align="center">
  <img src="https://card-app.utakata.workers.dev/cards/recent.svg" width="495" alt="最近 push した公開リポジトリ 3 件の名前・説明・日付" />
</p>

最後に push した日の順に、公開リポジトリを自動で載せています。力を入れている順ではありません。続きは[更新順のリポジトリ一覧](https://github.com/UtakataKyosui?tab=repositories)で見られます。

## 技術と知見 / Toolkit & Knowledge

技術は流行だけで選ばず、自分で調べて、本当に使いたいと思ったものを選んでいます。

- **Web UI: TypeScript / React / Solid**<br/>
  部品と画面づくり。Utakata-UI と Portfolio は React、持ち物や予定を扱う [solid-project](https://github.com/UtakataKyosui/solid-project) は Solid で作っています。
- **Systems & Tooling: Rust / Tauri / WebAssembly**<br/>
  型を生成する GearMesh と、音の聞こえる方向を変える [voice-compass](https://github.com/UtakataKyosui/voice-compass) は Rust 製。voice-compass の画面は Tauri です。zenn-book-studio のオンライン版は、PDF を WebAssembly でブラウザ内に組版します。
- **Infrastructure: Cloudflare Workers**<br/>
  Portfolio、zenn-book-studio、この README のカードを配信しています。

### 書いたもの

- **[決定論的生成を土台に、非決定論的生成でビジネスロジックを書く](https://zenn.dev/ayaextech_fill/books/deterministic-codegen-with-llm)**（無料の本）<br/>
  コード生成ツールと LLM に、それぞれ何を任せるかの分け方。
- **[Rust→TypeScript型定義共有クレートを作った話](https://zenn.dev/ayaextech_fill/articles/new-rust-shared-type-to-typescript-gear-mesh)**<br/>
  TypeScript で ID の取り違えを型で防ぐ方法と、GearMesh を作った理由。
- **[Tauriの状態値は責務を持つ側に定義すべき](https://zenn.dev/ayaextech_fill/articles/tauri-reactivity-state-management)**<br/>
  Rust 側と画面側のどちらに状態を置くかの決め方。

ほかの記事は [Zenn](https://zenn.dev/ayaextech_fill) にあります。

## 📊 GitHub Stats

<div align="center">
  <img height="170" src="https://card-app.utakata.workers.dev/cards/stats.svg" alt="GitHub stats" />
  <img height="170" src="https://card-app.utakata.workers.dev/cards/languages.svg" alt="Top languages" />
</div>

<div align="center">
  <img src="./profile-3d-contrib/profile-utakata-blue.svg" width="100%" alt="3D contribution graph" />
</div>

<div align="center">
  <img height="170" src="https://card-app.utakata.workers.dev/cards/streak.svg" alt="GitHub streak" />
</div>

<div align="center">
  <img src="https://github-readme-activity-graph.vercel.app/graph?username=UtakataKyosui&theme=tokyo-night&hide_border=true&bg_color=0d1117&color=58a6ff&line=58a6ff&point=f85149" alt="GitHub activity graph" />
</div>

<p align="center">
  <sub>Cards built with <a href="https://github.com/UtakataKyosui/Utakata-UI">Utakata-UI</a> · <a href="./card-app">source</a></sub>
</p>

<p align="center"><img src="./assets/wave.svg" width="100%" alt="" /></p>

<div align="center">
  <a href="https://misskey.systems/@UtakataKyosui">Misskey</a> ・ <a href="https://ofuse.me/o?uid=89996">OFUSE で応援する</a>
  <br/><br/>
  <strong>Let's code together with coffee ☕</strong>
  <br/><br/>
  <img src="https://komarev.com/ghpvc/?username=UtakataKyosui&color=58a6ff&style=flat-square&label=Profile+Views" alt="Profile views" />
</div>
