import { el } from "../ui";

/** Big on-screen number keys for devices without a keyboard: 1–9, ⌫, 0, ↵. */
export function createNumpad(onKey: (key: string) => void): HTMLElement {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "↵"];
  return el(
    "div",
    { class: "numpad" },
    ...keys.map((k) =>
      el("button", { class: k === "↵" ? "key key-enter" : "key", ariaLabel: k === "⌫" ? "Xoá" : k === "↵" ? "Enter" : k, onclick: () => onKey(k) }, k),
    ),
  );
}
