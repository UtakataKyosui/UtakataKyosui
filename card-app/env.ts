import { defineEnv, string } from "void/env";

export default defineEnv({
  // GitHub GraphQL 用の PAT。本番は `void secret put GITHUB_TOKEN` で設定する。
  // 取得処理 (#10) が入るまでは未設定でも起動できるよう optional。
  GITHUB_TOKEN: string().optional(),
});
