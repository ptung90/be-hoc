import { activePet } from "../pet/pet";
import type { Store } from "../store";
import { applyOps, emptyDoc, type ChildDoc, type Op } from "./ops";
import type { RemoteFactory } from "./remote";

/** No 0/O or 1/I, so a code read aloud or copied by hand comes out right. */
export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LEN = 12;

export function makeCode(rng: () => number): string {
  let s = "";
  for (let i = 0; i < CODE_LEN; i++) s += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)];
  return s;
}

/** "ABCD-EFGH-JKLM" */
export const formatCode = (code: string): string => code.match(/.{1,4}/g)!.join("-");

/** Accepts what a parent types or scans: spaces, dashes and lower case are fine. */
export function parseCode(input: string): string | null {
  const c = input.replace(/[\s-]/g, "").toUpperCase();
  return c.length === CODE_LEN && [...c].every((ch) => CODE_ALPHABET.includes(ch)) ? c : null;
}

export const FAMILY_KEY = "be-hoc:family";

export function savedFamily(storage: Storage | null): string | null {
  try {
    return parseCode(storage?.getItem(FAMILY_KEY) ?? "");
  } catch {
    return null;
  }
}

export function saveFamily(storage: Storage | null, code: string | null): void {
  try {
    if (code) storage?.setItem(FAMILY_KEY, code);
    else storage?.removeItem(FAMILY_KEY);
  } catch {
    // storage blocked: the family is kept for this visit only
  }
}

export const normName = (s: string): string => s.trim().replace(/\s+/g, " ").toLowerCase();

const counterOps = (field: "wallet" | "basket" | "meals", m: Record<string, number>): Op[] =>
  Object.entries(m)
    .filter(([, n]) => typeof n === "number" && n !== 0)
    .map(([k, n]) => ({ kind: "inc", path: [field, k], by: n }));

/** Pet fields are overwritten one by one, and growth is added, so a pet never gets its growth twice. */
const petOps = (pets: ChildDoc["pets"]): Op[] =>
  Object.values(pets).flatMap((p) => [
    ...Object.entries(p)
      .filter(([k]) => k !== "growth")
      .map(([k, v]): Op => ({ kind: "set", path: ["pets", p.id, k], value: v })),
    ...(p.growth ? [{ kind: "inc", path: ["pets", p.id, "growth"], by: p.growth } as Op] : []),
  ]);

const progressOps = (progress: ChildDoc["progress"]): Op[] =>
  Object.entries(progress).flatMap(([lesson, facts]) =>
    Object.entries(facts).map(([fact, p]): Op => ({ kind: "set", path: ["progress", lesson, fact], value: p })),
  );

const recordOps = (records: ChildDoc["records"]): Op[] =>
  Object.entries(records).flatMap(([lesson, games]) =>
    Object.entries(games).map(([game, ms]): Op => ({ kind: "set", path: ["records", lesson, game], value: ms })),
  );

/** Every op needed to rebuild `doc` on the server (counters are added, so this is for a doc not yet there). */
export function docToOps(doc: ChildDoc): Op[] {
  const ops: Op[] = [
    { kind: "set", path: ["id"], value: doc.id },
    { kind: "set", path: ["name"], value: doc.name },
    { kind: "set", path: ["avatar"], value: doc.avatar },
    { kind: "set", path: ["created"], value: doc.created },
  ];
  if (doc.deleted !== undefined) ops.push({ kind: "set", path: ["deleted"], value: doc.deleted });
  return [
    ...ops,
    ...progressOps(doc.progress),
    ...recordOps(doc.records),
    ...counterOps("wallet", doc.wallet),
    ...counterOps("basket", doc.basket),
    ...counterOps("meals", doc.meals),
    ...petOps(doc.pets),
  ];
}

export type MergePlan = { uploads: { childId: string; ops: Op[] }[]; merged: { name: string; into: string }[] };

/** The ops that bring one local child into the family child with the same name. */
function mergeOps(local: ChildDoc, fam: ChildDoc): Op[] {
  const ops: Op[] = [];
  for (const [lesson, facts] of Object.entries(local.progress))
    for (const [fact, p] of Object.entries(facts)) {
      const f = fam.progress[lesson]?.[fact];
      const value = f ? { streak: Math.max(f.streak, p.streak), missed: f.missed || p.missed } : p;
      if (!f || value.streak !== f.streak || value.missed !== f.missed) ops.push({ kind: "set", path: ["progress", lesson, fact], value });
    }
  for (const [lesson, games] of Object.entries(local.records))
    for (const [game, ms] of Object.entries(games)) {
      const best = (fam.records[lesson] as Record<string, number> | undefined)?.[game];
      if (typeof ms === "number" && (best === undefined || ms < best)) ops.push({ kind: "set", path: ["records", lesson, game], value: ms });
    }
  ops.push(...counterOps("wallet", local.wallet), ...counterOps("basket", local.basket), ...counterOps("meals", local.meals));
  if (Object.keys(fam.pets).length === 0) ops.push(...petOps(local.pets));
  else {
    // The family's pet stays; the growth earned on this device goes to the pet still growing.
    const grown = Object.values(local.pets).reduce((n, p) => n + (p.growth || 0), 0);
    const target = activePet(Object.values(fam.pets).sort((a, b) => a.born - b.born));
    if (grown > 0 && target) ops.push({ kind: "inc", path: ["pets", target.id, "growth"], by: grown });
  }
  return ops;
}

/** How this device's children join the family: same name → merged into the family child, else added. */
export function mergePlan(local: ChildDoc[], family: ChildDoc[]): MergePlan {
  const plan: MergePlan = { uploads: [], merged: [] };
  const live = family.filter((d) => d.deleted === undefined);
  for (const l of local) {
    if (l.deleted !== undefined) continue;
    const fam = live.find((d) => normName(d.name) === normName(l.name));
    if (fam) {
      plan.uploads.push({ childId: fam.id, ops: mergeOps(l, fam) });
      plan.merged.push({ name: fam.name, into: fam.id });
    } else plan.uploads.push({ childId: l.id, ops: docToOps(l) });
  }
  return plan;
}

/** Starts a family from this device: every child here goes up, and the store keeps in sync from now on. */
export async function createFamily(store: Store, storage: Storage | null, factory: RemoteFactory, rng: () => number): Promise<string> {
  const code = makeCode(rng);
  const remote = await factory(code);
  await remote.create();
  for (const u of mergePlan(store.docs(), []).uploads) remote.apply(u.childId, u.ops);
  saveFamily(storage, code);
  store.attach(remote);
  return code;
}

export type JoinResult = { ok: true; merged: string[] } | { ok: false; reason: "not-found" | "offline" };

/** Joins an existing family: this device's children are merged in by name, then the family's data replaces what is here. */
export async function joinFamily(store: Store, storage: Storage | null, factory: RemoteFactory, code: string): Promise<JoinResult> {
  let family: ChildDoc[];
  let remote: Awaited<ReturnType<RemoteFactory>>;
  try {
    remote = await factory(code);
    if (!(await remote.exists())) return { ok: false, reason: "not-found" };
    family = await remote.fetchChildren();
  } catch {
    return { ok: false, reason: "offline" };
  }
  const plan = mergePlan(store.docs(), family);
  const result = new Map(family.map((d) => [d.id, d]));
  for (const u of plan.uploads) {
    remote.apply(u.childId, u.ops);
    let doc = result.get(u.childId);
    if (!doc) result.set(u.childId, (doc = emptyDoc(u.childId, "", "?", 0)));
    applyOps(doc, u.ops);
  }
  store.replaceAll([...result.values()]);
  saveFamily(storage, code);
  store.attach(remote);
  return { ok: true, merged: plan.merged.map((m) => m.name) };
}
