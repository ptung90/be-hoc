import { findGrade, findLesson, findSubject, type GameId } from "./curriculum";
import type { Store } from "./store";

type Child = { childId: string };
type InGrade = Child & { gradeId: string };
type InSubject = InGrade & { subjectId: string };
type InLesson = InSubject & { lessonId: string };

/** `lessonId` is the lesson's `routeId` (its URL segment). */
export type Route =
  | { name: "children" }
  | ({ name: "grades" } & Child)
  | ({ name: "subjects" } & InGrade)
  | ({ name: "lessons" } & InSubject)
  | ({ name: "lesson" } & InLesson)
  | ({ name: "play"; gameId: GameId } & InLesson)
  | ({ name: "home" } & Child)
  | ({ name: "shop" } & Child)
  | { name: "parent" }
  | { name: "join"; code: string };

const enc = encodeURIComponent;

export function toHash(r: Route): string {
  switch (r.name) {
    case "children": return "#/";
    case "grades": return `#/c/${enc(r.childId)}`;
    case "subjects": return `#/c/${enc(r.childId)}/${enc(r.gradeId)}`;
    case "lessons": return `#/c/${enc(r.childId)}/${enc(r.gradeId)}/${enc(r.subjectId)}`;
    case "lesson": return `#/c/${enc(r.childId)}/${enc(r.gradeId)}/${enc(r.subjectId)}/${enc(r.lessonId)}`;
    case "play": return `#/c/${enc(r.childId)}/${enc(r.gradeId)}/${enc(r.subjectId)}/${enc(r.lessonId)}/${enc(r.gameId)}`;
    case "home": return `#/nha/${enc(r.childId)}`;
    case "shop": return `#/cho/${enc(r.childId)}`;
    case "parent": return "#/bo-me";
    case "join": return `#/gia-dinh/${enc(r.code)}`;
  }
}

/** One-segment routes: "#/nha/<child>", "#/cho/<child>", "#/gia-dinh/<code>". */
function parseSimple(hash: string): Route | null {
  if (hash === "#/bo-me") return { name: "parent" };
  const m = /^#\/(nha|cho|gia-dinh)\/([^/]+)$/.exec(hash);
  if (!m) return null;
  let v: string;
  try {
    v = decodeURIComponent(m[2]);
  } catch {
    return null;
  }
  if (m[1] === "nha") return { name: "home", childId: v };
  if (m[1] === "cho") return { name: "shop", childId: v };
  return { name: "join", code: v };
}

export function parseHash(hash: string): Route {
  const simple = parseSimple(hash);
  if (simple) return simple;
  const m = /^#\/c\/(.+)$/.exec(hash);
  if (!m) return { name: "children" };
  let parts: string[];
  try {
    parts = m[1].split("/").map(decodeURIComponent);
  } catch {
    return { name: "children" }; // malformed %-escape
  }
  if (parts.some((p) => p === "") || parts.length > 5) return { name: "children" };
  const [childId, gradeId, subjectId, lessonId, gameId] = parts;
  if (gameId) return { name: "play", childId, gradeId, subjectId, lessonId, gameId: gameId as GameId };
  if (lessonId) return { name: "lesson", childId, gradeId, subjectId, lessonId };
  if (subjectId) return { name: "lessons", childId, gradeId, subjectId };
  if (gradeId) return { name: "subjects", childId, gradeId };
  return { name: "grades", childId };
}

/** Walk up to the deepest route whose ids all exist. */
export function resolveRoute(r: Route, store: Store): Route {
  if (r.name === "children" || r.name === "parent" || r.name === "join") return r;
  const { childId } = r;
  if (!store.listChildren().some((c) => c.id === childId)) return { name: "children" };
  if (r.name === "grades" || r.name === "home" || r.name === "shop") return r;
  if (!findGrade(r.gradeId)) return { name: "grades", childId };
  if (r.name === "subjects") return r;
  const { gradeId } = r;
  if (!findSubject(gradeId, r.subjectId)) return { name: "subjects", childId, gradeId };
  if (r.name === "lessons") return r;
  const { subjectId } = r;
  const lesson = findLesson(gradeId, subjectId, r.lessonId);
  if (!lesson) return { name: "lessons", childId, gradeId, subjectId };
  if (r.name === "lesson") return r;
  if (!lesson.games.includes(r.gameId)) return { name: "lesson", childId, gradeId, subjectId, lessonId: r.lessonId };
  return r;
}
