import { describe, expect, it } from "vite-plus/test";
import { defaultCardConfig, validateCardConfig } from "../src/config/schema";
import { errorsAt, errorsUnder, groupErrors, isDirty } from "../src/editor/state";
import { EDITOR_SECTIONS, sectionsFor } from "../src/editor/sections";

describe("groupErrors", () => {
  it("maps validator errors to their paths", () => {
    const d = defaultCardConfig();
    const links = d.profile.links.map((l, i) => (i === 1 ? { ...l, url: "ftp://x" } : l));
    const bad = { ...d, extra: true, profile: { ...d.profile, title: 1, links } };
    const r = validateCardConfig(bad);
    expect(r.ok).toBe(false);
    const e = groupErrors(r.ok ? [] : r.errors);
    expect(errorsAt(e, "$.profile.title")).toEqual(["must be a string"]);
    expect(errorsAt(e, "$.profile.links[1].url")).toEqual(["must use https"]);
    expect(errorsAt(e, "$.extra")).toEqual(["unknown key"]);
    expect(errorsUnder(e, "$.profile").map((x) => x.path)).toEqual([
      "$.profile.title",
      "$.profile.links[1].url",
    ]);
    expect(errorsUnder(e, "$.profile.links")).toHaveLength(1);
    expect(errorsUnder(e, "$.prof")).toHaveLength(0);
    expect(errorsUnder(e, "$")).toHaveLength(3);
  });

  it("puts non-path errors on $ and keeps colons in messages", () => {
    const e = groupErrors(["body: invalid JSON", "$.a: x: y", "$.a: z"]);
    expect(errorsAt(e, "$")).toEqual(["body: invalid JSON"]);
    expect(errorsAt(e, "$.a")).toEqual(["x: y", "z"]);
  });
});

describe("isDirty", () => {
  it("ignores key order and detects value changes", () => {
    const a = defaultCardConfig();
    const { customCards, ...rest } = a;
    const reordered = { customCards, ...rest };
    expect(isDirty(a, reordered)).toBe(false);
    const b = defaultCardConfig();
    b.profile.stack = [...b.profile.stack].reverse();
    expect(isDirty(a, b)).toBe(true);
    const c = defaultCardConfig();
    c.appearance.accent = "#ff0000";
    expect(isDirty(a, c)).toBe(true);
  });
});

describe("sections", () => {
  it("has the JSON fallback and filters by appliesTo", () => {
    expect(EDITOR_SECTIONS.map((s) => s.id)).toContain("json");
    const only = { ...EDITOR_SECTIONS[0], id: "x", appliesTo: () => false };
    expect(sectionsFor({ kind: "builtin", name: "card" }, [only])).toEqual([]);
  });
});
