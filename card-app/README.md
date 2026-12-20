# card-app

プロフィール README 用の動的カード（SVG）を配信する [Void](https://void.cloud) アプリ。Cloudflare Workers にデプロイする。UI は [Utakata-UI](https://www.npmjs.com/package/@utakata-ui/react)（`@utakata-ui/react`）で組む。

## エンドポイント

| パス                       | 内容       |
| -------------------------- | ---------- |
| `GET /cards/card.svg`      | 名刺カード |
| `GET /cards/stats.svg`     | 統計       |
| `GET /cards/languages.svg` | 言語       |
| `GET /cards/streak.svg`    | ストリーク |

それ以外の名前は 404。レスポンスヘッダは `Content-Type: image/svg+xml; charset=utf-8` と `Cache-Control: public, max-age=1800, s-maxage=1800`。SVG は KV の `data:v1`（`CardData`）からリクエストごとに描画する。KV が空（初回デプロイ直後）ならその場で GitHub から取得して保存してから返す。取得できなければプレースホルダー。

## 構成

- `routes/cards/[name].ts` — ルート（Void のファイルベースルーティング。`name` は `stats.svg` のように拡張子込みで受ける）
- `src/cards.tsx` — カード名の判定、共通ヘッダ、SVG 描画
- `env.ts` — 環境変数スキーマ（`GITHUB_TOKEN`）
- KV — `void/kv` を import すると Void が `KV` バインディングを推論し、デプロイ時に namespace を作る
- `crons/refresh-card-data.ts` — 6 時間ごと（`0 */6 * * *`, UTC）に GitHub から取得して KV `data:v1` を更新
- `src/designs/` — カードごとのデザイン。`profile.tsx` が `card.svg`（名刺風プロフィール, #11。夜空テーマ・星のまたたき・光沢・登場アニメーション。reduced-motion では静止画）。`stats.tsx` が `stats.svg`（統計, #12。495×195、オドメーター風に桁が回るカウントアップ、観測窓に全期間のコントリビューション数）。`streak.tsx` が `streak.svg`（ストリーク, #14。495×195、全期間の総コントリビューション・現在のストリークを描き込まれるリングと炎で・最長ストリーク、各期間つき）。`sky.ts` は共通の夜空テーマ（配色変数・星空/星雲 CSS・星配置）と数値/日付フォーマッタ
- `src/data/` — `github.ts`（GraphQL 取得）、`compute.ts`（ストリーク・言語割合の純関数）、`store.ts`（`getCardData()` / `refreshCardData()` / `getOrFetchCardData()`）、`types.ts`（`CardData`）、`fixture.ts`（テスト・ローカル用データ）

## データ取得

- 対象ユーザーは `src/data/github.ts` の `GITHUB_LOGIN`（`UtakataKyosui`）
- Star 合計・言語サイズ: 自分が所有する公開・fork 以外のリポジトリ（100 件ずつページング）
- Commits: アカウント作成年から 1 年ずつ `contributionsCollection` を取り、`totalCommitContributions` を合計（`restrictedContributionsCount` は種類を問わない件数のため含めない）
- アバター: cron で `avatarUrl` を `s=128` で取得し data URI として `user.avatarDataUri` に保存（camo 経由の `<img>` は外部画像を読まないため）。取得失敗・旧データでは `null`/未設定になり、カードはイニシャル表示。任意フィールドなので KV キーは `data:v1` のまま
- PRs / Issues: 全期間の `totalCount`。Contributed to: `repositoriesContributedTo`（GitHub の仕様で直近 1 年）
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

```sh
pnpm void deploy --platform cloudflare   # 初回。ブラウザで Cloudflare にサインイン
pnpm void deploy                         # 2 回目以降は保存済みの宛先へ
```

初回デプロイで KV namespace が作成され、`void.lock.json` に ID が記録される。生成された `void.config.ts` / `void.lock.json` はコミットする。

## Secret の設定

`GITHUB_TOKEN` は Fine-grained PAT（Public Repositories の読み取りのみで可。classic PAT なら `read:user`。公開リポジトリの読み取りに追加スコープは不要）を使い、リポジトリには置かない。未設定だと取得はスキップされ、カードはプレースホルダーになる。

```sh
pnpm void secret put GITHUB_TOKEN
```

`void secret` が「Deployment is disabled」で失敗するときは、wrangler で Worker に直接設定する。

```sh
pnpm exec wrangler secret put GITHUB_TOKEN --name card-app
```

デプロイ先は `void.config.ts` に保存されていないため、デプロイのたびに `pnpm void deploy --platform cloudflare` を付ける。

本番: https://card-app.utakata.workers.dev

GitHub Actions からデプロイする場合は `pnpm void init --github` でワークフローを作り、リポジトリ Secret に `CLOUDFLARE_API_TOKEN` を登録する。

## バックアップ（GitHub Actions）

`.github/workflows/backup-cards.yml` が週 1 回（日曜 19:17 UTC = 月曜 04:17 JST）と手動実行で、
デプロイ済みアプリから全カードを取得して `assets/cards/<name>.svg` に保存する。
検証（HTTP 200・`Content-Type: image/svg+xml`・本文が `<svg` で始まる・サイズが妥当）に通らないカードは上書きせず、警告だけ出す。
差分があるときだけ `github-actions` 名義で commit する。

### `CARD_APP_URL` の設定

デプロイ後、リポジトリ変数（Secret ではなく Variable）にアプリのベース URL を入れる。未設定のあいだ、ワークフローは notice を出してスキップする。

```sh
gh variable set CARD_APP_URL -R UtakataKyosui/UtakataKyosui --body "https://<worker>.<account>.workers.dev"
gh workflow run backup-cards.yml -R UtakataKyosui/UtakataKyosui
```

### README の画像 URL を差し替える

ルートの `README.md` は、デプロイまでのあいだリポジトリ内のスナップショット `./assets/cards/*.svg` を表示する。デプロイ後、リポジトリのルートで配信 URL に切り替える。

```sh
sed -i '' 's#\./assets/cards/#https://<worker>.<account>.workers.dev/cards/#g' README.md   # GNU sed は -i のみ
rg -n 'assets/cards/' README.md   # 何も出なければ完了
```

ローカルで同じ検証を試すには `pnpm dev` を起動した状態で、リポジトリのルートから実行する。

```sh
scripts/backup-cards.sh http://localhost:5173 /tmp/cards   # 第 2 引数を省くと assets/cards
```

### アプリが落ちたとき

README の画像 URL を、アプリの URL からリポジトリ内のバックアップに差し替える。

```diff
-<img src="https://<worker>.<account>.workers.dev/cards/stats.svg" />
+<img src="./assets/cards/stats.svg" />
```

バックアップは最大 1 週間前の内容になる。復旧後は元の URL に戻す。
