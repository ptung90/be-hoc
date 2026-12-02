import { ADDITION_10, additionColumns } from "../src/math/addition";

test("the table has exactly the 40 printed facts", () => {
  expect(ADDITION_10).toHaveLength(40);
  expect(ADDITION_10[0]).toEqual({ a: 1, b: 0, sum: 1, key: "1+0" });
  expect(ADDITION_10.at(-1)).toEqual({ a: 5, b: 5, sum: 10, key: "5+5" });
  expect(ADDITION_10.every((f) => f.a >= 1 && f.a <= 5 && f.sum <= 10 && f.sum === f.a + f.b)).toBe(true);
  expect(ADDITION_10.find((f) => f.key === "9+1")).toBeUndefined();
  expect(ADDITION_10.find((f) => f.a > 5)).toBeUndefined();
  expect(new Set(ADDITION_10.map((f) => f.key)).size).toBe(40);
});

test("columns follow the printed table", () => {
  const cols = additionColumns(ADDITION_10);
  expect(cols.map((c) => c.length)).toEqual([10, 9, 8, 7, 6]);
  expect(cols[2].map((f) => f.key)).toEqual(["3+0", "3+1", "3+2", "3+3", "3+4", "3+5", "3+6", "3+7"]);
});
