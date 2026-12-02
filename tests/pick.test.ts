import { pickQuestions } from "../src/learn/pick";
import { ADDITION_10, type Fact } from "../src/math/addition";
import type { FactProgress } from "../src/learn/progress";
import { mulberry32 } from "./helpers";

test("missed facts come before mastered ones", () => {
  const missed = new Set(["2+3", "4+4", "1+9"]);
  const mastered = new Set(ADDITION_10.slice(10).map((x) => x.key).filter((k) => !missed.has(k)));
  const progressOf = (x: Fact): FactProgress =>
    missed.has(x.key) ? { streak: 0, missed: true } : mastered.has(x.key) ? { streak: 3, missed: false } : { streak: 0, missed: false };
  for (let seed = 1; seed < 30; seed++) {
    const qs = pickQuestions(ADDITION_10, progressOf, 10, mulberry32(seed)).map((x) => x.key);
    for (const k of missed) expect(qs).toContain(k);
    expect(qs.filter((k) => mastered.has(k))).toEqual([]);
  }
});

test("returns distinct facts, at most the pool size", () => {
  const none = (): FactProgress => ({ streak: 0, missed: false });
  const ten = pickQuestions(ADDITION_10, none, 10, mulberry32(7));
  expect(new Set(ten.map((x) => x.key)).size).toBe(10);
  expect(pickQuestions(ADDITION_10, none, 50, mulberry32(7))).toHaveLength(40);
});

test("different seeds give different rounds", () => {
  const none = (): FactProgress => ({ streak: 0, missed: false });
  const a = pickQuestions(ADDITION_10, none, 10, mulberry32(1)).map((x) => x.key).join();
  const b = pickQuestions(ADDITION_10, none, 10, mulberry32(2)).map((x) => x.key).join();
  expect(a).not.toBe(b);
});
