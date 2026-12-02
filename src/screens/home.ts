import { makeDraggable } from "../games/drag";
import { FOODS, findSpecies, MEALS_PER_DAY, STAGE_AT, type FoodId, type Species } from "../pet/config";
import { eggSvg, petSvg, type Mood } from "../pet/draw";
import { activePet, freeNames, freeSpecies, mealsToNext, stageOf, type Pet } from "../pet/pet";
import type { Route } from "../router";
import { el, header, rightSide, type Cleanup, type Deps } from "../ui";
import {
  BASKET_EMPTY, eggWaitSay, fullSay, growSay, hatchSay, hungrySay, MISS_YOU, NEW_EGG, PICK_EGG, PICK_NAME, sleepySay, YUM,
} from "../voice/phrases";

type HomeRoute = Extract<Route, { name: "home" }>;

/** How long the egg wobbles before it hatches, and how long the pet chews. */
const HATCH_MS = 1500;
const EAT_MS = 1200;

/** The day before `day` ("YYYY-MM-DD"), in local time. */
function dayBefore(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const t = new Date(y, m - 1, d - 1);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${t.getFullYear()}-${two(t.getMonth() + 1)}-${two(t.getDate())}`;
}

/**
 * The child's main screen (design §5.1, §5.3, §5.4): pick an egg and a name, watch it hatch after a
 * finished round, feed the pet up to three meals a day from the basket, see it grow.
 */
export function renderHome(root: HTMLElement, deps: Deps, r: HomeRoute): Cleanup {
  const { childId } = r;
  const { store, speech } = deps;
  let alive = true;
  let busy = false;
  /** Egg picked, name not yet. */
  let picking: Species | null = null;
  /** When every pet is grown up: the one the child tapped to feed. */
  let chosen: string | null = null;
  /** Shown once after a meal: the pet chewing, then happy, plus confetti when it grew a stage. */
  let moodNow: Mood | null = null;
  let celebrate = false;
  let detach: (() => void)[] = [];

  const pets = () => store.pets(childId);
  /** The pet that eats: the one growing up, or (all grown, none left to hatch) the one picked. */
  const feeder = (all: Pet[]): Pet | undefined => {
    const active = activePet(all);
    if (active) return active;
    if (freeSpecies(all).length > 0 || all.length === 0) return undefined;
    return all.find((p) => p.id === chosen) ?? all[0];
  };
  const asleep = () => store.mealsOn(childId, deps.today()) >= MEALS_PER_DAY;

  const petBox = (p: Pet, main: boolean, mood: Mood) => {
    const stage = stageOf(p);
    const box = el(
      main ? "div" : "button",
      { class: `pet ${main ? "main" : "side"}`, ariaLabel: p.name } as never,
      stage === "egg" ? eggSvg(p.species) : petSvg(p.species, stage, mood),
      el("span", { class: "pet-name" }, p.name),
    );
    box.dataset.pet = p.id;
    if (!main)
      box.addEventListener("click", () => {
        if (busy) return;
        chosen = p.id;
        paint();
      });
    return box;
  };

  const picker = (all: Pet[]): HTMLElement => {
    if (picking) {
      const species = picking;
      return el(
        "div",
        { class: "picker" },
        el("div", { class: "picker-title" }, "Đặt tên cho bạn ấy"),
        el(
          "div",
          { class: "names" },
          ...freeNames(all).map((n) =>
            el("button", {
              class: "name-pick",
              onclick: () => {
                store.addPet(childId, species, n, Date.now());
                picking = null;
                paint();
                speech.speak(eggWaitSay(n));
              },
            }, n),
          ),
        ),
      );
    }
    return el(
      "div",
      { class: "picker" },
      el("div", { class: "picker-title" }, all.length === 0 ? "Chọn một quả trứng" : "Quả trứng mới!"),
      el(
        "div",
        { class: "eggs" },
        ...freeSpecies(all).map((s, i) =>
          el(
            "button",
            {
              class: "egg-pick",
              ariaLabel: `Quả trứng số ${i + 1}`,
              onclick: () => {
                picking = s;
                paint();
                speech.speak(PICK_NAME);
              },
            },
            eggSvg(s),
          ),
        ),
      ),
    );
  };

  const feed = async (food: FoodId) => {
    if (busy || !alive) return;
    const pet = feeder(pets());
    if (!pet || stageOf(pet) === "egg") return;
    if (asleep()) {
      speech.speak(sleepySay(pet.name));
      return;
    }
    if (store.basket(childId)[food] <= 0) return;
    busy = true;
    const before = stageOf(pet);
    store.feed(childId, pet.id, food, deps.today());
    moodNow = "eating";
    paint();
    await Promise.all([speech.sayAll([YUM]), deps.wait(EAT_MS)]);
    if (!alive) return;
    busy = false;
    const now = pets().find((p) => p.id === pet.id)!;
    const grew = stageOf(now) !== before;
    const full = asleep();
    moodNow = full ? "sleep" : "happy";
    celebrate = grew;
    const next = paint();
    const said: string[] = [];
    if (grew) said.push(growSay(pet.name));
    if (full) said.push(fullSay(pet.name));
    else if (next.length && feeder(pets())?.id !== pet.id) said.push(...next); // grown up: a new egg to pick
    if (said.length) void speech.sayAll(said);
  };

  /** Draws the screen from the store; returns what the pet would say on arrival. */
  const paint = (): string[] => {
    for (const d of detach) d();
    detach = [];
    const all = pets();
    const active = activePet(all);
    const eater = feeder(all);
    const say: string[] = [];

    const yard = el("div", { class: `yard${celebrate ? " celebrate" : ""}` });
    const side = all.filter((p) => p.id !== eater?.id && stageOf(p) === "adult");
    const below: HTMLElement[] = [];

    if (!eater && !active) {
      yard.append(el("div", { class: "yard-side" }, ...side.map((p) => petBox(p, false, "happy"))));
      below.push(picker(all));
      say.push(all.length === 0 ? PICK_EGG : NEW_EGG);
    } else if (eater && stageOf(eater) === "egg") {
      const egg = petBox(eater, true, "idle");
      yard.append(el("div", { class: "yard-side" }, ...side.map((p) => petBox(p, false, "happy"))), egg);
      if (eater.hatchPending) {
        egg.querySelector(".egg-svg")!.classList.add("shake");
        void hatchSoon(eater);
      } else {
        say.push(eggWaitSay(eater.name));
        below.push(el("div", { class: "home-note" }, `🎮 Chơi xong một lượt là ${eater.name} nở đó!`));
      }
    } else if (eater) {
      const sleeping = asleep();
      const mood: Mood = moodNow ?? (sleeping ? "sleep" : "hungry");
      const main = petBox(eater, true, mood);
      yard.append(el("div", { class: "yard-side" }, ...side.map((p) => petBox(p, false, "happy"))), main);

      const meals = store.mealsOn(childId, deps.today());
      const dots = el("div", { class: "meals", ariaLabel: `Hôm nay đã ăn ${meals}/${MEALS_PER_DAY} bữa` }, "Hôm nay ");
      for (let i = 0; i < MEALS_PER_DAY; i++) dots.append(el("span", { class: `meal${i < meals ? " full" : ""}` }, i < meals ? "🍽️" : ""));
      below.push(dots);

      const toNext = mealsToNext(eater);
      if (toNext !== null) {
        const stage = stageOf(eater);
        const from = stage === "baby" ? 0 : STAGE_AT.young;
        const to = stage === "baby" ? STAGE_AT.young : STAGE_AT.adult;
        const pct = Math.round((100 * (eater.growth - from)) / (to - from));
        const text = stage === "baby" ? `Còn ${toNext} bữa nữa là ${eater.name} lớn thêm` : `Còn ${toNext} bữa nữa là thành ${findSpecies(eater.species).title} lớn`;
        below.push(el("div", { class: "grow" }, el("span", {}, text), el("div", { class: "bar-track" }, el("i", { style: `width:${pct}%` } as never))));
      }

      const basket = store.basket(childId);
      const tray = el("div", { class: "food-tray" }, el("span", { class: "food-tray-icon" }, "🧺"));
      const have = FOODS.filter((f) => basket[f.id] > 0);
      if (have.length === 0) tray.append(el("span", { class: "food-empty" }, "Giỏ trống, đi chợ mua đồ ăn nhé"));
      for (const f of have) {
        const b = el("button", { class: "food", ariaLabel: `Cho ăn ${f.name}`, onclick: () => void feed(f.id) }, f.icon, el("small", {}, `×${basket[f.id]}`));
        tray.append(b);
        detach.push(makeDraggable(b, () => [main], (t) => {
          if (t === main) void feed(f.id);
          return false;
        }));
      }
      if (have.length > 0)
        tray.append(el("span", { class: "food-hint" }, sleeping ? `💤 ${eater.name} ngủ rồi, mai ăn tiếp nhé` : "← kéo hoặc bấm để cho ăn"));
      below.push(tray);

      if (sleeping) say.push(fullSay(eater.name));
      else {
        const today = deps.today();
        if (eater.growth > 0 && meals === 0 && store.mealsOn(childId, dayBefore(today)) === 0) say.push(MISS_YOU);
        say.push(hungrySay(eater.name));
        if (have.length === 0) say.push(BASKET_EMPTY);
      }
    }

    const actions = el(
      "div",
      { class: "home-actions" },
      el("button", { class: "pill pill-main pill-big", onclick: () => deps.navigate({ name: "grades", childId }) }, "🎮 Chơi kiếm tiền"),
      el("button", { class: "pill pill-blue pill-big", onclick: () => deps.navigate({ name: "shop", childId }) }, "🏪 Đi chợ"),
    );

    root.replaceChildren(
      header(eater && stageOf(eater) !== "egg" ? `Nhà của ${eater.name}` : "Nhà của bé", () => deps.navigate({ name: "children" }), rightSide(deps, childId)),
      el("main", { class: "page home" }, yard, ...below, actions),
    );
    moodNow = null;
    celebrate = false;
    return say;
  };

  const hatchSoon = async (egg: Pet) => {
    busy = true;
    await deps.wait(HATCH_MS);
    if (!alive) return;
    store.hatch(childId, egg.id);
    busy = false;
    moodNow = "happy";
    celebrate = true;
    paint();
    speech.speak(hatchSay(egg.name));
  };

  void speech.sayAll(paint());
  return () => {
    alive = false;
    for (const d of detach) d();
  };
}
