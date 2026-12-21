// /nenga: 年賀状 (お年賀デザインのカード) の管理画面。中身は src/nenga/NengaManager.tsx。
import "@utakata-ui/react/styles.css";
import "../src/editor/editor.css";
import "../src/nenga/nenga.css";
import NengaManager from "../src/nenga/NengaManager";
import type { Props } from "./nenga.server";

export default function NengaPage(props: Props) {
  return <NengaManager {...props} />;
}
