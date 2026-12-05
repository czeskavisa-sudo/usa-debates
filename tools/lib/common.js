// Спільні речі: шляхи, пошук і запуск ffmpeg. Працює на macOS і Windows.
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
// Браузер лежить у репозиторії (.cache/puppeteer) — робимо це до підключення puppeteer.
if (!process.env.PUPPETEER_CACHE_DIR) process.env.PUPPETEER_CACHE_DIR = path.join(ROOT, '.cache', 'puppeteer');

const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const NICE = process.platform !== 'win32';

// Єдине місце запуску ffmpeg: на Mac/Linux через nice (щоб не вішати ноут), на Windows напряму.
function ffCmd(args) {
  return NICE ? ['nice', ['-n', '10', FFMPEG, ...args]] : [FFMPEG, args];
}
function ffSpawn(args, opts) { const [c, a] = ffCmd(args); return spawn(c, a, opts); }
function ffRun(args) {
  const [c, a] = ffCmd(args);
  const r = spawnSync(c, a, { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.error) throw new Error(`не вдалося запустити ffmpeg (${FFMPEG}): ${r.error.message}`);
  if (r.status !== 0) throw new Error('ffmpeg помилка: ' + (r.stderr || '').trim().slice(-800));
  return r;
}
// ffprobe не використовуємо (на деяких машинах зламаний) — читаємо stderr від `ffmpeg -i`.
function ffInfo(file) {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-i', file], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.error) throw new Error(`не вдалося запустити ffmpeg (${FFMPEG}): ${r.error.message}`);
  const s = r.stderr || '';
  return { text: s, video: /Stream #\d+:\d+.*: Video:/.test(s), audio: /Stream #\d+:\d+.*: Audio:/.test(s),
    duration: (() => { const m = s.match(/Duration: (\d+):(\d+):([\d.]+)/); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null; })() };
}
function ffVersion() {
  const r = spawnSync(FFMPEG, ['-version'], { encoding: 'utf8' });
  if (r.error || r.status !== 0) return null;
  const m = (r.stdout || '').match(/ffmpeg version (\S+)/);
  return m ? m[1] : 'unknown';
}

// Черга локальних задач: скільки браузерів рендеру можуть працювати одночасно на цьому компʼютері.
// Агентів може бути хоч десять — їхні перевірки стають у чергу, ноут не вішається.
//   light (check, frames): WF_LIGHT_JOBS, типово 3;  full (повний рендер): WF_FULL_JOBS, типово 1.
async function acquireSlot(kind) {
  const fs = require('fs'), os = require('os');
  const max = kind === 'full' ? +(process.env.WF_FULL_JOBS || 1) : +(process.env.WF_LIGHT_JOBS || 3);
  const dir = path.join(os.tmpdir(), 'wf-slots'); fs.mkdirSync(dir, { recursive: true });
  const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
  let waited = false;
  for (;;) {
    for (let i = 0; i < max; i++) {
      const f = path.join(dir, `${kind}-${i}.lock`);
      try {
        fs.writeFileSync(f, String(process.pid), { flag: 'wx' });
        process.on('exit', () => { try { fs.unlinkSync(f); } catch (e) {} });
        for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(130));
        return;
      } catch (e) {
        if (e.code !== 'EEXIST') throw e;
        let pid = 0; try { pid = +fs.readFileSync(f, 'utf8'); } catch (e2) {}
        let old = false; try { old = Date.now() - fs.statSync(f).mtimeMs > 10000; } catch (e2) {}
        // порожній файл = сусід щойно створив його й ще не записав номер процесу; чужим вважаємо лише мертвий або старий
        if ((pid && !alive(pid)) || (!pid && old)) { try { fs.unlinkSync(f); } catch (e2) {} i--; }
      }
    }
    if (!waited) { console.error(`черга: всі ${max} місця (${kind}) зайняті, чекаю…`); waited = true; }
    await new Promise(r => setTimeout(r, 700));
  }
}
module.exports = { ROOT, FFMPEG, NICE, ffSpawn, ffRun, ffInfo, ffVersion, acquireSlot };
