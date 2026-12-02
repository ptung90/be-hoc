import { nestOps, serverGate } from "../src/sync/firestore-remote";

const inc = (n: number) => ({ inc: n });

test("ops fold into nested maps with keys kept whole", () => {
  expect(
    nestOps(
      [
        { kind: "set", path: ["progress", "toan1-cong10", "3+4"], value: { streak: 2, missed: false } },
        { kind: "inc", path: ["meals", "2026-12-02"], by: 1 },
      ],
      inc,
    ),
  ).toEqual({ progress: { "toan1-cong10": { "3+4": { streak: 2, missed: false } } }, meals: { "2026-12-02": { inc: 1 } } });
});

test("two changes to one counter in one write are added together", () => {
  expect(
    nestOps(
      [
        { kind: "inc", path: ["wallet", "1000"], by: -1 },
        { kind: "inc", path: ["wallet", "1000"], by: 1 },
        { kind: "inc", path: ["wallet", "2000"], by: -2 },
      ],
      inc,
    ),
  ).toEqual({ wallet: { "1000": { inc: 0 }, "2000": { inc: -2 } } });
});

test("cached snapshots are ignored until the server has answered once", () => {
  const pass = serverGate();
  expect(pass(true)).toBe(false);
  expect(pass(false)).toBe(true);
  expect(pass(true)).toBe(true);
});
