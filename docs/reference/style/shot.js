// node shot.js — знімки стиль-кадру (16:9 і 9:16) у PNG поруч
const puppeteer = require('../../../node_modules/puppeteer');
const path = require('path'); const { pathToFileURL } = require('url');
(async () => {
  const b = await puppeteer.launch({ headless: true }); const p = await b.newPage();
  for (const [q, w, h, n] of [['', 1920, 1080, 'styleframe_16x9.png'], ['?v=1', 1080, 1920, 'styleframe_9x16.png']]) {
    await p.setViewport({ width: w, height: h });
    await p.goto(pathToFileURL(path.join(__dirname, 'styleframe.html')).href + q);
    await p.screenshot({ path: path.join(__dirname, n) });
  }
  await b.close();
})();
