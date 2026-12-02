import { createStore, type Store } from "../src/store";
import { fewestNotes, total } from "../src/money/notes";
import {
  CODE_ALPHABET, createFamily, formatCode, joinFamily, makeCode, mergePlan, parseCode, savedFamily,
} from "../src/sync/family";
import { emptyDoc } from "../src/sync/ops";
import { flush } from "./dom-helpers";
import { MemStorage, mulberry32 } from "./helpers";
import { createMemBackend } from "./mem-remote";

const L = "toan1-cong10";

function twoDevices() {
  const backend = createMemBackend();
  const sa = new MemStorage();
  const sb = new MemStorage();
  const a = createStore(sa);
  const b = createStore(sb);
  return { backend, a, b, sa, sb };
}

/** A creates a family with Bin; B joins it (B has no children of its own). */
async function joined() {
  const t = twoDevices();
  const bin = t.a.addChild("Bin", "🐯").id;
  const code = await createFamily(t.a, t.sa, t.backend.factory("A"), mulberry32(1));
  const res = await joinFamily(t.b, t.sb, t.backend.factory("B"), code);
  await flush();
  return { ...t, bin, code, res };
}

const walletTotal = (s: Store, id: string) => total(s.wallet(id));

test("codes are readable and parse back", () => {
  const c = makeCode(mulberry32(7));
  expect(c).toHaveLength(12);
  expect([...c].every((ch) => CODE_ALPHABET.includes(ch))).toBe(true);
  expect(formatCode(c)).toMatch(/^.{4}-.{4}-.{4}$/);
  expect(parseCode(` ${formatCode(c).toLowerCase()} `)).toBe(c);
  expect(parseCode("abc")).toBeNull();
  expect(parseCode("0000-1111-OOOO")).toBeNull();
});

test("creating a family uploads this device's children", async () => {
  const t = twoDevices();
  const bin = t.a.addChild("Bin", "🐯").id;
  t.a.setFactProgress(bin, L, "1+1", { streak: 2, missed: false });
  t.a.earn(bin, fewestNotes(5000));
  const code = await createFamily(t.a, t.sa, t.backend.factory("A"), mulberry32(1));
  expect(savedFamily(t.sa)).toBe(code);
  const docs = t.backend.docs(code);
  expect(docs.map((d) => d.name)).toEqual(["Bin"]);
  expect(docs[0].progress[L]["1+1"]).toEqual({ streak: 2, missed: false });
  expect(docs[0].wallet["5000"]).toBe(1);
});

test("joining merges a child with the same name", async () => {
  const t = twoDevices();
  const binA = t.a.addChild("Bin", "🐯").id;
  t.a.setFactProgress(binA, L, "1+1", { streak: 3, missed: false });
  t.a.offerRecord(binA, L, "go-dap-an", 60_000);
  t.a.earn(binA, fewestNotes(5000));
  const code = await createFamily(t.a, t.sa, t.backend.factory("A"), mulberry32(1));

  const binB = t.b.addChild("bin ", "🦊").id;
  t.b.setFactProgress(binB, L, "1+1", { streak: 1, missed: false });
  t.b.setFactProgress(binB, L, "2+2", { streak: 0, missed: true });
  t.b.offerRecord(binB, L, "go-dap-an", 50_000);
  t.b.earn(binB, fewestNotes(2000));
  const res = await joinFamily(t.b, t.sb, t.backend.factory("B"), code);
  await flush();

  expect(res).toEqual({ ok: true, merged: ["Bin"] });
  for (const s of [t.a, t.b]) {
    expect(s.listChildren()).toEqual([{ id: binA, name: "Bin", avatar: "🐯" }]);
    expect(s.factProgress(binA, L, "1+1")).toEqual({ streak: 3, missed: false });
    expect(s.factProgress(binA, L, "2+2")).toEqual({ streak: 0, missed: true });
    expect(s.record(binA, L, "go-dap-an")).toBe(50_000);
    expect(walletTotal(s, binA)).toBe(7000);
  }
  expect(savedFamily(t.sb)).toBe(code);
});

test("a child with another name joins as a new child", async () => {
  const t = twoDevices();
  t.a.addChild("Bin", "🐯");
  const code = await createFamily(t.a, t.sa, t.backend.factory("A"), mulberry32(1));
  const na = t.b.addChild("Na", "🐰").id;
  const res = await joinFamily(t.b, t.sb, t.backend.factory("B"), code);
  await flush();
  expect(res).toEqual({ ok: true, merged: [] });
  expect(t.a.listChildren().map((c) => c.name)).toEqual(["Bin", "Na"]);
  expect(t.b.listChildren().find((c) => c.name === "Na")!.id).toBe(na);
});

test("joining with an unknown code says not-found, offline says offline", async () => {
  const t = twoDevices();
  expect(await joinFamily(t.b, t.sb, t.backend.factory("B"), "ABCDEFGHJKLM")).toEqual({ ok: false, reason: "not-found" });
  t.backend.setOnline("B", false);
  expect(await joinFamily(t.b, t.sb, t.backend.factory("B"), "ABCDEFGHJKLM")).toEqual({ ok: false, reason: "offline" });
  expect(savedFamily(t.sb)).toBeNull();
});

test("a change on one device reaches the other", async () => {
  const j = await joined();
  let heard = 0;
  j.b.subscribe(() => heard++);
  j.a.earn(j.bin, fewestNotes(3000));
  await flush();
  expect(walletTotal(j.b, j.bin)).toBe(3000);
  expect(heard).toBeGreaterThan(0);
});

test("a device's own writes do not count as news from elsewhere", async () => {
  const j = await joined();
  let heard = 0;
  j.a.subscribe(() => heard++);
  j.a.earn(j.bin, fewestNotes(3000));
  await flush();
  expect(heard).toBe(0);
  expect(walletTotal(j.a, j.bin)).toBe(3000);
});

test("offline earnings from two devices add up", async () => {
  const j = await joined();
  j.backend.setOnline("B", false);
  j.a.earn(j.bin, fewestNotes(2000));
  j.b.earn(j.bin, fewestNotes(5000));
  await flush();
  expect(walletTotal(j.b, j.bin)).toBe(5000);
  j.backend.setOnline("B", true);
  await flush();
  expect(walletTotal(j.a, j.bin)).toBe(7000);
  expect(walletTotal(j.b, j.bin)).toBe(7000);
});

test("late increments do not bring a deleted child back", async () => {
  const j = await joined();
  j.backend.setOnline("B", false);
  j.b.earn(j.bin, fewestNotes(1000));
  j.a.removeChild(j.bin);
  j.backend.setOnline("B", true);
  await flush();
  expect(j.a.listChildren()).toEqual([]);
  expect(j.b.listChildren()).toEqual([]);
});

test("progress saved on one device shows on the other after a reload", async () => {
  const j = await joined();
  j.b.setFactProgress(j.bin, L, "3+4", { streak: 2, missed: false });
  await flush();
  expect(createStore(j.sa).factProgress(j.bin, L, "3+4")).toEqual({ streak: 2, missed: false });
});

test("mergePlan takes pets from this device only when the family child has none", () => {
  const fam = emptyDoc("f1", "Bin", "🐯", 1);
  const local = emptyDoc("l1", "BIN", "🦊", 2);
  local.pets.p1 = { id: "p1", species: "meo", name: "Bông", growth: 7, hatched: true, hatchPending: false, born: 1 };
  const plan = mergePlan([local], [fam]);
  expect(plan.merged).toEqual([{ name: "Bin", into: "f1" }]);
  const ops = plan.uploads[0].ops;
  expect(plan.uploads[0].childId).toBe("f1");
  expect(ops).toContainEqual({ kind: "inc", path: ["pets", "p1", "growth"], by: 7 });
  fam.pets.p9 = { ...local.pets.p1, id: "p9", growth: 3 };
  const ops2 = mergePlan([local], [fam]).uploads[0].ops.filter((o) => o.path[0] === "pets");
  // The family's pet stays, and the growth this device earned is added to it.
  expect(ops2).toEqual([{ kind: "inc", path: ["pets", "p9", "growth"], by: 7 }]);
});

test("changes made while the family is still connecting are sent once it connects", async () => {
  const backend = createMemBackend();
  const a = createStore(new MemStorage());
  const bin = a.addChild("Bin", "🐯").id;
  const code = await createFamily(a, new MemStorage(), backend.factory("A"), mulberry32(1));
  // Device B was in the family already and boots: the store is used before the remote is ready.
  const sb = new MemStorage();
  const b0 = createStore(sb);
  await joinFamily(b0, sb, backend.factory("B"), code);
  const b = createStore(sb);
  b.awaitRemote();
  b.earn(bin, fewestNotes(4000));
  b.attach(await backend.factory("B")(code));
  await flush();
  expect(walletTotal(a, bin)).toBe(4000);
  expect(walletTotal(b, bin)).toBe(4000);
});

test("changes waiting for the family survive a reload and are sent when it connects", async () => {
  const backend = createMemBackend();
  const a = createStore(new MemStorage());
  const bin = a.addChild("Bin", "🐯").id;
  const code = await createFamily(a, new MemStorage(), backend.factory("A"), mulberry32(1));
  const sb = new MemStorage();
  await joinFamily(createStore(sb), sb, backend.factory("B"), code);
  // B boots, earns, but the family never connects before the tab closes.
  const b1 = createStore(sb);
  b1.awaitRemote();
  b1.earn(bin, fewestNotes(3000));
  // Next visit: it connects this time.
  const b2 = createStore(sb);
  b2.awaitRemote();
  b2.attach(await backend.factory("B")(code));
  await flush();
  expect(walletTotal(a, bin)).toBe(3000);
  expect(walletTotal(b2, bin)).toBe(3000);
  // Sent once only.
  const b3 = createStore(sb);
  b3.awaitRemote();
  b3.attach(await backend.factory("B")(code));
  await flush();
  expect(walletTotal(a, bin)).toBe(3000);
});
