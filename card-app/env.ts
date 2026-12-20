import { defineEnv, string } from "void/env";

export default defineEnv({
  // GitHub GraphQL 用の PAT。本番は `void secret put GITHUB_TOKEN` で設定する。
  // 未設定でも起動はでき、カードはプレースホルダーになる (取得はログにエラーを出してスキップ)。
  GITHUB_TOKEN: string().optional(),
});
