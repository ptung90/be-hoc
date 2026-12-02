// @vitest-environment jsdom
import { renderChildren } from "../src/screens/children";
import { openEditPerson } from "../src/screens/edit-person";
import { renderJoin } from "../src/screens/join";
import { renderParent } from "../src/screens/parent";
import { createFamily, formatCode, saveFamily, savedFamily } from "../src/sync/family";
import { createStore } from "../src/store";
import { buttons, byText, flush, testDeps } from "./dom-helpers";
import { MemStorage, mulberry32 } from "./helpers";
import { createMemBackend } from "./mem-remote";

const press = (t: HTMLElement, type: string) => t.dispatchEvent(new MouseEvent(type, { bubbles: true, button: 0 }));

function mount(over: Parameters<typeof testDeps>[0] = {}) {
  const t = testDeps(over);
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  return { ...t, root };
}

/** Device A has started a family with Bin in it. */
async function familyOnA(backend: ReturnType<typeof createMemBackend>) {
  const a = createStore(new MemStorage());
  a.addChild("Bin", "🐯");
  return createFamily(a, new MemStorage(), backend.factory("A"), mulberry32(3));
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("the gear opens the parent area only after a 2-second hold", () => {
  vi.useFakeTimers();
  const s = mount();
  renderChildren(s.root, s.deps);
  const gear = s.root.querySelector<HTMLElement>(".parent-gate")!;
  gear.click();
  press(gear, "pointerdown");
  vi.advanceTimersByTime(1900);
  press(gear, "pointerup");
  vi.advanceTimersByTime(1000);
  expect(s.routes).toEqual([]);
  press(gear, "pointerdown");
  vi.advanceTimersByTime(2000);
  expect(s.routes).toEqual([{ name: "parent" }]);
});

test("the edit sheet has no delete button any more", () => {
  const s = mount();
  const k = s.deps.store.addChild("Bin", "🐯");
  openEditPerson(s.deps, k, () => {});
  expect(buttons(document.body).some((b) => b.textContent === "Xoá")).toBe(false);
});

test("deleting a child asks first and hides them", () => {
  const s = mount();
  const k = s.deps.store.addChild("Bin", "🐯");
  const asked = vi.spyOn(window, "confirm").mockReturnValue(true);
  renderParent(s.root, s.deps);
  byText(s.root, "Xoá")!.click();
  expect(asked.mock.calls[0][0]).toBe("Xoá Bin trên tất cả các máy? Thú, tiền và tiến độ của Bin sẽ mất.");
  expect(s.deps.store.listChildren()).toEqual([]);
  expect(s.root.textContent).not.toContain("Bin");
  expect(k.id).toBeTruthy();
});

test("saying no to the question keeps the child", () => {
  const s = mount();
  s.deps.store.addChild("Bin", "🐯");
  vi.spyOn(window, "confirm").mockReturnValue(false);
  renderParent(s.root, s.deps);
  byText(s.root, "Xoá")!.click();
  expect(s.deps.store.listChildren()).toHaveLength(1);
});

test("without Firebase the family section explains how to set it up", () => {
  const s = mount();
  renderParent(s.root, s.deps);
  expect(s.root.textContent).toContain("Chưa cài đồng bộ. Xem docs/firebase-setup.md.");
  expect(byText(s.root, "Tạo gia đình")).toBeUndefined();
});

test("create family shows the code and a QR", async () => {
  const backend = createMemBackend();
  const storage = new MemStorage();
  const s = mount({ family: { factory: backend.factory("A"), storage } });
  s.deps.store.addChild("Bin", "🐯");
  renderParent(s.root, s.deps);
  byText(s.root, "Tạo gia đình")!.click();
  await flush();
  const shown = s.root.querySelector(".family-code-shown")!.textContent!;
  expect(shown).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  expect(s.root.querySelector(".family-qr svg")).not.toBeNull();
  expect(s.root.textContent).toContain("Máy khác: quét mã QR hoặc nhập mã này");
  expect(formatCode(savedFamily(storage)!)).toBe(shown);
  expect(backend.docs(savedFamily(storage)!).map((d) => d.name)).toEqual(["Bin"]);
});

test("join by typing a code merges and reports names", async () => {
  const backend = createMemBackend();
  const code = await familyOnA(backend);
  const s = mount({ family: { factory: backend.factory("B"), storage: new MemStorage() } });
  s.deps.store.addChild("bin", "🦊");
  renderParent(s.root, s.deps);
  s.root.querySelector<HTMLInputElement>(".family-code")!.value = formatCode(code).toLowerCase();
  byText(s.root, "Vào gia đình")!.click();
  await flush();
  expect(s.root.textContent).toContain("Đã gộp: Bin");
  expect(s.root.querySelector(".family-code-shown")!.textContent).toBe(formatCode(code));
  expect(s.deps.store.listChildren().map((c) => c.name)).toEqual(["Bin"]);
});

test("joining an unknown family or with no network says so", async () => {
  const backend = createMemBackend();
  const s = mount({ family: { factory: backend.factory("B"), storage: new MemStorage() } });
  renderParent(s.root, s.deps);
  s.root.querySelector<HTMLInputElement>(".family-code")!.value = "ABCD-EFGH-JKLM";
  byText(s.root, "Vào gia đình")!.click();
  await flush();
  expect(s.root.textContent).toContain("Không tìm thấy gia đình");
  backend.setOnline("B", false);
  byText(s.root, "Vào gia đình")!.click();
  await flush();
  expect(s.root.textContent).toContain("Cần có mạng để vào gia đình");
});

test("a join link asks before joining", async () => {
  const backend = createMemBackend();
  const code = await familyOnA(backend);
  const storage = new MemStorage();
  const s = mount({ family: { factory: backend.factory("B"), storage } });
  renderJoin(s.root, s.deps, { name: "join", code: formatCode(code) });
  await flush();
  expect(s.root.textContent).toContain(`Vào gia đình ${formatCode(code)}?`);
  expect(savedFamily(storage)).toBeNull();
  byText(s.root, "Vào")!.click();
  await flush();
  expect(savedFamily(storage)).toBe(code);
  expect(s.deps.store.listChildren().map((c) => c.name)).toEqual(["Bin"]);
  byText(s.root, "Ai học hôm nay")!.click();
  expect(s.routes).toEqual([{ name: "children" }]);
});

test("a broken join link says so and offers the way back", () => {
  const s = mount({ family: { factory: createMemBackend().factory("B"), storage: new MemStorage() } });
  renderJoin(s.root, s.deps, { name: "join", code: "xyz" });
  expect(byText(s.root, "Vào")).toBeUndefined();
  byText(s.root, "Ai học hôm nay")!.click();
  expect(s.routes).toEqual([{ name: "children" }]);
});

test("a join link for the family this device is already in goes straight to the children", () => {
  const storage = new MemStorage();
  saveFamily(storage, "ABCDEFGHJKLM");
  const s = mount({ family: { factory: createMemBackend().factory("B"), storage } });
  renderJoin(s.root, s.deps, { name: "join", code: "ABCD-EFGH-JKLM" });
  expect(s.routes).toEqual([{ name: "children" }]);
});
