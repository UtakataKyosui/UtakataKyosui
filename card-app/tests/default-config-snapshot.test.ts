// 設定が未保存 (既定値) のときの出力を固定する。設定を足しただけで既定の見た目が変わらないようにするため (#20)。
// 見た目を意図して変えたときだけ、差分を確かめてから `pnpm test -u` で更新する。
import { describe, expect, it } from "vite-plus/test";
import { CARD_NAMES, renderCardSvg } from "../src/cards";
import { defaultCardConfig, validateCardConfig } from "../src/config/schema";
import { CARD_DATA_FIXTURE } from "../src/data/fixture";

describe("default output is unchanged", () => {
  it.each(CARD_NAMES)("%s (fixture data)", (name) => {
    expect(renderCardSvg(name, CARD_DATA_FIXTURE)).toMatchSnapshot();
  });
  it.each(CARD_NAMES)("%s (no data)", (name) => {
    expect(renderCardSvg(name, null)).toMatchSnapshot();
  });
  it.each(CARD_NAMES)("%s with explicit / validated default config is identical", (name) => {
    const base = renderCardSvg(name, CARD_DATA_FIXTURE);
    expect(renderCardSvg(name, CARD_DATA_FIXTURE, defaultCardConfig())).toBe(base);
    const v = validateCardConfig({ version: 1 });
    expect(v.ok && renderCardSvg(name, CARD_DATA_FIXTURE, v.value)).toBe(base);
  });
});
