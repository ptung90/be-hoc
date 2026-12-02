// @vitest-environment jsdom
import { fewestNotes, NO_NOTES, total } from "../src/money/notes";
import { renderShop } from "../src/screens/shop";
import { changeSay, ENOUGH, NOT_ENOUGH, priceSay, shortSay } from "../src/voice/phrases";
import { flush, recordingSpeech, testDeps } from "./dom-helpers";

function setup(money: number | typeof NO_NOTES, opts: { wait?: () => Promise<void> } = {}) {
  const rec = recordingSpeech();
  const t = testDeps({ speech: rec.speech, ...(opts.wait ? { wait: opts.wait } : {}) });
  const { store } = t.deps;
  const k = store.addChild("Bin", "🐯").id;
  store.earn(k, typeof money === "number" ? fewestNotes(money) : money);
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  renderShop(root, t.deps, { name: "shop", childId: k });
  const item = (name: string) => root.querySelector<HTMLButtonElement>(`.food-item[data-food="${name}"]`)!;
  const walletNote = (d: number) => root.querySelector<HTMLElement>(`.shop-wallet .note[data-denom="${d}"]`)!;
  const trayNotes = () => [...root.querySelectorAll<HTMLElement>(".tray .note")].map((n) => Number(n.dataset.denom));
  const payBtn = () => root.querySelector<HTMLButtonElement>(".pay")!;
  return { ...t, rec, store, k, root, item, walletNote, trayNotes, payBtn };
}

test("items too dear are locked", () => {
  const s = setup(5000);
  const locked = [...s.root.querySelectorAll<HTMLElement>(".food-item.locked")].map((b) => b.dataset.food);
  expect(locked).toEqual(["com-nam", "ca", "dui-ga"]);
  s.item("ca").click();
  expect(s.rec.said.at(-1)).toBe(NOT_ENOUGH);
  expect(s.root.querySelector(".tray")).toBeNull();
});

test("exact payment buys the food", async () => {
  const s = setup(8000);
  s.item("ca").click();
  expect(s.rec.said.at(-1)).toBe(priceSay("cá", 7));
  expect(s.payBtn().disabled).toBe(true);
  s.walletNote(5000).click();
  s.walletNote(2000).click();
  expect(s.trayNotes()).toEqual([5000, 2000]);
  expect(s.root.querySelector(".tray-sum")!.textContent).toBe("5 + 2 = 7 nghìn");
  s.payBtn().click();
  await flush();
  expect(s.store.basket(s.k).ca).toBe(1);
  expect(total(s.store.wallet(s.k))).toBe(1000);
  expect(s.root.querySelector(".wallet-chip")!.textContent).toContain("1.000đ");
});

test("short payment asks for more", async () => {
  const s = setup(8000);
  s.item("ca").click();
  s.walletNote(5000).click();
  s.payBtn().click();
  await flush();
  expect(s.rec.said.at(-1)).toBe(shortSay(2));
  expect(s.store.basket(s.k).ca).toBe(0);
  expect(s.trayNotes()).toEqual([5000]);
});

test("paying more gives change", async () => {
  const s = setup(10000);
  s.item("ca").click();
  s.walletNote(10000).click();
  s.payBtn().click();
  await flush();
  expect(s.store.wallet(s.k)).toEqual({ ...NO_NOTES, 2000: 1, 1000: 1 });
  expect(s.store.basket(s.k).ca).toBe(1);
  expect(s.rec.said).toContain(changeSay(3));
});

test("the tray refuses notes once the price is covered", () => {
  const s = setup(8000);
  s.item("ca").click();
  s.walletNote(5000).click();
  s.walletNote(2000).click();
  s.walletNote(1000).click();
  expect(s.trayNotes()).toEqual([5000, 2000]);
  expect(s.rec.said.at(-1)).toBe(ENOUGH);
});

test("a note on the tray goes back to the wallet when tapped", () => {
  const s = setup(8000);
  s.item("ca").click();
  s.walletNote(5000).click();
  s.root.querySelector<HTMLElement>(".tray .note")!.click();
  expect(s.trayNotes()).toEqual([]);
  expect(s.walletNote(5000)).not.toBeNull();
});

test("choosing another food returns the tray to the wallet", () => {
  const s = setup(8000);
  s.item("ca").click();
  s.walletNote(5000).click();
  s.item("tao").click();
  expect(s.trayNotes()).toEqual([]);
  expect(s.rec.said.at(-1)).toBe(priceSay("táo", 2));
});

test("double click on pay buys once", async () => {
  const s = setup(10000);
  s.item("tao").click();
  s.walletNote(10000).click();
  const pay = s.payBtn();
  pay.click();
  pay.click();
  await flush();
  expect(s.store.basket(s.k).tao).toBe(1);
  expect(total(s.store.wallet(s.k))).toBe(8000);
});

test("a note can be dragged onto the tray", () => {
  const s = setup(8000);
  s.item("ca").click();
  const tray = s.root.querySelector<HTMLElement>(".tray")!;
  tray.getBoundingClientRect = () => ({ left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100, x: 0, y: 0, toJSON() {} }) as DOMRect;
  const note = s.walletNote(5000);
  note.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 500, clientY: 500, button: 0 }));
  window.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 50, clientY: 50 }));
  window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: 50, clientY: 50 }));
  note.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  expect(s.trayNotes()).toEqual([5000]);
});

test("back goes to the pet's home", () => {
  const s = setup(0);
  s.root.querySelector<HTMLButtonElement>(".back")!.click();
  expect(s.routes).toEqual([{ name: "home", childId: s.k }]);
});
