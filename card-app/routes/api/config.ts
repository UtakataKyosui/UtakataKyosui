// GET/PUT /api/config (所有者のみ。PUT は CSRF トークン必須)
import { defineHandler } from "void";
import { getConfig, putConfig } from "../../src/api/config";

export const GET = defineHandler((c) => getConfig(c.req.raw));
export const PUT = defineHandler((c) => putConfig(c.req.raw));
