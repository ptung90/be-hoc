import { createStore } from "../src/store";
import { createSpeech } from "../src/speech";
import type { Deps } from "../src/ui";
import type { Route } from "../src/router";
import { MemStorage, mulberry32 } from "./helpers";

/** Deps for screen tests: memory store, silent speech, instant waits, a fake clock and a seeded RNG. */
export function testDeps(over: Partial<Deps> = {}) {
  const routes: Route[] = [];
  let t = 0;
  const deps: Deps = {
    store: createStore(new MemStorage()),
    speech: createSpeech({ audio: null, base: "./", known: new Set() }),
    navigate: (r) => void routes.push(r),
    now: () => t,
    wait: () => Promise.resolve(),
    rng: mulberry32(42),
    coarse: () => false,
    ...over,
  };
  return { deps, routes, tick: (ms: number) => (t += ms) };
}

/** Let pending promise callbacks run. */
export const flush = async (n = 10) => {
  for (let i = 0; i < n; i++) await Promise.resolve();
};

export const buttons = (root: HTMLElement) => [...root.querySelectorAll("button")];
export const byText = (root: HTMLElement, text: string) => buttons(root).find((b) => b.textContent?.includes(text));
