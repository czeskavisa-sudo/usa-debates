// Перевірка програм і встановлення залежностей проєкту. Системні програми НЕ ставить — лише підказує команду.
const { ROOT, ffVersion } = require('./lib/common');
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');

const WIN = process.platform === 'win32', MAC = process.platform === 'darwin';
const problems = [];
const hint = (mac, win) => (WIN ? win : MAC ? mac : mac);
const ok = m => console.log('  OK   ' + m);
const bad = (m, cmd) => { console.log('  ЗБІЙ ' + m); if (cmd) console.log('       встанови так:  ' + cmd); problems.push(m); };
const run = (cmd, args, o = {}) => spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', shell: WIN && o.shell !== false, ...o });

console.log('== Перевірка програм ==');
// Node
const nodeMajor = +process.versions.node.split('.')[0];
if (nodeMajor >= 20) ok('Node ' + process.versions.node);
else bad('Node ' + process.versions.node + ' (потрібно 20 або новіший)', hint('brew install node@20', 'winget install OpenJS.NodeJS.LTS'));

// Python >= 3.9
let py = null;
for (const c of [['python3'], ['python'], ['py', '-3']]) {
  const r = spawnSync(c[0], [...c.slice(1), '-c', 'import sys;print("%d.%d.%d"%sys.version_info[:3])'], { encoding: 'utf8' });
  if (r.status === 0) { const v = r.stdout.trim().split('.').map(Number); if (v[0] === 3 && v[1] >= 9) { py = { cmd: c, ver: r.stdout.trim() }; break; } }
}
if (py) ok('Python ' + py.ver + ' (' + py.cmd.join(' ') + ')');
else bad('Python 3.9+ не знайдено', hint('brew install python@3.12', 'winget install Python.Python.3.12'));

// ffmpeg
const fv = ffVersion();
if (!fv) bad('ffmpeg не знайдено', hint('brew install ffmpeg', 'winget install Gyan.FFmpeg'));
else if (!/^7\./.test(fv)) console.log('  УВАГА ffmpeg ' + fv + ' (рекомендовано 7.x — інакше картинка/звук можуть трохи відрізнятись)'), ok('ffmpeg ' + fv + ' знайдено');
else ok('ffmpeg ' + fv);

if (problems.length) {
  console.log('\nСПОЧАТКУ встанови відсутні програми (команди вище), закрий і відкрий термінал, запусти знову: npm run setup');
  process.exit(1);
}

console.log('\n== Бібліотеки проєкту ==');
if (!fs.existsSync(path.join(ROOT, 'node_modules', 'puppeteer'))) {
  console.log('  npm ci ...');
  const r = run('npm', ['ci'], { stdio: 'inherit' });
  if (r.status !== 0) { console.log('ЗБІЙ: npm ci не вдалось'); process.exit(1); }
} else ok('node_modules є');

console.log('\n== Браузер (Chrome, закріплена версія) ==');
{
  const r = run('npx', ['puppeteer', 'browsers', 'install', 'chrome'], { stdio: 'inherit' });
  if (r.status !== 0) { console.log('ЗБІЙ: не вдалось завантажити Chrome (перевір інтернет)'); process.exit(1); }
}

console.log('\n== Python-середовище (.venv) ==');
const venv = path.join(ROOT, '.venv');
const vpy = path.join(venv, WIN ? 'Scripts' : 'bin', WIN ? 'python.exe' : 'python');
if (!fs.existsSync(vpy)) {
  const r = spawnSync(py.cmd[0], [...py.cmd.slice(1), '-m', 'venv', venv], { stdio: 'inherit' });
  if (r.status !== 0) { console.log('ЗБІЙ: не вдалось створити .venv'); process.exit(1); }
} else ok('.venv є');
{
  const r = spawnSync(vpy, ['-m', 'pip', 'install', '--disable-pip-version-check', '-r', path.join(ROOT, 'requirements.txt')], { stdio: 'inherit' });
  if (r.status !== 0) { console.log('ЗБІЙ: pip install не вдався'); process.exit(1); }
}
console.log('\nSETUP OK — тепер запусти: npm run doctor');
