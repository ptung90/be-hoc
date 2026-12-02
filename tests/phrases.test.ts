import recorded from "../src/voice/phrases.json";
import {
  allPhrases, answerSay, BASKET_GREEN, BASKET_NUMBER, BASKET_RED, clipId, countSay, GAME_INTRO, GRADE_SAY, LESSON_SAY,
  LESSONS_SAY, NEW_RECORD, PICK_AVATAR, PRAISES, questionSay, ROUND_DONE, SOUND_ON, SUBJECT_SAY, TRY_AGAIN, TYPE_EMPTY, WHO_SAY,
} from "../src/voice/phrases";
import { ADDITION_10 } from "../src/math/addition";
import { findLesson } from "../src/curriculum";
import { f } from "./helpers";

test("questions and answers read the fact in words", () => {
  expect(questionSay(f("3+4"))).toBe("Ba cộng bốn bằng mấy?");
  expect(answerSay(f("3+4"))).toBe("Ba cộng bốn bằng bảy.");
  expect(questionSay(f("1+0"))).toBe("Một cộng không bằng mấy?");
  expect(answerSay(f("5+5"))).toBe("Năm cộng năm bằng mười.");
  expect(countSay(1)).toBe("Một.");
  expect(countSay(10)).toBe("Mười.");
});

test("every spoken sentence is listed once", () => {
  const all = allPhrases();
  expect(new Set(all).size).toBe(all.length);
  for (const x of ADDITION_10) {
    expect(all).toContain(questionSay(x));
    expect(all).toContain(answerSay(x));
  }
  for (let n = 1; n <= 10; n++) expect(all).toContain(countSay(n));
  const constants = [
    ...PRAISES, TRY_AGAIN, TYPE_EMPTY, NEW_RECORD, ROUND_DONE, SOUND_ON, WHO_SAY, GRADE_SAY, SUBJECT_SAY, LESSONS_SAY,
    PICK_AVATAR, LESSON_SAY, BASKET_RED, BASKET_GREEN, BASKET_NUMBER, ...Object.values(GAME_INTRO),
  ];
  for (const c of constants) expect(all).toContain(c);
  expect(findLesson("lop1", "toan", "cong10")!.say).toBe(LESSON_SAY);
});

test("every sentence has a recorded clip", () => {
  const ids = new Set(Object.keys(recorded));
  expect(allPhrases().filter((t) => !ids.has(clipId(t)))).toEqual([]);
});
