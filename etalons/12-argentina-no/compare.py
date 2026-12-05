"""Порівняння еталона на kit з оригіналом paraguay-12: кадри попіксельно і звук по вікнах 0,5 с.

  python3 compare.py frames <кадри_оригіналу> <кадри_порту>     (папки з t*.jpg від `render.js frames`)
  python3 compare.py audio  <оригінал.mp4|wav> <порт.mp4|wav>

Кадри: піксель «інший», якщо хоч один канал різниться більше ніж на TOL (JPEG дає ±кілька одиниць шуму
навіть на однаковій картинці). Поріг здачі — менше 0,5 % інших пікселів на КОЖНОМУ кадрі.
Звук: декодує ffmpeg-ом у моно float 48 кГц (ffprobe не потрібен), однакова тривалість і RMS кожного вікна 0,5 с у межах 1 дБ.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

TOL = 16          # 0..255 на канал
LIMIT_PCT = 0.5   # % інших пікселів на кадр
WIN = 0.5         # с
DB_LIMIT = 1.0    # дБ
SR = 48000


def frames(a_dir, b_dir):
    a_dir, b_dir = Path(a_dir), Path(b_dir)
    names = sorted((p.name for p in a_dir.glob("t*.jpg")), key=lambda n: float(n[1:-4]))
    if not names:
        sys.exit(f"немає кадрів у {a_dir}")
    worst, ok = 0.0, True
    for n in names:
        a = np.asarray(Image.open(a_dir / n).convert("RGB"), dtype=np.int16)
        b = np.asarray(Image.open(b_dir / n).convert("RGB"), dtype=np.int16)
        if a.shape != b.shape:
            print(f"{n}: різний розмір {a.shape} vs {b.shape}"); ok = False; continue
        d = np.abs(a - b).max(axis=2)
        pct = 100.0 * (d > TOL).mean()
        exact = 100.0 * (d > 0).mean()
        ys, xs = np.nonzero(d > TOL)
        box = f"  зона x{xs.min()}-{xs.max()} y{ys.min()}-{ys.max()}" if len(xs) else ""
        flag = "" if pct < LIMIT_PCT else "  ← ПОНАД ПОРІГ"
        print(f"{n[1:-4]:>6} с: {pct:6.3f} % інших (>{TOL}), {exact:6.3f} % хоч на 1, max {d.max():3d}{box}{flag}")
        worst = max(worst, pct); ok &= pct < LIMIT_PCT
    print(f"найгірший кадр: {worst:.3f} % → {'OK' if ok else 'FAIL'}")
    return ok


def pcm(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def audio(a_path, b_path):
    a, b = pcm(a_path), pcm(b_path)
    da, db = len(a) / SR, len(b) / SR
    print(f"тривалість: {da:.3f} с vs {db:.3f} с (різниця {abs(da - db) * 1000:.1f} мс)")
    n = int(min(len(a), len(b)) // (WIN * SR))
    step = int(WIN * SR)
    rms = lambda x: 20 * np.log10(max(np.sqrt(np.mean(x.astype(np.float64) ** 2)), 1e-9))
    worst, bad = 0.0, []
    for i in range(n):
        ra, rb = rms(a[i * step:(i + 1) * step]), rms(b[i * step:(i + 1) * step])
        dd = abs(ra - rb) if max(ra, rb) > -90 else 0.0   # обидва вікна — тиша
        worst = max(worst, dd)
        if dd > DB_LIMIT:
            bad.append(f"{i * WIN:.1f}–{(i + 1) * WIN:.1f} с: {ra:.2f} vs {rb:.2f} дБ")
    same = abs(da - db) < 0.01
    print(f"вікон по {WIN} с: {n} | найбільша різниця RMS: {worst:.3f} дБ (поріг {DB_LIMIT})")
    for s in bad:
        print("  ПОНАД ПОРІГ " + s)
    ok = same and not bad
    print("OK" if ok else "FAIL")
    return ok


if __name__ == "__main__":
    if len(sys.argv) != 4 or sys.argv[1] not in ("frames", "audio"):
        sys.exit(__doc__)
    sys.exit(0 if (frames if sys.argv[1] == "frames" else audio)(sys.argv[2], sys.argv[3]) else 1)
