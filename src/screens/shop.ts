import { makeDraggable } from "../games/drag";
import { noteEl } from "../money/draw";
import { canAdd, formatMoney, NO_NOTES, notesList, pay, subNotes, total, type Denom, type Notes } from "../money/notes";
import { FOODS, type FoodId } from "../pet/config";
import type { Route } from "../router";
import { el, header, rightSide, type Cleanup, type Deps } from "../ui";
import { changeSay, ENOUGH, NOT_ENOUGH, priceSay, SHOP_HELLO, shortSay, THANKS } from "../voice/phrases";

type ShopRoute = Extract<Route, { name: "shop" }>;

/** How long the "thank you" moment lasts before the next purchase can start (sound off). */
const PAID_MS = 700;

const toNotes = (list: Denom[]): Notes => {
  const n = { ...NO_NOTES };
  for (const d of list) n[d]++;
  return n;
};

/** A banknote the child can tap (or press Enter on). */
function tappable(note: HTMLElement, onTap: () => void): HTMLElement {
  note.tabIndex = 0;
  note.setAttribute("role", "button");
  note.addEventListener("click", onTap);
  note.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onTap();
    }
  });
  return note;
}

/**
 * Tiệm cô Lan (design §5.5): pick a food, hand over banknotes from the wallet onto the tray
 * (tap or drag), press "Trả tiền"; the cashier asks for more or gives change.
 */
export function renderShop(root: HTMLElement, deps: Deps, r: ShopRoute): Cleanup {
  const { childId } = r;
  const { store, speech } = deps;
  let selected: (typeof FOODS)[number] | null = null;
  /** Notes on the tray, in the order they were handed over. */
  let tray: Denom[] = [];
  let busy = false;
  let alive = true;
  let bought: FoodId | null = null;
  let detach: (() => void)[] = [];

  const select = (food: (typeof FOODS)[number]) => {
    if (busy) return;
    if (food.price > total(store.wallet(childId))) {
      speech.speak(NOT_ENOUGH);
      return;
    }
    selected = food;
    tray = [];
    bought = null;
    paint();
    speech.speak(priceSay(food.name, food.price / 1000));
  };

  const give = (d: Denom) => {
    if (!selected || busy) return;
    if (!canAdd(selected.price, toNotes(tray))) {
      speech.speak(ENOUGH);
      return;
    }
    tray = [...tray, d];
    paint();
  };

  const takeBack = (i: number) => {
    if (busy) return;
    tray = tray.filter((_, j) => j !== i);
    paint();
  };

  const payNow = async () => {
    if (!selected || busy || tray.length === 0) return;
    const given = toNotes(tray);
    const res = pay(selected.price, given);
    if (res.kind === "short") {
      speech.speak(shortSay(res.missing / 1000));
      return;
    }
    busy = true;
    store.buy(childId, given, res.change, selected.id);
    bought = selected.id;
    selected = null;
    tray = [];
    paint();
    const change = total(res.change) / 1000;
    await Promise.all([speech.sayAll(change > 0 ? [changeSay(change), THANKS] : [THANKS]), deps.wait(PAID_MS)]);
    if (alive) busy = false;
  };

  const paint = () => {
    for (const d of detach) d();
    detach = [];
    const money = total(store.wallet(childId));

    const items = el(
      "div",
      { class: "shop-items" },
      ...FOODS.map((f) => {
        const locked = f.price > money;
        const b = el(
          "button",
          {
            class: `food-item${locked ? " locked" : ""}${selected?.id === f.id ? " sel" : ""}`,
            ariaLabel: `${f.name}, ${formatMoney(f.price)}`,
            onclick: () => select(f),
          },
          el("span", { class: "food-icon" }, f.icon),
          el("span", { class: "food-price" }, locked ? `🔒 ${formatMoney(f.price)}` : formatMoney(f.price)),
        );
        b.dataset.food = f.id;
        return b;
      }),
    );

    const parts: HTMLElement[] = [items];
    if (selected) {
      const trayEl = el("div", { class: "tray", ariaLabel: "Khay đưa tiền" });
      tray.forEach((d, i) => trayEl.append(tappable(noteEl(d), () => takeBack(i))));
      trayEl.append(
        el("span", { class: "tray-sum" }, tray.length ? `${tray.map((d) => d / 1000).join(" + ")} = ${total(toNotes(tray)) / 1000} nghìn` : "Kéo tiền vào đây"),
      );
      const wallet = el("div", { class: "shop-wallet" }, el("span", { class: "shop-wallet-icon" }, "👛"));
      for (const d of notesList(subNotes(store.wallet(childId), toNotes(tray)))) {
        const n = tappable(noteEl(d), () => give(d));
        detach.push(makeDraggable(n, () => [trayEl], (t) => {
          if (t === trayEl) give(d);
          return false;
        }));
        wallet.append(n);
      }
      parts.push(
        el(
          "div",
          { class: "counter" },
          el("span", { class: "cashier" }, "👩‍🍳"),
          el("span", { class: "say-bubble" }, `${selected.icon} ${selected.name.charAt(0).toUpperCase()}${selected.name.slice(1)} giá ${formatMoney(selected.price)}. Bé đưa tiền cho cô nhé!`),
        ),
        trayEl,
        wallet,
        el("button", { class: "pill pill-main pill-big pay", disabled: tray.length === 0, onclick: () => void payNow() }, "💵 Trả tiền"),
      );
    } else {
      parts.push(
        el(
          "div",
          { class: "counter" },
          el("span", { class: "cashier" }, "👩‍🍳"),
          el("span", { class: "say-bubble" }, bought ? `Cảm ơn bé! ${FOODS.find((f) => f.id === bought)!.icon} đã vào giỏ.` : "Bé muốn mua gì nào?"),
        ),
      );
      if (bought)
        parts.push(
          el("div", { class: "bought" }, el("span", {}, FOODS.find((f) => f.id === bought)!.icon), " → 🧺"),
          el("button", { class: "pill pill-blue pill-big go-home", onclick: () => deps.navigate({ name: "home", childId }) }, "🏠 Về nhà cho ăn"),
        );
    }

    root.replaceChildren(
      header("Tiệm cô Lan", () => deps.navigate({ name: "home", childId }), rightSide(deps, childId)),
      el("main", { class: "page shop" }, ...parts),
    );
  };

  paint();
  speech.speak(SHOP_HELLO);
  return () => {
    alive = false;
    for (const d of detach) d();
  };
}
