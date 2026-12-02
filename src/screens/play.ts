import { findLesson } from "../curriculum";
import { appleGroup } from "../games/apples";
import { GAMES } from "../games";
import type { QuestionCtx } from "../games/types";
import { pickQuestions } from "../learn/pick";
import { applyResult, starsFor } from "../learn/progress";
import { createRound, type Outcome } from "../learn/round";
import { createStopwatch, formatTime } from "../learn/stopwatch";
import type { Fact } from "../math/addition";
import type { Route } from "../router";
import { el, header, rightSide, type Cleanup, type Deps } from "../ui";
import { answerSay, countSay, GAME_INTRO, NEW_RECORD, PRAISES, questionSay, ROUND_DONE, TRY_AGAIN } from "../voice/phrases";

type PlayRoute = Extract<Route, { name: "play" }>;

const ROUND_SIZE = 10;
/** Shortest time the praise or the revealed answer stays on screen (sound off). */
const FEEDBACK_MS = 900;
/** Pause between counted apples in the hint. */
const COUNT_STEP_MS = 400;

/**
 * One round of a game: picks the questions, mounts the game once per question, runs the
 * count-up clock (paused during feedback), saves progress, then shows stars and the record.
 */
export function renderPlay(root: HTMLElement, deps: Deps, r: PlayRoute): Cleanup {
  let stop: () => void = () => {};
  const run = () => {
    stop = playRound(root, deps, r, () => {
      stop();
      run();
    });
  };
  run();
  return () => stop();
}

function playRound(root: HTMLElement, deps: Deps, r: PlayRoute, again: () => void): () => void {
  const { childId, gradeId, subjectId, lessonId } = r;
  const lesson = findLesson(gradeId, subjectId, lessonId)!;
  const game = GAMES[r.gameId];
  const { store, speech } = deps;
  const lessonRoute: Route = { name: "lesson", childId, gradeId, subjectId, lessonId };

  const questions = pickQuestions(lesson.facts, (f) => store.factProgress(childId, lesson.id, f.key), ROUND_SIZE, deps.rng);
  const round = createRound(questions);
  const clock = createStopwatch(deps.now);

  let left = false;
  let locked = false;
  let unmount: (() => void) | null = null;
  let firstQuestion = true;
  let praise = 0;
  /** The "try again" reminder that is playing; the counting hint waits for it. */
  let reminder: Promise<void> = Promise.resolve();

  const clockEl = el("span", { class: "clock", ariaLabel: "Thời gian" }, "0:00");
  const paintClock = () => {
    const ms = clock.elapsed();
    clockEl.textContent = formatTime(ms);
    clockEl.dataset.ms = String(ms);
  };
  const timer = setInterval(paintClock, 250);

  const area = el("div", { class: "play-area" });
  const replay = el("button", { class: "speak", ariaLabel: "Nghe lại câu hỏi" }, "🔊");
  const progress = el("span", { class: "play-count" });
  const stage = el("main", { class: "page play" }, el("div", { class: "play-top" }, replay, progress), area);
  root.replaceChildren(
    header(game.title, () => deps.navigate(lessonRoute), rightSide(deps, childId, clockEl)),
    stage,
  );

  const unmountGame = () => {
    unmount?.();
    unmount = null;
  };

  const feedback = (fact: Fact, outcome: "correct" | "reveal") => {
    const eq = el("div", { class: "feedback-eq" }, `${fact.a} + ${fact.b} = ${fact.sum}`);
    const panel =
      outcome === "correct"
        ? el("div", { class: "feedback good" }, el("div", { class: "feedback-big" }, "🎉 " + PRAISES[praise % PRAISES.length]), eq)
        : el("div", { class: "feedback reveal" }, el("div", { class: "feedback-apples" }, appleGroup(fact.a, "red"), "+", appleGroup(fact.b, "green")), eq);
    area.append(panel);
  };

  const answer = (value: number): Outcome | null => {
    const item = round.current();
    if (left || locked || !item) return null;
    const outcome = round.answer(value);
    if (outcome === "retry") {
      reminder = speech.sayAll([TRY_AGAIN]);
      return outcome;
    }
    locked = true;
    clock.pause();
    paintClock();
    if (!item.repeat) {
      const res = round.results().at(-1)!;
      const p = store.factProgress(childId, lesson.id, item.fact.key);
      store.setFactProgress(childId, lesson.id, item.fact.key, applyResult(p, game.id, res.firstTry));
    }
    feedback(item.fact, outcome);
    const said = outcome === "correct" ? [PRAISES[praise++ % PRAISES.length], answerSay(item.fact)] : [answerSay(item.fact)];
    void Promise.all([speech.sayAll(said), deps.wait(FEEDBACK_MS)]).then(() => {
      if (left) return;
      unmountGame();
      ask();
    });
    return outcome;
  };

  /** Light the apples one by one while counting "Một. Hai. …" — after the "try again" reminder; stops when the question ends. */
  const countAloud = async (fact: Fact) => {
    await reminder;
    const apples = [...area.querySelectorAll<HTMLElement>(".apple")];
    apples.forEach((a) => a.classList.remove("lit"));
    for (let i = 0; i < Math.min(fact.sum, apples.length); i++) {
      if (left || locked || area.dataset.key !== fact.key) return;
      apples[i].classList.add("lit");
      await Promise.all([speech.sayAll([countSay(i + 1)]), deps.wait(COUNT_STEP_MS)]);
    }
  };

  const ask = () => {
    const item = round.current();
    if (!item) return finish();
    locked = false;
    area.dataset.key = item.fact.key;
    progress.textContent = `Câu ${Math.min(round.results().length + 1, ROUND_SIZE)}/${questions.length}${item.repeat ? " · ôn lại" : ""}`;
    const ctx: QuestionCtx = {
      fact: item.fact,
      repeat: item.repeat,
      firstQuestion,
      rng: deps.rng,
      coarse: deps.coarse(),
      speech,
      answer,
      hintCount: () => countAloud(item.fact),
    };
    unmount = game.mount(area, ctx);
    clock.start();
    const q = questionSay(item.fact);
    if (firstQuestion) void speech.sayAll([GAME_INTRO[game.id], q]);
    else speech.speak(q);
    replay.onclick = () => speech.speak(q);
    firstQuestion = false;
  };

  const finish = () => {
    clearInterval(timer);
    paintClock();
    const ms = clock.elapsed();
    const stars = starsFor(round.firstTryCorrect());
    const isRecord = store.offerRecord(childId, lesson.id, game.id, ms);
    const best = store.record(childId, lesson.id, game.id)!;
    delete area.dataset.key;
    stage.replaceChildren(
      el(
        "div",
        { class: "result" },
        el("div", { class: "result-stars" }, "⭐".repeat(stars)),
        el("div", { class: "result-time" }, `⏱️ ${formatTime(ms)}`),
        isRecord
          ? el("div", { class: "result-record new" }, "🏆 Kỷ lục mới!")
          : el("div", { class: "result-record" }, `🏆 Kỷ lục: ${formatTime(best)}`),
        el(
          "div",
          { class: "result-actions" },
          el("button", { class: "pill pill-big", onclick: () => deps.navigate(lessonRoute) }, "Về bài"),
          el("button", { class: "pill pill-main pill-big", onclick: again }, "Chơi lại"),
        ),
      ),
    );
    void speech.sayAll(isRecord ? [ROUND_DONE, NEW_RECORD] : [ROUND_DONE]);
  };

  const cleanup = () => {
    left = true;
    clearInterval(timer);
    unmountGame();
    speech.cancel();
  };

  ask();
  return cleanup;
}
