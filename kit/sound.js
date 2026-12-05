/* kit/sound.js — звук сцени (Web Audio, тільки синтез). Майстер-шина й компресор — як у всіх частинах Paraguay.
   Сцена пише function sound(){ ... } лише з викликів звідси; render.js / кнопка «Старт» кличуть window.__sound(ctx, t0).
   Кожен ІМЕНОВАНИЙ звук пише {name, t} у window.__soundLog (вкладені виклики всередині іншого звуку не пишуться;
   сирі noise/tone теж). ?check друкує з журналу рядок sounds: … — за ним ворота ловлять повтори. */

let ctx = null, master = null, nb = null;          // поточний AudioContext, майстер-шина, буфер шуму (2 с)
let _t0 = 0, _sd = 12345, _comp = null, _bus = null, _mfilt = null, _depth = 0;
const r = () => (_sd = (_sd * 1664525 + 1013904223) >>> 0) / 4294967296;   // єдиний рандом звуку (із зерном)
const at = t => _t0 + t;
const env = (g, t, a, p, rel) => { g.gain.setValueAtTime(.0001, at(t)); g.gain.exponentialRampToValueAtTime(p, at(t + a)); g.gain.exponentialRampToValueAtTime(.0001, at(t + a + rel)); };
// сирі: noise/tone; p — гучність (0,05 тихо … 0,6 сильний удар)
const noise = (t, dur, type, f, q, p, a = .01, f2) => {
  const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, at(t));
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, at(t + dur)); fl.Q.value = q;
  const g = ctx.createGain(); env(g, t, a, p, Math.max(.02, dur - a));
  s.connect(fl); fl.connect(g); g.connect(master); s.start(at(t), r() * 1.5); s.stop(at(t + dur + .05));
};
const tone = (t, f, dur, p, type = 'sine', f2) => {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at(t));
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, at(t + dur));
  const g = ctx.createGain(); env(g, t, .005, p, dur); o.connect(g); g.connect(master); o.start(at(t)); o.stop(at(t + dur + .05));
};
// обгортка: пише верхній виклик у журнал; tOf — де в аргументах секунда події
const _named = (name, fn, tOf = a => a[0]) => (...a) => {
  if (!_depth) window.__soundLog.push({ name, t: +tOf(a) || 0 });
  _depth++; try { return fn(...a); } finally { _depth--; }
};
// лінійна огинаюча 0 → p → p2 → 0 для стійких шарів pad/bed (через окрему шину)
const _shape = (g, t, dur, p, p2, att, rel) => {
  g.gain.setValueAtTime(0, at(t)); g.gain.linearRampToValueAtTime(p, at(t + att));
  g.gain.linearRampToValueAtTime(p2 === undefined ? p : p2, at(t + dur - rel)); g.gain.linearRampToValueAtTime(0, at(t + dur));
};
const _busOut = () => { if (!_bus) { _bus = ctx.createGain(); _bus.gain.value = 1; _bus.connect(master); } return _bus; };

/* ---- базові фолі (paraguay-00a) ---- */
const whoosh = _named('whoosh', (t, d, f0, f1, p = .2) => noise(t, d, 'bandpass', f0, .9, p, d * .45, f1));          // рух камери / переліт
const thud = _named('thud', (t, f = 90, p = .6) => { tone(t, f, .22, p, 'sine', f * .5); noise(t, .06, 'lowpass', 600, .7, p * .4, .004); });   // мʼякий удар
const rustle = _named('rustle', (t, d, k = 1, p = .1) => noise(t, d, 'bandpass', 2600 * k, 1.3, p, Math.min(.02, d / 3)));   // папір, тканина
const click = _named('click', (t, k = 1, p = .25) => { noise(t, .025, 'bandpass', 3200 * k, 2, p, .002); tone(t, 1400 * k, .03, p * .3, 'triangle'); });
const metal = _named('metal', (t, p = 1) => [[420, .32, .5], [1160, .16, .3], [2270, .09, .18]].forEach(([f, q, d]) => tone(t, f, d, q * p)));
const rip = _named('rip', (t, d) => { for (let k = 0; k < d / .018; k++) noise(t + k * .018 + r() * .006, .022, 'highpass', 900 + r() * 1800, .8, .12 + r() * .18, .002); });
const flaps = _named('flaps', (t, n, dt) => { for (let k = 0; k < n; k++) rustle(t + k * dt, dt * .8, .9 + (k % 3) * .12, .09); });
const step = _named('step', (t, p = .2) => { noise(t, .05, 'lowpass', 900, .8, p, .003); tone(t, 75, .08, p * .5, 'sine', 55); });
const marker = _named('marker', (t, d = .4, p = .07) => noise(t, d, 'bandpass', 3800, 4, p, .03));
// тихий біт від ЗАГАЛЬНОГО часу ролика (не збивається на склейці сцен)
const beat = _named('beat', (stepS = .5, p = 1, from = 0, to = DUR - .1) => {
  for (let k = Math.ceil((PART_START + from) / stepS); k * stepS - PART_START <= to; k++) {
    const t = k * stepS - PART_START;
    if (k % 2 === 0) tone(t, 62, .18, .16 * p, 'sine', 45); else noise(t, .07, 'bandpass', 1900, .9, .05 * p, .003);
  }
}, a => a[2] || 0);
// дрон на всю сцену (paraguay-02)
const drone = _named('drone', (f, p, type = 'sine') => {
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
  const g = ctx.createGain();
  g.gain.setValueAtTime(.0001, at(0)); g.gain.exponentialRampToValueAtTime(p, at(.3));
  g.gain.setValueAtTime(p, at(DUR - .35)); g.gain.exponentialRampToValueAtTime(.0001, at(DUR));
  o.connect(g); g.connect(master); o.start(at(0)); o.stop(at(DUR + .05));
}, () => 0);
const chime = _named('chime', t => { tone(t, 1150, .14, .12, 'triangle', 1550); tone(t + .07, 1550, .16, .1, 'triangle', 1900); });   // «дзень» ачівки (04, 10)

/* ---- стінгери (_SOUND_PLAYBOOK) ---- */
const vineBoom = _named('vineBoom', (t, p = 1) => {
  noise(t, .05, 'lowpass', 300, .9, .5 * p, .002);
  tone(t, 55, .9, .5 * p, 'sine', 35);
  tone(t, 90, .5, .22 * p, 'sine', 45);
  tone(t + .12, 55, .6, .16 * p, 'sine', 32);
  tone(t + .26, 55, .4, .07 * p, 'sine', 30);
});
const bonk = _named('bonk', (t, p = 1) => { tone(t, 420, .09, .3 * p, 'triangle', 180); noise(t, .03, 'bandpass', 1100, 3, .2 * p, .002); });
const scratchPro = _named('scratchPro', (t, p = 1) => {
  for (let k = 0; k < 3; k++) noise(t + k * .06, .05, 'bandpass', 2000 + (k % 2 ? 900 : -900), 2.2, .22 * p, .004, 2600);
  noise(t + .18, .35, 'bandpass', 2400, 1.1, .3 * p, .01, 260);
  tone(t + .18, 340, .4, .2 * p, 'sawtooth', 50);
  thud(t + .55, 42, .3 * p);
});
const achievementUnlock = _named('achievementUnlock', (t, p = 1) => {
  whoosh(t - .1, .2, 600, 1600, .08 * p);
  tone(t, 70, .3, .14 * p, 'sine', 50);
  tone(t, 1150, .14, .12 * p, 'triangle', 1550);
  tone(t + .07, 1550, .16, .1 * p, 'triangle', 1900);
  for (let k = 0; k < 3; k++) click(t + .1 + k * .05, 1.6 + k * .3, .05 * p);
});
const mgsAlert = _named('mgsAlert', (t, p = 1) => { tone(t, 740, .15, .22 * p, 'square'); tone(t + .18, 740, .15, .22 * p, 'square'); });
const cashRegister = _named('cashRegister', (t, p = 1) => { tone(t, 1800, .12, .18 * p, 'triangle', 2200); tone(t + .05, 2400, .15, .14 * p, 'triangle', 2600); click(t, 2, .1 * p); });
const ping = _named('ping', (t, p = 1) => { tone(t, 1300, .08, .22 * p, 'sine'); tone(t + .08, 1700, .1, .18 * p, 'sine'); });
const riser = _named('riser', (t, dur = 2, p = 1) => { noise(t, dur, 'bandpass', 200, 1, p, dur * .8, 2200); tone(t, 80, dur, p * .5, 'sawtooth', 500); });

/* ---- інші тембри (_SOUND_PLAYBOOK, другий шар) ---- */
const fmBell = _named('fmBell', (t, f = 600, dur = .5, p = .2, ratio = 1.4, idx = 200) => {
  const car = ctx.createOscillator(); car.type = 'sine'; car.frequency.setValueAtTime(f, at(t));
  const mod = ctx.createOscillator(); mod.type = 'sine'; mod.frequency.setValueAtTime(f * ratio, at(t));
  const modGain = ctx.createGain(); modGain.gain.setValueAtTime(idx, at(t)); modGain.gain.exponentialRampToValueAtTime(.01, at(t + dur));
  mod.connect(modGain); modGain.connect(car.frequency);
  const g = ctx.createGain(); env(g, t, .005, p, dur);
  car.connect(g); g.connect(master);
  mod.start(at(t)); mod.stop(at(t + dur + .05)); car.start(at(t)); car.stop(at(t + dur + .05));
});
const crunch = _named('crunch', (t, f = 90, dur = .3, p = .4) => {
  const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, at(t)); o.frequency.exponentialRampToValueAtTime(f * .5, at(t + dur));
  // 1.3.1: крива непарної довжини — нульовий вхід дає рівно 0 (парна 256 давала −0,023 на тиші), а гучність до старту 0, не типова 1:
  // разом це був постійний зсув DC на всю доріжку від 0 с до кожного crunch
  const ws = ctx.createWaveShaper();
  const curve = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 6); } ws.curve = curve;
  const g = ctx.createGain(); g.gain.value = 0; env(g, t, .004, p, dur);
  o.connect(ws); ws.connect(g); g.connect(master); o.start(at(t)); o.stop(at(t + dur + .05));
});
const chordStab = _named('chordStab', (t, freqs = [440, 554, 659], dur = .4, p = .15, type = 'triangle') => freqs.forEach(f => tone(t, f, dur, p, type)));
const arpeggio = _named('arpeggio', (t, notes = [523, 659, 784, 1047], step = .05, dur = .09, p = .12) => notes.forEach((f, i) => tone(t + i * step, f, dur, p, 'square')));
const glitch = _named('glitch', (t, dur = .3, p = .15) => { const n = Math.floor(dur / .03); for (let k = 0; k < n; k++) noise(t + k * .03, .02, 'bandpass', 1800 + (k % 3) * 600, 3, p, .002); });
const gong = _named('gong', (t, f = 180, dur = 1.6, p = .3) => {
  const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f, at(t));
  const g = ctx.createGain(); env(g, t, .01, p, dur);
  const dl = ctx.createDelay(); dl.delayTime.value = .09;
  const fb = ctx.createGain(); fb.gain.value = .55;
  o.connect(g); g.connect(master); g.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(master);
  o.start(at(t)); o.stop(at(t + dur + .1));
});
const formantBlip = _named('formantBlip', (t, p = .12) => { noise(t, .04, 'bandpass', 700, 6, p, .004); noise(t, .04, 'bandpass', 1800, 8, p * .7, .004); });
const droplet = _named('droplet', (t, p = .1) => tone(t, 300, .18, p, 'sine', 900));
const pluck = _named('pluck', (t, f = 220, p = .2) => { noise(t, .02, 'bandpass', f * 2, 8, p, .002); tone(t, f, .5, p * .5, 'triangle', f * .6); });
// крок .04 с і сідований r(): коротші інтервали складаються в перевантаження (виміряно на paraguay-12)
const flutter = _named('flutter', (t, n = 4, p = .1) => { for (let k = 0; k < n; k++) noise(t + k * .04 + r() * .008, .018, 'highpass', 2000 + k * 300, 1.5, p * .75, .003); });

/* ---- важкі сцени: дрон, гул, серце, приглушення (paraguay-26/27) ---- */
const heart = _named('heart', (t, p) => { thud(t, 58, p); thud(t + .27, 50, p * .55); });   // «тук-тук»
// стійкий тон: f → f2 за gl с; гучність 0 → p (att) → p2 → 0 (rel)
const pad = _named('pad', (t, dur, f, p, type = 'sine', att = .05, rel = .03, f2, gl = .45, p2) => {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at(t));
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, at(t + gl));
  const g = ctx.createGain(); _shape(g, t, dur, p, p2, att, rel);
  o.connect(g); g.connect(_busOut()); o.start(at(t)); o.stop(at(t + dur + .02));
});
// стійкий фільтрований шум (повітря, гул натовпу, вогонь)
const bed = _named('bed', (t, dur, type, f, q, p, att = .05, rel = .03, p2) => {
  const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = ctx.createGain(); _shape(g, t, dur, p, p2, att, rel);
  s.connect(fl); fl.connect(g); g.connect(_busOut()); s.start(at(t), r() * 1.5); s.stop(at(t + dur + .02));
});
// приглушити ВЕСЬ звук сцени на вікно часу (під водою / контузія); фільтр вставляється в шину лише при першому виклику
const muffle = _named('muffle', (t, dur, freq = 500) => {
  if (!_mfilt) {
    _mfilt = ctx.createBiquadFilter(); _mfilt.type = 'lowpass'; _mfilt.frequency.value = 20000;
    master.disconnect(); master.connect(_mfilt); _mfilt.connect(_comp);
  }
  _mfilt.frequency.setValueAtTime(20000, at(t));
  _mfilt.frequency.linearRampToValueAtTime(freq, at(t + .15));
  _mfilt.frequency.setValueAtTime(freq, at(t + dur - .15));
  _mfilt.frequency.linearRampToValueAtTime(20000, at(t + dur));
});

/* ---- дебатне шоу (2.2.0): дзвін раунду, зал, сигнал часу, удар слова, склейка ---- */
// фільтрований тон (зал, сигнал): як tone(), але через смуговий фільтр
const _ftone = (t, f, dur, p, type, ft, fq, att = .02, f2, gl = dur) => {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at(t));
  if (f2) o.frequency.linearRampToValueAtTime(f2, at(t + gl));
  const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = ft; fl.Q.value = fq;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, at(t)); g.gain.linearRampToValueAtTime(p, at(t + att));
  g.gain.linearRampToValueAtTime(p * .7, at(t + dur * .6)); g.gain.linearRampToValueAtTime(0, at(t + dur));
  o.connect(fl); fl.connect(g); g.connect(master); o.start(at(t)); o.stop(at(t + dur + .05));
};
// дзвін раунду «дзинь-дзинь» (n ударів); металеві негармонійні обертони
const roundBell = _named('roundBell', (t, n = 2, p = 1) => {
  for (let k = 0; k < n; k++) {
    const s = t + k * .24;
    [[1180, .16, 1.1], [2950, .07, .7], [4310, .04, .45], [610, .05, .9]].forEach(([f, q, d]) => tone(s, f, d, q * p, 'sine'));
    noise(s, .02, 'highpass', 3000, .7, .08 * p, .002);
  }
});
// оплески залу: шумова хмара + окремі хлопки (не частіше ніж через .045 с — інакше перевантаження)
const applause = _named('applause', (t, dur = 2, p = .2) => {
  bed(t, dur, 'bandpass', 1900, .7, p * .45, Math.min(.25, dur / 4), Math.min(.7, dur / 2), p * .3);
  for (let s = t; s < t + dur * .85; s += .045 + r() * .035)
    noise(s, .012, 'bandpass', 1300 + r() * 1500, 1.4, p * (.35 + r() * .3) * (1 - (s - t) / dur * .6), .001);
});
// «у-у-у» залу на сильний удар: хор пилок через форманту «у», висота вгору й назад
const crowdOoh = _named('crowdOoh', (t, dur = 1.1, p = .14) => {
  for (let k = 0; k < 6; k++) { const f = 165 + k * 19 + r() * 6; _ftone(t + k * .012, f, dur, p / 3, 'sawtooth', 420, 2.2, .18, f * 1.18, dur * .5); }
  bed(t, dur, 'bandpass', 380, 1.2, p * .25, .2, .4);
});
// «о-о» здивування (вище, коротше) — на несподівану цифру
const crowdGasp = _named('crowdGasp', (t, p = .12) => {
  noise(t, .35, 'bandpass', 1400, .9, p * .8, .03, 900);
  for (let k = 0; k < 4; k++) _ftone(t + .03, 260 + k * 23, .5, p / 3, 'sawtooth', 700, 2, .05, 230 + k * 20, .5);
});
// гомін залу в паузі (тихий, без низів — не «гул»): ≤ 3 с
const murmur = _named('murmur', (t, dur = 2, p = .06) => {
  bed(t, dur, 'bandpass', 900, .8, p, .3, .5);
  for (let s = t + .1; s < t + dur - .3; s += .18 + r() * .2) formantBlip(s, p * .5);
});
// сигнал «час вийшов» (crossfire): коротке гудіння, не сирена
const buzzer = _named('buzzer', (t, dur = .45, p = .16) => { _ftone(t, 185, dur, p, 'sawtooth', 900, .8, .01); _ftone(t, 189, dur, p * .7, 'square', 1400, 1, .01); });
// цокання таймера репліки: n цокань із кроком step
const timerTick = _named('timerTick', (t, n = 3, step = 1, p = .12) => { for (let k = 0; k < n; k++) click(t + k * step, k % 2 ? 1.25 : 1.6, p); });
// приземлення слова-удару: важкий низ + тріск + хвіст; p .5–1
const slamHit = _named('slamHit', (t, p = 1) => {
  tone(t, 62, .5, .4 * p, 'sine', 38); noise(t, .05, 'lowpass', 700, .8, .35 * p, .003);
  noise(t + .005, .09, 'highpass', 2400, .7, .14 * p, .002); tone(t, 140, .12, .12 * p, 'triangle', 90);
});
// озвучка цілого slamWord: letterTaps — тихий стук кожної літери, крім останньої (у журналі ОДИН запис, на першій),
// і slamHit на останній літері. w — те, що повернув slamWord. Разом 2 записи журналу на слово, а не по одному на літеру
const letterTaps = _named('letterTaps', (hits, f = 80) => hits.slice(0, -1).forEach((t, i) => thud(t - .02, f + i * 6, .2)), a => a[0][0] - .02);
const slamSound = (w, p = .85, f = 80) => { if (w.hits.length > 1) letterTaps(w.hits, f); slamHit(w.hits[w.hits.length - 1] - .03, p); };
// склейка плану: короткий свист повітря (без удару), стартує на .02 с раніше
const cutSwish = _named('cutSwish', (t, p = .1) => noise(t - .02, .14, 'bandpass', 2000, 1.1, p, .03, 700));
// поява картки з цифрою: шурх + тік + високий «дзень»
const statPop = _named('statPop', (t, p = 1) => { noise(t - .04, .1, 'bandpass', 2200, 1, .07 * p, .02, 3600); click(t, 1.3, .14 * p); tone(t + .02, 1760, .22, .07 * p, 'sine'); });
// мікрофон ведучого: тихий стук по мікрофону перед питанням раунду
const micTap = _named('micTap', (t, p = .2) => { tone(t, 95, .1, p, 'sine', 70); noise(t, .02, 'lowpass', 1500, .7, p * .5, .002); });

/* ---- записи з бібліотеки sounds/ (sounds/index.json: імʼя → {family, tone, size, seconds, path}) ---- */
const SOUNDS_URL = new URL('../sounds/', document.currentScript ? document.currentScript.src : location.href).href;
const _sfxBuf = new Map();
let _sfxWant = null, _preload = null;
// той самий журнал і та сама майстер-шина, що й синтез; gain множить пік −3 дБ файлу; dur — обрізати відтворення
const sfx = (name, t, o = {}) => {
  if (!_depth) window.__soundLog.push({ name, t: +t || 0 });
  if (_sfxWant) { _sfxWant.add(name); return; }
  const b = _sfxBuf.get(name); if (!b) return;
  const { gain = 1, rate = 1, pan = 0, offset = 0, dur } = o;
  const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate;
  const g = ctx.createGain(); g.gain.value = gain; s.connect(g);
  if (pan) { const pn = ctx.createStereoPanner(); pn.pan.value = pan; g.connect(pn); pn.connect(master); } else g.connect(master);
  if (dur != null) s.start(at(t), offset, dur); else s.start(at(t), offset);
};
// XHR, не fetch: Chrome не дає fetch() по file://, а XHR працює з прапорцем --allow-file-access-from-files (tools/render.js);
// людям — через http (npm run preview)
const _get = (url, type) => new Promise((ok, no) => {
  const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = type;
  x.onload = () => (x.status === 200 || (x.status === 0 && x.response)) ? ok(x.response) : no(new Error(url + ': ' + x.status));
  x.onerror = () => no(new Error(url + ': недоступно')); x.send();
});
// сухий прогін sound() збирає імена sfx → декодуємо лише їх (48 кГц) до справжнього запуску; результат кешується
window.__preloadSounds = () => _preload || (_preload = (async () => {
  let want = [];
  _sfxWant = new Set();
  try { window.__sound(new OfflineAudioContext(1, 1, 48000), 0); } finally { want = [..._sfxWant]; _sfxWant = null; }
  if (!want.length) return { names: [], missing: [], failed: [] };
  let idx = {}; try { idx = (await _get(SOUNDS_URL + 'index.json', 'json')) || {}; } catch (e) { idx = {}; }
  const missing = want.filter(n => !idx[n]), failed = [], dec = new OfflineAudioContext(1, 1, 48000);
  await Promise.all(want.filter(n => idx[n]).map(async n => {
    try { _sfxBuf.set(n, await dec.decodeAudioData(await _get(SOUNDS_URL + idx[n].path, 'arraybuffer'))); } catch (e) { failed.push(n); }
  }));
  return { names: want, missing, failed };
})());

/* ---- вхід: майстер-шина як у всіх частинах, потім sound() сцени ---- */
window.__soundLog = [];
window.__sound = (ac, t0) => {
  ctx = ac; _t0 = t0; window.__soundLog = []; _depth = 0; _bus = null; _mfilt = null;
  master = ctx.createGain(); master.gain.value = 1.5;
  _comp = ctx.createDynamicsCompressor(); _comp.threshold.value = -14; _comp.ratio.value = 4;
  master.connect(_comp); _comp.connect(ctx.destination);
  _sd = 12345;
  nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = r() * 2 - 1;
  if (typeof sound === 'function') sound();
};

// знімок функцій kit (останній файл kit): ?check порівнює, чи сцена не підмінила жодну своєю копією
window._kitFns = new Map(Object.getOwnPropertyNames(window).filter(k => {
  try { const v = window[k]; return typeof v === 'function' && !/\[native code\]/.test(Function.prototype.toString.call(v)); } catch (e) { return false; }
}).map(k => [k, window[k]]));
