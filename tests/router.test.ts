import { parseHash, resolveRoute, toHash, type Route } from "../src/router";
import { createStore } from "../src/store";
import { MemStorage } from "./helpers";

const routes: Route[] = [
  { name: "children" },
  { name: "grades", childId: "a b" },
  { name: "subjects", childId: "k1", gradeId: "lop1" },
  { name: "lessons", childId: "k1", gradeId: "lop1", subjectId: "toan" },
  { name: "lesson", childId: "k1", gradeId: "lop1", subjectId: "toan", lessonId: "cong10" },
  { name: "play", childId: "k1", gradeId: "lop1", subjectId: "toan", lessonId: "cong10", gameId: "go-dap-an" },
];

test.each(routes)("round-trips %o", (r) => {
  expect(parseHash(toHash(r))).toEqual(r);
});

test("hash shapes", () => {
  expect(toHash(routes[0])).toBe("#/");
  expect(toHash(routes[1])).toBe("#/c/a%20b");
  expect(toHash(routes[5])).toBe("#/c/k1/lop1/toan/cong10/go-dap-an");
});

test("bad hashes go to the children screen", () => {
  expect(parseHash("")).toEqual({ name: "children" });
  expect(parseHash("#/c/%E0")).toEqual({ name: "children" });
  expect(parseHash("#/nope")).toEqual({ name: "children" });
});

test("resolveRoute walks up to the deepest route that exists", () => {
  const st = createStore(new MemStorage());
  const k = st.addChild("Bin", "🐯").id;
  const lesson = { name: "lesson", childId: k, gradeId: "lop1", subjectId: "toan", lessonId: "cong10" } as const;
  expect(resolveRoute({ ...lesson, name: "play", gameId: "go-dap-an" }, st)).toEqual({ ...lesson, name: "play", gameId: "go-dap-an" });
  expect(resolveRoute({ ...lesson, name: "play", gameId: "nope" as never }, st)).toEqual(lesson);
  expect(resolveRoute({ ...lesson, lessonId: "nope" }, st)).toEqual({ name: "lessons", childId: k, gradeId: "lop1", subjectId: "toan" });
  expect(resolveRoute({ name: "lessons", childId: k, gradeId: "lop1", subjectId: "x" }, st)).toEqual({ name: "subjects", childId: k, gradeId: "lop1" });
  expect(resolveRoute({ name: "subjects", childId: k, gradeId: "x" }, st)).toEqual({ name: "grades", childId: k });
  expect(resolveRoute({ ...lesson, childId: "ghost" }, st)).toEqual({ name: "children" });
});
