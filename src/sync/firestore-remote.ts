import type { FirebaseOptions } from "firebase/app";
import type { Firestore } from "firebase/firestore";
import { cleanDoc } from "../store";
import type { ChildDoc, Op } from "./ops";
import type { Remote, RemoteFactory } from "./remote";

type FS = typeof import("firebase/firestore");

/** Marks a counter change while ops are folded into one write. */
class Inc {
  constructor(public by: number) {}
}
type Tree = { [k: string]: unknown };
const isTree = (x: unknown): x is Tree => typeof x === "object" && x !== null && !Array.isArray(x) && !(x instanceof Inc);

/**
 * Folds ops into one nested object for `setDoc(…, { merge: true })`. It is built as nested maps, never
 * dotted field paths, because keys such as "3+4" or "2026-12-02" must stay whole. Two changes to the
 * same counter in one write are added together.
 */
export function nestOps(ops: Op[], increment: (n: number) => unknown): Tree {
  const root: Tree = {};
  for (const op of ops) {
    let at = root;
    for (const key of op.path.slice(0, -1)) {
      if (!isTree(at[key])) at[key] = {};
      at = at[key] as Tree;
    }
    const last = op.path[op.path.length - 1];
    if (op.kind === "set") at[last] = JSON.parse(JSON.stringify(op.value ?? null));
    else {
      const prev = at[last];
      at[last] = prev instanceof Inc ? new Inc(prev.by + op.by) : typeof prev === "number" ? prev + op.by : new Inc(op.by);
    }
  }
  const finish = (t: Tree): Tree =>
    Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v instanceof Inc ? increment(v.by) : isTree(v) ? finish(v) : v]));
  return finish(root);
}

/**
 * Snapshot filter: before the server has answered once in this visit, a cached snapshot may hold
 * only part of the family (or half-built documents), so it must not replace what this device has.
 */
export function serverGate(): (fromCache: boolean) => boolean {
  let heard = false;
  return (fromCache) => (heard ||= !fromCache);
}

/** Firestore behind the Remote interface. Firebase is only downloaded the first time a family is used. */
export function firestoreRemote(config: FirebaseOptions): RemoteFactory {
  let ready: Promise<{ fs: FS; db: Firestore }> | null = null;
  const boot = () =>
    (ready ??= (async () => {
      const [app, auth, fs] = await Promise.all([import("firebase/app"), import("firebase/auth"), import("firebase/firestore")]);
      const fbApp = app.initializeApp(config);
      const db = fs.initializeFirestore(fbApp, {
        localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }),
        ignoreUndefinedProperties: true,
      });
      const a = auth.getAuth(fbApp);
      await a.authStateReady();
      if (!a.currentUser) {
        // Offline on the very first visit: try again when the network is back.
        const signIn = (): Promise<unknown> =>
          auth.signInAnonymously(a).catch(() => window.addEventListener("online", () => void signIn(), { once: true }));
        await signIn();
      }
      return { fs, db };
    })().catch((e) => {
      ready = null; // e.g. the Firebase chunk failed to load: let the next try start over
      throw e;
    }));

  return async (code) => {
    const { fs, db } = await boot();
    const family = fs.doc(db, "families", code);
    const children = fs.collection(db, "families", code, "children");
    const toDocs = (snap: import("firebase/firestore").QuerySnapshot): ChildDoc[] =>
      snap.docs.map((d) => cleanDoc(d.id, { ...d.data(), id: d.id })).filter((d): d is ChildDoc => d !== null);
    const remote: Remote = {
      exists: async () => (await fs.getDocFromServer(family)).exists(),
      async create() {
        await fs.getDocFromServer(family); // rejects when offline, instead of waiting forever
        await fs.setDoc(family, { created: Date.now() });
      },
      fetchChildren: async () => toDocs(await fs.getDocsFromServer(children)),
      apply(childId, ops) {
        fs.setDoc(fs.doc(children, childId), nestOps(ops, fs.increment), { merge: true }).catch((e) => console.warn("sync", e));
      },
      subscribe(cb) {
        const pass = serverGate();
        return fs.onSnapshot(
          children,
          (snap) => {
            if (pass(snap.metadata.fromCache)) cb(toDocs(snap));
          },
          (e) => console.warn("sync", e),
        );
      },
    };
    return remote;
  };
}
