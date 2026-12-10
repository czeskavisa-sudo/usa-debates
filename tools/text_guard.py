"""Запобіжник текстів для глядача (власник 10.12.2026, у ВСІХ студіях): жодних згадок про ШІ, синтетичний/клонований
голос, озвучку «з голосу диктора», ElevenLabs/TTS і «авторських» рядків на кшталт «Reflections are written by our team».
Ні в описі, ні в назвах, тегах, коментарях, субтитрах, перекладах, сторінці пакета.

  python tools/text_guard.py <файл або тека> [...]     перелік порушень; код виходу 1, якщо є
  from text_guard import problems                       [(файл, номер рядка, фрагмент)] — так його кличуть ворота й збирачі

Канал може додати свої заборони: channel/text_guard.json {"extra": ["\\\\bAI\\\\b", ...]} (Vigil — будь-яке «AI»).
Тему про ШІ (дебати, військові дрони) звичайне слово «AI» не блокує — лише фрази про те, ЯК зроблено відео.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
_AI = r"(?:\bAI\b|\bA\.I\.|artificial[\s-]+intelligence|\bKI\b|künstliche[n]?\s+intelligenz|\bIA\b|inteligencia\s+artificial|intelligenza\s+artificiale|intelligence\s+artificielle)"
PATTERNS = [
    rf"{_AI}[\s-]*(?:generated|generiert\w*|générée?s?|generad[oa]s?|generat[oaie]|created|produced|voice\w*|narrat\w*|voz|voce|stimme|voix|sprecher)",
    rf"(?:generated|created|made|produced|narrated|voiced|read|written|erstellt|generiert|gesprochen|créée?s?|générée?s?|lue?|creada|generada|narrada|creata|generata|narrata)\s+(?:by|with|using|from|mit|von|durch|par|avec|por|con|da|dall'|dalla)\s*(?:an?\s+|der\s+|einer\s+|la\s+|l'|una?\s+)?{_AI}",
    r"synth\w*\s+(?:voice|narrat\w*|speech|stimme|voix|voz|voce)|(?:voice|stimme|voix|voz|voce)\s+synth\w*",
    r"(?:clon\w*|klon\w*)\s+(?:voice|narrator|stimme|voix|voz|voce)|(?:voice|stimme|voix|voz|voce)\s+(?:clon\w*|klon\w*)",
    r"text[\s-]*to[\s-]*speech|\bTTS\b|eleven\s*labs",
    r"narrat\w*\s+voice|narrator'?s\s+voice|voice\s+of\s+our\s+narrator|(?:voice|narration)\s+(?:is|was|are)\s+(?:ai|synthetic|generated|cloned|computer)",
    r"(?:written|researched|created|made|produced|prepared)\s+(?:and\s+\w+\s+)?by\s+our\s+team|\bby\s+our\s+team\b|reflections\s+are\s+written",
    r"altered\s+or\s+synthetic|synthetic\s+content|змінений\s+або\s+синтетичний",
    r"згенерован\w*\s+(?:ШІ|нейромереж\w*)|\bШІ\b",
]
TEXT_EXT = {".txt", ".md", ".html", ".htm", ".json", ".srt", ".vtt", ".csv"}
SKIP_NAMES = {"provenance.jsonl"}


def _compiled():
    pats = list(PATTERNS)
    extra = ROOT / "channel" / "text_guard.json"
    if extra.exists():
        pats += json.loads(extra.read_text(encoding="utf-8")).get("extra", [])
    return [re.compile(p, re.I) for p in pats]


def scan_text(text, pats=None):
    pats = pats or _compiled()
    out = []
    for n, line in enumerate(text.splitlines(), 1):
        for r in pats:
            m = r.search(line)
            if m:
                out.append((n, line.strip()[:160], m.group(0)))
                break
    return out


def problems(paths):
    pats = _compiled()
    res = []
    for p in paths:
        p = Path(p)
        files = [f for f in p.rglob("*") if f.is_file()] if p.is_dir() else ([p] if p.exists() else [])
        for f in files:
            if f.suffix.lower() not in TEXT_EXT or f.name in SKIP_NAMES:
                continue
            text = f.read_text(encoding="utf-8", errors="replace")
            if f.suffix.lower() in (".html", ".htm"):       # сторінка пакета: лише видимий текст, без стилів і скриптів
                text = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", text, flags=re.S | re.I)
                text = re.sub(r"<[^>]+>", "\n", text)
            for n, line, hit in scan_text(text, pats):
                res.append((str(f), n, hit))
    return res


def report_lines(probs, root=None):
    return [f"{Path(f).relative_to(root) if root else f}:{n}: «{hit}» — згадка про ШІ/голос/«our team» заборонена (власник 10.12.2026)"
            for f, n, hit in probs]


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    missing = [a for a in sys.argv[1:] if not Path(a).exists()]
    for a in missing:
        print(f"НЕМАЄ ШЛЯХУ: {a} — нічого не перевірено")
    pr = problems(sys.argv[1:])
    for l in report_lines(pr):
        print(l)
    print(f"text_guard: {'OK' if not pr and not missing else f'{len(pr)} порушень' + (f', {len(missing)} шляхів немає' if missing else '')}")
    sys.exit(1 if pr or missing else 0)
