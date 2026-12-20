// #23 名刺カードの文言 (名前・肩書き・主要スタック・リンク) を編集するセクション。
import { Badge, Button, Field, Switch } from "@utakata-ui/react";
import { useState } from "react";
import type { CardConfig, ProfileLink } from "../../config/schema";
import { LIMITS } from "../../config/schema";
import { FieldErrorList, LiveMessage, ReorderControls, TextField, useListKeys } from "../fields";
import type { EditorSection, SectionProps } from "../sections";
import { charCount, errorsAt, moveItem, removeAt, replaceAt } from "../state";

type Profile = CardConfig["profile"];

/** 追加しようとしているスタック名の問題点。追加してよければ null。 */
export function stackAddProblem(stack: ReadonlyArray<string>, value: string): string | null {
  const v = value.trim();
  if (v === "") {
    return "";
  }
  if (stack.length >= LIMITS.stackItems) {
    return `スタックは ${LIMITS.stackItems} 個までです`;
  }
  if (charCount(v) > LIMITS.stackItem) {
    return `${LIMITS.stackItem} 文字以内にしてください`;
  }
  if (stack.includes(v)) {
    return `「${v}」はもうあります`;
  }
  return null;
}

/** 新しいリンクの既定値。ラベルは既存と重ならないものにする (重複は検証エラーになるため)。 */
export function newLink(links: ReadonlyArray<ProfileLink>): ProfileLink {
  let n = links.length + 1;
  while (links.some((l) => l.label === `Link ${n}`)) {
    n++;
  }
  return { label: `Link ${n}`, text: "example.com", url: null };
}

function ProfileEditor({ config, onChange, errors }: SectionProps) {
  const profile = config.profile;
  const set = (patch: Partial<Profile>) =>
    onChange({ ...config, profile: { ...profile, ...patch } });
  const [live, setLive] = useState("");

  // 「ログイン名を使う」を切り替えても、打っていた名前を覚えておく
  const [lastName, setLastName] = useState(profile.name ?? "");
  const useLogin = profile.name === null;

  return (
    <div className="editor-stack">
      <LiveMessage message={live} />

      <fieldset className="editor-group">
        <legend>名前と肩書き</legend>
        <Field.Root className="editor-switch-field">
          <Field.Label className="editor-switch-label">
            <Switch.Root
              checked={useLogin}
              onCheckedChange={(checked) => set({ name: checked ? null : lastName })}
            >
              <Switch.Thumb />
            </Switch.Root>
            GitHub のログイン名を名前に使う
          </Field.Label>
        </Field.Root>
        {useLogin ? null : (
          <TextField
            label="名前"
            value={profile.name ?? ""}
            max={LIMITS.name}
            errors={errorsAt(errors, "$.profile.name")}
            description="長い名前は文字を小さくして 1 行に収めます。それでも入らない分は … で省略されます。"
            onChange={(v) => {
              setLastName(v);
              set({ name: v });
            }}
          />
        )}
        <TextField
          label="肩書き"
          value={profile.title}
          max={LIMITS.title}
          errors={errorsAt(errors, "$.profile.title")}
          description="空にすると肩書きの行を出しません。"
          onChange={(v) => set({ title: v })}
        />
      </fieldset>

      <StackEditor
        stack={profile.stack}
        errors={errors}
        onChange={(stack) => set({ stack })}
        announce={setLive}
      />

      <LinksEditor
        links={profile.links}
        errors={errors}
        onChange={(links) => set({ links })}
        announce={setLive}
      />
    </div>
  );
}

type ListEditorProps<T> = {
  errors: SectionProps["errors"];
  onChange: (next: Array<T>) => void;
  announce: (message: string) => void;
};

function StackEditor({
  stack,
  errors,
  onChange,
  announce,
}: ListEditorProps<string> & { stack: Array<string> }) {
  const rows = useListKeys(stack.length, "stack");
  const [draft, setDraft] = useState("");
  const problem = stackAddProblem(stack, draft);
  const full = stack.length >= LIMITS.stackItems;

  const add = () => {
    if (problem !== null) {
      return;
    }
    const v = draft.trim();
    rows.add();
    onChange([...stack, v]);
    setDraft("");
    announce(`スタック「${v}」を追加しました`);
  };

  return (
    <fieldset className="editor-group">
      <legend>
        主要スタック{" "}
        <span className="editor-counter">
          {stack.length}/{LIMITS.stackItems}
        </span>
      </legend>
      <p className="editor-hint">
        カードにはバッジとして 1 行で並びます。多いと小さく、長いと … で省略されます。
      </p>
      <Field.Root invalid={errorsAt(errors, "$.profile.stack").length > 0}>
        <FieldErrorList errors={errorsAt(errors, "$.profile.stack")} />
      </Field.Root>
      {stack.length === 0 ? <p className="editor-hint">まだありません。</p> : null}
      <ol className="editor-list">
        {stack.map((item, i) => {
          const key = rows.keys[i];
          const name = `スタック ${i + 1}「${item}」`;
          return (
            <li key={key} className="editor-row">
              <Badge variant="outline" className="editor-row-index" aria-hidden="true">
                {i + 1}
              </Badge>
              <TextField
                className="editor-row-main"
                label={`スタック ${i + 1}`}
                hideLabel
                value={item}
                max={LIMITS.stackItem}
                errors={errorsAt(errors, `$.profile.stack[${i}]`)}
                onChange={(v) => onChange(replaceAt(stack, i, v))}
              />
              <ReorderControls
                index={i}
                length={stack.length}
                itemLabel={name}
                onMove={(d) => {
                  rows.move(i, i + d);
                  onChange(moveItem(stack, i, d));
                  announce(`「${item}」を ${i + d + 1} 番目に移動しました`);
                }}
                onRemove={() => {
                  rows.remove(i);
                  onChange(removeAt(stack, i));
                  announce(`「${item}」を削除しました`);
                }}
              />
            </li>
          );
        })}
      </ol>
      <div className="editor-add">
        <TextField
          className="editor-row-main"
          label="追加するスタック"
          value={draft}
          max={LIMITS.stackItem}
          placeholder={full ? `${LIMITS.stackItems} 個まで追加済み` : "例: React"}
          disabled={full}
          description={problem ? problem : "Enter でも追加できます。"}
          onChange={setDraft}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              add();
            }
          }}
        />
        <Button size="sm" variant="outline" disabled={problem !== null} onClick={add}>
          追加
        </Button>
      </div>
    </fieldset>
  );
}

function LinksEditor({
  links,
  errors,
  onChange,
  announce,
}: ListEditorProps<ProfileLink> & { links: Array<ProfileLink> }) {
  const rows = useListKeys(links.length, "link");
  const full = links.length >= LIMITS.links;
  const listErrors = errorsAt(errors, "$.profile.links");

  return (
    <fieldset className="editor-group">
      <legend>
        リンク{" "}
        <span className="editor-counter">
          {links.length}/{LIMITS.links}
        </span>
      </legend>
      <p className="editor-hint">
        カード下部に「ラベル 表示文字列」の形で並びます。URL は控え (カードには出ません)。
      </p>
      <Field.Root invalid={listErrors.length > 0}>
        <FieldErrorList errors={listErrors} />
      </Field.Root>
      {links.length === 0 ? (
        <p className="editor-hint">リンクがないと、カードの区切り線から下を出しません。</p>
      ) : null}
      <ol className="editor-list">
        {links.map((link, i) => {
          const key = rows.keys[i];
          const p = `$.profile.links[${i}]`;
          const update = (patch: Partial<ProfileLink>) =>
            onChange(replaceAt(links, i, { ...link, ...patch }));
          const name = `リンク ${i + 1}「${link.label}」`;
          return (
            <li key={key} className="editor-link">
              <div className="editor-link-head">
                <span className="editor-link-title">リンク {i + 1}</span>
                <ReorderControls
                  index={i}
                  length={links.length}
                  itemLabel={name}
                  onMove={(d) => {
                    rows.move(i, i + d);
                    onChange(moveItem(links, i, d));
                    announce(`「${link.label}」を ${i + d + 1} 番目に移動しました`);
                  }}
                  onRemove={() => {
                    rows.remove(i);
                    onChange(removeAt(links, i));
                    announce(`「${link.label}」を削除しました`);
                  }}
                />
              </div>
              <div className="editor-link-fields">
                <TextField
                  label={
                    <>
                      <span className="editor-sr-only">リンク {i + 1} の</span>
                      ラベル
                    </>
                  }
                  value={link.label}
                  max={LIMITS.linkLabel}
                  placeholder="Zenn"
                  errors={errorsAt(errors, `${p}.label`)}
                  onChange={(v) => update({ label: v })}
                />
                <TextField
                  label={
                    <>
                      <span className="editor-sr-only">リンク {i + 1} の</span>
                      表示文字列
                    </>
                  }
                  value={link.text}
                  max={LIMITS.linkText}
                  placeholder="zenn.dev/your_name"
                  errors={errorsAt(errors, `${p}.text`)}
                  onChange={(v) => update({ text: v })}
                />
                <TextField
                  className="editor-link-url"
                  label={
                    <>
                      <span className="editor-sr-only">リンク {i + 1} の</span>
                      URL (任意)
                    </>
                  }
                  type="url"
                  value={link.url ?? ""}
                  max={LIMITS.url}
                  placeholder="https://"
                  errors={[...errorsAt(errors, `${p}.url`), ...errorsAt(errors, p)]}
                  onChange={(v) => update({ url: v.trim() === "" ? null : v })}
                />
              </div>
            </li>
          );
        })}
      </ol>
      <div>
        <Button
          size="sm"
          variant="outline"
          disabled={full}
          onClick={() => {
            const link = newLink(links);
            rows.add();
            onChange([...links, link]);
            announce(`リンク「${link.label}」を追加しました`);
          }}
        >
          {full ? `リンクは ${LIMITS.links} 個まで` : "リンクを追加"}
        </Button>
      </div>
    </fieldset>
  );
}

export const profileSection: EditorSection = {
  id: "profile",
  label: "名刺の文言",
  errorPaths: ["$.profile"],
  appliesTo: (card) => card.kind === "builtin" && card.name === "card",
  Component: ProfileEditor,
};
