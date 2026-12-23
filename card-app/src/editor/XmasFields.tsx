// クリスマスカードだけの設定 (年・差出人・上の英文・飾り・地の色) の編集欄。
import { Field, Input } from "@utakata-ui/react";
import type { CustomCard, XmasOptions } from "../config/schema";
import { LIMITS, XMAS_PALETTES } from "../config/schema";
import { XMAS_PALETTE_PRESETS, xmasGreeting, xmasYear } from "../designs/xmas";
import { FieldErrorList, TextField } from "./fields";
import { PaletteField, SwitchField, patchOptions } from "./PostcardFields";
import type { FieldErrors } from "./state";
import { errorsAt } from "./state";

const DECORATIONS = [
  { key: "tree", label: "ツリーを出す" },
  { key: "lights", label: "電飾を出す" },
  { key: "snow", label: "雪を降らせる" },
] as const;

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
  const defaultGreeting = xmasGreeting(x.year ?? autoYear);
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
      <TextField
        label="上の英文"
        value={x.greeting ?? defaultGreeting}
        max={LIMITS.xmasGreeting}
        errors={errorsAt(errors, `${path}.greeting`)}
        description="空にすると出しません。"
        onChange={(v) => set({ greeting: v === defaultGreeting ? undefined : v })}
      />
      {DECORATIONS.map((d) => (
        <SwitchField
          key={d.key}
          label={d.label}
          checked={x[d.key] ?? true}
          onChange={(on) => set({ [d.key]: on ? undefined : false })}
        />
      ))}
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
