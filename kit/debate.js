/* kit/debate.js — стиль USA Debate (kit 2.0.0; 2.4.0 — повільніший темп і власні предмети): розірваний екран YES / NO, дебатери за трибунами, ведучий,
   кінетичні слова, бульбашки реакцій, картки з цифрами, позначки раундів, частинки.
   Порядок у scene.html: … fx.js → debate.js → sound.js. Кольори лише var(--d…), шрифт — Anton (FONTS).
   Анімаційні хелпери самі ставлять твіни в tl через T() і повертають секунди подій — звук ставить SOUND. */

const _dFont = s => `font-family:'Anton',Impact,sans-serif;font-weight:400;font-size:${s}px`;
const _dTxt = (p, x, y, t, size, fill, anchor = 'middle', ls = 0) => {
  const e = el(p, 'text', { x, y, 'text-anchor': anchor }, `${_dFont(size)};fill:${fill};letter-spacing:${ls}px`); e.textContent = t; return e; };
const _dHeart = 'M0 8 C-14 -2 -14 -14 -6 -14 C-2 -14 0 -10 0 -8 C0 -10 2 -14 6 -14 C14 -14 14 -2 0 8 Z';
let _dGrad = 0;
function _dLinear(a, b) {
  const defs = world.querySelector('defs'), id = 'dg' + (_dGrad++);
  const g = el(defs, 'linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 });
  el(g, 'stop', { offset: 0, 'stop-color': a }); el(g, 'stop', { offset: 1, 'stop-color': b });
  return `url(#${id})`;
}
function _dRadial(c, op) {
  const defs = world.querySelector('defs'), id = 'dg' + (_dGrad++);
  const g = el(defs, 'radialGradient', { id });
  el(g, 'stop', { offset: 0, 'stop-color': c, 'stop-opacity': op }); el(g, 'stop', { offset: 1, 'stop-color': c, 'stop-opacity': 0 });
  return `url(#${id})`;
}

/* ── сцена: розірваний поділ YES (ліво) / NO (право) ── */
// debateStage(p, {floor, tear, words, vignette}) → {floor, tearX, yes, no}
// floor — висота лінії підлоги (типово 860 у 16:9, 1500 у 9:16); tear — x розриву; words — великі напівпрозорі YES / NO.
function debateStage(p, o = {}) {
  const V = H > W, floor = o.floor ?? (V ? 1500 : 860), cx = o.tear ?? W / 2, words = o.words ?? true;
  const yes = el(p, 'g'), no = el(p, 'g');
  el(yes, 'rect', { x: -400, y: -400, width: W + 800, height: H + 800, fill: _dLinear('var(--dYes1)', 'var(--dYes2)') });
  el(yes, 'rect', { x: -400, y: floor, width: W + 800, height: H - floor + 400, fill: 'var(--dYesFloor)' });
  const tear = []; let x = 0;
  for (let y = -420; y <= H + 420; y += 18) { x = Math.max(-26, Math.min(26, x * .55 + (rnd() - .5) * 28)); tear.push([cx + x, y]); }
  const poly = (dx, j) => tear.map(([a, b]) => `${(a + dx + (rnd() - .5) * 2 * j).toFixed(1)},${b}`).join(' ') + ` ${W + 420},${H + 420} ${W + 420},-420`;
  el(p, 'polygon', { points: poly(-16, 2), fill: 'var(--dShade)', opacity: .35 });
  el(p, 'polygon', { points: poly(-9, 4), fill: 'var(--dTear)' });
  const id = 'dtear' + (_dGrad++), cp = el(world.querySelector('defs'), 'clipPath', { id });
  el(cp, 'polygon', { points: poly(0, 0) });
  el(p, 'g').appendChild(no); no.setAttribute('clip-path', `url(#${id})`);
  el(no, 'rect', { x: cx - 100, y: -400, width: W + 500, height: H + 800, fill: _dLinear('var(--dNo1)', 'var(--dNo2)') });
  el(no, 'rect', { x: cx - 100, y: floor, width: W + 500, height: H - floor + 400, fill: 'var(--dNoFloor)' });
  el(p, 'rect', { x: -400, y: floor - 4, width: W + 800, height: 9, fill: 'var(--dInk)' });
  if (words) {
    const s = V ? 300 : 420, y = V ? 1060 : 560;
    _dTxt(p, cx / 2, y, 'YES', s, 'var(--dWhite)').setAttribute('opacity', .07);
    _dTxt(p, cx + (W - cx) / 2, y, 'NO', s, 'var(--dWhite)').setAttribute('opacity', .07);
  }
  return { floor, tearX: cx, yes, no };
}

/* ── частинки: сердечка й хрестики; рух — particlesLive у live() ── */
// particles(p, {n=24, y0=0, y1=H, big=false, op=.55}) → list
function particles(p, o = {}) {
  const { n = 24, y0 = 0, y1 = H, big = false, op = .55 } = o, list = [];
  for (let i = 0; i < n; i++) {
    const g = el(p, 'g', { opacity: op }), pink = rnd() < .5;
    if (rnd() < .5) el(g, 'path', { d: _dHeart, fill: pink ? 'var(--dPink)' : 'var(--dWhite)' });
    else el(g, 'path', { d: 'M-9 -9 L9 9 M9 -9 L-9 9', fill: 'none', stroke: pink ? 'var(--dPink)' : 'var(--dWhite)', 'stroke-width': 6, 'stroke-linecap': 'round' });
    list.push({ g, x: rnd() * W, y: y0 + rnd() * (y1 - y0), s: (big ? 1.6 : .7) + rnd() * (big ? 1.2 : .8), vy: -(25 + rnd() * 50), ph: rnd() * 6.28, y0, y1 });
  }
  return list;
}
// particlesLive(list, g) — у function live(g): повільно пливуть угору й погойдуються (від загального часу g)
function particlesLive(list, g) {
  list.forEach(o => {
    const span = o.y1 - o.y0 + 100, y = o.y0 - 50 + (((o.y - o.y0 + o.vy * g) % span) + span) % span;
    o.g.setAttribute('transform', `translate(${(o.x + 18 * Math.sin(g * 1.5 + o.ph)).toFixed(1)} ${y.toFixed(1)}) rotate(${(25 * Math.sin(g * 2 + o.ph)).toFixed(1)}) scale(${o.s.toFixed(2)})`);
  });
}

/* ── обличчя: брови й рот міняються mood(), рот говорить через talkLive() ── */
const _BROWS = {
  calm:  ['M-44 -44 L-12 -40', 'M44 -44 L12 -40'],
  angry: ['M-46 -52 L-10 -36', 'M46 -52 L10 -36'],
  smug:  ['M-44 -40 L-12 -50', 'M44 -48 L12 -42'],
  shock: ['M-44 -58 L-12 -62', 'M44 -58 L12 -62'],
  sad:   ['M-44 -40 L-12 -52', 'M44 -40 L12 -52'],
  laugh: ['M-44 -50 L-12 -54', 'M44 -50 L12 -54'],
};
const _MOUTH = {   // одна будова шляху для всіх: M Q Q — щоб GSAP перетікав форму
  calm:  'M-16 28 Q0 28 16 28 Q0 28 -16 28',
  angry: 'M-18 32 Q0 22 18 32 Q0 22 -18 32',
  smug:  'M-16 26 Q4 36 20 20 Q4 36 -16 26',
  shock: 'M-12 28 Q0 8 12 28 Q0 48 -12 28',
  sad:   'M-16 34 Q0 22 16 34 Q0 22 -16 34',
  laugh: 'M-22 20 Q0 26 22 20 Q0 52 -22 20',
};
function _dFace(h, o) {
  const f = { eyes: el(h, 'g') };
  el(f.eyes, 'circle', { cx: -26, cy: -14, r: 12, fill: 'var(--dWhite)' }); el(f.eyes, 'circle', { cx: 26, cy: -14, r: 12, fill: 'var(--dWhite)' });
  el(f.eyes, 'circle', { cx: -24, cy: -12, r: 5, fill: 'var(--dInk)' }); el(f.eyes, 'circle', { cx: 24, cy: -12, r: 5, fill: 'var(--dInk)' });
  if (o.glasses) {
    el(h, 'circle', { cx: -26, cy: -14, r: 21, fill: 'none', stroke: 'var(--dWhite)', 'stroke-width': 5 });
    el(h, 'circle', { cx: 26, cy: -14, r: 21, fill: 'none', stroke: 'var(--dWhite)', 'stroke-width': 5 });
    el(h, 'path', { d: 'M-5 -16 L5 -16', stroke: 'var(--dWhite)', 'stroke-width': 5 });
  }
  const m = o.mood || 'calm';
  f.browL = el(h, 'path', { d: _BROWS[m][0], stroke: 'var(--dWhite)', 'stroke-width': 7, 'stroke-linecap': 'round', fill: 'none' });
  f.browR = el(h, 'path', { d: _BROWS[m][1], stroke: 'var(--dWhite)', 'stroke-width': 7, 'stroke-linecap': 'round', fill: 'none' });
  f.mouth = el(h, 'path', { d: _MOUTH[m], fill: 'var(--dPink)', stroke: 'var(--dWhite)', 'stroke-width': 6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  f.talk = el(h, 'ellipse', { cx: 0, cy: 30, rx: 20, ry: 0, fill: 'var(--dPink)', stroke: 'var(--dWhite)', 'stroke-width': 5 });
  f.waves = el(h, 'g', { opacity: 0, transform: o.flip ? 'scale(-1 1)' : '' });
  for (let i = 0; i < 3; i++)
    el(f.waves, 'path', { d: `M${118 + i * 26} ${-20 - i * 4} q 16 ${30 + i * 8} 0 ${60 + i * 16}`, fill: 'none', stroke: 'var(--dWhite)', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 1 - i * .25 });
  return f;
}

/* ── дебатер за трибуною (0,0 — низ трибуни по центру) ── */
// debater(p, x, y, s, {side:'YES'|'NO', persona:'glasses'|'bun', mood, pose:'down'|'raise'|'point', label, flip})
//   persona типово: YES → glasses, NO → bun (постійні герої каналу). flip — дивиться ліворуч (типово для NO).
//   → {g, head, face:{browL, browR, mouth, talk, waves, eyes}, arm, hand, glow, side}
// рухома рука — з боку суперника (+x у власних координатах; flip дзеркалить), тож 'point' завжди на опонента
const _POSE = { down: ['M118 -280 Q150 -200 120 -150', 118, -146], raise: ['M118 -280 Q200 -330 210 -420', 212, -430],
                point: ['M118 -280 Q210 -300 290 -330', 296, -332] };
function debater(p, x, y, s = 1, o = {}) {
  const side = o.side || 'YES', persona = o.persona || (side === 'YES' ? 'glasses' : 'bun'), flip = o.flip ?? side === 'NO';
  const g = el(p, 'g', { transform: `translate(${x} ${y}) scale(${s})` });
  const glow = el(g, 'ellipse', { cx: 0, cy: 4, rx: 300, ry: 46, fill: _dRadial('var(--dPink)', .55), opacity: 0 });
  el(g, 'ellipse', { cx: 0, cy: 6, rx: 150, ry: 16, fill: 'var(--dInk)', opacity: .35 });
  const body = el(g, 'g', { transform: flip ? 'scale(-1 1)' : '' });
  el(body, 'path', { d: 'M-95 -330 Q-120 -330 -128 -260 L-140 -120 L140 -120 L128 -260 Q120 -330 95 -330 Z', fill: 'var(--dInk)' });
  el(body, 'path', { d: 'M-30 -332 L0 -290 L30 -332 Z', fill: 'var(--dWhite)' });
  if (persona === 'glasses') el(body, 'path', { d: 'M-10 -310 L10 -310 L14 -262 L0 -244 L-14 -262 Z', fill: 'var(--dPink)' });
  else el(body, 'circle', { cx: 52, cy: -290, r: 10, fill: 'var(--dPink)' });
  const pose = _POSE[o.pose || 'down'];
  const arm = el(body, 'path', { d: pose[0], fill: 'none', stroke: 'var(--dInk)', 'stroke-width': 40, 'stroke-linecap': 'round' });
  const hand = el(body, 'circle', { cx: pose[1], cy: pose[2], r: 26, fill: 'var(--dInk)' });
  el(body, 'path', { d: 'M-118 -280 Q-150 -200 -120 -150', fill: 'none', stroke: 'var(--dInk)', 'stroke-width': 40, 'stroke-linecap': 'round' });
  const head = el(el(body, 'g', { transform: 'translate(0 -328)' }), 'g');   // нуль голови — шия (для recoil)
  const hc = el(head, 'g', { transform: 'translate(0 -92)' });
  if (persona === 'bun') el(hc, 'circle', { cx: 0, cy: -92, r: 34, fill: 'var(--dInk)' });
  el(hc, 'circle', { cx: 0, cy: 0, r: 92, fill: 'var(--dInk)' });
  const face = _dFace(hc, { glasses: persona === 'glasses', mood: o.mood, flip });
  el(body, 'path', { d: 'M60 -200 Q60 -260 20 -290', fill: 'none', stroke: 'var(--dInk)', 'stroke-width': 8 });
  el(body, 'ellipse', { cx: 18, cy: -294, rx: 12, ry: 16, fill: 'var(--dPink)' });
  el(g, 'path', { d: 'M-170 -180 L170 -180 L150 0 L-150 0 Z', fill: 'var(--dInk)' });
  el(g, 'rect', { x: -180, y: -200, width: 360, height: 30, fill: 'var(--dInk)' });
  el(g, 'rect', { x: -150, y: -150, width: 300, height: 96, fill: side === 'YES' ? 'var(--dYes1)' : 'var(--dNo1)' });
  _dTxt(g, 0, -68, o.label || side, 82, 'var(--dWhite)');
  return { g, head, face, arm, hand, glow, side, flip };
}

/* ── ведучий за низьким пультом ── */
// moderator(p, x, y, s, {mood}) → {g, head, face, glow}
function moderator(p, x, y, s = 1, o = {}) {
  const g = el(p, 'g', { transform: `translate(${x} ${y}) scale(${s})` });
  const glow = el(g, 'ellipse', { cx: 0, cy: -10, rx: 260, ry: 40, fill: _dRadial('var(--dPink)', .45), opacity: 0 });
  el(g, 'path', { d: 'M-80 -250 Q-100 -250 -108 -190 L-116 -90 L116 -90 L108 -190 Q100 -250 80 -250 Z', fill: 'var(--dInk)' });
  el(g, 'path', { d: 'M-22 -250 L0 -236 L22 -250 L22 -226 L0 -240 L-22 -226 Z', fill: 'var(--dPink)' });
  const head = el(el(g, 'g', { transform: 'translate(0 -246) scale(.8)' }), 'g');
  const hc = el(head, 'g', { transform: 'translate(0 -92)' });
  el(hc, 'circle', { cx: 0, cy: 0, r: 92, fill: 'var(--dInk)' });
  const face = _dFace(hc, { mood: o.mood });
  el(hc, 'path', { d: 'M-96 -10 Q-100 -110 0 -112 Q100 -110 96 -10', fill: 'none', stroke: 'var(--dWhite)', 'stroke-width': 8 });
  el(hc, 'rect', { x: -110, y: -22, width: 24, height: 40, rx: 8, fill: 'var(--dWhite)' });
  el(hc, 'path', { d: 'M-98 18 Q-90 60 -40 58', fill: 'none', stroke: 'var(--dWhite)', 'stroke-width': 5 });
  el(g, 'rect', { x: 92, y: -200, width: 56, height: 74, rx: 4, fill: 'var(--dWhite)', transform: 'rotate(12 120 -160)' });
  el(g, 'rect', { x: -170, y: -110, width: 340, height: 110, fill: 'var(--dInk)' });
  el(g, 'rect', { x: -170, y: -110, width: 340, height: 14, fill: 'var(--dPink)' });
  _dTxt(g, 0, -30, 'MODERATOR', 46, 'var(--dWhite)', 'middle', 4);
  return { g, head, face, glow };
}

/* ── емоції, жести, говоріння ── */
// mood(who, at, m, d=.3) — брови й рот перетікають у calm|angry|smug|shock|sad|laugh → {at, end}
function mood(who, at, m, d = .3) {
  T(who.face.browL, { attr: { d: _BROWS[m][0] }, duration: d, ease: 'power2.out' }, at);
  T(who.face.browR, { attr: { d: _BROWS[m][1] }, duration: d, ease: 'power2.out', data: 'leg' }, at);
  T(who.face.mouth, { attr: { d: _MOUTH[m] }, duration: d, ease: 'power2.out', data: 'leg' }, at);
  return { at, end: at + d };
}
// gesture(who, at, pose='raise'|'point'|'down', d=.45) — рука дебатера → {at, end}
function gesture(who, at, pose, d = .45) {
  const q = _POSE[pose];
  T(who.arm, { attr: { d: q[0] }, duration: d, ease: 'back.out(2)' }, at);
  T(who.hand, { attr: { cx: q[1], cy: q[2] }, duration: d, ease: 'back.out(2)', data: 'leg' }, at);
  return { at, end: at + d };
}
// recoil(who, at, a=6) — відсахнутися й повернутися (голова) → {at, end}
function recoil(who, at, a = 6) {
  gsap.set(who.head, { transformOrigin: '50% 100%' });
  T(who.head, { rotation: a, y: -14, duration: .15, ease: 'power2.out' }, at);
  T(who.head, { rotation: 0, y: 0, duration: .7, ease: 'elastic.out(1, .5)', data: 'leg' }, at + .15);
  return { at, end: at + .85 };
}
// talkLive(who, g, spans) — у function live(g): рот, звукові хвилі й світло під трибуною, поки репліка звучить.
//   spans — [[старт, кінець], …] у ЗАГАЛЬНИХ секундах ролика з voice/turns.json для цієї ролі.
function talkLive(who, g, spans) {
  const on = spans.some(([a, b]) => g >= a && g <= b);
  const open = on ? 4 + 14 * Math.abs(Math.sin(g * 17)) * (.55 + .45 * Math.abs(Math.sin(g * 5.3))) : 0;
  who.face.talk.setAttribute('ry', open.toFixed(1));
  who.face.mouth.setAttribute('opacity', on ? 0 : 1);
  who.face.waves.setAttribute('opacity', on ? (.55 + .45 * Math.abs(Math.sin(g * 9))).toFixed(2) : 0);
  who.glow.setAttribute('opacity', on ? 1 : 0);
}

/* ── кінетичне слово: літери падають і плющаться; білий + рожевий шар + чорна тінь ── */
// slamWord(p, text, at, {x, y, size=200, rot=0, step=.08, from='top'|'left'|'right', maxW=W*.9, shake=14})
//   → {g, letters, hits:[t…], end, echo(at), underline(at), out(at)}
//   step — інтервал між літерами; .25+ — «топіт» по літері (тоді кожна літера своя дія для звуку).
function slamWord(p, text, at, o = {}) {
  const { x = W / 2, y = H * .36, size = 200, rot = 0, step = .08, from = 'top', maxW = W * .9, shake: sh = 14 } = o;
  _beat('slam', at, x, o.side);
  _fontOk('Anton');
  const g = el(p, 'g', { transform: `translate(${x} ${y}) rotate(${rot})` }), word = el(g, 'g');   // нуль — середина базової лінії
  const m = el(word, 'text', {}, _dFont(size)); m.textContent = text;
  const adv = [...text].map((_, i) => m.getSubStringLength(i, 1)); word.removeChild(m);
  const tot = adv.reduce((a, b) => a + b, 0), k = tot > maxW ? maxW / tot : 1, fs = size * k;
  const ulw = el(word, 'g', { transform: `translate(${-tot * k / 2} ${fs * .14})` });
  const ul = el(ulw, 'rect', { x: 0, y: 0, width: tot * k, height: Math.max(12, fs * .07), fill: 'var(--dPink)' });
  gsap.set(ul, { scaleX: 0 });
  const echo = [0, 1, 2].map(i => { const w = el(word, 'g', { transform: `translate(0 ${-fs * .35})` });
    const e = _dTxt(el(w, 'g'), 0, fs * .35, text, fs, 'none'); e.setAttribute('stroke', i % 2 ? 'var(--dWhite)' : 'var(--dPink)');
    e.setAttribute('stroke-width', 6); const eg = e.parentNode; gsap.set(eg, { opacity: 0, transformOrigin: '50% 50%' }); return eg; });
  let cx = -tot * k / 2; const letters = [], hits = [];
  [...text].forEach((ch, i) => {
    const lx = cx + adv[i] * k / 2; cx += adv[i] * k;
    if (ch === ' ') return;
    const L = el(el(word, 'g', { transform: `translate(${lx} 0)` }), 'g');   // нуль літери — середина її низу
    [[20, 'var(--dInk)'], [10, 'var(--dPink)'], [0, 'var(--dWhite)']].forEach(([d, f]) => _dTxt(L, d * k, d * k, ch, fs, f));
    // літера чекає за кадром (без прозорості — так її анімації не накладаються)
    const dx = from === 'left' ? -W * 1.4 : from === 'right' ? W * 1.4 : 0, dy = from === 'top' ? -H * 1.3 : -H * .15;
    gsap.set(L, { x: dx, y: dy, rotation: (rnd() - .5) * 50, transformOrigin: '50% 100%' });   // сплющується від низу
    const hit = at + letters.length * step;
    T(L, { x: 0, y: 0, rotation: 0, duration: .32, ease: 'power3.in', data: 'leg' }, hit - .32);
    T(L, { scaleX: 1.14, scaleY: .78, duration: .1, ease: 'power2.out', data: 'leg' }, hit);
    T(L, { scaleX: 1, scaleY: 1, duration: .45, ease: 'back.out(2.2)', data: 'leg' }, hit + .1);
    letters.push(L); hits.push(hit);
  });
  if (sh) shake(hits[hits.length - 1], sh);
  const end = hits[hits.length - 1] + .55;
  return {
    g, letters, hits, end,
    // echo(at) — три контурні копії розходяться й тануть (.8 с)
    echo: t => { echo.forEach((e, i) => { T(e, { opacity: .7, duration: .01 }, t + i * .18); T(e, { scale: 1.6, opacity: 0, duration: 1.1, ease: 'power2.out', data: 'leg' }, t + i * .18 + .01); }); return { at: t, end: t + 1.17 }; },
    // underline(at) — рожева смуга під словом (.3 с)
    underline: t => { T(ul, { scaleX: 1, duration: .45, ease: 'power3.out' }, t); return { at: t, end: t + .45 }; },
    // out(at) — слово зменшується й зникає (.25 с)
    out: t => { gsap.set(word, { transformOrigin: '50% 50%' }); T(word, { scale: .6, opacity: 0, duration: .4, ease: 'power2.in' }, t); return { at: t, end: t + .4 }; },
  };
}

/* ── бульбашка реакції ── */
// bubble(p, x, y, text, at, {icon:'x'|'heart'|'check', s=1, rot, drift=-40, out}) → {at, end}
//   вискакує з .3 с пружиною, повільно пливе вгору до out (або до кінця сцени) і зникає.
function bubble(p, x, y, text, at, o = {}) {
  const { icon = 'x', s = 1, rot = (rnd() - .5) * 10, drift = -40, out = DUR - .3 } = o;
  _beat('bubble', at, x, o.side);
  const g = el(p, 'g', { transform: `translate(${x} ${y})` }), b = el(g, 'g');
  const w = 70 + text.length * 21;
  el(b, 'path', { d: `M-10 -30 H${w} a30 30 0 0 1 0 60 H20 l-22 18 l4 -18 H-10 a30 30 0 0 1 0 -60 Z`, fill: 'var(--dWhite)', stroke: 'var(--dInk)', 'stroke-width': 4 });
  el(b, 'circle', { cx: 14, cy: 0, r: 17, fill: 'var(--dPink)' });
  if (icon === 'x') el(b, 'path', { d: 'M7 -7 L21 7 M21 -7 L7 7', stroke: 'var(--dWhite)', 'stroke-width': 5, 'stroke-linecap': 'round' });
  else if (icon === 'check') el(b, 'path', { d: 'M6 0 L12 7 L23 -7', fill: 'none', stroke: 'var(--dWhite)', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  else el(b, 'path', { d: 'M14 8 C0 -2 0 -14 8 -14 C12 -14 14 -10 14 -8 C14 -10 16 -14 20 -14 C28 -14 28 -2 14 8 Z', fill: 'var(--dWhite)' });
  _dTxt(b, 44, 13, text, 34, 'var(--dInk)', 'start');
  gsap.set(b, { scale: 0, rotation: rot, transformOrigin: '50% 50%' });
  T(b, { scale: s, duration: .45, ease: 'back.out(2)' }, at);
  if (out > at + .6) {
    T(b, { y: drift, duration: out - at - .45, ease: 'none', data: 'leg' }, at + .45);
    T(b, { opacity: 0, duration: .3, data: 'leg' }, out);
  }
  return { at, end: Math.min(out + .3, DUR) };
}

/* ── картка з цифрою (джерело зверху на рожевій смузі) ── */
// statCard(p, x, y, big, small, source, at, {s=1, out}) → {at, land, end}; (x, y) — лівий верхній кут картки
function statCard(p, x, y, big, small, source, at, o = {}) {
  const { s = 1, out } = o;
  _beat('card', at, x + 150 * s, o.side);
  const g = el(p, 'g', { transform: `translate(${x + 150 * s} ${y + 95 * s}) scale(${s})` }), c = el(g, 'g');   // нуль — центр картки
  const cc = el(c, 'g', { transform: 'translate(-150 -95)' }), c0 = c;
  { const c = cc;
  el(c, 'rect', { x: 12, y: 12, width: 300, height: 190, rx: 14, fill: 'var(--dInk)' });
  el(c, 'rect', { width: 300, height: 190, rx: 14, fill: 'var(--dWhite)' });
  el(c, 'path', { d: 'M0 36 V14 Q0 0 14 0 H286 Q300 0 300 14 V36 Z', fill: 'var(--dPink)' });
  _dTxt(c, 150, 27, source.toUpperCase(), 26, 'var(--dWhite)', 'middle', 2);
  _dTxt(c, 150, 130, big, 96, 'var(--dInk)');
  _dTxt(c, 150, 172, small, 28, 'var(--dInk)'); }
  gsap.set(c0, { scale: 0, rotation: -8, transformOrigin: '50% 50%' });
  T(c0, { scale: 1, rotation: 0, duration: .5, ease: 'back.out(1.7)' }, at);
  if (out) T(c0, { scale: 0, duration: .3, ease: 'power2.in', data: 'leg' }, out);
  return { at, land: at + .5, end: out ? out + .3 : at + .5 };
}

/* ── позначка етапу: ROUND 1, CROSSFIRE, CLOSING… — рожева стрічка, гупає штампом ── */
// roundTag(p, x, y, text, at, {out, size=52}) → {at, hit, end}
function roundTag(p, x, y, text, at, o = {}) {
  const { out, size = 52 } = o;
  const g = el(p, 'g', { transform: `translate(${x} ${y}) rotate(-3)` }), c = el(g, 'g');
  const w = text.length * size * .52 + 70;
  el(c, 'rect', { x: -w / 2 + 8, y: -size * .85 + 8, width: w, height: size * 1.25, fill: 'var(--dInk)' });
  el(c, 'rect', { x: -w / 2, y: -size * .85, width: w, height: size * 1.25, fill: 'var(--dPink)' });
  _dTxt(c, 0, size * .25, text, size, 'var(--dWhite)', 'middle', 2);
  gsap.set(c, { scale: 2.2, opacity: 0, transformOrigin: '50% 50%' });
  T(c, { opacity: 1, duration: .01 }, at - .23);
  T(c, { scale: 1, duration: .22, ease: 'power3.in', data: 'leg' }, at - .22);
  if (out) T(c, { opacity: 0, duration: .3, data: 'leg' }, out);
  return { at: at - .23, hit: at, end: out ? out + .3 : at };
}

/* ── банер теми дебатів згори ── */
// motionBanner(p, x, y, text, {size=54, at}) → {g, at, end}; без at — уже на місці з кадру 0, з at — виїжджає згори (.35 с)
function motionBanner(p, x, y, text, o = {}) {
  const { size = 54, at } = o;
  const g = el(p, 'g', { transform: `translate(${x} ${y})` }), c = el(g, 'g');
  const w = text.length * size * .48 + 80, h = size * 1.35;
  el(c, 'rect', { x: -w / 2 + 10, y: 10, width: w, height: h, fill: 'var(--dInk)' });
  el(c, 'rect', { x: -w / 2, y: 0, width: w, height: h, fill: 'var(--dWhite)' });
  el(c, 'rect', { x: -w / 2, y: h - 12, width: w, height: 12, fill: 'var(--dPink)' });
  _dTxt(c, 0, size * 1.05, text, size, 'var(--dInk)');
  if (at != null) { gsap.set(c, { y: -y - h - 40 }); T(c, { y: 0, duration: .5, ease: 'back.out(1.4)' }, at); return { g, at, end: at + .5 }; }
  return { g, at: 0, end: 0 };
}

/* ── віньєтка поверх усього (статична) ── */
function debateVignette(p) {
  const defs = world.querySelector('defs'), id = 'dvig' + (_dGrad++);
  const r = el(defs, 'radialGradient', { id, cx: .5, cy: .45, r: .75 });
  el(r, 'stop', { offset: .6, 'stop-color': 'var(--dVig)', 'stop-opacity': 0 }); el(r, 'stop', { offset: 1, 'stop-color': 'var(--dVig)', 'stop-opacity': .55 });
  return el(p, 'rect', { x: 0, y: 0, width: W, height: H, fill: `url(#${id})` });
}

/* ══ 2.4.0: предмети в стилі дебатів (замість warfiles-предметів із draw.js / fx.js — ті в дебатній сцені заборонені) ══
   Мова предметів: Anton, біле тіло, рожевий акцент, контур і зсунута тінь var(--dInk), як у statCard.
   Усі — (x, y) центр, s масштаб; статичні (анімує сцена через T), крім dStamp. */
const _DRAW_OK = /^(rectD|rectR|rrectD|circleD|ellD|archD|starPts|rr|_.*)$/;
window._fnForeign = new Set([...(window._fnDraw || []), ...(window._fnFx || [])].filter(k => !_DRAW_OK.test(k)));
const _dShadow = (g, x, y, w, h, rx, d = 12) => el(g, 'rect', { x: x + d, y: y + d, width: w, height: h, rx, fill: 'var(--dInk)' });

// dStamp(p, text, at, {x, y, size=96, rot=-8, side}) → {g, fall, hit, end} — рожева плашка-штамп падає й гупає
function dStamp(p, text, at, o = {}) {
  const { x = W / 2, y = H / 2, size = 96, rot = -8 } = o, k = size / 96;
  const pos = el(p, 'g', { transform: `translate(${x} ${y})` }), sc = el(pos, 'g');
  const w = text.length * size * .5 + 70 * k, h = size * 1.35;
  _dShadow(sc, -w / 2, -h / 2, w, h, 14 * k, 12 * k);
  el(sc, 'rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 14 * k, fill: 'var(--dPink)' });
  el(sc, 'rect', { x: -w / 2 + 10 * k, y: -h / 2 + 10 * k, width: w - 20 * k, height: h - 20 * k, rx: 8 * k, fill: 'none', stroke: 'var(--dWhite)', 'stroke-width': 4 * k });
  _dTxt(sc, 0, size * .36, text, size, 'var(--dWhite)', 'middle', 2 * k);
  gsap.set(sc, { scale: 2.2, opacity: 0, rotation: rot - 14, svgOrigin: '0 0' });
  T(sc, { scale: 1, opacity: 1, rotation: rot, duration: .22, ease: 'power3.in' }, at - .22);
  squash(sc, at, 1.1, .88, .4);
  return { g: pos, fall: at - .22, hit: at, end: at + .5 };
}

// dIdCard(p, x, y, s, {label='ID', tone='YES'|'NO'|null}) → {g} — картка посвідчення: силует, рядки, рожева смуга
function dIdCard(p, x, y, s = 1, o = {}) {
  const { label = 'ID' } = o;
  const g = el(p, 'g', { transform: `translate(${x} ${y}) scale(${s})` });
  _dShadow(g, -150, -95, 300, 190, 16);
  el(g, 'rect', { x: -150, y: -95, width: 300, height: 190, rx: 16, fill: 'var(--dWhite)' });
  el(g, 'path', { d: 'M-150 -45 V-79 Q-150 -95 -134 -95 H134 Q150 -95 150 -79 V-45 Z', fill: 'var(--dPink)' });
  _dTxt(g, 0, -57, label, 40, 'var(--dWhite)', 'middle', 4);
  el(g, 'rect', { x: -126, y: -30, width: 92, height: 104, rx: 10, fill: 'var(--dPaper)' });
  el(g, 'circle', { cx: -80, cy: 6, r: 22, fill: 'var(--dInk)' });
  el(g, 'path', { d: 'M-118 74 Q-118 34 -80 34 Q-42 34 -42 74 Z', fill: 'var(--dInk)' });
  [[-12, 120], [18, 96], [48, 110]].forEach(([yy, w]) => el(g, 'rect', { x: -14, y: yy - 7, width: w, height: 14, rx: 7, fill: 'var(--dInk)', opacity: .22 }));
  return { g };
}

// dLock(p, x, y, s, {open=false}) → {g, shackle} — замок: рожевий корпус, темна дужка; shackle анімується (y, rotation)
function dLock(p, x, y, s = 1, o = {}) {
  const g = el(p, 'g', { transform: `translate(${x} ${y}) scale(${s})` });
  const shackle = el(g, 'g', o.open ? { transform: 'translate(0 -22) rotate(-28 -38 -20)' } : {});
  el(shackle, 'path', { d: 'M-38 -10 V-48 A38 38 0 0 1 38 -48 V-10', fill: 'none', stroke: 'var(--dInk)', 'stroke-width': 22, 'stroke-linecap': 'round' });
  _dShadow(g, -64, -20, 128, 104, 18, 10);
  el(g, 'rect', { x: -64, y: -20, width: 128, height: 104, rx: 18, fill: 'var(--dPink)' });
  el(g, 'circle', { cx: 0, cy: 22, r: 13, fill: 'var(--dInk)' });
  el(g, 'path', { d: 'M-6 28 L6 28 L9 56 L-9 56 Z', fill: 'var(--dInk)' });
  return { g, shackle };
}

// dLens(p, x, y, s) → {g, glass} — лупа: товсте темне кільце, світле скло, рожева смуга на руків'ї; (x, y) — центр скла
function dLens(p, x, y, s = 1) {
  const g = el(p, 'g', { transform: `translate(${x} ${y}) scale(${s})` });
  el(g, 'path', { d: 'M52 52 L128 128', stroke: 'var(--dInk)', 'stroke-width': 30, 'stroke-linecap': 'round' });
  el(g, 'path', { d: 'M78 78 L96 96', stroke: 'var(--dPink)', 'stroke-width': 30 });
  const glass = el(g, 'circle', { cx: 0, cy: 0, r: 70, fill: 'var(--dWhite)', opacity: .28 });
  el(g, 'circle', { cx: 0, cy: 0, r: 70, fill: 'none', stroke: 'var(--dInk)', 'stroke-width': 16 });
  el(g, 'path', { d: 'M-40 -22 Q-34 -44 -12 -48', fill: 'none', stroke: 'var(--dWhite)', 'stroke-width': 8, 'stroke-linecap': 'round' });
  return { g, glass };
}

// dPhone(p, x, y, s, {text, sub}) → {g, screen, text} — смартфон: темний корпус, світлий екран із написом Anton
function dPhone(p, x, y, s = 1, o = {}) {
  const { text = '', sub = '' } = o;
  const g = el(p, 'g', { transform: `translate(${x} ${y}) scale(${s})` });
  _dShadow(g, -110, -210, 220, 420, 36);
  el(g, 'rect', { x: -110, y: -210, width: 220, height: 420, rx: 36, fill: 'var(--dInk)' });
  const screen = el(g, 'rect', { x: -96, y: -184, width: 192, height: 368, rx: 22, fill: 'var(--dPaper)' });
  el(g, 'rect', { x: -30, y: -200, width: 60, height: 10, rx: 5, fill: 'var(--dShade)' });
  el(g, 'rect', { x: -96, y: -184, width: 192, height: 46, rx: 22, fill: 'var(--dPink)' });
  const t = _dTxt(g, 0, 20, text, 64, 'var(--dInk)');
  if (sub) _dTxt(g, 0, 74, sub, 30, 'var(--dInk)');
  return { g, screen, text: t };
}

// dPlate(p, x, y, label, {value='?', size=56}) → {g, value} — табличка «AGE: ?»: біла, тінь, значення в рожевій рамці
function dPlate(p, x, y, label, o = {}) {
  const { value = '?', size = 56 } = o, k = size / 56;
  const g = el(p, 'g', { transform: `translate(${x} ${y})` });
  const wl = label.length * size * .48, wv = Math.max(1, String(value).length) * size * .55 + 40 * k, w = wl + wv + 70 * k, h = size * 1.7;
  _dShadow(g, -w / 2, -h / 2, w, h, 14 * k, 10 * k);
  el(g, 'rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: 14 * k, fill: 'var(--dWhite)' });
  _dTxt(g, -w / 2 + 26 * k, size * .36, label, size, 'var(--dInk)', 'start', 2 * k);
  const vx = w / 2 - 22 * k - wv;
  el(g, 'rect', { x: vx, y: -h / 2 + 14 * k, width: wv, height: h - 28 * k, rx: 10 * k, fill: 'var(--dPaper)', stroke: 'var(--dPink)', 'stroke-width': 5 * k });
  const v = _dTxt(g, vx + wv / 2, size * .36, String(value), size, 'var(--dPink)');
  return { g, value: v };
}

