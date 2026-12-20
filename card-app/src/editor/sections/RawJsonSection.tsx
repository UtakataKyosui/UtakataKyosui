// 生 JSON で設定全体を編集するセクション。専用フォーム (#23〜#26) が無い項目の逃げ道。
import { Alert, Button, Field, Textarea } from "@utakata-ui/react";
import { useState } from "react";
import type { CardConfig } from "../../config/schema";
import type { EditorSection, SectionProps } from "../sections";

const pretty = (c: CardConfig) => JSON.stringify(c, null, 2);

function sameJson(text: string, config: CardConfig): boolean {
  try {
    return JSON.stringify(JSON.parse(text)) === JSON.stringify(config);
  } catch {
    return false;
  }
}

function RawJsonEditor({ config, onChange, errors }: SectionProps) {
  const [text, setText] = useState(() => pretty(config));
  const [parseError, setParseError] = useState<string | null>(null);

  // 他のセクション・破棄・既定値で config が変わったら、テキストも合わせる
  // (自分の入力が元なら内容は同じなので、打ちかけの整形は崩さない)。
  const [synced, setSynced] = useState(config);
  if (synced !== config) {
    setSynced(config);
    if (!sameJson(text, config)) {
      setText(pretty(config));
    }
    setParseError(null);
  }

  const commit = (value: string) => {
    setText(value);
    let parsed: unknown;
    try {
      parsed = JSON.parse(value);
    } catch (error) {
      setParseError(error instanceof Error ? error.message : String(error));
      return;
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      setParseError("トップレベルはオブジェクトにしてください");
      return;
    }
    setParseError(null);
    // 形の検証は EditorApp がまとめて行い、エラーを下に出す
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 検証前の下書き。EditorApp が validateCardConfig にかけてエラーを出す
    onChange(parsed as CardConfig);
  };

  const all = [...errors].flatMap(([path, msgs]) => msgs.map((m) => `${path}: ${m}`));

  return (
    <div className="editor-stack">
      <Field.Root invalid={parseError !== null || all.length > 0}>
        <Field.Label>設定 JSON (config:v1)</Field.Label>
        <Textarea
          className="editor-json"
          rows={22}
          spellCheck={false}
          value={text}
          onChange={(e) => commit(e.currentTarget.value)}
        />
        <Field.Description>
          すべての項目をここで直接編集できます。専用フォームのある項目はそちらが便利です。
        </Field.Description>
      </Field.Root>
      {parseError ? (
        <Alert.Root variant="destructive" role="alert">
          <Alert.Title>JSON として読めません</Alert.Title>
          <Alert.Description>{parseError}</Alert.Description>
        </Alert.Root>
      ) : null}
      {all.length > 0 ? (
        <ul className="editor-errors" aria-label="検証エラー">
          {all.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      ) : null}
      <div>
        <Button size="sm" variant="ghost" onClick={() => setText(pretty(config))}>
          整形する
        </Button>
      </div>
    </div>
  );
}

export const rawJsonSection: EditorSection = {
  id: "json",
  label: "JSON (上級)",
  errorPaths: ["$"],
  Component: RawJsonEditor,
};
