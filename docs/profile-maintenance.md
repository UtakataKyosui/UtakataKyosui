# プロフィール README の運用

設計と文言の決まりは [profile-design.md](./profile-design.md)、カードアプリの仕組みとデプロイは [card-app/README.md](../card-app/README.md)。ここには、直す・替える・戻すときの手順をまとめる。

## 何がどこから来るか

| README の部分              | 元                                             | 更新のしかた                                       |
| -------------------------- | ---------------------------------------------- | -------------------------------------------------- |
| 文章・リンク               | `README.md`                                    | 手で直す                                           |
| バナー・波                 | `assets/header.svg`、`assets/wave.svg`         | 手で直す                                           |
| 名刺・最近の活動・観測記録 | `card-app` の `/cards/*.svg`                   | データは 6 時間ごとの cron。文言と見た目は `/edit` |
| 3D グラフ                  | `profile-3d-contrib/`                          | 毎日 3:00 JST ごろに Actions がコミット            |
| 季節のカード               | `card-app` の `/xmas`、`/nenga` で作ったカード | 手で切り替える                                     |
| カードのバックアップ       | `assets/cards/`                                | 毎週月曜 4:17 JST ごろに Actions がコミット        |

## 変更する前後の確認

```sh
node --test scripts/check-readme.test.mjs   # チェック自体のテスト
node scripts/check-readme.mjs               # 見出し・リンク・alt・カード名（外部に接続しない）
node scripts/check-readme.mjs --live        # 外部のリンクとカードも開いてみる
```

最初の 2 つは PR でも自動で動く。`--live` は、カードが開けないときだけ失敗し、ほかのサイトは警告にとどめる。

`card-app/` を変えたときは、`card-app/` で `pnpm check`、`pnpm test`、`pnpm build` も通す。カードの絵が変わるとスナップショットのテストが落ちるので、変わり方が意図どおりか見てから `pnpm test -u` で更新する。

見た目は GitHub の上で確かめる。PR のブランチの README を開き、次を見る。

- 幅 320 / 390 / 768 / 1280px、ライトとダーク
- 横スクロールが出ない、文字が切れない、壊れた画像がない
- OS の「視差効果を減らす」を有効にしても内容が読める
- Tab キーで、上から順にリンクをたどれる

## よくある作業

### 代表作・技術・記事を替える

[作品の載せ替え](./profile-design.md#12-作品の載せ替え)と[技術と記事の選び方](./profile-design.md#14-技術と記事の選び方)に従う。

### 季節のカードを替える・外す

[季節の展示の切り替え](./profile-design.md#15-季節の展示の切り替え)に従う。

### カードを追加する

1. `card-app/src/designs/` にデザインを作り、`src/config/schema.ts` の `BUILTIN_CARDS`、`src/cards.tsx`、`src/home/gallery.ts` に登録する。
2. `scripts/backup-cards.sh` と `.github/workflows/deploy-card-app.yml` のカード名の一覧にも足す。
3. データの項目を増やすときは、古い KV の値に無くても描けるよう任意の項目にする。未取得と 0 件は区別する。
4. README に `width` と `alt` を付けて置く。リンクは画像の外に文字で置く。

組み込みカードの名前は、編集画面で作ったカードの名前と重ねない。重なると、読み込み時に編集画面のカードが `<名前>-custom` に変わり、元の URL には組み込みカードが出る。先に `/api/cards` で使われている名前を確かめる。

### 見た目をすぐ反映する

GitHub はカードの画像を 30 分ほどキャッシュする。急ぐときは、README の画像の URL に `?v=2` のような値を付ける。

## うまく表示されないとき

| 症状                           | 見るところ                                                                                            | 直し方                                                          |
| ------------------------------ | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| カードが 1 枚だけ出ない        | そのカードの URL を直接開く。404 なら名前、500 なら Worker のログ                                     | 名前を直すか、直前の `card-app` の変更を戻す                    |
| カードが全部出ない             | `https://card-app.utakata.workers.dev/api/cards`                                                      | 下の「バックアップに切り替える」                                |
| 「まだ取得していません」のまま | Actions の Deploy-Card-App、Worker のログの `[card-data] refresh failed`                              | `GITHUB_TOKEN` の期限を確かめて入れ直す。次の cron で取得される |
| 更新日が古い                   | 同じログ。取得に失敗しているあいだは前回の値と更新日が残る                                            | 同上                                                            |
| 文言や見た目が既定値に戻った   | ログの `[card-config] stored value is invalid`                                                        | 直前の `card-app` の変更を戻す。KV の設定は消えていない         |
| 3D グラフが古い                | Actions の GitHub-Profile-3D-Contrib。60 日間リポジトリに動きがないと、定期実行は GitHub に止められる | Actions の画面で有効に戻し、手動で実行する                      |

### バックアップに切り替える

リポジトリのルートで、配信中の URL を `assets/cards/` の画像に置き換える。バックアップがあるカードだけを替える。

```sh
for f in assets/cards/*.svg; do
  n=$(basename "$f" .svg)
  sed -i.bak "s#https://card-app.utakata.workers.dev/cards/$n\.svg#./assets/cards/$n.svg#g" README.md
done
rm README.md.bak
node scripts/check-readme.mjs
```

バックアップは最大 1 週間前の内容になる。まだバックアップがないカードは、段落ごと外す。復旧したら、このコミットを `git revert` で戻す。

### 変更を取り消す

README・`assets/`・`card-app/` のどれも、マージした PR を GitHub の Revert で戻せる。`card-app/` は `main` に入ると自動でデプロイされる。KV のデータと設定は、デプロイや Revert では消えない。
