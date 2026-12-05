// Перегляд сцени в браузері зі звуком: маленький http-сервер над коренем репозиторію (з file:// браузер не дає
// сцені прочитати записи з sounds/). Лише на цьому компʼютері (127.0.0.1). Зупинити — Ctrl+C.
//   npm run preview -- videos/<slug>/scenes/<NN>/scene.html      друкує адресу; відкрий її й натисни «Start» (R — заново)
//   npm run preview                                              сервер без конкретної сцени
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' };
const scene = process.argv[2] ? path.resolve(process.argv[2]) : null;
if (scene && !fs.existsSync(scene)) { console.error('немає файлу:', process.argv[2]); process.exit(1); }
if (scene && !scene.startsWith(ROOT + path.sep)) { console.error('сцена має лежати всередині репозиторію'); process.exit(1); }

const server = http.createServer((req, res) => {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); return res.end(); }
  const file = path.join(ROOT, path.normalize(rel));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('немає: ' + rel); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
});
let port = +process.env.PREVIEW_PORT || 8765;
server.on('error', e => { if (e.code === 'EADDRINUSE' && port < 8800) server.listen(++port, '127.0.0.1'); else { console.error(e.message); process.exit(1); } });
server.on('listening', () => {
  const url = `http://127.0.0.1:${port}/` + (scene ? path.relative(ROOT, scene).split(path.sep).map(encodeURIComponent).join('/') : '');
  console.log(`перегляд: ${url}\n(додай ?check — самоперевірка, ?t=секунда — кадр; Ctrl+C — зупинити)`);
});
server.listen(port, '127.0.0.1');
