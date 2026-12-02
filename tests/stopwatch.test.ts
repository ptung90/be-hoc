import { createStopwatch, formatTime } from "../src/learn/stopwatch";

test("pauses and resumes", () => {
  let t = 0;
  const sw = createStopwatch(() => t);
  expect(sw.running()).toBe(false);
  sw.start(); t = 1000;
  expect(sw.elapsed()).toBe(1000);
  sw.pause(); t = 5000;
  expect(sw.elapsed()).toBe(1000);
  expect(sw.running()).toBe(false);
  sw.start(); t = 5500;
  expect(sw.elapsed()).toBe(1500);
  sw.start(); t = 6000; // start while running does not reset
  expect(sw.elapsed()).toBe(2000);
});

test("formatTime", () => {
  expect([0, 9_400, 61_000, 754_000].map(formatTime)).toEqual(["0:00", "0:09", "1:01", "12:34"]);
});
