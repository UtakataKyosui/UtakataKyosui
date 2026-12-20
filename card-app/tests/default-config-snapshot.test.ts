// 設定が未保存 (既定値) のとき、4 枚の出力が設定導入前と 1 バイトも変わらないことを固定する。
// スナップショットは設定導入前のコードで生成した (#20)。
import { describe, expect, it } from "vite-plus/test";
import { CARD_NAMES, renderCardSvg } from "../src/cards";
import { CARD_DATA_FIXTURE } from "../src/data/fixture";

describe("default output is unchanged", () => {
  it.each(CARD_NAMES)("%s (fixture data)", (name) => {
    expect(renderCardSvg(name, CARD_DATA_FIXTURE)).toMatchSnapshot();
  });
  it.each(CARD_NAMES)("%s (no data)", (name) => {
    expect(renderCardSvg(name, null)).toMatchSnapshot();
  });
});
