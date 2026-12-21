// GET / のローダー (公開)。配信中のカードの一覧を渡す。
import { defineHandler } from "void";
import type { InferProps } from "void";
import { getCardConfig } from "../src/config/store";
import { galleryItems } from "../src/home/gallery";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  c.header("cache-control", "public, max-age=60, s-maxage=60");
  return {
    // README 用タグに入れる origin。サーバーとブラウザで同じ値にするためここで決める
    origin: new URL(c.req.url).origin,
    items: galleryItems(await getCardConfig()),
  };
});
