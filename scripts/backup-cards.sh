#!/usr/bin/env bash
# カードアプリから SVG を取得し、検証に通ったものだけ assets/cards/ に保存する。
#
# 使い方: scripts/backup-cards.sh <BASE_URL> [OUT_DIR]
#   例:   scripts/backup-cards.sh http://localhost:5173
#
# カードの一覧は公開の GET <BASE_URL>/api/cards（{"cards":[...]}）から取る（カスタムカード含む）。
# 一覧が取れない・壊れているときは組み込みのカードだけを対象にする。
# 名前は ^[a-z0-9-]{1,32}$ に合うものだけ使う（パス操作を防ぐ）。
# 取得失敗・SVG でない応答のときは既存ファイルを上書きしない。
# 一覧から消えたカードのバックアップは消さない: API の一時的な不調や設定ミスで
# バックアップが失われないようにするため。不要になったら手で削除する。
# 終了コード: 0 = 全カード成功 / 1 = 引数エラー / 2 = 1 枚以上失敗（成功分は保存済み）
set -euo pipefail

BASE_URL="${1:-}"
OUT_DIR="${2:-assets/cards}"
BUILTIN_CARDS=(card stats languages streak recent observation)
MIN_BYTES=200
MAX_BYTES=$((2 * 1024 * 1024))

if [[ -z "$BASE_URL" ]]; then
  echo "usage: $0 <BASE_URL> [OUT_DIR]" >&2
  exit 1
fi
BASE_URL="${BASE_URL%/}"

# GitHub Actions 上なら注釈として出す
warn() {
  if [[ -n "${GITHUB_ACTIONS:-}" ]]; then echo "::warning::$*"; else echo "WARN: $*" >&2; fi
}

mkdir -p "$OUT_DIR"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

# カード一覧を取る。失敗したら組み込みの 4 枚にフォールバック
CARDS=()
list_json="$tmp/cards.json"
if curl -sS -fL -o "$list_json" --retry 3 --retry-delay 5 --retry-all-errors \
  --connect-timeout 10 --max-time 30 "$BASE_URL/api/cards" 2>"$tmp/err" &&
  names="$(jq -er '.cards | if type == "array" and length > 0 then .[] else error("empty") end | strings' "$list_json" 2>>"$tmp/err")"; then
  while IFS= read -r n; do
    if [[ "$n" =~ ^[a-z0-9-]{1,32}$ ]]; then
      CARDS+=("$n")
    else
      warn "skip invalid card name from /api/cards: '$n'"
    fi
  done <<<"$names"
else
  warn "card list unavailable ($(tr '\n' ' ' <"$tmp/err")); falling back to builtin cards"
fi
if ((${#CARDS[@]} == 0)); then
  CARDS=("${BUILTIN_CARDS[@]}")
fi
echo "cards: ${CARDS[*]}"

failed=0
for name in "${CARDS[@]}"; do
  url="$BASE_URL/cards/$name.svg"
  body="$tmp/$name.svg"
  meta="$(curl -sS -L -o "$body" \
    --retry 3 --retry-delay 5 --retry-all-errors \
    --connect-timeout 10 --max-time 60 \
    -w '%{http_code} %{content_type}' "$url" 2>"$tmp/err")" || {
    warn "$name: request failed ($(tr '\n' ' ' <"$tmp/err"))"
    failed=1
    continue
  }
  status="${meta%% *}"
  ctype="${meta#* }"
  size="$(wc -c <"$body" | tr -d ' ')"

  if [[ "$status" != "200" ]]; then
    warn "$name: HTTP $status"; failed=1; continue
  fi
  if [[ "$ctype" != *image/svg+xml* ]]; then
    warn "$name: unexpected Content-Type '$ctype'"; failed=1; continue
  fi
  if ((size < MIN_BYTES || size > MAX_BYTES)); then
    warn "$name: unexpected size ${size}B"; failed=1; continue
  fi
  # 先頭の BOM・空白・XML 宣言を除いた後が <svg で始まること
  head_text="$(head -c 4096 "$body" | LC_ALL=C sed -e '1s/^\xEF\xBB\xBF//' | tr -d '\r\n' |
    sed -E -e 's/^[[:space:]]*//' -e 's/^<\?xml[^>]*\?>[[:space:]]*//')"
  if [[ "$head_text" != "<svg"* ]]; then
    warn "$name: body does not start with <svg"; failed=1; continue
  fi
  if ! LC_ALL=C grep -q '</svg>' "$body"; then
    warn "$name: body has no closing </svg>"; failed=1; continue
  fi

  mv "$body" "$OUT_DIR/$name.svg"
  echo "saved $OUT_DIR/$name.svg (${size}B)"
done

exit "$((failed * 2))"
