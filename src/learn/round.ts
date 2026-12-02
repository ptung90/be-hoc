import type { Fact } from "../math/addition";

export type Outcome = "correct" | "retry" | "reveal";
export type RoundItem = { fact: Fact; repeat: boolean };

export type Round = {
  /** The question being asked, or null when the round is over. */
  current(): RoundItem | null;
  answer(value: number): Outcome;
  /** First appearances only, in the order they were finished. */
  results(): { fact: Fact; firstTry: boolean }[];
  firstTryCorrect(): number;
  done(): boolean;
};

/**
 * One round: a wrong answer gets a second try; a second wrong answer reveals the fact and
 * asks it once more at the end of the round (that repeat is practice and is not counted).
 */
export function createRound(questions: Fact[]): Round {
  const queue: RoundItem[] = questions.map((fact) => ({ fact, repeat: false }));
  const results: { fact: Fact; firstTry: boolean }[] = [];
  let index = 0;
  let wrongs = 0;

  const finish = (firstTry: boolean) => {
    const item = queue[index];
    if (!item.repeat) results.push({ fact: item.fact, firstTry });
    index++;
    wrongs = 0;
  };

  return {
    current: () => queue[index] ?? null,
    answer(value) {
      const item = queue[index];
      if (!item) throw new Error("the round is over");
      if (value === item.fact.sum) {
        finish(wrongs === 0);
        return "correct";
      }
      wrongs++;
      if (wrongs < 2) return "retry";
      if (!item.repeat) queue.push({ fact: item.fact, repeat: true });
      finish(false);
      return "reveal";
    },
    results: () => [...results],
    firstTryCorrect: () => results.filter((r) => r.firstTry).length,
    done: () => index >= queue.length,
  };
}
