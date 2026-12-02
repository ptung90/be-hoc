/** Tunable numbers and lists for pets and the shop (design §5.3–5.5). */

export type Species = "meo" | "cun" | "khung-long";
export const SPECIES: { id: Species; title: string }[] = [
  { id: "meo", title: "mèo" },
  { id: "cun", title: "cún" },
  { id: "khung-long", title: "khủng long" },
];
export const findSpecies = (id: Species) => SPECIES.find((s) => s.id === id)!;

/** Names the child picks from; every spoken sentence with a name is pre-recorded for these. */
export const PET_NAMES = ["Bông", "Mướp", "Đốm", "Mít", "Na", "Bi", "Kem", "Xoài"] as const;

export type FoodId = "ca-rot" | "tao" | "chuoi" | "sua" | "banh" | "com-nam" | "ca" | "dui-ga";
export const FOODS: { id: FoodId; name: string; icon: string; price: number }[] = [
  { id: "ca-rot", name: "cà rốt", icon: "🥕", price: 1000 },
  { id: "tao", name: "táo", icon: "🍎", price: 2000 },
  { id: "chuoi", name: "chuối", icon: "🍌", price: 3000 },
  { id: "sua", name: "sữa", icon: "🥛", price: 4000 },
  { id: "banh", name: "bánh", icon: "🍰", price: 5000 },
  { id: "com-nam", name: "cơm nắm", icon: "🍙", price: 6000 },
  { id: "ca", name: "cá", icon: "🐟", price: 7000 },
  { id: "dui-ga", name: "đùi gà", icon: "🍗", price: 9000 },
];
export const findFood = (id: FoodId) => FOODS.find((f) => f.id === id)!;

/** Meals a child can give per calendar day; then the pet sleeps until tomorrow. */
export const MEALS_PER_DAY = 3;
/** Cumulative growth points where a hatched pet becomes young, then adult. */
export const STAGE_AT = { young: 15, adult: 50 };
