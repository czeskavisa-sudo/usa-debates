/* kit/engine.js — інфраструктура сцени: каркас, камера, один таймлайн, render/live, кнопка, самоперевірка.
   Порядок у scene.html: gsap.min.js → engine.js → draw.js → fx.js → sound.js → один інлайн-скрипт сцени.
   #root із data-start / data-duration стоїть у scene.html (блок META) ПЕРЕД скриптами. Сцену не правити тут. */

/* ============ 0. каркас і базові хелпери ============ */
// імена функцій kit за файлами (2.4.0): дебатна сцена не бере предметів із draw.js / fx.js (стиль warfiles)
const _fnNames = () => new Set(Object.getOwnPropertyNames(window).filter(k => {
  try { const v = window[k]; return typeof v === 'function' && !/\[native code\]/.test(Function.prototype.toString.call(v)); } catch (e) { return false; } }));
const NS = 'http://www.w3.org/2000/svg';
const $ = id => document.getElementById(id);
const root = $('root');
const W = +root.dataset.w || 1920, H = +root.dataset.h || 1080, DUR = +root.dataset.duration;
const PART_START = +root.dataset.start || 0;   // секунда початку сцени в ролику (жива анімація й біт рахуються від неї)
if (root.dataset.title) document.title = root.dataset.title;
root.innerHTML = `<div id="camera"><div id="float"><div id="shake">
  <svg id="world">
    <defs><filter id="fgblur" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feGaussianBlur stdDeviation="7"/></filter></defs>
    <g id="scene"><g id="bgFar"></g><g id="mid"></g><g id="fg" filter="url(#fgblur)"></g></g>
  </svg>
  </div></div></div>
  <button id="start">▶ Start</button>
  <pre id="check"></pre>`;
for (const id of ['root', 'camera', 'float', 'shake']) { $(id).style.width = W + 'px'; $(id).style.height = H + 'px'; }
const world = $('world');
world.setAttribute('width', W); world.setAttribute('height', H); world.setAttribute('viewBox', `0 0 ${W} ${H}`);

function el(parent, tag, attrs = {}, style = '') {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (style) e.setAttribute('style', style);
  parent.appendChild(e); return e;
}
let SEED = 7;
const rnd = () => (SEED = (SEED * 1664525 + 1013904223) >>> 0) / 4294967296;   // єдиний рандом картинки (із зерном)
const pts = a => a.map(p => p.join(',')).join(' ');
const FILTERS = [$('fgblur')];   // render() щокадру обрізає їхню область до видимого кадру (інакше на зумі зависає)
const FONTS = ['Podkova', 'Golos Text', 'Unbounded', 'Caveat', 'Anton'];   // єдині шрифти; TX/buildWord/labelPlate звіряють font із цим списком
const _badFonts = new Set(), _fontOk = f => { if (!FONTS.includes(f)) _badFonts.add(f); return f; };
const _quiet = [];
// свідома тиша режисера: дії в [a, b] (локальні секунди) не рахуються в рядку silent самоперевірки
const quiet = (a, b) => { _quiet.push([a, b]); };

// Math.random у сцені заборонено: рахуємо виклики, ?check валить сцену (звук і картинка мусять бути відтворювані)
const _mathRandom = Math.random; let _randomCalls = 0;
Math.random = function () { _randomCalls++; return _mathRandom.call(Math); };

/* ============ 1. камера й таймлайн ============ */
const cam = $('camera');
const C = (s, cx, cy) => ({ scale: s, x: W / 2 - s * cx, y: H / 2 - s * cy });   // масштаб s, центр кадру на точці світу (cx, cy)
gsap.set(cam, { transformOrigin: '0 0', force3D: false, ...C(1, W / 2, H / 2) });
gsap.set('#shake', { x: 0, y: 0, force3D: false });

const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
window.__timelines = { main: tl };
const T = (t, v, at) => tl.to(t, v, at);
// рух камери: строго по черзі, 0,6–1,4 с
// облік подачі сторін (2.3.0): прийоми debate.js і плани камери пишуть сюди; ?check рахує рядок balance
const _beats = [], _camEv = [];
const _beat = (kind, at, x, side) => _beats.push({ kind, at: +at || 0, x: +x, side });
const _sideX = x => Math.abs(x - W / 2) <= W * .08 ? 'MID' : (x < W / 2 ? 'YES' : 'NO');
const _side = b => (typeof b === 'object' ? (b.side || _sideX(b.x)) : _sideX(b));
const CAM = (at, s, cx, cy, d = 1, ease = 'power2.inOut') => (_camEv.push({ at: +at + d / 2, s, cx }), 0) || T(cam, { ...C(s, cx, cy), duration: d, ease, force3D: false }, at);
// склейка плану: миттєва зміна камери (один кадр). check не рахує її ривком; потрібен звук (click/whoosh) як і для дії
const _cuts = [];
const CUT = (at, s, cx, cy) => { _cuts.push(at); _camEv.push({ at: +at, s, cx }); return T(cam, { ...C(s, cx, cy), duration: 1 / 60, ease: 'none', force3D: false }, at); };
// тряска удару (0,19 с)
const shake = (at, a = 10) => {
  T('#shake', { x: a, y: -a * .65, duration: .05, ease: 'power1.out', force3D: false }, at);
  T('#shake', { x: -a * .8, y: a * .55, duration: .05, force3D: false, data: 'leg' }, at + .05);   // data:'leg' — продовження, не нова подія
  T('#shake', { x: 0, y: 0, duration: .09, ease: 'power1.in', force3D: false, data: 'leg' }, at + .1);
};
// сплющення на приземленні й відскок (обгортка лише під scale, svgOrigin = точка опори)
const squash = (sel, at, sx = 1.2, sy = .75, back = .3) => {
  T(sel, { scaleX: sx, scaleY: sy, duration: .07, ease: 'power2.out' }, at);
  T(sel, { scaleX: 1, scaleY: 1, duration: back, ease: 'back.out(3)', data: 'leg' }, at + .07);
};

/* ============ 2. живе від загального часу g: парення, паралакс, live() сцени ============ */
const floatEl = $('float');
const _onRender = [];   // оновлювачі fx.js (таймер спідрану); викликаються після live()
function render() {
  const g = PART_START + tl.time();
  floatEl.style.transform = `translate(${Math.sin(g * .55) * 14}px, ${Math.cos(g * .43) * 9}px) rotate(${Math.sin(g * .31) * .35}deg)`;
  const s = gsap.getProperty(cam, 'scale'), cx = (W / 2 - gsap.getProperty(cam, 'x')) / s, cy = (H / 2 - gsap.getProperty(cam, 'y')) / s;
  const rx = cx - W / 2 / s - 70, ry = cy - H / 2 / s - 70, rw = W / s + 140, rh = H / s + 140;
  for (const f of FILTERS) { f.setAttribute('x', rx); f.setAttribute('y', ry); f.setAttribute('width', rw); f.setAttribute('height', rh); }
  const fgEl = $('fg'), bgEl = $('bgFar');
  if (fgEl) fgEl.setAttribute('transform', `translate(${-(cx - W / 2) * .35} ${-(cy - H / 2) * .35})`);
  if (bgEl) bgEl.setAttribute('transform', `translate(${(cx - W / 2) * .12} ${(cy - H / 2) * .12})`);
  if (typeof live === 'function') live(g, cx, cy, s);
  for (const f of _onRender) f(g);
}

/* ============ 3. кнопка «Старт», R — перезапуск, масштаб під вікно ============ */
const btn = $('start');
function fit() {
  const k = Math.min(innerWidth / W, innerHeight / H);
  root.style.transform = `translate(${(innerWidth - W * k) / 2}px, ${(innerHeight - H * k) / 2}px) scale(${k})`;
}
addEventListener('resize', fit); fit();
if (navigator.webdriver === true) btn.style.display = 'none';
let ac = null;
function startAll() {
  btn.style.display = 'none';
  try { if (ac) ac.close(); } catch (e) {}
  ac = new AudioContext();
  // записи з бібліотеки декодуються до запуску звуку (__preloadSounds у sound.js; зазвичай уже готово з завантаження сторінки)
  const go = () => { window.__sound(ac, ac.currentTime + .05); tl.play(0); };
  (window.__preloadSounds ? window.__preloadSounds() : Promise.resolve()).then(go, go);
}
btn.addEventListener('click', startAll);
addEventListener('keydown', e => { if (['r', 'R', 'к', 'К'].includes(e.key)) startAll(); });

/* ============ 4. після скрипту сцени: довжина = DUR, render, ?t=секунда, ?check ============ */
document.addEventListener('DOMContentLoaded', () => {
  T({}, { duration: .01 }, DUR - .01);   // довжина таймлайну рівно DUR
  tl.eventCallback('onUpdate', render);
  ['seek', 'time', 'totalTime', 'progress', 'totalProgress'].forEach(m => {
    const orig = tl[m].bind(tl);
    tl[m] = function (...a) { const r = orig(...a); if (a.length) render(); return r; };
  });
  render();
  if (window.__preloadSounds) window.__preloadSounds().catch(() => {});
  const Q = new URLSearchParams(location.search);
  if (Q.has('t')) { btn.style.display = 'none'; tl.seek(parseFloat(Q.get('t'))); }
  if (Q.has('check')) _selfCheck();
});

// кольори лише var(--токен), шрифти лише класи/список FONTS: шукаємо літерали в тексті скрипту сцени
const _CSS_NAMES = 'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.split(' ').join('|');
function _styleLeaks(src) {
  const bad = new Set();
  for (const m of src.matchAll(/(url\(\s*)?#([0-9a-fA-F]{3,8})(?![\w-])/g)) if (!m[1] && [3, 4, 6, 8].includes(m[2].length)) bad.add('#' + m[2]);
  for (const m of src.matchAll(/\b(rgba?|hsla?)\s*\(/gi)) bad.add(m[1] + '()');
  for (const m of src.matchAll(new RegExp(`(?<![\\w-])(fill|stroke|color|stop-color|flood-color|background)\\s*[:=]\\s*['"\`]?\\s*(${_CSS_NAMES})(?![\\w-])`, 'gi'))) bad.add(`${m[1]}:${m[2]}`);
  for (const m of src.matchAll(new RegExp(`setAttribute\\(\\s*['"](fill|stroke)['"]\\s*,\\s*['"](${_CSS_NAMES})['"]`, 'gi'))) bad.add(`${m[1]}:${m[2]}`);
  const fonts = /font-?family|fontFamily/i.test(src);
  return { colors: [...bad], fonts };
}

async function _selfCheck() {
  btn.style.display = 'none';
  const out = [], map = new Map(), anon = new Map(), errs = [];
  const keyOf = e => e.id || ((e.getAttribute && e.getAttribute('class')) || e.tagName || 'obj') + '#' + (anon.has(e) ? anon.get(e) : (anon.set(e, anon.size), anon.size - 1));
  const skip = new Set(['duration', 'ease', 'repeat', 'yoyo', 'delay', 'svgOrigin', 'transformOrigin', 'force3D', 'overwrite', 'immediateRender', 'repeatDelay', 'stagger', 'data']);
  const tw = tl.getChildren(false, true, false);
  tw.forEach(t => {
    const st = t.startTime(), en = st + t.totalDuration(), props = [];
    if (t.vars.runBackwards || t.vars.startAt) errs.push(`FROM/FROMTO заборонено: ${t.targets().map(keyOf).join(',')} @ ${st.toFixed(2)}`);
    if (en > DUR + 1e-3) errs.push(`ЗА МЕЖЕЮ ${DUR} с: ${t.targets().map(keyOf).join(',')} ${st.toFixed(2)}–${en.toFixed(2)}`);
    Object.keys(t.vars).forEach(k => {
      if (skip.has(k)) return;
      if (k === 'scale') props.push('scaleX', 'scaleY');
      else if (k === 'attr') Object.keys(t.vars.attr).forEach(a => props.push('attr.' + a));
      else props.push(k);
    });
    t.targets().forEach(e => {
      if (e.id === 'float' || e.id === 'fg' || e.id === 'bgFar') errs.push(`#${e.id} веде render(), його не можна анімувати @ ${st.toFixed(2)}`);
      props.forEach(p => { const key = keyOf(e) + '.' + p; if (!map.has(key)) map.set(key, []); map.get(key).push([st, en]); });
    });
  });
  let n = 0;
  map.forEach((iv, key) => {
    iv.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < iv.length; i++) if (iv[i][0] < iv[i - 1][1] - 1e-6) { n++; out.push(`OVERLAP ${key}: ${iv[i - 1][0].toFixed(2)}-${iv[i - 1][1].toFixed(2)} vs ${iv[i][0].toFixed(2)}-${iv[i][1].toFixed(2)}`); }
  });
  let maxv = 0, atT = 0; const dt = 1 / 30, LIM = W * .08;
  const camAt = t => { tl.seek(t); return [gsap.getProperty(cam, 'x'), gsap.getProperty(cam, 'y'), gsap.getProperty(cam, 'scale')]; };
  let prev = camAt(0);
  for (let t = dt; t <= DUR + 1e-4; t += dt) {
    const cur = camAt(t);
    if (_cuts.some(c => c < t + 1e-4 && c + 1 / 60 > t - dt - 1e-4)) { prev = cur; continue; }   // склейка CUT()
    for (const [sx, sy] of [[0, 0], [W, 0], [0, H], [W, H], [W / 2, H / 2]]) {
      const px = (sx - prev[0]) / prev[2], py = (sy - prev[1]) / prev[2];
      const v = Math.hypot(cur[0] + cur[2] * px - sx, cur[1] + cur[2] * py - sy);
      if (v > maxv) { maxv = v; atT = t; }
    }
    prev = cur;
  }
  tl.seek(0);
  // звук: записи бібліотеки (sfx) мають бути в sounds/index.json; потім розкладаємо sound() у німий OfflineAudioContext заради журналу
  let log = [];
  try {
    const pre = window.__preloadSounds ? await window.__preloadSounds() : { missing: [], failed: [] };
    if (pre.missing.length) errs.push(`sfx: немає в sounds/index.json: ${pre.missing.join(', ')}`);
    if (pre.failed.length) errs.push(`sfx: файл не читається: ${pre.failed.join(', ')}`);
    window.__sound(new OfflineAudioContext(2, Math.max(1, Math.round(48000 * DUR)), 48000), 0); log = window.__soundLog || [];
  } catch (e) { errs.push(`ЗВУК: помилка в sound(): ${e.message}`); }
  const cnt = new Map(); log.forEach(s => cnt.set(s.name, (cnt.get(s.name) || 0) + 1));
  const top = [...cnt].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${k}×${v}`).join(', ');
  // Math.random: і виклик під час побудови/звуку, і будь-яка згадка в тексті скрипту сцени (гілки, що не виконались)
  const src = [...document.querySelectorAll('script:not([src])')].map(s => s.textContent.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')).join('\n');
  if (_randomCalls || /Math\s*\.\s*random/.test(src)) errs.push(`Math.random заборонено (викликів: ${_randomCalls}) — бери rnd()/rr() для картинки, r() для звуку`);
  const leak = _styleLeaks(src);
  if (leak.colors.length) errs.push(`свої кольори заборонені (лише var(--токен)): ${leak.colors.join(', ')}`);
  if (leak.fonts) errs.push('font-family у сцені заборонено — шрифт лише класом .t-* або параметром font із kit');
  if (_badFonts.size) errs.push(`шрифт не з kit: ${[..._badFonts].join(', ')} (дозволені: ${FONTS.join(', ')})`);
  // власні копії функцій kit у сцені заборонені: функція з тим самим імʼям тихо підмінила б малювання всіх, хто її кличе
  if (typeof debateStage === 'function' && window._fnForeign) {
    const used = [...window._fnForeign].filter(k => new RegExp('(^|[^\\w.$])' + k + '\\s*\\(').test(src));
    if (used.length) errs.push(`предмети warfiles у дебатній сцені: ${used.join(', ')}() — бери дебатні з debate.js (dStamp, dIdCard, dLock, dLens, dPhone, dPlate); бракує предмета — у kit окремою задачею`);
  }
  if (window._kitFns) window._kitFns.forEach((f, k) => { if (window[k] !== f) errs.push(`kit-функцію ${k}() перевизначено в сцені — назви свою інакше або додай у kit`); });
  // дії без звуку: старти твінів у межах 0,25 с — одна дія (продовження kit-хелперів не рахуються); дія «озвучена»,
  // якщо будь-який звук журналу стартує від −0,12 до +0,10 с від неї; інтервали quiet(a, b) пропускаються
  const starts = tw.filter(t => t.data !== 'leg' && t.targets().some(e => e && e.nodeType === 1)).map(t => t.startTime()).sort((a, b) => a - b);
  const acts = []; for (const s of starts) { const c = acts[acts.length - 1]; if (c && s - c.last <= .25 + 1e-6) c.last = s; else acts.push({ t: s, last: s }); }
  const sTimes = log.map(s => s.t);
  const silent = acts.map(c => c.t).filter(t => !_quiet.some(([a, b]) => t >= a - 1e-6 && t <= b + 1e-6) && !sTimes.some(x => x >= t - .12 - 1e-6 && x <= t + .10 + 1e-6));
  const durOk = Math.abs(tl.duration() - DUR) < .02, camOk = maxv <= LIM, chars = document.documentElement.outerHTML.length;
  const ok = !n && !errs.length && durOk && camOk && chars < 1e6;
  // balance: слова-удари, картки, бульбашки, реакції залу й секунди крупних планів (зум ≥ 1.35) по сторонах
  const bal = { YES: { slam: 0, card: 0, bubble: 0, crowd: 0, close: 0 }, NO: { slam: 0, card: 0, bubble: 0, crowd: 0, close: 0 }, MID: { slam: 0, card: 0, bubble: 0, crowd: 0, close: 0 } };
  _beats.forEach(b => bal[_side(b)][b.kind]++);
  const cev = _camEv.slice().sort((a, b) => a.at - b.at);
  cev.forEach((c, i) => { if (c.s >= 1.35) bal[_side(c.cx)].close += Math.max(0, Math.min(DUR, i + 1 < cev.length ? cev[i + 1].at : DUR) - Math.max(0, c.at)); });
  // реакція залу належить тій стороні, чий прийом був останнім за ≤ 1.5 с до неї
  log.filter(e => /^(crowdOoh|crowdGasp|applause)$/.test(e.name) || /^crowd_/.test(e.name)).forEach(e => {
    const prev = _beats.filter(b => b.at <= e.t + .2 && b.at >= e.t - 1.5).sort((a, b) => b.at - a.at)[0];
    bal[prev ? _side(prev) : 'MID'].crowd++;
  });
  const bl = k => `${k} slam ${bal[k].slam} card ${bal[k].card} bubble ${bal[k].bubble} crowd ${bal[k].crowd} close ${bal[k].close.toFixed(1)}s`;
  errs.push(`balance: ${bl('YES')} | ${bl('NO')} | ${bl('MID')}`);
  out.unshift(`${ok ? 'CHECK OK' : 'CHECK FAIL'}`,
              `tweens: ${tw.length} | overlaps: ${n} | tl.duration: ${tl.duration().toFixed(3)} | data-duration: ${DUR}${durOk ? '' : '  ← НЕ ЗБІГАЄТЬСЯ'}`,
              `camera max shift per 1/30 s: ${maxv.toFixed(1)} px at ${atT.toFixed(2)} s (limit ${LIM.toFixed(1)})${camOk ? '' : '  ← ЗАШВИДКО'}`,
              `file chars: ${chars}`,
              `sounds: ${log.length} | unique: ${cnt.size} | top: ${top}`,
              silent.length ? `silent: ${silent.length} | ${silent.map(t => t.toFixed(2)).join(', ')}` : 'silent: 0', ...errs);
  const pre = $('check'); pre.textContent = out.join('\n'); pre.style.display = 'block';
}
window._fnE = _fnNames();
