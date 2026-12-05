/* kit/fx.js — режисерські прийоми (retention). Кожен — ОДИН виклик у блоці TIMELINE: сам будує, ставить стан кадру 0
   і анімує. Звуку не ставить: повертає секунди своїх подій ({..., end}), під які блок SOUND пише звук. */

/* ---- кінетичний текст (літери від buildWord) ---- */
// друк по літері: 0 → 1 з відскоком (paraguay-00a)
const typeIn = (letters, at, step = .06, d = .35) => {
  gsap.set(letters, { scale: 0, svgOrigin: '0 0' });
  letters.forEach((s, i) => T(s, { scale: 1, duration: d, ease: 'back.out(2.2)' }, at + i * step));
  return { at, letters: letters.map((_, i) => at + i * step), end: at + (letters.length - 1) * step + d };
};
// удар по літері: 0 → peak → 1 (paraguay-02); тряску камери сцена ставить сама: shake(at + .14, 6)
const punchIn = (letters, at, step = .04, peak = 1.15, d1 = .14, d2 = .2) => {
  gsap.set(letters, { scale: 0, svgOrigin: '0 0' });
  letters.forEach((s, i) => {
    T(s, { scale: peak, duration: d1, ease: 'back.out(2)' }, at + i * step);
    T(s, { scale: 1, duration: d2, ease: 'power2.out', data: 'leg' }, at + i * step + d1);
  });
  return { at, letters: letters.map((_, i) => at + i * step), end: at + (letters.length - 1) * step + d1 + d2 };
};

/* ---- екранний шар поза камерою (paraguay-06): не їде з камерою, паренням і тряскою; координати кадру 1920×1080 ---- */
function hudLayer() {
  let hud = $('hud');
  if (!hud) { hud = el(root, 'svg', { id: 'hud', width: W, height: H, viewBox: `0 0 ${W} ${H}` }); root.insertBefore(hud, $('start')); }
  return hud;
}

/* ---- штамп-вердикт (paraguay-12 «NO»): падає з висоти, б'є в at, сплющується ---- */
// o: parent (за замовч. #mid), x, y, size, rot (кінцевий нахил), w/h (рамка; без них — під ширину слова)
function stamp(word, at, o = {}) {
  const { parent = $('mid'), x = 960, y = 540, size = 124, rot = -10 } = o, k = size / 124;
  const pos = el(parent, 'g', { transform: `translate(${x} ${y})` }), sc = el(pos, 'g'), sq = el(sc, 'g');
  const plate = el(sq, 'rect', { rx: 16 * k }, `fill:var(--white);fill-opacity:.85;stroke:var(--accent);stroke-width:${10 * k}`);
  const inner = el(sq, 'rect', { rx: 10 * k }, `fill:none;stroke:var(--accent);stroke-width:${3.5 * k}`);
  const t = el(sq, 'text', { x: 0, y: Math.round(size * .355), 'text-anchor': 'middle', class: 't-unbounded' }, `font-size:${size}px;fill:var(--accent);letter-spacing:${4 * k}px`);
  t.textContent = word;
  const lay = () => {
    const w = o.w || Math.round(t.getComputedTextLength() + 42 * k), h = o.h || Math.round(180 * k), i = 16 * k;   // «NO» → 292×180, як у 12
    plate.setAttribute('x', -w / 2); plate.setAttribute('y', -h / 2); plate.setAttribute('width', w); plate.setAttribute('height', h);
    inner.setAttribute('x', -w / 2 + i); inner.setAttribute('y', -h / 2 + i); inner.setAttribute('width', w - 2 * i); inner.setAttribute('height', h - 2 * i);
  };
  lay(); if (!(o.w && o.h) && document.fonts) document.fonts.ready.then(lay);
  gsap.set(sc, { scale: 2.4, opacity: 0, rotation: rot - 16, svgOrigin: '0 0' });
  gsap.set(sq, { svgOrigin: '0 0' });
  T(sc, { scale: 1, opacity: 1, rotation: rot, duration: .14, ease: 'power3.in' }, at - .14);
  squash(sq, at, 1.14, .84, .26);
  return { g: pos, fall: at - .14, hit: at, end: at + .33 };
}
// перекреслення хрестом (paraguay-12): дві червоні риски одна за одною; x,y — центр, w,h — розмах у координатах parent
function crossOut(parent, at, o = {}) {
  const { x = 0, y = 0, w = 256, h = 74 } = o;
  const paths = [`M ${x - w / 2} ${y - h / 2} L ${x + w / 2} ${y + h / 2}`, `M ${x + w / 2} ${y - h / 2} L ${x - w / 2} ${y + h / 2}`]
    .map(d => el(parent, 'path', { d, pathLength: '1', 'stroke-dasharray': '1' }, 'fill:none;stroke:var(--accent);stroke-width:11;stroke-linecap:round'));
  gsap.set(paths, { strokeDashoffset: 1 });
  paths.forEach((p, i) => T(p, { strokeDashoffset: 0, duration: .17, ease: 'power1.in' }, at + i * .2));
  return { paths, strokes: [at, at + .2], end: at + .37 };
}

/* ---- ачівка (paraguay-17): плашка «ACHIEVEMENT UNLOCKED» + назва + підпис, медаль, дві іскри ---- */
// o: x, y (центр на екрані), out (секунда зникнення, за замовч. at + 3), icon(g) — свій знак у медалі (центр 0,0, r ≤ 22), parent
function achievement(text, sub, at, o = {}) {
  const { x = 960, y = 250, out = at + 3, parent = hudLayer() } = o;
  const g = el(parent, 'g', { transform: `translate(${x} ${y})` }, '--lw:4px');
  F(g, rrectD(-410, -112, 840, 290, 26), 'var(--hXD)');
  P(g, rrectD(-420, -125, 840, 290, 26), 'var(--white)');
  el(g, 'path', { d: rrectD(-404, -109, 808, 258, 18), fill: 'none' }, 'stroke:var(--hM);stroke-width:3');
  const medal = el(g, 'g', { transform: 'translate(0 -66)' });
  P(medal, 'M -8 22 L -26 52 L -14 48 L -8 60 L 4 30 Z', 'var(--accentDk)', 'd');
  P(medal, 'M 8 22 L 26 52 L 14 48 L 8 60 L -4 30 Z', 'var(--accentDk)', 'd');
  P(medal, circleD(0, 0, 34), 'var(--hM)'); P(medal, circleD(0, 0, 25), 'var(--hL)', 'd');
  if (o.icon) o.icon(medal); else F(medal, polyD(starPts(0, 0, 16, 6.5)), 'var(--accent)');
  el(g, 'text', { x: 0, y: 30, 'text-anchor': 'middle', class: 't-unbounded' }, 'font-size:36px;letter-spacing:1px;fill:var(--accent)').textContent = 'ACHIEVEMENT UNLOCKED';
  Ld(g, 'M -250 48 L 250 48');
  el(g, 'text', { x: 0, y: 100, 'text-anchor': 'middle', class: 't-podkova' }, 'font-size:48px;letter-spacing:1px;fill:var(--ink)').textContent = text;
  el(g, 'text', { x: 0, y: 142, 'text-anchor': 'middle', class: 't-golos' }, 'font-size:26px;letter-spacing:1px;fill:var(--hXD)').textContent = sub;
  const spark = (sx, sy) => { const s = el(g, 'g', { transform: `translate(${sx} ${sy})` });
    P(s, 'M 0 -16 L 4.5 -4.5 L 16 0 L 4.5 4.5 L 0 16 L -4.5 4.5 L -16 0 L -4.5 -4.5 Z', 'var(--hL)'); return s; };
  const s1 = spark(-80, -70), s2 = spark(78, -40);
  gsap.set(g, { scale: 0, opacity: 0, svgOrigin: `${x} ${y}`, force3D: false });
  gsap.set(s1, { scale: 0, svgOrigin: '-80 -70', force3D: false });
  gsap.set(s2, { scale: 0, svgOrigin: '78 -40', force3D: false });
  T(g, { scale: 1, opacity: 1, duration: .35, ease: 'back.out(2.2)' }, at);
  T(s1, { scale: 1, duration: .2, ease: 'back.out(3)' }, at + .2);
  T(s1, { scale: 0, duration: .3, ease: 'power1.in' }, at + .6);
  T(s2, { scale: 1, duration: .2, ease: 'back.out(3)' }, at + .35);
  T(s2, { scale: 0, duration: .3, ease: 'power1.in' }, at + .75);
  T(g, { scale: 0, opacity: 0, duration: .3, ease: 'power2.in' }, out);
  return { g, at, sparks: [at + .2, at + .35], out, end: out + .3 };
}

/* ---- репліка «вбік» (paraguay-11): маленька пігулка з пунктиром, інший шрифт і колір, ніж титри ---- */
// стоїть dur с; o: x, y (на екрані), rot, parent
function aside(text, at, dur = 1.5, o = {}) {
  const { x = 960, y = 812, rot = -2, parent = hudLayer() } = o;
  const pos = el(parent, 'g', { transform: `translate(${x} ${y}) rotate(${rot})` }), sc = el(pos, 'g');
  const sh = F(sc, 'M 0 0', 'var(--hD)'), pl = P(sc, 'M 0 0', 'var(--white)');
  const dash = el(sc, 'path', { d: 'M 0 0', fill: 'none', class: 'd' }, 'stroke-dasharray:9 7');
  const t = el(sc, 'text', { x: 0, y: 14, 'text-anchor': 'middle', class: 't-golos' }, 'font-size:40px;fill:var(--hXD)');
  t.textContent = text;
  const lay = () => { const w = Math.round(t.getComputedTextLength() + 189);   // текст з 11 → 620, як там
    sh.setAttribute('d', rrectD(-w / 2 + 4, -46, w, 100, 18)); pl.setAttribute('d', rrectD(-w / 2, -50, w, 100, 18));
    dash.setAttribute('d', rrectD(-w / 2 + 12, -38, w - 24, 76, 12)); };
  lay(); if (document.fonts) document.fonts.ready.then(lay);
  gsap.set(sc, { scale: 0, opacity: 0, svgOrigin: '0 0' });
  T(sc, { scale: 1, opacity: 1, duration: .22, ease: 'back.out(1.8)' }, at);
  T(sc, { scale: .92, opacity: 0, duration: .3, ease: 'power1.in' }, at + dur);
  return { g: pos, at, out: at + dur, end: at + dur + .3 };
}

/* ---- шкала-порівняння «мало проти багато» (paraguay-19): стовпці з людських фігурок ростуть від базової лінії ---- */
// bars: [{x, h, w = 120, tone, dot, d = .45, at?}] (x — центр, низ на y); o: y = 950, step = .94 (пауза між стовпцями), base: [x1, x2] — базова лінія
function statBar(parent, bars, at, o = {}) {
  const { y = 950, step = .94 } = o;
  if (o.base) el(parent, 'line', { x1: o.base[0], y1: y, x2: o.base[1], y2: y }, 'stroke:var(--line);stroke-width:4;stroke-linecap:round');
  const times = [], gs = bars.map((b, i) => {
    const { x, h, w = 120, tone = 'var(--hM)', dot = 'var(--hD)', d = .45 } = b, t0 = b.at ?? at + i * step;
    const g = el(parent, 'g');
    P(g, rectD(-w / 2, -h, w, h), tone);
    const cols = Math.floor(w / 30), rows = Math.floor(h / 34), sx = (w - 36) / (cols - 1);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const px = -w / 2 + 18 + c * sx, py = -h + 24 + r * 34;
      F(g, circleD(px, py - 9, 5), dot);
      F(g, `M ${px - 8} ${py + 6} Q ${px - 8} ${py - 3} ${px} ${py - 3} Q ${px + 8} ${py - 3} ${px + 8} ${py + 6} Z`, dot);
    }
    P(g, rectD(-w / 2, -h, w, h), 'none');
    gsap.set(g, { x, y, scaleY: 0, svgOrigin: '0 0' });
    T(g, { scaleY: 1, duration: d, ease: 'power2.out' }, t0);
    times.push(t0); return g;
  });
  return { bars: gs, grow: times, end: Math.max(...bars.map((b, i) => times[i] + (b.d ?? .45))) };
}

/* ---- спідран-таймер у куті (paraguay-19/20): поза камерою, рахує від загальної секунди ролика ---- */
// o: zero — загальна секунда, що показується як 0:00.0 (за замовч. початок появи; тримати однаковою в сусідніх сценах),
//    stop — локальна секунда, де таймер завмирає й спалахує червоним
function speedrun(at, o = {}) {
  const { zero = PART_START + Math.max(0, at), stop } = o;
  const box = document.createElement('div'); box.id = 'timer'; root.insertBefore(box, $('start'));
  const fmt = sec => { sec = Math.max(0, sec); const m = Math.floor(sec / 60); return m + ':' + (sec - m * 60).toFixed(1).padStart(4, '0'); };
  _onRender.push(g => { box.textContent = fmt((stop == null ? g : Math.min(g, PART_START + stop)) - zero); });
  gsap.set(box, { opacity: at <= 0 ? 1 : 0, color: 'var(--txt)', scale: 1 });
  if (at > 0) T(box, { opacity: 1, duration: .25, ease: 'power1.out' }, at);
  if (stop != null) {
    T(box, { color: 'var(--accent)', scale: 1.3, duration: .07, ease: 'power3.out' }, stop);
    T(box, { scale: 1, duration: .18, ease: 'power1.in' }, stop + .07);
  }
  return { el: box, at, stop, end: stop == null ? at + .25 : stop + .25 };
}

/* ---- жанровий злам (paraguay-26/27): світ сіріє й важчає, віньєтка «об'єктива»; звук — вакуум/дрон пише SOUND ---- */
// o: dur = .4 (0 — уже сірий з кадру 0, як продовження в наступній сцені), vig = .85 (сила віньєтки)
function genreShift(at, o = {}) {
  const { dur = .4, vig = .85 } = o;
  const f = el(world.querySelector('defs'), 'filter', { id: 'grade', filterUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H, 'color-interpolation-filters': 'sRGB' });
  el(f, 'feColorMatrix', { in: 'SourceGraphic', type: 'saturate', values: 0, result: 'mono' });
  const ct = el(f, 'feComponentTransfer', { in: 'mono', result: 'dim' });
  [['feFuncR', .84], ['feFuncG', .85], ['feFuncB', .875]].forEach(([n, a]) => el(ct, n, { type: 'gamma', amplitude: a, exponent: 1.45, offset: 0 }));
  el(f, 'feComposite', { id: 'gradeMix', in: 'dim', in2: 'SourceGraphic', operator: 'arithmetic', k1: 0, k2: 0, k3: 1, k4: 0 });
  $('scene').setAttribute('filter', 'url(#grade)'); FILTERS.push(f);
  const v = document.createElement('div'); v.id = 'vig'; root.insertBefore(v, $('start'));
  if (dur) {
    T('#gradeMix', { attr: { k2: 1, k3: 0 }, duration: dur, ease: 'power2.out' }, at);
    T('#vig', { opacity: vig, duration: dur, ease: 'power2.out' }, at);
  } else { gsap.set('#gradeMix', { attr: { k2: 1, k3: 0 } }); gsap.set('#vig', { opacity: vig }); }
  return { at, end: at + dur };
}

/* ---- тост-ачівка (paraguay-10): темна плашка виїжджає знизу, значок у колі, «ACHIEVEMENT UNLOCKED» + рукописний підпис ---- */
// o: x, y (центр на екрані, за замовч. справа внизу), out (секунда виїзду), icon(g) — свій значок (центр 0,0, r ≤ 40), parent
function toast(sub, at, o = {}) {
  const { x = 1490, y = 944, out = at + 3, parent = hudLayer() } = o;
  const pos = el(parent, 'g'), sc = el(pos, 'g');
  F(sc, rrectD(-352, -57, 720, 132, 18), 'var(--glass)');
  P(sc, rrectD(-360, -66, 720, 132, 18), 'var(--hXD)');
  el(sc, 'path', { d: rrectD(-349, -55, 698, 110, 12), fill: 'none' }, 'stroke:var(--hD);stroke-width:2.4');
  P(sc, circleD(-286, 0, 46), 'var(--white)');
  const ic = el(sc, 'g', { transform: 'translate(-286 2)' });
  if (o.icon) o.icon(ic);
  else {   // схрещені шаблі й корона, як у 10
    for (const r of [-38, 38]) { const b = el(ic, 'g', { transform: `rotate(${r})` });
      P(b, 'M 0 -38 L 4.5 -31 L 4.5 13 L -4.5 13 Z', 'var(--hL)'); P(b, rectD(-12, 13, 24, 6), 'var(--hXD)'); P(b, rrectD(-4, 19, 8, 14, 3), 'var(--hXD)'); }
    P(ic, 'M -15 -6 L -18 -27 L -8 -18 L 0 -31 L 8 -18 L 18 -27 L 15 -6 Z', 'var(--accent)');
  }
  el(sc, 'text', { x: 42, y: -16, 'text-anchor': 'middle', class: 't-golosB' }, 'font-size:27px;fill:var(--hL);letter-spacing:2px').textContent = 'ACHIEVEMENT UNLOCKED';
  el(sc, 'path', { d: 'M -186 0 L 270 0', fill: 'none' }, 'stroke:var(--hD);stroke-width:2.4;stroke-linecap:round');
  el(sc, 'text', { x: 42, y: 46, 'text-anchor': 'middle', class: 't-caveat' }, 'font-size:48px;fill:var(--white)').textContent = sub;
  gsap.set(pos, { x, y: H + 120 }); gsap.set(sc, { opacity: 0 });
  T(pos, { y, duration: .4, ease: 'back.out(1.4)' }, at);
  T(sc, { opacity: 1, duration: .15, ease: 'power1.out' }, at);
  T(pos, { y: H + 120, duration: .35, ease: 'power2.in' }, out);
  T(sc, { opacity: 0, duration: .3, ease: 'power1.in' }, out + .05);
  return { g: pos, at, out, end: out + .35 };
}

/* ---- панель статистики (paraguay-21): з'їжджає згори; рядки «ПІДПИС ▮▮▮▮»; значення 0 — велике червоне «0» з ударом ---- */
// rows: [{label, value 0..1, at?}] (за замовч. смуги по черзі через .5 с); o: out (секунда виїзду вгору), note — нижній рядок із годинником, noteAt
function statPanel(rows, at, o = {}) {
  const { out, note, noteAt = at + .5, parent = hudLayer() } = o, n = rows.length, bot = note ? 77 + 82 * n + 63 : 82 * (n + 1);   // низ панелі; 2 рядки + note = 304, як у 21
  const pos = el(parent, 'g');
  F(pos, rrectD(422, 50, 1100, bot - 36, 20), 'var(--glass)');
  P(pos, rrectD(410, 36, 1100, bot - 36, 20), 'var(--white)');
  P(pos, rrectD(426, 52, 1068, bot - 68, 12), 'none', 'd');
  const times = [];
  rows.forEach((r, i) => {
    const y = 77 + 82 * i, t0 = r.at ?? at + .28 + i * .5; times.push(t0);
    el(pos, 'text', { x: 770, y: y + 36, 'text-anchor': 'end', class: 't-golosB' }, 'font-size:36px;letter-spacing:2px;fill:var(--hXD)').textContent = r.label;
    P(pos, rrectD(800, y, 600, 46, 9), 'var(--hL)', 'd');
    if (r.value) {
      const f = el(pos, 'g');
      P(f, rrectD(800, y, 600, 46, 9), 'var(--accent)'); F(f, rectD(806, y + 35, 588, 7), 'var(--accentDk)');
      for (let x = 850; x < 1400; x += 50) Lm(f, `M ${x} ${y + 7} L ${x} ${y + 39}`);
      gsap.set(f, { scaleX: 0, svgOrigin: `800 ${y + 23}` });
      T(f, { scaleX: Math.min(1, r.value), duration: 1.62, ease: 'power1.inOut' }, t0);
    } else {
      const z = el(pos, 'g');
      el(z, 'text', { x: 1456, y: y + 46, 'text-anchor': 'middle', class: 't-podkova' }, 'font-size:68px;fill:var(--accent)').textContent = '0';
      gsap.set(z, { scale: 0, svgOrigin: `1456 ${y + 23}` });
      T(z, { scale: 1.15, duration: .14, ease: 'power3.out' }, t0);
      T(z, { scale: 1, duration: .22, ease: 'power2.out', data: 'leg' }, t0 + .14);
    }
  });
  if (note) {
    const c = el(pos, 'g'), cy = 77 + 82 * n + 17;
    P(c, circleD(812, cy, 19), 'var(--white)'); F(c, circleD(812, cy, 3.5), 'var(--ink)');
    el(c, 'path', { d: `M 812 ${cy} L 812 ${cy - 10}`, fill: 'none' }, 'stroke:var(--ink);stroke-width:4px;stroke-linecap:round');
    const hand = el(c, 'path', { d: `M 812 ${cy} L 812 ${cy - 15}`, fill: 'none' }, 'stroke:var(--accent);stroke-width:3px;stroke-linecap:round');
    el(c, 'text', { x: 846, y: cy + 12, 'text-anchor': 'start', class: 't-golosB' }, 'font-size:34px;letter-spacing:2px;fill:var(--hXD)').textContent = note;
    gsap.set(c, { scale: 0, opacity: 0, svgOrigin: `812 ${cy}` }); gsap.set(hand, { rotation: 0, svgOrigin: `812 ${cy}` });
    T(c, { scale: 1, opacity: 1, duration: .3, ease: 'power2.out' }, noteAt);
    T(hand, { rotation: 720, duration: .8, ease: 'power2.out' }, noteAt + .02);
  }
  gsap.set(pos, { y: -bot - 36 });
  T(pos, { y: 0, duration: .45, ease: 'power3.out' }, at);
  if (out != null) T(pos, { y: -bot - 36, duration: .4, ease: 'power2.in' }, out);
  return { g: pos, at, rows: times, note: note ? noteAt : null, out, end: out != null ? out + .4 : Math.max(...times) + 1.62 };
}

/* ---- червоне кільце маркером («запамʼятай», 1.7.0): як у 04 (mapRoute dashed:false) і в сцені 03 відео 05 ---- */
// еліпс малюється від лівої точки (атрибут stroke-dashoffset 1 → 0) за dur с; звук маркера ставить SOUND: marker(r.at - .03, r.dur, .08)
// o: x, y — центр (координати parent), rx = 60, ry = 34, rot — нахил у градусах, dur = .5, ease = 'none', tone = 'var(--accent)' (сіре повернення — 'var(--ironL)'),
//    thin — тонка лінія-контур (як у сцені 03 відео 05), інакше товста маркерна (як у 04), lw = 3 — контур шару, як у mapRoute;
//    at = null — кільце вже намальоване (повернення того самого кільця), без твіну; перемалювати самому — T(r.ring, {attr: {'stroke-dashoffset': 0}}) після r.ring.setAttribute('stroke-dashoffset', 1)
// → {g — обгортка (рухати, масштабувати, гасити), ring — сам контур, at, dur, end}
function ringMark(parent, at, o = {}) {
  const { x = 0, y = 0, rx = 60, ry = 34, rot = 0, dur = .5, ease = 'none', tone = 'var(--accent)', thin = false, lw = 3 } = o;
  const g = el(parent, 'g'), pos = G(g, 0, 0, 1, {}, lw), rg = rot ? el(pos, 'g', { transform: `rotate(${rot} ${x} ${y})` }) : pos;   // контур у координатах parent — піксель у піксель як mapRoute
  const ring = el(rg, 'path', { d: ellD(x, y, rx, ry), fill: 'none', pathLength: '1', 'stroke-dasharray': '1' },
    `stroke:${tone};stroke-width:calc(var(--lw) * ${thin ? 1 : 2.33});stroke-linecap:round${thin ? ';stroke-linejoin:round' : ''}`);
  if (at == null) return { g, ring, at: null, dur: 0, end: 0 };
  // атрибут, а не style.strokeDashoffset: CSS-значення GSAP округлює до цілих px, і кільце зʼявлялося б стрибком на середині твіну, а не малювалося
  ring.setAttribute('stroke-dashoffset', 1);
  T(ring, { attr: { 'stroke-dashoffset': 0 }, duration: dur, ease }, at);
  return { g, ring, at, dur, end: at + dur };
}

/* ---- лічильник-бейдж (paraguay-12): кругле віконце, цифри котяться вгору на кожен ticks[i] ---- */
// o: parent (за замовч. #mid), x, y, from (перша цифра), ticks — секунди «клацань» (+1 кожне)
// 1.7.0: числа на 3–4 цифри (бейдж стає «пігулкою», кома тисяч) і швидкий прокат roll — див. _counterWide нижче.
// Виклик без digits/roll, де всі числа до 99, малює рівно те саме, що й раніше (гілка нижче не змінена).
let _cntN = 0;
function counter(at, o = {}) {
  if (o.digits != null || o.roll != null || String(Math.max(o.from || 0, (o.from || 0) + (o.ticks || []).length)).length > 2) return _counterWide(at, o);
  const { parent = $('mid'), x = 960, y = 540, from = 0, ticks = [] } = o, id = 'cntClip' + (_cntN++ || '');
  el(el(world.querySelector('defs'), 'clipPath', { id }), 'circle', { cx: 0, cy: 0, r: 38 });
  const pos = el(parent, 'g', { transform: `translate(${x} ${y})` }), sc = el(pos, 'g');
  P(sc, circleD(0, 0, 54), 'var(--glass)');
  P(sc, circleD(0, 0, 40), 'var(--white)', 'd');
  const col = el(el(sc, 'g', { 'clip-path': `url(#${id})` }), 'g');
  for (let i = 0; i <= ticks.length; i++) TX(col, 0, i * 80 + 21, String(from + i), 58, {});
  gsap.set(sc, { scale: 0, svgOrigin: '0 0' }); gsap.set(col, { y: 0 });
  T(sc, { scale: 1, duration: .35, ease: 'back.out(2)' }, at);
  ticks.forEach((t, i) => { T(col, { y: -80 * (i + 1), duration: .24, ease: 'back.out(2.4)' }, t); squash(sc, t, 1.16, .86, .26); });
  return { g: pos, at, ticks, end: Math.max(at + .35, ...ticks.map(t => t + .33)) };
}

// 1.7.0 — лічильник на 3–4 цифри і швидкий прокат. Цифри — «одометр»: кожен розряд — свій стовпчик 0…9, що котиться вгору;
// старші розряди доїжджають разом із переносом, нулі попереду сховані, число стоїть по центру бейджа.
// o: ті самі parent, x, y, from, ticks (+1 на кожен tick, як і раніше: стрибок .24 с і squash .33 с — тіки не частіше ніж через .33 с);
//    roll — швидкий прокат: {at, to, d = 1, ease = 'power2.out'} або масив таких — значення котиться до to за d с ОДНИМ твіном
//    (0 → 4,000 чи 1 → 27 за секунду без накладок; на at + d — squash «приземлення»); digits — скільки розрядів (типово — за найбільшим числом);
//    comma = true — кома тисяч для 4 розрядів. До 2 розрядів бейдж круглий, як був; 3–4 — «пігулка» того самого стилю.
// → {g, at, ticks, rolls: [{at, land, end}], end, pose} — pose.value: поточне число (gsap.set(c.pose, {value: 120}) — одразу);
//    звук прокату пише SOUND, напр. const r = c.rolls[0]; for (let i = 0; i < 10; i++) click(r.at + i * (r.land - r.at) / 12, 1 + i * .08, .1); thud(r.land, 160, .25)
function _counterWide(at, o = {}) {
  const { parent = $('mid'), x = 960, y = 540, from = 0, ticks = [] } = o, id = 'cntClip' + (_cntN++ || '');
  const rolls = (o.roll == null ? [] : [].concat(o.roll)).map(r => ({ at: r.at, to: r.to, d: r.d ?? 1, ease: r.ease || 'power2.out' }));
  const ev = [...ticks.map(t => ({ t })), ...rolls.map(r => ({ t: r.at, r }))].sort((a, b) => a.t - b.t);
  let cur = from, top = from; for (const e of ev) { cur = e.r ? e.r.to : cur + 1; top = Math.max(top, cur); }
  const nd = Math.max(1, Math.min(4, o.digits || String(Math.floor(top)).length)), comma = o.comma !== false && nd >= 4;
  const DW = 33, CW = 14, tw = nd * DW + (comma ? CW : 0), e = nd <= 2 ? 0 : Math.max(0, Math.ceil(tw / 2 + 10 - 38));
  const cp = el(world.querySelector('defs'), 'clipPath', { id });
  if (e) el(cp, 'path', { d: rrectD(-38 - e, -38, 76 + 2 * e, 76, 38) }); else el(cp, 'circle', { cx: 0, cy: 0, r: 38 });
  const pos = el(parent, 'g', { transform: `translate(${x} ${y})` }), sc = el(pos, 'g');
  if (e) { P(sc, rrectD(-54 - e, -54, 108 + 2 * e, 108, 54), 'var(--glass)'); P(sc, rrectD(-40 - e, -40, 80 + 2 * e, 80, 40), 'var(--white)', 'd'); }
  else { P(sc, circleD(0, 0, 54), 'var(--glass)'); P(sc, circleD(0, 0, 40), 'var(--white)', 'd'); }
  const row = el(el(sc, 'g', { 'clip-path': `url(#${id})` }), 'g');
  const cols = [], slots = [];
  for (let p = 0; p < nd; p++) {
    const cx = tw / 2 - DW / 2 - p * DW - (comma && p >= 3 ? CW : 0), sl = el(row, 'g', { transform: `translate(${cx} 0)` }), col = el(sl, 'g');
    for (let d = 0; d <= 10; d++) TX(col, 0, d * 80 + 21, String(d % 10), 58, {});
    slots.push(sl); cols.push(col);
  }
  const cm = comma ? TX(row, tw / 2 - 3 * DW - CW / 2, 21, ',', 58, {}) : null;
  const c = { g: pos, at, ticks };
  let v = from;
  const put = () => {
    const a = Math.max(0, v); let hid = 0;
    for (let p = 0; p < nd; p++) {
      const k = 10 ** p, q = Math.floor(a / k), low = a - q * k;
      const f = p ? Math.min(1, Math.max(0, low - (k - 1))) : a - Math.floor(a);
      const op = p ? Math.min(1, Math.max(0, a - (k - 1))) : 1;
      cols[p].setAttribute('transform', `translate(0 ${+(-80 * (q % 10 + f)).toFixed(2)})`);
      slots[p].style.opacity = op; hid += (1 - op) * DW + (comma && p === 3 ? (1 - op) * CW : 0);
      if (cm && p === 3) cm.style.opacity = op;
    }
    row.setAttribute('transform', `translate(${+(-hid / 2).toFixed(2)} 0)`);
  };
  _pose(c, 'value', () => v, n => { v = +n || 0; put(); }); put();
  gsap.set(sc, { scale: 0, svgOrigin: '0 0' });
  T(sc, { scale: 1, duration: .35, ease: 'back.out(2)' }, at);
  cur = from; c.rolls = [];
  for (const ev1 of ev) {
    if (ev1.r) { const r = ev1.r; cur = r.to; T(c.pose, { value: cur, duration: r.d, ease: r.ease }, r.at); squash(sc, r.at + r.d, 1.16, .86, .26); c.rolls.push({ at: r.at, land: r.at + r.d, end: r.at + r.d + .33 }); }
    else { cur += 1; T(c.pose, { value: cur, duration: .24, ease: 'back.out(2.4)' }, ev1.t); squash(sc, ev1.t, 1.16, .86, .26); }
  }
  c.end = Math.max(at + .35, ...ticks.map(t => t + .33), ...c.rolls.map(r => r.end));
  return c;
}
window._fnFx = new Set([..._fnNames()].filter(k => !window._fnE.has(k) && !(window._fnDraw && window._fnDraw.has(k))));
