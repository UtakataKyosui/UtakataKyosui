import { defineHandler } from "void";
import { authSettings } from "../../src/auth/guard";
import { handleLogin } from "../../src/auth/oauth";

export const GET = defineHandler((c) => handleLogin(c.req.raw, authSettings()));
