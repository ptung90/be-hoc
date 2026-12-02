import type { GameId } from "../curriculum";
import type { Game } from "./types";
import { typeAnswer } from "./type-answer";

const placeholder = (id: GameId, title: string, icon: string, skill: string): Game => ({
  id,
  title,
  icon,
  skill,
  mount: () => () => {},
});

export const GAMES: Record<GameId, Game> = {
  "dem-chon": placeholder("dem-chon", "Đếm rồi chọn", "🖱️", "Bấm chuột"),
  "bo-gio": placeholder("bo-gio", "Bỏ vào giỏ", "✋", "Kéo thả"),
  "go-dap-an": typeAnswer,
};

export const getGame = (id: GameId): Game | undefined => GAMES[id];
