// @vitest-environment jsdom
import { renderLesson } from "../src/screens/lesson";
import { buttons, testDeps } from "./dom-helpers";

const L = "toan1-cong10";
const route = (childId: string) => ({ name: "lesson", childId, gradeId: "lop1", subjectId: "toan", lessonId: "cong10" }) as const;

test("the table shows 40 facts in 5 columns with learned and often-wrong marks", () => {
  const { deps } = testDeps();
  const k = deps.store.addChild("Bin", "🐯").id;
  deps.store.setFactProgress(k, L, "3+4", { streak: 3, missed: false });
  deps.store.setFactProgress(k, L, "2+5", { streak: 0, missed: true });
  const root = document.createElement("div");
  renderLesson(root, deps, route(k));
  const cols = root.querySelectorAll(".table-col");
  expect(cols).toHaveLength(5);
  expect(root.querySelectorAll(".fact")).toHaveLength(40);
  const cell = (key: string) => root.querySelector(`.fact[data-key="${key}"]`)!;
  expect(cell("3+4").textContent).toBe("3+4=7");
  expect(cell("3+4").classList.contains("mastered")).toBe(true);
  expect(cell("2+5").classList.contains("missed")).toBe(true);
  expect(cell("1+1").className).toBe("fact");
});

test("three numbered game buttons, with the child's record", () => {
  const { deps, routes } = testDeps();
  const k = deps.store.addChild("Bin", "🐯").id;
  deps.store.offerRecord(k, L, "bo-gio", 62_000);
  const root = document.createElement("div");
  renderLesson(root, deps, route(k));
  const games = buttons(root).filter((b) => b.classList.contains("game"));
  expect(games.map((b) => b.querySelector(".game-title")!.textContent)).toEqual(["Đếm rồi chọn", "Bỏ vào giỏ", "Gõ đáp án"]);
  expect(games.map((b) => b.querySelector(".game-num")!.textContent)).toEqual(["1", "2", "3"]);
  expect(games[1].textContent).toContain("🏆 1:02");
  expect(games[0].textContent).not.toContain("🏆");
  games[2].click();
  expect(routes).toEqual([{ ...route(k), name: "play", gameId: "go-dap-an" }]);
});
