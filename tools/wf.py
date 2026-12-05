"""Спільні хелпери інструментів студії. Працює однаково на macOS і Windows: без shell, без ffprobe."""
import json, os, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FPS = 30
FFMPEG = os.environ.get("FFMPEG", "ffmpeg")


def die(msg):
    print(f"FAIL: {msg}")
    sys.exit(2)


def video_dir(slug):
    d = ROOT / "videos" / slug
    if not d.is_dir():
        die(f"немає папки відео: {d}")
    return d


def load(path, default=None):
    p = Path(path)
    if not p.exists():
        if default is not None:
            return default
        die(f"немає файлу: {p}")
    return json.loads(p.read_text(encoding="utf-8"))


def save(path, data):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")


def config():
    return load(ROOT / "channel" / "config.json")


def snap(t):
    """Секунди → найближчий кадр. Межі сцен тільки на сітці кадрів, інакше при склейці копиться дрейф."""
    return round(round(t * FPS) / FPS, 4)


def ffmpeg(args, capture=False):
    cmd = [FFMPEG, "-hide_banner", "-y", *[str(a) for a in args]]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0 and not capture:
        die("ffmpeg:\n" + "\n".join(r.stderr.strip().splitlines()[-4:]) if r.stderr.strip() else "ffmpeg впав")
    return r.stderr


def probe(path):
    """Тривалість і потоки з `ffmpeg -i` (ffprobe не використовуємо)."""
    err = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path)], capture_output=True, text=True,
                         encoding="utf-8", errors="replace").stderr
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", err)
    if not m:
        die(f"не читається медіафайл: {path}")
    h, mn, s = m.groups()
    return {
        "duration": int(h) * 3600 + int(mn) * 60 + float(s),
        "video": bool(re.search(r"Stream #.*Video:", err)),
        "audio": bool(re.search(r"Stream #.*Audio:", err)),
        "stereo": bool(re.search(r"Audio:.*stereo", err)),
    }


def stream_seconds(path, kind):
    """Точна довжина одного потоку (kind: 'v' або 'a') — декодуємо в null і читаємо останній time=."""
    drop = "-an" if kind == "v" else "-vn"
    err = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path), drop, "-f", "null", "-"],
                         capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    t = re.findall(r"time=(\d+):(\d+):(\d+\.\d+)", err)
    if not t:
        return 0.0
    h, mn, s = t[-1]
    return int(h) * 3600 + int(mn) * 60 + float(s)


def levels(path, start=None, end=None, extra=""):
    """mean/max dB усього файлу або вікна [start,end]."""
    af = (f"atrim=start={start}:end={end}," if start is not None else "") + extra + "volumedetect"
    err = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path), "-af", af, "-f", "null", "-"],
                         capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    mean = re.search(r"mean_volume: (-?[\d.]+) dB", err)
    mx = re.search(r"max_volume: (-?[\d.]+) dB", err)
    return (float(mean.group(1)) if mean else -99.0, float(mx.group(1)) if mx else -99.0)


def norm_word(w):
    return re.sub(r"[^a-z0-9']", "", w.lower())


def scene_meta(html_path):
    txt = Path(html_path).read_text(encoding="utf-8")
    m = re.search(r'id="root"[^>]*', txt)
    if not m:
        return None
    tag = m.group(0)
    s = re.search(r'data-start="([\d.]+)"', tag)
    d = re.search(r'data-duration="([\d.]+)"', tag)
    return {"start": float(s.group(1)) if s else None, "duration": float(d.group(1)) if d else None}
