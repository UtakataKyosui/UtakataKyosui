import { defineHandler } from "void";
import { authSettings } from "../../src/auth/guard";
import { handleCallback } from "../../src/auth/oauth";

export const GET = defineHandler((c) => handleCallback(c.req.raw, authSettings()));
