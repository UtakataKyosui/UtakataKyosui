import cloudflare from "@cloudflare/oxlint-config/vite-plus";
import { defineConfig } from "vite-plus";
import { voidPlugin } from "void";
import { voidReact } from "@void/react/plugin";

export default defineConfig({
  lint: {
    options: { typeAware: true, typeCheck: true },
    extends: [cloudflare],
    env: cloudflare.env,
    ignorePatterns: [
      ...cloudflare.ignorePatterns,
      "**/dist/**",
      "**/.void/**",
      "**/.wrangler/**",
      "**/.cloudflare/**",
    ],
  },
  fmt: {
    ignorePatterns: ["db/migrations/meta/**", "src/render/*.generated.ts"],
  },
  plugins: [voidPlugin(), voidReact({ react: { compiler: true } })],
});
