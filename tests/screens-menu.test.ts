// @vitest-environment jsdom
import { renderMenu } from "../src/screens/menu";
import { renderChildren } from "../src/screens/children";
import { byText, testDeps } from "./dom-helpers";

test("lessons menu shows each lesson with the child's learned count", () => {
  const { deps, routes } = testDeps();
  const k = deps.store.addChild("Bin", "🐯").id;
  for (const key of ["1+1", "2+2", "3+3"]) deps.store.setFactProgress(k, "toan1-cong10", key, { streak: 3, missed: false });
  const root = document.createElement("div");
  renderMenu(root, deps, { name: "lessons", childId: k, gradeId: "lop1", subjectId: "toan" });
  const b = byText(root, "Bảng cộng trong phạm vi 10")!;
  expect(b.textContent).toContain("3/40");
  b.click();
  expect(routes).toEqual([{ name: "lesson", childId: k, gradeId: "lop1", subjectId: "toan", lessonId: "cong10" }]);
});

test("grades and subjects menus show their single choice", () => {
  const { deps, routes } = testDeps();
  const k = deps.store.addChild("Bin", "🐯").id;
  const root = document.createElement("div");
  renderMenu(root, deps, { name: "grades", childId: k });
  byText(root, "Lớp 1")!.click();
  renderMenu(root, deps, { name: "subjects", childId: k, gradeId: "lop1" });
  byText(root, "Toán")!.click();
  expect(routes).toEqual([
    { name: "subjects", childId: k, gradeId: "lop1" },
    { name: "lessons", childId: k, gradeId: "lop1", subjectId: "toan" },
  ]);
});

test("back from a menu goes one level up", () => {
  const { deps, routes } = testDeps();
  const k = deps.store.addChild("Bin", "🐯").id;
  const root = document.createElement("div");
  renderMenu(root, deps, { name: "subjects", childId: k, gradeId: "lop1" });
  (root.querySelector(".back") as HTMLButtonElement).click();
  expect(routes).toEqual([{ name: "grades", childId: k }]);
});

test("children screen lists children and opens their pet's home", () => {
  const { deps, routes } = testDeps();
  const k = deps.store.addChild("Bin", "🐯").id;
  const root = document.createElement("div");
  renderChildren(root, deps);
  byText(root, "Bin")!.click();
  expect(routes).toEqual([{ name: "home", childId: k }]);
});

test("back from the grades goes to the pet's home", () => {
  const { deps, routes } = testDeps();
  const k = deps.store.addChild("Bin", "🐯").id;
  const root = document.createElement("div");
  renderMenu(root, deps, { name: "grades", childId: k });
  (root.querySelector(".back") as HTMLButtonElement).click();
  expect(routes).toEqual([{ name: "home", childId: k }]);
});
