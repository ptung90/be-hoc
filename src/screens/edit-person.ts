import { el, type Deps } from "../ui";
import type { Child } from "../store";
import { PICK_AVATAR } from "../voice/phrases";

export const AVATARS = [
  "🐯", "🐰", "🐼", "🦊", "🐸", "🐵", "🦁", "🐨",
  "🐶", "🐱", "🐻", "🐷", "🐮", "🐔", "🐧", "🐙",
  "🦄", "🐲", "🦖", "🐳", "🦋", "🐝", "🐢", "🦉",
  "🚀", "⚽", "🎸", "🌈", "⭐", "🍓", "🍉", "🤖",
];

/** Full-screen sheet to pick an avatar or fix the name (removing a child is in the parent area). */
export function openEditPerson(deps: Deps, child: Child, onDone: () => void, opts: { isNew?: boolean } = {}): void {
  let avatar = child.avatar;
  const preview = el("span", { class: "edit-preview" }, avatar);

  const grid = el("div", { class: "avatar-grid" });
  const paintGrid = () => {
    for (const b of grid.children) (b as HTMLElement).classList.toggle("picked", b.textContent === avatar);
  };
  for (const a of AVATARS) {
    grid.append(
      el("button", {
        class: "avatar-pick",
        ariaLabel: `Chọn ${a}`,
        onclick: () => {
          avatar = a;
          preview.textContent = a;
          paintGrid();
        },
      }, a),
    );
  }
  paintGrid();

  const name = el("input", { class: "edit-input", value: child.name, ariaLabel: "Tên" });

  const close = () => {
    overlay.remove();
    onDone();
  };
  const save = () => {
    deps.store.updateChild(child.id, { avatar, name: name.value.trim() || child.name });
    close();
  };

  const overlay = el(
    "div",
    { class: "sheet-backdrop" },
    el(
      "div",
      { class: "sheet", role: "dialog", ariaLabel: `Sửa ${child.name}` },
      el("div", { class: "sheet-head" }, preview, el("strong", {}, "Chọn hình của bé")),
      grid,
      el("label", { class: "edit-row" }, el("span", {}, "Tên"), name),
      el(
        "div",
        { class: "sheet-actions" },
        el("button", { class: "pill", onclick: close }, "Huỷ"),
        el("button", { class: "pill pill-main", onclick: save }, "Lưu"),
      ),
    ),
  );
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });
  document.body.append(overlay);
  if (opts.isNew) deps.speech.speak(PICK_AVATAR);
}
