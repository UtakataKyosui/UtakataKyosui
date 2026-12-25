import { describe, expect, it } from "vite-plus/test";
import { parseCardName, renderCardSvg } from "../src/cards";

describe("parseCardName", () => {
  it.each(["card", "stats", "languages", "streak", "recent", "observation"])(
    "accepts %s.svg",
    (n) => {
      expect(parseCardName(`${n}.svg`)).toBe(n);
    },
  );
  it.each(["unknown.svg", "stats", "stats.png", ""])("rejects %s", (f) => {
    expect(parseCardName(f)).toBeNull();
  });
});

it("renders an SVG containing a Utakata-UI card", () => {
  const svg = renderCardSvg("stats");
  expect(svg).toContain("ui-card");
  expect(svg.startsWith("<svg")).toBe(true);
  expect(svg).toContain("stats");
  expect(svg).toContain("foreignObject");
});
