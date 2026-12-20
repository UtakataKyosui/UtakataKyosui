// GET /edit (所有者のみ。未ログインは /auth/login へ)
import { defineHandler } from "void";
import { editPage } from "../src/api/edit-page";

export const GET = defineHandler((c) => editPage(c.req.raw));
