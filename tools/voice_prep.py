"""Готує три файли тексту для ElevenLabs — по одному на голос — з розмітки режисера озвучки.

  python tools/voice_prep.py <slug>

Вхід:  videos/<slug>/voice/voice_lines.md — усі репліки по порядку дебатів, кожна окремим рядком:
         ## Crossfire 1                       (розділ; у розділах Crossfire паузи між репліками коротші)
         014 YES: [determination] Kids spend five hours a day on it.
       videos/<slug>/script.md — звіряється кількість і порядок реплік кожної ролі.
Вихід: videos/<slug>/voice/voice_MOD.txt, voice_YES.txt, voice_NO.txt — тільки текст репліки з позначками,
       репліки розділені порожнім рядком (людина вставляє файл цілком в ElevenLabs);
       videos/<slug>/voice/lines.json — порядок реплік для voice_split.py.
"""
import re, sys
from wf import video_dir, save, die

LINE = re.compile(r'^(\d{3})\s+(MOD|YES|NO):\s*(.+)$')
SCRIPT = re.compile(r'^(MOD|YES|NO):\s*(.+)$')
SPEAKERS = ("MOD", "YES", "NO")


def main():
    if len(sys.argv) < 2:
        die("використання: python tools/voice_prep.py <slug>")
    vdir = video_dir(sys.argv[1])
    src = vdir / "voice" / "voice_lines.md"
    if not src.exists():
        die(f"немає {src} — його пише режисер озвучки")
    lines, section, problems = [], "", []
    for i, raw in enumerate(src.read_text(encoding="utf-8").splitlines(), 1):
        s = raw.strip()
        if not s:
            continue
        if s.startswith("#"):
            section = s.lstrip("# ").strip()
            continue
        m = LINE.match(s)
        if not m:
            problems.append(f"рядок {i} не за форматом «NNN ROLE: текст»: {s[:60]}")
            continue
        n, who, text = m.groups()
        if "[" not in text[:40]:
            problems.append(f"репліка {n}: немає позначки емоції на початку")
        lines.append({"n": n, "speaker": who, "text": text.strip(), "section": section})
    script_roles = [m.group(1) for m in (SCRIPT.match(l.strip()) for l in
                    (vdir / "script.md").read_text(encoding="utf-8").splitlines()) if m]
    roles = [l["speaker"] for l in lines]
    if roles != script_roles:
        problems.append(f"порядок ролей не збігається зі script.md: у сценарії {len(script_roles)} реплік, "
                        f"у voice_lines.md {len(roles)}; перша розбіжність на репліці "
                        f"{next((k + 1 for k, (a, b) in enumerate(zip(roles, script_roles)) if a != b), min(len(roles), len(script_roles)) + 1)}")
    if [l["n"] for l in lines] != [f"{k:03d}" for k in range(1, len(lines) + 1)]:
        problems.append("номери реплік мають іти підряд 001, 002, 003…")
    if problems:
        die("\n  - " + "\n  - ".join(problems))
    for who in SPEAKERS:
        mine = [l["text"] for l in lines if l["speaker"] == who]
        (vdir / "voice" / f"voice_{who}.txt").write_text("\n\n".join(mine) + "\n", encoding="utf-8")
        print(f"  voice_{who}.txt — {len(mine)} реплік, {sum(len(t.split()) for t in mine)} слів")
    save(vdir / "voice" / "lines.json", {"lines": lines})
    print(f"готово: {len(lines)} реплік → voice_MOD.txt, voice_YES.txt, voice_NO.txt, lines.json")


if __name__ == "__main__":
    main()
