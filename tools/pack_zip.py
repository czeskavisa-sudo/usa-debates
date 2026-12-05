"""Пакує готове відео в zip для власника (правило власника 02.12.2026).

  python tools/pack_zip.py <slug>          (або: npm run zip -- <slug>)

У zip: уся папка package/ і з out/ ЛИШЕ одне готове відео out/<slug>.mp4 — без версій _vN, preview і _work.
Назва: ud_<NN>.zip для довгого відео, ud_<NN>_sh.zip для шортса. NN — наступний номер після найбільшого
ud_* у videos/*/ (нумерація спільна для довгих і шортсів). Якщо у відео вже є ud_*.zip — перезбирає його з тим
самим номером. Номер записується в state.json → "zip".
"""
import json, re, sys, zipfile
from wf import ROOT, video_dir, die


def main():
    if len(sys.argv) < 2:
        die("використання: python tools/pack_zip.py <slug>")
    slug = sys.argv[1]
    vdir = video_dir(slug)
    state_p = vdir / "state.json"
    state = json.loads(state_p.read_text(encoding="utf-8"))
    video = vdir / "out" / f"{slug}.mp4"
    pkg = vdir / "package"
    if not video.exists():
        die(f"немає готового відео: {video}")
    if not pkg.is_dir() or not any(pkg.iterdir()):
        die(f"немає пакування: {pkg}")

    own = sorted(vdir.glob("ud_*.zip"))
    if own:
        out = own[0]
    else:
        nums = [int(m.group(1)) for p in (ROOT / "videos").glob("*/ud_*.zip")
                if (m := re.match(r"ud_(\d+)", p.name))]
        n = max(nums, default=0) + 1
        out = vdir / f"ud_{n}{'_sh' if state.get('format') == 'short' else ''}.zip"

    with zipfile.ZipFile(out, "w", zipfile.ZIP_STORED) as z:
        for f in sorted(pkg.rglob("*")):
            if f.is_file():
                z.write(f, f.relative_to(vdir).as_posix())
        z.write(video, f"out/{video.name}")

    state["zip"] = out.name
    state_p.write_text(json.dumps(state, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"готово: {out} ({out.stat().st_size / 1e6:.1f} МБ)")


if __name__ == "__main__":
    main()
