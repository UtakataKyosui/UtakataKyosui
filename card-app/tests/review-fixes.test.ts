import { describe, expect, it } from "vite-plus/test";
import { defaultCardConfig } from "../src/config/schema";
import { parseRawConfig } from "../src/editor/sections/RawJsonSection";
import { draftAfterSave } from "../src/editor/state";

describe("parseRawConfig", () => {
  it("fills omitted fields with defaults", () => {
    const result = parseRawConfig('{"version":1}');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual(defaultCardConfig());
      expect(Array.isArray(result.value.customCards)).toBe(true);
    }
  });

  it("returns validation errors without a config for wrongly typed fields", () => {
    const result = parseRawConfig('{"version":1,"customCards":"x"}');
    expect(result.ok).toBe(false);
    expect("errors" in result && result.errors.length > 0).toBe(true);
  });

  it("reports unreadable JSON and non-object roots", () => {
    expect(parseRawConfig("{").ok).toBe(false);
    const arr = parseRawConfig("[]");
    expect("parseError" in arr).toBe(true);
  });
});

describe("draftAfterSave", () => {
  it("replaces the draft with the saved config when nothing changed meanwhile", () => {
    const submitted = defaultCardConfig();
    const saved = defaultCardConfig();
    expect(draftAfterSave(submitted, submitted, saved)).toBe(saved);
  });

  it("keeps edits made while the save was pending", () => {
    const submitted = defaultCardConfig();
    const edited = { ...submitted, profile: { ...submitted.profile, title: "edited" } };
    expect(draftAfterSave(edited, submitted, defaultCardConfig())).toBe(edited);
  });
});
