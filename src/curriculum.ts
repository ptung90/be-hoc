import { ADDITION_10, type Fact } from "./math/addition";
import { LESSON_SAY } from "./voice/phrases";

export type GameId = "dem-chon" | "bo-gio" | "go-dap-an";

/** `id` is the stable store key; `routeId` is the URL segment inside its subject. */
export type Lesson = { id: string; routeId: string; title: string; say: string; facts: Fact[]; games: GameId[] };
export type Subject = { id: string; title: string; icon: string; lessons: Lesson[] };
export type Grade = { id: string; title: string; subjects: Subject[] };

export const CURRICULUM: Grade[] = [
  {
    id: "lop1",
    title: "Lớp 1",
    subjects: [
      {
        id: "toan",
        title: "Toán",
        icon: "🔢",
        lessons: [
          {
            id: "toan1-cong10",
            routeId: "cong10",
            title: "Bảng cộng trong phạm vi 10",
            say: LESSON_SAY,
            facts: ADDITION_10,
            games: ["dem-chon", "bo-gio", "go-dap-an"],
          },
        ],
      },
    ],
  },
];

export const findGrade = (gradeId: string): Grade | undefined => CURRICULUM.find((g) => g.id === gradeId);
export const findSubject = (gradeId: string, subjectId: string): Subject | undefined =>
  findGrade(gradeId)?.subjects.find((s) => s.id === subjectId);
export const findLesson = (gradeId: string, subjectId: string, lessonId: string): Lesson | undefined =>
  findSubject(gradeId, subjectId)?.lessons.find((l) => l.routeId === lessonId);
