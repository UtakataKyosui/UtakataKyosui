// node --test scripts/check-readme.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  builtinCards,
  checkReadme,
  checkSvg,
  extract,
  probe,
  REQUIRED_LINKS,
  SECTIONS,
} from "./check-readme.mjs";

const ctx = { exists: (p) => p === "./assets/header.svg" || p === "./card-app", cards: ["card"] };
const card =
  '<img src="https://card-app.utakata.workers.dev/cards/card.svg" width="495" alt="名刺" />';

function readme({ sections = SECTIONS, links = REQUIRED_LINKS, extra = "" } = {}) {
  return [
    '<img src="./assets/header.svg" width="100%" alt="" />',
    card,
    ...links.map((l) => `[リンク](${l})`),
    ...sections.map((s) => `## ${s.heading}\n`),
    extra,
  ].join("\n\n");
}

test("正しい README は合格する。季節の展示は外してもよい", () => {
  assert.deepEqual(checkReadme(readme(), ctx), []);
  assert.deepEqual(checkReadme(readme({ sections: SECTIONS.filter((s) => !s.optional) }), ctx), []);
});

test("見出しの不足・順番違い、リンクの不足を見つける", () => {
  assert.match(checkReadme(readme({ sections: SECTIONS.slice(1) }), ctx)[0], /見出しの並び/);
  assert.match(checkReadme(readme({ sections: [...SECTIONS].reverse() }), ctx)[0], /見出しの並び/);
  assert.match(checkReadme(readme({ links: REQUIRED_LINKS.slice(1) }), ctx)[0], /必要なリンク/);
});

test("画像の alt・width・カード名・ファイルの有無を調べる", () => {
  const cases = [
    ['<img src="./assets/header.svg" width="1" />', /alt がありません/],
    ['<img src="https://example.com/a.png" width="1" alt="" />', /alt が空/],
    ['<img src="./assets/header.svg" height="1" alt="x" />', /width がありません/],
    [card.replace("card.svg", "nope.svg"), /card-app に無いカード/],
    ['<img src="./assets/none.svg" width="1" alt="x" />', /リポジトリに無い/],
    ["[x](http://example.com)", /https 以外/],
  ];
  for (const [extra, expected] of cases) {
    const problems = checkReadme(readme({ extra }), ctx);
    assert.equal(problems.length, 1, extra);
    assert.match(problems[0], expected);
  }
  for (const ok of ["nenga-2027.svg", "xmas-2026.svg", "card.svg?v=2"]) {
    assert.deepEqual(checkReadme(readme({ extra: card.replace("card.svg", ok) }), ctx), []);
  }
});

test("コメントは読まず、画像を囲むリンクも拾う", () => {
  const r = extract("<!-- [x](./none) -->\n[![npm](https://a.example/i)](https://b.example/p)");
  assert.deepEqual(r.links, ["https://b.example/p"]);
  assert.deepEqual(
    r.images.map((i) => [i.src, i.alt]),
    [["https://a.example/i", "npm"]],
  );
});

test("実際のリポジトリの設定から組み込みカードの名前を読める", () => {
  const src = readFileSync(new URL("../card-app/src/config/schema.ts", import.meta.url), "utf8");
  assert.ok(builtinCards(src).includes("card"));
  assert.throws(() => builtinCards(""), /BUILTIN_CARDS/);
});

test("SVG の外部参照と reduced-motion の漏れを見つける", () => {
  assert.deepEqual(checkSvg('<svg><rect fill="url(#a)"/></svg>', "a"), []);
  assert.match(checkSvg("<svg><style>@keyframes a{}</style></svg>", "a")[0], /動きを減らす/);
  assert.match(checkSvg('<svg><image href="https://x.example/a.png"/></svg>', "a")[0], /外部参照/);
  assert.match(checkSvg("<html></html>", "a")[0], /<svg>/);
});

test("probe はカードのエラー・SVG 以外・未取得を区別する", async () => {
  const reply = (body, init) => async () => new Response(body, init);
  const svg = { headers: { "content-type": "image/svg+xml" } };
  assert.equal(await probe("https://x.example", "card", reply("<svg></svg>", svg)), null);
  assert.equal(await probe("https://x.example", "link", reply("", { status: 404 })), "HTTP 404");
  assert.match(await probe("https://x.example", "card", reply("<html>")), /SVG ではありません/);
  assert.match(
    await probe("https://x.example", "card", reply("<svg>まだ取得していません</svg>", svg)),
    /未取得/,
  );
  assert.match(
    await probe("https://x.example", "link", async () => {
      throw new Error("timeout");
    }),
    /timeout/,
  );
});
