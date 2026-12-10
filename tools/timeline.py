"""Будує єдину шкалу часу відео з розбивки режисера.

  python tools/timeline.py <slug>

Вхід:  videos/<slug>/voice/words.json   (з align.py)
       videos/<slug>/breakdown.json     (режисер): [{"id":"01","title":"...","opens":"перші 4-7 слів сцени"}, ...]
       videos/<slug>/voice/turns.json   (з voice_join.py) — хто й коли говорить (MOD / YES / NO)
Вихід: videos/<slug>/timeline.json      — сцени встик, від 0 до кінця озвучки, межі на сітці кадрів;
                                          у кожної сцени "talk": {"YES": [[старт, кінець], …], …} у ЗАГАЛЬНИХ секундах —
                                          це прямо аргумент talkLive(who, g, spans)
       videos/<slug>/scenes/<id>/timings.txt — слова сцени з ЛОКАЛЬНИМ часом (від 0) і роллю того, хто говорить;
                                          угорі — репліки сцени: «# YES  0.00–6.21 (репліка 014)»

Правило: сцена починається в паузі перед своїм першим словом. Голос ніколи не ріжеться по сценах —
шкала потрібна лише щоб картинка стояла на своїх словах.
"""
import re, sys
from wf import video_dir, load, save, snap, norm_word, die

LEAD = 0.08  # на скільки секунд картинка міняється раніше за перше слово сцени


def find(words, tokens, frm):
    n = len(tokens)
    for i in range(frm, len(words) - n + 1):
        if all(norm_word(words[i + k][0]) == tokens[k] for k in range(n)):
            return i
    return -1


def main():
    if len(sys.argv) < 2:
        die("використання: python tools/timeline.py <slug>")
    vdir = video_dir(sys.argv[1])
    from voice_pauses import gate_problem      # паузи за змістом ставляться ДО шкали часу (власник 10.12.2026)
    pp = gate_problem(vdir, sys.argv[1])
    if pp:
        die(pp)
    w = load(vdir / "voice" / "words.json")
    words, total = w["words"], w["duration"]
    tf = vdir / "voice" / "turns.json"
    turns = load(tf)["turns"] if tf.exists() else []
    plan = load(vdir / "breakdown.json")
    if not plan:
        die("breakdown.json порожній")

    idx, scenes = 0, []
    for n, sc in enumerate(plan):
        tokens = [t for t in (norm_word(x) for x in re.split(r"[\s\-–—]+", sc["opens"])) if t]
        if len(tokens) < 3:
            die(f'сцена {sc["id"]}: "opens" має містити щонайменше 3 слова')
        i = 0 if n == 0 else find(words, tokens, idx + 1)
        if n == 0 and find(words, tokens, 0) != 0:
            die(f'сцена {sc["id"]}: перша сцена мусить починатися з першого слова озвучки')
        if i < 0:
            die(f'сцена {sc["id"]}: фразу "{sc["opens"]}" не знайдено в озвучці після попередньої сцени')
        start = 0.0 if n == 0 else snap(max(words[i - 1][2], words[i][1] - LEAD))
        scenes.append({"id": sc["id"], "title": sc.get("title", ""), "start": start, "first_word": i})
        idx = i

    end_all = snap(max(total, words[-1][2]) + 1 / 30)
    for n, sc in enumerate(scenes):
        sc["end"] = scenes[n + 1]["start"] if n + 1 < len(scenes) else end_all
        sc["duration"] = round(sc["end"] - sc["start"], 4)
        last = scenes[n + 1]["first_word"] if n + 1 < len(scenes) else len(words)
        mine = words[sc["first_word"]:last]
        sc["text"] = " ".join(x[0] for x in mine)
        if sc["duration"] < 4:
            die(f'сцена {sc["id"]} коротша за 4 с ({sc["duration"]}) — обʼєднай із сусідньою')
        mine_t = [t for t in turns if t["end"] > sc["start"] + 1e-3 and t["start"] < sc["end"] - 1e-3]
        sc["talk"] = {}
        for t in mine_t:
            sc["talk"].setdefault(t["speaker"], []).append([round(max(t["start"], sc["start"]), 3),
                                                            round(min(t["end"], sc["end"]), 3)])
        who = lambda tm: next((t["speaker"] for t in mine_t if t["start"] - .05 <= tm <= t["end"] + .05), "?")
        lines = [f'# сцена {sc["id"]} | глобально {sc["start"]:.2f}–{sc["end"]:.2f} | тривалість {sc["duration"]:.2f}']
        lines += [f'# {t["speaker"]:<3} {max(t["start"], sc["start"]) - sc["start"]:6.2f}–{min(t["end"], sc["end"]) - sc["start"]:6.2f}'
                  f'  (репліка {t["n"]})' for t in mine_t]
        lines += ["# локальний_початок  локальний_кінець  слово  [роль]"]
        lines += [f'{x[1] - sc["start"]:7.2f} {x[2] - sc["start"]:7.2f}  {x[0]}  [{who(x[1])}]' for x in mine]
        d = vdir / "scenes" / sc["id"]
        d.mkdir(parents=True, exist_ok=True)
        (d / "timings.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
        del sc["first_word"]

    save(vdir / "timeline.json", {"fps": 30, "voice_duration": total, "duration": end_all, "scenes": scenes})
    print(f"готово: {len(scenes)} сцен, {end_all:.2f} с → {vdir / 'timeline.json'}")
    for sc in scenes:
        print(f'  {sc["id"]}  {sc["start"]:8.2f} → {sc["end"]:8.2f}  ({sc["duration"]:6.2f})  {sc["title"]}')


if __name__ == "__main__":
    main()
