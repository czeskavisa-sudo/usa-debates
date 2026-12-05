"""Ріже три файли озвучки (по одному на голос) на репліки й складає їх у порядку дебатів.

  python tools/voice_split.py <slug>

Вхід:  videos/<slug>/voice/raw/MOD.mp3, YES.mp3, NO.mp3 (або .wav / .m4a) — те, що людина згенерувала в ElevenLabs
       з voice_MOD.txt, voice_YES.txt, voice_NO.txt;
       videos/<slug>/voice/lines.json (з voice_prep.py).
Вихід: videos/<slug>/voice/chunks/001_MOD.wav, 002_YES.wav … — по репліці;
       videos/<slug>/voice/pauses.json — пауза після кожної репліки (crossfire коротше), якщо файлу ще немає.
Далі:  npm run voice-join -- <slug>  →  npm run align -- <slug>

Ріже не за тишею, а за розпізнаними словами: знає текст кожної репліки й шукає, де вона закінчується.
Репліку, яку розпізнано погано (менше 60 % слів), друкує — її варто переслухати або перегенерувати.
"""
import re, sys
from difflib import SequenceMatcher
from wf import video_dir, load, save, ffmpeg, probe, die

PAD_IN, PAD_OUT = 0.08, 0.18          # запас до першого і після останнього слова репліки
PAUSE = {"default": 0.35, "crossfire": 0.12}


_ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen " \
        "seventeen eighteen nineteen".split()
_TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def _int_words(n):
    if n < 20:
        return _ONES[n]
    if n < 100:
        return _TENS[n // 10] + ("" if n % 10 == 0 else " " + _ONES[n % 10])
    if n < 1000:
        return _ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " " + _int_words(n % 100))
    for size, name in ((10 ** 9, "billion"), (10 ** 6, "million"), (1000, "thousand")):
        if n >= size:
            return _int_words(n // size) + " " + name + ("" if n % size == 0 else " " + _int_words(n % size))


def _num_words(m):
    """Число з розпізнавача (4.7, 33.3%, 70,000, $15) → слова, як у тексті для ElevenLabs."""
    s = m.group(0)
    pct, dollar = s.endswith("%"), s.startswith("$")
    s = s.strip("%$").replace(",", "")
    whole, _, frac = s.partition(".")
    out = _int_words(int(whole)) if whole else "zero"
    if frac:
        out += " point " + " ".join(_ONES[int(d)] for d in frac)
    return " " + out + (" percent" if pct else "") + (" dollars" if dollar else "") + " "


def tokens(text):
    text = re.sub(r"\[[^\]]*\]", " ", text)          # позначки ElevenLabs не вимовляються
    text = re.sub(r"\$?\d[\d,]*(?:\.\d+)?%?", _num_words, text)   # розпізнавач пише числа цифрами, текст — словами
    return [t for t in re.sub(r"[^a-z0-9' ]", " ", text.lower().replace("-", " ")).split() if t]


def recognize(path, model):
    segs, _ = model.transcribe(str(path), language="en", vad_filter=True, word_timestamps=True)
    out = []
    for s in segs:
        for w in (s.words or []):
            for t in tokens(w.word):
                out.append((t, w.start, w.end))
    return out


def split_one(src, mine, model, chunks_dir):
    rec = recognize(src, model)
    dur = probe(src)["duration"]
    exp, owner = [], []
    for k, l in enumerate(mine):
        tk = tokens(l["text"])
        exp += tk
        owner += [k] * len(tk)
    sm = SequenceMatcher(None, [r[0] for r in rec], exp, autojunk=False)
    hits = [[] for _ in mine]                      # індекси розпізнаних слів, що належать репліці
    for a, b, size in sm.get_matching_blocks():
        for d in range(size):
            hits[owner[b + d]].append(a + d)
    weak = []
    for k, l in enumerate(mine):
        need = len(tokens(l["text"])) or 1
        if len(hits[k]) / need < 0.6:
            weak.append(f"{l['n']}_{l['speaker']} (розпізнано {len(hits[k])} з {need} слів)")
    # межа між сусідніми репліками — у найдовшій паузі між останнім впізнаним словом однієї й першим наступної;
    # невпізнані слова між ними (злиті чи розірвані слова) так не губляться
    cuts = [0.0]
    for k in range(1, len(mine)):
        prev = next((max(hits[j]) for j in range(k - 1, -1, -1) if hits[j]), -1)
        nxt = next((min(hits[j]) for j in range(k, len(mine)) if hits[j]), len(rec))
        if prev < 0 or nxt >= len(rec) or nxt <= prev:
            lo_t = rec[prev][2] if prev >= 0 else 0.0
            hi_t = rec[nxt][1] if nxt < len(rec) else dur
            cuts.append((lo_t + hi_t) / 2)
            continue
        j = max(range(prev, nxt), key=lambda j: rec[j + 1][1] - rec[j][2])
        cuts.append((rec[j][2] + rec[j + 1][1]) / 2)
    cuts.append(dur)
    for k, l in enumerate(mine):
        a, b = cuts[k], cuts[k + 1]
        inside = [w for w in rec if w[1] >= a - 1e-3 and w[2] <= b + 1e-3]
        if inside:                                 # підрізати тишу по краях, лишивши запас
            a = max(a, inside[0][1] - PAD_IN)
            b = min(b, inside[-1][2] + PAD_OUT)
        ffmpeg(["-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i", src, "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le",
                chunks_dir / f"{l['n']}_{l['speaker']}.wav"])
    return weak


def main():
    if len(sys.argv) < 2:
        die("використання: python tools/voice_split.py <slug>")
    vdir = video_dir(sys.argv[1]) / "voice"
    lines = load(vdir / "lines.json")["lines"]
    raw = vdir / "raw"
    srcs = {}
    for who in ("MOD", "YES", "NO"):
        f = next((raw / f"{who}{e}" for e in (".mp3", ".wav", ".m4a") if (raw / f"{who}{e}").exists()), None)
        if not f:
            die(f"поклади озвучку голосу {who} у {raw} під назвою {who}.mp3 (або .wav)")
        srcs[who] = f
    chunks = vdir / "chunks"
    chunks.mkdir(exist_ok=True)
    for old in chunks.glob("*"):
        old.unlink()
    from faster_whisper import WhisperModel
    print("розпізнаю слова трьох голосів (кілька хвилин)...", flush=True)
    model = WhisperModel("base.en", device="cpu", compute_type="int8")
    weak = []
    for who, f in srcs.items():
        mine = [l for l in lines if l["speaker"] == who]
        weak += split_one(f, mine, model, chunks)
        print(f"  {who}: {len(mine)} реплік", flush=True)
    if not (vdir / "pauses.json").exists():
        after = {f"{l['n']}_{l['speaker']}": PAUSE["crossfire"] for i, l in enumerate(lines[:-1])
                 if "crossfire" in l["section"].lower() and "crossfire" in lines[i + 1]["section"].lower()}
        save(vdir / "pauses.json", {"default": PAUSE["default"], "after": after})
    for stale in ("voiceover.wav", "words.json", "turns.json", "voice_mastered.wav"):
        if (vdir / stale).exists():
            (vdir / stale).unlink()
    print(f"готово: {len(lines)} реплік → {chunks}")
    if weak:
        print("ПЕРЕСЛУХАЙ (розпізнано погано — можливо, голос сказав не те або проковтнув):")
        for w in weak:
            print("  - " + w)


if __name__ == "__main__":
    main()
