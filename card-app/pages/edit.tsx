// /edit: カード編集画面。中身は src/editor/EditorApp.tsx。
import "@utakata-ui/react/styles.css";
import "../src/editor/editor.css";
import EditorApp from "../src/editor/EditorApp";
import type { Props } from "./edit.server";

export default function EditPage(props: Props) {
  return <EditorApp {...props} />;
}
