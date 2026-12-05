"""Збирає відео зі сцен і зводить звук. Без токенів, однаково на macOS і Windows.

  python tools/assemble.py <slug>                 готове відео → videos/<slug>/out/<slug>.mp4
  python tools/assemble.py <slug> --scenes 03-07  перегляд кількох сусідніх сцен із голосом → out/preview_03-07.mp4

Три правила, за які заплачено у відео про Парагвай:
  1. Голос — ОДНА суцільна доріжка на все відео. По сценах він не ріжеться ніколи.
  2. Звук кожної сцени ставиться на свою абсолютну секунду шкали, а не клеїться встик (інакше копиться дрейф).
  3. Гучність голосу вирівнюється один раз; на зведенні лише лімітер, без другого вирівнювання.
"""
import sys
import json
from wf import ROOT, FPS, video_dir, load, config, ffmpeg, probe, stream_seconds, die

STRIP = ["-map_metadata", "-1", "-map_chapters", "-1", "-fflags", "+bitexact", "-flags:v", "+bitexact",
         "-flags:a", "+bitexact", "-movflags", "+faststart"]


def master_voice(vdir, cfg):
    src = next((vdir / "voice" / n for n in ("voiceover.wav", "voiceover.mp3", "voiceover.m4a")
                if (vdir / "voice" / n).exists()), None)
    if not src:
        die("немає озвучки у voice/")
    out = vdir / "voice" / "voice_mastered.wav"
    # легкий майстер голосу (mix.voice_chain): зрізати бубніння низів, додати розбірливості; далі loudnorm
    chain = cfg.get("voice_chain", "")
    af = "aformat=channel_layouts=mono," + (chain + "," if chain else "") + f"loudnorm={cfg['voice_loudnorm']}"
    stamp = out.with_suffix(".chain.txt")  # якщо ланцюг у config змінився — перемайстерити
    stale = not out.exists() or out.stat().st_mtime < src.stat().st_mtime or \
        not stamp.exists() or stamp.read_text(encoding="utf-8") != af
    if stale:
        ffmpeg(["-i", src, "-af", af, "-ar", "48000", "-c:a", "pcm_s16le", out])
        stamp.write_text(af, encoding="utf-8")
    return out


def music_bed(vdir, cfg, dur, work):
    out = work / "music.wav"
    fade = f"afade=t=in:d=2,afade=t=out:st={max(0, dur - 3):.2f}:d=3"
    music_file = cfg.get("music_file")
    st = vdir / "state.json"
    if st.exists():  # музика конкретного відео має перевагу над каналом
        music_file = json.loads(st.read_text(encoding="utf-8")).get("music_file") or music_file
    if music_file:
        src = ROOT / "channel" / "music" / music_file
        if not src.exists():
            die(f"немає музичного файлу: {src}")
        ffmpeg(["-stream_loop", "-1", "-i", src, "-t", f"{dur:.3f}", "-af", f"aformat=channel_layouts=stereo,{fade}",
                "-ar", "48000", "-c:a", "pcm_s16le", out])
        return out
    # музики немає — тиша (без синтезу)
    ffmpeg(["-f", "lavfi", "-t", f"{dur:.3f}", "-i", "anullsrc=r=48000:cl=stereo", "-c:a", "pcm_s16le", out])
    return out


def main():
    if len(sys.argv) < 2:
        die("використання: python tools/assemble.py <slug> [--scenes AA-BB]")
    slug = sys.argv[1]
    vdir, cfg = video_dir(slug), config()["mix"]
    tl = load(vdir / "timeline.json")
    scenes = tl["scenes"]
    name = slug
    if "--scenes" in sys.argv:
        a, b = sys.argv[sys.argv.index("--scenes") + 1].split("-")
        ids = [s["id"] for s in scenes]
        if a not in ids or b not in ids:
            die("немає таких сцен на шкалі")
        scenes = scenes[ids.index(a): ids.index(b) + 1]
        name = f"preview_{a}-{b}"
    t0, t1 = scenes[0]["start"], scenes[-1]["end"]
    dur = t1 - t0
    out = vdir / "out"
    work = out / "_work"
    work.mkdir(parents=True, exist_ok=True)

    # 1. кожна сцена відрендерена й має рівно свою довжину
    bad, clips = [], []
    for s in scenes:
        mp4 = vdir / "scenes" / s["id"] / "out" / "scene.mp4"
        if not mp4.exists():
            bad.append(f'сцена {s["id"]}: немає рендеру {mp4}')
            continue
        v = stream_seconds(mp4, "v")
        if abs(v - s["duration"]) > 1.5 / FPS:
            bad.append(f'сцена {s["id"]}: відео {v:.2f} с, а на шкалі {s["duration"]:.2f} с — перерендери після зміни шкали')
        clips.append((s, mp4))
    if bad:
        die("збирання зупинено:\n  - " + "\n  - ".join(bad))

    # 2. картинка встик (без перекодування)
    lst = work / "concat.txt"
    lst.write_text("".join(f"file '{mp4.as_posix()}'\n" for _s, mp4 in clips), encoding="utf-8")
    video = work / "video.mp4"
    ffmpeg(["-f", "concat", "-safe", "0", "-i", lst, "-an", "-c:v", "copy", video])

    # 3. звуки сцен — кожна на своїй абсолютній секунді
    args, fc = [], ""
    for i, (s, mp4) in enumerate(clips):
        args += ["-i", mp4]
        ms = int(round((s["start"] - t0) * 1000))
        fc += f"[{i}:a]aformat=channel_layouts=stereo,adelay={ms}:all=1[s{i}];"
    fc += "".join(f"[s{i}]" for i in range(len(clips)))
    fc += f"amix=inputs={len(clips)}:duration=longest:normalize=0,apad,atrim=end={dur:.4f}[a]"
    sfx = work / "sfx.wav"
    ffmpeg([*args, "-filter_complex", fc, "-map", "[a]", "-ar", "48000", "-c:a", "pcm_s16le", sfx])

    # 4. голос (суцільний) і музика
    voice = master_voice(vdir, cfg)
    music = music_bed(vdir, cfg, dur, work)

    # 5. зведення: музика присідає під звуками, наприкінці тільки лімітер
    fc = (f"[0:a]atrim=start={t0:.4f}:end={t1:.4f},asetpts=PTS-STARTPTS,aformat=channel_layouts=stereo,"
          f"afade=t=out:st={max(0, dur - .06):.3f}:d=0.06,volume={cfg['voice']}[v];"
          f"[1:a]volume={cfg['sfx']},asplit=2[s][key];"
          f"[2:a]volume={cfg['music']}[m0];[m0][key]sidechaincompress=threshold=0.015:ratio=5:attack=5:release=280[m];"
          f"[v][s][m]amix=inputs=3:duration=longest:normalize=0,alimiter=limit={cfg['limiter']},"
          f"apad,atrim=end={dur:.4f}[a]")
    mix = work / "mix.wav"
    ffmpeg(["-i", voice, "-i", sfx, "-i", music, "-filter_complex", fc, "-map", "[a]", "-ar", "48000",
            "-c:a", "pcm_s16le", mix])

    # 6. фінальний файл, без метаданих
    final = out / f"{name}.mp4"
    ffmpeg(["-i", video, "-i", mix, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-ac", "2",
            "-b:a", "192k", "-t", f"{dur:.4f}", *STRIP, final])
    info = probe(final)
    print(f"готово: {final} | {info['duration']:.2f} с | сцен: {len(clips)}")
    if name == slug:
        print("далі: python tools/gate.py", slug, "final")


if __name__ == "__main__":
    main()
