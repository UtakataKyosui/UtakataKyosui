import { defineScheduled } from "void";
import { refreshCardData } from "../src/data/store";

export const cron = "0 */6 * * *";

export default defineScheduled(async () => {
  await refreshCardData();
});
