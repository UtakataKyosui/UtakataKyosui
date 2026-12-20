// GET /api/cards (公開): 配信中のカード名の一覧。{ cards: ["card", "stats", ..., "<slug>"] }
import { defineHandler } from "void";
import { listCards } from "../../src/api/cards";
import { getCardConfig } from "../../src/config/store";

export const GET = defineHandler(() => listCards(getCardConfig));
