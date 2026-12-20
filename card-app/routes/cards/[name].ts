// GET /cards/:name.svg (card | stats | languages | streak)
import { defineHandler } from "void";
import { kv } from "void/kv";
import { parseCardName, renderPlaceholderSvg, SVG_HEADERS } from "../../src/cards";

export const GET = defineHandler(async (c) => {
  const name = parseCardName(c.req.param("name") ?? "");
  if (!name) {
    return c.text("Not Found", 404);
  }
  // cron (#10) が `svg:<name>` に書き込んだ SVG があれば優先。無ければプレースホルダー。
  const cached = await kv.get<string>(`svg:${name}`);
  return c.body(cached ?? renderPlaceholderSvg(name), 200, SVG_HEADERS);
});
