// @vitest-environment jsdom
import { typeAnswer } from "../src/games/type-answer";
import type { QuestionCtx } from "../src/games/types";
import type { Outcome } from "../src/learn/round";
import { createSpeech } from "../src/speech";
import { f, mulberry32 } from "./helpers";

function setup(opts: { coarse?: boolean; outcomes?: Outcome[] } = {}) {
  const answers: number[] = [];
  const outcomes = [...(opts.outcomes ?? [])];
  const q: QuestionCtx = {
    fact: f("3+4"),
    repeat: false,
    firstQuestion: true,
    rng: mulberry32(1),
    coarse: opts.coarse ?? false,
    speech: createSpeech({ audio: null, base: "./", known: new Set() }),
    answer: (v) => {
      answers.push(v);
      return outcomes.shift() ?? "correct";
    },
    hintCount: () => Promise.resolve(),
  };
  const area = document.createElement("div");
  document.body.replaceChildren(area);
  const unmount = typeAnswer.mount(area, q);
  const input = area.querySelector("input")!;
  const type = (text: string) => {
    input.value += text;
    input.dispatchEvent(new Event("input"));
  };
  const enter = () => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  return { area, input, answers, type, enter, unmount };
}

test("typing 7 and Enter answers 7", () => {
  const { answers, type, enter, area } = setup();
  expect(area.textContent).toContain("3 + 4 =");
  type("7");
  enter();
  expect(answers).toEqual([7]);
});

test("only digits are kept, at most two", () => {
  const { input, type } = setup();
  type("a1b");
  expect(input.value).toBe("1");
  type("23");
  expect(input.value).toBe("12");
});

test("Enter on an empty box is not an answer", () => {
  const { answers, enter } = setup();
  enter();
  expect(answers).toEqual([]);
});

test("after a wrong answer the box is emptied for another try", () => {
  const { input, type, enter, answers } = setup({ outcomes: ["retry"] });
  type("6");
  enter();
  expect(input.value).toBe("");
  expect(input.disabled).toBe(false);
  type("7");
  enter();
  expect(answers).toEqual([6, 7]);
  expect(input.disabled).toBe(true);
});

test("digits typed while the box is not focused still go into it", () => {
  const { input, answers, unmount } = setup();
  input.blur();
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "7" }));
  expect(input.value).toBe("7");
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
  expect(answers).toEqual([7]);
  unmount();
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "5" }));
  expect(input.value).toBe("7");
});

test("coarse pointer shows a numpad and no system keyboard", () => {
  const { area, input, answers } = setup({ coarse: true });
  const keys = [...area.querySelectorAll<HTMLButtonElement>(".numpad button")];
  expect(keys.map((k) => k.textContent)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "↵"]);
  expect(input.readOnly).toBe(true);
  expect(input.inputMode).toBe("none");
  const key = (t: string) => keys.find((k) => k.textContent === t)!.click();
  key("1"); key("⌫"); key("7");
  expect(input.value).toBe("7");
  key("↵");
  expect(answers).toEqual([7]);
});

test("the numpad is hidden on a computer", () => {
  const { area, input } = setup();
  expect(area.querySelector(".numpad")).toBeNull();
  expect(input.readOnly).toBe(false);
});

test("Enter on a focused button presses the button, not the answer", () => {
  const { answers, type } = setup();
  type("7");
  const back = document.createElement("button");
  document.body.append(back);
  const ev = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
  back.dispatchEvent(ev);
  expect(answers).toEqual([]);
  expect(ev.defaultPrevented).toBe(false);
});

test("digits typed while a button has focus still go into the box", () => {
  const { input } = setup();
  const speaker = document.createElement("button");
  document.body.append(speaker);
  speaker.dispatchEvent(new KeyboardEvent("keydown", { key: "8", bubbles: true, cancelable: true }));
  expect(input.value).toBe("8");
});
