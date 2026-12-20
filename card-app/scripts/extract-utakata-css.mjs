// Utakata-UI の配布 CSS (styles.css, Lism 込みで 100KB 超) から、SVG に埋め込む
// コンポーネントのルールだけを抜き出して src/render/utakata-css.generated.ts に書き出す。
// 使い方: pnpm gen:css  （@utakata-ui/react を更新したら再実行。テストで差分を検出する）
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** SVG に埋め込むコンポーネントのクラス接頭辞。新しい部品を使うときはここへ足す。 */
export const EMBEDDED_COMPONENTS = [".ui-card", ".ui-badge", ".ui-separator"];

export const STYLES_PATH = fileURLToPath(
  new URL("../node_modules/@utakata-ui/react/src/styles/styles.css", import.meta.url),
);
export const OUTPUT_PATH = fileURLToPath(
  new URL("../src/render/utakata-css.generated.ts", import.meta.url),
);

function matchBrace(css, open) {
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") {
      depth++;
    } else if (css[i] === "}" && --depth === 0) {
      return i;
    }
  }
  throw new Error("unbalanced CSS");
}

/** `@layer name { ... }` の中身（同名レイヤーが複数あれば連結）。 */
export function layerBody(css, name) {
  const parts = [];
  const re = new RegExp(`@layer\\s+${name.replace(".", String.raw`\.`)}\\s*\\{`, "g");
  for (let m = re.exec(css); m; m = re.exec(css)) {
    const open = m.index + m[0].length - 1;
    const close = matchBrace(css, open);
    parts.push(css.slice(open + 1, close));
    re.lastIndex = close;
  }
  return parts.join("\n");
}

/** トップレベルのルールのうち、全セレクタが prefixes のどれかで始まるものだけを残す。 */
export function pickRules(body, prefixes) {
  const out = [];
  let i = 0;
  while (i < body.length) {
    const open = body.indexOf("{", i);
    if (open === -1) {
      break;
    }
    const close = matchBrace(body, open);
    const selector = body
      .slice(i, open)
      .replaceAll(/\/\*[\s\S]*?\*\//g, "")
      .trim();
    const selectors = selector.split(",").map((s) => s.trim());
    if (
      !selector.startsWith("@") &&
      selectors.every((s) => prefixes.some((p) => s.startsWith(p)))
    ) {
      out.push(`${selector}{${body.slice(open + 1, close).trim()}}`);
    }
    i = close + 1;
  }
  return out.join("\n");
}

export function minifyCss(css) {
  return css
    .replaceAll(/\/\*[\s\S]*?\*\//g, "")
    .replaceAll(/\s+/g, " ")
    .replaceAll(/\s*([{};,])\s*/g, "$1")
    .replaceAll(";}", "}")
    .trim();
}

export function extract(source = readFileSync(STYLES_PATH, "utf8")) {
  return minifyCss(pickRules(layerBody(source, "utakata.components"), EMBEDDED_COMPONENTS));
}

export function generatedModule(css = extract()) {
  return `// 自動生成: scripts/extract-utakata-css.mjs（手で編集しない）\nexport const utakataComponentCss = ${JSON.stringify(css)};\n`;
}

if (process.argv[1] === import.meta.filename) {
  writeFileSync(OUTPUT_PATH, generatedModule());
  process.stdout.write(`wrote ${OUTPUT_PATH}\n`);
}
