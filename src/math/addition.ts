/** One addition fact "a + b = sum"; `key` ("3+4") is stable and stored. */
export type Fact = { a: number; b: number; sum: number; key: string };

const fact = (a: number, b: number): Fact => ({ a, b, sum: a + b, key: `${a}+${b}` });

/** The printed "Bảng cộng" within 10: 1+0 … 1+9, 2+0 … 2+8, …, 5+0 … 5+5 (40 facts). */
export const ADDITION_10: Fact[] = [1, 2, 3, 4, 5].flatMap((a) =>
  Array.from({ length: 11 - a }, (_, b) => fact(a, b)),
);

/** Facts grouped by their first number, in order: the columns of the printed table. */
export function additionColumns(facts: Fact[]): Fact[][] {
  const cols = new Map<number, Fact[]>();
  for (const f of facts) {
    if (!cols.has(f.a)) cols.set(f.a, []);
    cols.get(f.a)!.push(f);
  }
  return [...cols.keys()].sort((x, y) => x - y).map((a) => cols.get(a)!);
}
