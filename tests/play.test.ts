// @vitest-environment jsdom
import { renderPlay } from "../src/screens/play";
import { ADDITION_10 } from "../src/math/addition";
import { flush, testDeps } from "./dom-helpers";

const L = "toan1-cong10";
const route = (childId: string, gameId: "go-dap-an" | "dem-chon" = "go-dap-an") =>
  ({ name: "play", childId, gradeId: "lop1", subjectId: "toan", lessonId: "cong10", gameId }) as const;

function start(over: Parameters<typeof testDeps>[0] = {}) {
  const t = testDeps(over);
  const k = t.deps.store.addChild("Bin", "🐯").id;
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  const cleanup = renderPlay(root, t.deps, route(k));
  const area = () => root.querySelector<HTMLElement>(".play-area")!;
  const currentKey = () => area().dataset.key!;
  const sumOf = (key: string) => ADDITION_10.find((x) => x.key === key)!.sum;
  const typeAnswer = (value: number) => {
    const input = area().querySelector("input")!;
    input.value = String(value);
    input.dispatchEvent(new Event("input"));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  };
  return { ...t, k, root, cleanup, area, currentKey, sumOf, typeAnswer };
}

test("a perfect round shows three stars, saves the time and counts each fact", async () => {
  const p = start();
  const asked: string[] = [];
  for (let i = 0; i < 10; i++) {
    const key = p.currentKey();
    asked.push(key);
    p.tick(1000);
    p.typeAnswer(p.sumOf(key));
    await flush();
  }
  expect(new Set(asked).size).toBe(10);
  const result = p.root.querySelector(".result")!;
  expect(result.querySelector(".result-stars")!.textContent).toBe("⭐⭐⭐");
  expect(result.textContent).toContain("0:10");
  expect(result.textContent).toContain("Kỷ lục mới");
  expect(p.deps.store.record(p.k, L, "go-dap-an")).toBe(10_000);
  for (const key of asked) expect(p.deps.store.factProgress(p.k, L, key)).toEqual({ streak: 1, missed: false });
});

test("the clock shows and pauses during feedback", async () => {
  let release!: () => void;
  const p = start({ wait: () => new Promise<void>((r) => (release = r)) });
  expect(p.root.querySelector(".clock")!.textContent).toBe("0:00");
  p.tick(3000);
  p.typeAnswer(p.sumOf(p.currentKey()));
  p.tick(60_000); // praise playing: not counted
  release();
  await flush();
  p.tick(2000);
  p.typeAnswer(p.sumOf(p.currentKey()));
  await flush();
  // two questions answered: 3 s + 2 s
  expect((p.root.querySelector(".clock") as HTMLElement).dataset.ms).toBe("5000");
});

test("ignores answers while feedback plays", async () => {
  const p = start({ wait: () => new Promise<void>(() => {}) });
  const first = p.currentKey();
  p.typeAnswer(p.sumOf(first));
  p.typeAnswer(p.sumOf(first));
  await flush();
  expect(p.currentKey()).toBe(first);
  expect(p.deps.store.factProgress(p.k, L, first)).toEqual({ streak: 1, missed: false });
});

test("leaving mid-round saves no record and renders nothing more", async () => {
  let release!: () => void;
  const p = start({ wait: () => new Promise<void>((r) => (release = r)) });
  p.typeAnswer(p.sumOf(p.currentKey()));
  p.cleanup!();
  release();
  await flush();
  expect(p.root.querySelector(".result")).toBeNull();
  expect(p.deps.store.record(p.k, L, "go-dap-an")).toBeUndefined();
});

test("two wrong answers reveal the fact, repeat it at the end and give two stars", async () => {
  const p = start();
  const missed = p.currentKey();
  p.typeAnswer(0); // every sum in the table is at least 1
  await flush();
  expect(p.currentKey()).toBe(missed); // second try
  p.typeAnswer(0);
  expect(p.root.querySelector(".feedback.reveal")).not.toBeNull();
  await flush();
  expect(p.deps.store.factProgress(p.k, L, missed)).toEqual({ streak: 0, missed: true });
  const asked: string[] = [];
  for (let i = 0; i < 10; i++) {
    asked.push(p.currentKey());
    p.typeAnswer(p.sumOf(p.currentKey()));
    await flush();
  }
  expect(asked.at(-1)).toBe(missed);
  expect(p.root.querySelector(".result-stars")!.textContent).toBe("⭐⭐");
  // the repeat is practice: the fact stays often-wrong
  expect(p.deps.store.factProgress(p.k, L, missed)).toEqual({ streak: 0, missed: true });
});

test("play again restarts and back returns to the lesson", async () => {
  const p = start();
  for (let i = 0; i < 10; i++) {
    p.typeAnswer(p.sumOf(p.currentKey()));
    await flush();
  }
  const again = [...p.root.querySelectorAll("button")].find((b) => b.textContent === "Chơi lại")!;
  const back = [...p.root.querySelectorAll("button")].find((b) => b.textContent === "Về bài")!;
  back.click();
  expect(p.routes.at(-1)).toEqual({ name: "lesson", childId: p.k, gradeId: "lop1", subjectId: "toan", lessonId: "cong10" });
  again.click();
  await flush();
  expect(p.root.querySelector(".result")).toBeNull();
  expect(p.area().dataset.key).toBeTruthy();
});
