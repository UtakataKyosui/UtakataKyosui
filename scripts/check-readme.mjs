#!/usr/bin/env node
// プロフィール README の回帰チェック。依存パッケージなし (Node.js 22 以上)。
//
//   node scripts/check-readme.mjs          リポジトリの中だけで分かることを調べる (CI で実行)
//   node scripts/check-readme.mjs --live   加えて、外部のリンクと画像が開けるかを調べる (手で実行)
//
// --live の失敗は、相手側の一時的な障害やアクセス制限でも起きるので警告にとどめる。
// ただし card-app のカードは自分のサービスなので、開けなければエラーにする。
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const CARD_ORIGIN = "https://card-app.utakata.workers.dev";

/** この順に並んでいるべき見出し (docs/profile-design.md)。季節の展示は外してよい。 */
export const SECTIONS = [
  { heading: "代表作 / Featured Creations" },
  { heading: "現在の活動 / Current Signals" },
  { heading: "技術と知見 / Toolkit & Knowledge" },
  { heading: "開発の観測記録 / Observation Log" },
  { heading: "季節の展示 / Seasonal Dock", optional: true },
];

/** 画像が 1 枚も出なくても残るべきリンク。 */
export const REQUIRED_LINKS = [
  "https://portfolio.utakata.workers.dev/",
  "https://zenn.dev/ayaextech_fill",
  "https://github.com/UtakataKyosui?tab=repositories",
  "https://github.com/UtakataKyosui/Utakata-UI",
  "https://misskey.systems/@UtakataKyosui",
  "https://ofuse.me/o?uid=89996",
];

const attr = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? null;

/** Markdown と HTML の両方から、画像とリンクを取り出す。 */
export function extract(source) {
  const md = source.replaceAll(/<!--[\s\S]*?-->/g, "");
  const images = [];
  const links = [];
  for (const [tag] of md.matchAll(/<img\b[^>]*>/g)) {
    images.push({ src: attr(tag, "src") ?? "", alt: attr(tag, "alt"), tag });
  }
  for (const m of md.matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)) {
    images.push({ src: m[2], alt: m[1], tag: m[0] });
  }
  for (const [tag] of md.matchAll(/<a\b[^>]*>/g)) {
    links.push(attr(tag, "href") ?? "");
  }
  // 画像を先に取り除くと、画像を囲むリンク [![alt](src)](href) も普通のリンクとして拾える
  for (const m of md
    .replaceAll(/!\[[^\]]*\]\([^)\s]+\)/g, "image")
    .matchAll(/\[[^\]]+\]\(([^)\s]+)\)/g)) {
    links.push(m[1]);
  }
  const headings = [...md.matchAll(/^(#{1,6}) +(.+?) *$/gm)].map((m) => ({
    level: m[1].length,
    text: m[2],
  }));
  return { images, links, headings };
}

/** カードアプリの組み込みカードの名前 (card-app/src/config/schema.ts の BUILTIN_CARDS)。 */
export function builtinCards(schemaSource) {
  const body = /export const BUILTIN_CARDS = \[([^\]]*)\]/.exec(schemaSource)?.[1];
  if (!body) {
    throw new Error("BUILTIN_CARDS が見つかりません (card-app/src/config/schema.ts)");
  }
  return [...body.matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]);
}

/**
 * README を調べて問題の一覧を返す (空なら合格)。
 * `exists(path)` はリポジトリのルートからの相対パスがあるか、`cards` は組み込みカードの名前。
 */
export function checkReadme(md, { exists, cards }) {
  const problems = [];
  const { images, links, headings } = extract(md);

  const h2 = headings.filter((h) => h.level === 2).map((h) => h.text);
  const expected = SECTIONS.filter((s) => !s.optional || h2.includes(s.heading)).map(
    (s) => s.heading,
  );
  if (h2.join("\n") !== expected.join("\n")) {
    problems.push(`見出しの並びが違います: ${h2.join(" → ")}（正: ${expected.join(" → ")}）`);
  }

  for (const url of REQUIRED_LINKS) {
    if (!links.includes(url)) {
      problems.push(`必要なリンクがありません: ${url}`);
    }
  }

  for (const { src, alt, tag } of images) {
    if (alt === null) {
      problems.push(`alt がありません: ${tag}`);
    } else if (alt === "" && !src.startsWith("./assets/")) {
      problems.push(`alt が空です (空にしてよいのは assets/ の装飾だけ): ${src}`);
    }
    if (tag.startsWith("<img") && !/\swidth="[^"]+"/.test(tag)) {
      problems.push(`width がありません (height だけだと狭い画面で縦横比が崩れます): ${src}`);
    }
    if (src.startsWith(`${CARD_ORIGIN}/`)) {
      const name = /^\/cards\/([a-z0-9-]+)\.svg(?:\?v=[\w-]+)?$/.exec(
        src.slice(CARD_ORIGIN.length),
      )?.[1];
      if (!name || !(cards.includes(name) || /^(?:xmas|nenga)-\d{4}$/.test(name))) {
        problems.push(`card-app に無いカードです: ${src}`);
      }
    }
  }

  for (const url of [...links, ...images.map((i) => i.src)]) {
    if (/^https:\/\//.test(url)) {
      continue;
    }
    if (/^[a-z][\w+.-]*:/i.test(url) || url.startsWith("//")) {
      problems.push(`https 以外の URL です: ${url}`);
    } else if (!url.startsWith("#") && !exists(url.replace(/[?#].*$/, ""))) {
      problems.push(`リポジトリに無いファイルです: ${url}`);
    }
  }
  return problems;
}

/** README で使う自前の SVG (assets/) を調べる。 */
export function checkSvg(svg, name) {
  const problems = [];
  if (!/^\s*(?:<\?xml[^>]*\?>\s*)?<svg\b[\s\S]*<\/svg>\s*$/.test(svg)) {
    problems.push(`${name}: <svg> で始まり </svg> で終わっていません`);
  }
  if (/<script\b|@import|(?:href|src)="(?!#)|url\((?!#)/.test(svg)) {
    problems.push(`${name}: <img> では読み込まれない外部参照かスクリプトがあります`);
  }
  if (/@keyframes/.test(svg) && !/prefers-reduced-motion:\s*reduce/.test(svg)) {
    problems.push(`${name}: 動きを減らす設定 (prefers-reduced-motion) に対応していません`);
  }
  return problems;
}

/** 外部の URL を開いてみる。`kind` が "card" ならカードとして正しい応答かも調べる。 */
export async function probe(url, kind, fetchImpl = fetch) {
  try {
    const res = await fetchImpl(url, {
      headers: { "User-Agent": "profile-readme-check" },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      return `HTTP ${res.status}`;
    }
    if (kind === "card") {
      const type = res.headers.get("content-type") ?? "";
      const body = await res.text();
      if (!type.includes("image/svg+xml") || !body.trimStart().startsWith("<svg")) {
        return `SVG ではありません (${type})`;
      }
      if (/まだ取得していません|Awaiting first sync/.test(body)) {
        return "データが未取得です (プレースホルダーが表示されています)";
      }
    }
    return null;
  } catch (error) {
    return String(error);
  }
}

async function main() {
  const md = readFileSync(join(ROOT, "README.md"), "utf8");
  const cards = builtinCards(readFileSync(join(ROOT, "card-app/src/config/schema.ts"), "utf8"));
  const problems = checkReadme(md, { exists: (p) => existsSync(join(ROOT, p)), cards });
  for (const name of ["assets/header.svg", "assets/wave.svg"]) {
    problems.push(...checkSvg(readFileSync(join(ROOT, name), "utf8"), name));
  }

  if (process.argv.includes("--live")) {
    const { images, links } = extract(md);
    const urls = [...new Set([...links, ...images.map((i) => i.src)])].filter((u) =>
      u.startsWith("https://"),
    );
    await Promise.all(
      urls.map(async (url) => {
        const isCard = url.startsWith(`${CARD_ORIGIN}/cards/`);
        const failure = await probe(url, isCard ? "card" : "link");
        if (failure && isCard) {
          problems.push(`${url}: ${failure}`);
        } else if (failure) {
          console.warn(`警告: ${url}: ${failure}`);
        }
      }),
    );
    console.log(`外部の URL ${urls.length} 件を調べました`);
  }

  if (problems.length > 0) {
    console.error(problems.map((p) => `✗ ${p}`).join("\n"));
    process.exitCode = 1;
  } else {
    console.log("README のチェックに合格しました");
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
