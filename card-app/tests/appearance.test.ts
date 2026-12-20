import { describe, expect, it } from "vite-plus/test";
import { CARD_NAMES, renderCardSvg } from "../src/cards";
import {
  SPEED_FACTOR,
  THEME_PRESETS,
  appearanceCss,
  scaleAnimationTimes,
} from "../src/config/appearance";
import type { CardConfig } from "../src/config/schema";
import {
  DEFAULT_APPEARANCE,
  THEMES,
  defaultCardConfig,
  resolveAppearance,
  resolveCustomAppearance,
  validateCardConfig,
} from "../src/config/schema";
import { CARD_DATA_FIXTURE } from "../src/data/fixture";
import { forceColorScheme } from "../src/render/svg";
import {
  accentWarning,
  clearTarget,
  contrastRatio,
  effectiveAppearance,
  patchTarget,
} from "../src/editor/sections/AppearanceSection";

const VAR_NAMES = [
  "--sky-1",
  "--sky-2",
  "--neb-1",
  "--neb-2",
  "--fg",
  "--muted",
  "--accent",
  "--star",
  "--line",
  "--ring",
  "--chip",
];

function config(patch: (c: CardConfig) => void): CardConfig {
  const c = defaultCardConfig();
  patch(c);
  return c;
}

describe("scaleAnimationTimes", () => {
  it("returns the input unchanged at 1x", () => {
    const css = ".a{animation:x .6s ease-out both;animation-delay:var(--delay,0s)}";
    expect(scaleAnimationTimes(css, 1)).toBe(css);
  });

  it("scales literal durations / delays and wraps variables in calc()", () => {
    const css =
      ".a{animation:x .6s ease-out both;animation-delay:var(--delay,0s)}.b{animation:y 7s ease-in-out 1.2s infinite}.c{animation-duration:120ms}";
    expect(scaleAnimationTimes(css, 2)).toBe(
      ".a{animation:x 1.2s ease-out both;animation-delay:calc(var(--delay,0s)*2)}.b{animation:y 14s ease-in-out 2.4s infinite}.c{animation-duration:240ms}",
    );
  });

  it("leaves cubic-bezier, keyframe names, transitions and animation:none alone", () => {
    const css =
      ".a{animation:ui-grow .9s cubic-bezier(.2,.8,.2,1) both;transition:color .2s}@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}";
    expect(scaleAnimationTimes(css, 0.5)).toBe(
      ".a{animation:ui-grow 0.45s cubic-bezier(.2,.8,.2,1) both;transition:color .2s}@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}",
    );
  });

  it("star twinkles (var duration in the shorthand) are scaled too", () => {
    expect(scaleAnimationTimes(".s{animation:t var(--d) ease-in-out infinite}", 1.6)).toBe(
      ".s{animation:t calc(var(--d)*1.6) ease-in-out infinite}",
    );
  });
});

describe("speed in rendered cards", () => {
  it.each(CARD_NAMES)("%s: slow / fast change every timing, normal is identical", (name) => {
    const base = renderCardSvg(name, CARD_DATA_FIXTURE);
    const withSpeed = (speed: CardConfig["appearance"]["speed"]) =>
      renderCardSvg(
        name,
        CARD_DATA_FIXTURE,
        config((c) => {
          c.appearance.speed = speed;
        }),
      );
    expect(withSpeed("normal")).toBe(base);
    const slow = withSpeed("slow");
    const fast = withSpeed("fast");
    expect(slow).not.toBe(base);
    expect(fast).not.toBe(base);
    expect(slow).toContain(`*${SPEED_FACTOR.slow})`);
    expect(fast).toContain(`*${SPEED_FACTOR.fast})`);
    // reduced-motion の扱いは変わらない
    const rm =
      "@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}";
    expect(base).toContain(rm);
    expect(slow).toContain(rm);
    expect(fast).toContain(rm);
  });

  it("only the overridden card gets the override speed", () => {
    const c = config((x) => {
      x.overrides.stats = { speed: "fast" };
    });
    expect(renderCardSvg("stats", CARD_DATA_FIXTURE, c)).not.toBe(
      renderCardSvg("stats", CARD_DATA_FIXTURE),
    );
    expect(renderCardSvg("card", CARD_DATA_FIXTURE, c)).toBe(
      renderCardSvg("card", CARD_DATA_FIXTURE),
    );
  });
});

describe("theme presets", () => {
  it("every theme in the schema has a preset with full dark + light palettes", () => {
    for (const t of THEMES) {
      const p = THEME_PRESETS[t];
      for (const v of VAR_NAMES) {
        expect(p.dark, `${t} dark ${v}`).toContain(`${v}:`);
        expect(p.light, `${t} light ${v}`).toContain(`${v}:`);
      }
    }
  });

  it("night adds no CSS; other presets add dark + light rules for the scope", () => {
    expect(appearanceCss("biz", DEFAULT_APPEARANCE)).toBe("");
    const css = appearanceCss("biz", { ...DEFAULT_APPEARANCE, theme: "dawn" });
    expect(css).toBe(
      `.biz{${THEME_PRESETS.dawn.dark}}\n@media (prefers-color-scheme:light){.biz{${THEME_PRESETS.dawn.light}}}\n`,
    );
  });

  it("accent override comes after the theme palette so it wins in both schemes", () => {
    const css = appearanceCss("st", { ...DEFAULT_APPEARANCE, theme: "mono", accent: "#ff8800" });
    expect(css.indexOf(".st{--accent:#ff8800}")).toBeGreaterThan(css.indexOf("@media"));
  });

  it("text stays readable: fg and muted contrast ≥ 4.5 on both backgrounds", () => {
    for (const t of THEMES) {
      const { swatch } = THEME_PRESETS[t];
      for (const [bg, fg] of [swatch.dark, swatch.light]) {
        expect(contrastRatio(fg, bg), `${t} ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
      for (const scheme of ["dark", "light"] as const) {
        const vars = THEME_PRESETS[t][scheme];
        const get = (n: string) => new RegExp(`${n}:(#[0-9a-f]{6})`).exec(vars)?.[1] ?? "";
        expect(
          contrastRatio(get("--muted"), get("--sky-1")),
          `${t} ${scheme}`,
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          contrastRatio(get("--muted"), get("--sky-2")),
          `${t} ${scheme}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it.each(CARD_NAMES)("%s renders each preset", (name) => {
    for (const t of THEMES) {
      const svg = renderCardSvg(
        name,
        CARD_DATA_FIXTURE,
        config((c) => {
          c.appearance.theme = t;
        }),
      );
      if (t !== "night") {
        expect(svg).toContain(THEME_PRESETS[t].light);
      }
    }
  });
});

describe("validator", () => {
  it("accepts the new presets everywhere appearance is allowed", () => {
    const v = validateCardConfig({
      version: 1,
      appearance: { theme: "dawn", speed: "slow" },
      overrides: { streak: { theme: "mono", speed: "fast", animation: false } },
      customCards: [{ slug: "hello", title: "Hi", appearance: { theme: "mono" } }],
    });
    expect(v.ok).toBe(true);
    if (v.ok) {
      expect(v.value.appearance.theme).toBe("dawn");
      expect(v.value.overrides.streak).toEqual({ theme: "mono", speed: "fast", animation: false });
    }
  });

  it.each([
    [{ appearance: { theme: "day" } }, "$.appearance.theme"],
    [{ appearance: { speed: "turbo" } }, "$.appearance.speed"],
    [{ overrides: { card: { accent: "#12345" } } }, "$.overrides.card.accent"],
    [{ overrides: { card: { animation: "yes" } } }, "$.overrides.card.animation"],
  ])("rejects %j", (patch, path) => {
    const v = validateCardConfig({ version: 1, ...patch });
    expect(v.ok).toBe(false);
    expect(!v.ok && v.errors.some((e) => e.startsWith(path))).toBe(true);
  });
});

describe("override resolution", () => {
  it("override fields win, the rest comes from the shared settings", () => {
    const c = config((x) => {
      x.appearance = { theme: "dawn", accent: "#112233", animation: true, speed: "slow" };
      x.overrides.languages = { accent: null, speed: "fast" };
    });
    expect(resolveAppearance(c, "languages")).toEqual({
      theme: "dawn",
      accent: null,
      animation: true,
      speed: "fast",
    });
    expect(resolveAppearance(c, "card")).toEqual(c.appearance);
    expect(resolveCustomAppearance(c, { appearance: { theme: "mono" } }).theme).toBe("mono");
  });

  it("editor helpers write to the selected target and clear it", () => {
    const c = defaultCardConfig();
    const t = { kind: "override", card: "stats" } as const;
    const on = patchTarget(c, t, {});
    expect(on.overrides.stats).toEqual({});
    const fast = patchTarget(on, t, { speed: "fast" });
    expect(fast.overrides.stats).toEqual({ speed: "fast" });
    expect(fast.appearance).toEqual(c.appearance);
    expect(effectiveAppearance(fast, t).speed).toBe("fast");
    expect(effectiveAppearance(fast, t).theme).toBe("night");
    expect(clearTarget(fast, t).overrides).toEqual({});
    const g = patchTarget(c, { kind: "global" }, { theme: "mono" });
    expect(g.appearance.theme).toBe("mono");
    expect(validateCardConfig(fast).ok).toBe(true);
  });

  it("accentWarning flags colors that vanish on a background", () => {
    expect(accentWarning("#8250df", "night")).toBeNull();
    expect(accentWarning("#58a6ff", "night")).toContain("ライト");
    expect(accentWarning("#ffffff", "night")).toContain("ライト");
    expect(accentWarning("#000000", "night")).toContain("ダーク");
  });
});

describe("forceColorScheme", () => {
  const svg = renderCardSvg(
    "card",
    CARD_DATA_FIXTURE,
    config((c) => {
      c.appearance.theme = "dawn";
    }),
  );
  it("pins light or dark regardless of the viewer setting", () => {
    const light = forceColorScheme(svg, "light");
    const dark = forceColorScheme(svg, "dark");
    expect(light).not.toContain("prefers-color-scheme");
    expect(dark).not.toContain("prefers-color-scheme");
    expect(light).toContain(`@media all{.biz{${THEME_PRESETS.dawn.light}}}`);
    expect(dark).toContain(`@media not all{.biz{${THEME_PRESETS.dawn.light}}}`);
  });
});
