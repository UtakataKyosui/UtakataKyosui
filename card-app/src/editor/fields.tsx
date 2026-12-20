// 編集フォームで使い回す部品 (#23 で作成。#24〜#26 のセクションでも使う)。
// どれも Utakata-UI の Field / Input / Button の薄い組み合わせで、見た目は Utakata-UI に任せる。
//
// - TextField: ラベル・文字数カウンタ・説明・検証エラー付きの 1 行入力
// - FieldErrorList: 検証エラー (英語のメッセージは日本語にする) の表示
// - ReorderControls: 一覧の 1 行に付ける「上へ / 下へ / 削除」ボタン (キーボードで操作でき、移動後もフォーカスが追う)
// - useListKeys: 並べ替え・削除しても行の React key が変わらないようにする
// - LiveMessage: 並べ替えなどの結果をスクリーンリーダーに伝える
import { Button, Field, Input } from "@utakata-ui/react";
import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { charCount } from "./state";

/** 検証メッセージ (schema.ts の英語) を画面用の日本語にする。知らない形はそのまま。 */
export function jaMessage(message: string): string {
  const rules: Array<[RegExp, (m: RegExpExecArray) => string]> = [
    [/^must be at most (\d+) characters$/, (m) => `${m[1]} 文字以内にしてください`],
    [/^must have at most (\d+) items$/, (m) => `${m[1]} 個までです`],
    [/^must not be empty$/, () => "空にはできません"],
    [/^must not contain control characters$/, () => "改行などの制御文字は使えません"],
    [/^must be a valid URL$/, () => "URL の形になっていません"],
    [/^must use https$/, () => "https:// で始まる URL にしてください"],
    [/^duplicate value "(.*)"$/s, (m) => `「${m[1]}」が重複しています`],
    [/^must be a string$/, () => "文字列にしてください"],
  ];
  for (const [re, f] of rules) {
    const m = re.exec(message);
    if (m) {
      return f(m);
    }
  }
  return message;
}

export function FieldErrorList({ errors }: { errors: ReadonlyArray<string> }) {
  if (errors.length === 0) {
    return null;
  }
  return (
    <>
      {errors.map((e) => (
        <Field.Error key={e} match>
          {jaMessage(e)}
        </Field.Error>
      ))}
    </>
  );
}

export type TextFieldProps = {
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  /** 上限文字数。カウンタを出し、超えたら赤くする (入力自体は止めない: 貼り付けてから削れるように)。 */
  max?: number;
  errors?: ReadonlyArray<string>;
  description?: ReactNode;
  placeholder?: string;
  disabled?: boolean;
  type?: "text" | "url";
  /** 視覚的なラベルを隠す (一覧の行内など、見出しが近くにある場合)。読み上げには残る。 */
  hideLabel?: boolean;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  inputRef?: React.Ref<HTMLInputElement>;
  className?: string;
};

export function TextField({
  label,
  value,
  onChange,
  max,
  errors = [],
  description,
  placeholder,
  disabled,
  type = "text",
  hideLabel,
  onKeyDown,
  inputRef,
  className,
}: TextFieldProps) {
  const count = charCount(value);
  const over = max !== undefined && count > max;
  const counter =
    max === undefined ? null : (
      <span
        className={over ? "editor-counter editor-counter-over" : "editor-counter"}
        aria-hidden="true"
      >
        {count}/{max}
      </span>
    );
  const input = (
    <Input
      ref={inputRef}
      type={type}
      value={value}
      placeholder={placeholder}
      spellCheck={false}
      onChange={(e) => onChange(e.currentTarget.value)}
      onKeyDown={onKeyDown}
    />
  );
  return (
    <Field.Root
      className={className ? `editor-field ${className}` : "editor-field"}
      invalid={errors.length > 0 || over}
      disabled={disabled}
    >
      {hideLabel ? <Field.Label className="editor-sr-only">{label}</Field.Label> : null}
      <div className={hideLabel ? "editor-field-inline" : "editor-field-head"}>
        {hideLabel ? null : <Field.Label>{label}</Field.Label>}
        {hideLabel ? input : null}
        {counter}
      </div>
      {hideLabel ? null : input}
      {description ? <Field.Description>{description}</Field.Description> : null}
      {over && errors.length === 0 ? (
        <Field.Error match>{`${max} 文字以内にしてください (今 ${count} 文字)`}</Field.Error>
      ) : null}
      <FieldErrorList errors={errors} />
    </Field.Root>
  );
}

/**
 * 一覧の行に安定した key を振る。並べ替え・削除・追加のたびに同じ操作を keys にも行う。
 * (値を key にすると入力中に行が作り直されてフォーカスが外れ、index を key にすると並べ替えで
 * 入力欄の状態がずれるため。)
 */
let keySeq = 0;

export function useListKeys(length: number, prefix: string) {
  const make = useCallback(() => `${prefix}-${keySeq++}`, [prefix]);
  const [keys, setKeys] = useState<Array<string>>(() => Array.from({ length }, make));
  // 外 (破棄・既定値に戻す・JSON 編集) で長さが変わったら作り直す
  let current = keys;
  if (keys.length !== length) {
    current = Array.from({ length }, make);
    setKeys(current);
  }
  return {
    keys: current,
    move: (from: number, to: number) =>
      setKeys((k) => {
        const next = [...k];
        const [x] = next.splice(from, 1);
        next.splice(to, 0, x);
        return next;
      }),
    remove: (index: number) => setKeys((k) => k.filter((_, i) => i !== index)),
    add: () => setKeys((k) => [...k, make()]),
  };
}

export type ReorderControlsProps = {
  index: number;
  length: number;
  /** 読み上げ用の行の名前 (例: "スタック「Rust」")。 */
  itemLabel: string;
  onMove: (delta: -1 | 1) => void;
  /** 省略すると削除ボタンを出さない (並べ替えだけの一覧)。 */
  onRemove?: () => void;
};

/** 移動・削除ボタン。移動後は同じ行の (押せる方の) 移動ボタンにフォーカスを残す。 */
export function ReorderControls({
  index,
  length,
  itemLabel,
  onMove,
  onRemove,
}: ReorderControlsProps) {
  // 押した移動ボタン。移動が反映された (index が変わった) 後の effect でフォーカスを戻す
  const pendingRef = useRef<-1 | 1 | null>(null);
  const up = useRef<HTMLButtonElement>(null);
  const down = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const pending = pendingRef.current;
    if (pending === null) {
      return;
    }
    pendingRef.current = null;
    const first = pending === -1 ? up.current : down.current;
    const other = pending === -1 ? down.current : up.current;
    (first && !first.disabled ? first : other)?.focus();
  }, [index]);
  const move = (delta: -1 | 1) => {
    pendingRef.current = delta;
    onMove(delta);
  };
  return (
    <div className="editor-row-actions">
      <Button
        ref={up}
        size="sm"
        variant="ghost"
        aria-label={`${itemLabel}を上へ`}
        disabled={index === 0}
        onClick={() => move(-1)}
      >
        ↑
      </Button>
      <Button
        ref={down}
        size="sm"
        variant="ghost"
        aria-label={`${itemLabel}を下へ`}
        disabled={index === length - 1}
        onClick={() => move(1)}
      >
        ↓
      </Button>
      {onRemove ? (
        <Button size="sm" variant="ghost" aria-label={`${itemLabel}を削除`} onClick={onRemove}>
          ✕
        </Button>
      ) : null}
    </div>
  );
}

/** 画面には出さず、変化をスクリーンリーダーに読み上げさせる。 */
export function LiveMessage({ message }: { message: string }) {
  return (
    <div className="editor-sr-only" role="status" aria-live="polite">
      {message}
    </div>
  );
}
