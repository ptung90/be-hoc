import {
  addNotes, canAdd, clampNotes, earnings, fewestNotes, formatMoney, NO_NOTES, notesList, pay, subNotes, total,
} from "../src/money/notes";

const notes = (n: Partial<Record<10000 | 5000 | 2000 | 1000, number>>) => ({ ...NO_NOTES, ...n });

test("fewestNotes uses the fewest banknotes", () => {
  expect(fewestNotes(8000)).toEqual({ 10000: 0, 5000: 1, 2000: 1, 1000: 1 });
  expect(fewestNotes(19000)).toEqual({ 10000: 1, 5000: 1, 2000: 2, 1000: 0 });
  expect(fewestNotes(0)).toEqual(NO_NOTES);
});

test("total, add, sub and clamp", () => {
  expect(total(fewestNotes(17000))).toBe(17000);
  expect(addNotes(notes({ 1000: 1 }), notes({ 1000: 2, 5000: 1 }))).toEqual(notes({ 1000: 3, 5000: 1 }));
  const neg = subNotes(notes({ 1000: 1 }), notes({ 1000: 2 }));
  expect(neg[1000]).toBe(-1);
  expect(clampNotes(neg)[1000]).toBe(0);
});

test("notesList lists every note largest first", () => {
  expect(notesList(fewestNotes(8000))).toEqual([5000, 2000, 1000]);
  expect(notesList(notes({ 1000: 2, 10000: 1 }))).toEqual([10000, 1000, 1000]);
});

test("pay: exact, short, change", () => {
  expect(pay(7000, notes({ 5000: 1, 2000: 1 }))).toEqual({ kind: "ok", change: NO_NOTES });
  expect(pay(7000, notes({ 5000: 1 }))).toEqual({ kind: "short", missing: 2000 });
  expect(pay(7000, notes({ 10000: 1 }))).toEqual({ kind: "ok", change: notes({ 2000: 1, 1000: 1 }) });
});

test("canAdd stops once the tray covers the price", () => {
  expect(canAdd(7000, notes({ 5000: 1 }))).toBe(true);
  expect(canAdd(7000, notes({ 5000: 1, 2000: 1 }))).toBe(false);
});

test("earnings and formatMoney", () => {
  expect(earnings(8)).toBe(8000);
  expect(formatMoney(8000)).toBe("8.000đ");
  expect(formatMoney(10000)).toBe("10.000đ");
  expect(formatMoney(125000)).toBe("125.000đ");
  expect(formatMoney(0)).toBe("0đ");
});
