# card-app

プロフィール README 用の動的カード（SVG）を配信する [Void](https://void.cloud) アプリ。Cloudflare Workers にデプロイする。UI は [Utakata-UI](https://www.npmjs.com/package/@utakata-ui/react)（`@utakata-ui/react`）で組む。

## エンドポイント

| パス                       | 内容       |
| -------------------------- | ---------- |
| `GET /cards/card.svg`      | 名刺カード |
| `GET /cards/stats.svg`     | 統計       |
| `GET /cards/languages.svg` | 言語       |
| `GET /cards/streak.svg`    | ストリーク |

それ以外の名前は 404。レスポンスヘッダは `Content-Type: image/svg+xml; charset=utf-8` と `Cache-Control: public, max-age=1800, s-maxage=1800`。KV の `svg:<name>` に SVG があればそれを返し、無ければプレースホルダーを返す。

## 構成

- `routes/cards/[name].ts` — ルート（Void のファイルベースルーティング。`name` は `stats.svg` のように拡張子込みで受ける）
- `src/cards.tsx` — カード名の判定、共通ヘッダ、SVG 描画
- `env.ts` — 環境変数スキーマ（`GITHUB_TOKEN`）
- KV — `void/kv` を import すると Void が `KV` バインディングを推論し、デプロイ時に namespace を作る
- cron — `crons/*.ts` に `export const cron = "0 */6 * * *"` と `defineScheduled` で置く（#10 で追加）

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

`GITHUB_TOKEN` は Fine-grained PAT（公開リポジトリの読み取りのみ）を使い、リポジトリには置かない。

```sh
pnpm void secret put GITHUB_TOKEN
```

GitHub Actions からデプロイする場合は `pnpm void init --github` でワークフローを作り、リポジトリ Secret に `CLOUDFLARE_API_TOKEN` を登録する。
