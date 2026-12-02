import { el, header, rightSide, type Deps } from "../ui";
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
          { class: "kid", onclick: () => deps.navigate({ name: "grades", childId: k.id }) },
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
  root.replaceChildren(header("Ai học hôm nay?", null, rightSide(deps)), el("main", { class: "page" }, list));
  deps.speech.speak(WHO_SAY);
}
