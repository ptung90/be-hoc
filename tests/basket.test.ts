// @vitest-environment jsdom
import { basket, dropApple, startBasket } from "../src/games/basket";
import type { QuestionCtx } from "../src/games/types";
import type { Outcome } from "../src/learn/round";
import { createSpeech } from "../src/speech";
import { f, mulberry32 } from "./helpers";

test("3+4: three red apples, then four green, then the number", () => {
  const fact = f("3+4");
  let s = startBasket(fact);
  expect(s).toEqual({ phase: "red", red: 0, green: 0 });
  s = dropApple(s, "green", fact); // not yet
  expect(s).toEqual({ phase: "red", red: 0, green: 0 });
  for (let i = 0; i < 3; i++) s = dropApple(s, "red", fact);
  expect(s).toEqual({ phase: "green", red: 3, green: 0 });
  for (let i = 0; i < 4; i++) s = dropApple(s, "green", fact);
  expect(s).toEqual({ phase: "number", red: 3, green: 4 });
  expect(dropApple(s, "red", fact)).toEqual(s);
});

test("4+0 skips the green step", () => {
  const fact = f("4+0");
  let s = startBasket(fact);
  for (let i = 0; i < 4; i++) s = dropApple(s, "red", fact);
  expect(s.phase).toBe("number");
});

/** Mount the game and give every element a box so drops can hit-test. */
function setup(key: string, outcomes: Outcome[] = []) {
  const answers: number[] = [];
  const q: QuestionCtx = {
    fact: f(key),
    repeat: false,
    firstQuestion: true,
    rng: mulberry32(5),
    coarse: false,
    speech: createSpeech({ audio: null, base: "./", known: new Set() }),
    answer: (v) => {
      answers.push(v);
      return outcomes.shift() ?? "correct";
    },
    hintCount: () => Promise.resolve(),
  };
  const area = document.createElement("div");
  document.body.replaceChildren(area);
  const unmount = basket.mount(area, q);
  const box = (x: number, y: number) => ({ left: x, top: y, right: x + 100, bottom: y + 100, width: 100, height: 100, x, y, toJSON() {} }) as DOMRect;
  area.querySelector<HTMLElement>(".basket")!.getBoundingClientRect = () => box(0, 0);
  area.querySelector<HTMLElement>(".slot")!.getBoundingClientRect = () => box(300, 0);
  const drag = (item: HTMLElement, x: number, y: number) => {
    item.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 500, clientY: 500, button: 0 }));
    item.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: x, clientY: y }));
    item.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: x, clientY: y }));
  };
  const apples = (color: string) => [...area.querySelectorAll<HTMLElement>(`.tree.${color} .apple`)];
  const cards = () => [...area.querySelectorAll<HTMLElement>(".card-num")];
  return { area, answers, drag, apples, cards, unmount };
}

test("dragging apples into the basket fills it in order; the number goes in the slot", () => {
  const { area, answers, drag, apples, cards } = setup("2+1");
  expect(apples("red")).toHaveLength(2);
  expect(apples("green")).toHaveLength(1);
  drag(apples("green")[0], 50, 50); // green before red: bounces back
  expect(area.querySelectorAll(".basket .apple")).toHaveLength(0);
  drag(apples("red")[0], 50, 50);
  drag(apples("red")[0], 900, 900); // dropped outside: back on the tree
  expect(area.querySelectorAll(".basket .apple")).toHaveLength(1);
  drag(apples("red")[0], 50, 50);
  drag(apples("green")[0], 50, 50);
  expect(area.querySelectorAll(".basket .apple")).toHaveLength(3);
  expect(cards()).toHaveLength(4);
  const three = cards().find((c) => c.textContent === "3")!;
  drag(three, 350, 50);
  expect(answers).toEqual([3]);
  expect(area.querySelector(".slot")!.textContent).toBe("3");
});

test("number cards cannot be used before the apples are in", () => {
  const { answers, drag, cards } = setup("2+1");
  drag(cards()[0], 350, 50);
  expect(answers).toEqual([]);
});

test("a wrong card bounces back and counts as a try", () => {
  const { area, answers, drag, apples, cards } = setup("1+0", ["retry"]);
  drag(apples("red")[0], 50, 50);
  const wrong = cards().find((c) => c.textContent !== "1")!;
  drag(wrong, 350, 50);
  expect(answers).toEqual([Number(wrong.textContent)]);
  expect(area.querySelector(".slot")!.textContent).toBe("?");
  expect(wrong.isConnected && !area.querySelector(".slot")!.contains(wrong)).toBe(true);
});
