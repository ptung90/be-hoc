import type { GameId } from "../curriculum";

/** What the app remembers about one child and one fact. */
export type FactProgress = { streak: number; missed: boolean };

export const NEW_PROGRESS: FactProgress = { streak: 0, missed: false };

/** First-try correct answers in a row, in the typing game, that make a fact "thuộc". */
export const MASTERY_STREAK = 3;
/** The game that asks the child to recall the answer with no pictures or options. */
const RECALL_GAME: GameId = "go-dap-an";

export const isMastered = (p: FactProgress): boolean => p.streak >= MASTERY_STREAK;

/** Progress after the first appearance of a fact in a round was answered (`firstTry`: right with no wrong try). */
export function applyResult(p: FactProgress, game: GameId, firstTry: boolean): FactProgress {
  const recall = game === RECALL_GAME;
  if (firstTry) return { streak: recall ? p.streak + 1 : p.streak, missed: false };
  return { streak: recall ? 0 : p.streak, missed: true };
}

/** Stars for a round from the number of distinct facts answered right on the first try. */
export const starsFor = (firstTryCorrect: number): 1 | 2 | 3 =>
  firstTryCorrect >= 10 ? 3 : firstTryCorrect >= 8 ? 2 : 1;
