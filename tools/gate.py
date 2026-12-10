"""Ворота якості. Кожні ворота — урок із відео про Парагвай, перетворений на перевірку.

  python tools/gate.py <slug> script              сценарій дебатів: ролі, баланс сторін, обсяг, цифри з джерелами
  python tools/gate.py <slug> timeline            шкала часу суцільна, сцени стоять на своїх місцях
  python tools/gate.py <slug> direction [id ...]   задум режисера: репліки справді в цій сцені, немає статики > 4 с
  python tools/gate.py <slug> sound [id ...]       звуки не повторюються по колу
  python tools/gate.py <slug> balance              рівність сторін у готових сценах (balance.md)
  python tools/gate.py <slug> final                готове відео: довжина, гучність, голос не зсунутий
  python tools/gate.py <slug> package              пакування: файли, нейтральні заголовки, глави = шкала, мови

Код виходу 0 = пройдено, 2 = не пройдено. Оркестратор не йде далі, поки ворота не зелені.
"""
import re, subprocess, sys
from collections import Counter
from wf import ROOT, FPS, FFMPEG, video_dir, load, config, norm_word, scene_meta, probe, levels, die

BEAT = re.compile(r'^\s*[-*]?\s*\[(\d+(?:\.\d+)?)\]\s*"([^"]+)"\s*(?:→|->)\s*(\S.*)$')
HOLD = re.compile(r'^\s*[-*]?\s*\[hold\s+(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)\]\s*(\S.*)$', re.I)


def report(name, problems):
    if problems:
        print(f"GATE {name}: FAIL ({len(problems)})")
        for p in problems:
            print("  - " + p)
        sys.exit(2)
    print(f"GATE {name}: OK")


def scenes_of(vdir, only):
    tl = load(vdir / "timeline.json")
    sc = tl["scenes"]
    if only:
        missing = set(only) - {s["id"] for s in sc}
        if missing:
            die(f"немає таких сцен у timeline.json: {sorted(missing)}")
        sc = [s for s in sc if s["id"] in only]
    return tl, sc


SPEAKER = re.compile(r'^(MOD|YES|NO):\s*(.*)$')
BANNED = ["delve", "tapestry", "testament", "moreover", "furthermore", "in conclusion", "it's worth noting",
          "navigate", "landscape", "—"]


CTA_BANNED = ("who wins", "see who", "subscribe", "like and", "shock", "won't believe")


def teaser_problems(vdir, st, lines):
    """Шортс-тизер довгого відео: факти лише з довгого, рівні репліки, фінальний заклик MOD на повне відео."""
    p, base = [], st.get("based_on")
    long_dir = vdir.parent / base if base else None
    if not long_dir or not (long_dir / "script.md").exists():
        return [f"тизер: based_on «{base}» — немає videos/{base}/script.md довгого відео"]
    if lines and lines[-1][1] == "MOD":
        cta = lines[-1][2]
        low = cta.lower()
        if "full debate" not in low or not re.search(r"channel|link", low):
            p.append("тизер: остання репліка MOD має кликати на повне відео — «full debate» і «on our channel» / «link below»")
        for bad in CTA_BANNED:
            if bad in low:
                p.append(f"тизер: у заклику заборонене «{bad}» (натяк на переможця або прохання підписатись)")
        n = len(re.findall(r"[A-Za-z0-9'%$.,-]+", cta))
        if not 10 <= n <= 22:
            p.append(f"тизер: заклик {n} слів, треба 10–22")
    sides = [w for _, w, _ in lines if w in ("YES", "NO")]
    if sides.count("YES") != sides.count("NO"):
        p.append(f"тизер: реплік YES {sides.count('YES')}, NO {sides.count('NO')} — має бути порівну")
    if sides and sides[0] == sides[-1]:
        p.append(f"тизер: {sides[0]} і відкриває, і говорить останнім перед MOD — останнім має бути інша сторона")
    if (long_dir / "sources.md").exists():
        srct = (long_dir / "sources.md").read_text(encoding="utf-8").replace(",", "")
        for i, _, text in lines:
            for num in re.findall(r"\d[\d,.]*", text):
                k = num.replace(",", "").rstrip(".")
                if len(k) >= 2 and k not in srct:
                    p.append(f"тизер, рядок {i}: число {num} немає в sources.md довгого — у тизері лише факти довгого")
    return p


def gate_script(vdir):
    """Сценарій дебатів: кожна репліка з роллю, YES і NO рівні за словами, обсяг формату, цифри є в sources.md."""
    p = []
    sp = vdir / "script.md"
    if not sp.exists():
        report("script", ["немає script.md"])
    st = load(vdir / "state.json") if (vdir / "state.json").exists() else {}
    fmt = st.get("format", "long")
    cfg = config()
    lines, words = [], Counter()
    for i, raw in enumerate(sp.read_text(encoding="utf-8").splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        m = SPEAKER.match(line)
        if not m:
            p.append(f"рядок {i} без ролі MOD:/YES:/NO: — «{line[:50]}»")
            continue
        who, text = m.group(1), m.group(2)
        n = len(re.findall(r"[A-Za-z0-9'%$.,-]+", text))
        words[who] += n
        lines.append((i, who, text))
        if text.count("*") > 2:
            p.append(f"рядок {i}: більше одного слова-удару *…* в одній репліці")
        low = text.lower()
        for b in BANNED:
            if b in low:
                p.append(f"рядок {i}: заборонене «{b}»")
    total = sum(words.values())
    lo, hi = cfg["formats"][fmt]["words"]
    if not lo <= total <= hi:
        p.append(f"обсяг {total} слів, для формату {fmt} треба {lo}–{hi}")
    y, n = words["YES"], words["NO"]
    imb = cfg.get("speakers", {}).get("max_word_imbalance", 0.10)
    if max(y, n) and abs(y - n) / max(y, n) > imb:
        p.append(f"нерівні сторони: YES {y} слів, NO {n} слів (різниця більша за {imb:.0%})")
    mod_w = words["MOD"]
    if st.get("role") == "teaser" and lines and lines[-1][1] == "MOD":   # заклик на повне відео — не репліка ведучого
        mod_w -= len(re.findall(r"[A-Za-z0-9'%$.,-]+", lines[-1][2]))
    if total and mod_w / total > 0.22:
        p.append(f"ведучий говорить забагато: {mod_w} з {total} слів (межа 22 %{', без заклику тизера' if mod_w != words['MOD'] else ''})")
    if lines and lines[-1][1] != "MOD":
        p.append("останнє слово має бути за ведучим (віддає рішення глядачеві)")
    if st.get("role") == "teaser":
        p += teaser_problems(vdir, st, lines)
    punches = sum(t.count("*") // 2 for _, _, t in lines)
    if punches > (30 if fmt == "long" else 5):
        p.append(f"забагато слів-ударів *…*: {punches}")
    src = vdir / "sources.md"
    srct = src.read_text(encoding="utf-8").replace(",", "") if src.exists() else ""
    if not src.exists():
        p.append("немає sources.md")
    for i, who, text in lines:
        for num in re.findall(r"\d[\d,.]*", text):
            k = num.replace(",", "").rstrip(".")
            if len(k) >= 2 and k not in srct:
                p.append(f"рядок {i}: число {num} не знайдено в sources.md")
    print(f"  слова: MOD {words['MOD']} | YES {y} | NO {n} | разом {total} | ударів {punches}")
    report("script", p)


def gate_timeline(vdir):
    tl = load(vdir / "timeline.json")
    words = load(vdir / "voice" / "words.json")
    p, sc = [], tl["scenes"]
    if abs(sc[0]["start"]) > 1e-6:
        p.append(f'перша сцена починається з {sc[0]["start"]}, а не з 0')
    for a, b in zip(sc, sc[1:]):
        if abs(a["end"] - b["start"]) > 1e-6:
            p.append(f'розрив або накладка між {a["id"]} (кінець {a["end"]}) і {b["id"]} (початок {b["start"]})')
    for s in sc:
        for k in ("start", "end"):
            if abs(s[k] * FPS - round(s[k] * FPS)) > 0.01:
                p.append(f'сцена {s["id"]}: {k}={s[k]} не на сітці кадрів')
        html = vdir / "scenes" / s["id"] / "scene.html"
        if html.exists():
            m = scene_meta(html)
            if not m or m["start"] is None or m["duration"] is None:
                p.append(f'сцена {s["id"]}: у scene.html немає data-start/data-duration на #root')
            elif abs(m["start"] - s["start"]) > 1e-3 or abs(m["duration"] - s["duration"]) > 1e-3:
                p.append(f'сцена {s["id"]}: у файлі start={m["start"]} dur={m["duration"]}, а на шкалі '
                         f'start={s["start"]} dur={s["duration"]}')
            stray = [f.name for f in html.parent.iterdir() if f.suffix in (".html", ".bak") and f.name != "scene.html"]
            if stray:
                p.append(f'сцена {s["id"]}: зайві файли в папці сцени (прибери): {", ".join(stray)}')
    if sc[-1]["end"] + 1e-6 < words["words"][-1][2]:
        p.append("шкала закінчується раніше за останнє слово озвучки")
    from voice_pauses import gate_problem      # паузи за змістом мають бути застосовані до шкали
    pp = gate_problem(vdir)
    if pp:
        p.append(pp)
    report("timeline", p)


def gate_direction(vdir, only):
    st = vdir / "state.json"
    state = (load(st) or {}) if st.exists() else {}
    fmt = (config().get("formats", {}).get(state.get("format", "long"), {}) or {}).get("direction", {})
    cfg = {**config()["direction"], **fmt, **state.get("direction", {})}
    _, sc = scenes_of(vdir, only)
    p = []
    for s in sc:
        f = vdir / "scenes" / s["id"] / "direction.md"
        if not f.exists():
            p.append(f'сцена {s["id"]}: немає direction.md')
            continue
        local = []
        for line in (vdir / "scenes" / s["id"] / "timings.txt").read_text(encoding="utf-8").splitlines():
            if line.startswith("#") or not line.strip():
                continue
            a, _b, w = line.split(None, 2)
            local.append((float(a), norm_word(re.sub(r"\s*\[[A-Z?]+\]\s*$", "", w))))
        beats, holds = [], []
        for line in f.read_text(encoding="utf-8").splitlines():
            m = BEAT.match(line)
            if m:
                beats.append((float(m.group(1)), m.group(2)))
                continue
            h = HOLD.match(line)
            if h:
                holds.append((float(h.group(1)), float(h.group(2))))
        if len(beats) < cfg["min_beats_per_scene"]:
            p.append(f'сцена {s["id"]}: лише {len(beats)} дій у задумі (мінімум {cfg["min_beats_per_scene"]})')
        for t, quote in beats:
            toks = [x for x in (norm_word(q) for q in re.split(r"[\s\-–—]+", quote)) if x]
            hit = None
            for i in range(len(local) - len(toks) + 1):
                if all(local[i + k][1] == toks[k] for k in range(len(toks))):
                    if hit is None or abs(local[i][0] - t) < abs(hit - t):
                        hit = local[i][0]
            if hit is None:
                p.append(f'сцена {s["id"]} [{t}]: репліки "{quote}" немає в озвучці цієї сцени '
                         f'(можливо, вона звучить у сусідній)')
            elif abs(hit - t) > cfg["timecode_tolerance_sec"]:
                p.append(f'сцена {s["id"]} [{t}]: "{quote}" насправді звучить на {hit:.2f} с')
        marks = sorted([0.0] + [t for t, _ in beats] + [s["duration"]])
        for a, b in zip(marks, marks[1:]):
            if b - a > cfg["max_static_sec"] and not any(h0 <= a + 0.5 and h1 >= b - 0.5 for h0, h1 in holds):
                p.append(f'сцена {s["id"]}: {a:.1f}–{b:.1f} с нічого не відбувається ({b - a:.1f} с); '
                         f'додай дію або познач свідому паузу рядком [hold {a:.1f}-{b:.1f}] причина')
    report("direction", p)


def check_scene(html):
    r = subprocess.run(["node", str(ROOT / "tools" / "render.js"), "check", str(html)],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    return r.returncode, r.stdout


def gate_sound(vdir, only):
    cfg = config()["sound"]
    _, sc = scenes_of(vdir, only)
    p, total = [], Counter()
    for s in sc:
        html = vdir / "scenes" / s["id"] / "scene.html"
        if not html.exists():
            p.append(f'сцена {s["id"]}: немає scene.html')
            continue
        code, out = check_scene(html)
        if code != 0:
            p.append(f'сцена {s["id"]}: самоперевірка не пройдена — {out.strip().splitlines()[0] if out.strip() else "порожньо"}')
            continue
        line = next((l for l in out.splitlines() if l.startswith("sounds:")), None)
        if not line:
            p.append(f'сцена {s["id"]}: у самоперевірці немає рядка sounds: (сцена не на спільному kit/sound.js?)')
            continue
        c = Counter({n: int(k) for n, k in re.findall(r"([A-Za-z_][\w]*)×(\d+)", line)})
        total.update(c)
        bad = [k for k in cfg.get("forbidden", {}).get("names", []) if c.get(k) and k != "drone"]
        if bad:
            p.append(f'сцена {s["id"]}: заборонені на каналі звуки {", ".join(bad)} — мем-звуки й комічні акценти '
                     f'висміюють сторону; бери slamHit, crowdOoh, applause, statPop, cutSwish (docs/SOUND_SPEC.md)')
        if c.get("drone"):
            p.append(f'сцена {s["id"]}: drone — постійний тон під усією сценою; заборона власника (гул під голосом). '
                     f'Для тиші/напруги: поодиноке серцебиття, тиша або ледь чутне високе тло ~3–4 кГц')
        n = sum(c.values())
        silent = re.search(r"silent:\s*(\d+)", out)
        if silent and int(silent.group(1)) > 0:
            p.append(f'сцена {s["id"]}: {silent.group(1)} подій у кадрі без звуку (дивись рядок silent у check)')
        if n >= cfg["min_events_to_judge"]:
            name, k = c.most_common(1)[0]
            if k / n > cfg["max_share_of_one_sound_in_scene"]:
                p.append(f'сцена {s["id"]}: звук {name} займає {k}/{n} подій — заміни частину іншими тембрами')
            if len(c) < cfg["min_unique_in_scene"]:
                p.append(f'сцена {s["id"]}: лише {len(c)} різних звуків на {n} подій')
    if not only and total:
        n = sum(total.values())
        if len(total) < cfg["min_unique_in_video"]:
            p.append(f'на все відео лише {len(total)} різних звуків (мінімум {cfg["min_unique_in_video"]})')
        for name, k in total.most_common(5):
            if k / n > cfg["max_share_of_one_sound_in_video"]:
                p.append(f'звук {name} звучить {k} разів із {n} на все відео — забагато')
        print("  найчастіші на відео: " + ", ".join(f"{a}×{b}" for a, b in total.most_common(12)))
        rows = ["# Облік звуків відео (робить `gate sound`, руками не редагувати)", "",
                f"Усього подій: {n} | різних звуків: {len(total)}", "", "| звук | разів |", "|---|---|"]
        rows += [f"| {a} | {b} |" for a, b in total.most_common()]
        (vdir / "sound_ledger.md").write_text("\n".join(rows) + "\n", encoding="utf-8")
    report("sound", p)


def envelope(path, start, dur):
    import numpy as np
    raw = subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-ss", str(start), "-t", str(dur), "-i", str(path),
                          "-vn", "-ac", "1", "-ar", "8000", "-f", "s16le", "-"], capture_output=True).stdout
    x = np.abs(np.frombuffer(raw, dtype="<i2").astype("float32"))
    n = len(x) // 80
    return x[:n * 80].reshape(n, 80).mean(axis=1)  # 100 значень на секунду


def voice_offset(final, voice, start, dur=60.0, max_lag=4.0):
    import numpy as np
    a, b = envelope(final, start, dur), envelope(voice, start, dur)
    n = min(len(a), len(b))
    if n < 500:
        return None
    a, b = a[:n] - a[:n].mean(), b[:n] - b[:n].mean()
    best, lag = -1e18, 0
    for k in range(-int(max_lag * 100), int(max_lag * 100) + 1):
        v = float((a[k:] * b[:n - k]).sum()) if k >= 0 else float((a[:n + k] * b[-k:]).sum())
        if v > best:
            best, lag = v, k
    return lag / 100.0


def gate_balance(vdir):
    """Рівність сторін за фактом: рядки balance із ?check усіх сцен + час говоріння з turns.json + межі музики."""
    cfg = config()["balance"]
    _, sc = scenes_of(vdir, [])
    p, tot = [], {k: Counter() for k in ("YES", "NO", "MID")}
    for s in sc:
        html = vdir / "scenes" / s["id"] / "scene.html"
        if not html.exists():
            p.append(f'сцена {s["id"]}: немає scene.html')
            continue
        code, out = check_scene(html)
        line = next((l for l in out.splitlines() if l.startswith("balance:")), None)
        if not line:
            p.append(f'сцена {s["id"]}: у самоперевірці немає рядка balance (kit старіший за 2.3.0?)')
            continue
        for part in line[len("balance:"):].split("|"):
            side, *rest = part.split()
            for k, v in zip(rest[::2], rest[1::2]):
                tot[side][k] += float(v.rstrip("s"))
            if side == "MID" and any(float(v.rstrip("s")) for k, v in zip(rest[::2], rest[1::2]) if k in ("slam", "card")):
                p.append(f'сцена {s["id"]}: слово-удар чи картка по центру без side: "YES"/"NO" — незрозуміло, чия це подача')
    rows = ["# Баланс сторін (робить `gate balance`, руками не редагувати)", "", "| | YES | NO |", "|---|---|---|"]
    for k, lim in cfg["max_diff"].items():
        a, b = tot["YES"][k], tot["NO"][k]
        rows.append(f"| {k} | {a:g} | {b:g} |")
        if abs(a - b) > lim:
            p.append(f"{k}: YES {a:g} проти NO {b:g} — різниця більша за {lim}")
    a, b = tot["YES"]["close"], tot["NO"]["close"]
    rows.append(f"| крупні плани, с | {a:.1f} | {b:.1f} |")
    if max(a, b) > 0 and abs(a - b) / max(a, b) > cfg["max_close_share_diff"]:
        p.append(f"крупні плани: YES {a:.1f} с проти NO {b:.1f} с — різниця більша за {cfg['max_close_share_diff']:.0%}")
    tf = vdir / "voice" / "turns.json"
    turns = load(tf)["turns"] if tf.exists() else []
    if turns:
        talk = Counter()
        for t in turns:
            talk[t["speaker"]] += t["end"] - t["start"]
        a, b = talk["YES"], talk["NO"]
        rows.append(f"| говоріння, с | {a:.1f} | {b:.1f} |")
        if max(a, b) > 0 and abs(a - b) / max(a, b) > cfg["max_talk_share_diff"]:
            p.append(f"час говоріння: YES {a:.1f} с проти NO {b:.1f} с — різниця більша за {cfg['max_talk_share_diff']:.0%} (питання до сценарію)")
    else:
        p.append("немає voice/turns.json — час говоріння не перевірено")
    mf = vdir / "music.json"
    if mf.exists() and turns:
        edges = sorted({e for seg in load(mf).get("segments", []) for e in (seg.get("from"), seg.get("to"))
                        if isinstance(e, (int, float)) and e > 0})
        for edge in edges:
                hit = next((t for t in turns if t["speaker"] in ("YES", "NO") and t["start"] + .15 < edge < t["end"] - .15), None)
                if hit:
                    p.append(f'музика міняється на {edge:.2f} с посеред репліки {hit["n"]} ({hit["speaker"]} {hit["start"]:.2f}–{hit["end"]:.2f}) — перенеси межу в паузу')
    (vdir / "balance.md").write_text("\n".join(rows) + "\n", encoding="utf-8")
    report("balance", p)


def state_of(vdir):
    st = vdir / "state.json"
    return (load(st) or {}) if st.exists() else {}


def gate_final(vdir, slug):
    cfg = config()["final_audio"]
    tl = load(vdir / "timeline.json")
    final = vdir / "out" / f"{slug}.mp4"
    voice = vdir / "voice" / "voice_mastered.wav"
    p = []
    if not final.exists():
        die(f"немає готового відео: {final}")
    music = state_of(vdir).get("music_file") or config()["mix"].get("music_file")
    if config()["mix"].get("music_required") and not music:
        p.append("у state.json немає music_file — музика обовʼязкова (ud-music-supervisor: npm run music -- " + slug + ")")
    elif music and not (ROOT / "channel" / "music" / music).exists():
        p.append(f"немає музичного файлу channel/music/{music}")
    info = probe(final)
    if not (info["video"] and info["audio"]):
        p.append("у файлі немає відео- або аудіопотоку")
    if not info["stereo"]:
        p.append("звук не стерео")
    if abs(info["duration"] - tl["duration"]) > 0.15:
        p.append(f'довжина {info["duration"]:.2f} с, а шкала {tl["duration"]:.2f} с')
    mean, peak = levels(final)
    if peak > cfg["max_peak_db"]:
        p.append(f"пік {peak} дБ (має бути не вище {cfg['max_peak_db']})")
    lo, hi = cfg["mean_db_range"]
    if not lo <= mean <= hi:
        p.append(f"середня гучність {mean} дБ поза межами {lo}…{hi}")
    points = [0.0, max(0.0, tl["duration"] / 2 - 30), max(0.0, tl["duration"] - 65)]
    for st in points:
        off = voice_offset(final, voice, st)
        if off is None:
            continue
        if abs(off) > cfg["max_voice_offset_sec"]:
            p.append(f"голос у готовому відео зсунутий на {off:+.2f} с біля {st:.0f}-ї секунди")
    print(f"  довжина {info['duration']:.2f} с | середня {mean} дБ | пік {peak} дБ")
    report("final", p)


def _img_size(path):
    info = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path)], capture_output=True, text=True,
                          encoding="utf-8", errors="replace").stderr
    m = re.search(r"Video:.*?(\d{3,5})x(\d{3,5})", info)
    return (int(m.group(1)), int(m.group(2))) if m else None


def gate_package(vdir):
    """Пакування: файли на місці, заголовки нейтральні, глави = шкала, джерела й кредит є, мови зроблено."""
    cfg = config().get("package", {})
    langs = config().get("languages", {}).get("list", [])
    short = state_of(vdir).get("format") == "short"
    pkg = vdir / "package"
    p = []
    if not pkg.is_dir():
        die(f"немає папки {pkg}")
    need = ["titles.txt", "description.txt", "tags.txt", "index.html"] + (["reels.txt"] if short else ["pinned.txt"])
    for f in need:
        if not (pkg / f).exists():
            p.append(f"немає package/{f}")
    if short:
        imgs = [("cover.jpg", (1080, 1920))] + [(f"cover-{l}.jpg", (1080, 1920)) for l in langs]
    else:
        imgs = [(f"thumb-{i}.jpg", (1280, 720)) for i in (1, 2, 3)] + [(f"thumb-{l}.jpg", (1280, 720)) for l in langs]
    for name, size in imgs:
        f = pkg / name
        if not f.exists():
            p.append(f"немає package/{name}")
        elif _img_size(f) != size:
            p.append(f"package/{name}: розмір {_img_size(f)}, має бути {size[0]}×{size[1]}")

    bad = [w.lower() for w in cfg.get("forbidden_words", [])]

    def forbidden(text, where):
        low = text.lower()
        for w in bad:
            if re.search(r"(?<![a-z])" + re.escape(w) + r"(?![a-z])", low):
                p.append(f"{where}: «{w}» — пакування стає на бік однієї сторони (PACKAGING_SPEC, заборони)")

    tp = pkg / "titles.txt"
    if tp.exists():
        titles = [t.strip() for t in tp.read_text(encoding="utf-8").splitlines() if t.strip()]
        if len(titles) != 3:
            p.append(f"titles.txt: {len(titles)} заголовків, має бути 3")
        lo, hi = (10, cfg.get("short_title_max", 60)) if short else cfg.get("title_len", [45, 70])
        for t in titles:
            if not lo <= len(t) <= hi:
                p.append(f"заголовок {len(t)} симв. (має бути {lo}–{hi}): {t}")
            forbidden(t, f"заголовок «{t}»")
            caps = [w for w in re.findall(r"[A-Za-z]{4,}", t) if w.isupper()]
            if caps:
                p.append(f"заголовок «{t}»: слова великими літерами {caps}")

    dp = pkg / "description.txt"
    if dp.exists():
        d = dp.read_text(encoding="utf-8")
        forbidden(d, "опис")
        if not short:
            n = len(re.findall(r"\S+", d))
            lo, hi = cfg.get("description_words", [180, 260])
            if not lo <= n <= hi:
                p.append(f"опис {n} слів (має бути {lo}–{hi})")
            stamps = [int(m.group(1) or 0) * 3600 + int(m.group(2)) * 60 + int(m.group(3))
                      for m in re.finditer(r"^(?:(\d+):)?(\d{1,2}):(\d{2})\s", d, re.M)]
            if not stamps or stamps[0] != 0:
                p.append("опис: глави мають починатися з 00:00")
            if (vdir / "timeline.json").exists():
                starts = [s["start"] for s in load(vdir / "timeline.json")["scenes"]]
                for s in stamps:
                    if min(abs(s - x) for x in starts) > 1.0:
                        p.append(f"глава {s // 60:02d}:{s % 60:02d} не збігається з початком жодної сцени timeline.json")
            if not re.search(r"^\s*sources\b", d, re.I | re.M) or not re.search(r"https?://", d):
                p.append("опис: немає блоку Sources з посиланнями")
        if state_of(vdir).get("role") == "teaser":
            if not re.search(r"^Full debate:", d, re.I | re.M):
                p.append("опис тизера: перший рядок «Full debate: [link]» — посилання на довге відео")
            if not re.search(r"Related video|Повʼязане відео|Пов'язане відео", (pkg / "index.html").read_text(encoding="utf-8")
                             if (pkg / "index.html").exists() else ""):
                p.append("index.html тизера: немає інструкції, як привʼязати «Повʼязане відео» (довге)")
        if "#debate" not in d.lower():
            p.append("опис: немає хештегу #debate")
        if not re.search(r"YES or NO|Vote YES", d, re.I):
            p.append("опис: немає заклику голосувати YES / NO")
        if state_of(vdir).get("music_file") and not re.search(r"Kevin MacLeod|incompetech", d, re.I):
            p.append("опис: немає кредиту музики (CC BY 4.0 вимагає)")

    if langs:
        lp = pkg / "localized.json"
        if not lp.exists():
            p.append("немає package/localized.json")
        else:
            loc = load(lp) or {}
            for l in langs:
                e = loc.get(l)
                if not (isinstance(e, dict) and e.get("title") and e.get("description")):
                    p.append(f"localized.json: немає title/description для «{l}»")
                    continue
                if len(e["title"]) > 70:
                    p.append(f"localized.json [{l}]: заголовок довший за 70 символів")
    from text_guard import problems as _tg, report_lines as _tl   # без ШІ/голосу/«our team» (власник 10.12.2026)
    p += _tl(_tg([pkg]), vdir)
    report("package", p)


def main():
    if len(sys.argv) < 3:
        die("використання: python tools/gate.py <slug> script|timeline|direction|sound|balance|final|package [id ...]")
    slug, gate, only = sys.argv[1], sys.argv[2], sys.argv[3:]
    vdir = video_dir(slug)
    if gate == "script":
        gate_script(vdir)
    elif gate == "timeline":
        gate_timeline(vdir)
    elif gate == "direction":
        gate_direction(vdir, only)
    elif gate == "sound":
        gate_sound(vdir, only)
    elif gate == "balance":
        gate_balance(vdir)
    elif gate == "final":
        gate_final(vdir, slug)
    elif gate == "package":
        gate_package(vdir)
    else:
        die(f"невідомі ворота: {gate}")


if __name__ == "__main__":
    main()
