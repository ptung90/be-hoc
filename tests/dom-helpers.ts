import { createStore } from "../src/store";
import { createSpeech } from "../src/speech";
import type { Deps } from "../src/ui";
import type { Route } from "../src/router";
import { MemStorage, mulberry32 } from "./helpers";
import { allPhrases, clipId } from "../src/voice/phrases";

/** Deps for screen tests: memory store, silent speech, instant waits, a fake clock and a seeded RNG. */
export function testDeps(over: Partial<Deps> = {}) {
  const routes: Route[] = [];
  let t = 0;
  let day = "2026-12-02";
  const deps: Deps = {
    store: createStore(new MemStorage()),
    speech: createSpeech({ audio: null, base: "./", known: new Set() }),
    navigate: (r) => void routes.push(r),
    now: () => t,
    wait: () => Promise.resolve(),
    rng: mulberry32(42),
    coarse: () => false,
    today: () => day,
    family: { factory: null, storage: new MemStorage() },
    ...over,
  };
  return { deps, routes, tick: (ms: number) => (t += ms), setDay: (d: string) => (day = d) };
}

/** Let pending promise callbacks run. */
export const flush = async (n = 10) => {
  for (let i = 0; i < n; i++) await Promise.resolve();
};

export const buttons = (root: HTMLElement) => [...root.querySelectorAll("button")];
export const byText = (root: HTMLElement, text: string) => buttons(root).find((b) => b.textContent?.includes(text));

/**
 * Speech that records which sentences start playing (one fake <audio>). A sequence only moves on
 * when the test calls `end()`, like a clip finishing.
 */
export function recordingSpeech() {
  const byId = new Map(allPhrases().map((t) => [clipId(t), t]));
  const said: string[] = [];
  const audio = {
    src: "",
    paused: true,
    onended: null as null | (() => void),
    onerror: null as null | (() => void),
    play() {
      const id = /([0-9a-f]{8})\.mp3$/.exec(audio.src)?.[1];
      if (id) said.push(byId.get(id) ?? id);
      return Promise.resolve();
    },
    pause() {},
  };
  const speech = createSpeech({ audio: audio as unknown as HTMLAudioElement, base: "./", known: new Set(byId.keys()) });
  return { speech, said, end: () => audio.onended?.() };
}
