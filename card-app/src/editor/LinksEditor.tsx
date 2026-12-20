// リンク一覧 (ラベル・表示文字列・URL) の編集部品。名刺 (#23) とカスタムカード (#26) で共有する。
import { Button, Field } from "@utakata-ui/react";
import type { ProfileLink } from "../config/schema";
import { LIMITS } from "../config/schema";
import { FieldErrorList, ReorderControls, TextField, useListKeys } from "./fields";
import type { FieldErrors } from "./state";
import { errorsAt, moveItem, removeAt, replaceAt } from "./state";

/** 新しいリンクの既定値。ラベルは既存と重ならないものにする (重複は検証エラーになるため)。 */
export function newLink(links: ReadonlyArray<ProfileLink>): ProfileLink {
  let n = links.length + 1;
  while (links.some((l) => l.label === `Link ${n}`)) {
    n++;
  }
  return { label: `Link ${n}`, text: "example.com", url: null };
}

export type LinksEditorProps = {
  /** 検証エラーのパス (例: `$.profile.links`)。 */
  path: string;
  hint: string;
  emptyHint: string;
  links: Array<ProfileLink>;
  errors: FieldErrors;
  onChange: (next: Array<ProfileLink>) => void;
  announce: (message: string) => void;
};

export function LinksEditor({
  path,
  hint,
  emptyHint,
  links,
  errors,
  onChange,
  announce,
}: LinksEditorProps) {
  const rows = useListKeys(links.length, "link");
  const full = links.length >= LIMITS.links;
  const listErrors = errorsAt(errors, path);

  return (
    <fieldset className="editor-group">
      <legend>
        リンク{" "}
        <span className="editor-counter">
          {links.length}/{LIMITS.links}
        </span>
      </legend>
      <p className="editor-hint">{hint}</p>
      <Field.Root invalid={listErrors.length > 0}>
        <FieldErrorList errors={listErrors} />
      </Field.Root>
      {links.length === 0 ? <p className="editor-hint">{emptyHint}</p> : null}
      <ol className="editor-list">
        {links.map((link, i) => {
          const key = rows.keys[i];
          const p = `${path}[${i}]`;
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
