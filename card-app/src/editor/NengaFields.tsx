// お年賀デザインだけの設定 (年・干支・差出人・上の英文・飾り・地の色) の編集欄。
import { Field, Input, RadioGroup, Switch } from "@utakata-ui/react";
import { useId } from "react";
import type { CustomCard, NengaOptions } from "../config/schema";
import { LIMITS, NENGA_PALETTES } from "../config/schema";
import { NENGA_PALETTE_PRESETS, nengaYear, reiwaLabel, zodiacOf } from "../designs/nenga";
import { FieldErrorList, TextField } from "./fields";
import type { FieldErrors } from "./state";
import { errorsAt } from "./state";

/** 項目を変えた設定。undefined にした項目は消す (既定に戻す)。空になれば nenga ごと消す。 */
export function patchNenga(
  current: NengaOptions | undefined,
  patch: NengaOptions,
): NengaOptions | undefined {
  const merged: NengaOptions = { ...current, ...patch };
  const next = Object.fromEntries(
    Object.entries(merged).filter(([, v]) => v !== undefined),
  ) satisfies Partial<NengaOptions>;
  return Object.keys(next).length > 0 ? next : undefined;
}

const DECORATIONS = [
  { key: "sun", label: "朝日を出す" },
  { key: "plum", label: "梅の花を出す" },
  { key: "dust", label: "金の粉を出す" },
] as const;

export function NengaFields({
  card,
  path,
  errors,
  login,
  onChange,
}: {
  card: CustomCard;
  path: string;
  errors: FieldErrors;
  login: string;
  onChange: (nenga: NengaOptions | undefined) => void;
}) {
  const n = card.nenga ?? {};
  const set = (patch: NengaOptions) => onChange(patchNenga(card.nenga, patch));
  const autoYear = nengaYear();
  const year = n.year ?? autoYear;
  const yearErrors = errorsAt(errors, `${path}.year`);
  const paletteLabelId = useId();

  return (
    <fieldset className="editor-group">
      <legend>お年賀の設定</legend>

      <Field.Root className="editor-field" invalid={yearErrors.length > 0}>
        <Field.Label>年</Field.Label>
        <Input
          type="number"
          min={LIMITS.nengaYearMin}
          max={LIMITS.nengaYearMax}
          value={n.year === undefined ? "" : String(n.year)}
          placeholder={`${autoYear} (自動)`}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            const v = e.currentTarget.value.trim();
            set({ year: v === "" ? undefined : Number(v) });
          }}
        />
        <Field.Description>
          空なら自動 (10 月以降は翌年)。今は {year} 年 ({reiwaLabel(year)}・{zodiacOf(year)} 年)
          です。本文の「令和○年」は自分で書き換えてください。
        </Field.Description>
        <FieldErrorList errors={yearErrors} />
      </Field.Root>

      <Field.Root className="editor-switch-field">
        <Field.Label className="editor-switch-label">
          <Switch.Root
            checked={n.zodiac ?? true}
            onCheckedChange={(on) => set({ zodiac: on ? undefined : false })}
          >
            <Switch.Thumb />
          </Switch.Root>
          干支 ({zodiacOf(year)}) の判子を出す
        </Field.Label>
      </Field.Root>

      <TextField
        label="差出人の名前"
        value={n.sender ?? ""}
        max={LIMITS.nengaSender}
        placeholder={`@${login}`}
        errors={errorsAt(errors, `${path}.sender`)}
        description="フッターの左に出ます。空なら GitHub のログイン名です。"
        onChange={(v) => set({ sender: v.trim() === "" ? undefined : v })}
      />

      <TextField
        label="上の英文"
        value={n.greeting ?? `HAPPY NEW YEAR ${year}`}
        max={LIMITS.nengaGreeting}
        errors={errorsAt(errors, `${path}.greeting`)}
        description="空にすると出しません。"
        onChange={(v) => set({ greeting: v === `HAPPY NEW YEAR ${year}` ? undefined : v })}
      />

      {DECORATIONS.map((d) => (
        <Field.Root key={d.key} className="editor-switch-field">
          <Field.Label className="editor-switch-label">
            <Switch.Root
              checked={n[d.key] ?? true}
              onCheckedChange={(on) => set({ [d.key]: on ? undefined : false })}
            >
              <Switch.Thumb />
            </Switch.Root>
            {d.label}
          </Field.Label>
        </Field.Root>
      ))}

      <div className="editor-field">
        <span className="editor-field-label" id={paletteLabelId}>
          地の色
        </span>
        <RadioGroup.Root
          aria-labelledby={paletteLabelId}
          className="editor-themes"
          value={n.palette ?? "shu"}
          onValueChange={(v: unknown) => {
            const pal = NENGA_PALETTES.find((x) => x === v);
            if (pal) {
              set({ palette: pal === "shu" ? undefined : pal });
            }
          }}
        >
          {NENGA_PALETTES.map((pal) => {
            const p = NENGA_PALETTE_PRESETS[pal];
            return (
              <label key={pal} className="editor-theme">
                <RadioGroup.Item value={pal}>
                  <RadioGroup.Indicator />
                </RadioGroup.Item>
                <span className="editor-theme-swatches" aria-hidden="true">
                  {p.swatch.map((c) => (
                    <span key={c} className="editor-nenga-swatch" style={{ background: c }} />
                  ))}
                </span>
                <span className="editor-theme-text">
                  <strong>{p.label}</strong>
                </span>
              </label>
            );
          })}
        </RadioGroup.Root>
        <FieldErrorList errors={errorsAt(errors, `${path}.palette`)} />
      </div>
    </fieldset>
  );
}
