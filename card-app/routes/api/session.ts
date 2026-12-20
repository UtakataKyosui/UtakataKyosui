// GET /api/session (所有者のみ): { login, csrfToken }
import { defineHandler } from "void";
import { getSession } from "../../src/api/config";

export const GET = defineHandler((c) => getSession(c.req.raw));
