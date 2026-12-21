// 編集フォームの「セクション」の拡張点。
//
// 項目ごとの編集 UI (#23 文言 / #24 見た目 / #25 表示項目 / #26 カスタムカード) は、
// それぞれ EditorSection を 1 つ作って EDITOR_SECTIONS に足すだけで画面に出る。
// 保存・破棄・プレビュー・エラー表示は EditorApp が受け持つので、セクションは
// 「config を読んで、変えた config を onChange に渡す」ことだけを考えればよい。
//
//   // src/editor/sections/ProfileSection.tsx (#23)
//   export const profileSection: EditorSection = {
//     id: "profile",
//     label: "名刺の文言",
//     errorPaths: ["$.profile"],
//     appliesTo: (card) => card.kind === "builtin" && card.name === "card",
//     Component: ({ config, onChange, errors }) => (
//       <Field.Root invalid={errorsAt(errors, "$.profile.title").length > 0}> ... </Field.Root>
//     ),
//   };
//   // 下の EDITOR_SECTIONS の先頭に profileSection を足す
import type { ComponentType } from "react";
import type { BuiltinCard, CardConfig } from "../config/schema";
import type { FieldErrors } from "./state";
import { appearanceSection } from "./sections/AppearanceSection";
import { customCardSection } from "./sections/CustomCardSection";
import { displaySection } from "./sections/DisplaySection";
import { profileSection } from "./sections/ProfileSection";
import { rawJsonSection } from "./sections/RawJsonSection";

/** 左のカード一覧で選んでいるカード。 */
export type EditorCard = { kind: "builtin"; name: BuiltinCard } | { kind: "custom"; slug: string };

export type SectionProps = {
  /** 編集中 (未保存) の設定。 */
  config: CardConfig;
  /** 変更後の設定全体を渡す (イミュータブルに作り直すこと)。プレビューと未保存表示が追従する。 */
  onChange: (next: CardConfig) => void;
  /** 検証エラー (パス → メッセージ)。`errorsAt(errors, "$.profile.title")` で項目ごとに引く。 */
  errors: FieldErrors;
  /** 選択中のカード。 */
  card: EditorCard;
  /** 今のデータにある言語名 (除外する言語の候補、#25)。データが無ければ空。 */
  languageNames?: ReadonlyArray<string>;
  /** ログイン中の GitHub のログイン名 (お年賀の差出人の既定に使う)。 */
  login?: string;
  /** 選択中のカードを変える (カスタムカードの slug 変更・削除で使う、#26)。 */
  selectCard?: (card: EditorCard) => void;
};

export type EditorSection = {
  /** タブの value。一意にする。 */
  id: string;
  /** タブの見出し。 */
  label: string;
  /**
   * このセクションが受け持つ設定のパス (例: `["$.profile"]`)。配下にエラーがあると
   * タブに印が付く。省略するとエラーの印は出さない。
   */
  errorPaths?: ReadonlyArray<string>;
  /** 選択中のカードで出すか。省略すると常に出す。 */
  appliesTo?: (card: EditorCard) => boolean;
  Component: ComponentType<SectionProps>;
};

/** 表示順。#23〜#26 はここに足す。生 JSON は常に最後 (上級者向けの逃げ道)。 */
export const EDITOR_SECTIONS: ReadonlyArray<EditorSection> = [
  profileSection,
  customCardSection,
  appearanceSection,
  displaySection,
  rawJsonSection,
];

export function sectionsFor(
  card: EditorCard,
  sections: ReadonlyArray<EditorSection> = EDITOR_SECTIONS,
): Array<EditorSection> {
  return sections.filter((s) => !s.appliesTo || s.appliesTo(card));
}
