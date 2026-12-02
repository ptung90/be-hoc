import type { GameId } from "../curriculum";
import type { Outcome } from "../learn/round";
import type { Fact } from "../math/addition";
import type { Speech } from "../speech";

/** What a game gets for one question. The play screen owns the round, the clock and the feedback. */
export type QuestionCtx = {
  fact: Fact;
  /** Asked again at the end of the round after a revealed answer. */
  repeat: boolean;
  /** The first question of the round (show how to play). */
  firstQuestion: boolean;
  rng(): number;
  /** Touch-only device: no mouse hover, usually no keyboard. */
  coarse: boolean;
  speech: Speech;
  /**
   * Report the child's answer. After "correct" or "reveal" the game should stop taking answers;
   * null means the answer was ignored (feedback is already playing).
   */
  answer(value: number): Outcome | null;
  /** Light the apples one by one while counting aloud; resolves when done (or the screen is left). */
  hintCount(): Promise<void>;
};

export type Game = {
  id: GameId;
  title: string;
  icon: string;
  /** The computer skill it trains, shown small under the title. */
  skill: string;
  /** Render one question into `area`; returns a function that removes listeners and timers. */
  mount(area: HTMLElement, q: QuestionCtx): () => void;
};
