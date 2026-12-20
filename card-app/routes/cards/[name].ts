// GET /cards/:name.svg (card | stats | languages | streak)
import { defineHandler } from "void";
import { kv } from "void/kv";
import { parseCardName, renderCardSvg, SVG_HEADERS } from "../../src/cards";

export const GET = defineHandler(async (c) => {
  const name = parseCardName(c.req.param("name") ?? "");
  if (!name) {
    return c.text("Not Found", 404);
  }
  // cron (#10) が `svg:<name>` に書き込んだ SVG があれば優先。無ければその場で描画。
  const cached = await kv.get<string>(`svg:${name}`);
  return c.body(cached ?? renderCardSvg(name), 200, SVG_HEADERS);
});
