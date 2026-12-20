// POST /api/preview/:name (所有者のみ・CSRF 必須)。保存前の設定でカードを描く。
import { defineHandler } from "void";
import { previewCard } from "../../../src/api/preview";
import { getOrFetchCardData } from "../../../src/data/store";

export const POST = defineHandler((c) =>
  previewCard(c.req.raw, c.req.param("name") ?? "", getOrFetchCardData),
);
