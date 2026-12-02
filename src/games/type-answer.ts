import { el } from "../ui";
import { TYPE_EMPTY } from "../voice/phrases";
import { createNumpad } from "./numpad";
import type { Game } from "./types";

const MAX_DIGITS = 2;

/** Game 3: type the answer with the number keys and press Enter (on-screen keys on touch devices). */
export const typeAnswer: Game = {
  id: "go-dap-an",
  title: "Gõ đáp án",
  icon: "⌨️",
  skill: "Bàn phím",
  mount(area, q) {
    const { fact } = q;
    const input = el("input", {
      class: "type-input",
      type: "text",
      inputMode: q.coarse ? "none" : "numeric",
      readOnly: q.coarse,
      autocomplete: "off",
      ariaLabel: "Đáp án",
    });
    input.setAttribute("enterkeyhint", "done");
    let finished = false;

    const clean = () => {
      input.value = input.value.replace(/\D/g, "").slice(0, MAX_DIGITS);
    };
    const shake = () => {
      input.classList.remove("shake");
      void input.offsetWidth; // restart the animation
      input.classList.add("shake");
    };
    const submit = () => {
      if (finished) return;
      if (input.value === "") {
        shake();
        q.speech.speak(TYPE_EMPTY);
        return;
      }
      const out = q.answer(Number(input.value));
      if (out === "retry") {
        input.value = "";
        shake();
        if (!q.coarse) input.focus();
      } else if (out === "correct" || out === "reveal") {
        finished = true;
        input.disabled = true;
        input.classList.add(out === "correct" ? "right" : "wrong");
      }
    };
    const press = (key: string) => {
      if (finished) return;
      if (key === "⌫" || key === "Backspace") input.value = input.value.slice(0, -1);
      else if (key === "↵" || key === "Enter") submit();
      else if (/^\d$/.test(key)) input.value = (input.value + key).slice(0, MAX_DIGITS);
    };

    input.addEventListener("input", clean);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        submit();
      }
    });
    // A child who clicked somewhere else can keep typing: keys still reach the box.
    const onWindowKey = (e: KeyboardEvent) => {
      if (e.target === input || e.ctrlKey || e.metaKey || e.altKey) return;
      // Keys keep their normal meaning in other fields, and Enter still presses a focused button or link
      // (Tab to "Quay lại", then Enter); digits typed while a button has focus still go into the box.
      const t = e.target instanceof Element ? e.target : null;
      if (t?.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "Enter" && t?.closest("button, a")) return;
      if (/^\d$/.test(e.key) || e.key === "Backspace" || e.key === "Enter") {
        e.preventDefault();
        press(e.key);
        if (!q.coarse) input.focus();
      }
    };
    window.addEventListener("keydown", onWindowKey);

    area.replaceChildren(
      el("div", { class: "equation" }, `${fact.a} + ${fact.b} = `, input),
      q.coarse
        ? createNumpad(press)
        : el("p", { class: "type-hint" }, "Gõ số rồi nhấn ", el("kbd", {}, "Enter ↵")),
    );
    if (!q.coarse) input.focus();
    return () => window.removeEventListener("keydown", onWindowKey);
  },
};
