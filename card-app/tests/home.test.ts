import { describe, expect, it } from "vite-plus/test";
import { defaultCardConfig } from "../src/config/schema";
import { addCustomCard } from "../src/editor/custom";
import { galleryImgTag, galleryItems } from "../src/home/gallery";

describe("home gallery", () => {
  it("lists builtin cards then custom cards with their widths", () => {
    let c = defaultCardConfig();
    c = addCustomCard(c)!.config;
    c = addCustomCard(c, "nenga", new Date("2026-12-21T00:00:00Z"))!.config;
    const items = galleryItems(c);
    expect(items.map((i) => i.name)).toEqual([
      "card",
      "stats",
      "languages",
      "streak",
      "recent",
      "observation",
      c.customCards[0].slug,
      "nenga-2027",
    ]);
    expect(items[0]).toMatchObject({ label: "名刺", width: 495 });
    expect(items[7]).toMatchObject({ kind: "お年賀", width: 360 });
    expect(galleryImgTag("https://x.dev", { ...items[7], label: 'a"<b' })).toBe(
      '<img src="https://x.dev/cards/nenga-2027.svg" width="360" alt="a&#34;&#60;b" />',
    );
  });
});
