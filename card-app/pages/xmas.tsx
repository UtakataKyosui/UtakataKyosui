// /xmas: クリスマスカードの管理画面。中身は src/postcards/PostcardManager.tsx。
import "@utakata-ui/react/styles.css";
import "../src/editor/editor.css";
import "../src/postcards/postcards.css";
import { XMAS_KIND } from "../src/postcards/kinds";
import PostcardManager from "../src/postcards/PostcardManager";
import type { Props } from "./xmas.server";

export default function XmasPage(props: Props) {
  return <PostcardManager kind={XMAS_KIND} {...props} />;
}
