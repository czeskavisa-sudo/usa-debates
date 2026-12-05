"""Склеює шматки озвучки з ElevenLabs в один файл.

  python tools/voice_join.py <slug>

Вхід:  videos/<slug>/voice/chunks/01.mp3, 02.mp3 ... (у порядку номерів; mp3 або wav)
       videos/<slug>/voice/pauses.json (необовʼязково): {"default": 0.35, "after": {"03": 0.9}} — пауза після шматка
Вихід: videos/<slug>/voice/voiceover.wav (моно, 48 кГц). Після цього: python tools/align.py <slug>
       videos/<slug>/voice/turns.json — якщо шматки названі NNN_ROLE (з voice_split.py): хто говорить з якої по яку
       секунду: {"turns": [{"n": "001", "speaker": "YES", "start": 0.0, "end": 2.41}, ...]}
"""
import re, sys
from wf import video_dir, load, save, ffmpeg, probe, die


def main():
    if len(sys.argv) < 2:
        die("використання: python tools/voice_join.py <slug>")
    vdir = video_dir(sys.argv[1]) / "voice"
    chunks = sorted([p for p in (vdir / "chunks").glob("*") if p.suffix.lower() in (".mp3", ".wav", ".m4a")])
    if not chunks:
        die(f"немає шматків у {vdir / 'chunks'}")
    pauses = load(vdir / "pauses.json", default={"default": 0.35, "after": {}})
    args, fc, turns, t = [], "", [], 0.0
    for i, c in enumerate(chunks):
        args += ["-i", c]
        gap = 0 if i == len(chunks) - 1 else float(pauses.get("after", {}).get(c.stem, pauses.get("default", 0.35)))
        d = probe(c)["duration"]
        m = re.match(r"^(\d{3})_(MOD|YES|NO)$", c.stem)
        if m:
            turns.append({"n": m.group(1), "speaker": m.group(2), "start": round(t, 3), "end": round(t + d, 3)})
        t += d + gap
        fc += f"[{i}:a]aformat=channel_layouts=mono,aresample=48000,apad=pad_dur={gap:.3f}[c{i}];"
    fc += "".join(f"[c{i}]" for i in range(len(chunks))) + f"concat=n={len(chunks)}:v=0:a=1[a]"
    out = vdir / "voiceover.wav"
    ffmpeg([*args, "-filter_complex", fc, "-map", "[a]", "-c:a", "pcm_s16le", out])
    if turns:
        save(vdir / "turns.json", {"turns": turns})
    for stale in ("words.json", "voice_mastered.wav"):
        if (vdir / stale).exists():
            (vdir / stale).unlink()
    print(f"готово: {len(chunks)} шматків → {out} ({probe(out)['duration']:.1f} с)")


if __name__ == "__main__":
    main()
