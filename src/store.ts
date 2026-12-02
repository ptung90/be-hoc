import type { GameId } from "./curriculum";
import { NEW_PROGRESS, type FactProgress } from "./learn/progress";

export type Child = { id: string; name: string; avatar: string };

export type Store = {
  listChildren(): Child[];
  addChild(name: string, avatar: string): Child;
  /** Only the keys present in `patch` change. */
  updateChild(id: string, patch: Partial<Pick<Child, "name" | "avatar">>): void;
  /** Also forgets the child's progress and records. */
  removeChild(id: string): void;
  factProgress(childId: string, lessonId: string, factKey: string): FactProgress;
  setFactProgress(childId: string, lessonId: string, factKey: string, p: FactProgress): void;
  /** Best (shortest) round time in ms, if any. */
  record(childId: string, lessonId: string, game: GameId): number | undefined;
  /** Saves `ms` and returns true when it beats the record (or there is none yet). */
  offerRecord(childId: string, lessonId: string, game: GameId, ms: number): boolean;
  soundOn(): boolean;
  setSoundOn(on: boolean): void;
};

type PerChildLesson<T> = Record<string, Record<string, T>>;
type Data = {
  children: Child[];
  progress: PerChildLesson<Record<string, FactProgress>>;
  records: PerChildLesson<Partial<Record<GameId, number>>>;
  settings: { sound?: boolean };
};

const KEY = "be-hoc:v1";
const fresh = (): Data => ({ children: [], progress: {}, records: {}, settings: {} });
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

function load(storage: Storage | null): Data {
  try {
    const raw = storage?.getItem(KEY);
    if (raw) {
      const d: unknown = JSON.parse(raw);
      if (isObj(d) && Array.isArray(d.children)) {
        return {
          children: d.children as Child[],
          progress: isObj(d.progress) ? (d.progress as Data["progress"]) : {},
          records: isObj(d.records) ? (d.records as Data["records"]) : {},
          settings: isObj(d.settings) ? (d.settings as Data["settings"]) : {},
        };
      }
    }
  } catch {
    // unreadable or corrupt: start fresh
  }
  return fresh();
}

export function createStore(storage: Storage | null): Store {
  const data = load(storage);
  const save = () => {
    try {
      storage?.setItem(KEY, JSON.stringify(data));
    } catch {
      // storage blocked or full: keep in memory only
    }
  };
  const slot = <T>(table: PerChildLesson<T>, childId: string, lessonId: string, empty: () => T): T =>
    ((table[childId] ??= {})[lessonId] ??= empty());

  return {
    listChildren: () => data.children.map((c) => ({ ...c })),
    addChild(name, avatar) {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const child: Child = { id, name, avatar };
      data.children.push(child);
      save();
      return { ...child };
    },
    updateChild(id, patch) {
      const c = data.children.find((k) => k.id === id);
      if (!c) return;
      if (patch.name !== undefined) c.name = patch.name;
      if (patch.avatar !== undefined) c.avatar = patch.avatar;
      save();
    },
    removeChild(id) {
      data.children = data.children.filter((c) => c.id !== id);
      delete data.progress[id];
      delete data.records[id];
      save();
    },
    factProgress: (childId, lessonId, factKey) => ({ ...(data.progress[childId]?.[lessonId]?.[factKey] ?? NEW_PROGRESS) }),
    setFactProgress(childId, lessonId, factKey, p) {
      slot<Record<string, FactProgress>>(data.progress, childId, lessonId, () => ({}))[factKey] = { streak: p.streak, missed: p.missed };
      save();
    },
    record: (childId, lessonId, game) => data.records[childId]?.[lessonId]?.[game],
    offerRecord(childId, lessonId, game, ms) {
      const r = slot<Partial<Record<GameId, number>>>(data.records, childId, lessonId, () => ({}));
      const best = r[game];
      if (best !== undefined && best <= ms) return false;
      r[game] = ms;
      save();
      return true;
    },
    soundOn: () => data.settings.sound !== false,
    setSoundOn(on) {
      data.settings.sound = on;
      save();
    },
  };
}

export function defaultStore(): Store {
  let storage: Storage | null = null;
  try {
    storage = window.localStorage;
  } catch {
    storage = null;
  }
  return createStore(storage);
}
