// GET /xmas のローダー (クリスマスカードの管理画面)。所有者だけが通れる (未ログインは /auth/login へ、許可外は 403)。
import { defineHandler } from "void";
import type { InferProps } from "void";
import { requireOwner } from "../src/auth/guard";
import { getCardConfig } from "../src/config/store";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const auth = await requireOwner(c.req.raw, "page");
  if (!auth.ok) {
    return auth.response;
  }
  c.header("cache-control", "no-store");
  c.header("x-robots-tag", "noindex");
  return {
    login: auth.session.login,
    csrfToken: auth.session.csrf,
    // README 用タグに入れる origin。サーバーとブラウザで同じ値にするためここで決める
    origin: new URL(c.req.url).origin,
    initialConfig: await getCardConfig(),
  };
});
