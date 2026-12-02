import { el } from "../ui";

/** A group of `n` apples (red for the first number, green for the second); 0 is an empty dashed box. */
export function appleGroup(n: number, color: "red" | "green"): HTMLElement {
  const g = el("div", { class: `apples ${color}${n === 0 ? " empty" : ""}` });
  for (let i = 0; i < n; i++) g.append(el("span", { class: "apple" }, color === "red" ? "🍎" : "🍏"));
  return g;
}
