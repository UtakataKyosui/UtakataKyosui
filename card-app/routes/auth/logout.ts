import { defineHandler } from "void";
import { authSettings } from "../../src/auth/guard";
import { handleLogout } from "../../src/auth/oauth";

export const POST = defineHandler((c) => handleLogout(c.req.raw, authSettings()));
