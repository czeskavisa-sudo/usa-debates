"""Розпізнає озвучку по словах → videos/<slug>/voice/words.json. Це хребет усього відео.

  python tools/align.py <slug>

Озвучку кладе людина: videos/<slug>/voice/voiceover.wav (або .mp3). Якщо words.json уже є — нічого не робить
(щоб перерахувати, видали words.json).
"""
import sys
from wf import video_dir, save, probe, die


def main():
    if len(sys.argv) < 2:
        die("використання: python tools/align.py <slug>")
    vdir = video_dir(sys.argv[1]) / "voice"
    vo = next((vdir / n for n in ("voiceover.wav", "voiceover.mp3", "voiceover.m4a") if (vdir / n).exists()), None)
    if not vo:
        die(f"поклади озвучку у {vdir} під назвою voiceover.wav або voiceover.mp3")
    out = vdir / "words.json"
    if out.exists():
        print(f"вже є: {out}")
        return
    from faster_whisper import WhisperModel
    print("розпізнаю слова (кілька хвилин на довге відео)...", flush=True)
    model = WhisperModel("base.en", device="cpu", compute_type="int8")
    segs, _ = model.transcribe(str(vo), language="en", vad_filter=True, word_timestamps=True)
    words = []
    for s in segs:
        for w in (s.words or []):
            words.append([w.word.strip(), round(w.start, 2), round(w.end, 2)])
    save(out, {"audio": vo.name, "duration": round(probe(vo)["duration"], 3), "words": words})
    print(f"готово: {len(words)} слів, {probe(vo)['duration']:.1f} с → {out}")


if __name__ == "__main__":
    main()
