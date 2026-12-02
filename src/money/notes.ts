/** Vietnamese banknotes the app uses, largest first. Amounts are in đồng, multiples of 1.000. */
export const DENOMS = [10000, 5000, 2000, 1000] as const;
export type Denom = (typeof DENOMS)[number];
/** How many of each banknote. */
export type Notes = Record<Denom, number>;

export const NO_NOTES: Notes = Object.freeze({ 10000: 0, 5000: 0, 2000: 0, 1000: 0 });

const map = (f: (d: Denom) => number): Notes => ({ 10000: f(10000), 5000: f(5000), 2000: f(2000), 1000: f(1000) });

export const total = (n: Notes): number => DENOMS.reduce((s, d) => s + d * n[d], 0);

/** The amount paid with as few banknotes as possible. */
export function fewestNotes(amount: number): Notes {
  let left = Math.max(0, amount);
  return map((d) => {
    const k = Math.floor(left / d);
    left -= k * d;
    return k;
  });
}

export const addNotes = (a: Notes, b: Notes): Notes => map((d) => a[d] + b[d]);
/** May go below zero (two devices spending offline); show it through clampNotes. */
export const subNotes = (a: Notes, b: Notes): Notes => map((d) => a[d] - b[d]);
export const clampNotes = (n: Notes): Notes => map((d) => Math.max(0, n[d]));

/** One entry per banknote, largest first. */
export const notesList = (n: Notes): Denom[] => DENOMS.flatMap((d) => Array<Denom>(Math.max(0, n[d])).fill(d));

export type PayResult = { kind: "short"; missing: number } | { kind: "ok"; change: Notes };

/** Paying `price` with the notes `given`: short by how much, or the change in the fewest notes. */
export function pay(price: number, given: Notes): PayResult {
  const paid = total(given);
  if (paid < price) return { kind: "short", missing: price - paid };
  return { kind: "ok", change: fewestNotes(paid - price) };
}

/** Another note may go on the tray only while the tray does not yet cover the price. */
export const canAdd = (price: number, tray: Notes): boolean => total(tray) < price;

export const EARN_PER_ANSWER = 1000;
export const earnings = (firstTryCorrect: number): number => firstTryCorrect * EARN_PER_ANSWER;

/** 8000 → "8.000đ" (same output on every device, no locale lookup). */
export function formatMoney(amount: number): string {
  const digits = String(Math.round(amount));
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "đ";
}
