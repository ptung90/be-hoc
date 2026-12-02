import { shuffle } from "./shuffle";

const MIN = 0;
const MAX = 10;

/** `count` distinct answer options in 0..10 including `answer`; the others are close to it, in random order. */
export function choicesFor(answer: number, count: number, rng: () => number): number[] {
  const inRange = (x: number) => x >= MIN && x <= MAX && x !== answer;
  const near = shuffle([answer - 1, answer + 1, answer - 2, answer + 2].filter(inRange), rng);
  const far: number[] = [];
  for (let d = 3; d <= MAX; d++) far.push(...shuffle([answer - d, answer + d].filter(inRange), rng));
  const others = [...near, ...far].slice(0, count - 1);
  return shuffle([answer, ...others], rng);
}
