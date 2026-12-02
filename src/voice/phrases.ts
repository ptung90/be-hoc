import type { GameId } from "../curriculum";
import { ADDITION_10, type Fact } from "../math/addition";

/**
 * Every sentence the app speaks is built here, so the full list can be enumerated and
 * pre-recorded as audio clips (`npm run voice`; iPad Safari mutes its built-in speech).
 * Spoken sentences never contain free text such as a child's name.
 */

export const NUM_WORDS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín", "mười"];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const questionSay = (f: Fact) => cap(`${NUM_WORDS[f.a]} cộng ${NUM_WORDS[f.b]} bằng mấy?`);
export const answerSay = (f: Fact) => cap(`${NUM_WORDS[f.a]} cộng ${NUM_WORDS[f.b]} bằng ${NUM_WORDS[f.sum]}.`);
/** Counting aloud while apples light up: "Một." … "Mười." */
export const countSay = (n: number) => `${cap(NUM_WORDS[n])}.`;

export const PRAISES = ["Đúng rồi!", "Giỏi quá!", "Hay lắm!", "Tuyệt vời!"];
export const TRY_AGAIN = "Chưa đúng, bé thử lại nhé.";
export const TYPE_EMPTY = "Bé gõ số rồi nhấn Enter nhé.";
export const NEW_RECORD = "Kỷ lục mới!";
export const ROUND_DONE = "Xong rồi! Bé giỏi lắm.";
export const SOUND_ON = "Đã bật âm thanh";
export const WHO_SAY = "Ai học hôm nay?";
export const GRADE_SAY = "Bé học lớp mấy?";
export const SUBJECT_SAY = "Bé học môn gì?";
export const LESSONS_SAY = "Bé học bài nào?";
export const PICK_AVATAR = "Chọn một hình cho bé nhé.";
export const LESSON_SAY = "Bảng cộng trong phạm vi mười. Bé chọn trò chơi nhé.";
export const GAME_INTRO: Record<GameId, string> = {
  "dem-chon": "Bé đếm táo rồi bấm vào số đúng nhé.",
  "bo-gio": "Kéo táo bỏ vào giỏ nào.",
  "go-dap-an": "Bé gõ số rồi nhấn Enter nhé.",
};
export const BASKET_RED = "Kéo táo đỏ vào giỏ.";
export const BASKET_GREEN = "Giờ kéo táo xanh vào giỏ.";
export const BASKET_NUMBER = "Kéo số đúng vào ô trống.";

/** Every sentence the app can speak, without duplicates. */
export function allPhrases(facts: Fact[] = ADDITION_10): string[] {
  const out = new Set<string>([
    ...PRAISES, TRY_AGAIN, TYPE_EMPTY, NEW_RECORD, ROUND_DONE, SOUND_ON, WHO_SAY, GRADE_SAY, SUBJECT_SAY, LESSONS_SAY,
    PICK_AVATAR, LESSON_SAY, BASKET_RED, BASKET_GREEN, BASKET_NUMBER, ...Object.values(GAME_INTRO),
  ]);
  for (const f of facts) out.add(questionSay(f)).add(answerSay(f));
  for (let n = 1; n <= 10; n++) out.add(countSay(n));
  return [...out];
}

/** Stable 8-hex-digit id of a sentence (FNV-1a over UTF-8): the clip's file name. */
export function clipId(text: string): string {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(text.normalize("NFC"))) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
