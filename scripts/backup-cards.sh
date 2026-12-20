#!/usr/bin/env bash
# カードアプリから SVG を取得し、検証に通ったものだけ assets/cards/ に保存する。
#
# 使い方: scripts/backup-cards.sh <BASE_URL> [OUT_DIR]
#   例:   scripts/backup-cards.sh http://localhost:5173
#
# 取得失敗・SVG でない応答のときは既存ファイルを上書きしない。
# 終了コード: 0 = 全カード成功 / 1 = 引数エラー / 2 = 1 枚以上失敗（成功分は保存済み）
set -euo pipefail

BASE_URL="${1:-}"
OUT_DIR="${2:-assets/cards}"
CARDS=(card stats languages streak)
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
