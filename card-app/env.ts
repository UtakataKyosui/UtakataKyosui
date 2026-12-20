import { defineEnv, string } from "void/env";

export default defineEnv({
  // GitHub GraphQL 用の PAT。本番は `void secret put GITHUB_TOKEN` で設定する。
  // 未設定でも起動はでき、カードはプレースホルダーになる (取得はログにエラーを出してスキップ)。
  GITHUB_TOKEN: string().optional(),
  // 編集画面のログインに使う GitHub OAuth App (README 参照)。
  // 未設定でもカード配信は動く。ログインだけが 503 になる。
  GITHUB_OAUTH_CLIENT_ID: string().optional(),
  GITHUB_OAUTH_CLIENT_SECRET: string().optional(),
  // セッション Cookie の HMAC 鍵 (32 バイト以上のランダム文字列)。
  SESSION_SECRET: string().optional(),
  // 編集を許可する GitHub ログイン (カンマ区切り、大小文字は区別しない)。
  EDIT_ALLOWED_LOGINS: string().default("UtakataKyosui"),
});
