import { el, header, rightSide, type Deps } from "../ui";

/** Held this long, the ⚙️ opens the parent area; a child tapping it by chance gets nowhere. */
const HOLD_MS = 2000;

/** ⚙️ for parents: opens only after a 2-second hold (mouse, finger, or Enter/Space held down). */
function parentGate(deps: Deps): HTMLElement {
  const b = el("button", { class: "parent-gate", ariaLabel: "Dành cho bố mẹ: nhấn giữ 2 giây", title: "Bố mẹ: nhấn giữ 2 giây" }, el("span", { class: "gate-fill" }), el("span", { class: "gate-icon" }, "⚙️"));
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    clearTimeout(timer);
    timer = undefined;
    b.classList.remove("holding");
  };
  const start = () => {
    stop();
    b.classList.add("holding");
    timer = setTimeout(() => {
      stop();
      deps.navigate({ name: "parent" });
    }, HOLD_MS);
  };
  b.addEventListener("pointerdown", (e) => {
    if (e.button === 0) start();
  });
  for (const type of ["pointerup", "pointerleave", "pointercancel", "keyup", "blur"]) b.addEventListener(type, stop);
  b.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && !e.repeat) start();
    if (e.key === "Enter" || e.key === " ") e.preventDefault();
  });
  b.addEventListener("contextmenu", (e) => e.preventDefault());
  return b;
}
import { WHO_SAY } from "../voice/phrases";
import { AVATARS, openEditPerson } from "./edit-person";

export function renderChildren(root: HTMLElement, deps: Deps) {
  const rerender = () => renderChildren(root, deps);
  const list = el("div", { class: "kids" });
  for (const k of deps.store.listChildren()) {
    list.append(
      el(
        "div",
        { class: "kid-wrap" },
        el(
          "button",
          { class: "kid", onclick: () => deps.navigate({ name: "home", childId: k.id }) },
          el("span", { class: "kid-avatar" }, k.avatar),
          el("span", { class: "kid-name" }, k.name),
        ),
        el("button", { class: "kid-edit", ariaLabel: `Sửa ${k.name}`, onclick: () => openEditPerson(deps, k, rerender) }, "✏️"),
      ),
    );
  }
  list.append(
    el(
      "button",
      {
        class: "kid kid-add",
        onclick: () => {
          const name = window.prompt("Tên của bé?")?.trim();
          if (!name) return;
          const avatar = AVATARS[deps.store.listChildren().length % AVATARS.length];
          const child = deps.store.addChild(name, avatar);
          rerender();
          openEditPerson(deps, child, rerender, { isNew: true });
        },
      },
      el("span", { class: "kid-avatar" }, "+"),
      el("span", { class: "kid-name" }, "Thêm bé"),
    ),
  );
  root.replaceChildren(header("Ai học hôm nay?", null, rightSide(deps, undefined, parentGate(deps))), el("main", { class: "page" }, list));
  deps.speech.speak(WHO_SAY);
}
