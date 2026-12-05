// Запускає python-інструмент студії з її власного оточення (.venv), однаково на macOS і Windows.
//   node tools/py.js gate.py <slug> timeline      (або: npm run gate -- <slug> timeline)
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const venv = process.platform === 'win32' ? path.join(ROOT, '.venv', 'Scripts', 'python.exe') : path.join(ROOT, '.venv', 'bin', 'python');
if (!fs.existsSync(venv)) { console.error('немає .venv — спершу: npm run setup'); process.exit(1); }
const [script, ...args] = process.argv.slice(2);
if (!script) { console.error('використання: node tools/py.js <інструмент.py> [аргументи]'); process.exit(1); }
const r = spawnSync(venv, [path.join(__dirname, script), ...args], { stdio: 'inherit', cwd: __dirname, env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' } });
process.exit(r.status === null ? 1 : r.status);
