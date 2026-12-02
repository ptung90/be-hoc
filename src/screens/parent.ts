import qrcode from "qrcode-generator";
import type { Child } from "../store";
import { createFamily, formatCode, joinFamily, parseCode, savedFamily } from "../sync/family";
import { el, header, type Cleanup, type Deps } from "../ui";

/** A family code must not be guessable, so it comes from the browser's crypto, never from the game's RNG. */
export const secureRandom = (): number => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

/** The link another device opens (or scans) to join: "…/be-hoc/#/gia-dinh/<code>". */
export const joinLink = (code: string): string => `${location.origin}${location.pathname}#/gia-dinh/${code}`;

/** The family code as a QR code (an <svg> that scales with its box). */
export function qrEl(text: string): HTMLElement {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const box = el("div", { class: "family-qr", ariaLabel: "Mã QR để máy khác vào gia đình" });
  box.innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  return box;
}

type Note = { text: string; error: boolean } | null;

/** "Bố mẹ" (design §5.6): remove a child on every device, and start or join the family. */
export function renderParent(root: HTMLElement, deps: Deps): Cleanup {
  const { store } = deps;
  const { factory, storage } = deps.family;
  let alive = true;
  let busy = false;
  let note: Note = null;
  let typed = "";

  const remove = (k: Child) => {
    if (!window.confirm(`Xoá ${k.name} trên tất cả các máy? Thú, tiền và tiến độ của ${k.name} sẽ mất.`)) return;
    store.removeChild(k.id);
    paint();
  };

  const run = async (job: () => Promise<Note>) => {
    if (busy || !factory) return;
    busy = true;
    note = { text: "Đang kết nối…", error: false };
    paint();
    let result: Note;
    try {
      result = await job();
    } catch {
      result = { text: "Cần có mạng để tạo gia đình", error: true };
    }
    busy = false;
    if (!alive) return;
    note = result;
    paint();
  };

  const create = () =>
    run(async () => {
      await createFamily(store, storage, factory!, secureRandom);
      return null;
    });

  const join = () => {
    const code = parseCode(typed);
    if (!code) {
      note = { text: "Mã gia đình có 12 chữ và số, ví dụ ABCD-EFGH-JKLM", error: true };
      paint();
      return;
    }
    void run(async () => {
      const res = await joinFamily(store, storage, factory!, code);
      if (!res.ok) return { text: res.reason === "not-found" ? "Không tìm thấy gia đình" : "Cần có mạng để vào gia đình", error: true };
      return res.merged.length ? { text: `Đã gộp: ${res.merged.join(", ")}`, error: false } : null;
    });
  };

  const familyPart = (): (HTMLElement | null)[] => {
    if (!factory) return [el("p", { class: "parent-hint" }, "Chưa cài đồng bộ. Xem docs/firebase-setup.md.")];
    const msg = note ? el("p", { class: note.error ? "family-msg error" : "family-msg" }, note.text) : null;
    const code = savedFamily(storage);
    if (code)
      return [
        el("p", { class: "parent-hint" }, "Máy khác: quét mã QR hoặc nhập mã này"),
        el("div", { class: "family-show" }, qrEl(joinLink(code)), el("strong", { class: "family-code-shown" }, formatCode(code))),
        msg,
      ];
    const input = el("input", {
      class: "edit-input family-code",
      value: typed,
      placeholder: "ABCD-EFGH-JKLM",
      ariaLabel: "Mã gia đình",
      autocomplete: "off" as AutoFill,
      spellcheck: false,
      oninput: () => (typed = input.value),
      onkeydown: (e: KeyboardEvent) => {
        if (e.key === "Enter") join();
      },
    });
    return [
      el("p", { class: "parent-hint" }, "Đồng bộ các máy trong nhà: máy đầu tiên tạo gia đình, các máy khác vào bằng mã."),
      el("button", { class: "pill pill-main", disabled: busy, onclick: () => void create() }, "Tạo gia đình"),
      el(
        "div",
        { class: "family-join" },
        input,
        el("button", {
          class: "pill pill-blue",
          disabled: busy,
          onclick: () => {
            typed = input.value;
            join();
          },
        }, "Vào gia đình"),
      ),
      msg,
    ];
  };

  const paint = () => {
    const kids = store.listChildren();
    root.replaceChildren(
      header("Bố mẹ", () => deps.navigate({ name: "children" })),
      el(
        "main",
        { class: "page parent" },
        el(
          "section",
          { class: "parent-card" },
          el("h2", {}, "Các bé"),
          kids.length
            ? el(
                "ul",
                { class: "parent-kids" },
                ...kids.map((k) =>
                  el(
                    "li",
                    {},
                    el("span", { class: "parent-kid-avatar" }, k.avatar),
                    el("span", { class: "parent-kid-name" }, k.name),
                    el("button", { class: "pill pill-danger", ariaLabel: `Xoá ${k.name}`, onclick: () => remove(k) }, "Xoá"),
                  ),
                ),
              )
            : el("p", { class: "parent-hint" }, "Chưa có bé nào."),
        ),
        el("section", { class: "parent-card" }, el("h2", {}, "Gia đình"), ...familyPart()),
      ),
    );
  };

  paint();
  return () => {
    alive = false;
  };
}
