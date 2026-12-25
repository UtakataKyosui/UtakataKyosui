// カード設定 (#20)。編集画面 (#21〜#26) から保存し、描画 (renderCardSvg) が読む。
// 既定値は設定導入前のハードコードと同じ内容で、既定値のままなら出力は 1 バイトも変わらない。
// 検証は依存を増やさない手書き。欠けた項目は既定値で埋め、未知のキーや不正な値は拒否する。

export const BUILTIN_CARDS = [
  "card",
  "stats",
  "languages",
  "streak",
  "recent",
  "observation",
] as const;
export type BuiltinCard = (typeof BUILTIN_CARDS)[number];

export const STAT_KEYS = ["stars", "commits", "prs", "issues", "contributedTo"] as const;
export type StatKey = (typeof STAT_KEYS)[number];

export const THEMES = ["night", "dawn", "mono"] as const; // 配色は config/appearance.ts の THEME_PRESETS
export const SPEEDS = ["slow", "normal", "fast"] as const;

/** "#rrggbb" (小文字・大文字どちらも可)。CSS に入るのはこの形式だけ。 */
export type HexColor = string;

export type Appearance = {
  theme: (typeof THEMES)[number];
  /** null ならテーマの既定 (ダーク #6cb6ff / ライト #0b5cad)。 */
  accent: HexColor | null;
  animation: boolean;
  /** 描画への反映は #23。 */
  speed: (typeof SPEEDS)[number];
};

export type ProfileLink = {
  /** カードに出す見出し (例: "Zenn")。 */
  label: string;
  /** カードに出す表示文字列 (例: "zenn.dev/ayaextech_fill")。 */
  text: string;
  /** 編集画面・将来の利用向けのリンク先。https のみ。 */
  url: string | null;
};

/** カスタムカードのデザイン。"note" は既定の海中メモ、"nenga" はお年賀、"xmas" はクリスマス。 */
export const CUSTOM_DESIGNS = ["note", "nenga", "xmas"] as const;
export type CustomDesign = (typeof CUSTOM_DESIGNS)[number];
/** 縦長のはがき型のデザイン (リンクを出さず、専用の管理画面がある)。 */
export type PostcardDesign = Exclude<CustomDesign, "note">;

/** お年賀デザインの地の色。shu = 朱 (既定)、kon = 紺、shiro = 白。 */
export const NENGA_PALETTES = ["shu", "kon", "shiro"] as const;
export type NengaPalette = (typeof NENGA_PALETTES)[number];

/** お年賀デザインだけの設定。省略した項目は既定 (年は自動・干支あり・飾りあり・朱)。 */
export type NengaOptions = {
  /** 年賀状の年。省略時は作った日から自動 (10 月以降は翌年)。 */
  year?: number;
  /** 干支の判子を出すか。 */
  zodiac?: boolean;
  /** 差出人の名前。省略時は @GitHub のログイン名。 */
  sender?: string;
  /** 上の英文。省略時は "HAPPY NEW YEAR <年>"。空文字なら出さない。 */
  greeting?: string;
  sun?: boolean;
  plum?: boolean;
  dust?: boolean;
  palette?: NengaPalette;
};

/** クリスマスカードの地の色。green = 緑 (既定)、red = 赤、night = 夜空。 */
export const XMAS_PALETTES = ["green", "red", "night"] as const;
export type XmasPalette = (typeof XMAS_PALETTES)[number];

/** クリスマスカードの場面。tree = ツリー (既定)、gift = プレゼント、village = 雪の村。 */
export const XMAS_SCENES = ["tree", "gift", "village"] as const;
export type XmasScene = (typeof XMAS_SCENES)[number];

/** クリスマスカードだけの設定。省略した項目は既定 (年は自動・ツリー・雪あり・緑)。 */
export type XmasOptions = {
  /** 省略時は表示した日の年 (1 月は前の年)。 */
  year?: number;
  /** 差出人の名前。省略時は @GitHub のログイン名。 */
  sender?: string;
  scene?: XmasScene;
  snow?: boolean;
  palette?: XmasPalette;
};

export type CustomCard = {
  slug: string;
  /** 省略時は "note" (デザイン導入前に保存したカードもそのまま描ける)。 */
  design?: CustomDesign;
  /** お年賀デザインの設定 (design が "nenga" のときだけ使う)。 */
  nenga?: NengaOptions;
  /** クリスマスカードの設定 (design が "xmas" のときだけ使う)。 */
  xmas?: XmasOptions;
  title: string;
  body: string;
  links: Array<ProfileLink>;
  appearance: Partial<Appearance>;
};

export type CardConfig = {
  version: 1;
  /** 全カード共通の見た目。 */
  appearance: Appearance;
  /** カードごとの上書き (指定した項目だけ共通設定を上書き)。 */
  overrides: Partial<Record<BuiltinCard, Partial<Appearance>>>;
  /** 名刺カードの文言。 */
  profile: {
    /** null なら GitHub のログイン名。 */
    name: string | null;
    title: string;
    stack: Array<string>;
    links: Array<ProfileLink>;
  };
  /** 表示項目。 */
  display: {
    stats: { items: Array<StatKey> };
    languages: { maxItems: number; exclude: Array<string> };
    /** 描画への反映は #25。 */
    streak: { showTotal: boolean };
  };
  customCards: Array<CustomCard>;
};

export const LIMITS = {
  name: 40,
  title: 60,
  stackItems: 6,
  stackItem: 24,
  links: 4,
  linkLabel: 16,
  linkText: 60,
  url: 200,
  languagesMax: 9,
  exclude: 20,
  excludeItem: 40,
  customCards: 10,
  slug: 32,
  customTitle: 60,
  customBody: 280,
  nengaSender: 40,
  nengaGreeting: 40,
  // 令和 (2019 年〜) で表記するので、それより前の年は受け付けない
  nengaYearMin: 2019,
  nengaYearMax: 2100,
  xmasSender: 40,
  xmasYearMin: 2000,
  xmasYearMax: 2100,
} as const;

export const DEFAULT_APPEARANCE: Appearance = {
  theme: "night",
  accent: null,
  animation: true,
  speed: "normal",
};

export function defaultCardConfig(): CardConfig {
  return {
    version: 1,
    appearance: { ...DEFAULT_APPEARANCE },
    overrides: {},
    profile: {
      name: null,
      title: "Web Frontend Engineer",
      stack: ["TypeScript", "Rust", "WebAssembly"],
      links: [
        {
          label: "Portfolio",
          text: "portfolio.utakata.workers.dev",
          url: "https://portfolio.utakata.workers.dev",
        },
        { label: "Zenn", text: "zenn.dev/ayaextech_fill", url: "https://zenn.dev/ayaextech_fill" },
        {
          label: "Misskey",
          text: "@UtakataKyosui@misskey.systems",
          url: "https://misskey.systems/@UtakataKyosui",
        },
      ],
    },
    display: {
      stats: { items: [...STAT_KEYS] },
      languages: { maxItems: 9, exclude: [] },
      streak: { showTotal: true },
    },
    customCards: [],
  };
}

export const DEFAULT_CARD_CONFIG: CardConfig = defaultCardConfig();

/** 共通設定にカードごとの上書きを重ねた、そのカードの見た目。 */
export function resolveAppearance(config: CardConfig, card: BuiltinCard): Appearance {
  return { ...config.appearance, ...config.overrides[card] };
}

/** カスタムカード (#26) の見た目。共通設定にそのカードの appearance を重ねる。 */
export function resolveCustomAppearance(
  config: CardConfig,
  custom: Pick<CustomCard, "appearance">,
): Appearance {
  return { ...config.appearance, ...custom.appearance };
}

// ---- 検証 ----

export type ValidationResult =
  | { ok: true; value: CardConfig }
  | { ok: false; errors: Array<string> };

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
// 制御文字 (改行・タブ含む) は 1 行の文言に不要なので拒否する
// oxlint-disable-next-line no-control-regex -- 制御文字の検出が目的
const CONTROL_RE = /[\u0000-\u001f\u007f]/;
// oxlint-disable-next-line no-control-regex -- 本文は改行 (\n) だけ許す
const CONTROL_EXCEPT_NEWLINE_RE = /[\u0000-\u0009\u000b-\u001f\u007f]/;

// oxlint-disable-next-line quality/no-unsafe-dictionary-type -- 検証前の外部入力を受ける型
type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

class Checker {
  errors: Array<string> = [];

  fail(path: string, msg: string): undefined {
    this.errors.push(`${path}: ${msg}`);
    return undefined;
  }

  obj(v: unknown, path: string, keys: ReadonlyArray<string>): Obj | undefined {
    if (!isObj(v)) {
      return this.fail(path, "must be an object");
    }
    for (const k of Object.keys(v)) {
      if (!keys.includes(k)) {
        this.fail(`${path}.${k}`, "unknown key");
      }
    }
    return v;
  }

  str(
    v: unknown,
    path: string,
    max: number,
    opts: { multiline?: boolean } = {},
  ): string | undefined {
    if (typeof v !== "string") {
      return this.fail(path, "must be a string");
    }
    if (Array.from(v).length > max) {
      return this.fail(path, `must be at most ${max} characters`);
    }
    const bad = opts.multiline ? CONTROL_EXCEPT_NEWLINE_RE : CONTROL_RE;
    if (bad.test(v)) {
      return this.fail(path, "must not contain control characters");
    }
    return v;
  }

  nonEmpty(v: unknown, path: string, max: number): string | undefined {
    const s = this.str(v, path, max);
    if (s !== undefined && s.trim() === "") {
      return this.fail(path, "must not be empty");
    }
    return s;
  }

  bool(v: unknown, path: string): boolean | undefined {
    return typeof v === "boolean" ? v : this.fail(path, "must be a boolean");
  }

  oneOf<T extends string>(v: unknown, path: string, values: ReadonlyArray<T>): T | undefined {
    const found = values.find((x) => x === v);
    return found !== undefined ? found : this.fail(path, `must be one of ${values.join(", ")}`);
  }

  arr(v: unknown, path: string, max: number): Array<unknown> | undefined {
    if (!Array.isArray(v)) {
      return this.fail(path, "must be an array");
    }
    if (v.length > max) {
      return this.fail(path, `must have at most ${max} items`);
    }
    const out: Array<unknown> = v;
    return out;
  }

  hex(v: unknown, path: string): HexColor | undefined {
    return typeof v === "string" && HEX_RE.test(v) ? v : this.fail(path, "must be a #rrggbb color");
  }

  url(v: unknown, path: string): string | undefined {
    const s = this.str(v, path, LIMITS.url);
    if (s === undefined) {
      return undefined;
    }
    let u: URL;
    try {
      u = new URL(s);
    } catch {
      return this.fail(path, "must be a valid URL");
    }
    return u.protocol === "https:" ? s : this.fail(path, "must use https");
  }
}

const APPEARANCE_KEYS = ["theme", "accent", "animation", "speed"] as const;

function appearancePartial(c: Checker, v: unknown, path: string): Partial<Appearance> {
  const o = c.obj(v, path, APPEARANCE_KEYS);
  const out: Partial<Appearance> = {};
  if (!o) {
    return out;
  }
  if (o.theme !== undefined) {
    out.theme = c.oneOf(o.theme, `${path}.theme`, THEMES);
  }
  if (o.accent !== undefined) {
    out.accent = o.accent === null ? null : c.hex(o.accent, `${path}.accent`);
  }
  if (o.animation !== undefined) {
    out.animation = c.bool(o.animation, `${path}.animation`);
  }
  if (o.speed !== undefined) {
    out.speed = c.oneOf(o.speed, `${path}.speed`, SPEEDS);
  }
  return out;
}

function links(c: Checker, v: unknown, path: string): Array<ProfileLink> {
  return (c.arr(v, path, LIMITS.links) ?? []).map((l, i) => {
    const p = `${path}[${i}]`;
    const o = c.obj(l, p, ["label", "text", "url"]) ?? {};
    return {
      label: c.nonEmpty(o.label, `${p}.label`, LIMITS.linkLabel) ?? "",
      text: c.nonEmpty(o.text, `${p}.text`, LIMITS.linkText) ?? "",
      url: o.url === null || o.url === undefined ? null : (c.url(o.url, `${p}.url`) ?? null),
    };
  });
}

const NENGA_KEYS = [
  "year",
  "zodiac",
  "sender",
  "greeting",
  "sun",
  "plum",
  "dust",
  "palette",
] as const;

/** お年賀の設定。指定のない項目は入れない (空なら nenga 自体を省く)。 */
function nengaOptions(c: Checker, v: unknown, path: string): { nenga?: NengaOptions } {
  const o = c.obj(v, path, NENGA_KEYS);
  if (!o) {
    return {};
  }
  const out: NengaOptions = {};
  if (o.year !== undefined) {
    const y = o.year;
    if (
      typeof y === "number" &&
      Number.isInteger(y) &&
      y >= LIMITS.nengaYearMin &&
      y <= LIMITS.nengaYearMax
    ) {
      out.year = y;
    } else {
      c.fail(
        `${path}.year`,
        `must be an integer from ${LIMITS.nengaYearMin} to ${LIMITS.nengaYearMax}`,
      );
    }
  }
  if (o.sender !== undefined) {
    const s = c.nonEmpty(o.sender, `${path}.sender`, LIMITS.nengaSender);
    if (s !== undefined) {
      out.sender = s;
    }
  }
  if (o.greeting !== undefined) {
    const s = c.str(o.greeting, `${path}.greeting`, LIMITS.nengaGreeting);
    if (s !== undefined) {
      out.greeting = s;
    }
  }
  for (const k of ["zodiac", "sun", "plum", "dust"] as const) {
    if (o[k] !== undefined) {
      const b = c.bool(o[k], `${path}.${k}`);
      if (b !== undefined) {
        out[k] = b;
      }
    }
  }
  if (o.palette !== undefined) {
    const pal = c.oneOf(o.palette, `${path}.palette`, NENGA_PALETTES);
    if (pal !== undefined) {
      out.palette = pal;
    }
  }
  return Object.keys(out).length > 0 ? { nenga: out } : {};
}

const XMAS_KEYS = ["year", "sender", "scene", "snow", "palette"] as const;

/** クリスマスカードの設定。指定のない項目は入れない (空なら xmas 自体を省く)。 */
function xmasOptions(c: Checker, v: unknown, path: string): { xmas?: XmasOptions } {
  const o = c.obj(v, path, XMAS_KEYS);
  if (!o) {
    return {};
  }
  const out: XmasOptions = {};
  if (o.year !== undefined) {
    const y = o.year;
    if (
      typeof y === "number" &&
      Number.isInteger(y) &&
      y >= LIMITS.xmasYearMin &&
      y <= LIMITS.xmasYearMax
    ) {
      out.year = y;
    } else {
      c.fail(
        `${path}.year`,
        `must be an integer from ${LIMITS.xmasYearMin} to ${LIMITS.xmasYearMax}`,
      );
    }
  }
  if (o.sender !== undefined) {
    const s = c.nonEmpty(o.sender, `${path}.sender`, LIMITS.xmasSender);
    if (s !== undefined) {
      out.sender = s;
    }
  }
  if (o.scene !== undefined) {
    const s = c.oneOf(o.scene, `${path}.scene`, XMAS_SCENES);
    if (s !== undefined) {
      out.scene = s;
    }
  }
  if (o.snow !== undefined) {
    const b = c.bool(o.snow, `${path}.snow`);
    if (b !== undefined) {
      out.snow = b;
    }
  }
  if (o.palette !== undefined) {
    const pal = c.oneOf(o.palette, `${path}.palette`, XMAS_PALETTES);
    if (pal !== undefined) {
      out.palette = pal;
    }
  }
  return Object.keys(out).length > 0 ? { xmas: out } : {};
}

function unique(c: Checker, values: Array<string>, path: string, ci = false): void {
  const seen = new Set<string>();
  for (const v of values) {
    const k = ci ? v.toLowerCase() : v;
    if (seen.has(k)) {
      c.fail(path, `duplicate value "${v}"`);
    }
    seen.add(k);
  }
}

/**
 * 組み込みカードを増やすと、保存済みのカスタムカードと名前が重なることがある。そのまま検証すると
 * 設定全体が不正になるので、重なったカードだけ別の名前 (recent → recent-custom) にする。
 * 保存済みの値を読むときだけ使う (新しく保存するときは、重なる名前を今までどおり拒否する)。
 */
export function renameReservedSlugs(stored: unknown): {
  value: unknown;
  renamed: Array<{ from: string; to: string }>;
} {
  const renamed: Array<{ from: string; to: string }> = [];
  if (!isObj(stored) || !Array.isArray(stored.customCards)) {
    return { value: stored, renamed };
  }
  const cards: Array<unknown> = stored.customCards;
  const reserved: ReadonlyArray<string> = BUILTIN_CARDS;
  const taken = new Set<unknown>([
    ...reserved,
    ...cards.map((card) => (isObj(card) ? card.slug : undefined)),
  ]);
  const customCards = cards.map((card) => {
    if (!isObj(card) || typeof card.slug !== "string" || !reserved.includes(card.slug)) {
      return card;
    }
    let to = `${card.slug}-custom`;
    for (let n = 2; taken.has(to); n += 1) {
      to = `${card.slug}-custom-${n}`;
    }
    taken.add(to);
    renamed.push({ from: card.slug, to });
    return { ...card, slug: to };
  });
  return renamed.length > 0
    ? { value: { ...stored, customCards }, renamed }
    : { value: stored, renamed };
}

/**
 * 未検証の値を CardConfig にする。欠けた項目は既定値で埋める (後から項目を足しても
 * 保存済みの設定が読めるように)。不正な値・未知のキーがあればエラーの一覧を返す。
 */
export function validateCardConfig(input: unknown): ValidationResult {
  const c = new Checker();
  const d = defaultCardConfig();
  const root = c.obj(input, "$", [
    "version",
    "appearance",
    "overrides",
    "profile",
    "display",
    "customCards",
  ]);
  if (!root) {
    return { ok: false, errors: c.errors };
  }
  if (root.version !== 1) {
    c.fail("$.version", "must be 1");
  }

  const appearance: Appearance = {
    ...d.appearance,
    ...(root.appearance === undefined
      ? null
      : appearancePartial(c, root.appearance, "$.appearance")),
  };

  const overrides: CardConfig["overrides"] = {};
  if (root.overrides !== undefined) {
    const o = c.obj(root.overrides, "$.overrides", BUILTIN_CARDS);
    for (const name of BUILTIN_CARDS) {
      if (o?.[name] !== undefined) {
        overrides[name] = appearancePartial(c, o[name], `$.overrides.${name}`);
      }
    }
  }

  const profile = { ...d.profile };
  if (root.profile !== undefined) {
    const p = c.obj(root.profile, "$.profile", ["name", "title", "stack", "links"]);
    if (p) {
      if (p.name !== undefined) {
        profile.name =
          p.name === null ? null : (c.nonEmpty(p.name, "$.profile.name", LIMITS.name) ?? null);
      }
      if (p.title !== undefined) {
        profile.title = c.str(p.title, "$.profile.title", LIMITS.title) ?? "";
      }
      if (p.stack !== undefined) {
        profile.stack = (c.arr(p.stack, "$.profile.stack", LIMITS.stackItems) ?? []).map(
          (s, i) => c.nonEmpty(s, `$.profile.stack[${i}]`, LIMITS.stackItem) ?? "",
        );
        unique(c, profile.stack, "$.profile.stack");
      }
      if (p.links !== undefined) {
        profile.links = links(c, p.links, "$.profile.links");
        unique(
          c,
          profile.links.map((l) => l.label),
          "$.profile.links",
        );
      }
    }
  }

  const display = structuredClone(d.display);
  if (root.display !== undefined) {
    const o = c.obj(root.display, "$.display", ["stats", "languages", "streak"]);
    if (o?.stats !== undefined) {
      const s = c.obj(o.stats, "$.display.stats", ["items"]);
      if (s?.items !== undefined) {
        display.stats.items = (c.arr(s.items, "$.display.stats.items", STAT_KEYS.length) ?? [])
          .map((k, i) => c.oneOf(k, `$.display.stats.items[${i}]`, STAT_KEYS))
          .filter((k): k is StatKey => k !== undefined);
        unique(c, display.stats.items, "$.display.stats.items");
      }
    }
    if (o?.languages !== undefined) {
      const l = c.obj(o.languages, "$.display.languages", ["maxItems", "exclude"]);
      if (l?.maxItems !== undefined) {
        const n = l.maxItems;
        if (typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= LIMITS.languagesMax) {
          display.languages.maxItems = n;
        } else {
          c.fail(
            "$.display.languages.maxItems",
            `must be an integer from 1 to ${LIMITS.languagesMax}`,
          );
        }
      }
      if (l?.exclude !== undefined) {
        display.languages.exclude = (
          c.arr(l.exclude, "$.display.languages.exclude", LIMITS.exclude) ?? []
        ).map(
          (s, i) => c.nonEmpty(s, `$.display.languages.exclude[${i}]`, LIMITS.excludeItem) ?? "",
        );
        unique(c, display.languages.exclude, "$.display.languages.exclude", true);
      }
    }
    if (o?.streak !== undefined) {
      const s = c.obj(o.streak, "$.display.streak", ["showTotal"]);
      if (s?.showTotal !== undefined) {
        display.streak.showTotal = c.bool(s.showTotal, "$.display.streak.showTotal") ?? true;
      }
    }
  }

  const customCards: Array<CustomCard> = [];
  if (root.customCards !== undefined) {
    const list = c.arr(root.customCards, "$.customCards", LIMITS.customCards) ?? [];
    list.forEach((v, i) => {
      const p = `$.customCards[${i}]`;
      const o =
        c.obj(v, p, ["slug", "design", "nenga", "xmas", "title", "body", "links", "appearance"]) ??
        {};
      const slug = c.str(o.slug, `${p}.slug`, LIMITS.slug) ?? "";
      if (!SLUG_RE.test(slug)) {
        c.fail(`${p}.slug`, "must match [a-z0-9-] (no leading/trailing hyphen)");
      } else if ((BUILTIN_CARDS as ReadonlyArray<string>).includes(slug)) {
        c.fail(`${p}.slug`, "is reserved");
      }
      const design =
        o.design === undefined ? undefined : c.oneOf(o.design, `${p}.design`, CUSTOM_DESIGNS);
      customCards.push({
        slug,
        ...(design === undefined || design === "note" ? null : { design }),
        ...(o.nenga === undefined ? null : nengaOptions(c, o.nenga, `${p}.nenga`)),
        ...(o.xmas === undefined ? null : xmasOptions(c, o.xmas, `${p}.xmas`)),
        title: c.nonEmpty(o.title, `${p}.title`, LIMITS.customTitle) ?? "",
        body:
          o.body === undefined
            ? ""
            : (c.str(o.body, `${p}.body`, LIMITS.customBody, { multiline: true }) ?? ""),
        links: o.links === undefined ? [] : links(c, o.links, `${p}.links`),
        appearance:
          o.appearance === undefined ? {} : appearancePartial(c, o.appearance, `${p}.appearance`),
      });
    });
    unique(
      c,
      customCards.map((x) => x.slug),
      "$.customCards.slug",
    );
  }

  if (c.errors.length > 0) {
    return { ok: false, errors: c.errors };
  }
  return { ok: true, value: { version: 1, appearance, overrides, profile, display, customCards } };
}
