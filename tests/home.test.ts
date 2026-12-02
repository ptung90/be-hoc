// @vitest-environment jsdom
import { fewestNotes, NO_NOTES } from "../src/money/notes";
import type { FoodId } from "../src/pet/config";
import { renderHome } from "../src/screens/home";
import { BASKET_EMPTY, hatchSay, MISS_YOU, NEW_EGG, PICK_EGG } from "../src/voice/phrases";
import { flush, recordingSpeech, testDeps } from "./dom-helpers";

const DAY = "2026-12-02";

function setup(opts: { speech?: ReturnType<typeof recordingSpeech> } = {}) {
  const t = testDeps(opts.speech ? { speech: opts.speech.speech } : {});
  const { store } = t.deps;
  const k = store.addChild("Bin", "🐯").id;
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  let cleanup: (() => void) | void;
  const render = () => {
    if (typeof cleanup === "function") cleanup();
    cleanup = renderHome(root, t.deps, { name: "home", childId: k });
  };
  /** A hatched pet with this much growth. */
  const pet = (growth = 0, species: "meo" | "cun" | "khung-long" = "meo", name = "Bông", born = 1) => {
    const p = store.addPet(k, species, name, born);
    store.hatch(k, p.id);
    if (growth) {
      // grow it with free meals on an old day
      store.earn(k, fewestNotes(1000 * growth));
      for (let i = 0; i < growth; i++) {
        store.buy(k, { ...NO_NOTES, 1000: 1 }, NO_NOTES, "ca-rot");
        store.feed(k, p.id, "ca-rot", "2000-01-01");
      }
    }
    return p;
  };
  const buy = (food: FoodId, n = 1) => {
    for (let i = 0; i < n; i++) store.buy(k, NO_NOTES, NO_NOTES, food);
  };
  const foods = () => [...root.querySelectorAll<HTMLButtonElement>(".food")];
  return { ...t, store, k, root, render, pet, buy, foods };
}

test("a new child picks an egg, then a name", () => {
  const rec = recordingSpeech();
  const h = setup({ speech: rec });
  h.render();
  expect(rec.said[0]).toBe(PICK_EGG);
  const eggs = h.root.querySelectorAll<HTMLButtonElement>(".egg-pick");
  expect(eggs).toHaveLength(3);
  eggs[0].click();
  const names = [...h.root.querySelectorAll<HTMLButtonElement>(".name-pick")];
  expect(names).toHaveLength(8);
  names.find((b) => b.textContent === "Bông")!.click();
  const pets = h.store.pets(h.k);
  expect(pets).toHaveLength(1);
  expect(pets[0]).toMatchObject({ name: "Bông", species: "meo", hatched: false });
});

test("an egg waits until a round is finished", () => {
  const h = setup();
  h.store.addPet(h.k, "cun", "Mít", 1);
  h.render();
  expect(h.root.querySelector(".pet-svg")).toBeNull();
  expect(h.root.querySelector(".yard .egg-svg")).not.toBeNull();
  expect(h.root.querySelector(".egg-svg.shake")).toBeNull();
});

test("a pending egg hatches on the home screen", async () => {
  const rec = recordingSpeech();
  const h = setup({ speech: rec });
  const p = h.store.addPet(h.k, "cun", "Mít", 1);
  h.store.markHatchPending(h.k, p.id);
  h.render();
  expect(h.root.querySelector(".egg-svg.shake")).not.toBeNull();
  await flush();
  expect(h.store.pets(h.k)[0].hatched).toBe(true);
  expect(h.root.querySelector('.pet.main [data-stage="baby"]')).not.toBeNull();
  expect(rec.said).toContain(hatchSay("Mít"));
});

test("clicking food feeds the pet and counts a meal", async () => {
  const h = setup();
  const p = h.pet();
  h.buy("tao");
  h.render();
  expect(h.foods()).toHaveLength(1);
  h.foods()[0].click();
  await flush();
  expect(h.store.mealsOn(h.k, DAY)).toBe(1);
  expect(h.store.pets(h.k).find((x) => x.id === p.id)!.growth).toBe(1);
  expect(h.store.basket(h.k).tao).toBe(0);
});

test("a meal cannot be given twice while the pet is eating", async () => {
  const h = setup();
  h.pet();
  h.buy("tao");
  h.buy("ca");
  h.render();
  const [a, b] = h.foods();
  a.click();
  b.click();
  await flush();
  expect(h.store.mealsOn(h.k, DAY)).toBe(1);
});

test("after three meals the pet sleeps and refuses food", async () => {
  const h = setup();
  h.pet();
  h.buy("tao", 4);
  h.render();
  for (let i = 0; i < 3; i++) {
    h.foods()[0].click();
    await flush();
  }
  expect(h.root.querySelector('.pet.main [data-mood="sleep"]')).not.toBeNull();
  h.foods()[0].click();
  await flush();
  expect(h.store.basket(h.k).tao).toBe(1);
  expect(h.store.mealsOn(h.k, DAY)).toBe(3);
});

test("meal count uses the day of each feed", async () => {
  const h = setup();
  h.pet();
  h.buy("tao", 3);
  h.render();
  for (let i = 0; i < 2; i++) {
    h.foods()[0].click();
    await flush();
  }
  h.setDay("2026-12-03");
  h.foods()[0].click();
  await flush();
  expect(h.store.mealsOn(h.k, DAY)).toBe(2);
  expect(h.store.mealsOn(h.k, "2026-12-03")).toBe(1);
  expect(h.root.querySelector('.pet.main [data-mood="sleep"]')).toBeNull();
});

test("a pet that missed the child says so kindly", () => {
  const rec = recordingSpeech();
  const h = setup({ speech: rec });
  h.pet(5);
  h.render();
  expect(rec.said[0]).toBe(MISS_YOU);
});

test("an empty basket sends the child to the shop", () => {
  const rec = recordingSpeech();
  const h = setup({ speech: rec });
  h.pet();
  h.render();
  rec.end(); // greeting finished
  expect(rec.said).toContain(BASKET_EMPTY);
  expect(h.root.querySelector(".food-empty")).not.toBeNull();
});

test("reaching a new stage celebrates", async () => {
  const h = setup();
  h.pet(14);
  h.buy("tao");
  h.render();
  h.foods()[0].click();
  await flush();
  expect(h.root.querySelector(".celebrate")).not.toBeNull();
  expect(h.root.querySelector('.pet.main [data-stage="young"]')).not.toBeNull();
});

test("an adult pet brings a new egg", () => {
  const rec = recordingSpeech();
  const h = setup({ speech: rec });
  h.pet(50);
  h.render();
  expect(h.root.querySelectorAll(".egg-pick")).toHaveLength(2);
  expect(h.root.querySelectorAll(".pet.side")).toHaveLength(1);
  expect(rec.said[0]).toBe(NEW_EGG);
});

test("with three grown pets the child picks who eats", async () => {
  const h = setup();
  h.pet(50, "meo", "Bông", 1);
  const dog = h.pet(50, "cun", "Mít", 2);
  h.pet(50, "khung-long", "Na", 3);
  h.buy("tao");
  h.render();
  expect(h.root.querySelectorAll(".egg-pick")).toHaveLength(0);
  expect(h.root.querySelector(".grow")).toBeNull();
  h.root.querySelector<HTMLElement>('.pet.side[data-pet="' + dog.id + '"]')!.click();
  expect(h.root.querySelector<HTMLElement>(".pet.main")!.dataset.pet).toBe(dog.id);
  h.foods()[0].click();
  await flush();
  expect(h.store.pets(h.k).find((x) => x.id === dog.id)!.growth).toBe(51);
});

test("play and shop buttons go to the menu and the shop", () => {
  const h = setup();
  h.pet();
  h.render();
  [...h.root.querySelectorAll("button")].find((b) => b.textContent?.includes("Chơi kiếm tiền"))!.click();
  [...h.root.querySelectorAll("button")].find((b) => b.textContent?.includes("Đi chợ"))!.click();
  expect(h.routes).toEqual([{ name: "grades", childId: h.k }, { name: "shop", childId: h.k }]);
});

test("the top bar shows the wallet", () => {
  const h = setup();
  h.store.earn(h.k, fewestNotes(8000));
  h.render();
  expect(h.root.querySelector(".wallet-chip")!.textContent).toContain("8.000đ");
});

test("drag food onto the pet feeds it", async () => {
  const h = setup();
  h.pet();
  h.buy("tao");
  h.render();
  const target = h.root.querySelector<HTMLElement>(".pet.main")!;
  target.getBoundingClientRect = () => ({ left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100, x: 0, y: 0, toJSON() {} }) as DOMRect;
  const food = h.foods()[0];
  food.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 500, clientY: 500, button: 0 }));
  window.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 50, clientY: 50 }));
  window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: 50, clientY: 50 }));
  food.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await flush();
  expect(h.store.mealsOn(h.k, DAY)).toBe(1);
});
