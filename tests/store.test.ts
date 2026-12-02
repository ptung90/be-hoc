import { createStore } from "../src/store";
import { NEW_PROGRESS } from "../src/learn/progress";
import { fewestNotes, NO_NOTES, total } from "../src/money/notes";
import { MemStorage } from "./helpers";

const L = "toan1-cong10";

test("children are listed in insertion order and persist", () => {
  const s = new MemStorage();
  const a = createStore(s);
  const bin = a.addChild("Bin", "🐯");
  a.addChild("Na", "🐰");
  expect(a.listChildren().map((c) => c.name)).toEqual(["Bin", "Na"]);
  const b = createStore(s);
  expect(b.listChildren()).toEqual(a.listChildren());
  expect(b.listChildren()[0].id).toBe(bin.id);
});

test("updateChild changes only the given keys", () => {
  const st = createStore(new MemStorage());
  const c = st.addChild("Bin", "🐯");
  st.updateChild(c.id, { avatar: "🦊" });
  expect(st.listChildren()[0]).toEqual({ id: c.id, name: "Bin", avatar: "🦊" });
  st.updateChild(c.id, { name: "Bin Bin" });
  expect(st.listChildren()[0]).toEqual({ id: c.id, name: "Bin Bin", avatar: "🦊" });
});

test("fact progress defaults to new and round-trips", () => {
  const s = new MemStorage();
  const st = createStore(s);
  const c = st.addChild("Bin", "🐯");
  expect(st.factProgress(c.id, L, "3+4")).toEqual(NEW_PROGRESS);
  st.setFactProgress(c.id, L, "3+4", { streak: 2, missed: true });
  expect(createStore(s).factProgress(c.id, L, "3+4")).toEqual({ streak: 2, missed: true });
  expect(st.factProgress(c.id, L, "3+5")).toEqual(NEW_PROGRESS);
});

test("offerRecord keeps only the best time", () => {
  const st = createStore(new MemStorage());
  const c = st.addChild("Bin", "🐯");
  expect(st.record(c.id, L, "go-dap-an")).toBeUndefined();
  expect(st.offerRecord(c.id, L, "go-dap-an", 90_000)).toBe(true);
  expect(st.offerRecord(c.id, L, "go-dap-an", 95_000)).toBe(false);
  expect(st.offerRecord(c.id, L, "go-dap-an", 80_000)).toBe(true);
  expect(st.record(c.id, L, "go-dap-an")).toBe(80_000);
});

test("records are per child, lesson and game", () => {
  const st = createStore(new MemStorage());
  const a = st.addChild("Bin", "🐯");
  const b = st.addChild("Na", "🐰");
  st.offerRecord(a.id, L, "dem-chon", 50_000);
  expect(st.record(b.id, L, "dem-chon")).toBeUndefined();
  expect(st.record(a.id, L, "bo-gio")).toBeUndefined();
  expect(st.record(a.id, "other", "dem-chon")).toBeUndefined();
});

test("removeChild hides the child everywhere and remembers the deletion", () => {
  const s = new MemStorage();
  const st = createStore(s);
  const c = st.addChild("Bin", "🐯");
  st.setFactProgress(c.id, L, "1+1", { streak: 3, missed: false });
  st.offerRecord(c.id, L, "dem-chon", 50_000);
  st.removeChild(c.id, 1234);
  expect(st.listChildren()).toEqual([]);
  expect(createStore(s).listChildren()).toEqual([]);
  expect(JSON.parse(s.getItem("be-hoc:v2")!).children[c.id].deleted).toBe(1234);
});

test.each(["v1", "v2"])("unreadable %s data starts fresh", (v) => {
  for (const raw of ["{oops", '{"children": 5}', "null", "[]"]) {
    const s = new MemStorage();
    s.setItem(`be-hoc:${v}`, raw);
    const st = createStore(s);
    expect(st.listChildren()).toEqual([]);
    const c = st.addChild("Bin", "🐯");
    expect(st.factProgress(c.id, L, "1+1")).toEqual(NEW_PROGRESS);
  }
});

test("migrates v1 data and leaves it untouched", () => {
  const s = new MemStorage();
  const v1 = JSON.stringify({
    children: [{ id: "a1", name: "Bin", avatar: "🐯" }, { id: "b2", name: "Na", avatar: "🐰" }],
    progress: { a1: { [L]: { "1+1": { streak: 3, missed: false } } } },
    records: { a1: { [L]: { "dem-chon": 50_000 } } },
    settings: { sound: false },
  });
  s.setItem("be-hoc:v1", v1);
  const st = createStore(s);
  expect(st.listChildren().map((c) => c.name)).toEqual(["Bin", "Na"]);
  expect(st.factProgress("a1", L, "1+1")).toEqual({ streak: 3, missed: false });
  expect(st.record("a1", L, "dem-chon")).toBe(50_000);
  expect(st.soundOn()).toBe(false);
  expect(s.getItem("be-hoc:v1")).toBe(v1);
  st.addChild("Mi", "🐼");
  expect(createStore(s).listChildren()).toHaveLength(3);
});

test("earn and wallet", () => {
  const st = createStore(new MemStorage());
  const c = st.addChild("Bin", "🐯");
  st.earn(c.id, fewestNotes(8000));
  st.earn(c.id, fewestNotes(8000));
  expect(total(st.wallet(c.id))).toBe(16000);
  expect(st.wallet(c.id)[5000]).toBe(2);
});

test("buy spends notes, takes change and adds food", () => {
  const st = createStore(new MemStorage());
  const c = st.addChild("Bin", "🐯");
  st.earn(c.id, fewestNotes(10000));
  st.buy(c.id, { ...NO_NOTES, 10000: 1 }, { ...NO_NOTES, 2000: 1, 1000: 1 }, "ca");
  expect(st.wallet(c.id)).toEqual({ ...NO_NOTES, 2000: 1, 1000: 1 });
  expect(st.basket(c.id).ca).toBe(1);
  expect(st.basket(c.id).tao).toBe(0);
});

test("feed eats from the basket, counts the meal and grows the pet", () => {
  const s = new MemStorage();
  const st = createStore(s);
  const c = st.addChild("Bin", "🐯");
  st.earn(c.id, fewestNotes(7000));
  st.buy(c.id, fewestNotes(7000), NO_NOTES, "ca");
  const p = st.addPet(c.id, "meo", "Bông", 10);
  st.hatch(c.id, p.id);
  st.feed(c.id, p.id, "ca", "2026-12-02");
  const again = createStore(s);
  expect(again.basket(c.id).ca).toBe(0);
  expect(again.mealsOn(c.id, "2026-12-02")).toBe(1);
  expect(again.mealsOn(c.id, "2026-12-03")).toBe(0);
  expect(again.pets(c.id)[0].growth).toBe(3);
});

test("pets are kept in birth order and hatch", () => {
  const st = createStore(new MemStorage());
  const c = st.addChild("Bin", "🐯");
  const a = st.addPet(c.id, "cun", "Mít", 20);
  const b = st.addPet(c.id, "meo", "Bông", 10);
  expect(st.pets(c.id).map((p) => p.name)).toEqual(["Bông", "Mít"]);
  expect(a).toMatchObject({ species: "cun", growth: 0, hatched: false, hatchPending: false });
  st.markHatchPending(c.id, b.id);
  expect(st.pets(c.id)[0].hatchPending).toBe(true);
  st.hatch(c.id, b.id);
  expect(st.pets(c.id)[0]).toMatchObject({ hatched: true, hatchPending: false });
});

test("reads of an unknown child are empty", () => {
  const st = createStore(new MemStorage());
  expect(st.wallet("nope")).toEqual(NO_NOTES);
  expect(st.pets("nope")).toEqual([]);
  expect(st.mealsOn("nope", "2026-12-02")).toBe(0);
  expect(st.basket("nope").ca).toBe(0);
  expect(st.factProgress("nope", L, "1+1")).toEqual(NEW_PROGRESS);
});

test("a storage that refuses writes keeps working in memory", () => {
  const s = new MemStorage();
  s.setItem = () => { throw new Error("full"); };
  const st = createStore(s);
  const c = st.addChild("Bin", "🐯");
  st.setFactProgress(c.id, L, "1+1", { streak: 1, missed: false });
  expect(st.factProgress(c.id, L, "1+1").streak).toBe(1);
  expect(createStore(null).listChildren()).toEqual([]);
});

test("sound is on until turned off", () => {
  const s = new MemStorage();
  const st = createStore(s);
  expect(st.soundOn()).toBe(true);
  st.setSoundOn(false);
  expect(createStore(s).soundOn()).toBe(false);
});
