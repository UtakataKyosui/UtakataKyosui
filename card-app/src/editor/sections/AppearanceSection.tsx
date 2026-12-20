// #24 カードの見た目 (テーマ・アクセント色・アニメーション・速さ) を編集するセクション。
// 全カード共通の設定と、選んでいるカードだけの上書きを切り替えて編集する。
import { Button, Field, Input, RadioGroup, Switch, ToggleGroup } from "@utakata-ui/react";
import { useId, useState } from "react";
import { THEME_PRESETS } from "../../config/appearance";
import type { Appearance, CardConfig } from "../../config/schema";
import { SPEEDS, THEMES } from "../../config/schema";
import { FieldErrorList } from "../fields";
import type { EditorCard, EditorSection, SectionProps } from "../sections";
import { errorsAt } from "../state";

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

const isTheme = (v: unknown): v is Appearance["theme"] => THEMES.some((t) => t === v);
const isSpeed = (v: unknown): v is Appearance["speed"] => SPEEDS.some((t) => t === v);

export const SPEED_LABELS: Record<Appearance["speed"], string> = {
  slow: "遅い",
  normal: "標準",
  fast: "速い",
};

const CARD_LABELS: Record<string, string> = {
  card: "名刺",
  stats: "統計",
  languages: "言語",
  streak: "ストリーク",
};

/** 編集している設定の場所。共通 / 組み込みカードの上書き / カスタムカード。 */
export type AppearanceTarget =
  | { kind: "global" }
  | { kind: "override"; card: Extract<EditorCard, { kind: "builtin" }>["name"] }
  | { kind: "custom"; index: number };

export function targetPath(t: AppearanceTarget): string {
  switch (t.kind) {
    case "global":
      return "$.appearance";
    case "override":
      return `$.overrides.${t.card}`;
    case "custom":
      return `$.customCards[${t.index}].appearance`;
  }
}

/** その場所に保存されている (部分的な) 見た目。 */
export function readTarget(config: CardConfig, t: AppearanceTarget): Partial<Appearance> {
  switch (t.kind) {
    case "global":
      return config.appearance;
    case "override":
      return config.overrides[t.card] ?? {};
    case "custom":
      return config.customCards[t.index]?.appearance ?? {};
  }
}

/** 共通設定に、その場所の上書きを重ねた実際の見た目。 */
export function effectiveAppearance(config: CardConfig, t: AppearanceTarget): Appearance {
  return t.kind === "global"
    ? config.appearance
    : { ...config.appearance, ...readTarget(config, t) };
}

/** その場所の見た目に patch を重ねた新しい config。共通設定は常に全項目を持つ。 */
export function patchTarget(
  config: CardConfig,
  t: AppearanceTarget,
  patch: Partial<Appearance>,
): CardConfig {
  switch (t.kind) {
    case "global":
      return { ...config, appearance: { ...config.appearance, ...patch } };
    case "override":
      return {
        ...config,
        overrides: { ...config.overrides, [t.card]: { ...config.overrides[t.card], ...patch } },
      };
    case "custom":
      return {
        ...config,
        customCards: config.customCards.map((c, i) =>
          i === t.index ? { ...c, appearance: { ...c.appearance, ...patch } } : c,
        ),
      };
  }
}

/** 上書きをやめる (共通設定に従わせる)。 */
export function clearTarget(config: CardConfig, t: AppearanceTarget): CardConfig {
  switch (t.kind) {
    case "global":
      return config;
    case "override": {
      const { [t.card]: _removed, ...rest } = config.overrides;
      return { ...config, overrides: rest };
    }
    case "custom":
      return {
        ...config,
        customCards: config.customCards.map((c, i) =>
          i === t.index ? { ...c, appearance: {} } : c,
        ),
      };
  }
}

/** sRGB の相対輝度 (WCAG 2.x)。 */
function luminance(hex: string): number {
  const ch = [1, 3, 5].map((i) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** 2 色のコントラスト比 (1〜21)。 */
export function contrastRatio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** アクセント色がライト / ダークの背景で見えにくいときの注意。問題なければ null。 */
export function accentWarning(accent: string, theme: Appearance["theme"]): string | null {
  const { swatch } = THEME_PRESETS[theme];
  const low: Array<string> = [];
  if (contrastRatio(accent, swatch.dark[0]) < 3) {
    low.push("ダーク");
  }
  if (contrastRatio(accent, swatch.light[0]) < 3) {
    low.push("ライト");
  }
  return low.length === 0
    ? null
    : `${low.join("・")}の背景とのコントラストが低く、見えにくいかもしれません (3:1 未満)`;
}

function Swatch({ colors }: { colors: [string, string, string] }) {
  return (
    <span className="editor-swatch" style={{ background: colors[0] }} aria-hidden="true">
      <span style={{ background: colors[1] }} />
      <span style={{ background: colors[2] }} />
    </span>
  );
}

function AccentField({
  value,
  theme,
  errors,
  onChange,
}: {
  value: string | null;
  theme: Appearance["theme"];
  errors: ReadonlyArray<string>;
  onChange: (accent: string | null) => void;
}) {
  const id = useId();
  const themeAccent = THEME_PRESETS[theme].swatch.dark[2];
  // 入力途中 (まだ #rrggbb になっていない) の文字だけを手元に持つ。正しい値は config に入れる
  const [pending, setPending] = useState<string | null>(null);
  const text = pending ?? value ?? "";
  const typed = text.trim();
  const bad = typed !== "" && !HEX_RE.test(typed);
  const warning = value ? accentWarning(value, theme) : null;

  return (
    <Field.Root className="editor-field" invalid={bad || errors.length > 0}>
      <Field.Label>アクセント色</Field.Label>
      <div className="editor-accent-row">
        <input
          id={`${id}-picker`}
          type="color"
          className="editor-color"
          aria-label="アクセント色を選ぶ"
          value={(value ?? themeAccent).toLowerCase()}
          onChange={(e) => {
            setPending(null);
            onChange(e.currentTarget.value.toLowerCase());
          }}
        />
        <Input
          className="editor-hex"
          value={text}
          placeholder={themeAccent}
          aria-label="アクセント色 (#rrggbb)"
          spellCheck={false}
          maxLength={7}
          onChange={(e) => {
            const v = e.currentTarget.value;
            const t = v.trim();
            if (t === "") {
              setPending(null);
              onChange(null);
            } else if (HEX_RE.test(t)) {
              setPending(null);
              onChange(t.toLowerCase());
            } else {
              setPending(v);
            }
          }}
        />
        <Button
          variant="outline"
          size="sm"
          disabled={value === null}
          onClick={() => onChange(null)}
        >
          テーマ既定に戻す
        </Button>
      </div>
      <Field.Description>
        {value === null
          ? "テーマの色を使っています (ライト / ダークで自動で切り替わります)。"
          : "ライト / ダークの両方でこの色を使います。"}
      </Field.Description>
      {bad ? <Field.Error match>#rrggbb の形 (例: #58a6ff) で入力してください</Field.Error> : null}
      <FieldErrorList errors={errors} />
      {warning ? <p className="editor-warning">{warning}</p> : null}
    </Field.Root>
  );
}

function AppearanceFields({
  config,
  target,
  errors,
  onChange,
}: {
  config: CardConfig;
  target: AppearanceTarget;
  errors: SectionProps["errors"];
  onChange: (next: CardConfig) => void;
}) {
  const a = effectiveAppearance(config, target);
  const base = targetPath(target);
  const set = (patch: Partial<Appearance>) => onChange(patchTarget(config, target, patch));
  const themeLabelId = useId();
  const speedLabelId = useId();

  return (
    <>
      <div className="editor-field">
        <span className="editor-field-label" id={themeLabelId}>
          テーマ
        </span>
        <RadioGroup.Root
          aria-labelledby={themeLabelId}
          className="editor-themes"
          value={a.theme}
          onValueChange={(v) => {
            if (isTheme(v)) {
              set({ theme: v });
            }
          }}
        >
          {THEMES.map((t) => {
            const p = THEME_PRESETS[t];
            return (
              <label key={t} className="editor-theme">
                <RadioGroup.Item value={t}>
                  <RadioGroup.Indicator />
                </RadioGroup.Item>
                <span className="editor-theme-swatches">
                  <Swatch colors={p.swatch.dark} />
                  <Swatch colors={p.swatch.light} />
                </span>
                <span className="editor-theme-text">
                  <strong>{p.label}</strong>
                  <span>{p.description}</span>
                </span>
              </label>
            );
          })}
        </RadioGroup.Root>
        <FieldErrorList errors={errorsAt(errors, `${base}.theme`)} />
      </div>

      <AccentField
        value={a.accent}
        theme={a.theme}
        errors={errorsAt(errors, `${base}.accent`)}
        onChange={(accent) => set({ accent })}
      />

      <Field.Root className="editor-switch-field">
        <Field.Label className="editor-switch-label">
          <Switch.Root checked={a.animation} onCheckedChange={(on) => set({ animation: on })}>
            <Switch.Thumb />
          </Switch.Root>
          アニメーションする
        </Field.Label>
        <Field.Description>
          閲覧者が「視差効果を減らす」を選んでいるときは、この設定に関係なく止まります。
        </Field.Description>
      </Field.Root>

      <div className="editor-field">
        <span className="editor-field-label" id={speedLabelId}>
          アニメーションの速さ
        </span>
        <ToggleGroup.Root
          aria-labelledby={speedLabelId}
          className="editor-segmented"
          value={[a.speed]}
          disabled={!a.animation}
          onValueChange={(v: Array<string>) => {
            const next = v[0];
            if (isSpeed(next)) {
              set({ speed: next });
            }
          }}
        >
          {SPEEDS.map((s) => (
            <ToggleGroup.Item key={s} value={s} variant="outline" size="sm">
              {SPEED_LABELS[s]}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
        <FieldErrorList errors={errorsAt(errors, `${base}.speed`)} />
      </div>
    </>
  );
}

function AppearanceEditorBody({ config, onChange, errors, card }: SectionProps) {
  const customIndex =
    card.kind === "custom" ? config.customCards.findIndex((c) => c.slug === card.slug) : -1;
  const own: AppearanceTarget | null =
    card.kind === "builtin"
      ? { kind: "override", card: card.name }
      : customIndex >= 0
        ? { kind: "custom", index: customIndex }
        : null;
  const ownHasValues =
    own !== null &&
    (own.kind === "override"
      ? config.overrides[own.card] !== undefined
      : Object.keys(readTarget(config, own)).length > 0);
  // カスタムカードは「空の上書き」を保存できない ({} と同じ) ので、スイッチの状態を手元で持つ
  const [customOn, setCustomOn] = useState(ownHasValues);
  const overriding = own !== null && (own.kind === "override" ? ownHasValues : customOn);
  const cardLabel = card.kind === "builtin" ? CARD_LABELS[card.name] : card.slug;

  return (
    <div className="editor-stack">
      {own ? (
        <fieldset className="editor-group">
          <legend>このカードだけ上書き</legend>
          <Field.Root className="editor-switch-field">
            <Field.Label className="editor-switch-label">
              <Switch.Root
                checked={overriding}
                onCheckedChange={(on) => {
                  if (own.kind === "custom") {
                    setCustomOn(on);
                  }
                  onChange(on ? patchTarget(config, own, {}) : clearTarget(config, own));
                }}
              >
                <Switch.Thumb />
              </Switch.Root>
              「{cardLabel}」カードだけ見た目を変える
            </Field.Label>
            <Field.Description>
              {overriding
                ? "下で変えた項目だけがこのカードに保存されます。オフにすると共通の設定に戻ります。"
                : "オフのときは、下の「全カード共通」の設定がこのカードにも使われます。"}
            </Field.Description>
          </Field.Root>
          {overriding ? (
            <AppearanceFields config={config} target={own} errors={errors} onChange={onChange} />
          ) : null}
        </fieldset>
      ) : null}

      <fieldset className="editor-group">
        <legend>全カード共通</legend>
        {overriding ? (
          <p className="editor-hint">「{cardLabel}」カードは上の上書きが優先されます。</p>
        ) : null}
        <AppearanceFields
          config={config}
          target={{ kind: "global" }}
          errors={errors}
          onChange={onChange}
        />
      </fieldset>
    </div>
  );
}

function AppearanceEditor(props: SectionProps) {
  // カードを切り替えたら手元の状態 (スイッチ・入力途中の色) を作り直す
  const key = props.card.kind === "builtin" ? `b:${props.card.name}` : `c:${props.card.slug}`;
  return <AppearanceEditorBody key={key} {...props} />;
}

export const appearanceSection: EditorSection = {
  id: "appearance",
  label: "見た目",
  errorPaths: ["$.appearance", "$.overrides"],
  Component: AppearanceEditor,
};
