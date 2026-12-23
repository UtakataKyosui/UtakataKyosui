// #26 自由なテキストとリンクのカード: タイトル・本文・リンク・slug (URL)・削除・README 用タグ。
import { Alert, Button, Field, Input, RadioGroup, Textarea } from "@utakata-ui/react";
import { useId, useState } from "react";
import { CUSTOM_DESIGNS, LIMITS } from "../../config/schema";
import {
  DESIGN_LABELS,
  removeCustomCard,
  readmeImgTag,
  slugProblem,
  updateCustomCard,
} from "../custom";
import { FieldErrorList, LiveMessage, TextField } from "../fields";
import { LinksEditor } from "../LinksEditor";
import { NengaFields } from "../NengaFields";
import { XmasFields } from "../XmasFields";
import type { EditorSection, SectionProps } from "../sections";
import { charCount, errorsAt } from "../state";

function CustomCardEditor({ config, onChange, errors, card, selectCard, login }: SectionProps) {
  const index =
    card.kind === "custom" ? config.customCards.findIndex((c) => c.slug === card.slug) : -1;
  const custom = index >= 0 ? config.customCards[index] : null;
  const [live, setLive] = useState("");
  const [slugDraft, setSlugDraft] = useState(custom?.slug ?? "");
  const [copied, setCopied] = useState(false);
  const designLabelId = useId();
  if (!custom) {
    return <p className="editor-hint">カードが見つかりません。</p>;
  }
  const p = `$.customCards[${index}]`;
  const set = (patch: Parameters<typeof updateCustomCard>[2]) =>
    onChange(updateCustomCard(config, index, patch));
  const bodyCount = charCount(custom.body);
  const bodyOver = bodyCount > LIMITS.customBody;
  const slugChanged = slugDraft !== custom.slug;
  const problem = slugChanged ? slugProblem(config.customCards, index, slugDraft) : null;
  const origin = typeof location === "undefined" ? "" : location.origin;
  const tag = readmeImgTag(origin, custom);

  const renameSlug = () => {
    if (!slugChanged || problem !== null) {
      return;
    }
    onChange(updateCustomCard(config, index, { slug: slugDraft }));
    selectCard?.({ kind: "custom", slug: slugDraft });
    setLive(`URL を ${slugDraft}.svg に変えました`);
  };

  const remove = () => {
    if (
      !confirm(
        `カード「${custom.title}」を削除します。保存すると ${custom.slug}.svg は 404 になります。よろしいですか？`,
      )
    ) {
      return;
    }
    onChange(removeCustomCard(config, index));
    selectCard?.({ kind: "builtin", name: "card" });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(tag);
      setCopied(true);
      setLive("README 用のタグをコピーしました");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setLive("コピーできませんでした。タグを選択してコピーしてください");
    }
  };

  return (
    <div className="editor-stack">
      <LiveMessage message={live} />
      <fieldset className="editor-group">
        <legend>デザイン</legend>
        <span className="editor-field-label" id={designLabelId}>
          カードの見た目
        </span>
        <RadioGroup.Root
          aria-labelledby={designLabelId}
          className="editor-themes"
          value={custom.design ?? "note"}
          onValueChange={(v: unknown) => {
            const d = CUSTOM_DESIGNS.find((x) => x === v);
            if (d) {
              // 既定 (note) は保存しない: デザイン導入前と同じ設定のままにする
              set({ design: d === "note" ? undefined : d });
            }
          }}
        >
          {CUSTOM_DESIGNS.map((d) => (
            <label key={d} className="editor-theme">
              <RadioGroup.Item value={d}>
                <RadioGroup.Indicator />
              </RadioGroup.Item>
              <span className="editor-theme-text">
                <strong>{DESIGN_LABELS[d].label}</strong>
                <span>{DESIGN_LABELS[d].description}</span>
              </span>
            </label>
          ))}
        </RadioGroup.Root>
      </fieldset>
      <fieldset className="editor-group">
        <legend>文言</legend>
        <TextField
          label="タイトル"
          value={custom.title}
          max={LIMITS.customTitle}
          errors={errorsAt(errors, `${p}.title`)}
          description="長いタイトルは文字を小さくして 1 行に収めます。"
          onChange={(v) => set({ title: v })}
        />
        <Field.Root
          className="editor-field"
          invalid={bodyOver || errorsAt(errors, `${p}.body`).length > 0}
        >
          <div className="editor-field-head">
            <Field.Label>本文</Field.Label>
            <span
              className={bodyOver ? "editor-counter editor-counter-over" : "editor-counter"}
              aria-hidden="true"
            >
              {bodyCount}/{LIMITS.customBody}
            </span>
          </div>
          <Textarea
            className="editor-textarea"
            rows={6}
            value={custom.body}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
              set({ body: e.currentTarget.value })
            }
          />
          <Field.Description>
            改行はそのままカードに出ます。長い本文は 12 行で … になります。
          </Field.Description>
          {bodyOver && errorsAt(errors, `${p}.body`).length === 0 ? (
            <Field.Error
              match
            >{`${LIMITS.customBody} 文字以内にしてください (今 ${bodyCount} 文字)`}</Field.Error>
          ) : null}
          <FieldErrorList errors={errorsAt(errors, `${p}.body`)} />
        </Field.Root>
      </fieldset>

      {custom.design === "nenga" ? (
        <NengaFields
          card={custom}
          path={`${p}.nenga`}
          errors={errors}
          login={login ?? ""}
          onChange={(nenga) => set({ nenga })}
        />
      ) : null}

      {custom.design === "xmas" ? (
        <XmasFields
          card={custom}
          path={`${p}.xmas`}
          errors={errors}
          login={login ?? ""}
          onChange={(xmas) => set({ xmas })}
        />
      ) : null}

      {(custom.design ?? "note") === "note" ? (
        <LinksEditor
          path={`${p}.links`}
          hint="本文の下に「ラベル 表示文字列」の形で並びます。URL は控え (カードには出ません)。"
          emptyHint="リンクは無くてもかまいません。"
          links={custom.links}
          errors={errors}
          onChange={(links) => set({ links })}
          announce={setLive}
        />
      ) : null}

      <fieldset className="editor-group">
        <legend>README に貼る</legend>
        <code className="editor-code" data-testid="readme-tag">
          {tag}
        </code>
        <div>
          <Button size="sm" variant="outline" onClick={() => void copy()}>
            {copied ? "コピーしました" : "<img> タグをコピー"}
          </Button>
        </div>
        <p className="editor-hint">
          保存してから README に貼ってください。保存前の URL は 404 です。
        </p>
      </fieldset>

      <fieldset className="editor-group">
        <legend>URL (slug)</legend>
        <Field.Root
          className="editor-field"
          invalid={problem !== null || errorsAt(errors, `${p}.slug`).length > 0}
        >
          <Field.Label>/cards/〈slug〉.svg の〈slug〉</Field.Label>
          <div className="editor-exclude-add">
            <Input
              value={slugDraft}
              spellCheck={false}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setSlugDraft(e.currentTarget.value.trim())
              }
              onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  renameSlug();
                }
              }}
            />
            <Button
              size="sm"
              variant="outline"
              disabled={!slugChanged || problem !== null}
              onClick={renameSlug}
            >
              変更
            </Button>
          </div>
          {problem ? <Field.Error match>{problem}</Field.Error> : null}
          <FieldErrorList errors={errorsAt(errors, `${p}.slug`)} />
        </Field.Root>
        <p className="editor-warning">
          slug を変えると URL が変わり、README に貼った古い URL は 404
          になります。貼り直してください。
        </p>
      </fieldset>

      <Alert.Root variant="destructive">
        <Alert.Title>このカードを削除</Alert.Title>
        <Alert.Description>
          保存すると /cards/{custom.slug}.svg は 404 になります。
        </Alert.Description>
        <div>
          <Button size="sm" variant="destructive" onClick={remove}>
            削除
          </Button>
        </div>
      </Alert.Root>
    </div>
  );
}

function CustomCardSectionBody(props: SectionProps) {
  // カードを切り替えたら slug の入力途中の値を作り直す
  const key = props.card.kind === "custom" ? props.card.slug : "";
  return <CustomCardEditor key={key} {...props} />;
}

export const customCardSection: EditorSection = {
  id: "custom",
  label: "カードの内容",
  errorPaths: ["$.customCards"],
  appliesTo: (card) => card.kind === "custom",
  Component: CustomCardSectionBody,
};
