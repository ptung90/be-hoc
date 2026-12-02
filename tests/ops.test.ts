import { applyOps, emptyDoc } from "../src/sync/ops";

test("set creates the path", () => {
  const d = emptyDoc("k", "Bin", "🐯", 1);
  applyOps(d, [{ kind: "set", path: ["progress", "L", "3+4"], value: { streak: 1, missed: false } }]);
  expect(d.progress).toEqual({ L: { "3+4": { streak: 1, missed: false } } });
});

test("set copies the value, so later changes to it do not leak in", () => {
  const d = emptyDoc("k", "Bin", "🐯", 1);
  const v = { streak: 1, missed: false };
  applyOps(d, [{ kind: "set", path: ["progress", "L", "1+1"], value: v }]);
  v.streak = 9;
  expect(d.progress.L["1+1"].streak).toBe(1);
});

test("inc adds to a missing counter", () => {
  const d = emptyDoc("k", "Bin", "🐯", 1);
  applyOps(d, [{ kind: "inc", path: ["wallet", "1000"], by: 2 }, { kind: "inc", path: ["wallet", "1000"], by: -1 }]);
  expect(d.wallet["1000"]).toBe(1);
  applyOps(d, [{ kind: "inc", path: ["pets", "p1", "growth"], by: 3 }]);
  expect(d.pets.p1.growth).toBe(3);
});
