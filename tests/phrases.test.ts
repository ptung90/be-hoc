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

test("money sentences", async () => {
  const { priceSay, changeSay, shortSay, earnSay } = await import("../src/voice/phrases");
  expect(priceSay("cá", 7)).toBe("Cá giá bảy nghìn. Bé đưa tiền cho cô nhé!");
  expect(priceSay("đùi gà", 9)).toBe("Đùi gà giá chín nghìn. Bé đưa tiền cho cô nhé!");
  expect(changeSay(3)).toBe("Cô thối lại bé ba nghìn.");
  expect(shortSay(2)).toBe("Còn thiếu hai nghìn nữa bé ơi.");
  expect(earnSay(10)).toBe("Bé được mười nghìn đồng!");
});

test("every money, shop and pet sentence is listed", async () => {
  const p = await import("../src/voice/phrases");
  const { FOODS, PET_NAMES } = await import("../src/pet/config");
  const all = allPhrases();
  for (const food of FOODS) expect(all).toContain(p.priceSay(food.name, food.price / 1000));
  for (let k = 1; k <= 9; k++) expect(all).toEqual(expect.arrayContaining([p.shortSay(k), p.changeSay(k)]));
  for (let k = 1; k <= 10; k++) expect(all).toContain(p.earnSay(k));
  for (const n of PET_NAMES) {
    for (const say of [p.hungrySay, p.fullSay, p.sleepySay, p.growSay, p.hatchSay, p.eggWaitSay]) expect(all).toContain(say(n));
  }
  for (const c of [p.PICK_EGG, p.PICK_NAME, p.NEW_EGG, p.YUM, p.SHOP_HELLO, p.NOT_ENOUGH, p.ENOUGH, p.THANKS, p.BASKET_EMPTY, p.EARN_NONE, p.MISS_YOU]) {
    expect(all).toContain(c);
  }
  expect(all).toHaveLength(110 + 8 + 9 + 9 + 10 + 6 * 8 + 11);
  expect(new Set(all.map(clipId)).size).toBe(all.length);
});
