import type { GameId } from "./curriculum";
import { NEW_PROGRESS, type FactProgress } from "./learn/progress";
import { clampNotes, DENOMS, NO_NOTES, type Notes } from "./money/notes";
import { FOODS, findFood, type FoodId, type Species } from "./pet/config";
import { growthPoints, type Pet } from "./pet/pet";
import { applyOps, emptyDoc, type ChildDoc, type Op } from "./sync/ops";
import type { Remote } from "./sync/remote";

export type Child = { id: string; name: string; avatar: string };

export type Store = {
  /** Children not deleted, oldest first. */
  listChildren(): Child[];
  addChild(name: string, avatar: string): Child;
  /** Only the keys present in `patch` change. */
  updateChild(id: string, patch: Partial<Pick<Child, "name" | "avatar">>): void;
  /** Marks the child deleted (on every device once synced); all their data is hidden. */
  removeChild(id: string, now?: number): void;
  factProgress(childId: string, lessonId: string, factKey: string): FactProgress;
  setFactProgress(childId: string, lessonId: string, factKey: string, p: FactProgress): void;
  /** Best (shortest) round time in ms, if any. */
  record(childId: string, lessonId: string, game: GameId): number | undefined;
  /** Saves `ms` and returns true when it beats the record (or there is none yet). */
  offerRecord(childId: string, lessonId: string, game: GameId, ms: number): boolean;
  soundOn(): boolean;
  setSoundOn(on: boolean): void;

  /** Banknotes in the child's wallet (never below zero). */
  wallet(childId: string): Notes;
  earn(childId: string, notes: Notes): void;
  /** One purchase: the notes handed over leave the wallet, the change comes in, the food goes in the basket. */
  buy(childId: string, given: Notes, change: Notes, food: FoodId): void;
  /** Food bought and not eaten, for every food (0 when none). */
  basket(childId: string): Record<FoodId, number>;
  mealsOn(childId: string, day: string): number;
  /** Oldest first. */
  pets(childId: string): Pet[];
  addPet(childId: string, species: Species, name: string, now: number): Pet;
  markHatchPending(childId: string, petId: string): void;
  hatch(childId: string, petId: string): void;
  /** One meal: the food leaves the basket, the day's meal count and the pet's growth go up. */
  feed(childId: string, petId: string, food: FoodId, day: string): void;
  /** Called when data changes on another device (see sync); returns the unsubscribe function. */
  subscribe(fn: () => void): () => void;
  /** Deep copies of every child document, deleted ones included (for sync). */
  docs(): ChildDoc[];
  /** Keeps this device in sync with the family: later changes are also sent, and the family's copy replaces this one when it changes. */
  attach(remote: Remote): void;
  /** Replaces every child with these documents (joining a family). */
  replaceAll(docs: ChildDoc[]): void;
  /** This device is in a family that is still connecting: changes made until `attach` are kept and sent then. */
  awaitRemote(): void;
};

type Data = { children: Record<string, ChildDoc>; settings: { sound?: boolean } };

const KEY = "be-hoc:v2";
/** Changes made while the family was still connecting, kept until they are handed to the remote. */
const OUTBOX_KEY = "be-hoc:outbox";
const OLD_KEY = "be-hoc:v1";
const fresh = (): Data => ({ children: {}, settings: {} });
type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === "object" && x !== null && !Array.isArray(x);
const obj = <T>(x: unknown): T => (isObj(x) ? x : {}) as T;
const num = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
/** JSON with sorted keys, to compare documents whatever order their fields came in. */
const stable = (v: unknown): string =>
  isObj(v) ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(",")}}` : JSON.stringify(v) ?? "null";

/** A child document read from storage or the cloud, with every map present. */
export function cleanDoc(id: string, raw: unknown): ChildDoc | null {
  if (!isObj(raw)) return null;
  const doc: ChildDoc = {
    ...emptyDoc(id, typeof raw.name === "string" ? raw.name : "", typeof raw.avatar === "string" ? raw.avatar : "?", num(raw.created)),
    progress: obj(raw.progress),
    records: obj(raw.records),
    wallet: obj(raw.wallet),
    basket: obj(raw.basket),
    meals: obj(raw.meals),
    pets: obj(raw.pets),
  };
  if (typeof raw.deleted === "number") doc.deleted = raw.deleted;
  return doc;
}

function parse(storage: Storage | null, key: string): unknown {
  try {
    const raw = storage?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null; // unreadable or corrupt
  }
}

function load(storage: Storage | null): Data {
  const v2 = parse(storage, KEY);
  if (isObj(v2) && isObj(v2.children)) {
    const children: Record<string, ChildDoc> = {};
    for (const [id, raw] of Object.entries(v2.children)) {
      const d = cleanDoc(id, raw);
      if (d) children[id] = d;
    }
    return { children, settings: obj(v2.settings) };
  }
  const v1 = parse(storage, OLD_KEY);
  if (isObj(v1) && Array.isArray(v1.children)) {
    const data = fresh();
    const progress = obj<Obj>(v1.progress);
    const records = obj<Obj>(v1.records);
    v1.children.forEach((c: unknown, i) => {
      if (!isObj(c) || typeof c.id !== "string") return;
      const d = cleanDoc(c.id, { ...c, created: i, progress: progress[c.id], records: records[c.id] });
      if (d) data.children[c.id] = d;
    });
    data.settings = obj(v1.settings);
    return data;
  }
  return fresh();
}

export function createStore(storage: Storage | null): Store {
  const data = load(storage);
  const listeners = new Set<() => void>();
  let remote: Remote | null = null;
  let unsubscribe: (() => void) | null = null;
  /** Changes waiting for the family to connect (see awaitRemote); null when not waiting. Kept in storage. */
  let unsent: { childId: string; ops: Op[] }[] | null = null;
  const saveOutbox = () => {
    try {
      if (unsent?.length) storage?.setItem(OUTBOX_KEY, JSON.stringify(unsent));
      else storage?.removeItem(OUTBOX_KEY);
    } catch {
      // storage blocked: the outbox lives for this visit only
    }
  };
  const loadOutbox = (): { childId: string; ops: Op[] }[] => {
    const raw = parse(storage, OUTBOX_KEY);
    return Array.isArray(raw) ? raw.filter((u): u is { childId: string; ops: Op[] } => isObj(u) && typeof u.childId === "string" && Array.isArray(u.ops)) : [];
  };

  const save = () => {
    try {
      storage?.setItem(KEY, JSON.stringify(data));
    } catch {
      // storage blocked or full: keep in memory only
    }
  };
  const live = (id: string): ChildDoc | undefined => {
    const d = data.children[id];
    return d && d.deleted === undefined ? d : undefined;
  };
  /** Every change goes through here: applied locally, saved, and sent to the family when there is one. */
  const commit = (childId: string, ops: Op[]) => {
    const d = data.children[childId];
    if (!d || ops.length === 0) return;
    applyOps(d, ops);
    save();
    if (remote) remote.apply(childId, ops);
    else if (unsent) {
      unsent.push({ childId, ops });
      saveOutbox();
    }
  };
  const toChildren = (docs: ChildDoc[]): Record<string, ChildDoc> => {
    const out: Record<string, ChildDoc> = {};
    for (const raw of docs) {
      const d = isObj(raw) && typeof raw.id === "string" ? cleanDoc(raw.id, raw) : null;
      if (d) out[d.id] = d;
    }
    return out;
  };
  const notesOps = (notes: Notes, sign: 1 | -1): Op[] =>
    DENOMS.filter((d) => notes[d] !== 0).map((d) => ({ kind: "inc", path: ["wallet", String(d)], by: sign * notes[d] }));

  const store: Store = {
    listChildren: () =>
      Object.values(data.children)
        .filter((d) => d.deleted === undefined)
        .sort((a, b) => a.created - b.created)
        .map((d) => ({ id: d.id, name: d.name, avatar: d.avatar })),
    addChild(name, avatar) {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const last = Math.max(-1, ...Object.values(data.children).map((d) => d.created));
      const created = Math.max(Date.now(), last + 1);
      data.children[id] = emptyDoc(id, name, avatar, created);
      commit(id, [
        { kind: "set", path: ["id"], value: id },
        { kind: "set", path: ["name"], value: name },
        { kind: "set", path: ["avatar"], value: avatar },
        { kind: "set", path: ["created"], value: created },
      ]);
      return { id, name, avatar };
    },
    updateChild(id, patch) {
      if (!live(id)) return;
      const ops: Op[] = [];
      if (patch.name !== undefined) ops.push({ kind: "set", path: ["name"], value: patch.name });
      if (patch.avatar !== undefined) ops.push({ kind: "set", path: ["avatar"], value: patch.avatar });
      commit(id, ops);
    },
    removeChild(id, now = Date.now()) {
      if (live(id)) commit(id, [{ kind: "set", path: ["deleted"], value: now }]);
    },
    factProgress: (childId, lessonId, factKey) => ({ ...(live(childId)?.progress[lessonId]?.[factKey] ?? NEW_PROGRESS) }),
    setFactProgress(childId, lessonId, factKey, p) {
      if (live(childId)) commit(childId, [{ kind: "set", path: ["progress", lessonId, factKey], value: { streak: p.streak, missed: p.missed } }]);
    },
    record: (childId, lessonId, game) => live(childId)?.records[lessonId]?.[game],
    offerRecord(childId, lessonId, game, ms) {
      if (!live(childId)) return false;
      const best = store.record(childId, lessonId, game);
      if (best !== undefined && best <= ms) return false;
      commit(childId, [{ kind: "set", path: ["records", lessonId, game], value: ms }]);
      return true;
    },
    soundOn: () => data.settings.sound !== false,
    setSoundOn(on) {
      data.settings.sound = on;
      save();
    },

    wallet(childId) {
      const w = live(childId)?.wallet;
      if (!w) return { ...NO_NOTES };
      return clampNotes({ 10000: num(w["10000"]), 5000: num(w["5000"]), 2000: num(w["2000"]), 1000: num(w["1000"]) });
    },
    earn(childId, notes) {
      if (live(childId)) commit(childId, notesOps(notes, 1));
    },
    buy(childId, given, change, food) {
      if (!live(childId)) return;
      commit(childId, [...notesOps(given, -1), ...notesOps(change, 1), { kind: "inc", path: ["basket", food], by: 1 }]);
    },
    basket(childId) {
      const b = live(childId)?.basket ?? {};
      return Object.fromEntries(FOODS.map((f) => [f.id, Math.max(0, num(b[f.id]))])) as Record<FoodId, number>;
    },
    mealsOn: (childId, day) => Math.max(0, num(live(childId)?.meals[day])),
    pets(childId) {
      const ps = Object.values(live(childId)?.pets ?? {}).filter(isObj) as Pet[];
      return ps.map((p) => ({ ...p, growth: num(p.growth), hatched: !!p.hatched, hatchPending: !!p.hatchPending })).sort((a, b) => a.born - b.born);
    },
    addPet(childId, species, name, now) {
      const pet: Pet = { id: "p" + now.toString(36) + Math.random().toString(36).slice(2, 5), species, name, growth: 0, hatched: false, hatchPending: false, born: now };
      if (live(childId)) commit(childId, [{ kind: "set", path: ["pets", pet.id], value: pet }]);
      return { ...pet };
    },
    markHatchPending(childId, petId) {
      if (live(childId)?.pets[petId]) commit(childId, [{ kind: "set", path: ["pets", petId, "hatchPending"], value: true }]);
    },
    hatch(childId, petId) {
      if (!live(childId)?.pets[petId]) return;
      commit(childId, [
        { kind: "set", path: ["pets", petId, "hatched"], value: true },
        { kind: "set", path: ["pets", petId, "hatchPending"], value: false },
      ]);
    },
    feed(childId, petId, food, day) {
      if (!live(childId)?.pets[petId]) return;
      commit(childId, [
        { kind: "inc", path: ["basket", food], by: -1 },
        { kind: "inc", path: ["meals", day], by: 1 },
        { kind: "inc", path: ["pets", petId, "growth"], by: growthPoints(findFood(food).price) },
      ]);
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
    docs: () => Object.values(data.children).map(clone),
    attach(r) {
      unsubscribe?.();
      remote = r;
      for (const u of unsent ?? loadOutbox()) r.apply(u.childId, u.ops);
      unsent = null;
      saveOutbox();
      unsubscribe = r.subscribe((docs) => {
        const next = toChildren(docs);
        // This device's own writes come back too; only news from elsewhere wakes the listeners.
        if (stable(next) === stable(data.children)) return;
        data.children = next;
        save();
        for (const fn of listeners) fn();
      });
    },
    replaceAll(docs) {
      data.children = toChildren(docs);
      save();
    },
    awaitRemote() {
      if (!remote) unsent ??= loadOutbox();
    },
  };
  return store;
}

/** The browser's localStorage, or null when it is blocked. */
export function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function defaultStore(): Store {
  return createStore(browserStorage());
}
