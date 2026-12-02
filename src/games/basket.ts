import { choicesFor } from "../learn/choices";
import type { Fact } from "../math/addition";
import { el } from "../ui";
import { BASKET_GREEN, BASKET_NUMBER, BASKET_RED } from "../voice/phrases";
import { makeDraggable } from "./drag";
import type { Game } from "./types";

export type BasketState = { phase: "red" | "green" | "number" | "done"; red: number; green: number };

const CARDS = 4;

/** Red apples first (the first number); a second number of 0 skips the green apples. */
export const startBasket = (_f: Fact): BasketState => ({ phase: "red", red: 0, green: 0 });

/** One apple dropped into the basket; only the colour of the current step counts. */
export function dropApple(s: BasketState, color: "red" | "green", f: Fact): BasketState {
  if (color !== s.phase) return s;
  if (color === "red") {
    const red = s.red + 1;
    return { ...s, red, phase: red < f.a ? "red" : f.b > 0 ? "green" : "number" };
  }
  const green = s.green + 1;
  return { ...s, green, phase: green < f.b ? "green" : "number" };
}

const PROMPT = { red: BASKET_RED, green: BASKET_GREEN, number: BASKET_NUMBER } as const;

/** Game 2: drag the apples into the basket, then drag the right number into the box. */
export const basket: Game = {
  id: "bo-gio",
  title: "Bỏ vào giỏ",
  icon: "✋",
  skill: "Kéo thả",
  mount(area, q) {
    const { fact } = q;
    let state = startBasket(fact);
    const detach: (() => void)[] = [];

    const tree = (n: number, color: "red" | "green") => {
      const t = el("div", { class: `tree ${color}${n === 0 ? " empty" : ""}` });
      for (let i = 0; i < n; i++) t.append(el("span", { class: "apple" }, color === "red" ? "🍎" : "🍏"));
      return t;
    };
    const redTree = tree(fact.a, "red");
    const greenTree = tree(fact.b, "green");
    const inBasket = el("div", { class: "basket-apples" });
    const basketEl = el("div", { class: "basket" }, inBasket, el("span", { class: "basket-icon" }, "🧺"));
    const slot = el("span", { class: "slot" }, "?");
    const cards = el("div", { class: "cards-row" });

    const paint = () => {
      redTree.classList.toggle("dim", state.phase !== "red");
      greenTree.classList.toggle("dim", state.phase !== "green");
      cards.classList.toggle("dim", state.phase !== "number");
      basketEl.classList.toggle("full", state.phase === "number" || state.phase === "done");
    };
    const remind = () => {
      if (state.phase !== "done") q.speech.speak(PROMPT[state.phase]);
    };

    for (const [treeEl, color] of [[redTree, "red"], [greenTree, "green"]] as const) {
      for (const apple of treeEl.querySelectorAll<HTMLElement>(".apple")) {
        const off = makeDraggable(apple, () => [basketEl], (target) => {
          if (target !== basketEl) return false;
          if (color !== state.phase) {
            remind();
            return false;
          }
          const before = state.phase;
          state = dropApple(state, color, fact);
          off();
          apple.classList.remove("draggable");
          inBasket.append(apple);
          paint();
          if (state.phase !== before && q.firstQuestion) remind();
          return true;
        });
        detach.push(off);
      }
    }

    for (const n of choicesFor(fact.sum, CARDS, q.rng)) {
      const card = el("span", { class: "card-num", ariaLabel: String(n) }, String(n));
      detach.push(
        makeDraggable(card, () => [slot], (target) => {
          if (target !== slot) return false;
          if (state.phase !== "number") {
            remind();
            return false;
          }
          const out = q.answer(n);
          if (out !== "correct" && out !== "reveal") return false;
          state = { ...state, phase: "done" };
          slot.textContent = String(n);
          slot.classList.add(out === "correct" ? "right" : "wrong");
          card.classList.add("used");
          paint();
          return true;
        }),
      );
      cards.append(card);
    }

    paint();
    area.replaceChildren(
      el("div", { class: "orchard" }, redTree, greenTree, basketEl),
      el("div", { class: "equation small" }, `${fact.a} + ${fact.b} = `, slot),
      cards,
    );
    return () => detach.forEach((d) => d());
  },
};
