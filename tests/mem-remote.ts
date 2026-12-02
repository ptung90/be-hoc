import type { Remote, RemoteFactory } from "../src/sync/remote";
import { applyOps, emptyDoc, type ChildDoc, type Op } from "../src/sync/ops";

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/**
 * An in-memory stand-in for Firestore shared by several "devices". Like Firestore, a device's own
 * writes show up for it at once (even offline), writes made offline reach the server when the device
 * comes back, and counters are added on the server, so concurrent increments add up.
 */
export function createMemBackend() {
  const families = new Map<string, Map<string, ChildDoc>>();
  type Device = {
    online: boolean;
    /** The server state this device last saw before going offline. */
    seen: Map<string, Map<string, ChildDoc>>;
    queue: { code: string; childId: string; ops: Op[] }[];
    subs: { code: string; cb: (docs: ChildDoc[]) => void }[];
  };
  const devices = new Map<string, Device>();
  const device = (id: string) => {
    let d = devices.get(id);
    if (!d) devices.set(id, (d = { online: true, seen: new Map(), queue: [], subs: [] }));
    return d;
  };

  const write = (code: string, childId: string, ops: Op[]) => {
    const fam = families.get(code) ?? new Map<string, ChildDoc>();
    families.set(code, fam);
    let doc = fam.get(childId);
    if (!doc) fam.set(childId, (doc = emptyDoc(childId, "", "?", 0)));
    applyOps(doc, ops);
  };
  /** What a device sees: the server's docs (as last seen, when offline) plus its own writes still waiting to be sent. */
  const view = (d: Device, code: string): ChildDoc[] => {
    const base = (d.online ? families.get(code) : d.seen.get(code)) ?? new Map<string, ChildDoc>();
    const docs = new Map([...base].map(([k, v]) => [k, clone(v)]));
    for (const q of d.queue) {
      if (q.code !== code) continue;
      let doc = docs.get(q.childId);
      if (!doc) docs.set(q.childId, (doc = emptyDoc(q.childId, "", "?", 0)));
      applyOps(doc, q.ops);
    }
    return [...docs.values()];
  };
  const tell = (d: Device, code: string) => {
    for (const s of d.subs) if (s.code === code) queueMicrotask(() => s.cb(view(d, code)));
  };
  const tellAll = (code: string) => {
    for (const d of devices.values()) if (d.online) tell(d, code);
  };

  const factory = (deviceId: string): RemoteFactory => async (code) => {
    const d = device(deviceId);
    const needNet = () => {
      if (!d.online) throw new Error("offline");
    };
    const remote: Remote = {
      async exists() {
        needNet();
        return families.has(code);
      },
      async create() {
        needNet();
        if (!families.has(code)) families.set(code, new Map());
      },
      async fetchChildren() {
        needNet();
        return [...(families.get(code)?.values() ?? [])].map(clone);
      },
      apply(childId, ops) {
        if (d.online) {
          write(code, childId, ops);
          tellAll(code);
        } else {
          d.queue.push({ code, childId, ops: clone(ops) });
          tell(d, code);
        }
      },
      subscribe(cb) {
        const sub = { code, cb };
        d.subs.push(sub);
        tell(d, code);
        return () => {
          d.subs = d.subs.filter((s) => s !== sub);
        };
      },
    };
    return remote;
  };

  return {
    factory,
    setOnline(deviceId: string, on: boolean) {
      const d = device(deviceId);
      d.online = on;
      if (!on) {
        d.seen = new Map([...families].map(([c, fam]) => [c, new Map([...fam].map(([k, v]) => [k, clone(v)]))]));
        return;
      }
      const codes = new Set(d.queue.map((q) => q.code));
      for (const q of d.queue) write(q.code, q.childId, q.ops);
      d.queue = [];
      for (const c of codes) tellAll(c);
      for (const s of d.subs) tell(d, s.code);
    },
    docs: (code: string) => [...(families.get(code)?.values() ?? [])].map(clone),
  };
}
