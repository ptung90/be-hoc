import { findGrade, findLesson, findSubject } from "../curriculum";
import { GAMES } from "../games";
import { isMastered } from "../learn/progress";
import { formatTime } from "../learn/stopwatch";
import { additionColumns } from "../math/addition";
import type { Route } from "../router";
import { el, header, rightSide, type Deps } from "../ui";

type LessonRoute = Extract<Route, { name: "lesson" }>;

/** The addition table coloured by what the child knows, and one numbered button per game. */
export function renderLesson(root: HTMLElement, deps: Deps, r: LessonRoute) {
  const { childId, gradeId, subjectId } = r;
  const lesson = findLesson(gradeId, subjectId, r.lessonId)!;

  const table = el(
    "div",
    { class: "table" },
    ...additionColumns(lesson.facts).map((col) =>
      el(
        "div",
        { class: "table-col" },
        ...col.map((f) => {
          const p = deps.store.factProgress(childId, lesson.id, f.key);
          const cell = el("span", { class: "fact" }, `${f.a}+${f.b}=${f.sum}`);
          cell.dataset.key = f.key;
          if (isMastered(p)) cell.classList.add("mastered");
          else if (p.missed) cell.classList.add("missed");
          return cell;
        }),
      ),
    ),
  );

  const games = el(
    "div",
    { class: "games" },
    ...lesson.games.map((id, i) => {
      const g = GAMES[id];
      const best = deps.store.record(childId, lesson.id, id);
      return el(
        "button",
        { class: "game", onclick: () => deps.navigate({ ...r, name: "play", gameId: id }) },
        el("span", { class: "game-num" }, String(i + 1)),
        el("span", { class: "game-icon" }, g.icon),
        el("span", { class: "game-title" }, g.title),
        el("span", { class: "game-skill" }, g.skill),
        best !== undefined ? el("span", { class: "game-record" }, `🏆 ${formatTime(best)}`) : null,
      );
    }),
  );

  const title = `${findGrade(gradeId)!.title} · ${findSubject(gradeId, subjectId)!.title}`;
  root.replaceChildren(
    header(title, () => deps.navigate({ name: "lessons", childId, gradeId, subjectId }), rightSide(deps, childId)),
    el("main", { class: "page lesson" }, el("h2", { class: "lesson-title" }, lesson.title), table, games),
  );
  deps.speech.speak(lesson.say);
}
