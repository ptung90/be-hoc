// @vitest-environment jsdom
import { countPick } from "../src/games/count-pick";
import type { QuestionCtx } from "../src/games/types";
import type { Outcome } from "../src/learn/round";
import { createSpeech } from "../src/speech";
import { renderPlay } from "../src/screens/play";
import { flush, testDeps } from "./dom-helpers";
import { f, mulberry32 } from "./helpers";

function setup(key: string, outcomes: Outcome[] = []) {
  const answers: number[] = [];
  let hints = 0;
  const q: QuestionCtx = {
    fact: f(key),
    repeat: false,
    firstQuestion: false,
    rng: mulberry32(3),
    coarse: false,
    speech: createSpeech({ audio: null, base: "./", known: new Set() }),
    answer: (v) => {
      answers.push(v);
      return outcomes.shift() ?? "correct";
    },
    hintCount: () => {
      hints++;
      return Promise.resolve();
    },
  };
  const area = document.createElement("div");
  countPick.mount(area, q);
  const choices = [...area.querySelectorAll<HTMLButtonElement>(".choice")];
  return { area, answers, choices, hints: () => hints };
}

test("3+4 shows 3 red and 4 green apples and three choices including 7", () => {
  const { area, choices } = setup("3+4");
  expect(area.querySelectorAll(".apples.red .apple")).toHaveLength(3);
  expect(area.querySelectorAll(".apples.green .apple")).toHaveLength(4);
  expect(area.textContent).toContain("3 + 4 = ?");
  expect(choices).toHaveLength(3);
  expect(choices.map((c) => Number(c.textContent))).toContain(7);
});

test("4+0 shows an empty second group", () => {
  const { area } = setup("4+0");
  expect(area.querySelectorAll(".apples.red .apple")).toHaveLength(4);
  expect(area.querySelector(".apples.green")!.classList.contains("empty")).toBe(true);
});

test("clicking the right number answers it and stops further clicks", () => {
  const { answers, choices } = setup("3+4");
  const right = choices.find((c) => c.textContent === "7")!;
  right.click();
  choices.find((c) => c !== right)!.click();
  expect(answers).toEqual([7]);
});

test("a wrong click greys that button out and starts the counting hint", () => {
  const { answers, choices, hints } = setup("3+4", ["retry"]);
  const wrong = choices.find((c) => c.textContent !== "7")!;
  wrong.click();
  expect(wrong.disabled).toBe(true);
  expect(hints()).toBe(1);
  choices.find((c) => c.textContent === "7")!.click();
  expect(answers).toEqual([Number(wrong.textContent), 7]);
});

test("the play screen's counting hint lights every apple in turn", async () => {
  const { deps } = testDeps();
  const k = deps.store.addChild("Bin", "🐯").id;
  const root = document.createElement("div");
  renderPlay(root, deps, { name: "play", childId: k, gradeId: "lop1", subjectId: "toan", lessonId: "cong10", gameId: "dem-chon" });
  const area = root.querySelector<HTMLElement>(".play-area")!;
  const sum = Number(area.dataset.key!.split("+").reduce((a, b) => String(Number(a) + Number(b))));
  const wrong = [...area.querySelectorAll<HTMLButtonElement>(".choice")].find((c) => Number(c.textContent) !== sum)!;
  wrong.click();
  await flush(100);
  expect(area.querySelectorAll(".apple.lit")).toHaveLength(sum);
});

test("after a wrong click the gentle reminder plays before the counting starts", async () => {
  const { TRY_AGAIN, countSay, clipId } = await import("../src/voice/phrases");
  const played: string[] = [];
  const audio = {
    src: "",
    paused: true,
    onended: null as null | (() => void),
    onerror: null as null | (() => void),
    play() { played.push(audio.src); return Promise.resolve(); },
    pause() {},
  };
  const known = new Set([TRY_AGAIN, countSay(1), countSay(2)].map(clipId));
  const { deps } = testDeps({ speech: createSpeech({ audio: audio as unknown as HTMLAudioElement, base: "./", known }) });
  const k = deps.store.addChild("Bin", "🐯").id;
  const root = document.createElement("div");
  renderPlay(root, deps, { name: "play", childId: k, gradeId: "lop1", subjectId: "toan", lessonId: "cong10", gameId: "dem-chon" });
  const area = root.querySelector<HTMLElement>(".play-area")!;
  const sum = area.dataset.key!.split("+").map(Number).reduce((a, b) => a + b);
  [...area.querySelectorAll<HTMLButtonElement>(".choice")].find((c) => Number(c.textContent) !== sum)!.click();
  await flush();
  const clip = (t: string) => `./voice/${clipId(t)}.mp3`;
  expect(played.at(-1)).toBe(clip(TRY_AGAIN));
  audio.onended!(); // reminder finished
  await flush();
  expect(played.at(-1)).toBe(clip(countSay(1)));
});
