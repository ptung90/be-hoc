import type { Route } from "./router";
import type { RemoteFactory } from "./sync/remote";
import type { Child, Store } from "./store";
import type { Speech } from "./speech";
import { SOUND_ON } from "./voice/phrases";
import { formatMoney, total } from "./money/notes";

/** Everything a screen needs; tests swap in fakes (clock, waits, randomness, touch-only device). */
export type Deps = {
  store: Store;
  speech: Speech;
  navigate(r: Route): void;
  now(): number;
  wait(ms: number): Promise<void>;
  rng(): number;
  /** True on touch-only devices (no mouse, usually no keyboard), e.g. iPad. */
  coarse(): boolean;
  /** Today's local date "YYYY-MM-DD" (meals reset each day); read it when it is needed, the day can change. */
  today(): string;
  /** Family sync: `factory` is null when Firebase is not set up; `storage` keeps the family code. */
  family: { factory: RemoteFactory | null; storage: Storage | null };
};
/** A screen renders into root and may return a cleanup function. */
export type Cleanup = (() => void) | void;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> & { class?: string } = {},
  ...children: (Node | string | null | undefined)[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  const { class: cls, ...rest } = props;
  if (cls) e.className = cls;
  Object.assign(e, rest);
  for (const c of children) if (c != null) e.append(c);
  return e;
}

export function header(title: string, back: (() => void) | null, extra?: Node): HTMLElement {
  return el(
    "header",
    { class: "bar" },
    back ? el("button", { class: "back", ariaLabel: "Quay lại", onclick: back }, "‹") : el("span", { class: "back-spacer" }),
    el("h1", {}, title),
    extra ?? el("span", { class: "back-spacer" }),
  );
}

export const findChild = (deps: Deps, childId: string): Child | undefined =>
  deps.store.listChildren().find((c) => c.id === childId);

/** 🔊/🔇 toggle for the voice; remembered on this device. */
export function soundToggle(deps: Deps): HTMLElement {
  const b = el("button", { class: "sound-toggle" });
  const paint = () => {
    const on = deps.store.soundOn();
    b.textContent = on ? "🔊" : "🔇";
    b.ariaLabel = on ? "Tắt âm thanh" : "Bật âm thanh";
    b.classList.toggle("off", !on);
  };
  b.onclick = () => {
    const on = !deps.store.soundOn();
    deps.store.setSoundOn(on);
    deps.speech.setEnabled(on);
    if (on) {
      deps.speech.unlock(); // we are inside a click: best moment for Safari
      deps.speech.speak(SOUND_ON);
    }
    paint();
  };
  paint();
  return b;
}

/** Top-right badge showing who is learning; click to switch child. */
export function whoBadge(deps: Deps, childId: string): HTMLElement {
  const c = findChild(deps, childId);
  return el(
    "button",
    { class: "who", ariaLabel: `Đang học: ${c?.name ?? ""}. Bấm để đổi bé`, onclick: () => deps.navigate({ name: "children" }) },
    el("span", { class: "who-avatar" }, c?.avatar ?? "?"),
    el("span", { class: "who-name" }, c?.name ?? ""),
  );
}

/** The child's money, shown in the top bar of their screens. */
export function walletChip(deps: Deps, childId: string): HTMLElement {
  const money = formatMoney(total(deps.store.wallet(childId)));
  return el("span", { class: "wallet-chip", ariaLabel: `Ví: ${money}` }, "👛 ", el("b", {}, money));
}

/** Right side of the top bar: optional extras, the wallet and who is learning when known, the sound toggle. */
export function rightSide(deps: Deps, childId?: string, ...extra: Node[]): HTMLElement {
  return el(
    "div",
    { class: "bar-right" },
    ...extra,
    childId ? walletChip(deps, childId) : null,
    soundToggle(deps),
    childId ? whoBadge(deps, childId) : null,
  );
}
