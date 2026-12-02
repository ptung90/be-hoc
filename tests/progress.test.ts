import { applyResult, isMastered, NEW_PROGRESS, starsFor } from "../src/learn/progress";

test("typing first-try three times in a row masters a fact", () => {
  let p = NEW_PROGRESS;
  for (let i = 0; i < 2; i++) p = applyResult(p, "go-dap-an", true);
  expect(isMastered(p)).toBe(false);
  p = applyResult(p, "go-dap-an", true);
  expect(isMastered(p)).toBe(true);
  expect(applyResult(p, "go-dap-an", false)).toEqual({ streak: 0, missed: true });
});

test("other games clear or set missed but never change the streak", () => {
  expect(applyResult({ streak: 2, missed: false }, "dem-chon", false)).toEqual({ streak: 2, missed: true });
  expect(applyResult({ streak: 2, missed: true }, "bo-gio", true)).toEqual({ streak: 2, missed: false });
});

test("stars", () => {
  expect([10, 9, 8, 7, 0].map(starsFor)).toEqual([3, 2, 2, 1, 1]);
});
