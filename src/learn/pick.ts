import type { Fact } from "../math/addition";
import { isMastered, type FactProgress } from "./progress";
import { shuffle } from "./shuffle";

/** 0 = often wrong, 1 = not learned yet, 2 = learned. */
const tier = (p: FactProgress) => (p.missed ? 0 : isMastered(p) ? 2 : 1);

/**
 * Up to `n` distinct facts for a round: often-wrong facts first, then not-learned ones, then learned ones,
 * random within each group; returned in random order.
 */
export function pickQuestions(facts: Fact[], progressOf: (f: Fact) => FactProgress, n: number, rng: () => number): Fact[] {
  const ranked = facts
    .map((f) => ({ f, key: tier(progressOf(f)) + rng() * 0.999 }))
    .sort((x, y) => x.key - y.key)
    .slice(0, n)
    .map((x) => x.f);
  return shuffle(ranked, rng);
}
