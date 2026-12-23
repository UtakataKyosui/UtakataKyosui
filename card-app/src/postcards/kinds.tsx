// 管理画面 (PostcardManager) で扱うカードの種類ごとの文言と編集欄。
import type { CustomCard, PostcardDesign } from "../config/schema";
import { NENGA_SIZE, reiwaLabel, resolveNenga, zodiacOf } from "../designs/nenga";
import { XMAS_SIZE, resolveXmas } from "../designs/xmas";
import { NengaFields } from "../editor/NengaFields";
import type { FieldErrors } from "../editor/state";
import { XmasFields } from "../editor/XmasFields";

export type PostcardKind = {
  design: PostcardDesign;
  /** 画面のパス (ログイン後の戻り先)。 */
  path: string;
  /** 画面の見出しと文言に使う名前。 */
  name: string;
  size: { width: number; height: number };
  titleLabel: string;
  titleHint: string;
  /** 一覧に出す補足。 */
  summary: (card: CustomCard, login: string) => string;
  /** デザイン固有の設定欄。path は customCards[n] まで。 */
  Fields: (props: {
    card: CustomCard;
    path: string;
    errors: FieldErrors;
    login: string;
    onChange: (patch: Partial<CustomCard>) => void;
  }) => React.ReactNode;
};

export const NENGA_KIND: PostcardKind = {
  design: "nenga",
  path: "/nenga",
  name: "年賀状",
  size: NENGA_SIZE,
  titleLabel: "賀詞 (縦書きの見出し)",
  titleHint: "謹賀新年・迎春・賀正など。長いと文字を小さくして 1 列に収めます。",
  summary: (card, login) => {
    const { year } = resolveNenga(card, { login });
    return `${year} 年 (${reiwaLabel(year)}・${zodiacOf(year)})`;
  },
  Fields: ({ path, onChange, ...rest }) => (
    <NengaFields {...rest} path={`${path}.nenga`} onChange={(nenga) => onChange({ nenga })} />
  ),
};

export const XMAS_KIND: PostcardKind = {
  design: "xmas",
  path: "/xmas",
  name: "クリスマスカード",
  size: XMAS_SIZE,
  titleLabel: "見出し",
  titleHint: "Merry Christmas・メリークリスマスなど。長いと文字を小さくして折り返します。",
  summary: (card, login) => `${resolveXmas(card, { login }).year} 年`,
  Fields: ({ path, onChange, ...rest }) => (
    <XmasFields {...rest} path={`${path}.xmas`} onChange={(xmas) => onChange({ xmas })} />
  ),
};

export const POSTCARD_KINDS: ReadonlyArray<PostcardKind> = [XMAS_KIND, NENGA_KIND];
