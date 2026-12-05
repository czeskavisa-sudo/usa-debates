// Самоперевірка студії: версії програм, check еталона, порівняння кадрів, пробний MP4.
const { ROOT, ffVersion, ffInfo } = require('./lib/common');
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const { PNG } = require('pngjs');
const pixelmatch = require('pixelmatch');

const fails = [];
const SCENE = path.join(ROOT, 'etalons', '12-argentina-no', 'scene.html');   // сцена 12 на kit
const REF = path.join(ROOT, 'etalons', 'legacy-12', 'ref');                    // кадри оригінальної (до kit) сцени 12
const GALLERY = path.join(ROOT, 'etalons', 'gallery', 'scene.html');
const TIMES = [1.5, 6.9, 11.2, 13.4, 18.9, 22.4];
const LIMIT = 2; // % відмінних пікселів
const render = args => spawnSync(process.execPath, [path.join(__dirname, 'render.js'), ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
const line = (k, v) => console.log(`  ${k.padEnd(10)} ${v}`);

console.log('== (a) Версії ==');
line('node', process.versions.node);
try { line('kit', fs.readFileSync(path.join(ROOT, 'kit', 'VERSION'), 'utf8').trim()); } catch (e) { line('kit', 'немає kit/VERSION'); fails.push('немає kit/VERSION'); }
for (const c of [['python3'], ['python'], ['py', '-3']]) {
  const r = spawnSync(c[0], [...c.slice(1), '--version'], { encoding: 'utf8' });
  if (r.status === 0) { line('python', (r.stdout || r.stderr).trim().replace('Python ', '') + ' (' + c.join(' ') + ')'); break; }
}
const fv = ffVersion();
line('ffmpeg', fv || 'НЕ ЗНАЙДЕНО'); if (!fv) fails.push('ffmpeg не знайдено');
try {
  const pp = require('puppeteer'); const ex = pp.executablePath();
  const m = ex.match(/chrome[\\/]([^\\/]+)[\\/]/);
  line('chrome', (m ? m[1] : ex) + (fs.existsSync(ex) ? '' : '  (НЕ ВСТАНОВЛЕНО)'));
  if (!fs.existsSync(ex)) fails.push('Chrome не встановлено (npm run setup)');
} catch (e) { line('chrome', 'помилка: ' + e.message); fails.push('puppeteer'); }

if (fails.length) { console.log('\nDOCTOR FAIL: ' + fails.join('; ')); process.exit(1); }

console.log('\n== (b) check еталона ==');
{
  const r = render(['check', SCENE]);
  console.log((r.stdout || '').trim().split('\n').map(s => '  ' + s).join('\n'));
  if (r.status !== 0 || !/CHECK OK/.test(r.stdout) || !/tweens: 104/.test(r.stdout)) fails.push('check еталона не пройшов' + (r.stderr ? ': ' + r.stderr.trim().slice(0, 200) : ''));
}

console.log('\n== (b2) check галереї kit (усі обʼєкти й прийоми) ==');
{
  const r = render(['check', GALLERY]);
  console.log((r.stdout || '').trim().split('\n').map(s => '  ' + s).join('\n'));
  if (r.status !== 0 || !/CHECK OK/.test(r.stdout)) fails.push('check галереї не пройшов' + (r.stderr ? ': ' + r.stderr.trim().slice(0, 200) : ''));
}

console.log('\n== (c) Порівняння кадрів з еталоном ==');
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'doctor-'));
  const r = render(['frames', SCENE, TIMES.join(','), '--png', '--out', tmp]);
  if (r.status !== 0) fails.push('не вдалося зняти кадри: ' + (r.stderr || r.stdout).trim().slice(0, 200));
  else for (const t of TIMES) {
    const f = `t${t.toFixed(2)}.png`;
    try {
      const a = PNG.sync.read(fs.readFileSync(path.join(REF, f))), b = PNG.sync.read(fs.readFileSync(path.join(tmp, f)));
      if (a.width !== b.width || a.height !== b.height) throw new Error(`розмір ${b.width}×${b.height} ≠ ${a.width}×${a.height}`);
      const diff = pixelmatch(a.data, b.data, null, a.width, a.height, { threshold: 0.1 });
      const pct = diff / (a.width * a.height) * 100;
      const pass = pct < LIMIT;
      console.log(`  t=${t.toFixed(1).padStart(4)}s  відмінних пікселів ${pct.toFixed(3)}%  ${pass ? 'ok' : 'ЗАБАГАТО'}`);
      if (!pass) fails.push(`кадр ${t}с відрізняється на ${pct.toFixed(2)}% (ліміт ${LIMIT}%)`);
    } catch (e) { console.log(`  t=${t}s  ПОМИЛКА ${e.message}`); fails.push(`кадр ${t}с: ${e.message}`); }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log('\n== (d) Пробний MP4 (2 с) ==');
{
  const out = path.join(os.tmpdir(), 'doctor-test.mp4');
  try { fs.unlinkSync(out); } catch {}
  const r = render(['full', SCENE, out, '--seconds', '2']);
  if (r.status !== 0 || !fs.existsSync(out)) fails.push('пробний MP4 не зібрався: ' + (r.stderr || r.stdout).trim().slice(-200));
  else {
    const i = ffInfo(out);
    console.log(`  відео: ${i.video ? 'є' : 'НЕМАЄ'}, звук: ${i.audio ? 'є' : 'НЕМАЄ'}, тривалість: ${i.duration} с`);
    if (!i.video || !i.audio) fails.push('в MP4 немає відео або звуку');
    fs.unlinkSync(out);
  }
}

console.log('\n' + (fails.length ? 'DOCTOR FAIL: ' + fails.join('; ') : 'DOCTOR OK'));
process.exit(fails.length ? 1 : 0);
