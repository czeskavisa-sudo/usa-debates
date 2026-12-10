"""Паузи за змістом — емоційна озвучка на всіх каналах (власник 10.12.2026; рушій — мастеринг 2.0 Vigil, v4 «це ідеально»).

ElevenLabs v3 сам паузами не керує (<break> не працює, «...» дає 0,7 с замість 2). Тому після розпізнавання часу слів
студія сама ставить паузи там, де їх вимагає зміст:
  • розділові знаки й абзаци — зі сценарію озвучки (а не з розпізнавання: воно губить коми й пише цифри);
  • слова-тригери каналу (молитви: Amen, Jesus; доки: поворот «But…», речення з датою чи числом втрат);
  • позначки режисера озвучки — videos/<slug>/voice/pause_marks.json (біт перед жартом, тиша перед розв'язкою).
Паузу вставляє ЛИШЕ в справжню тишу ≥ 80 мс між двома словами, що однозначно збіглися зі сценарієм, і лише туди,
де ±50 мс навколо — тиша; перед записом це ще раз перевіряє незалежний запобіжник. Де диктор злив слова — пропускає. Кожна пауза трохи
«дихає» (±6 %). Природні довгі паузи лишаються, задовгі вкорочуються. Час слів (words.json) і реплік (turns.json)
зсувається сам — шкала часу, сцени й караоке будуються вже на новому часі. Профіль каналу — channel/voice_pauses.json.

  python tools/voice_pauses.py <slug>             застосувати (після align, ДО шкали часу / перевірки озвучки)
  python tools/voice_pauses.py <slug> --force     перезастосувати з сирої озвучки (змінено профіль чи позначки)
  python tools/voice_pauses.py <slug> --check     лише перевірити, чи застосовано (так роблять ворота)
  python tools/voice_pauses.py <slug> --sample 120  проба людині: перші N с «до» і «після» у voice/pauses_sample_*.wav

Сира озвучка зберігається поруч (voice/voiceover_raw.wav, words_raw.json), звіт — voice/voice_pauses.json.
Цей самий файл живе в усіх студіях (vigil-light-studio, warfiles-studio, bygone-studio, ww2-studio, usa-debates).
"""
import difflib, hashlib, json, re, subprocess, sys, time
from pathlib import Path
import numpy as np

VERSION = "3"
TOOLS = Path(__file__).resolve().parent
sys.path.insert(0, str(TOOLS))
try:
    import wf
except Exception:                                   # запуск поза студією
    wf = None
ROOT = Path(getattr(wf, "ROOT", TOOLS.parent))
FFMPEG = getattr(wf, "FFMPEG", "ffmpeg")
SR = 48000
# відео, у яких шкала часу зібрана до впровадження пауз, ворота не зупиняють (їх не перезбираємо)
LEGACY_BEFORE = time.mktime((2026, 12, 10, 12, 0, 0, 0, 0, -1))
REPORT = "voice_pauses.json"


def die(msg):
    print("ПОМИЛКА:", msg, file=sys.stderr)
    sys.exit(1)


def jload(p, default=None):
    p = Path(p)
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else default


def jsave(p, data):
    Path(p).write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")


def profile(path=None):
    p = Path(path) if path else ROOT / "channel" / "voice_pauses.json"
    prof = jload(p)
    if prof is None:
        die(f"немає профілю пауз {p}")
    return prof


def vdir_of(arg):
    p = Path(arg)
    if p.is_dir() and (p / "voice").exists():
        return p
    if wf is not None and hasattr(wf, "video_dir"):
        return Path(wf.video_dir(arg))
    return ROOT / "videos" / arg


def fingerprint(p):
    """Швидкий відбиток файлу: розмір + sha1 трьох шматків по 1 МБ (повний хеш 45-хв wav — зайва секунда на кожних воротах)."""
    p = Path(p)
    if not p.exists():
        return None
    n = p.stat().st_size
    h = hashlib.sha1(str(n).encode())
    with open(p, "rb") as f:
        for off in (0, max(0, n // 2 - 2 ** 19), max(0, n - 2 ** 20)):
            f.seek(off); h.update(f.read(2 ** 20))
    return h.hexdigest()


# ---------- текст сценарію озвучки → токени з розділовими знаками, абзацами, розділами

def norm(w):
    return re.sub(r"[^\w']", "", w.lower().replace("’", "'")).strip("'")


def script_tokens(vdir, prof):
    src = next((vdir / s for s in prof.get("text_source", ["voice/voice_full.txt"]) if (vdir / s).exists()), None)
    if src is None:
        return None, None
    text = src.read_text(encoding="utf-8")
    strip = [re.compile(r, re.M) for r in prof.get("strip", [])] + [re.compile(r"<[^>]+>"), re.compile(r"\[[^\]]*\]")]
    line_mode = prof.get("paragraph_per_line", False)
    paras = text.split("\n") if line_mode else re.split(r"\n\s*\n", text)
    toks, section = [], ""
    sect_re = re.compile(prof["section_header"]) if prof.get("section_header") else None
    for para in paras:
        s = para.strip()
        if not s:
            continue
        if sect_re and sect_re.match(s):
            section = s
            if toks:
                toks[-1]["sect_end"] = True
            continue
        for r in strip:
            s = r.sub(" ", s)
        start = len(toks)
        for raw in s.split():
            n = norm(raw)
            if not n:                                   # окреме «—» чи «…» — розділовий знак попереднього слова
                if toks and len(toks) > start:
                    toks[-1]["raw"] += raw
                continue
            toks.append({"raw": raw, "n": n, "section": section})
        if len(toks) > start:
            toks[-1]["para_end"] = True
    return toks, src


def punct_of(raw):
    m = re.search(r"[^\w']+$", raw.replace("’", "'"))
    return m.group(0) if m else ""


def boundary_pauses(T, prof):
    """Для кожної межі «після токена i» — бажана повна тиша (с) і її вид. Береться найбільша з усіх, що підходять."""
    pt = prof.get("punct", {})
    rules = prof.get("rules", [])
    skip_sec = re.compile(prof["no_pauses_in_sections"], re.I) if prof.get("no_pauses_in_sections") else None
    out = {}
    run_words = 0
    # межі речень: індекс початку речення для кожного токена
    sent_start, st = [], 0
    for i, t in enumerate(T):
        sent_start.append(st)
        if re.search(r"[.!?…]", punct_of(t["raw"])) or t.get("para_end"):
            st = i + 1
    for i in range(len(T) - 1):
        t, nx = T[i], T[i + 1]
        if skip_sec and skip_sec.search(t.get("section", "")):
            continue
        if t.get("para_end") and prof.get("skip_paragraph_ends"):
            continue                                    # межа реплік — паузу вже поставив voice_join
        p = punct_of(t["raw"])
        cands = []
        end_sent = bool(re.search(r"[.!?…]", p))
        if t.get("sect_end") and pt.get("section"):
            cands.append(("section", pt["section"]))
        if t.get("para_end") and pt.get("paragraph"):
            cands.append(("paragraph", pt["paragraph"]))
        if "?" in p and pt.get("question"):
            cands.append(("question", pt["question"]))
        elif "!" in p and pt.get("exclaim"):
            cands.append(("exclaim", pt["exclaim"]))
        elif end_sent and pt.get("stop"):
            cands.append(("stop", pt["stop"]))
        elif re.search(r"[;:—–]|-$|--", p) and pt.get("semi"):
            cands.append(("semi", pt["semi"]))
        elif "," in p and pt.get("comma"):
            cands.append(("comma", pt["comma"]))
        sent = T[sent_start[i]:i + 1]
        for r in rules:
            if "word" in r and t["n"] not in _aslist(r["word"]):
                continue
            if "next" in r and nx["n"] not in _aslist(r["next"]):
                continue
            if r.get("need_punct_or_word") and not (p or t["n"] in r["need_punct_or_word"]):
                continue
            if r.get("sentence_end") and not (end_sent or t.get("para_end")):
                continue
            if "sentence_has" in r and not any(x["n"] in r["sentence_has"] for x in sent):
                continue
            if "sentence_has_re" in r and not re.search(r["sentence_has_re"], " ".join(x["raw"] for x in sent), re.I):
                continue
            if "next_sentence_starts" in r and nx["n"] not in r["next_sentence_starts"]:
                continue
            cands.append((r["name"], r["pause"], r.get("closure", False)))
        br = prof.get("breath")
        if br and not cands and not p and run_words >= br.get("min_run_words", 9) and nx["n"] in br.get("before", []):
            cands.append(("breath", br["pause"], True))    # подих перед «and / which / when…» у довгій фразі без знаків
        if cands:
            run_words = 0
        else:
            run_words += 1
        if cands:
            best = max(cands, key=lambda c: c[1])
            out[i] = {"kind": best[0], "pause": float(best[1]), "closure": bool(best[2]) if len(best) > 2 else False}
    return out


def _aslist(x):
    return x if isinstance(x, list) else [x]


def apply_marks(T, B, marks):
    """Позначки режисера: {"after": "<останні 3+ слова перед паузою>", "pause": 1.6} — точне значення, не максимум."""
    found, missing = 0, []
    norms = [t["n"] for t in T]
    used = set()
    for m in marks or []:
        ph = [norm(w) for w in str(m.get("after", "")).split() if norm(w)]
        if len(ph) < 2:
            missing.append(m.get("after")); continue
        hit = None
        for i in range(len(norms) - len(ph) + 1):
            if norms[i:i + len(ph)] == ph and (i + len(ph) - 1) not in used:
                hit = i + len(ph) - 1; break
        if hit is None or hit >= len(T) - 1:
            missing.append(m.get("after")); continue
        used.add(hit)
        B[hit] = {"kind": "mark", "pause": float(m.get("pause", 1.0)), "closure": True}
        found += 1
    return found, missing


def map_tokens(T, W):
    """Токен сценарію → індекс слова у words.json (послідовне зіставлення; розбіжності — пропорційно всередині блоку)."""
    a = [t["n"] for t in T]
    b = [norm(w[0]) for w in W]
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    m = [None] * len(T)
    exact = [False] * len(T)
    matched = 0
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                m[i1 + k] = j1 + k
                exact[i1 + k] = True
            matched += i2 - i1
        elif tag == "replace" and j2 > j1:
            for k in range(i1, i2):                     # «nineteen forty-two» ↔ «1942»: кінець токена → кінець блоку
                m[k] = j1 + int(round((k - i1 + 1) * (j2 - j1) / (i2 - i1))) - 1
    return m, exact, matched / max(1, len(T))


# ---------- звук

def read_pcm(p):
    raw = subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def write_pcm(p, y):
    proc = subprocess.Popen([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                             "-c:a", "pcm_s16le", "-map_metadata", "-1", str(p)], stdin=subprocess.PIPE)
    for a in range(0, len(y), 1 << 20):
        proc.stdin.write(np.ascontiguousarray(y[a:a + (1 << 20)], dtype=np.float32).tobytes())
    proc.stdin.close()
    if proc.wait():
        die(f"не вдалося записати {p}")


def levels(x):
    hop, win = int(.0025 * SR), int(.01 * SR)
    nb = len(x) // hop
    e = np.zeros(nb)
    for a in range(0, nb, 1 << 16):
        b = min(nb, a + (1 << 16))
        e[a:b] = (x[a * hop:b * hop].astype(np.float64) ** 2).reshape(b - a, hop).sum(1)
    k = win // hop
    c = np.concatenate([[0.0], np.cumsum(e)])
    lev = 10 * np.log10((c[k:] - c[:-k]) / win + 1e-18)          # кадр 10 мс з кроком 2,5 мс
    return lev, hop


def plan_ops(x, W, B, mp, exact, prof, rng):
    """Пауза ставиться ЛИШЕ туди, де (1) обидва сусідні слова однозначно збіглися зі сценарієм і стоять поруч,
    (2) між ними є справжня тиша ≥ min_pause_run (80 мс; змикання всередині слова коротші й тут не проходять),
    (3) точка вставки має ≥ 50 мс тиші з обох боків. Інакше межу пропускаємо — слово не розривається ніколи
    (власник 10.12: «ставить паузи в середину слова» — прибрано «змикання», розширений пошук і пропорційні межі)."""
    lev, hop = levels(x)
    fr = lambda t: int(t * SR / hop)
    t_of = lambda k: (k * hop + int(.01 * SR) / 2) / SR
    med = float(np.median(lev[lev > np.percentile(lev, 50)]))      # рівень мови
    thr = min(-38.0, med + prof.get("silence_rel_db", -26.0))
    jit = prof.get("jitter", 0.06)
    keep = prof.get("max_keep", 3.5)
    min_run = prof.get("min_pause_run", 0.08)
    side = int(.05 * SR / hop)                         # ≥ 50 мс тиші з обох боків точки вставки
    ops, stat, skipped = [], {}, 0
    for i, want in sorted(B.items()):
        wi = mp[i]
        if wi is None or wi + 1 >= len(W) or not (exact[i] and exact[i + 1]) or mp[i + 1] != wi + 1:
            skipped += 1; continue                       # межа не підтверджена сценарієм — не ризикуємо
        e, nxt = W[wi][2], W[wi + 1][1]
        if nxt < e - 0.02:
            skipped += 1; continue
        k0, k1 = fr(max(0, e - .06)), min(len(lev), fr(nxt + .06))
        q = lev[k0:k1] <= thr
        best, cur = (0, 0), None
        for k, v in enumerate(q):
            if v and cur is None:
                cur = k
            if (not v or k == len(q) - 1) and cur is not None:
                end = k + 1 if v else k
                if end - cur > best[1] - best[0]:
                    best = (cur, end)
                cur = None
        run = (best[1] - best[0]) * hop / SR
        if run < min_run:
            skipped += 1; continue                       # справжньої паузи нема (диктор злив слова) — не чіпаємо
        b0, b1 = k0 + best[0], k0 + best[1]
        if b1 - b0 > 2 * side + 1:
            k = b0 + side + int(np.argmin(lev[b0 + side:b1 - side]))
        else:
            k = (b0 + b1) // 2
        if lev[max(0, k - side):k + side + 1].max() > thr:  # запобіжник: навколо точки — лише тиша
            skipped += 1; continue
        pos = t_of(k)
        tgt = want["pause"] * (1 + rng.uniform(-jit, jit))
        have = run + 0.01
        if have < tgt:
            ops.append((pos, "add", tgt - have))
        elif have > keep:
            a_, b_ = t_of(b0) + .15, t_of(b1) - .15
            cut = min(have - keep, b_ - a_)
            if cut > .02:
                ops.append(((a_ + b_) / 2 - cut / 2, "del", cut))
        stat[want["kind"]] = stat.get(want["kind"], 0) + 1
    return ops, stat, skipped


def audit(x, ops, prof):
    """Незалежна перевірка перед записом: у ±40 мс навколо кожної вставки — тиша. Хоч одна вставка біля мови → відмова."""
    lev, hop = levels(x)
    med = float(np.median(lev[lev > np.percentile(lev, 50)]))
    thr = min(-38.0, med + prof.get("silence_rel_db", -26.0)) + 3
    side = int(.04 * SR / hop)
    win = int(.01 * SR)
    bad = []
    for p, o, d in ops:
        k = round((p * SR - win / 2) / hop)            # той самий кадр, що й у плані (центр вікна 10 мс)
        if o == "add":
            seg = lev[max(0, k - side):k + side + 1]
        else:                                          # вкорочення довгої паузи — увесь вирізаний шматок має бути тишею
            seg = lev[max(0, k - 8):k + int(d * SR / hop) + 9]
        if seg.max() > thr:
            bad.append(round(p, 2))
    return bad


def render(x, ops):
    fade = int(.006 * SR)
    ramp = (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade))).astype(np.float32)
    out, prev, shifts = [], 0, []
    x = x.copy()
    for pos, op, d in sorted(ops):
        p = int(pos * SR)
        if p <= prev:
            continue
        a = x[prev:p].copy()
        n = min(fade, len(a)); a[len(a) - n:] *= ramp[::-1][fade - n:]
        out.append(a)
        if op == "add":
            out.append(np.zeros(int(d * SR), np.float32)); prev = p
            shifts.append((p / SR, int(d * SR) / SR))
        else:
            prev = p + int(d * SR)
            shifts.append((p / SR, -int(d * SR) / SR))
        seg = x[prev:prev + fade]; x[prev:prev + len(seg)] = seg * ramp[:len(seg)]
    out.append(x[prev:])
    return np.concatenate(out), shifts


def shift_fn(shifts):
    pos = np.array([s[0] for s in shifts]); cum = np.cumsum([s[1] for s in shifts]) if shifts else np.array([])

    def f(t):
        k = int(np.searchsorted(pos, t, side="right"))  # усі вставки до моменту t (вставка в точці = до слова)
        return round(float(t + (cum[k - 1] if k else 0.0)), 3)
    return f


# ---------- головне

def gate_problem(vdir, slug=None):
    """Для воріт: None — усе гаразд; інакше рядок-проблема. Старі відео (шкала до 10.12.2026) — пропускаємо."""
    try:
        prof = profile()
    except SystemExit:
        return "немає channel/voice_pauses.json — паузи за змістом не налаштовано"
    if not prof.get("enabled", True):
        return None
    v = Path(vdir) / "voice"
    slug = slug or Path(vdir).name
    rep = jload(v / REPORT)
    if rep is None:
        tl = Path(vdir) / "timeline.json"
        w = v / "words.json"
        if (tl.exists() and tl.stat().st_mtime < LEGACY_BEFORE) or (prof.get("legacy_by_words") and w.exists() and w.stat().st_mtime < LEGACY_BEFORE):
            return None
        return f"паузи за змістом не застосовано — npm run voice-pauses -- {slug} (після align, до шкали часу)"
    if fingerprint(v / "voiceover.wav") != rep.get("out_fp"):
        return f"озвучку змінено після пауз — npm run voice-pauses -- {slug}"
    return None


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        die(__doc__)
    vdir = vdir_of(args[0])
    slug = vdir.name
    if "--check" in sys.argv:
        p = gate_problem(vdir, slug)
        print(p or "паузи за змістом: OK")
        sys.exit(1 if p else 0)
    prof_path = sys.argv[sys.argv.index("--profile") + 1] if "--profile" in sys.argv else None
    prof = profile(prof_path)
    if not prof.get("enabled", True):
        print("паузи за змістом вимкнено в профілі — нічого не роблю"); return
    v = vdir / "voice"
    wav, wj = v / "voiceover.wav", v / "words.json"
    raw_wav, raw_wj, raw_turns = v / "voiceover_raw.wav", v / "words_raw.json", v / "turns_raw.json"
    rep = jload(v / REPORT)
    force = "--force" in sys.argv
    if not wav.exists() or not wj.exists():
        die("немає voiceover.wav або words.json — спершу voice-join і align")
    cur_fp = fingerprint(wav)
    if rep and cur_fp == rep.get("out_fp"):
        if not force and "--sample" not in sys.argv:
            print(f"паузи вже застосовано ({rep.get('added_sec', 0):+.0f} с). Перезастосувати з сирої озвучки: --force"); return
        if not raw_wav.exists() or not raw_wj.exists():
            die("немає сирої озвучки voiceover_raw.wav/words_raw.json — перезастосування неможливе")
    else:                                               # нова озвучка (або перший запуск) → вона і є сира
        if wj.stat().st_mtime + 1 < wav.stat().st_mtime:
            die("words.json старіший за voiceover.wav — спершу npm run align, потім voice-pauses")
        raw_wav.write_bytes(wav.read_bytes()); raw_wj.write_text(wj.read_text(encoding="utf-8"), encoding="utf-8")
        if (v / "turns.json").exists():
            raw_turns.write_text((v / "turns.json").read_text(encoding="utf-8"), encoding="utf-8")
    words = jload(raw_wj)
    W = words["words"] if isinstance(words, dict) else words
    T, src = script_tokens(vdir, prof)
    if T is None:
        die(f"немає тексту озвучки ({', '.join(prof.get('text_source', []))}) — паузи ставляться за сценарієм")
    st = jload(vdir / "state.json", default={}) or {}
    fmt = prof.get("by_format", {}).get(st.get("format", ""), {})           # шортс: паузи легші й коротша стеля
    prof = {**prof, **{k: v for k, v in fmt.items() if k != "scale"}}
    B = boundary_pauses(T, prof)
    if fmt.get("scale"):
        for b in B.values():
            b["pause"] *= fmt["scale"]
    marks = jload(v / "pause_marks.json", default={}) or {}
    mfound, mmiss = apply_marks(T, B, marks.get("marks", []) if isinstance(marks, dict) else marks)
    mp, exact, cover = map_tokens(T, W)
    if cover < 0.6:
        die(f"сценарій озвучки ({src.name}) збігся з розпізнаним лише на {cover:.0%} — озвучено інший текст?")
    x_raw = read_pcm(raw_wav)
    W_raw = W
    dur_raw = len(x_raw) / SR
    mx = prof.get("max_total_sec")                                          # межа каналу (WW2 — 45 хв)
    if prof.get("fit_format_max") and wf is not None and hasattr(wf, "config"):
        f = wf.config().get("formats", {}).get(st.get("format", ""), {})
        if isinstance(f, dict):
            mx = f["minutes"][1] * 60 if "minutes" in f else (f["seconds"][1] if "seconds" in f else mx)
    pct = prof.get("max_added_pct", 100)

    def stretch(t):                                     # спокійніший темп мови; висота голосу не змінюється
        if abs(t - 1.0) <= 1e-3:
            return x_raw, W_raw
        r = subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                            "-af", f"atempo={t}", "-f", "f32le", "-"], input=x_raw.tobytes(), capture_output=True)
        return (np.frombuffer(r.stdout, np.float32).copy(),
                [[w[0], round(w[1] / t, 3), round(w[2] / t, 3), *w[3:]] for w in W_raw])

    def plan(t):
        x_, W_ = stretch(t)
        ops_, stat_, sk_ = plan_ops(x_, W_, B, mp, exact, prof, np.random.default_rng(len(W_) + int(dur_raw)))
        return x_, W_, ops_, stat_, sk_

    tempo = float(prof.get("tempo", 1.0))
    x, W, ops, stat, skipped = plan(tempo)
    if mx:
        # межа тривалості: запас ділимо між сповільненням і паузами пропорційно бажаному (паузи не «з'їдаються» темпом)
        t_add = len(x) / SR - dur_raw
        p_add = min(sum(d for _, o, d in ops if o == "add") - sum(d for _, o, d in ops if o == "del"), len(x) / SR * pct / 100)
        avail = max(0.0, mx - dur_raw)
        if t_add + p_add > avail and tempo < 1.0:
            f = avail / (t_add + p_add) if t_add + p_add > 0 else 1.0
            tempo = round(1.0 / (1.0 + (1.0 / tempo - 1.0) * f), 4)
            x, W, ops, stat, skipped = plan(tempo)
    dur0 = len(x) / SR
    add = sum(d for _, o, d in ops if o == "add"); rem = sum(d for _, o, d in ops if o == "del")
    # бюджет: паузи не виводять озвучку за межі формату
    budget = dur0 * pct / 100 + rem
    if mx:
        budget = min(budget, max(0.0, mx - dur0) + rem)
    scale = 1.0
    if add > budget:
        scale = budget / add if add else 1.0
        ops = [(p, o, d * scale if o == "add" else d) for p, o, d in ops]
    bad = audit(x, ops, prof)
    if bad:
        die(f"запобіжник: {len(bad)} вставок біля мови ({bad[:5]}…) — нічого не записано, повідом розробнику")
    y, shifts = render(x, ops)
    sf = shift_fn(shifts)
    write_pcm(wav, y)
    # час слів і реплік — на новий звук
    W2 = [[w[0], sf(w[1]), sf(w[2]), *w[3:]] for w in W]
    if isinstance(words, dict):
        words = {**words, "words": W2}
        if "duration" in words:
            words["duration"] = round(len(y) / SR, 3)
    else:
        words = W2
    jsave(wj, words)
    if raw_turns.exists():
        tj = jload(raw_turns)
        for t in tj.get("turns", []):
            t["start"], t["end"] = sf(t["start"]), sf(t["end"])
        jsave(v / "turns.json", tj)
    for stale in prof.get("stale", ["voice_mastered.wav", "voice_mastered.chain.txt", "whisper.json"]):
        if (v / stale).exists():
            (v / stale).unlink()
    added = sum(s[1] for s in shifts)
    rep = {"version": VERSION, "profile": prof.get("name", ""), "text": src.name, "out_fp": fingerprint(wav),
           "raw_fp": fingerprint(raw_wav), "duration_before": round(dur_raw, 2), "duration": round(len(y) / SR, 2),
           "tempo": tempo, "added_sec": round(added, 2), "added_pct": round(100 * added / dur0, 1), "scale": round(scale, 3),
           "kinds": stat, "no_silence_skipped": skipped, "script_matched": round(cover, 3),
           "marks": {"found": mfound, "missing": mmiss}, "at": time.strftime("%Y-%m-%d %H:%M"),
           "ops": [[round(p, 6), round(d, 6)] for p, d in shifts]}           # де й скільки (с) — для перевірки й аудиту
    jsave(v / REPORT, rep)
    print(f"паузи за змістом ({prof.get('name', '')}): " + ", ".join(f"{k} {n}" for k, n in sorted(stat.items())))
    print(f"  озвучка {dur_raw / 60:.1f} → {len(y) / SR / 60:.1f} хв (темп ×{tempo:g}) ({added:+.0f} с, {rep['added_pct']:+.1f}%)"
          + (f"; паузи стиснуто до {scale:.0%}, щоб вміститись у {mx / 60:.0f} хв" if scale < 1 and mx else
             f"; стиснуто до {scale:.0%} (межа +{prof.get('max_added_pct')}%)" if scale < 1 else ""))
    print(f"  без тиші між словами (не чіпали): {skipped}; позначки режисера: {mfound} знайдено"
          + (f", НЕ знайдено {len(mmiss)}: {mmiss[:3]}" if mmiss else ""))
    if "--sample" in sys.argv:
        n = int(float(sys.argv[sys.argv.index("--sample") + 1]) * SR)
        write_pcm(v / "pauses_sample_before.wav", x[:n]); write_pcm(v / "pauses_sample_after.wav", y[:int(n * len(y) / len(x))])
        print(f"  проба: {v / 'pauses_sample_before.wav'} і {v / 'pauses_sample_after.wav'}")


if __name__ == "__main__":
    main()
