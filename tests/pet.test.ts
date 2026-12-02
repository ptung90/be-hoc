import { FOODS, PET_NAMES } from "../src/pet/config";
import { activePet, dayKey, freeNames, freeSpecies, growthPoints, mealsToNext, stageOf, type Pet } from "../src/pet/pet";

const pet = (over: Partial<Pet> = {}): Pet => ({
  id: "p1", species: "meo", name: "Bông", growth: 0, hatched: true, hatchPending: false, born: 1, ...over,
});

test("growth points by price tier", () => {
  expect([1000, 3000, 4000, 6000, 7000, 9000].map(growthPoints)).toEqual([1, 1, 2, 2, 3, 3]);
});

test("stage follows hatching and growth", () => {
  expect(stageOf(pet({ hatched: false }))).toBe("egg");
  expect([0, 14, 15, 49, 50].map((growth) => stageOf(pet({ growth })))).toEqual(["baby", "baby", "young", "young", "adult"]);
});

test("meals to the next stage", () => {
  expect(mealsToNext(pet({ growth: 0 }))).toBe(8);
  expect(mealsToNext(pet({ growth: 14 }))).toBe(1);
  expect(mealsToNext(pet({ growth: 15 }))).toBe(18);
  expect(mealsToNext(pet({ growth: 50 }))).toBeNull();
  expect(mealsToNext(pet({ hatched: false }))).toBeNull();
});

test("the active pet is the oldest one still growing", () => {
  const adult = pet({ id: "a", growth: 60, born: 1 });
  const baby = pet({ id: "b", species: "cun", born: 2 });
  const egg = pet({ id: "c", species: "khung-long", hatched: false, born: 3 });
  expect(activePet([egg, adult, baby])?.id).toBe("b");
  expect(activePet([adult])).toBeUndefined();
});

test("free species and names", () => {
  const owned = [pet()];
  expect(freeSpecies(owned)).toEqual(["cun", "khung-long"]);
  expect(freeNames(owned)).toHaveLength(7);
  expect(freeNames(owned)).not.toContain("Bông");
  expect(freeNames([])).toEqual([...PET_NAMES]);
});

test("dayKey is the local calendar day", () => {
  expect(dayKey(new Date(2026, 11, 2, 23, 59))).toBe("2026-12-02");
  expect(dayKey(new Date(2026, 11, 3, 0, 1))).toBe("2026-12-03");
  expect(dayKey(new Date(2027, 0, 9))).toBe("2027-01-09");
});

test("foods match the spec", () => {
  expect(FOODS).toHaveLength(8);
  expect(FOODS.map((f) => f.price)).toEqual([1000, 2000, 3000, 4000, 5000, 6000, 7000, 9000]);
});
