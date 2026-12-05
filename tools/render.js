// Рендер HTML-мультика (SVG + GSAP + Web Audio) — покадрово через tl.seek, звук через OfflineAudioContext.
//
//   node tools/render.js check  <file.html>                    самоперевірка (?check): накладки доріжок, from(), швидкість камери, довжина
//   node tools/render.js frames <file.html> [t1,t2,...|N]      кадри + контактний аркуш sheet.jpg поруч із html (за замовч. 12 рівномірно)
//                               [--png --out <dir>]            замість аркуша: PNG-кадри в <dir>
//   node tools/render.js full   <file.html> [out.mp4]          MP4 (за замовч. <папка html>/out/<імʼя>.mp4), без метаданих, -16 LUFS
//                               [--seconds N]                  лише перші N секунд (тест конвеєра)
//
// Ресурси: ffmpeg через nice (лише не-Windows), потоки з RENDER_THREADS (за замовч. 3). Один рендер за раз.
const { ROOT, ffSpawn, ffRun, ffInfo } = require('./lib/common');
const puppeteer = require('puppeteer');
const { pathToFileURL } = require('url');
const fs = require('fs'), path = require('path'), os = require('os');

// розбір аргументів: прапорці окремо від позиційних
const argv = process.argv.slice(2), pos = [], flags = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--png') flags.png = true;
  else if (a === '--out') flags.out = argv[++i];
  else if (a === '--seconds') flags.seconds = +argv[++i];
  else pos.push(a);
}
const [mode, a1, a2] = pos;
const FPS = 30;
const THREADS = String(+process.env.RENDER_THREADS || 3);
// RENDER_GPU=1 — кодування на відеокарті NVIDIA (h264_nvenc) і малювання Chrome через GPU; за замовч. вимкнено (libx264, як було)
const GPU = process.env.RENDER_GPU === '1';
const usage = () => { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(0, 10).join('\n')); process.exit(1); };
if (!mode) usage();

const STRIP = ['-map_metadata', '-1', '-map_chapters', '-1', '-fflags', '+bitexact', '-flags:v', '+bitexact', '-flags:a', '+bitexact',
  '-bsf:v', 'filter_units=remove_types=6', '-movflags', '+faststart'];

function loudness(file) {
  const r = ffRun(['-hide_banner', '-nostats', '-i', file, '-af', 'volumedetect', '-f', 'null', '-']);
  const mean = (r.stderr.match(/mean_volume: (-?[\d.]+) dB/) || [])[1], max = (r.stderr.match(/max_volume: (-?[\d.]+) dB/) || [])[1];
  return { mean: +mean, max: +max };
}

// Постійний низький гул (заборона власника, відео 02 і 04): рівень низів <150 Гц по вікнах 0.5 с.
// Удари короткі — у паузах між ними низи падають; гул тримає «підлогу» високо. Беремо 20-й перцентиль вікон.
// Калібровка 19.11.2026: звичайні сцени ≤ −51 дБ, сцена з гулом −36 дБ → межа −45 дБ.
const HUM_FLOOR_DB = -45;
function lowFloor(file) {
  const r = ffRun(['-hide_banner', '-nostats', '-i', file, '-vn', '-ac', '1', '-ar', '48000', '-af',
    'lowpass=f=150,lowpass=f=150,asetnsamples=n=24000:p=0,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-',
    '-f', 'null', '-']);
  const v = [...(r.stdout || '').matchAll(/RMS_level=(-?[\d.]+|-inf)/g)].map(m => m[1] === '-inf' ? -120 : +m[1]).sort((a, b) => a - b);
  return v.length ? v[Math.floor(v.length * .2)] : -120;
}

const HTML = a1 && path.resolve(a1);
if (!HTML || !fs.existsSync(HTML)) { console.error('немає файлу:', a1); usage(); }
const NAME = path.basename(HTML, '.html');
const DIR = path.dirname(HTML);
const WORK = path.join(os.tmpdir(), 'cartoon-render-' + NAME);
fs.mkdirSync(WORK, { recursive: true });

function wav(pcm, sr, ch) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(ch, 22); h.writeUInt32LE(sr, 24);
  h.writeUInt32LE(sr * ch * 2, 28); h.writeUInt16LE(ch * 2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

(async () => {
  await require('./lib/common').acquireSlot(mode === 'full' ? 'full' : 'light');
  const browser = await puppeteer.launch({
    headless: true,
    userDataDir: fs.mkdtempSync(path.join(WORK, 'ud-')),
    // --allow-file-access-from-files: сцена з file:// читає sounds/index.json і WAV бібліотеки (XHR у kit/sound.js)
    args: ['--hide-scrollbars', '--no-first-run', '--disable-extensions', '--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files',
      ...(GPU && mode === 'full' ? ['--enable-gpu', '--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] : [])],
    defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
    protocolTimeout: 180000,
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.log('PAGEERR:', e.message); });
  page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE:', m.text()); });

  // ВАЖЛИВО: evaluate ніколи не повертає обʼєкти GSAP (tl.seek повертає tl → циклічна серіалізація → timeout)
  const seek = t => page.evaluate(t => { window.__timelines.main.seek(t); }, t);
  let W = 1920, H = 1080, DUR = 15;
  const load = async q => {
    await page.goto(pathToFileURL(HTML).href + (q || ''), { waitUntil: 'networkidle0', timeout: 90000 });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const d = await page.evaluate(() => { const r = document.getElementById('root').dataset; return [+r.w || 1920, +r.h || 1080, +r.duration]; });
    [W, H, DUR] = d;
    if (page.viewport().width !== W || page.viewport().height !== H) {
      await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
      await page.evaluate(() => { dispatchEvent(new Event('resize')); });
    }
    await page.evaluate(() => { const b = document.getElementById('start'); if (b) b.style.display = 'none'; });
    if (errors.length) throw new Error('помилки JS на сторінці — виправ перед рендером');
  };

  if (mode === 'check') {
    await load('?check');
    // самоперевірка асинхронна (чекає декодування записів sfx) — ждемо, поки заповнить #check
    await page.waitForFunction(() => { const c = document.getElementById('check'); return c && c.textContent.length > 0; }, { timeout: 120000 });
    const txt = await page.$eval('#check', e => e.textContent);
    console.log(txt);
    await browser.close();
    process.exit(/CHECK OK/.test(txt) ? 0 : 2);
  }

  if (mode === 'frames') {
    await load('');
    let times;
    if (!a2 || /^\d+$/.test(a2)) { const n = +(a2 || 12); times = Array.from({ length: n }, (_, i) => +((i + .5) * DUR / n).toFixed(2)); }
    else times = a2.split(',').map(Number);
    if (flags.png) {
      if (!flags.out) throw new Error('--png потребує --out <папка>');
      const odir = path.resolve(flags.out); fs.mkdirSync(odir, { recursive: true });
      for (const t of times) {
        await seek(t);
        await page.screenshot({ path: path.join(odir, `t${t.toFixed(2)}.png`), type: 'png' });
      }
      console.log('PNG-кадри:', odir, '| секунди:', times.join(', '));
      await browser.close();
      return;
    }
    const fdir = path.join(DIR, 'frames'); fs.mkdirSync(fdir, { recursive: true });
    for (const f of fs.readdirSync(fdir)) if (/^t[\d.]+\.jpg$/.test(f)) fs.unlinkSync(path.join(fdir, f));
    const shots = [];
    for (const t of times) {
      await seek(t);
      const name = `t${t.toFixed(2)}.jpg`;
      await page.screenshot({ path: path.join(fdir, name), type: 'jpeg', quality: 88 });
      shots.push([t, name]);
    }
    // контактний аркуш: сітка кадрів із підписом секунди
    const cols = W >= H ? 4 : 6, cw = Math.floor(1920 / cols), ch = Math.round(cw * H / W);
    const sheetHtml = path.join(fdir, '_sheet.html');
    fs.writeFileSync(sheetHtml, `<html><body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${cols},${cw}px)">${
      shots.map(([t, n]) => `<div style="position:relative;width:${cw}px;height:${ch}px"><img src="${n}" style="width:${cw}px;height:${ch}px;display:block"><span style="position:absolute;left:6px;top:4px;font:bold 22px monospace;color:#fff;background:#000a;padding:1px 6px">${t.toFixed(2)}</span></div>`).join('')
    }</body></html>`);
    const sheet = await browser.newPage();
    await sheet.setViewport({ width: 1920, height: 400, deviceScaleFactor: 1 });
    await sheet.goto(pathToFileURL(sheetHtml).href, { waitUntil: 'load' });
    const out = path.join(DIR, 'sheet.jpg');
    await sheet.screenshot({ path: out, type: 'jpeg', quality: 85, fullPage: true });
    console.log('аркуш:', out, '| кадри:', fdir, '| секунди:', times.join(', '));
    await browser.close();
    return;
  }

  if (mode === 'full') {
    const outMp4 = path.resolve(a2 || path.join(DIR, 'out', NAME + '.mp4'));
    await load('');
    if (flags.seconds > 0) DUR = Math.min(DUR, flags.seconds);
    const T0 = Date.now();
    // звук
    const b64 = await page.evaluate(async (DUR) => {
      // записи бібліотеки (sfx) мають бути декодовані до запуску звуку
      if (window.__preloadSounds) {
        const p = await window.__preloadSounds();
        if (p.missing.length || p.failed.length) throw new Error('sfx: немає або не читаються: ' + [...p.missing, ...p.failed].join(', '));
      }
      const sr = 48000, ctx = new OfflineAudioContext(2, Math.round(sr * DUR), sr);
      window.__sound(ctx, 0);
      const buf = await ctx.startRendering();
      const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
      const i16 = new Int16Array(L.length * 2);
      for (let i = 0; i < L.length; i++) {
        i16[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767;
        i16[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767;
      }
      const u8 = new Uint8Array(i16.buffer); let s = '';
      for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      return btoa(s);
    }, DUR);
    const wavPath = path.join(WORK, 'audio.wav');
    fs.writeFileSync(wavPath, wav(Buffer.from(b64, 'base64'), 48000, 2));
    // кадри → ffmpeg
    const vid = path.join(WORK, 'video_only.mp4');
    const ff = ffSpawn(['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
      '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-color_range', 'tv',
      ...(GPU ? ['-c:v', 'h264_nvenc', '-preset', 'p5', '-tune', 'hq', '-rc', 'vbr', '-cq', '18', '-b:v', '0', '-profile:v', 'high']
             : ['-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-threads', THREADS]), vid], { stdio: ['pipe', 'inherit', 'inherit'] });
    let ffFail = null;
    ff.on('error', e => { ffFail = e; });
    ff.stdin.on('error', () => {});
    const closed = new Promise(r => ff.on('close', r));
    const N = Math.round(FPS * DUR);
    for (let i = 0; i < N; i++) {
      if (ffFail) break;
      await seek(i / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 90 === 0) console.log(`кадр ${i}/${N}  ${((Date.now() - T0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    const code = await closed;
    await browser.close();
    if (ffFail) throw new Error('не вдалося запустити ffmpeg: ' + ffFail.message);
    if (code !== 0) throw new Error('ffmpeg (відео) завершився з кодом ' + code);
    fs.mkdirSync(path.dirname(outMp4), { recursive: true });
    ffRun(['-y', '-loglevel', 'error', '-i', vid, '-i', wavPath, '-map', '0:v', '-map', '1:a',
      '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', ...STRIP, outMp4]);
    const l = loudness(outMp4), hum = lowFloor(outMp4);
    console.log(`готово ${outMp4} | ${W}×${H} ${DUR} с | ${((Date.now() - T0) / 1000).toFixed(0)} с рендеру | гучність: середня ${l.mean} dB, пік ${l.max} dB${l.max > -1 ? '  ← ЗАГОЛОСНО' : ''}${l.mean < -30 ? '  ← ЗАТИХО' : ''}${hum > HUM_FLOOR_DB ? `  ← ГУЛ (низи під усією сценою ${hum.toFixed(1)} dB, межа ${HUM_FLOOR_DB})` : ''}`);
    return;
  }
  usage();
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
