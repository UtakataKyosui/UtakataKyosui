// はがき型のカード (お年賀・クリスマス) の設定欄で共通の部品。
import { Field, RadioGroup, Switch } from "@utakata-ui/react";
import { useId } from "react";
import { FieldErrorList } from "./fields";

/** 項目を変えた設定。undefined にした項目は消す (既定に戻す)。空になれば設定ごと消す。 */
export function patchOptions<T extends object>(current: T | undefined, patch: T): T | undefined {
  const next: T = { ...current, ...patch };
  for (const [key, value] of Object.entries(next)) {
    if (value === undefined) {
      Reflect.deleteProperty(next, key);
    }
  }
  return Object.keys(next).length > 0 ? next : undefined;
}

export function SwitchField({
  label,
  checked,
  onChange,
}: {
  label: React.ReactNode;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <Field.Root className="editor-switch-field">
      <Field.Label className="editor-switch-label">
        <Switch.Root checked={checked} onCheckedChange={onChange}>
          <Switch.Thumb />
        </Switch.Root>
        {label}
      </Field.Label>
    </Field.Root>
  );
}

export function PaletteField<P extends string>({
  palettes,
  presets,
  value,
  errors,
  onChange,
}: {
  palettes: ReadonlyArray<P>;
  presets: Record<P, { label: string; swatch: ReadonlyArray<string> }>;
  value: P;
  errors: ReadonlyArray<string>;
  onChange: (palette: P) => void;
}) {
  const labelId = useId();
  return (
    <div className="editor-field">
      <span className="editor-field-label" id={labelId}>
        地の色
      </span>
      <RadioGroup.Root
        aria-labelledby={labelId}
        className="editor-themes"
        value={value}
        onValueChange={(v: unknown) => {
          const pal = palettes.find((x) => x === v);
          if (pal) {
            onChange(pal);
          }
        }}
      >
        {palettes.map((pal) => (
          <label key={pal} className="editor-theme">
            <RadioGroup.Item value={pal}>
              <RadioGroup.Indicator />
            </RadioGroup.Item>
            <span className="editor-theme-swatches" aria-hidden="true">
              {presets[pal].swatch.map((c) => (
                <span key={c} className="editor-postcard-swatch" style={{ background: c }} />
              ))}
            </span>
            <span className="editor-theme-text">
              <strong>{presets[pal].label}</strong>
            </span>
          </label>
        ))}
      </RadioGroup.Root>
      <FieldErrorList errors={errors} />
    </div>
  );
}
