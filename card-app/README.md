# card-app

プロフィール README 用の動的カード（SVG）を配信する [Void](https://void.cloud) アプリ。Cloudflare Workers にデプロイする。UI は [Utakata-UI](https://www.npmjs.com/package/@utakata-ui/react)（`@utakata-ui/react`）で組む。

## エンドポイント

| パス                         | 内容                                                                       |
| ---------------------------- | -------------------------------------------------------------------------- |
| `GET /cards/card.svg`        | 名刺カード                                                                 |
| `GET /cards/stats.svg`       | 統計                                                                       |
| `GET /cards/languages.svg`   | 言語                                                                       |
| `GET /cards/streak.svg`      | ストリーク                                                                 |
| `GET /cards/recent.svg`      | 最近 push した公開リポジトリ（3 件）                                       |
| `GET /cards/observation.svg` | 観測記録（貢献の合計・継続・言語をまとめた 1 枚）                          |
| `GET /cards/<slug>.svg`      | 編集画面で作ったカスタムカード（#26。無ければ 404）                        |
| `GET /api/cards`             | 配信中のカード名の一覧 `{ cards }`（公開・60 秒キャッシュ）                |
| `GET /edit`                  | 編集画面（所有者のみ。未ログインは `/auth/login` へ、許可外は 403）        |
| `GET /api/config`            | 現在のカード設定 `{ config }`（所有者のみ）                                |
| `PUT /api/config`            | カード設定を検証して保存（所有者のみ・CSRF 必須。不正は 400 `{ errors }`） |
| `GET /api/session`           | `{ login, csrfToken }`（所有者のみ）                                       |
| `POST /api/preview/:name`    | 保存前の設定 JSON でカードを描いた SVG（所有者のみ・CSRF 必須・no-store）  |
| `GET /auth/login`            | GitHub ログイン開始（`?next=/edit`）                                       |
| `GET /auth/callback`         | GitHub OAuth のコールバック                                                |
| `POST /auth/logout`          | ログアウト（フォーム値 `csrf` かヘッダー `X-CSRF-Token`）                  |

それ以外の名前は 404。レスポンスヘッダは `Content-Type: image/svg+xml; charset=utf-8` と `Cache-Control: public, max-age=1800, s-maxage=1800`（理由は「保存から README への反映」）。SVG は KV の `data:v1`（`CardData`）からリクエストごとに描画する。KV が空（初回デプロイ直後）ならその場で GitHub から取得して保存してから返す。取得できなければプレースホルダー。

## 構成

- `routes/cards/[name].ts` — ルート（Void のファイルベースルーティング。`name` は `stats.svg` のように拡張子込みで受ける）
- `src/cards.tsx` — カード名の判定、共通ヘッダ、SVG 描画
- `env.ts` — 環境変数スキーマ（`GITHUB_TOKEN`）
- KV — `void/kv` を import すると Void が `KV` バインディングを推論し、デプロイ時に namespace を作る
- `crons/refresh-card-data.ts` — 6 時間ごと（`0 */6 * * *`, UTC）に GitHub から取得して KV `data:v1` を更新
- `src/designs/` — カードごとのデザイン。`profile.tsx` が `card.svg`（名刺風プロフィール, #11。495×256、海中テーマ・観測窓・昇る泡・差し込む光・登場アニメーション。reduced-motion では静止画）。`stats.tsx` が `stats.svg`（統計, #12。495×195、オドメーター風に桁が回るカウントアップ、観測窓に全期間のコントリビューション数）。`streak.tsx` が `streak.svg`（ストリーク, #14。495×195、全期間の総コントリビューション・現在のストリークを描き込まれるリングと炎で・最長ストリーク、各期間つき）。`recent.tsx` が `recent.svg`（最近の活動, #43。495×256、名前・公開の説明・最後に push した日を新しい順に 3 件）。`observation.tsx` が `observation.svg`（観測記録, #45。495×276、`streak` と `languages` の保存済みデータから、合計・継続・言語の割合を 1 枚にまとめる。表示項目の設定も 2 枚と共通で、言語は 6 件まで）。`sky.ts` は共通の海中テーマ（配色変数・漂う粒子と光の CSS・粒子の配置。名前は夜空テーマだった頃のまま）と数値/日付フォーマッタ
- `src/data/` — `github.ts`（GraphQL 取得）、`compute.ts`（ストリーク・言語割合の純関数）、`store.ts`（`getCardData()` / `refreshCardData()` / `getOrFetchCardData()`）、`types.ts`（`CardData`）、`fixture.ts`（テスト・ローカル用データ）

## データ取得

- 対象ユーザーは `src/data/github.ts` の `GITHUB_LOGIN`（`UtakataKyosui`）
- Star 合計・言語サイズ: 自分が所有する公開・fork 以外のリポジトリ（100 件ずつページング）
- Commits: アカウント作成年から 1 年ずつ `contributionsCollection` を取り、`totalCommitContributions` を合計（`restrictedContributionsCount` は種類を問わない件数のため含めない）
- アバター: cron で `avatarUrl` を `s=128` で取得し data URI として `user.avatarDataUri` に保存（camo 経由の `<img>` は外部画像を読まないため）。取得失敗・旧データでは `null`/未設定になり、カードはイニシャル表示。任意フィールドなので KV キーは `data:v1` のまま
- PRs / Issues: 全期間の `totalCount`。Contributed to: `repositoriesContributedTo`（GitHub の仕様で直近 1 年）
- 最近の活動（`recentRepos`）: 言語サイズと同じ問い合わせで取り、API の呼び出しは増やさない。本人が所有する公開リポジトリから fork・アーカイブ・プロフィール自身を除き、最後に push した順（同時刻は名前順）に 5 件まで保存する。説明は改行を詰めて 100 文字まで。未取得（項目が無い）と 0 件（空配列）を区別する。項目が無い古いデータが残っているときは、cron を待たずに 1 回だけ取り直す
- ストリーク: 全期間の日別カレンダーから Asia/Tokyo 基準で計算。今日が 0 件でも昨日まで続いていれば現在ストリークは継続
- 言語: 上位 8 件 + `Other`
- 取得に失敗したら KV の前回値（`updatedAt` も含む）を残し、エラーをログに出す
- 描画はリクエスト時に `CardData` から行う（SVG の事前生成はしない）。同一 isolate 内の同時リクエストは取得を 1 回にまとめる

### cron をローカルで動かす

`pnpm dev` を起動すると表示される `curl` をそのまま使う:

```sh
curl -X POST http://localhost:5173/__void/scheduled \
  -H "Content-Type: application/json" \
  -H "x-void-dev-trigger: <表示されたトークン>" \
  -d '{"cron":"0 */6 * * *","scheduledTime":'"$(date +%s000)"'}'
```

## セットアップ

```sh
cd card-app
pnpm install
```

## ローカル開発

```sh
pnpm dev                 # http://localhost:5173/cards/stats.svg
pnpm test                # Vitest
pnpm check               # format / lint / typecheck
```

ローカルで GitHub API を叩くときは `card-app/.env`（Git 管理外）に書く:

```ini
GITHUB_TOKEN=ghp_xxx
```

## デプロイ（Cloudflare Workers）

本番: https://card-app.utakata.workers.dev

```sh
pnpm void deploy --platform cloudflare
```

デプロイ先は `void.config.ts` に保存されていないため、毎回 `--platform cloudflare` を付ける（初回はブラウザで Cloudflare にサインイン）。初回デプロイで KV namespace が作られ、`void.lock.json` に ID が記録される。`void.config.ts` / `void.lock.json` はコミットする。

Secret は `pnpm void secret put NAME` だと「Deployment is disabled」で失敗することがあるため、wrangler で Worker に直接入れる。

```sh
pnpm exec wrangler secret put GITHUB_TOKEN --name card-app
```

`GITHUB_TOKEN` は Fine-grained PAT（Public Repositories の読み取りのみ。classic PAT なら `read:user`）。未設定だと取得はスキップされ、カードはプレースホルダーになる。編集画面用の Secret は次節。

## 編集画面のログイン（GitHub OAuth）

`/edit` と `/api/*` は GitHub でログインした許可ユーザー（既定 `UtakataKyosui`）だけが使える。Void の認証機能（Better Auth）は D1 が必要なため使わず、GitHub OAuth App を直接扱う（`src/auth/`）。

- セッションは HMAC-SHA256 で署名した Cookie `card_session`（HttpOnly・Secure・SameSite=Lax、7 日）。GitHub のアクセストークンは保存しない
- OAuth の `state` は署名付きの短命 Cookie（10 分）で照合する
- 状態を変える API は CSRF を二重に確かめる: `Origin`（無ければ `Sec-Fetch-Site: same-origin`）が同一オリジンで、かつ `X-CSRF-Token` ヘッダー（フォームなら `csrf`）がセッションのトークンと一致すること。トークンは `GET /api/session` で取れる（`/edit` はローダーで受け取る）
- 新しいルートでは `requireOwner(request, "page" | "api", { csrf })`（`src/auth/guard.ts`）を先頭で呼ぶ

### OAuth App の作成

GitHub の Settings → Developer settings → OAuth Apps → New OAuth App で、本番用とローカル用を 1 つずつ作る（OAuth App はコールバック URL を 1 つしか持てないため）。

| 項目                       | 本番                                                 | ローカル                              |
| -------------------------- | ---------------------------------------------------- | ------------------------------------- |
| Homepage URL               | `https://card-app.utakata.workers.dev`               | `http://localhost:5173`               |
| Authorization callback URL | `https://card-app.utakata.workers.dev/auth/callback` | `http://localhost:5173/auth/callback` |

ローカルのポートは `pnpm dev` が表示するものに合わせる。スコープは要求しない（公開プロフィールのログイン名だけを使う）。

### Secret

| 名前                         | 内容                                                         |
| ---------------------------- | ------------------------------------------------------------ |
| `GITHUB_OAUTH_CLIENT_ID`     | OAuth App の Client ID                                       |
| `GITHUB_OAUTH_CLIENT_SECRET` | OAuth App の Client secret                                   |
| `SESSION_SECRET`             | Cookie 署名鍵。`openssl rand -base64 32` などで作る          |
| `EDIT_ALLOWED_LOGINS`        | 任意。許可するログイン（カンマ区切り）。既定 `UtakataKyosui` |

```sh
pnpm exec wrangler secret put GITHUB_OAUTH_CLIENT_ID --name card-app
pnpm exec wrangler secret put GITHUB_OAUTH_CLIENT_SECRET --name card-app
pnpm exec wrangler secret put SESSION_SECRET --name card-app
```

未設定でもカード配信は動き、ログインと編集だけが 503 になる。`SESSION_SECRET` を変えると全セッションが無効になる（ログアウトの代わりにも使える）。

ローカルでは `card-app/.env`（Git 管理外）にローカル用 OAuth App の値を書く。

```sh
GITHUB_OAUTH_CLIENT_ID=...
GITHUB_OAUTH_CLIENT_SECRET=...
SESSION_SECRET=local-dev-only-random-string
```

Cookie は `Secure` 付きだが、ブラウザは `http://localhost` では受け付ける。

## バックアップ（GitHub Actions）

`.github/workflows/backup-cards.yml` が週 1 回（日曜 19:17 UTC = 月曜 04:17 JST）と手動実行で、
`GET /api/cards` の一覧（カスタムカードを含む）にあるカードを取得して `assets/cards/<name>.svg` に保存する。
一覧が取れないときは組み込みのカードだけを取る。名前は `^[a-z0-9-]{1,32}$` に合うものだけ使う。
一覧から消えたカードのバックアップは消さない（API の不調でバックアップを失わないため）。不要になったら手で消す。
検証（HTTP 200・`Content-Type: image/svg+xml`・本文が `<svg` で始まる・サイズが妥当）に通らないカードは上書きせず、警告だけ出す。
差分があるときだけ `github-actions` 名義で commit する。

### `CARD_APP_URL` の設定

デプロイ後、リポジトリ変数（Secret ではなく Variable）にアプリのベース URL を入れる。未設定のあいだ、ワークフローは notice を出してスキップする。

```sh
gh variable set CARD_APP_URL -R UtakataKyosui/UtakataKyosui --body "https://card-app.utakata.workers.dev"
gh workflow run backup-cards.yml -R UtakataKyosui/UtakataKyosui
```

### README の画像 URL を差し替える

ルートの `README.md` は、デプロイまでのあいだリポジトリ内のスナップショット `./assets/cards/*.svg` を表示する。デプロイ後、リポジトリのルートで配信 URL に切り替える。

```sh
sed -i '' 's#\./assets/cards/#https://card-app.utakata.workers.dev/cards/#g' README.md   # GNU sed は -i のみ
rg -n 'assets/cards/' README.md   # 何も出なければ完了
```

ローカルで同じ検証を試すには `pnpm dev` を起動した状態で、リポジトリのルートから実行する。

```sh
scripts/backup-cards.sh http://localhost:5173 /tmp/cards   # 第 2 引数を省くと assets/cards
```

### アプリが落ちたとき

README の画像 URL を、アプリの URL からリポジトリ内のバックアップに差し替える。

```diff
-<img src="https://card-app.utakata.workers.dev/cards/stats.svg" />
+<img src="./assets/cards/stats.svg" />
```

バックアップは最大 1 週間前の内容になる。復旧後は元の URL に戻す。

## 編集画面の使い方

1. https://card-app.utakata.workers.dev/edit を開き、GitHub でログインする（許可ユーザーのみ）
2. 上でカード（名刺 / 統計 / 言語 / ストリーク / 最近の活動 / 観測記録 / カスタム）を選び、左のフォームで「名刺の文言」「見た目」「表示項目」を変える。右のプレビューは保存前の内容で描かれる（ダーク / ライト切り替えあり）
3. カスタムカードは「カードを追加」で作り、タイトル・本文・リンク・slug（URL）を入れる。README 用の `<img>` タグをコピーできる。`/cards/<slug>.svg` で配信される。後から増えた組み込みカードと slug が重なったときは、読み込み時に `<slug>-custom` へ変わる。年賀状は `/nenga`、クリスマスカードは `/xmas` の専用画面でも作成・更新・削除できる
4. 「保存」で KV に書き込む。エラーがある項目は赤く出て保存できない。「変更を破棄」「既定値に戻す」もある

## 保存から README への反映

- 保存した設定は次のリクエストから `/cards/*.svg` に使われる。サーバー側のキャッシュは無い（Cache API・ISR を使っておらず、`*.workers.dev` は Worker の応答をエッジにキャッシュしない）
- README の画像は GitHub の画像プロキシ（camo）とブラウザが `Cache-Control: max-age=1800` に従って保持するため、表示が変わるまで最大 30 分ほどかかる
- すぐ反映したいときは README の画像 URL にクエリを付けて変える（camo は URL ごとにキャッシュする）: `https://card-app.utakata.workers.dev/cards/card.svg?v=2`
- 編集画面のプレビュー（`POST /api/preview/:name`）と `/api/config` は `no-store`。`/api/cards` は 60 秒

## 本番セットアップのチェックリスト

1. GitHub OAuth App（本番用）を作る: Homepage `https://card-app.utakata.workers.dev`、callback `https://card-app.utakata.workers.dev/auth/callback`
2. Secret を入れる（`card-app/` で）:
   ```sh
   pnpm exec wrangler secret put GITHUB_OAUTH_CLIENT_ID --name card-app
   pnpm exec wrangler secret put GITHUB_OAUTH_CLIENT_SECRET --name card-app
   pnpm exec wrangler secret put SESSION_SECRET --name card-app   # openssl rand -base64 32
   ```
3. デプロイ: `pnpm void deploy --platform cloudflare`
4. 確かめる:
   - `/edit` → GitHub でログイン → 編集画面が開く（許可外のアカウントは 403）
   - 名刺の肩書きを変えて保存 → `curl -s https://card-app.utakata.workers.dev/cards/card.svg | rg <新しい肩書き>`
   - カスタムカードを追加して保存 → `curl -s https://card-app.utakata.workers.dev/api/cards` に slug が出る
   - `gh workflow run backup-cards.yml -R UtakataKyosui/UtakataKyosui` → `assets/cards/` にカスタムカードの SVG が commit される
   - 30 分ほど後に GitHub のプロフィール README が変わっている

## 編集画面 `/edit`（実装）

`pages/edit.tsx`（Void の Pages + React。ローダー `pages/edit.server.ts` で所有者チェックと初期設定の読み込み）。本体は `src/editor/EditorApp.tsx` で、左が編集フォーム、右が `POST /api/preview/:name` によるプレビュー（`<img>` に blob URL で表示するので README と同じ描かれ方）。プレビューは「ダーク / ライト」を切り替えられる（`?scheme=light|dark` でサーバー側が `prefers-color-scheme` を固定する。配信用のカードには使わない）。保存・変更の破棄・既定値に戻す・未保存表示・検証エラーの表示を受け持つ。

項目ごとのフォームは `src/editor/sections.ts` の `EditorSection` を作って `EDITOR_SECTIONS` に足す（`{ id, label, errorPaths?, appliesTo?, Component }`。`Component` は `{ config, onChange, errors, card }` を受け取る）。エラーは `errorsAt(errors, "$.profile.title")` で項目ごとに引ける。どの項目も編集できる逃げ道として「JSON (上級)」セクションがある。

今あるセクション:

| セクション  | ファイル                                    | 内容                                                                                                                                                                                                                                                                                                                           |
| ----------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 名刺の文言  | `src/editor/sections/ProfileSection.tsx`    | 名前（GitHub のログイン名を使う切り替え）・肩書き・主要スタック（追加 / 並べ替え / 削除 / その場で編集）・リンク（ラベル・表示文字列・URL、追加 / 並べ替え / 削除）                                                                                                                                                            |
| 見た目      | `src/editor/sections/AppearanceSection.tsx` | テーマ（海中 / 夜明け / モノクロ。海中の ID は `night`。見本色つき）・アクセント色（カラーピッカーと #rrggbb 入力、テーマ既定に戻す、背景とのコントラスト注意）・アニメーションの有無・速さ。全カード共通と「このカードだけ上書き」                                                                                            |
| 表示項目    | `src/editor/sections/DisplaySection.tsx`    | 統計 / 言語 / ストリークを選んでいるときだけ出る。統計: 項目のチェック（最低 1 つ）と並べ替え。言語: 表示する数（スライダー 1〜9）と除外する言語（今のデータの言語名から選ぶ候補ボタン・入力して追加・チップで解除。候補はローダーが保存済みデータから渡す `languageNames`）。ストリーク: 総コントリビューションの表示スイッチ |
| JSON (上級) | `src/editor/sections/RawJsonSection.tsx`    | 設定全体を JSON で直接編集                                                                                                                                                                                                                                                                                                     |

フォーム部品は `src/editor/fields.tsx` を使い回す: `TextField`（ラベル・文字数カウンタ・説明・パスごとの検証エラー。英語の検証メッセージは `jaMessage` で日本語に）、`ReorderControls`（上へ / 下へ / 削除。`onRemove` を省くと並べ替えだけ。キーボードで押せて、移動後もフォーカスが同じ行に残る）、`useListKeys`（並べ替えても行の key が変わらない）、`LiveMessage`（並べ替えなどをスクリーンリーダーに伝える）。一覧の操作は `src/editor/state.ts` の `moveItem` / `replaceAt` / `removeAt` / `charCount`。

名刺カードは文言が長くてもはみ出さない: 名前は 26px から 17px まで縮めて 1 行に収め（`nameFontSize`）、肩書きは 20px から 14px まで縮めて（`jobFontSize`）、それでも長ければリンクと同じく 1 行で `…` 省略、スタックは 1 行に並べて収まらない分だけ長いバッジから幅を揃えて削る（`badgeMaxWidth`）。肩書きが空なら行を出さず、リンクが 0 個なら区切り線から下を出さず、4 個なら行間を詰める。

表示項目（`display`、#25）を変えてもカードは崩れない: 統計は 0〜5 項目（4 項目は行間を広げ、1〜3 項目は文字も大きくする。0 項目なら総コントリビューションの円だけを中央に）。言語は 1〜9 件（1〜2 件は 1 列、件数が変わったら行の高さを固定して縦中央に）で、すべて除外したときは専用の空表示。ストリークの `showTotal: false` は「現在 | 最長」の 2 列になる。言語の割合（`selectLanguages`）: 除外した言語は最初から無かったものとして、残りで 100% に正規化し直す。`maxItems` を超えた分は上位 `maxItems - 1` 件を残して "Other" にまとめる（合計 100%）。`maxItems` が 1、または "Other" を除外しているときはまとめず、残りに対する本来の割合を出してバーの残りは空ける。何も変えていないときは保存済みの割合をそのまま使う。件数で変わる CSS は必要なときだけ足すので、既定の出力は変わらない。
