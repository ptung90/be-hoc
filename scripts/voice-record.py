"""Records one mp3 per sentence in src/voice/phrases.json into public/voice/<id>.mp3.

Uses Microsoft's Vietnamese neural voice through the edge-tts package
(`pip install edge-tts`). Only sentences without a clip are recorded; clips
whose sentence is gone are deleted.
"""
import asyncio
import json
import pathlib

import edge_tts

VOICE = "vi-VN-HoaiMyNeural"
# A little slower than normal for young children. The service refuses some sentences at some
# rates (no audio, every time), so other slow rates close by are tried before giving up.
RATES = ["-10%", "-15%", "-12%", "-5%", "-20%", "-8%", "+0%"]
ROOT = pathlib.Path(__file__).resolve().parent.parent
LIST = ROOT / "src" / "voice" / "phrases.json"
OUT = ROOT / "public" / "voice"


async def main() -> None:
    phrases: dict[str, str] = json.loads(LIST.read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob("*.mp3"):
        if f.stem not in phrases:
            f.unlink()
            print("removed", f.name)
    todo = [(i, t) for i, t in phrases.items() if not (OUT / f"{i}.mp3").exists()]
    for n, (i, text) in enumerate(todo, 1):
        for attempt in range(len(RATES) * 2):
            rate = RATES[attempt % len(RATES)]
            try:
                await edge_tts.Communicate(text, VOICE, rate=rate).save(str(OUT / f"{i}.mp3"))
                break
            except edge_tts.exceptions.NoAudioReceived:
                (OUT / f"{i}.mp3").unlink(missing_ok=True)
                if attempt == len(RATES) * 2 - 1:
                    raise
                await asyncio.sleep(1)
        print(f"{n}/{len(todo)} {i} {text}", flush=True)
    print(f"done: {len(phrases)} sentences, {len(todo)} recorded")


asyncio.run(main())
