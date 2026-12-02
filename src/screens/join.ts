import type { Route } from "../router";
import { formatCode, joinFamily, parseCode, savedFamily } from "../sync/family";
import { el, header, type Cleanup, type Deps } from "../ui";

type JoinRoute = Extract<Route, { name: "join" }>;

/** Opened from the QR code or link "#/gia-dinh/<code>": asks before joining that family. */
export function renderJoin(root: HTMLElement, deps: Deps, r: JoinRoute): Cleanup {
  const code = parseCode(r.code);
  const { factory, storage } = deps.family;
  const current = savedFamily(storage);
  if (code && current === code) {
    deps.navigate({ name: "children" });
    return;
  }
  let alive = true;
  let busy = false;

  const toKids = () => el("button", { class: "pill pill-main pill-big", onclick: () => deps.navigate({ name: "children" }) }, "👧 Ai học hôm nay?");
  const show = (...parts: (HTMLElement | null)[]) =>
    root.replaceChildren(
      header("Vào gia đình", () => deps.navigate({ name: "children" })),
      el("main", { class: "page join" }, el("section", { class: "parent-card" }, ...parts)),
    );

  const go = async () => {
    if (busy || !code || !factory) return;
    busy = true;
    show(el("p", { class: "join-ask" }, "Đang vào gia đình…"));
    const res = await joinFamily(deps.store, storage, factory, code);
    busy = false;
    if (!alive) return;
    if (res.ok)
      show(
        el("p", { class: "join-ask" }, `Đã vào gia đình ${formatCode(code)} 🎉`),
        res.merged.length ? el("p", { class: "family-msg" }, `Đã gộp: ${res.merged.join(", ")}`) : null,
        toKids(),
      );
    else if (res.reason === "not-found") show(el("p", { class: "family-msg error" }, "Không tìm thấy gia đình"), toKids());
    else
      show(
        el("p", { class: "family-msg error" }, "Cần có mạng để vào gia đình"),
        el("button", { class: "pill pill-blue pill-big", onclick: () => void go() }, "Thử lại"),
        toKids(),
      );
  };

  if (!code) show(el("p", { class: "family-msg error" }, "Đường link này không có mã gia đình đúng."), toKids());
  else if (!factory) show(el("p", { class: "family-msg error" }, "Bản này chưa cài đồng bộ."), toKids());
  else
    show(
      el("p", { class: "join-ask" }, `Vào gia đình ${formatCode(code)}?`),
      el("p", { class: "parent-hint" }, "Các bé trên máy này sẽ được đưa vào gia đình; bé trùng tên được gộp làm một."),
      current ? el("p", { class: "family-msg error" }, `Máy này đang ở gia đình ${formatCode(current)}, sẽ chuyển sang gia đình mới.`) : null,
      el("div", { class: "join-actions" }, el("button", { class: "pill pill-main pill-big", onclick: () => void go() }, "Vào"), el("button", { class: "pill pill-big", onclick: () => deps.navigate({ name: "children" }) }, "Thôi")),
    );

  return () => {
    alive = false;
  };
}
