import type { GameId } from "../curriculum";
import type { FactProgress } from "../learn/progress";
import type { Pet } from "../pet/pet";

/**
 * Everything about one child, as one document (locally and in the family's cloud copy).
 * Counters (wallet, basket, meals, pet growth) only ever change by adding, so changes made
 * on two devices at once, or offline, add up instead of overwriting each other.
 */
export type ChildDoc = {
  id: string;
  name: string;
  avatar: string;
  /** Orders the children list (ms, or the position for data moved over from v1). */
  created: number;
  /** Set when a parent removed the child (ms); the child is then hidden everywhere. */
  deleted?: number;
  /** lessonId → factKey → progress */
  progress: Record<string, Record<string, FactProgress>>;
  /** lessonId → game → best time (ms) */
  records: Record<string, Partial<Record<GameId, number>>>;
  /** String(denomination) → number of banknotes (counter) */
  wallet: Record<string, number>;
  /** FoodId → number bought and not eaten yet (counter) */
  basket: Record<string, number>;
  /** "YYYY-MM-DD" → meals given that day (counter) */
  meals: Record<string, number>;
  /** pet id → pet; `growth` is a counter, every other field is overwritten */
  pets: Record<string, Pet>;
};

/** A change to one child's document: overwrite a value, or add to a counter. */
export type Op = { kind: "set"; path: string[]; value: unknown } | { kind: "inc"; path: string[]; by: number };

export const emptyDoc = (id: string, name: string, avatar: string, created: number): ChildDoc => ({
  id, name, avatar, created, progress: {}, records: {}, wallet: {}, basket: {}, meals: {}, pets: {},
});

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === "object" && x !== null && !Array.isArray(x);
const copy = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));

/** Applies the ops in order; missing maps along a path are created. */
export function applyOps(doc: ChildDoc, ops: Op[]): void {
  for (const op of ops) {
    let at = doc as unknown as Obj;
    for (const key of op.path.slice(0, -1)) {
      if (!isObj(at[key])) at[key] = {};
      at = at[key] as Obj;
    }
    const last = op.path[op.path.length - 1];
    if (op.kind === "set") at[last] = copy(op.value);
    else at[last] = (typeof at[last] === "number" ? (at[last] as number) : 0) + op.by;
  }
}
