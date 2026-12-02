import { choicesFor } from "../learn/choices";
import { el } from "../ui";
import { appleGroup } from "./apples";
import type { Game } from "./types";

const CHOICES = 3;

/** Game 1: count the apples, then click the right number. */
export const countPick: Game = {
  id: "dem-chon",
  title: "Đếm rồi chọn",
  icon: "🖱️",
  skill: "Bấm chuột",
  mount(area, q) {
    const { fact } = q;
    let finished = false;
    const buttons = choicesFor(fact.sum, CHOICES, q.rng).map((n) => {
      const b = el("button", { class: "choice", ariaLabel: String(n) }, String(n));
      b.onclick = () => {
        if (finished || b.disabled) return;
        const out = q.answer(n);
        if (out === "retry") {
          b.disabled = true;
          void q.hintCount();
        } else if (out === "correct" || out === "reveal") {
          finished = true;
          b.classList.add(out === "correct" ? "right" : "wrong");
        }
      };
      return b;
    });
    area.replaceChildren(
      el("div", { class: "count-groups" }, appleGroup(fact.a, "red"), el("span", { class: "plus" }, "+"), appleGroup(fact.b, "green")),
      el("div", { class: "equation small" }, `${fact.a} + ${fact.b} = ?`),
      el("div", { class: "choices" }, ...buttons),
    );
    return () => {};
  },
};
