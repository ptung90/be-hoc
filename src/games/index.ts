import type { GameId } from "../curriculum";
import { basket } from "./basket";
import { countPick } from "./count-pick";
import { typeAnswer } from "./type-answer";
import type { Game } from "./types";

export const GAMES: Record<GameId, Game> = {
  "dem-chon": countPick,
  "bo-gio": basket,
  "go-dap-an": typeAnswer,
};

export const getGame = (id: GameId): Game | undefined => GAMES[id];
