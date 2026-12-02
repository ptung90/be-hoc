import { PET_NAMES, SPECIES, STAGE_AT, type Species } from "./config";

export type Pet = {
  id: string;
  species: Species;
  name: string;
  /** Growth points from meals (a counter, added on every device). */
  growth: number;
  hatched: boolean;
  /** A round was finished: the egg hatches the next time the home screen opens. */
  hatchPending: boolean;
  /** When the egg was picked (ms); orders the pets. */
  born: number;
};
export type Stage = "egg" | "baby" | "young" | "adult";

/** Dearer food grows the pet more, by price tier rather than price (design §5.3). */
export const growthPoints = (price: number): 1 | 2 | 3 => (price <= 3000 ? 1 : price <= 6000 ? 2 : 3);

export function stageOf(p: Pet): Stage {
  if (!p.hatched) return "egg";
  if (p.growth >= STAGE_AT.adult) return "adult";
  if (p.growth >= STAGE_AT.young) return "young";
  return "baby";
}

/** Meals still needed for the next stage, counting 2 points a meal; null for eggs and adults. */
export function mealsToNext(p: Pet): number | null {
  const stage = stageOf(p);
  if (stage === "egg" || stage === "adult") return null;
  const next = stage === "baby" ? STAGE_AT.young : STAGE_AT.adult;
  return Math.ceil((next - p.growth) / 2);
}

/** The pet being raised now: the earliest-born one that is not grown up. */
export const activePet = (pets: Pet[]): Pet | undefined =>
  [...pets].sort((a, b) => a.born - b.born).find((p) => stageOf(p) !== "adult");

export const freeSpecies = (pets: Pet[]): Species[] =>
  SPECIES.map((s) => s.id).filter((id) => !pets.some((p) => p.species === id));

export const freeNames = (pets: Pet[]): string[] => PET_NAMES.filter((n) => !pets.some((p) => p.name === n));

/** Local calendar day, "YYYY-MM-DD"; meals reset when it changes. */
export function dayKey(d: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
