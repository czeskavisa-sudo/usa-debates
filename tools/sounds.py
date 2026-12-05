"""Бібліотека звуків студії: приймання, перевірка, облік. Бібліотека накопичується, а не створюється разом.

  npm run sounds -- add <файл> --name paper_flip_01 --tone neutral --size small \
                    --src <посилання> --license CC0 --author "<хто автор>" [--note "..."]
  npm run sounds -- check          перевірити всю бібліотеку (імена, формат, ліцензії)
  npm run sounds -- list [родина]  що вже є
  npm run sounds -- need           яких родин бракує до цілі (sounds/targets.json)

`add` сам: обрізає тишу на початку й у кінці, вирівнює пік до -3 дБ, зберігає WAV 48 кГц у sounds/<родина>/,
дописує рядок у sounds/LICENSES.csv і перебудовує sounds/index.json. Без джерела й ліцензії звук не приймається.
"""
import csv, datetime, re, sys
from pathlib import Path
from wf import ROOT, load, save, ffmpeg, probe, levels, die

LIB = ROOT / "sounds"
NAME = re.compile(r"^([a-z]+)_([a-z0-9]+(?:_[a-z0-9]+)*)_(\d{2})$")
TONES = ("neutral", "serious")
SIZES = ("small", "medium", "big")
OK_LICENSES = ("CC0", "Pixabay", "Mixkit", "Sonniss", "Own", "Purchased")
MAX_SEC = {"amb": 20.0, "riser": 12.0, "music": 8.0}
FIELDS = ["file", "family", "tone", "size", "seconds", "source", "license", "author", "added", "by", "note"]


def targets():
    return load(LIB / "targets.json")["families"]


def rows():
    f = LIB / "LICENSES.csv"
    if not f.exists():
        return []
    with f.open(encoding="utf-8", newline="") as fh:
        return list(csv.DictReader(fh))


def write_rows(rs):
    with (LIB / "LICENSES.csv").open("w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(sorted(rs, key=lambda r: r["file"]))
    save(LIB / "index.json", {r["file"][:-4]: {"family": r["family"], "tone": r["tone"], "size": r["size"],
                                                "seconds": float(r["seconds"]), "path": f'{r["family"]}/{r["file"]}'}
                              for r in sorted(rs, key=lambda r: r["file"])})


def opt(args, key, required=True, default=None):
    if key in args:
        return args[args.index(key) + 1]
    if required:
        die(f"бракує {key}")
    return default


def add(args):
    src = Path(args[0]).expanduser()
    if not src.exists():
        die(f"немає файлу: {src}")
    name, tone, size = opt(args, "--name"), opt(args, "--tone"), opt(args, "--size")
    link, lic, author = opt(args, "--src"), opt(args, "--license"), opt(args, "--author")
    m = NAME.match(name)
    if not m:
        die("імʼя має вигляд родина_що_саме_NN, малими латинськими: paper_flip_01, impact_low_boom_03")
    fam = m.group(1)
    if fam not in targets():
        die(f"невідома родина «{fam}». Дозволені: {', '.join(sorted(targets()))}")
    if tone not in TONES or size not in SIZES:
        die(f"--tone: {'/'.join(TONES)}; --size: {'/'.join(SIZES)}")
    if lic not in OK_LICENSES:
        die(f"--license має бути одним із: {', '.join(OK_LICENSES)}. Інші ліцензії (NC, BY, «editorial», вирізане з ігор "
            f"і фільмів) не приймаються — за них знімають монетизацію")
    if not link.startswith("http") and lic != "Own":
        die("--src має бути посиланням на сторінку, де звук скачано")
    rs = rows()
    if any(r["file"] == name + ".wav" for r in rs):
        die(f"{name} вже є; візьми наступний номер")
    out = LIB / fam / f"{name}.wav"
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(".tmp.wav")
    trim = ("silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.005,areverse,"
            "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,areverse")
    ffmpeg(["-i", src, "-af", trim, "-ar", "48000", "-c:a", "pcm_s16le", tmp])
    _mean, peak = levels(tmp)
    ffmpeg(["-i", tmp, "-af", f"volume={-3.0 - peak:.2f}dB,afade=t=in:d=0.003", "-ar", "48000", "-c:a", "pcm_s16le",
            "-map_metadata", "-1", "-fflags", "+bitexact", out])
    tmp.unlink()
    sec = probe(out)["duration"]
    if sec > MAX_SEC.get(fam, 5.0):
        out.unlink()
        die(f"задовгий: {sec:.1f} с (для родини {fam} до {MAX_SEC.get(fam, 5.0)} с). Обріж і додай знову")
    if sec < 0.03:
        out.unlink()
        die("після обрізання тиші нічого не лишилось — файл порожній або дуже тихий")
    rs.append({"file": out.name, "family": fam, "tone": tone, "size": size, "seconds": f"{sec:.2f}", "source": link,
               "license": lic, "author": author, "added": datetime.date.today().isoformat(),
               "by": opt(args, "--by", False, ""), "note": opt(args, "--note", False, "")})
    write_rows(rs)
    print(f"додано: sounds/{fam}/{out.name} ({sec:.2f} с). У бібліотеці {len(rs)} звуків")


def check():
    rs, p = rows(), []
    listed = {r["file"] for r in rs}
    on_disk = {f.name: f for f in LIB.rglob("*.wav")}
    for n in sorted(set(on_disk) - listed):
        p.append(f"{n}: файл є, а запису про ліцензію немає (додавай тільки через `add`)")
    for r in rs:
        if r["file"] not in on_disk:
            p.append(f'{r["file"]}: запис є, файлу немає')
        if not NAME.match(r["file"][:-4]):
            p.append(f'{r["file"]}: імʼя не за правилом')
        if r["license"] not in OK_LICENSES or not r["source"]:
            p.append(f'{r["file"]}: немає ліцензії або джерела')
    if p:
        print(f"SOUNDS: FAIL ({len(p)})")
        for x in p:
            print("  - " + x)
        sys.exit(2)
    write_rows(rs)
    print(f"SOUNDS: OK — {len(rs)} звуків")


def by_family():
    c = {}
    for r in rows():
        c[r["family"]] = c.get(r["family"], 0) + 1
    return c


def main():
    cmd, args = (sys.argv[1] if len(sys.argv) > 1 else ""), sys.argv[2:]
    if cmd == "add" and args:
        add(args)
    elif cmd == "check":
        check()
    elif cmd == "list":
        for r in rows():
            if not args or r["family"] == args[0]:
                print(f'{r["file"][:-4]:34s} {r["tone"]:8s} {r["size"]:7s} {r["seconds"]:>5s} с  {r["note"]}')
    elif cmd == "need":
        have, t = by_family(), targets()
        for fam in sorted(t, key=lambda f: have.get(f, 0) / t[f]["target"]):
            n, goal = have.get(fam, 0), t[fam]["target"]
            mark = "готово" if n >= goal else f"бракує {goal - n}"
            print(f'{fam:10s} {n:3d}/{goal:<3d} {mark:12s} {t[fam]["what"]}')
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
