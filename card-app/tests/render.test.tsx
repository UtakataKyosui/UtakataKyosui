import { readFileSync } from "node:fs";
import { describe, expect, it } from "vite-plus/test";
import { renderSampleSvg } from "../src/designs/sample";
import { buildStyle, escapeXml, renderSvgCard, webkitScaleCss } from "../src/render/svg";
import { darkColors, lightColors } from "../src/render/tokens";
import { utakataComponentCss } from "../src/render/utakata-css.generated";
import {
  generatedModule,
  layerBody,
  pickRules,
  STYLES_PATH,
  OUTPUT_PATH,
} from "../scripts/extract-utakata-css.mjs";

const utakataStylesSource = readFileSync(STYLES_PATH, "utf8");

describe("utakata-css", () => {
  it("extracts only the embedded component rules", () => {
    const css = utakataComponentCss;
    expect(css).toContain(".ui-card{");
    expect(css).toContain(".ui-badge--subtle{");
    expect(css).not.toContain(".ui-button");
    expect(css.length).toBeLessThan(8000);
  });
  it("pickRules skips at-rules and mixed selectors", () => {
    const body = ".a{x:1}\n.a,.b{y:2}\n@media (x){.a{z:3}}\n.a__c{w:4}";
    expect(pickRules(body, [".a"])).toBe(".a{x:1}\n.a__c{w:4}");
  });
});

function read(block: string, name: string) {
  return new RegExp(`--ui-color-${name}:\\s*([^;]+);`).exec(block)?.[1].trim();
}

describe("tokens", () => {
  const tokens = layerBody(utakataStylesSource, "utakata.tokens");
  const [light, dark] = tokens.split("prefers-color-scheme: dark");
  it.each(["primary", "surface", "text", "muted", "border", "danger"] as const)(
    "%s matches the shipped styles.css",
    (name) => {
      expect(lightColors[name]).toBe(read(light, name));
      expect(darkColors[name]).toBe(read(dark, name));
    },
  );
});

describe("renderSvgCard", () => {
  it("escapes the title", () => {
    expect(escapeXml(`<a&"'>`)).toBe("&#60;a&#38;&#34;&#39;&#62;");
    const svg = renderSvgCard(<p>x</p>, { width: 10, height: 10, title: "a<b" });
    expect(svg).toContain("<title>a&#60;b</title>");
  });
  it("is self-contained: no scripts or external references", () => {
    const svg = renderSampleSvg("card");
    expect(svg).not.toMatch(/<script|@import|url\(|https?:\/\/(?!www\.w3\.org)/);
  });
  it("keeps keyframes and the reduced-motion rule", () => {
    const style = buildStyle();
    expect(style).toContain("@keyframes ui-fade-up");
    expect(style).toContain("@media (prefers-reduced-motion:reduce)");
    expect(style).toContain("@media (prefers-color-scheme:dark)");
  });
  it("produces XHTML inside foreignObject", () => {
    const svg = renderSampleSvg("stats");
    expect(svg).toContain(
      '<foreignObject x="0" y="0" width="495" height="195"><div xmlns="http://www.w3.org/1999/xhtml" class="svg-root">',
    );
    expect(svg).toContain('class="ui-card sample"');
  });
  // iOS Safari で縮小表示すると右と下が切れる不具合の補正。
  it("scales the content to the displayed width on WebKit only", () => {
    const css = webkitScaleCss(495, 195);
    expect(css).toMatch(/^@supports \(-webkit-hyphens:none\)\{@media \(min-aspect-ratio:/);
    expect(css).toContain("transform:scale(calc(100vw / 495px))");
    expect(renderSampleSvg("stats")).toContain(`${css}]]></style>`);
    expect(renderSvgCard(<p>x</p>, { width: 360, height: 532, title: "n", speed: 1.6 })).toContain(
      webkitScaleCss(360, 532),
    );
  });
});

it("generated CSS is up to date (run `pnpm gen:css` after updating @utakata-ui/react)", () => {
  expect(readFileSync(OUTPUT_PATH, "utf8")).toBe(generatedModule());
});
