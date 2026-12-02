import { createRound } from "../src/learn/round";
import { f } from "./helpers";

test("wrong, wrong reveals and repeats the fact at the end", () => {
  const r = createRound([f("1+1"), f("2+2")]);
  expect(r.current()).toEqual({ fact: f("1+1"), repeat: false });
  expect(r.answer(5)).toBe("retry");
  expect(r.answer(5)).toBe("reveal");
  expect(r.current()!.fact.key).toBe("2+2");
  expect(r.answer(4)).toBe("correct");
  expect(r.current()).toEqual({ fact: f("1+1"), repeat: true });
  expect(r.answer(2)).toBe("correct");
  expect(r.done()).toBe(true);
  expect(r.current()).toBeNull();
  expect(r.results().map((x) => [x.fact.key, x.firstTry])).toEqual([["1+1", false], ["2+2", true]]);
  expect(r.firstTryCorrect()).toBe(1);
});

test("a revealed repeat is not queued again", () => {
  const r = createRound([f("3+4")]);
  r.answer(1); r.answer(1);
  expect(r.current()!.repeat).toBe(true);
  expect(r.answer(1)).toBe("retry");
  expect(r.answer(1)).toBe("reveal");
  expect(r.done()).toBe(true);
  expect(r.results()).toEqual([{ fact: f("3+4"), firstTry: false }]);
});

test("retry then correct is not first try and is not repeated", () => {
  const r = createRound([f("3+4"), f("5+5")]);
  expect(r.answer(6)).toBe("retry");
  expect(r.answer(7)).toBe("correct");
  expect(r.answer(10)).toBe("correct");
  expect(r.done()).toBe(true);
  expect(r.results().map((x) => x.firstTry)).toEqual([false, true]);
});

test("answering after the round is over throws", () => {
  const r = createRound([f("1+0")]);
  r.answer(1);
  expect(() => r.answer(1)).toThrow();
});
