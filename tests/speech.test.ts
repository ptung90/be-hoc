import { createSpeech } from "../src/speech";
import { clipId, PRAISES, SOUND_ON, TRY_AGAIN } from "../src/voice/phrases";

/** A stand-in for one HTMLAudioElement; `end()` finishes the clip that is playing. */
function fakeAudio(allow = true) {
  const played: string[] = [];
  const a = {
    allow,
    src: "",
    paused: true,
    onended: null as null | (() => void),
    onerror: null as null | (() => void),
    play: () => {
      if (!a.allow) return Promise.reject(new Error("NotAllowedError"));
      played.push(a.src);
      a.paused = false;
      return Promise.resolve();
    },
    pause: () => {
      a.paused = true;
    },
    end: () => {
      a.paused = true;
      a.onended?.();
    },
  };
  return { audio: a, played };
}

const [P0, P1] = PRAISES;
const known = new Set([clipId(P0), clipId(P1), clipId(SOUND_ON)]);
const url = (t: string) => `./voice/${clipId(t)}.mp3`;
const make = (allow = true) => {
  const f = fakeAudio(allow);
  return { ...f, s: createSpeech({ audio: f.audio as unknown as HTMLAudioElement, base: "./", known }) };
};
const settled = async (p: Promise<void>) => {
  let done = false;
  void p.then(() => (done = true));
  await new Promise((r) => setTimeout(r, 0));
  return done;
};

test("speaks a known sentence by playing its recorded clip", () => {
  const { s, played } = make();
  s.speak(P0);
  expect(played).toEqual([url(P0)]);
});

test("a sentence without a clip stays silent", () => {
  const { s, played } = make();
  s.speak(TRY_AGAIN);
  expect(played).toEqual([]);
});

test("sayAll plays clips in order and resolves after the last one ends", async () => {
  const { s, audio, played } = make();
  const p = s.sayAll([P0, P1]);
  expect(played).toEqual([url(P0)]);
  audio.end();
  expect(played).toEqual([url(P0), url(P1)]);
  expect(await settled(p)).toBe(false);
  audio.end();
  expect(await settled(p)).toBe(true);
});

test("sayAll skips sentences without a clip", async () => {
  const { s, audio, played } = make();
  const p = s.sayAll([TRY_AGAIN, P1]);
  expect(played).toEqual([url(P1)]);
  audio.end();
  expect(await settled(p)).toBe(true);
});

test("sayAll resolves at once when turned off or with no audio", async () => {
  const { s, played } = make();
  s.setEnabled(false);
  expect(await settled(s.sayAll([P0]))).toBe(true);
  expect(played).toEqual([]);
  const none = createSpeech({ audio: null, base: "./", known });
  expect(await settled(none.sayAll([P0]))).toBe(true);
});

test("cancel or a new sentence ends a running sequence", async () => {
  const { s } = make();
  const p = s.sayAll([P0, P1]);
  s.cancel();
  expect(await settled(p)).toBe(true);
  const q = s.sayAll([P0, P1]);
  s.speak(SOUND_ON);
  expect(await settled(q)).toBe(true);
});

test("a refused or failing clip does not hang the sequence", async () => {
  const { s, audio } = make(false);
  expect(await settled(s.sayAll([P0]))).toBe(true);
  audio.allow = true;
  const p = s.sayAll([P0]);
  audio.onerror?.();
  expect(await settled(p)).toBe(true);
});

test("turned off: silent, and turning off stops the clip", () => {
  const { s, audio, played } = make();
  s.speak(P0);
  s.setEnabled(false);
  expect(audio.paused).toBe(true);
  s.speak(P1);
  expect(played).toEqual([url(P0)]);
});
