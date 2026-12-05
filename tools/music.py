"""Музика студії: бібліотека, що сама поповнюється, і підкладка відео. Без музики `gate final` не пройде.

  npm run music -- list                          які треки вже є в бібліотеці й у скількох відео звучали
  npm run music -- check                         кожен файл бібліотеки має запис із ліцензією, і навпаки
  npm run music -- find <настрій> [--limit 12] [--seed <slug>] [--text слово] [--bpm 60-110] [--refresh]
                                                 кандидати з каталогу джерела під настрій (нічого не качає)
  npm run music -- add "<назва треку>" --moods pulse,clash [--dry-run]
                                                 завантажити трек із каталогу в бібліотеку й записати ліцензію та кредит
  npm run music -- reject <id> --why "причина"   прибрати трек із бібліотеки й більше його не пропонувати
  npm run music -- <slug>                        зібрати підкладку за планом videos/<slug>/music.json

Настрої дебатів: hook | pulse | clash | weigh | close. Переможних (triumph) і комічних немає — канал нейтральний.
Джерело й обмеження — channel/config.json → music. Треки беруться ТІЛЬКИ з дозволеного каталогу (зараз incompetech.com,
Kevin MacLeod, Creative Commons BY 4.0: безкоштовно, з кредитом в описі відео). Трек з іншого місця людина кладе сама
й дописує запис у LIBRARY.json руками.

План підкладки (пише музичний редактор за картою тону з direction/bible.md):
  {"fade": 0.8,
   "segments": [{"track": "hook-track", "from": 0, "to": 21.4},
                {"track": "pulse-track", "from": 21.4, "to": 220.0},
                {"track": "clash-track", "from": 220.0, "to": 268.5},
                {"silence": true, "from": 268.5, "to": 270.2},
                {"track": "close-track", "from": 270.2, "to": "end", "gain": 0.85}]}
Зміна треку — лише на межі сегмента дебатів (раунд, crossfire, закриття) у паузі голосу, ніколи посеред репліки однієї
сторони: зміна музики під однією стороною читається як оцінка.

Вихід: channel/music/<slug>-bed.mp3, поле music_file у state.json, рядки кредиту в channel/music/CREDITS.md
(їх копірайтер переносить в опис відео).
"""
import datetime, hashlib, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path
from wf import ROOT, video_dir, load, save, config, ffmpeg, probe, levels, die

MUSIC = ROOT / "channel" / "music"
LIB = MUSIC / "library"
INDEX = LIB / "LIBRARY.json"
CACHE = ROOT / ".cache" / "music" / "catalog.json"
OK_LICENSES = ("CC0", "CC BY 4.0", "CC BY 3.0", "Pixabay", "YouTube Audio Library", "Purchased", "Own")
UA = {"User-Agent": "Mozilla/5.0 (music library tool)"}

# настрій студії → позначки «feel» каталогу: any — хоча б одна з них; plus — додають балів; no — трек не підходить
MOOD_RULES = {
    # гачок: найгостріший обмін, напруга без мелодії
    "hook":  {"any": ["Suspenseful", "Intense", "Driving"], "plus": ["Dark", "Action"], "no": ["Humorous", "Bouncy", "Calming", "Relaxed", "Somber", "Epic", "Uplifting"]},
    # вступні й раунди: рівний пульс під голосом, «студія новин», без яскравої мелодії
    "pulse": {"any": ["Driving", "Grooving", "Suspenseful"], "plus": ["Mysterious", "Dark"], "no": ["Humorous", "Bouncy", "Epic", "Aggressive", "Uplifting", "Somber", "Eerie"]},
    # crossfire: найшвидше, ритмічно, без героїки
    "clash": {"any": ["Action", "Intense", "Driving"], "plus": ["Aggressive", "Suspenseful"], "no": ["Humorous", "Bouncy", "Calming", "Relaxed", "Uplifting", "Somber", "Epic"]},
    # важка тема (смерть, діти, насильство): стримано, без драматизму
    "weigh": {"any": ["Somber", "Mysterious"], "plus": ["Calming", "Dark"], "no": ["Humorous", "Bouncy", "Action", "Aggressive", "Bright", "Epic", "Uplifting"]},
    # закриття ведучого: спокійно й нейтрально — жодної «перемоги»
    "close": {"any": ["Relaxed", "Calming", "Mysterious"], "plus": ["Grooving"], "no": ["Humorous", "Bouncy", "Epic", "Uplifting", "Aggressive", "Action", "Somber", "Eerie"]},
}


def cfg():
    return config().get("music", {})


def index():
    if not INDEX.exists():
        return {"tracks": [], "rejected": []}
    d = load(INDEX)
    d.setdefault("tracks", [])
    d.setdefault("rejected", [])
    return d


def library():
    return {t["id"]: t for t in index()["tracks"]}


def slug_of(title):
    return re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")


def seconds(hms):
    try:
        h, m, s = [int(x) for x in str(hms).split(":")]
        return h * 3600 + m * 60 + s
    except Exception:
        return 0


def fetch(url, timeout=60):
    host = urllib.parse.urlparse(url).netloc.lower()
    allowed = [h.lower() for h in cfg().get("allowed_hosts", [])]
    if host not in allowed:
        die(f"джерело {host} не в списку дозволених (channel/config.json → music.allowed_hosts): {', '.join(allowed) or 'порожньо'}")
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def catalog(refresh=False):
    days = cfg().get("catalog_refresh_days", 30)
    stale = not CACHE.exists() or time.time() - CACHE.stat().st_mtime > days * 86400
    if refresh or stale:
        url = cfg().get("catalog_url")
        if not url:
            die("у channel/config.json → music немає catalog_url")
        try:
            raw = fetch(url)
            json.loads(raw.decode("utf-8"))
            CACHE.parent.mkdir(parents=True, exist_ok=True)
            CACHE.write_bytes(raw)
        except SystemExit:
            raise
        except Exception as e:
            if not CACHE.exists():
                die(f"каталог музики не відкрився ({e}) і збереженої копії немає — потрібен інтернет")
            print(f"  увага: каталог не оновився ({e}), беру збережену копію")
    return json.loads(CACHE.read_text(encoding="utf-8"))


def level_gain(t):
    """Треки записані з різною гучністю (тихе фортепіано буває на 20 дБ тихіше за регтайм). Підтягуємо кожен до спільної
    середньої, не даючи піку зрізатись. Заміри зберігаються в LIBRARY.json (mean_db, peak_db)."""
    if t.get("mean_db") is None or t.get("peak_db") is None:
        mean, peak = levels(LIB / t["file"])
        t["mean_db"], t["peak_db"] = mean, peak
    c = cfg()
    boost = c.get("target_mean_db", -20.0) - t["mean_db"]
    boost = max(-12.0, min(boost, c.get("max_boost_db", 20.0), -1.0 - t["peak_db"]))
    return round(boost, 1)


def opt(args, key, default=None):
    return args[args.index(key) + 1] if key in args and args.index(key) + 1 < len(args) else default


def feels(t):
    return [x.strip() for x in (t.get("feel") or "").split(",") if x.strip()]


def cmd_list():
    lib = library()
    if not lib:
        print("бібліотека музики порожня — музичний редактор поповнить її сам: npm run music -- find <настрій>, потім add")
    for t in sorted(lib.values(), key=lambda t: (",".join(t.get("moods", [])), t["id"])):
        ok = "є" if (LIB / t["file"]).exists() else "НЕМАЄ ФАЙЛУ"
        used = t.get("used_in", [])
        print(f'{t["id"]:<30} {", ".join(t.get("moods", [])):<22} {t.get("seconds", "?")} с | звучав у {len(used)} відео'
              f'{" (останнє: " + used[-1] + ")" if used else ""} | {t.get("license", "?")} | {ok} | "{t.get("title", "")}" {t.get("author", "")}')
    rej = index()["rejected"]
    if rej:
        print("відхилені (не пропонуються): " + ", ".join(r["id"] for r in rej))


def cmd_check():
    lib, p = library(), []
    listed = {t["file"] for t in lib.values()}
    for f in sorted(LIB.glob("*.mp3")):
        if f.name not in listed:
            p.append(f"{f.name}: файл є, а запису в LIBRARY.json немає")
    for t in lib.values():
        if not (LIB / t["file"]).exists():
            p.append(f'{t["id"]}: запис є, файлу {t["file"]} немає')
        if t.get("license") not in OK_LICENSES:
            p.append(f'{t["id"]}: ліцензія «{t.get("license")}» не зі списку ({", ".join(OK_LICENSES)})')
        if t.get("license", "").startswith("CC BY") and not t.get("credit"):
            p.append(f'{t["id"]}: для CC BY потрібен рядок credit (його ставлять в опис відео)')
        if not t.get("source"):
            p.append(f'{t["id"]}: немає source — звідки взято трек')
    if p:
        print("MUSIC CHECK: FAIL")
        for x in p:
            print("  - " + x)
        sys.exit(2)
    print(f"MUSIC CHECK: OK ({len(lib)} треків)")


def cmd_find(args):
    mood = args[0] if args else ""
    if mood not in MOOD_RULES:
        die(f"настрій має бути одним із: {', '.join(MOOD_RULES)}")
    rule, c = MOOD_RULES[mood], cfg()
    limit = int(opt(args, "--limit", 12))
    text = (opt(args, "--text", "") or "").lower()
    bpm = opt(args, "--bpm")
    lo, hi = ([int(x) for x in bpm.split("-")] if bpm else (0, 999))
    idx = index()
    have = {t["id"] for t in idx["tracks"]}
    banned = {r["id"] for r in idx["rejected"]}
    skip_words = [w.lower() for w in c.get("exclude_words", [])]
    out = []
    for t in catalog("--refresh" in args):
        fl, sid = feels(t), slug_of(t["title"])
        if sid in have or sid in banned:
            continue
        if not any(f in fl for f in rule["any"]) or any(f in fl for f in rule["no"]):
            continue
        sec = seconds(t.get("length"))
        if not c.get("min_track_sec", 60) <= sec <= c.get("max_track_sec", 600):
            continue
        blob = " ".join(str(t.get(k) or "") for k in ("title", "description", "instruments")).lower()
        if any(w in blob for w in skip_words):
            continue
        if text and text not in blob:
            continue
        try:
            b = int(float(t.get("bpm") or 0))
        except ValueError:
            b = 0
        if bpm and not lo <= b <= hi:
            continue
        score = 2 * sum(f in fl for f in rule["any"]) + sum(f in fl for f in rule["plus"]) - 0.3 * max(0, len(fl) - 4)
        out.append((score, t["title"], sid, sec, b, fl, t))
    seed = opt(args, "--seed", "") or ""   # різні відео бачать різних кандидатів з однаковим балом (інакше завжди перші за абеткою)
    out.sort(key=lambda x: (-x[0], hashlib.md5((seed + x[1]).encode("utf-8")).hexdigest() if seed else x[1]))
    in_lib = [t for t in idx["tracks"] if mood in t.get("moods", [])]
    print(f"настрій {mood}: у бібліотеці вже {len(in_lib)} ("
          + ", ".join(f'{t["id"]} — звучав у {len(t.get("used_in", []))}' for t in in_lib) + f"); кандидатів у каталозі {len(out)}, показую {min(limit, len(out))}")
    for score, title, sid, sec, b, fl, t in out[:limit]:
        desc = re.sub(r"\s+", " ", str(t.get("description") or ""))[:230]
        print(f'- "{title}" | {sec // 60}:{sec % 60:02d} | {b} bpm | {", ".join(fl)} | {t.get("instruments") or "—"}\n    {desc}')
    if not out:
        print("  нічого не знайдено — прибери --text/--bpm або візьми сусідній настрій")


def cmd_add(args):
    if not args:
        die('використання: npm run music -- add "<назва треку з каталогу>" --moods pulse,clash [--dry-run]')
    title, c = args[0], cfg()
    moods = [m.strip() for m in (opt(args, "--moods", "") or "").split(",") if m.strip()]
    if not moods or any(m not in MOOD_RULES for m in moods):
        die(f"--moods: один або кілька через кому з: {', '.join(MOOD_RULES)}")
    if not c.get("auto_download", False) and "--dry-run" not in args:
        die("автозавантаження музики вимкнено (channel/config.json → music.auto_download) — спитай власника")
    hit = [t for t in catalog() if t["title"].lower() == title.lower() or slug_of(t["title"]) == slug_of(title)]
    if not hit:
        die(f"треку «{title}» немає в каталозі джерела — назву бери дослівно з `npm run music -- find`")
    t = hit[0]
    sid = slug_of(t["title"])
    idx = index()
    if any(x["id"] == sid for x in idx["tracks"]):
        die(f"{sid} уже є в бібліотеці")
    if any(x["id"] == sid for x in idx["rejected"]):
        die(f"{sid} відхилено раніше ({next(x for x in idx['rejected'] if x['id'] == sid).get('why', '')}) — обери інший")
    if len(idx["tracks"]) >= c.get("max_library_tracks", 40):
        die(f"у бібліотеці вже {len(idx['tracks'])} треків (стеля {c.get('max_library_tracks', 40)}) — бери з наявних")
    url = c["file_url"].format(filename=urllib.parse.quote(t["filename"]))
    if "--dry-run" in args:
        req = urllib.request.Request(url, headers=UA, method="HEAD")
        with urllib.request.urlopen(req, timeout=30) as r:
            size = int(r.headers.get("Content-Length") or 0)
        print(f'пробний запуск: "{t["title"]}" → library/{sid}.mp3 | {size / 1e6:.1f} МБ | {url} | настрої: {", ".join(moods)} | нічого не завантажено')
        return
    data = fetch(url, timeout=180)
    if len(data) > c.get("max_file_mb", 25) * 1e6:
        die(f"файл завеликий: {len(data) / 1e6:.1f} МБ")
    LIB.mkdir(parents=True, exist_ok=True)
    out, tmp = LIB / f"{sid}.mp3", LIB / f"{sid}.part"
    tmp.write_bytes(data)
    tmp.replace(out)
    info = probe(out)
    if not info["audio"] or info["duration"] < 30:
        out.unlink()
        die("завантажений файл не читається як музика — трек не додано")
    mean, peak = levels(out)
    credit = c.get("credit_template", 'Music: "{title}" by {author}').format(title=t["title"], author=c.get("author", "?"))
    idx["tracks"].append({"id": sid, "file": out.name, "title": t["title"], "author": c.get("author", "?"),
                          "license": c.get("license", "CC BY 4.0"), "source": url, "isrc": t.get("isrc"),
                          "moods": moods, "seconds": round(info["duration"], 1), "bpm": t.get("bpm"), "feel": feels(t),
                          "credit": credit, "added": datetime.date.today().isoformat(), "mean_db": mean, "peak_db": peak, "used_in": []})
    save(INDEX, idx)
    print(f'додано: library/{out.name} | "{t["title"]}" | {info["duration"]:.0f} с | настрої: {", ".join(moods)} | у бібліотеці {len(idx["tracks"])} треків')


def cmd_reject(args):
    if not args:
        die('використання: npm run music -- reject <id> --why "причина"')
    sid, why = args[0], opt(args, "--why", "")
    if not why:
        die("потрібне --why: чому трек не підійшов (щоб не брати схожих)")
    idx = index()
    t = next((x for x in idx["tracks"] if x["id"] == sid), None)
    if t:
        idx["tracks"].remove(t)
        f = LIB / t["file"]
        if f.exists():
            f.unlink()
    if not any(x["id"] == sid for x in idx["rejected"]):
        idx["rejected"].append({"id": sid, "why": why, "date": datetime.date.today().isoformat()})
    save(INDEX, idx)
    print(f"відхилено: {sid} — більше не пропонується. Перезбери підкладки відео, де він був: {', '.join(t.get('used_in', [])) if t else '—'}")


def build(slug):
    vdir = video_dir(slug)
    plan = load(vdir / "music.json")
    total = load(vdir / "timeline.json")["duration"]
    idx = index()
    lib = {t["id"]: t for t in idx["tracks"]}
    fade = float(plan.get("fade", 0.8))
    args, fc, used, n = [], "", [], 0
    for seg in plan.get("segments", []):
        a = float(seg["from"])
        b = total if seg.get("to") in ("end", None) else float(seg["to"])
        if b <= a:
            die(f"відрізок {seg}: кінець не пізніше за початок")
        if seg.get("silence"):
            continue
        t = lib.get(seg.get("track"))
        if not t:
            die(f'немає треку «{seg.get("track")}» у LIBRARY.json (є: {", ".join(lib) or "порожньо"})')
        src = LIB / t["file"]
        if not src.exists():
            die(f"немає файлу {src}")
        d, f = b - a, min(fade, (b - a) / 3)
        args += ["-stream_loop", "-1", "-ss", str(float(seg.get("offset", 0))), "-i", src]
        fc += (f"[{n}:a]atrim=duration={d:.3f},asetpts=PTS-STARTPTS,aformat=channel_layouts=stereo,"
               f"volume={level_gain(t)}dB,afade=t=in:d={f:.2f},afade=t=out:st={d - f:.3f}:d={f:.2f},volume={float(seg.get('gain', 1))},"
               f"adelay={int(round(a * 1000))}:all=1[m{n}];")
        used.append(t)
        n += 1
    if not n:
        die("у music.json немає жодного відрізка з треком")
    fc += "".join(f"[m{i}]" for i in range(n)) + f"amix=inputs={n}:duration=longest:normalize=0,apad,atrim=end={total:.3f}[a]"
    out = MUSIC / f"{slug}-bed.mp3"
    ffmpeg([*args, "-filter_complex", fc, "-map", "[a]", "-ar", "48000", "-c:a", "libmp3lame", "-b:a", "192k",
            "-map_metadata", "-1", out])
    st = vdir / "state.json"
    state = load(st)
    state["music_file"] = out.name
    save(st, state)
    seen, lines = set(), [f"\n## {out.name}", f"Зібрано `npm run music -- {slug}` за планом videos/{slug}/music.json."]
    for t in used:
        if t["id"] in seen:
            continue
        seen.add(t["id"])
        if slug not in t.setdefault("used_in", []):
            t["used_in"].append(slug)
        lines.append(f'- "{t.get("title", t["id"])}" — {t.get("author", "?")} | {t.get("license")} | {t.get("source", "")}')
        if t.get("credit"):
            lines.append("  В опис відео:")
            lines += ["  " + x for x in str(t["credit"]).splitlines()]
    save(INDEX, idx)
    cr = MUSIC / "CREDITS.md"
    old = cr.read_text(encoding="utf-8") if cr.exists() else "# Музика каналу — ліцензії\n"
    old = re.sub(rf"\n## {re.escape(out.name)}\n.*?(?=\n## |\Z)", "", old, flags=re.S)   # перезбирання не множить записи
    cr.write_text(old.rstrip("\n") + "\n" + "\n".join(lines) + "\n", encoding="utf-8")
    print(f"готово: {out} | {probe(out)['duration']:.2f} с | треків: {len(seen)} | music_file записано в state.json")


def main():
    if len(sys.argv) < 2:
        die("використання: python tools/music.py list | check | find <настрій> | add \"<назва>\" --moods … | reject <id> --why … | <slug>")
    cmd, rest = sys.argv[1], sys.argv[2:]
    if cmd == "list":
        cmd_list()
    elif cmd == "check":
        cmd_check()
    elif cmd == "find":
        cmd_find(rest)
    elif cmd == "add":
        cmd_add(rest)
    elif cmd == "reject":
        cmd_reject(rest)
    else:
        build(cmd)


if __name__ == "__main__":
    main()
