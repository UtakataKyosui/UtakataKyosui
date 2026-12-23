// クリスマスカードだけの設定 (場面・雪・地の色・年・差出人) の編集欄。
import { Field, Input, RadioGroup } from "@utakata-ui/react";
import { useId } from "react";
import type { CustomCard, XmasOptions } from "../config/schema";
import { LIMITS, XMAS_PALETTES, XMAS_SCENES } from "../config/schema";
import { XMAS_PALETTE_PRESETS, XMAS_SCENE_LABELS, xmasYear } from "../designs/xmas";
import { FieldErrorList, TextField } from "./fields";
import { PaletteField, SwitchField, patchOptions } from "./PostcardFields";
import type { FieldErrors } from "./state";
import { errorsAt } from "./state";

export function XmasFields({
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
  onChange: (xmas: XmasOptions | undefined) => void;
}) {
  const x = card.xmas ?? {};
  const set = (patch: XmasOptions) => onChange(patchOptions(card.xmas, patch));
  const autoYear = xmasYear();
  const sceneLabelId = useId();
  const yearErrors = errorsAt(errors, `${path}.year`);

  return (
    <fieldset className="editor-group">
      <legend>クリスマスの設定</legend>
      <Field.Root className="editor-field" invalid={yearErrors.length > 0}>
        <Field.Label>年</Field.Label>
        <Input
          type="number"
          min={LIMITS.xmasYearMin}
          max={LIMITS.xmasYearMax}
          value={x.year === undefined ? "" : String(x.year)}
          placeholder={`${autoYear} (自動)`}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
            const v = e.currentTarget.value.trim();
            set({ year: v === "" ? undefined : Number(v) });
          }}
        />
        <Field.Description>
          空なら自動 (表示した日の年。1 月は前の年) です。残しておくカードは年を入れてください。
        </Field.Description>
        <FieldErrorList errors={yearErrors} />
      </Field.Root>
      <TextField
        label="差出人の名前"
        value={x.sender ?? ""}
        max={LIMITS.xmasSender}
        placeholder={`@${login}`}
        errors={errorsAt(errors, `${path}.sender`)}
        description="フッターの左に出ます。空なら GitHub のログイン名です。"
        onChange={(v) => set({ sender: v.trim() === "" ? undefined : v })}
      />
      <div className="editor-field">
        <span className="editor-field-label" id={sceneLabelId}>
          場面
        </span>
        <RadioGroup.Root
          aria-labelledby={sceneLabelId}
          className="editor-themes"
          value={x.scene ?? "tree"}
          onValueChange={(v: unknown) => {
            const scene = XMAS_SCENES.find((s) => s === v);
            if (scene) {
              set({ scene: scene === "tree" ? undefined : scene });
            }
          }}
        >
          {XMAS_SCENES.map((scene) => (
            <label key={scene} className="editor-theme">
              <RadioGroup.Item value={scene}>
                <RadioGroup.Indicator />
              </RadioGroup.Item>
              <span className="editor-theme-text">
                <strong>{XMAS_SCENE_LABELS[scene].label}</strong>
                <span>{XMAS_SCENE_LABELS[scene].description}</span>
              </span>
            </label>
          ))}
        </RadioGroup.Root>
        <FieldErrorList errors={errorsAt(errors, `${path}.scene`)} />
      </div>
      <SwitchField
        label="雪を降らせる"
        checked={x.snow ?? true}
        onChange={(on) => set({ snow: on ? undefined : false })}
      />
      <PaletteField
        palettes={XMAS_PALETTES}
        presets={XMAS_PALETTE_PRESETS}
        value={x.palette ?? "green"}
        errors={errorsAt(errors, `${path}.palette`)}
        onChange={(pal) => set({ palette: pal === "green" ? undefined : pal })}
      />
    </fieldset>
  );
}
