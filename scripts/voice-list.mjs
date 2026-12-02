// Writes src/voice/phrases.json ({clipId: sentence}) from src/voice/phrases.ts.
import { writeFileSync } from "node:fs";
import { createServer } from "vite";

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom", logLevel: "error" });
try {
  const { allPhrases, clipId } = await server.ssrLoadModule("/src/voice/phrases.ts");
  const entries = allPhrases().map((t) => [clipId(t), t]).sort(([a], [b]) => a.localeCompare(b));
  writeFileSync("src/voice/phrases.json", JSON.stringify(Object.fromEntries(entries), null, 2) + "\n");
  console.log(`${entries.length} sentences -> src/voice/phrases.json`);
} finally {
  await server.close();
}
