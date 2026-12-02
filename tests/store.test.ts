import { createStore } from "../src/store";
import { NEW_PROGRESS } from "../src/learn/progress";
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

test("removeChild drops their progress and records", () => {
  const s = new MemStorage();
  const st = createStore(s);
  const c = st.addChild("Bin", "🐯");
  st.setFactProgress(c.id, L, "1+1", { streak: 3, missed: false });
  st.offerRecord(c.id, L, "dem-chon", 50_000);
  st.removeChild(c.id);
  expect(st.listChildren()).toEqual([]);
  expect(s.getItem("be-hoc:v1")).not.toContain(c.id);
});

test.each(["{oops", '{"children": 5}', "null", "[]"])("unreadable data %s starts fresh", (raw) => {
  const s = new MemStorage();
  s.setItem("be-hoc:v1", raw);
  const st = createStore(s);
  expect(st.listChildren()).toEqual([]);
  const c = st.addChild("Bin", "🐯");
  expect(st.factProgress(c.id, L, "1+1")).toEqual(NEW_PROGRESS);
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
