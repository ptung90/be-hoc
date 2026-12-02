import type { ChildDoc, Op } from "./ops";

/** The family's shared copy in the cloud (Firestore in the app, an in-memory fake in tests). */
export interface Remote {
  /** True when families/<code> exists on the server; rejects when offline. */
  exists(): Promise<boolean>;
  /** Creates families/<code> ({ created }). */
  create(): Promise<void>;
  /** Every child doc of the family, read from the server. Rejects when offline. */
  fetchChildren(): Promise<ChildDoc[]>;
  /** Sends ops for one child. Fire-and-forget: queued while offline. Counters use server-side increment. */
  apply(childId: string, ops: Op[]): void;
  /** Calls back with the whole child list on every change, including this device's own writes. */
  subscribe(cb: (docs: ChildDoc[]) => void): () => void;
}

export type RemoteFactory = (code: string) => Promise<Remote>;
