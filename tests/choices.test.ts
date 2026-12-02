import { choicesFor } from "../src/learn/choices";
import { mulberry32 } from "./helpers";

test.each([0, 1, 5, 9, 10])("4 choices for %i: distinct, in 0..10, include the answer", (ans) => {
  for (let seed = 1; seed < 20; seed++) {
    const c = choicesFor(ans, 4, mulberry32(seed));
    expect(c).toHaveLength(4);
    expect(c).toContain(ans);
    expect(new Set(c).size).toBe(4);
    expect(c.every((x) => Number.isInteger(x) && x >= 0 && x <= 10)).toBe(true);
  }
});

test("3 choices stay close to the answer", () => {
  for (let seed = 1; seed < 20; seed++) {
    const c = choicesFor(5, 3, mulberry32(seed));
    expect(c.every((x) => Math.abs(x - 5) <= 2)).toBe(true);
  }
});
