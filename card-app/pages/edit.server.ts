// GET /edit のローダー。所有者だけが通れる (未ログインは /auth/login へ、許可外は 403)。
import { defineHandler } from "void";
import type { InferProps } from "void";
import { requireOwner } from "../src/auth/guard";
import { getCardConfig } from "../src/config/store";
import { getCardData } from "../src/data/store";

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
    initialConfig: await getCardConfig(),
    // 除外する言語の候補 (#25)。保存済みのデータから名前だけ渡す
    languageNames: ((await getCardData())?.languages ?? []).map((l) => l.name),
  };
});
