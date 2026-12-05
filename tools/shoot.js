// Знімок HTML-сторінки в картинку (обкладинки). Той самий браузер, що й для рендеру.
//   node tools/shoot.js <page.html[?v=1]> <out.jpg> [ширина висота]      типово 1280×720
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
require('./lib/common');
const puppeteer = require('puppeteer');
const [page_, out, w = 1280, h = 720] = process.argv.slice(2);
if (!page_ || !out) { console.error('використання: node tools/shoot.js <page.html[?v=1]> <out.jpg> [ширина висота]'); process.exit(1); }
(async () => {
  const [file, query] = page_.split('?');
  const browser = await puppeteer.launch({ headless: true, args: ['--hide-scrollbars'] });
  const page = await browser.newPage();
  await page.setViewport({ width: +w, height: +h, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(path.resolve(file)).href + (query ? '?' + query : ''), { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const tmp = out + '.2x.png';
  await page.screenshot({ path: tmp, type: 'png' });
  await browser.close();
  const { ffRun } = require('./lib/common');
  ffRun(['-y', '-loglevel', 'error', '-i', tmp, '-vf', `scale=${w}:${h}:flags=lanczos`, '-q:v', '2', '-map_metadata', '-1',
    '-fflags', '+bitexact', '-flags:v', '+bitexact', out]);  // без bitexact у jpg лишається мітка Lavc
  fs.unlinkSync(tmp);
  console.log('готово', out);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
