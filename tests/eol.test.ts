// Source files use LF line endings (Windows tools may silently write CRLF).
const files = import.meta.glob(["../src/**/*.{ts,css,json}", "../tests/**/*.ts", "../scripts/*"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

test("source files use LF line endings", () => {
  expect(Object.keys(files).length).toBeGreaterThan(3);
  expect(Object.entries(files).filter(([, text]) => text.includes("\r")).map(([f]) => f)).toEqual([]);
});
