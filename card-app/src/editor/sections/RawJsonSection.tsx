// 生 JSON で設定全体を編集するセクション。専用フォーム (#23〜#26) が無い項目の逃げ道。
import { Alert, Button, Field, Textarea } from "@utakata-ui/react";
import { useState } from "react";
import { validateCardConfig } from "../../config/schema";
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

export type RawConfigResult =
  | { ok: true; value: CardConfig }
  | { ok: false; parseError: string }
  | { ok: false; errors: Array<string> };

/** 入力された JSON を読み、検証して既定値で補った設定を返す。 */
export function parseRawConfig(text: string): RawConfigResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return { ok: false, parseError: error instanceof Error ? error.message : String(error) };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, parseError: "トップレベルはオブジェクトにしてください" };
  }
  const result = validateCardConfig(parsed);
  return result.ok ? { ok: true, value: result.value } : { ok: false, errors: result.errors };
}

function RawJsonEditor({ config, onChange, errors }: SectionProps) {
  const [text, setText] = useState(() => pretty(config));
  const [parseError, setParseError] = useState<string | null>(null);
  const [localErrors, setLocalErrors] = useState<Array<string>>([]);
  const [emitted, setEmitted] = useState<CardConfig | null>(null);

  // 他のセクション・破棄・既定値で config が変わったら、テキストも合わせる
  // (自分の入力が元なら、打ちかけのテキストは崩さない)。
  const [synced, setSynced] = useState(config);
  if (synced !== config) {
    setSynced(config);
    if (config !== emitted && !sameJson(text, config)) {
      setText(pretty(config));
      setLocalErrors([]);
    }
    setParseError(null);
  }

  const commit = (value: string) => {
    setText(value);
    // 読めない・検証に通らない JSON は共有の下書きに入れず、このセクションの中だけでエラーを出す
    const result = parseRawConfig(value);
    if (!result.ok) {
      if ("parseError" in result) {
        setParseError(result.parseError);
      } else {
        setParseError(null);
        setLocalErrors(result.errors);
      }
      return;
    }
    setParseError(null);
    setLocalErrors([]);
    setEmitted(result.value);
    onChange(result.value);
  };

  const all =
    localErrors.length > 0
      ? localErrors
      : [...errors].flatMap(([path, msgs]) => msgs.map((m) => `${path}: ${m}`));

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
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setText(pretty(config));
            setLocalErrors([]);
          }}
        >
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
