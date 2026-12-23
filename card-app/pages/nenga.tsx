// /nenga: 年賀状の管理画面。中身は src/postcards/PostcardManager.tsx。
import "@utakata-ui/react/styles.css";
import "../src/editor/editor.css";
import "../src/postcards/postcards.css";
import { NENGA_KIND } from "../src/postcards/kinds";
import PostcardManager from "../src/postcards/PostcardManager";
import type { Props } from "./nenga.server";

export default function NengaPage(props: Props) {
  return <PostcardManager kind={NENGA_KIND} {...props} />;
}
