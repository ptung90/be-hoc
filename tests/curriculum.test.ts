import { CURRICULUM, findGrade, findLesson, findSubject } from "../src/curriculum";
import { ADDITION_10 } from "../src/math/addition";

test("curriculum has Lớp 1 → Toán → Bảng cộng 10 with three games", () => {
  expect(CURRICULUM.map((g) => g.id)).toEqual(["lop1"]);
  expect(findGrade("lop1")!.title).toBe("Lớp 1");
  expect(findSubject("lop1", "toan")!.title).toBe("Toán");
  const l = findLesson("lop1", "toan", "cong10")!;
  expect(l.id).toBe("toan1-cong10");
  expect(l.routeId).toBe("cong10");
  expect(l.title).toBe("Bảng cộng trong phạm vi 10");
  expect(l.facts).toBe(ADDITION_10);
  expect(l.games).toEqual(["dem-chon", "bo-gio", "go-dap-an"]);
});

test("unknown ids give undefined", () => {
  expect(findGrade("lop9")).toBeUndefined();
  expect(findSubject("lop1", "nope")).toBeUndefined();
  expect(findLesson("lop1", "toan", "nope")).toBeUndefined();
  expect(findLesson("lop9", "toan", "cong10")).toBeUndefined();
});
