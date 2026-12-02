import { CURRICULUM, findGrade, findSubject } from "../curriculum";
import { isMastered } from "../learn/progress";
import type { Route } from "../router";
import { el, header, rightSide, type Deps } from "../ui";
import { GRADE_SAY, LESSONS_SAY, SUBJECT_SAY } from "../voice/phrases";

type MenuRoute = Extract<Route, { name: "grades" | "subjects" | "lessons" }>;
type Item = { icon: string; title: string; note?: string; go: Route };

/** One big card per choice: the grades, the subjects of a grade, or the lessons of a subject. */
export function renderMenu(root: HTMLElement, deps: Deps, r: MenuRoute) {
  const { childId } = r;
  let title: string;
  let say: string;
  let back: Route;
  let items: Item[];
  if (r.name === "grades") {
    title = "Chọn lớp";
    say = GRADE_SAY;
    back = { name: "home", childId };
    items = CURRICULUM.map((g) => ({ icon: "🎒", title: g.title, go: { name: "subjects", childId, gradeId: g.id } }));
  } else if (r.name === "subjects") {
    const grade = findGrade(r.gradeId)!;
    title = grade.title;
    say = SUBJECT_SAY;
    back = { name: "grades", childId };
    items = grade.subjects.map((s) => ({
      icon: s.icon,
      title: s.title,
      go: { name: "lessons", childId, gradeId: grade.id, subjectId: s.id },
    }));
  } else {
    const subject = findSubject(r.gradeId, r.subjectId)!;
    title = `${findGrade(r.gradeId)!.title} · ${subject.title}`;
    say = LESSONS_SAY;
    back = { name: "subjects", childId, gradeId: r.gradeId };
    items = subject.lessons.map((l) => {
      const learned = l.facts.filter((f) => isMastered(deps.store.factProgress(childId, l.id, f.key))).length;
      return {
        icon: subject.icon,
        title: l.title,
        note: `⭐ ${learned}/${l.facts.length}`,
        go: { name: "lesson", childId, gradeId: r.gradeId, subjectId: r.subjectId, lessonId: l.routeId },
      };
    });
  }
  const cards = el(
    "div",
    { class: "cards" },
    ...items.map((it) =>
      el(
        "button",
        { class: "card", onclick: () => deps.navigate(it.go) },
        el("span", { class: "card-icon" }, it.icon),
        el("span", { class: "card-title" }, it.title),
        it.note ? el("span", { class: "card-note" }, it.note) : null,
      ),
    ),
  );
  root.replaceChildren(header(title, () => deps.navigate(back), rightSide(deps, childId)), el("main", { class: "page" }, cards));
  deps.speech.speak(say);
}
