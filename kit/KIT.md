# KIT — довідник аніматора (версія у kit/VERSION; каталог у картинках — etalons/gallery/page-N.jpg; сторінки 1–9 будує scene.html, 10–17 — scene-2.html, 18–19 — scene-3.html, 20–21 — scene-4.html, 22–24 — scene-5.html, 25–26 — scene-6.html, 27–28 — scene-7.html, 29–30 — scene-8.html, 31–32 — scene-9.html, 33–34 — scene-10.html, 35–36 — scene-11.html, 37 — scene-12.html, 38 — scene-13.html, 39–41 — scene-14.html, 42–44 — scene-15.html, 45–46 — scene-16.html, 47 — scene-17.html, 48 — scene-18.html, 49–50 — scene-19.html)

Сцена = копія `scene-template.html` → `videos/<slug>/scenes/<NN>/scene.html`; правиш лише META і BUILD·SET·TIMELINE·LIVE·SOUND.
`render check` валить: Math.random, своя функція з іменем kit, літерал кольору (#hex, rgb(), hsl(), red…), font-family,
шрифт не з kit, невідомий sfx, накладка твінів, from(), ривок камери, хибна довжина. Свої предмети зі сюжету можна
складати з примітивів kit і токенів. Текст у кадрі — англійською. Подивитись зі звуком: `npm run preview -- <scene.html>`.

## Каркас і правила
- META: `<div id="root" data-title data-start data-duration>` (межі пише `tools/timeline.py`).
- Шари 1920×1080: `#bgFar` (паралакс), `#mid`, `#fg` (розмитий). Їх не анімувати — лише групи всередині.
- Кадр 0 = стан після SET; далі лише `T()`. Час TIMELINE/SOUND — локальний; live() отримує загальний g.
- Рандом: картинка `rnd()`/`rr()`, звук `r()`.

## style.css
Токени: line lw ink txt accent accentDk paper white skin blush hL hM hD hXD wall wall2 roof roofDk glass shoe
smoke smoke2 land landDk stone water waterLt hill hill2 leaf leafLt leafDk fgA fgB.
Розширені (уже є в ролику): soil* board* mud* iron* sky wood* waterDk nWater* night1–4 flame* ember dusk1–3 sun sunHalo desk* cover hair shawl skirt.
Лінії: `.e` контур · `.e2` подвійний (хмари) · `.d` деталь · `.m` світла риска · `.n` без контуру · `.c` персонажі.
Шрифти: `.t-podkova` `.t-golos` `.t-golosB` `.t-unbounded` `.t-caveat` (інших немає).

## engine.js
- `W H DUR PART_START root world cam tl FILTERS` — розміри, довжина, старт у ролику, вузли.
- `$(id)` — елемент за id. `el(parent, tag, attrs, style)` → SVG-елемент.
- `rnd()` 0..1 сідований; `pts(a)` → "x,y x,y".
- `C(s, cx, cy)` — камера: масштаб s, центр кадру в (cx,cy); у SET `gsap.set(cam, C(…))`.
- `T(target, vars, at)` — анімація (tl.to).
- `CAM(at, s, cx, cy, d=1, ease='power2.inOut')` — рух камери; по черзі, 0,6–1,4 с.
- `CUT(at, s, cx, cy)` — склейка плану (2.1.0): миттєва зміна камери, check не рахує її ривком. Потрібен звук (whoosh/click).
- `shake(at, a=10)` — тряска удару 0,19 с.
- `squash(sel, at, sx=1.2, sy=.75, back=.3)` — сплющення й відскок.
- Сцена оголошує `function live(g, cx, cy, s)` (щокадру) і `function sound()`.
- Внутрішнє, не викликати: `render fit startAll btn floatEl NS ac SEED SOUNDS_URL`.
- `quiet(a, b)` — свідома тиша режисера: дії в [a, b] не рахуються в рядку silent.
- `FONTS` — дозволені шрифти: Podkova, Golos Text, Unbounded, Caveat (параметр font у TX/buildWord/labelPlate).
- `?t=сек` — кадр; `?check` — самоперевірка; рядки `sounds: N | unique: U | top: name×k, …` і
  `silent: N | t, …` — дії без звуку (старти твінів у межах 0,25 с — одна дія; озвучена, якщо звук від −0,12 до +0,10 с; інформаційно).

## draw.js (усе 1:1 з paraguay-00a; →g = повертає групу)
Примітиви:
- `LWc` = 2.4 — контур персонажів і техніки.
- `rr(a,b)` — сідоване число a…b.
- `P(p,d,tone,cls='e')` заливка+контур · `F(p,d,tone)` без контуру · `Ld(p,d)` деталь · `Lm(p,d)` риска.
- Шляхи: `rectD(x,y,w,h)` · `rectR` (обхід як у кола) · `rrectD(x,y,w,h,r)` · `circleD(cx,cy,r)` · `ellD(cx,cy,rx,ry)` · `archD(x,y,w,h)` арка · `polyD(pts)` · `starPts(cx,cy,R,r,n=5)`.
- `G(p,x,y,s,attrs={},lw=LWc,rot=0)` →g масштаб без зміни товщини лінії · `layer(p,lw,attrs)` →g з товщиною lw.
- `blob(p,circles,tone,extra)` кола з одним контуром · `limb(p,d,tone,wd)` рука/жердина · `leaf(g,x0,y0,x1,y1,w,tone)`.
Текст:
- `buildWord(p, word, {x,y,size=92,font='Podkova',weight=800,fill,maxW})` → літери для typeIn/punchIn.
- `TX(p,x,y,text,size,{font='Podkova',fill,ls,anchor,weight=800})` — рядок.
- `labelPlate(p,x,y,text,size,font,id,plate)` →g#id — підпис з червоним підкресленням (+плашка).
Природа й земля:
- `sun(p,x,y,r)` · `cloud(p,x,y,s)` →g · `hillBand(p,y0,amp,step,tone,x0=-900,x1=3100)` пагорби.
- `palm(p,x,y,s,{trunk,frond,dead,lw})` →g · `tree(p,x,y,s,sway,burnt)` →g · `grass(p,x,y,s)` · `smoke(p,x,y,h,dir)`.
- `river(p)` `street(p)` `rails(p)` — під розкладку 00a (вулиця y≥960, річка x≥1690).
Будівлі (dmg = зруйнована):
- `wing(p,{x,y,w,h=380,roofH=70,windows=2,balc=true,arch,clockAt,awn,dbl,church,tone},dmg)` — будинок.
- Частини: `roof(p,x,y,w,h,dmg)` `shutter(p,x,y,w,h)` `win(p,x,y,w,h,dmg)` `balcony(p,x,y,w,dmg)` `clock(p,x,y,r,dmg)` `archDoor(p,x,y,w,h,dmg)` `doubleDoor(p,x,y,w,h,dmg)` `awning(p,x,y,w,dmg)` `bellTower(p,x,y,dmg)` `crack(p,x,y,h)` `rubble(p,x,y,w)`.
Персонажі й тварини (ноги в 0,0):
- `person(p,x,y,s,hat,dmg,walk,lw=LWc,o={})` →g; hat: top|soldier|brim|scarf|kepi|shako|bicorne; walk — ходьба (libLive).
  XX ст. (1.1.0): hat pilot|peaked|police|cap|fedora|none (зачіска)|marine; 1.6.0: pressure (скафандр); 1.8.0: sailor|beskozyrka (матроси) — убір сам вдягає свій одяг;
  `o`: `{outfit:'flight'|'overalls'|'suit'|'uniform', coat, pants, tie, hatTone, band, hair, back (кепка задом наперед), mood:'grim'|'calm'|'sad', look}`.
  Приклад: `person(mid,x,y,1,'none',false,false,LWc,{outfit:'suit',coat:'var(--ironM)',mood:'grim'})`. Без `o` усе як у 1.0.0.
- `child(p,x,y,s,{toy:'plane'|null, coat, hat, mood})` →g (g.toy, g.arm — махати навколо плеча (10.5,-43)) — дитина ≈ 3 роки, зріст ≈ 92.
- `face(g,cy,sad)` · `hatFn(g,type,o)` · `COAT`/`PANTS`/`OUTFIT` — кольори й одяг за убором.
- **Вміння фігурок (1.2.0)** — person, trooper, child; дві копії фігурки заради погляду чи руки більше не потрібні:
  - Погляд: `T(fig.pose, {look: -4, duration: .2}, at)` — зсув зіниць у тих самих одиницях, що опція `look`; `fig.setLook(v)` — одразу; `fig.eyes` — зіниці.
  - Рука: `T(fig.arm, {rotation: -130, svgOrigin: '12.5 -73', duration: .3}, at)` — права на екрані рука вгору (0 — висить; `fig.armL` — ліва, плече '-12.5 -73',
    кут додатний; у child плече '10.5 -43'). У trooper є лише без `flag`/`item`; у person 'brim' — лише кисть.
  - Предмет у руці: `pocketMirror(fig.hand, 0, 21, .7, {rot: 180, lw: LWc / sФігурки})` — `fig.hand` це група в долоні ((0,0) — долоня), предмет їде й крутиться з рукою.
    Якщо предмет має висіти рівно (бирка на мотузці) — у live(): `const [hx, hy] = fig.handXY();` — долоня в координатах шару фігурки.
  - Хода: `person(…, walk=true)`, `trooper(…, {hat, walk:'live'})`, `child(…, {walk:true})` + `libLive(g)` у live(). Стояти/йти:
    `gsap.set(fig.pose, {walk: 0})` у SET, `T(fig.pose, {walk: 1, duration: .2}, at)` — пішов, `{walk: 0}` — став; сам рух — окремо `T(fig, {x: …}, at)`.
    `fig.pose.pace` — темп (8; дитина 10). `trooper walk:true` лишився як був — застигла поза кроку, libLive її не рухає.
  - Чому `fig.pose`, а не сама фігурка: check не дає двом твінам одного елемента перетинатись у часі, а `pose` — окремий обʼєкт, тож погляд і хода
    не сваряться з `T(fig, {x})`. З тієї ж причини рух і поворот одного предмета — на різних групах-обгортках.
- `dog(p,x,y,s,thin)` · `ox(p,x,y,s,walk)` →g · `cart(p,x,y,s,dmg)` →g · `sack(p,x,y,tone)`.
Техніка й реквізит:
- `train(p,x,y,s,dmg)` →g · `flatcar(p,x,y,s,dmg)` · `wheel(p,cx,cy,r,spokes)`.
- `steamboat(p,x,y,s,dmg)` →g · `waterCover(p,x,y,w,h)` вода поверх корпусу · `pier(p,x,y,w,h,dmg)`.
- `barrel(p,x,y,s,dmg)` · `crate(p,x,y,s)` · `ropeCoil(p,x,y,s)` · `lamppost(p,x,y,h,lit)` · `telegraphPole(p,x,y,h,dmg)`.
Військове (з Paraguay; усі `(p,x,y,s,opts)` →g, земля в 0,0; flip — дзеркало):
- `trooper(p,x,y,s,{side:'al'|'py',walk,look,mood:'grim'|'calm'|'sad',flag,item:'rammer'|'ball'|'linstock'|'aim'})` солдат.
  1.1.0: `{hat, outfit, coat, pants, …}` (ті самі значення, що в person) — сучасна фігурка без рушниці, у взутті; з walk/look/mood.
- `armyRow(p,x,y,s,{w=600,rows=1,dy,grow=1.2,coat,legs,kepi})` шереги війська · `horse(p,x,y,s,{rider=true,flip})` (g.arm).
- `cannon(p,x,y,s,{flip})` (g.wheel, g.puff) · `ballPile(p,x,y,s,{r,rows})` · `supplyPile(p,x,y,s)` · `musket(p,x,y,s,{L,bay,rot})` · `musketStack(p,x,y,s)` · `sabre(p,x,y,s,{rot})`.
- `tent(p,x,y,s,{flip,pennant})` · `campfire(p,x,y,s,{smoke})` (g.flame, g.smoke) · `waterCart(p,x,y,s)` (g.wheel).
- `flagPole(p,x,y,s,{stripes=FLAG_PY,h,w,ch,amp,dir,base})` (g.cloth); `FLAG_PY FLAG_AR FLAG_BR FLAG_UY`; 1.2.0: `FLAG_SU FLAG_US FLAG_JP FLAG_IL FLAG_IQ` (емблема сама).
- `fortress(p,x,y,s,{church})` (g.flag) · `watchTower` · `gabion` · `sandbags(…,{n})` · `fascine` · `ironclad(p,x,y,s,{flip})` (g.smoke) · `graveCross`.
- `bush(p,x,y,s,{tone,hi})` · `reeds` · `smokeCol(p,x,y,s,{h,lean,w,drift})` · `fgClump(p,x,y,s,{tA,tB,mud})` (для #fg).
- `mapSheet(p,x,y,s,{w,h,compass,scale})` (g.content — шар мапи) · `mapPin(…,{r,tone})` · `mapRoute(…,{d,dashed})` (→ path, малюється strokeDashoffset 1→0) · `mapArrow(…,{len,rot,tone})`.
  Увага (1.7.0): `T(path, {strokeDashoffset: 0})` GSAP округлює до цілих px — маршрут зʼявляється стрибком на середині твіну. Щоб малювався плавно: `path.setAttribute('stroke-dashoffset', 1)` у SET і `T(path, {attr: {'stroke-dashoffset': 0}, duration: 1}, at)`.
- `signPost(p,x,y,s,{text,sub})` (g.letters для typeIn) · `placard(…,{text,size,w})` · `treaty(…,{title,sub,names,year})` (g.sigs, g.seal).
XX століття (1.1.0; усі `(p,x,y,s,opts)` →g; сріблястий метал = сірі iron*/smoke2, нових кольорів немає):
- `mig25(p,x,y,s,{view:'side'|'top'|'front', flip, number:'31', shiny, gear=true, pilot=true, stars=true, canopyOpen, chute, flame, tire:'ok'|'burst', rivets, welds})`
  side — ніс праворуч, (0,0) земля під серединою фюзеляжу; top — ніс праворуч, (0,0) центр; front — (0,0) земля під носом.
  `gear:false` — у польоті (без шасі й тіні, фюзеляж на тій самій висоті). `shiny` — уявний блискучий Foxbat (білий, іскри, зуби).
  Частини: g.wingL g.wingR (знімні; у side wingL — дальнє, за фюзеляжем) · g.canopy (side: `rotation` −38 навколо svgOrigin '90 -90')
  · g.chute і g.flame (opacity 0, доки не chute/flame) · g.engines · g.intakes · g.gear · g.noseTire / g.noseTireBurst (міняти opacity)
  · g.sparks (іскри shiny). Номер є лише у side; у front немає сопел, парашута й полумʼя (порожні групи). `rivets`, `welds` — для крупних планів.
- `runway(p,x,y,s,{w=1400,h=72,marks=true,end:'left'|'right'|'both',tone})` (g.marks) — (0,0) лівий верхній кут полотна; техніку ставити на y + h/2·s.
- `radioMast(p,x,y,s,{h=300,wires=true})` (g.mast — валити навколо (0,0); g.light) · `controlTower(p,x,y,s)` (g.beacon)
  · `hangar(p,x,y,s,{w=420,hh=190,open})` (g.doorL, g.doorR — зсувати по x) · `windsock(p,x,y,s,{dir})` (g.sock — гойдати навколо (0,-150)).
- `gauge(p,x,y,s,{min=0,max=3,ticks=6,label='MACH',redFrom,r=64})` — круглий прилад, шкала 270°; g.needle дивиться на min:
  `T(g.needle,{rotation:g.deg(2.8),svgOrigin:'0 0'},at)`; `g.deg(v)` — кут для значення v.
- `magnet(p,x,y,s,{rot})` — підкова, центр (0,0), полюси донизу · `thoughtBubble(p,x,y,s,{w=280,h=170,tail:'left'|'right'|null})` (g.content — вміст, центр 0,0; g.tail).
Kit 1.2.0 (усі `(p,x,y,s,opts)` →g; числові вміння — в `g.pose`, твіняться окремо від самого предмета; нових кольорів немає):
- `fileTag(p,x,y,s,{label:'EXHIBIT A', front:'BIG WINGS', back:'HOLDS UP STEEL', side:'front'|'back', rope=true})` — манільська бирка, 1:1 з «TO: THE WEST» сцени 01;
  (0,0) — центр отвору, бирка праворуч 96×52; довгий напис сам стає у два рядки, зворот — червоним. `g.turn(at, d=.3)` → {mid, end} — перевернути
  (твіни ставить сама); g.flip (scaleX навколо svgOrigin '40 0'), g.front, g.back, g.rope (path: свою мотузку пиши в його `d`).
- `aircraft(p,x,y,s,{type:'f15'|'f4'|'fa18'|'b70'|'b727'|'c5'|'f86', view:'side'|'top', marks:'us'|'jp'|'il'|'iq'|'su'|'kp'|false, flip, gear=true, flame, tone})` —
  у задумі режисера це `jet(…)`; назву змінено, бо готові сцени 13 і 20 мають свою змінну `jet`. side: ніс праворуч, (0,0) — земля під серединою; top: (0,0) — центр.
  Винищувачі ≈ 420 завдовжки (як mig25), b70 ≈ 730, b727 ≈ 660, c5 ≈ 770 — великі зменшені, не в масштабі. Типово знаки us, b727 — jp.
  g.flame (opacity 0, доки не flame) · g.gear · g.engines (b70 top — шість сопел) · g.marks · g.canopy · c5 side: g.nose — відкидний ніс
  `T(j.nose, {rotation: -62, svgOrigin: '300 -150'}, at)`, g.hold — темний отвір за ним. Вигляд спереду — лише b70 (1.3.0, нижче).
- `roundel(p,x,y,s,{mark:'su'|'us'|'jp'|'il'|'iq'|'kp', r=12})` — кокарда, центр (0,0) · `flagTile(p,x,y,s,{stripes:FLAG_*, w=60, h=40})` — плаский прапорець, (0,0) — лівий верхній кут.
- `radarScope(p,x,y,s,{r=120, rings=3, blips:[[.42,-.34]]})` — центр (0,0); g.sweep — промінь: у live() `gsap.set(rs.sweep, {rotation: g * 120 % 360, svgOrigin: '0 0'})`;
  g.blip (перша мітка, гасити opacity), g.blips — усі; координати міток — у частках r.
- `calendarPage(p,x,y,s,{day:'6', month:'SEPTEMBER', year:'1976', pages:[{day,month,year},…]})` — центр ≈ (0,0), 160×196; g.pages — аркуші згори донизу, g.top;
  зірвати: `T(c.pages[0], {rotation: -24, x: -50, y: 260, opacity: 0, svgOrigin: '-70 -62', duration: .5}, at)`.
- Порт: `freighter(p,x,y,s,{flag=FLAG_SU, flip, cargo=true})` — ніс праворуч, (0,0) ≈ ватерлінія, ≈ 500 (g.smoke, g.flag, g.cargo) ·
  `portCrane(p,x,y,s,{flip, load=true, drop=150})` — `T(crane.pose, {drop: 60, duration: 1}, at)` тягне гак (g.hook, g.load, g.jib).
- Електроніка: `vacuumTube(p,x,y,s,{glow})` (g.glow — opacity) · `chip(p,x,y,s,{pins=7, label, burnt})` (g.burn — opacity).
- Реквізит (s = 1 під фігурку s = 1): `pistol({rot, flip, flash})` (g.flash) · `photoCamera({flash})` (g.flash) · `phone({tone})` (g.handset, g.cord) · `pressMics({n=4})`
  · `teletype()` (g.paper — `T(t.paper, {y: -70}, at)` виїжджає; g.lines) · `car({tone, flip})` (g.wheels) · `scaffold({w,h,levels=3,bays=3})` (g.levels — яруси знизу)
  · `magnifier({r=18, rot})` · `ruler({len=160, rot})` · `binoculars()` · `megaphone({flip, waves})` (g.waves) · `padlock({open})` (g.shackle) · `pocketMirror({rot, glint})` (g.glint)
  · `radarDish({crate=true, label})` (g.dish) · `playground({slide=true})` (g.swing — гойдати навколо svgOrigin '0 -150') · `filmReel({tail})` (g.reel)
  · `joystick({wire})` (g.stick — навколо '0 -22'; g.wire) · `bill({title, amount, rows})` (g.amount) · `paperScroll({len=420, h=70, text, open=1})` —
  `gsap.set(sc.pose, {open: 0}); T(sc.pose, {open: 1, duration: 1.2}, at)` · `clothPatch({w, h, tone, rot})`.
- Декорації: `sea({w=1920, h=320, rows=6})` — (0,0) лівий край обрію (g.rows — зсувати по x) · `lighthouse({lit})` (g.beam, g.lamp) · `jpHouse({w, h, tone, roofTone})`
  · `jpTown({w=700, n=5, light=true, lit})` (g.houses, g.lighthouse) · `barrack({w=420, type:'barrack'|'panel', floors=5})` · `spruce({snow=true})` · `taiga({w=1200, n=12, snow})` (g.trees)
  · `nightDesert({w=1920, h=1080, horizon=.62, stars=70, moon})` — готове тло, (0,0) лівий верхній кут (g.stars, g.moon, g.dunes)
  · `situationRoom({w=1920, h=1080, clocks:[…], table})` — готове тло (g.map.content — шар поверх мапи, від її центру; g.clocks, g.table).
- Імена kit не можна брати для своїх змінних на верхньому рівні сцени (`const car = car(…)` — помилка JS): називай `car1`, `truck`, `tagA`.
Kit 1.3.0 (відео про B-70; усі `(p,x,y,s,opts)` →g; нових кольорів немає; без нових опцій усе малюється піксель у піксель як у 1.2.0):
- `aircraft` b70, нове: `view:'front'` — (0,0) земля під носом, розмах ≈ 400, заввишки ≈ 170 (сопел, полумʼя, знаків спереду не видно) · `number:'1'` — номер на ближньому кілі (side)
  · g.finL / g.finR — кілі окремо (сховати opacity) · `tips: 0..65` — кінчики крил опущені на стільки градусів (side, top, front); рух: `T(j.pose, {tips: 65, duration: 1.2}, at)`.
  g.tipL / g.tipR — кінчики, як wingL/wingR у mig25: спереду лівий/правий на екрані, збоку дальній/ближній, згори верхній/нижній (ніс праворуч).
  `const [tx, ty] = j.tipXY('R')` — кінець кінчика в координатах шару літака (бирку на кінчик ставити в live(), як handXY). Шарніри: спереду (±124, −89), згори |y| = 110.
- `aircraft` нові типи (side і top, як решта): `b52` (≈ 620 — коротший за b70, сірий, низ білий; g.engines — 4 гондоли по 2 двигуни, g.pods — кожна окремо; `engines:'old'|'new'|false` — false лишає
  порожні пілони; `only:'engines'` — самі гондоли без літака: з тими самими x, y, s стають рівно під пілони — нові двигуни на гак) · `f104` (≈ 400, голка з коротким прямим крилом,
  g.tail — Т-хвіст окремо) · `bizjet` (Learjet ≈ 300: білий, червона смуга, круглі вікна, баки на кінчиках, двигуни на хвості g.engines, g.tail; типово marks:false). У b52 і bizjet g.flame порожня.
- `missile(p,x,y,s,{type:'icbm'|'sam', flame, rot})` — носом угору, (0,0) — низ сопла; icbm ≈ 300 заввишки (Minuteman, без крил), sam ≈ 230 (g.booster — прискорювач із великими крилами);
  g.flame — вогонь під соплом (opacity 0, доки не flame), g.body — сама ракета; rot — нахил навколо (0,0); у руку — `lw: LWc / s фігурки`.
- `photoPrint(p,x,y,s,{w=240, h=180, border=12, bg='var(--waterLt)', rot})` — знімок у білій рамці, центр (0,0); що завгодно з kit малюй у g.content ((0,0) — центр кадру, зайве обрізається).
- `fireTruck(p,x,y,s,{flip, light, tone})` — пожежна машина збоку, ніс праворуч, (0,0) — земля під серединою, ≈ 230 × 105 (car ≈ 120); g.light — сяйво мигалки (блимати opacity), g.wheels, g.ladder.
- Нові імена kit: `missile`, `photoPrint`, `fireTruck` — свої змінні називай `msl`, `photo1`, `truck1`.
Kit 1.3.1 (виправлення): `crunch` більше не дає постійного зсуву (DC) у доріжці сцени · `bizjet` side — ближній бак на рівні низу фюзеляжу,
  з `gear:false` під черевом нічого немає · `tipXY` дає справжню точку кінчика й при tips 0.
Kit 1.5.0 (відео про Operation Paul Bunyan, Корея 1976; усі `(p,x,y,s,opts)` →g; нових кольорів і товщин немає; усе старе малюється піксель у піксель як у 1.4.0; картинка-звірка — `videos/04-operation-paul-bunyan/out/kit_1.5.0_preview.png`):
- `poplar(p,x,y,s,{state:'full'|'stump', cut:'saw'|'axe', tone, trunk})` — висока вузька тополя, (0,0) — основа, ≈ 355 заввишки. g.fall — усе, що падає (стовбур + гілки + крона), g.crown — крона, g.branches — нижні гілки
  (g.limbs — по одній: «підрізати» `T(t.limbs[0], {scale: 0, opacity: 0, svgOrigin: …}, at)`), g.stump — пеньок (opacity 0, доки не state:'stump').
  Падіння: `T(t.fall, {rotation: 84, svgOrigin: '4 -4', duration: 1.4, ease: 'power2.in'}, at)`, і на тому ж слові `T(t.stump, {opacity: 1, duration: .01}, at)`. state:'stump' — дерево вже зрубане: видно лише пеньок.
- `axe(p,x,y,s,{rot, flip})` — сокира, (0,0) — долоня на руків'ї, голова вгору, лезо праворуч, ≈ 85 завдовжки; у руку: `axe(fig.hand, 0, 0, .8, {lw: LWc / sФігурки})`; g.blade — лезо окремо.
- `chainsaw(p,x,y,s,{rot, flip, run})` — бензопилка, (0,0) — верхня ручка (долоня), шина вправо, ≈ 130 завдовжки; у руку: `chainsaw(fig.hand, 0, 0, .7, {lw: LWc / sФігурки})`.
  g.chain — ланцюг (пунктир: у live() `sw.chain.style.strokeDashoffset = -g * 40`), g.shake — корпус із шиною (дрібна вібрація), g.chips — тирса (opacity 0, доки не run:true).
- `helicopter(p,x,y,s,{type:'huey'|'cobra'|'ch53' (1.13.0, нижче), flip, gear=true, tone})` — збоку, ніс праворуч, (0,0) — земля під серединою полозів, ≈ 410 завдовжки (гвинт 400); gear:false — у польоті (без полозів і тіні).
  g.rotor — головний гвинт (симетричний навколо втулки; крутити в live(): `gsap.set(h.rotor, {scaleX: Math.cos(g * 46)})`), g.disc — розмитий диск (opacity 0; на розкрутці показати диск, g.rotor сховати),
  g.tailRotor — хвостовий (`rotation`), g.hub = [x,y] втулки, g.gear, g.body; huey: g.door (зсувні двері, `T(h.door,{x:-34})`); cobra: g.pods (ракетні блоки), g.turret (гармата під носом).
- `carrier(p,x,y,s,{flip, planes=true, flag=FLAG_US})` — авіаносець збоку, ніс праворуч, (0,0) ≈ ватерлінія посередині, ≈ 860 завдовжки (масштабується як freighter, типово s ≈ .4–.6);
  g.deck, g.island (надбудова), g.radar (антена: scaleX), g.planes (3 винищувачі на палубі; planes:false — порожня), g.flag, g.foam (піна біля борту, зсувати по x).
- `koreaMap(p,x,y,s,{dmz=true, north, south})` — контур півострова, (0,0) — центр, ≈ 175 × 300 (умовна проєкція; у `mapSheet` 560×316 ставити в `m.content` із s ≈ .9). g.north (КНДР), g.south (Півд. Корея + Чеджу), g.dmz — лінія DMZ окремою групою
  (opacity 0, якщо dmz:false). Сумісність із `mapRoute`/`mapPin`: ставити їх на ті самі (x, y, s) і брати точки з `g.xy(lon, lat)` → [x,y] або готових `g.pt` {seoul, pyongyang, panmunjom, busan, incheon, wonsan}:
  `const [a,b] = [k.pt.seoul, k.pt.panmunjom]; mapRoute(m.content, 0, 0, .9, {d: `M ${a} L ${b}`})`.
- Прапори: `FLAG_UN` (світло-блакитне поле water, біла емблема з вінком) · `FLAG_KR` (біле поле, тегеук, чотири триграми) · `FLAG_KP` (синя-біла-червона-біла-синя, зірка в колі) — як решта FLAG_*, емблема сама: `flagTile(p,x,y,s,{stripes: FLAG_KR})`, `flagPole(…,{stripes: FLAG_UN})`.
- `bridge(p,x,y,s,{rails=true})` — короткий бетонний міст через струмок, збоку; (0,0) — вода посередині, ≈ 660 завдовжки з берегами (прольот 428); g.water (ряди брижів), g.deck, g.rail, g.posts.
- `armyTruck(p,x,y,s,{flip, cover=true, tone, canvas})` — військова вантажівка з брезентом, ніс праворуч, (0,0) — земля під серединою, ≈ 300 × 130; cover:false — порожній кузов з бортами; g.wheels (3), g.cover, g.light (фара, opacity 0).
- `bus(p,x,y,s,{flip, tone})` — автобус збоку, ніс праворуч, ≈ 310 × 108; g.wheels, g.door, g.windows.
- Нові імена kit: `poplar axe chainsaw helicopter carrier koreaMap bridge armyTruck bus FLAG_UN FLAG_KR FLAG_KP` — свої змінні називай `tree1`, `axe1`, `saw1`, `heli`, `ship`, `krMap`, `bridge1`, `truck2`, `bus1`.
Kit 1.6.0 (відео 05 про SR-71, шортси short-05 Davy Crockett і short-06 Emu War; усі `(p,x,y,s,opts)` →g; нових кольорів і товщин немає; усе старе малюється піксель у піксель як у 1.5.0;
каталог — `etalons/gallery/page-15.jpg`, `page-16.jpg`; картинка-звірка — `videos/05-sr71-blackbird/out/kit_1.6.0_preview.png` і `kit_1.6.0_preview_vertical.png` (1080×1920)):
- `aircraft({type:'sr71'|'a12', view:'side'|'top'|'front'})` — Blackbird, чорний (ink), ≈ 760 завдовжки (як b70), розмах ≈ 396; (0,0) як у решти aircraft; gear:false — у польоті, висота та сама.
  Опції: `number:'17972'` (червоним на ближньому кілі, side), `pilot:false` — без шоломів, `flame` (форсаж із трьома «ромбами»), `glow` (жар передніх крайок), `drips` (краплі під черевом),
  `bay` (відкритий відсік з обʼєктивом, side), `chute` (гальмівний парашут, side/top). a12 — один ліхтар, без знаків (marks:false), коротша вилиця.
  Частини: g.spikeL / g.spikeR — конуси забірників (side: дальній/ближній; top: верхній/нижній; front: лівий/правий на екрані): виїхати/сховатися `T(j.spikeR, {x: -30}, at)` ·
  g.flame · g.glow · g.drips (g.drops — кожна крапля окремо, падати `T(j.drops[2], {y: 60})`) · g.canopy (sr71 — 2 ліхтарі тандемом, a12 — 1) · g.pilots (білі шоломи — «виринути» scale)
  · g.bay · g.chute · g.gear · g.marks (кокарда) · g.lettering (U.S. AIR FORCE) · g.parts — шматки для тихого розпаду (сцена 09): side — [дальня гондола, хвіст, середина, ніс, ближня гондола з кілем],
  top — [крило L, крило R, хвіст, середина, ніс], front — [корпус, ліве, праве]: `j.parts.forEach((q, i) => T(q, {x: …, y: …, rotation: …, svgOrigin: '0 -80', duration: 2}, at))`.
- `person(…, 'pressure')` / `trooper({hat:'pressure'})` — висотний скафандр: великий білий гермошолом, візор glass на все обличчя (обличчя не видно), порт ironM під візором, золотистий
  комбінезон sun, шланг ironD від грудей, білі рукавиці. Погляд, рука, g.hand, хода — як у всіх фігурок. hatTone — колір шолома.
- `person('brim', …, {hatTone, band})` і `trooper({hat:'brim', hatTone, band})` — 1.6.0: капелюх бере hatTone (темний капелюх до темного одягу), band — стрічка на тулії; coat/pants brim брав і раніше.
  У person 'brim' рук немає (лише кисті), тому солдатам, що носять Lewis, бери `trooper({hat:'brim', …})`. Прямий виклик `hatFn(g, 'brim', o)` бере колір з `brimTone` (hatTone там ігнорується, як і до 1.6.0).
- `ingot(p,x,y,s,{label='Ti', stamp='USSR', rot})` — злиток-трапеція ironL, (0,0) — земля під серединою, ≈ 124 × 46; g.label, g.stamp (червоний штамп; stamp:'' — без), g.stampAt = [22,-15] — центр
  штампа (туди червоне кільце маркера), g.top — верхня грань. Стос: другий злиток на y − 42·s.
- `usaMap(p,x,y,s,{tone})` — 48 штатів, (0,0) — центр, ≈ 474 × 252 (у mapSheet 560×316 — у m.content із s ≈ .95, compass:false). g.land, g.xy(lon, lat), g.pt: la, dc, burbank, palmdale, edwards,
  beale, groom (Area 51), sf, ny, dulles. Маршрут на тих самих (x, y, s), що й мапа, точки з g.pt без перерахунку: `const [a, b] = [us.pt.la, us.pt.dc]; mapRoute(m.content, 0, 0, .95, {d: `M ${a} Q 0 ${a[1] - 130} ${b}`, dashed: false})`.
- `europeMap(p,x,y,s,{w=480, h=256, sea, land, ussr, sweden, frg})` — Балтика й захід СРСР у рамці w × h (рівно в mapSheet 560×316 при s = 1), (0,0) — центр, усе за рамкою обрізано.
  g.ussr (рожевий blush, з Прибалтикою й Калінінградом), g.sweden (sun), g.frg (leaf), g.land (решта), g.lakes, g.border — кордон СРСР суходолом і вздовж берега, червоний пунктир (окрема група: показати,
  сховати, пульсувати), g.xy, g.pt: leningrad, moscow, stockholm, kaliningrad, riga, tallinn, helsinki, gotland, copenhagen, oslo, berlin, hamburg, nordholz, warsaw, minsk, mildenhall.
- `parachute(p,x,y,s,{state:'open'|'ground', hat='pilot', fig:{…}, figure, tones})` — парашут людини. open: купол із 5 секцій white/paper над фігуркою, (0,0) — ноги фігурки, ≈ 330 заввишки
  (фігурка s 1); руки підняті до строп; g.canopy — купол зі стропами, розкриття `gsap.set(pc.canopy, {scale: 0, svgOrigin: '0 0'}); T(pc.canopy, {scale: 1, svgOrigin: '0 0', duration: .4}, at)`
  (росте з рук), g.fig — фігурка (person; fig — її опції: `{hat:'pressure'}` через hat), g.hub = [0,-101]. ground: купол лежить праворуч від (0,0), без фігурки (figure:true — поруч стоїть).
- `stopwatch(p,x,y,s,{r=60, sec, text='00:00', rot})` — секундомір, центр циферблата (0,0), ≈ 140 × 170; g.hand — стрілка (дивиться на 0): `T(sw.hand, {rotation: sw.deg(20), svgOrigin: '0 0'}, at)`,
  g.deg(сек) → кут; g.crown — коронка (натиснути `T(sw.crown, {y: 4})`); g.text — табло, `sw.setText('64:20')`.
- `jeep(p,x,y,s,{flip, tone})` — армійський M38 збоку, ніс праворуч, (0,0) — земля під серединою, ≈ 344 × 108 (колеса r 34; кадр петлі short-05 — s ≈ 2.3–2.6). Біла зірка на капоті (g.star),
  відкинуте вітрове скло, запаска, вихлоп. Фігурки — у g.seatF / g.seatR: `trooper(j.seatF, 0, 0, 1, {hat:'marine', …, lw: LWc / sДжипа})` — над бортом видно від грудей, усе нижче підлоги
  обрізано (щоб «вистрибнути за борт» — сховай фігурку в сидінні й покажи окрему поза джипом). g.wheels (крутити навколо '-88 -34' і '92 -34'), g.exhaust — група на кінці вихлопної труби
  (дим малювати в ній), g.exhaustXY, g.mount = [-70,-82] — місце гармати: `recoillessRifle(p, x + j.mount[0]*s, y + j.mount[1]*s, s, {mount:'jeep', elev: 22})`, g.body.
- `recoillessRifle(p,x,y,s,{size:'small'|'big', mount:'tripod'|'jeep', elev, flip})` — Davy Crockett M28 (small, труба ≈ 190) / M29 (big, ≈ 340); tripod — (0,0) земля під триногою
  (опора на висоті 80 / 112), jeep — (0,0) палуба, коротка тумба. g.tube — труба (крутити навколо опори: `T(rf.tube, {rotation: -22, svgOrigin: '0 0'}, at)`, мінус — дуло вгору; elev — стартовий кут),
  g.tip — група на дулі (снаряд: `atomicRound(rf.tip, 0, 0, k, {lw: LWc / sГармати / k})`), g.back — група за розтрубом (клуб задуву), g.legs, g.pivot.
- `atomicRound(p,x,y,s,{cut, fins=true, rot})` — снаряд M388 «атомний кавун»: яйце leaf зі смугами leafDk, ніс праворуч, (0,0) — кінець штока, ≈ 128 × 44. g.fins — 4 стабілізатори
  (розкрити віялом: `gsap.set(rd.fins, {scale: 0, svgOrigin: '50 0'}); T(rd.fins[i], {scale: 1, svgOrigin: '50 0', duration: .08}, at)`; fins:false — складені), g.trefoil — знак радіації,
  g.halo — жовте сяйво (opacity 0), g.hatAt = [88,-22] — куди садити ковпак. cut:true — розрізаний уздовж: g.top (верхня половина — зняти `T(rd.top, {y: -200, rotation: -20, svgOrigin: '88 0'})`),
  g.bottom, g.core — сіре ядро зі знаком радіації в дротах.
- `coonskinCap(p,x,y,s,{flip})` — ковпак-єнот: хутряний купол mudLt, смугастий хвіст mud/hM ліворуч-донизу; (0,0) — низ ковпака посередині (на голову фігурки: y − 117·s);
  g.tail — гойдати `T(cap.tail, {rotation: 12, svgOrigin: '-22 -14'}, at)`, g.dome. На снаряд: `coonskinCap(rd, rd.hatAt[0], rd.hatAt[1] + 2, k, {lw: LWc / sСнаряда / k})`.
- `emu(p,x,y,s,{flip, walk, look, medal, shadow=true})` — ему, ніс праворуч, (0,0) — земля між лапами, ≈ 120 заввишки (на горі гільз — shadow:false). Частини: g.body (випнути груди:
  scale навколо '-2 -64'), g.neck (шия з головою: дзьобнути, пити `T(e.neck, {rotation: 80, svgOrigin: '20 -76'})`, витягнути вперед на бігу 25–30), g.head (нахил навколо '34 -112'),
  g.eye (кліп: `scaleY .12` навколо '36 -115'), g.pupil, g.legL / g.legR, g.medal (opacity). g.pose: look (±2), walk (0 — стоїть, 1 — хода, 1.5 — «стройовий» крок), pace (8; біг — 16);
  хода — `emu(…, {walk:true})` + `libLive(g)` у live(), як у фігурок.
- `lewisGun(p,x,y,s,{flip, rot})` — кулемет Lewis збоку, дуло праворуч, (0,0) — під пістолетним руків'ям, стоїть на сошках на тій самій землі, ≈ 172 завдовжки. g.drum — диск-магазин
  (окрема група: відпасти й лежати поруч), диск «крутиться» `T(lg.pose, {spin: 6, duration: 1}, at)` (або у live() `lg.pose.spin = g * 4`; g.drumTicks — самі риски), g.bipod, g.gun,
  g.flash — спалах на дулі (opacity 0), g.spring — пружинка (opacity 0; вистрибнути — y/rotation), g.muzzle = [122,-27].
- `casing(p,x,y,s,{rot})` — гільза .303, центр (0,0), ≈ 9 × 24 · `casingHeap(p,x,y,s,{w=720, h=280, seed=7, loose=true, n, k=1.4})` — гора гільз, (0,0) — середина основи;
  свій сідований рандом (seed), тому гора однакова в будь-якій сцені (кадр петлі піксель у піксель); g.grow — виростити `gsap.set(h.grow, {scaleY: 0, svgOrigin: '0 0'}); T(h.grow, {scaleY: 1, svgOrigin: '0 0'}, at)`,
  g.loose — розсипані біля підніжжя. Ему на вершину: `emu(p, x, y - h·s + 12, …, {shadow: false})`.
- `medal(p,x,y,s,{loop, rot})` — медаль: стрічка accent/paper, диск sun зі зіркою ink; (0,0) — верх стрічки, ≈ 24 × 46; loop — довжина стрічки-петлі на шию (0 — без);
  g.ribbon, g.disk, g.glint (opacity 0); гойдати весь предмет навколо (0,0); у руку `medal(fig.hand, 0, 0, .7, {lw: LWc / sФігурки})`; на ему — `emu(…, {medal: true})`.
- Нові імена kit: `ingot usaMap europeMap parachute stopwatch jeep recoillessRifle atomicRound coonskinCap emu lewisGun casing casingHeap medal` — свої змінні називай `ti1`, `us1`, `eu1`, `chute1`,
  `sw1`, `jeep1`, `rifle1`, `round1`, `cap1`, `emu1`, `gun1`, `case1`, `heap1`, `medal1`.
Kit 1.7.0 (відео 05 про SR-71, рішення власника 21.11; усі `(p,x,y,s,opts)` →g; нових кольорів і товщин немає; усе старе малюється піксель у піксель як у 1.6.0;
каталог — `etalons/gallery/page-17.jpg`; картинка-звірка — `videos/05-sr71-blackbird/out/kit_1.7.0_preview.png`):
- `aircraft({type:'u2', view:'side'|'top'})` — U-2 (1960): темний ironXD, типово без знаків (`marks:'us'` — кокарди), фюзеляж ≈ 340, розмах ≈ 665 (≈ 2 × довжини); (0,0) як у решти aircraft.
  side — шасі-«велосипед» (головне під носом, хвостове, «pogo» під ближнім крилом); gear:false — у польоті, висота та сама; flame — вихлоп одного двигуна. Вигляду спереду немає.
  Частини: g.wingL / g.wingR — крила окремо (top: верхнє / нижнє, ніс праворуч; side: дальнє / ближнє), корені g.rootL / g.rootR = [x,y] — відламати
  `T(j.wingR, {x: 60, y: 150, rotation: 70, svgOrigin: j.rootR.join(' ')}, at)` · g.tail (кіль) · g.canopy · g.engines (сопло) · g.flame · g.gear · g.marks (у top кокарди сидять на крилах і їдуть із ними).
- `thermometer(p,x,y,s,{min=0, max=500, step=100, unit='°F', value=min, plate=true, text})` — термометр як у сцені 03 відео 05 (на картинці-звірці стара й нова поруч): (0,0) — центр кульки,
  трубка ≈ 40 × 284 угору, поділки з підписами через step праворуч, плашка градусів над трубкою (text, типово `${max}${unit}`; під довгий напис ширшає). g.column — стовпчик:
  росте `T(th.column, {scaleY: th.lvl(800), svgOrigin: '0 0', duration: .3}, at)`; g.lvl(v) → scaleY для значення v (на старті стоїть value), g.topY(v) → y верхівки стовпчика;
  g.plate — окрема група (впасти згори: `gsap.set(th.plate, {y: -300, opacity: 0})`, потім `T(th.plate, {y: 0, opacity: 1, duration: .2}, at)` і squash), g.text, `th.setText('600°F')`, g.tube, g.bulb, g.ticks.
- `buickCart(p,x,y,s,{flip, label='BUICK', plates=true, shaft=0, reach=160, tone})` — пусковий візок «Buick» (AG330): платформа ironD на 4 колесах, два мотори V8 (блок ironM, червоні клапанні
  кришки, повітряний фільтр, вихлопний патрубок, біла табличка BUICK), між ними редуктор із вертикальним валом. Тягло праворуч, (0,0) — земля під серединою, ≈ 340 × 150 (вал складено).
  g.engines — [лівий, правий] (тремтіти `T(c.engines[0], {y: -3, duration: .05}, at)`) · g.plates — таблички (plates:false — сховані; вистрибнути: scale навколо svgOrigin `c.plateAt[i]`)
  · g.exhaust — групи на зрізах патрубків (дим малювати в них; g.exhaustXY) · g.wheels — [дальнє ліве, дальнє праве, ближнє ліве, ближнє праве] (ближні крутити навколо '-104 -19' і '104 -19')
  · вал до сопла: `T(c.pose, {shaft: 1, duration: .6}, at)` — висувається на reach угору, `c.shaftTop()` → [x,y] верхівки; g.shaft — висувна труба · g.body — платформа.
  Під гондолою `aircraft({type:'sr71'})` із масштабом S (шасі випущене): візок s ≈ .32·S (як справжній — у 7 разів коротший за літак), `c.pose.shaft = .19` — вал упирається в гондолу.
- fx.js 1.7.0: `ringMark` — червоне кільце маркером; `counter` — 3–4 цифри і швидкий прокат `roll` (розділ fx.js нижче).
- Нові імена kit: `thermometer buickCart ringMark` — свої змінні називай `th1`, `cart1`, `ring1`.
Kit 1.8.0 (відео 06 про B-59 і Карибську кризу; усі `(p,x,y,s,opts)` →g; нових кольорів і товщин немає; усе старе малюється піксель у піксель як у 1.7.0;
каталог — `etalons/gallery/page-18.jpg`, `page-19.jpg` (файл `scene-3.html`); картинка-звірка — `videos/06-arkhipov-b59/out/kit_1.8.0_preview.png` і `kit_1.8.0_preview_vertical.png`):
- `submarine(p,x,y,s,{view:'side'|'top', surfaced, cutaway, snow, lamp, hatch, periscope=true, snorkel=true, antenna=true, star=true, number, tone, flip})` — радянський дизельний
  проєкт 641 «Foxtrot»: довгий темний корпус ironXD, висока вузька рубка ближче до носа, леєр, шпигати, гвинт і перо руля; ≈ 630 × 70 (+ рубка 90, щогли до 180 над віссю).
  side: ніс праворуч, (0,0) — середина корпусу на осі; top: (0,0) — центр, ≈ 630 × 52. `surfaced` — на поверхні: вісь = ватерлінія, нижня половина схована (g.below), біля ватерлінії
  піна (g.foam); без нього — увесь під водою, з корми бульбашки (g.bubbles). `cutaway` (side) — розріз на 5 відсіків g.compartments = [торпедний (3 апарати, запасні торпеди),
  центральний пост (перископ, драбина в рубку, стіл, прилади), батарейний (койки), дизельний (2 дизелі), кормовий (електромотор)], g.battery — банки під палубою (g.cells);
  корпус у розрізі завжди цілий (воду спереду — сценою). Щогли g.periscope / g.snorkel / g.antenna: сховати `T(sub.periscope, {y: sub.mastDrop.periscope}, at)`, висунути `{y: 0}`.
  g.lamp — сигнальний ліхтар (opacity) · g.hatch — люк рубки `T(sub.hatch, {rotation: -110, svgOrigin: sub.hatchAt}, at)` · g.snow — сніг (танути opacity) · g.props — гвинти (у live()
  `sub.props.forEach(q => gsap.set(q, {scaleY: Math.cos(g * 30)}))`) · g.sail, g.hull. Люди на містку — у g.bridge ((0,0) — підлога містка, нижче кромки рубки обрізано, x −120…60):
  `person(sub.bridge, 0, 0, 1, 'peaked', false, false, LWc / (s * sub.bridgeK), {…})`.
- `subInterior(p,x,y,s,{w=1920, h=1080, shaft, shaftX=w/2, shaftH=h·0,8, lamps=3, lit=true, door=true})` — готове тло відсіку (як situationRoom), (0,0) — лівий верхній кут: склепіння стелі,
  вигнуті шпангоути, труби, вентилі-штурвали (g.wheels / g.wheelAt), прилади (g.gauges), щиток, кругла задрайка праворуч (g.door — стулка, g.doorAt — центр проходу), підлога g.floorY ≈ h·0,86.
  Лампи g.lamps — гойдати `T(r.lamps[0], {rotation: 8, svgOrigin: r.lampAt[0]}, at)`, g.glows — їхнє світло. `shaft:true` — вертикальна шахта рубки з вузькою драбиною (g.ladder) від підлоги
  вгору за межі тла до люка на y = −shaftH (g.hatch: `T(r.hatch, {rotation: -100, svgOrigin: r.hatchAt}, at)`; g.shaftTop); для вертикалі — `{w: 1080, h: 1920, shaft: true}`.
- `torpedoRoom(p,x,y,s,{w=1920, h=1080, open:[номери], lit=true, wash=0, spares=true})` — тло носового торпедного відсіку: переборка з 6 апаратами 3 × 2 (номери 1–3 угорі, 4–6 унизу),
  червона лампа тривоги (g.lamp — світло, opacity), лебідка (g.winch — візок, g.hook — ланцюг із гаком), ложемент унизу (g.rack, g.rackAt — центр торпеди «у ніс»), запасні торпеди на
  бічних стелажах (g.spares), g.wash — червона заливка всього тла (opacity = wash). Кришки g.doors[i]: відчинити `T(tr.doors[i], {scaleX: .14, svgOrigin: tr.hingeAt[i]}, at)`;
  g.locks[i] — колесо-замок (крутити навколо tr.tubeAt[i]); g.tubes[i] — група в отворі за кришкою, обрізана по колу, (0,0) — центр:
  `torpedo(tr.tubes[0], 0, 0, k, {view: 'front', nuclear: true, lw: LWc / s / k})`, k = tr.tubeR / 18.
- `torpedo(p,x,y,s,{view:'side'|'front', nuclear, split, label, glow, rot, flip})` — торпеда 533 мм: side — ніс праворуч, (0,0) — середина осі, ≈ 416 × 36 (g.r = 18; на ложе — y − 18·s),
  хрестові стабілізатори, два співвісні гвинти (g.props); front — коло r 18 (у ніс). `nuclear` — бойова частина ironL із червоним поясом і знаком радіації; `split` — бойова частина
  відсунута на 70 вперед: зістикувати `T(t.warhead, {x: 0, duration: .5}, at)`; `label:'1'` — номер на борту (g.label); g.halo — жовте сяйво знака (opacity; glow:true — видно), g.body, g.trefoil.
- `destroyer(p,x,y,s,{view:'side'|'top', number, flag=FLAG_US, lamp, beam, foam=true, tone, flip})` — американський есмінець класу Fletcher (1940–50-ті: Beale, Cony, Murray): сірий корпус ironL,
  дві башти (g.guns, повертати навколо d.gunAt[i]), дві труби (g.smoke — дим над ними, d.smokeAt), щогла з радаром g.radar (side — scaleX, top — rotation навколо d.radarAt),
  сигнальний ліхтар на крилі містка g.lamp (блимати opacity), прожектор g.beam (конус, opacity; повертати навколо d.beamAt), бомбоскидач на кормі g.rack (g.drums — бочки, d.rackAt),
  прапор на кормі g.flag, бурун і слід g.foam. side: ніс праворуч, (0,0) ≈ ватерлінія посередині, ≈ 580 × 230; top: (0,0) — центр, ≈ 580 × 58. Бортовий номер на носі не дзеркалиться.
  Фігурка на крилі містка: `trooper(p, x + d.wingAt[0]*s, y + d.wingAt[1]*s, .2*s, {hat: 'sailor', …})`.
- `patrolPlane(p,x,y,s,{view:'side'|'top', gear=true, marks='us', beam, flash, tone, flip})` — протичовновий P2V «Neptune»: два поршневі мотори з гвинтами на прямому крилі, дві малі реактивні
  гондоли, засклений ніс, «жало» на хвості, обтічник радара під черевом, NAVY; (0,0) як у aircraft (side — земля під серединою, gear:false — у польоті; top — центр, розмах ≈ 440).
  g.props — гвинти (`pp.props.forEach(q => gsap.set(q, {scaleY: Math.cos(g * 50)}))`; g.discs — розмиті диски), g.beam — конус прожектора під крилом (opacity; навколо pp.beamAt), g.lamp,
  g.flash — спалах фотоапарата під черевом (opacity), g.gear, g.marks.
- `practiceCharge(p,x,y,s,{flash, bubbles, rot})` — навчальний глибинний заряд завбільшки з гранату: темний циліндрик із кільцем, (0,0) — центр, ≈ 13 × 26; g.flash — підводний спалах,
  g.bubbles — кільце бульбашок (обидва opacity 0, доки не flash/bubbles); у руку: `practiceCharge(fig.hand, 0, -4, 1, {lw: LWc / sФігурки})`.
- `envelope(p,x,y,s,{w=120, h=76, flap:'closed'|'open', seal=true, tone, rot})` — зворот конверта з сургучем, (0,0) — центр. g.flap — клапан (закрити: `T(e.flap, {scaleY: 1, svgOrigin: e.flapAt}, at)`),
  g.seal — червона печатка (squash навколо e.sealAt), g.inside — між задньою стінкою й кишенею (вкладене ховається за кишеню), e.tagAt — дірочка для бирки:
  `fileTag(p, x + (e.tagAt[0] + 6)*s, y + (e.tagAt[1] + 56)*s, s, {…})`.
- `folder(p,x,y,s,{w=230, h=170, tab='B-59', tabX=.5, label='', open=0, paper=true, tone, rot})` — манільська тека, (0,0) — центр; язичок із підписом (g.tab), наклейка на обкладинці
  (label; null — без), аркуш усередині; g.cover — обкладинка відкидається ліворуч через корінець: `T(f.pose, {open: 1, duration: .5}, at)`; g.content — вміст ((0,0) — центр, під обкладинкою).
  Заливки суцільні — дві теки, покладені одна на одну, не просвічують.
- `headphones(p,x,y,s,{tone, band, cord=true, top=-124, rot})` — навушники як убір: координати фігурки ((0,0) — ноги). На фігурку: `headphones(fig, 0, 0, 1, {lw: LWc / sФігурки})` —
  у person самі сідають у тулуб і хитаються з ним; поверх убору ('cap'…). g.cupL / g.cupR — чашки (зняти: `T(h.cupR, {rotation: -40, svgOrigin: '18 -106'}, at)`), g.band, g.cord.
  Окремо на столі: `headphones(p, x, y + 100*s, s, {rot})` — центр дужки в (x, y).
- `caribbeanMap(p,x,y,s,{wide, w=480, h=256, sea, land, cuba, ring=true, dc})` — Флорида, Куба (рожева blush), Багами, Гаїті, Ямайка, Атлантика зі Саргасовим морем у рамці w × h
  (рівно в mapSheet 560×316 при s = 1), (0,0) — центр, усе за рамкою обрізано; `wide:true` — уся Північна Атлантика від Кольського півострова до Кариб (СРСР рожевий, g.ussr;
  у mapSheet — compass:false, бо Кола у правому верхньому куті). g.cuba, g.florida (у wide — уся Північна Америка), g.land, g.sargasso, g.ring — лінія карантину (500 миль навколо мису
  Майсі, червоний пунктир), g.washington — стрілка до Вашингтона з верхнього краю (dc:true; у wide — точка). g.xy(lon, lat); g.pt: miami, keywest, havana, banes, maisi, cuba, sargasso,
  washington, bermuda, kola, murmansk, northcape, faroes, azores (останні — для wide). Маршрут: `mapRoute(m.content, 0, 0, s, {d: `M ${c.pt.kola} Q … ${c.pt.sargasso}`})`.
- Убори `person(…, 'sailor')` / `trooper({hat:'sailor'})` — білий американський «dixie cup» (одяг sailor: темна форма, білий виріз, чорна хустка) і `'beskozyrka'` — радянська безкозирка
  (біле донце, чорний околиш із золотими літерами, зірка, дві стрічки праворуч; одяг telnyashka: темна форменка, смугаста тільняшка, гюйс, ремінь із бляхою). hatTone — колір донця /
  шапочки; outfit можна перебити (`{outfit: 'overalls'}`). Погляд, рука, хода — як у всіх фігурок.
- Нові імена kit: `submarine subInterior torpedoRoom torpedo destroyer patrolPlane practiceCharge envelope folder headphones caribbeanMap` — свої змінні називай `sub1`, `room1`, `tRoom`,
  `torp1`, `dd1`, `p2v`, `charge1`, `env1`, `file1`, `phones1`, `carib1`. Не бери для змінних і `r` (звуковий рандом): `const tr = torpedoRoom(…)`.
Kit 1.9.0 (відео 06, друга черга, і шортси 07–09; усі `(p,x,y,s,opts)` →g; нових кольорів і товщин немає; усе старе малюється піксель у піксель як у 1.8.0, функції 1.8.0 без нових опцій — теж;
каталог — `etalons/gallery/page-20.jpg`, `page-21.jpg` (файл `scene-4.html`); картинка-звірка — `videos/06-arkhipov-b59/out/kit_1.9.0_preview.png` і `kit_1.9.0_preview_vertical.png`):
- `arcticMap(p,x,y,s,{w=480, h=256, k, poleY, lon0=-170, sea, land, alaska, ussr, ice})` — полярна мапа: азимутальна проєкція від полюса, меридіан lon0 дивиться вниз — Аляска праворуч унизу
  (sun), Чукотка ліворуч (СРСР blush), далі Сибір ліворуч і вгору, Канада й Гренландія праворуч (land), Північний Льодовитий океан water з плямами криги (white). Рамка w × h (рівно в mapSheet
  560×316 при s = 1; у mapSheet — compass:false), (0,0) — центр, усе за рамкою обрізано; полюс у (0, poleY) (−0,36·h), k — пікселів на градус широти. Вертикальна мапа шортса — `{w: 520, h: 760}`
  (полюс біля верхнього краю, Аляска праворуч унизу; щоб протока йшла діагоналлю, як у задумі short-08, — `lon0: -180`). Групи: g.land, g.alaska, g.ussr, g.ice, g.pole, g.border — кордон
  СРСР — США (лінія 1867 р.: від полюса меридіаном через протоку, далі на південний захід; червоний пунктир окремою групою — спалахнути, пульсувати). g.xy(lon, lat); g.pt: eielson, fairbanks,
  galena, kotzebue, nome, barrow, barter, pole, anadyr, pevek, chukotka, dezhnev, wrangel, bering. Маршрут — на тих самих (x, y, s): `mapRoute(m.content, 0, 0, 1, {d: `M ${a.pt.eielson} Q … ${a.pt.pole}`})`.
- `aircraft({type:'mig17', view:'side'|'top'})` — МіГ-17/19 1950-х (не mig25): круглий забірник у носі, стрілоподібне крило з гребенями, високий стрілоподібний кіль зі стабілізатором на третині висоти,
  краплеподібний темний ліхтар; ironL, червоні зірки (marks 'su'), без номера; ≈ 380 завдовжки, розмах ≈ 324. flame, gear — як у решти aircraft; g.flame, g.gear, g.engines, g.canopy, g.marks.
- `aircraft({type:'f102', view:'side'|'top', bay, glow})` — F-102 «Delta Dagger»: трикутне крило-дельта без горизонтального оперення, високий кіль, темний гострий обтічник, бічні забірники; smoke2, знаки us;
  ≈ 440 (більший за МіГ), розмах ≈ 244. Відсік (side): `T(j.pose, {bay: 1, duration: .25}, at)` — стулка відкидається донизу (g.bay); g.missile — ядерний Falcon (білий, червоний поясок,
  знак радіації g.trefoil): висунути під стулку `T(j.missile, {y: j.missileDrop}, at)`; g.halo — сяйво знака (opacity 0; glow:true — видно); `bay:true` — відчинено й висунуто з кадру 0.
- `radioSet(p,x,y,s,{tone, lit=true, tune=.35, waves, flip, rot})` — приймач 1960-х: ящик із ручкою, шкала з рисками й червоною стрілкою, дві ручки, решітка гучномовця; (0,0) — низ посередині,
  ≈ 124 × 92 (біля фігурки s 1 — на столі). Стрілка: `T(r.pose, {tune: .9, duration: 1.5}, at)` (0 — лівий край шкали, 1 — правий; g.needle); g.knobs (крутити навколо r.knobAt[i]),
  g.glow — світло шкали (lit:false — темна шкала), g.waves — дуги звуку (opacity 0, доки не waves; g.waveArcs — кожна), g.waveAt — центр гучномовця (звідти вистрибує балалайка).
- Убори `person(…, 'ushanka')` / `trooper({hat:'ushanka'})` — хутряна шапка-вушанка з червоною зіркою (хутро smoke2 = hatTone, верх ironD = band), одяг uniform, кітель fgA;
  `'parka'` — капюшон парки накинуто: хутряне кільце навколо обличчя, видно лише очі, одяг parka (ironD) сам. Одяг `{outfit:'parka'}` з іншим убором — та сама парка з відкинутим капюшоном
  (хутряний комір і поділ, кишені): `trooper(p,x,y,s,{hat:'ushanka', outfit:'parka'})`. Погляд, рука, хода — як у всіх фігурок.
- `skis(p,x,y,s,{poles=true, rot, flip, tone})` — пара лиж (носки загнуті праворуч) і палиці; (0,0) — середина лиж на верхній поверхні, ≈ 160 завдовжки під фігурку s 1. Стати на лижі:
  `skis(p, x, y, s, {poles: false})`, потім фігурка на тих самих x, y; сторч у пісок — `rot: -90`; за спиною на плечі — `skis(p, x + 6*s, y - 70*s, .8*s, {rot: -20})` перед самою фігуркою (фігурка закриває лижі). g.skis (g.near, g.far), g.poles.
- `whiteHouse(p,x,y,s,{lit, flag=true, tone})` — північний фасад Білого дому: портик із 4 колонами й фронтоном, двері з напівкруглим вікном, ліхтар на ланцюгу, сходи, два крила з вікнами
  (трикутні й лучкові сандрики), балюстрада, прапор FLAG_US на даху. (0,0) — земля посередині, ≈ 872 × 332 (з прапором ≈ 400). g.windows — світло вікон (opacity; lit:true — видно),
  g.panes — кожне вікно окремо, g.lamp — світло ліхтаря, g.door, g.columns, g.flag (flagPole; g.flag.cloth), g.roofY.
- `airForceCross(p,x,y,s,{rot, loop, glint})` — бронзовий хрест з орлом у вінку на стрічці water з білими й червоними смужками (як medal: (0,0) — верх стрічки, ≈ 46 × 76; loop — петля на шию);
  g.ribbon, g.cross, g.glint. `foldedFlag(p,x,y,s,{rot, shadow=true})` — трикутник складеного прапора США (glass, білі зірки), (0,0) — середина основи, ≈ 120 × 60; g.stars.
  Хрест на прапор: `foldedFlag(p, x, y, s); airForceCross(p, x, y - 72*s, s)`.
- `fileCabinet(p,x,y,s,{drawers=4, labels, locked, open, plate, tabs, tone, front, w=112, dh=52})` — металева шафа справ, (0,0) — підлога посередині, ≈ 112 × 234. labels — написи карток,
  locked — номери шухляд на замку ([4] — нижня; padlock на вушках, g.locks[i]), open — відчинені з кадру 0, plate — латунна табличка згори ('' — порожня; g.plate, g.plateAt),
  tabs — язички тек у шухлядах ([[], ['MIG-25','XB-70']]). g.drawers[i] — шухляда згори вниз: `T(fc.drawers[0].pose, {open: 1, duration: .6}, at)` — лице їде ближче й униз, видно нутро з язичками;
  у кожної .front, .inside, .content (свої речі: (0,0) — середина переднього краю нутра), .glow (тепле світло, opacity 0). g.cards[i], g.cardAt[i] — центр картки (друкувати свій напис).
- `balance(p,x,y,s,{tilt, tone, dk})` — латунні ваги-коромисло: стійка, покажчик, дві шальки на ланцюжках; (0,0) — підставка посередині, ≈ 270 × 166. Вантаж ставити в g.trayL / g.trayR
  ((0,0) — середина краю шальки, їде з шалькою): `missile(b.trayL, -9, 0, .16, {lw: LWc / s})`. Нахил: `T(b.pose, {tilt: -12, duration: .6, ease: 'sine.inOut'}, at)` (мінус — ліва нижче; 0 — рівно);
  g.beam, g.panL, g.panR. Висіти з труби (сцена 03) — малюй сцена над стійкою.
- `hatProp(p,x,y,s,{type='beskozyrka', view:'side'|'top', hook, ribbons:'down'|'table', hatTone, band, rot})` — убір окремим предметом (будь-який убір фігурок: 'beskozyrka', 'peaked', 'sailor',
  'ushanka', 'cap', 'pilot', 'police', 'fedora' …), розмір як на фігурці s 1. side — (0,0) низ убору; top — вид згори, (0,0) — центр (кашкет на столі в сцені 14); hook:true — висить на стінному
  гачку, (0,0) — гачок (безкозирки в казармі, сцена 04). g.hat, g.ribbons (гойдати навколо svgOrigin h.ribbonAt), g.hook.
- `signalLamp(p,x,y,s,{open=0, beam=true, flip, rot, tone})` — ручний сигнальний ліхтар із жалюзі: корпус, кругле скло з планками, пістолетне руків'я, приціл; скло праворуч; (0,0) — долоня,
  ≈ 84 × 72 (у руку s ≈ .45: `signalLamp(fig.hand, 0, 0, .45, {lw: LWc / sФігурки})`). Спалах: `T(l.pose, {open: 1, duration: .06}, at)` і `{open: 0}` за .3 с; g.slats, g.light, g.beam (g.beamAt).
- `compass(p,x,y,s,{heading, card, rot})` — магнітний компас приладової дошки: квадратний фланець із гвинтами, біла картка N E S W (N червона), стрілка accent / ironL; (0,0) — центр, ≈ 150 × 150.
  g.needle — крутити дзиґою `T(c.needle, {rotation: 1080, svgOrigin: '0 0', duration: .8}, at)`; g.card, g.glass, g.body.
- `balalaika(p,x,y,s,{rot, tone})` — трикутна балалайка: (0,0) — низ корпусу, ≈ 68 × 144 (фігурці в руки s ≈ .4); g.strings (тремтіти), g.body, g.neck.
- `sledgehammer(p,x,y,s,{rot, flip, tone})` — кувалда: (0,0) — кінець руків'я (крутити навколо нього), голова вгорі, ≈ 56 × 106; у руку `sledgehammer(fig.hand, 0, 8, .7, {rot, lw: LWc / sФігурки})`; g.head, g.handle.
- `steelDrum(p,x,y,s,{window, tone})` — велика сталева бочка стоячи (ironM, два обручі-ребра, кришка з пробкою); (0,0) — підлога посередині, ≈ 152 × 216. g.window — прямокутний виріз
  (opacity 0, доки не window), g.content — вміст вирізу ((0,0) — низ вирізу посередині; фігурки s ≈ .6), g.dents — 4 вм'ятини (кожна opacity 0, показувати по одній),
  g.rings — кола «дзвону» (opacity 0; g.ringList — кожне, розходяться scale від svgOrigin g.ringAt), g.body, g.lid.
- `torpedoTube(p,x,y,s,{open, handle=true, lever})` — двері торпедного апарата крупно (як у torpedoRoom), вигляд спереду; (0,0) — центр отвору, R 120 (Ø з фланцем ≈ 290), завіса ліворуч,
  праворуч — важіль пуску з червоною кулькою. Переборку навколо малює сцена. `T(tt.door, {scaleX: .14, svgOrigin: tt.hingeAt}, at)` — відчинити; g.wheel — колесо-замок (крутити навколо '0 0');
  g.bore — група в отворі, обрізана по колу: `torpedo(tt.bore, 0, 0, k, {view:'front', nuclear: true, lw: LWc / s})`, k = tt.boreR / 18 · .9; g.handle — важіль
  (`T(tt.handle, {rotation: 70, svgOrigin: tt.handleAt}, at)`), g.ball, g.ballGlow (сяйво кульки, opacity 0), g.handleXY() → [x,y] кульки в координатах шару.
- Нове у функціях 1.8.0 (без цих опцій вони малюють те саме, що й у 1.8.0):
  · `submarine({type:'k19'})` — атомний K-19 (проєкт 658): довга рубка (місток спереду, три шахти ракет із кришками), без шноркеля (g.snorkel порожня); у розрізі замість дизелів — реактор;
    g.reactorAt = [−120,−34] — палуба над реактором (струмінь пари), g.trefoil / g.halo — знак радіації на корпусі (opacity 0; trefoil:true / glow:true). Тон K-19 — сценою: `tone: 'var(--ironM)'`.
  · `submarine({xray:true})` — g.xray: «рентгенівське вікно» в носовій частині (opacity 0 без xray): три торпеди в апаратах, середня ядерна (g.xrayTorpedo, її .halo — сяйво), g.xrayAt, g.xrayIn.
    g.star — червона зірка на рубці окремою групою (squash, opacity).
  · `destroyer`: g.bridge — місце для фігурки на крилі містка, g.deck — на кормі біля бомбоскидача (g.bridgeAt, g.deckAt): `trooper(dd.bridge, 0, 0, 1, {hat:'sailor', lw: LWc / (s * dd.bridgeK)})`;
    g.racks — те саме, що g.rack (стелаж-бомбоскидач із бочками g.drums).
  · `subInterior({section:true})` — поперечний переріз корпусу («бочка», сцена 09): темна вода з бульбашками (g.water, g.bubbles), товсте сталеве кільце із заклепками (g.ribs[0]), настил
    на нижній третині (g.floorY) з банками батареї під ним, труби з вентилями вздовж вигину (g.wheels, g.wheelAt), прилад зі стрілкою (g.needles — смикати навколо g.needleAt[0]), лампа на дроті
    вгорі по центру (g.lamps[0], g.glows[0], g.lampAt[0]), g.hoops — привид обручів бочки (opacity 0 → .35), g.center, g.R. `bench:true` — лава вздовж борту ліворуч (g.bench, g.benchY — сидіння).
    `red` (0..1) / g.red — шар аварійного червоного світла (opacity) у будь-якому варіанті; g.ribs — шпангоути (групи).
- Відповідність назв із задумів шортсів (як у bible → як у kit): beringMap → `arcticMap({w: 520, h: 760})` · migEarly → `aircraft({type:'mig17'})` · f102 → `aircraft({type:'f102'})`
  (g.bay — стулка, g.missile, g.trefoil, g.halo) · compass → `compass` · balalaika → `balalaika` · sledgehammer → `sledgehammer` · steelDrum → `steelDrum` (barrel не підходить: дерев'яна, мала,
  без вирізу) · torpedoTube → `torpedoTube` · submarine g.xray, g.star → `submarine({xray})`, g.star · destroyer g.bridge / g.deck / g.racks → ті самі імена (g.racks = g.rack)
  · subInterior g.lamp → g.lamps[0], g.light → g.glows[0], g.red, g.ribs → ті самі; «лава вздовж борту» → `bench:true`. Розміри шортсів — масштабом s (напр. човен ≈ 900 → s ≈ 1.43).
- Нові імена kit: `arcticMap radioSet skis whiteHouse airForceCross foldedFlag fileCabinet balance hatProp signalLamp compass balalaika sledgehammer steelDrum torpedoTube` — свої змінні називай
  `arc1`, `radio1`, `skis1`, `wh1`, `afc1`, `flag1`, `cab1`, `scales1`, `cap1`, `lamp1`, `comp1`, `bal1`, `hammer1`, `drum1`, `tube1`.
Kit 1.10.0, частина 1 (на іншому компʼютері звалась 1.8.0; шортс про Operation Moolah, Корея 1953; усі `(p,x,y,s,opts)` →g; нових кольорів і товщин немає; усе старе малюється піксель у піксель як у 1.7.0;
каталог — `etalons/gallery/page-22.jpg`; картинка-звірка — `videos/short-05-moolah/out/kit-1.6.0.png`):
- `mig15(p,x,y,s,{view:'side', flip, gear=true, pilot=true, canopyOpen, marks:'su'|'kp'|false, number, flame})` — МіГ-15 збоку (вигляду згори/спереду немає): ніс праворуч, (0,0) — земля
  під серединою фюзеляжу, ≈ 330 завдовжки (mig25 ≈ 420, f86 ≈ 370 — усі три в одному масштабі); сріблястий smoke2/ironL. Короткий бочкоподібний фюзеляж, круглий повітрозабірник у носі,
  стріловидне крило з гребенями, високий стріловидний кіль зі стабілізатором угорі. marks 'su' (типово) — червона зірка на кілі; 'kp' — кокарда КНДР на хвостовій частині фюзеляжу;
  number — червоний номер на носі (`number:'2057'`; текст не дзеркалиться з flip). gear:false — у польоті (без шасі й тіні, висота та сама).
  Частини: g.canopy — зсувна частина ліхтаря, відкрити: `T(m.canopy, {x: -46, duration: .6}, at)` (canopyOpen = вже зсунутий на −46; козирок стоїть на місці)
  · g.pilot (голова в шоломі, видно, коли ліхтар відсунуто) · g.gear · g.wingL (дальнє) g.wingR (ближнє) · g.tail (кіль зі стабілізатором) · g.engines · g.intake
  · g.flame (opacity 0, доки не flame) · g.marks (знак і номер).
- `roundel` нове (1.10.0): `mark:'kp'` — кокарда ВПС КНДР: червона зірка в білому кружку, «синє» коло (у палітрі синього немає — темне glass, як у FLAG_KP), червоний обідок.
- `aircraft` нове (1.10.0): `type:'f86'` — F-86 Sabre, side і top, ≈ 370; ті самі опції, що в решти: marks (типово us; інший знак — ще й на кілі), flip, gear, flame, tone, `number` — номер на кілі (side).
  Частини як у f15: g.flame · g.gear · g.engines · g.canopy · g.marks.
- Нове імʼя kit: `mig15` — свої змінні називай `mig`, `mig1`.
Kit 1.10.0, частина 2 (на іншому компʼютері звалась 1.9.0; відео 06 про Project Pluto; усі `(p,x,y,s,opts)` →g; нових кольорів і товщин немає; усе старе малюється піксель у піксель як у 1.8.0;
каталог — `etalons/gallery/page-23.jpg` (файл `scene-5.html`: scene-2 уже біля ліміту check); картинка-звірка — `videos/06-project-pluto/out/kit_1.9.0_preview.png`):
- `missile({type:'slam', view:'side'|'top', flip, rot, flame, exhaust, bay, bombs=3, boosters, cut})` — ракета SLAM (Pluto): горизонтально, ніс праворуч, (0,0) — центр корпусу (не сопло, як у icbm/sam),
  ≈ 700 завдовжки (як b70), товстий корпус ironL 68, підборідний забірник під носом (side), три канарди, хвостові керма, сопло. `rot: -90` — носом угору (вертикальний старт).
  Частини: g.flame (opacity 0, доки не flame) · g.exhaust — радіоактивний вихлоп: цятки leafLt і значки радіації конусом за соплом (opacity 0, доки не exhaust; g.puffs — кожна цятка окремо;
  свій сідований рандом — однаковий у всіх сценах) · g.bay — відсік: проріз, стулка й бомби (opacity 0, доки не bay; відкрити `T(m.bay, {opacity: 1, duration: .15}, at)`)
  · g.bombs — бомби по одній (у відсіку, разом із g.bay): скинути `T(m.bombs[0], {y: 160, rotation: 12, svgOrigin: '-33 24', duration: .8, ease: 'power2.in'}, at)`; bombs — скільки (у ряд, менші, коли багато)
  · g.boosters — [дальній/верхній, ближній/нижній] стартові прискорювачі (opacity 0, доки не boosters; їхній вогонь g.boosterFlames — разом із flame); відпасти
  `T(m.boosters[1], {y: 90, rotation: -10, opacity: 0, duration: .6}, at)` · g.cut — розріз: реактор у потоці повітря (g.core — соти ember, g.air — холодні білі стрілки входять, гарячі виходять; opacity 0, доки не cut)
  · g.body · g.intake · g.fins / g.canards (за корпусом) і g.finNear / g.canardNear (ближні, side).
- `missile({type:'burevestnik', view:'side'|'top', flip, rot, flame, exhaust, booster, wings=1})` — «Буревісник»: тонкий, ironM, ≈ 420 завдовжки, без знаків, (0,0) — центр корпусу.
  Розкладні крила g.wingL / g.wingR (side: лише ближнє g.wingR; top: верхнє / нижнє); `g.pose.wings` 0..1 — розкласти `T(b.pose, {wings: 1, duration: .5}, at)` (0 — складені вздовж корпусу).
  g.intake — забірник знизу (side) · g.fins — X-хвіст · g.booster — стартовий прискорювач за соплом (opacity 0, доки не booster; g.boosterFlame — його вогонь, разом із flame) · g.flame · g.exhaust (g.puffs) · g.body.
- `reactor(p,x,y,s,{onCar, open, glow, flame, exhaust, flip, tone})` — реактор Tory: барабан ironM лежить уздовж, сопло ліворуч, торець праворуч; (0,0) — земля під серединою, ≈ 430 × 160
  (onCar — на сучасній залізничній платформі, ≈ 500 × 220; на рейки kit ставити так само, як train). Частини: g.face — торець, g.tubes — отвори-соти по одному
  («будують»: `gsap.set(r.tubes, {opacity: 0})`, потім `T(r.tubes[i], {opacity: 1, duration: .05}, at)`) · g.hatch — знімна кришка (opacity 0, якщо open; зняти `T(r.hatch, {x: 70, opacity: 0, duration: .5}, at)`)
  · g.glow — розжарені соти ember (opacity 0, доки не glow) · g.plates — [ліва, права] опорні плити · g.flame — вогонь із сопла · g.exhaust (g.puffs) — радіоактивні цятки, як у SLAM
  · g.barrel — барабан із соплом і торцем (без плит і платформи) · g.car · g.wheels — 4 колеса, крутити навколо `g.wheelXY[i]` · g.axis = [0, cy] — вісь барабана.
- `worldMap(p,x,y,s,{tone, lon0=0, sea, frame})` — мапа світу (проєкція Міллера, широти 84° пн. … 58° пд.), (0,0) — центр, ≈ 515 × 258 (у mapSheet 560×316 — у m.content із s ≈ .9, compass:false);
  `lon0: 150` — Тихий океан посередині (материки самі переносяться через край). g.land, g.lakes (Чорне й Каспійське — кольором sea), g.wake (острівець), g.xy(lon, lat), g.pt: nevada, livermore,
  wake, moscow, arctic (= novaya, Нова Земля), barents, nyonoksa, severodvinsk, washington. Маршрут — як у usaMap: на тих самих (x, y, s), точки з g.pt без перерахунку.
- `whiteSeaMap(p,x,y,s,{w=480, h=256, sea, land, labels=true, cities=true})` — Біле море, Кольський півострів і південь Баренцевого в рамці w × h (рівно в mapSheet 560×316 при s = 1), (0,0) — центр,
  усе за рамкою обрізано. Підписи WHITE SEA, BARENTS SEA (g.labels), точки й назви NYONOKSA, SEVERODVINSK, ARKHANGELSK (g.cities, g.names; g.name.nyonoksa … — кожна окремо).
  g.land (тло-суходіл), g.sea, g.islands, g.rivers, g.xy, g.pt: nyonoksa, severodvinsk, arkhangelsk, onega, murmansk, kandalaksha, whiteSea, barents. Кільце довкола Сєвєродвінська — ringMark на g.pt.severodvinsk.
- `FLAG_RU` — біла-синя-червона («синє» — темне glass, як у FLAG_KP), як решта FLAG_*: `flagTile(p,x,y,s,{stripes: FLAG_RU})`, `flagPole(…,{stripes: FLAG_RU})`.
- `hpBar(p,x,y,s,{label='STAMINA', value=1, inf, w=360, tone, toneDk})` — ігрова смуга HUD у плашці як у statPanel: підпис ліворуч, смуга accent із поділками; inf — знак ∞ праворуч.
  (0,0) — центр плашки, висота 76; ширина росте з підписом. `g.pose.value` 0..1: `T(hp.pose, {value: .2, duration: 1}, at)`; g.fill, g.inf (гасити opacity), g.label, g.plate, g.barX = [x0, x1].
  Для HUD поверх камери — у `hudLayer()`.
- `toggle(p,x,y,s,{label='FRIENDLY FIRE', on, onText='ON', offText='OFF'})` — перемикач у тій самій плашці: підпис, повзунок, слово ON/OFF. `g.pose.on` 0..1: `T(sw.pose, {on: 1, duration: .25}, at)` —
  кнопка їде, доріжка червоніє, слово міняється на середині (ON — червоне). g.knob, g.track, g.text, g.label, g.plate.
- `crowbar(p,x,y,s,{rot, flip, tone})` — сталевий лом (ironD): (0,0) — середина прямої частини, праворуч загнутий гак із розщепленим кігтем, ліворуч зубило, ≈ 260 × 60.
  g.bar, g.claw; rot — навколо (0,0). У руку: `crowbar(fig.hand, 0, 0, .3, {rot: -80, lw: LWc / sФігурки})`.
- `dayDesert(p,x,y,s,{w=1920, h=1080, horizon=.62, sun=true, mountains=true, clouds=0})` — денна пустеля, пара до nightDesert: готове тло, (0,0) — лівий верхній кут.
  g.sky, g.sun, g.clouds (kit cloud), g.mountains — [далеке, ближче пасмо на обрії], g.dunes — три смуги дюн.
- Нові імена kit: `reactor worldMap whiteSeaMap hpBar toggle crowbar dayDesert FLAG_RU` — свої змінні називай `rx1`, `wm`, `ws`, `hp1`, `sw1`, `bar1`, `desert1`
  (ракети — `msl`, `slam1`, `bur1`). Службові (не викликати й не брати імена): `_cruise _bure _radExhaust _trefoilD _hbomb _hudPlate _WORLD`.
Kit 1.10.0, частина 3 (шортс short-07 Sergeant York, рішення власника 24.11; нових кольорів і товщин немає; усе старе малюється піксель у піксель як у 1.9.0;
каталог — `etalons/gallery/page-24.jpg` (файл `scene-5.html`); картинка-звірка — `videos/short-07-sergeant-york/kit-check.png`):
- `yorkGun(p,x,y,s,{flip, elev=0, bare})` →g — зенітна гармата M247 Sergeant York (DIVAD) збоку, за bible short-07: гусениця ironD із 6 котками, корпус і башта leafDk (деталі leaf), здвоєні стволи ironD/ironM,
  пошуковий радар ironM на щоглі, тарілка супроводу ironL. **Ніс ЛІВОРУЧ** (flip — праворуч, дзеркало); (0,0) — земля під серединою корпусу, корпус ≈ 780 завдовжки (зі стволами на 0° ≈ 970), ≈ 410 заввишки (у вертикалі на загальних планах s ≤ .8).
  `elev` — стартовий кут стволів у градусах (0 — уздовж землі, + — угору, −4 — дула в пісок). Підйом: `T(gun.barrels, {rotation: 30, svgOrigin: '-140 -270'}, at)`.
  `bare:true` — без стволів і радарів: g.barrels, g.search, g.dish існують, але opacity 0 («збирання» на очах).
  Частини: g.barrels (обидва стволи + спалах; вісь g.pivot = [-140,-270]) · g.rodFar / g.rodNear — кожен ствол окремо (впасти з неба: `gsap.set(gun.rodNear, {y: -1500, rotation: 62, svgOrigin: '-140 -270'})`, потім `T(…, {y: 0, rotation: 0, …})`)
  · g.flash — 2 спалахи на дулах, сидять у g.barrels і їдуть зі стволами (opacity 0) · g.search — пошуковий радар зі щоглою: «крутиться» у live() `gsap.set(gun.search, {scaleX: Math.cos(g * 3), svgOrigin: '90 -390'})`
  · g.dish — тарілка супроводу, g.dishLight — червоне «око» в ній (opacity 0; захоплення цілі) · g.lights — 2 лампи на даху башти (opacity 0) · g.hatch — кришка люка, g.hole — темний отвір під нею (opacity 0)
  · g.mask · g.turret · g.hull · g.track · g.body — усе, крім тіні (віддача/сплющення навколо '0 0') · g.shadow. Точки: g.pivot, g.dishXY = [-120,-350] (звідси лінія прицілу), g.searchXY = [90,-390];
  `gun.muzzleXY()` → [x,y] дула ближнього ствола за поточним кутом — у координатах шару, куди поставлено гармату (як handXY; спалах, дим, лінія прицілу в live()).
  Приклад (кадр петлі short-07): `const gun1 = yorkGun(mid, 640, 1410, .8, {elev: 48});`
- `vipStand(p,x,y,s,{cups, text='VIP'})` →g — трибуна VIP: три яруси wood/woodDk, фестони paper/accent, поручень, тент awning на двох стовпах ironD, прапорці FLAG_US, табличка g.sign (paper, VIP — Podkova 44 ink).
  (0,0) — земля під серединою, ширина 450, ≈ 372 заввишки з прапорцями. **Фігурок у функції немає** — сцена ставить їх сама у два ряди-групи, що вже стоять на своєму місці в глибині:
  g.rowBack (за середнім ярусом) і g.rowFront (за поручнем, фестонами й табличкою); g.seats = {back: [[-100,-180],[100,-180]], front: [[-150,-60],[-50,-60],[50,-60],[150,-60]]} — місця з bible.
  Фігурка s 1.4 усередині трибуни: `person(st.rowFront, ...st.seats.front[2], 1.4, 'peaked', false, false, LWc / (sТрибуни * 1.4), {outfit: 'uniform', coat: 'var(--ironD)', mood: 'calm'})`;
  погляд, руки, біноклі — як у всіх фігурок (вони живуть у групах трибуни, тож їдуть разом із нею). `cups:true` — два паперові стаканчики на поручні: g.cups — [лівий, правий], низ на g.cupXY[i]
  (перекинути `T(st.cups[1], {rotation: 80, svgOrigin: st.cupXY[1].join(' '), duration: .3}, at)`; без cups g.cups порожній). `text` — інший напис (довгий сам зменшується).
  Частини: g.sign · g.tiers — [нижній, середній, верхній] · g.rail — поручень із фестонами · g.roof — тент і прапорці · g.posts · g.shadow.
- `targetBrackets(p,x,y,w,h,{color='var(--accent)', arm=44, lw=10})` →g — червона рамка прицілу: 4 кутики-«Г» без заливки, товщина lw = 10 px, плече arm; (x,y) — центр, w × h — розмір (у координатах шару p).
  g.corners — [лівий верхній, правий верхній, лівий нижній, правий нижній], кожен окремий елемент: група стоїть на своєму куті рамки (x/y), кут «Г» — у її (0,0).
  Стиснути на ціль: `fr.move(at, x, y, w, h, d=.3, ease='power2.inOut')` → кінець (ставить 4 твіни, по одному на кутик; check не свариться) · одразу (у SET): `fr.place(x, y, w, h)` · `fr.pos(x, y, w, h)` → 4 точки кутів.
  Показати/сховати — opacity самої групи; color — лише токен палітри; дрібна рамка на мітці радара: `{arm: 12, lw: 4}`. У HUD — на `hudLayer()`.
  Приклад: `const fr = targetBrackets(mid, 330, 677, 660, 565); gsap.set(fr, {opacity: 0});` → у TIMELINE `T(fr, {opacity: 1, duration: .1}, .9); fr.move(.9, 270, 780, 330, 230, .3);`
- Нові імена kit: `yorkGun vipStand targetBrackets` — свої змінні називай `gun1`, `stand1`, `frame1`. Сцени short-07, що досі мають свої функції з цими іменами, `check` тепер валить
  («kit-функцію … перевизначено»): при наступному дотику свої копії прибрати й кликати kit (сітка й частини ті самі; у kit g.flash сидить у g.barrels, рамка — g.move/g.place замість brackets()).
Kit 1.11.0 (відео 07 про U-2, 1960; рішення власника 25.11; усі `(p,x,y,s,opts)` →g; нових кольорів і товщин немає; усе старе малюється піксель у піксель як у 1.10.0;
каталог — `etalons/gallery/page-25.jpg`, `page-26.jpg` (файл `scene-6.html`: scene-5 уже ≈ 0,58 млн знаків); картинка-звірка — `videos/07-u2-incident/out/kit-1.11.0-sheet.png`):
- `silverDollar(p,x,y,s,{open=0, needle, glint, year='1960', rot, tone})` — порожнистий срібний долар Пауерса: (0,0) — центр, Ø 80 (у руку s ≈ .2, lw: LWc / sФігурки). Лице — рифлений край,
  профіль-рельєф, LIBERTY, рік. Відкривається як медальйон: `T(c.pose, {open: 1, duration: .4}, at)` — кришка g.lid на завісі ліворуч (на півдорозі видно зворот), під нею темна порожнина
  з голкою. Голка g.needle (червоний кінчик) висувається `T(c.pose, {needle: 1, duration: .3}, at)` угору-праворуч на 40. g.body, g.lidOut / g.lidIn, g.glint (opacity 0).
- `destructSwitch(p,x,y,s,{guard, on, lit, label='DESTRUCT', lamp='ARMED'})` — тумблер самознищення під червоним ковпачком на панелі кабіни, вигляд спереду; (0,0) — центр, ≈ 170 × 150.
  Ковпачок `T(sw.pose, {guard: 1, duration: .25}, at)` відкидається вгору (зворот accentDk); важіль `T(sw.pose, {on: 1, duration: .06}, at)` — клац униз → угору; g.lamp — лампа, g.light —
  її світло (opacity 0; lit:true — горить; за bible НЕ загоряється). g.panel, g.plate (табличка внизу), g.guard, g.lever, g.leverAt, g.lampAt.
- `lectern(p,x,y,s,{emblem:'su'|'us'|null, plate, mics=0, tone, top})` — дерев'яна трибуна, РІВНО як у сцені 07 (перевірено поруч із примітивами сцени — збігається): (0,0) — підлога посередині,
  220 × 126 при s 1 (поруч фігурка s ≈ 2.3; під фігурку sФ — s ≈ sФ / 2.3). emblem 'su' (типово; коло sun із червоною зіркою), 'us' (коло glass із білою зіркою). plate — табличка
  ('NASA', 'STATE DEPT.'; із гербом герб стає нижче), `g.setPlate('…')` — інший напис. mics — скільки pressMics поставити на стільницю (s .9, як у сцені); свої — `pressMics(p, x, y - 126*s, .9*s)`
  (g.micAt = [0,-126]). Фігурку ставити ДО трибуни на ту саму підлогу. g.body, g.top, g.emblem, g.plate, g.mics.
- `easelBoard(p,x,y,s,{w=440, h=320, tone, legs})` — мольберт на трьох ногах, рівно як у сцені 07 (у bible — `easel`; назву змінено, бо готова сцена 01 відео 03 має свою змінну `easel`):
  (0,0) — підлога посередині, дошка низом на висоті 180, поличка woodDk. g.board — дошка, (0,0) — її центр: вміст малювати в g.board (TX, photoPrint, ringMark …); g.boardY, g.legs, g.ledge.
- `eurasiaMap(p,x,y,s,{w=480, h=256, sea, land, ussr, turkey, pakistan, norway, border=true})` — Європа й захід Азії (Париж і Норвегія — Урал і Пакистан) у рамці w × h (рівно в mapSheet 560×316
  при s = 1, compass:false), (0,0) — центр, за рамкою обрізано. Конічна проєкція (паралелі — дуги), контури з worldMap + Кіпр, Крит, Азовське, Аральське, Ладога, Онега, Ван. СРСР blush (g.ussr),
  Туреччина, Пакистан, Норвегія — sun (null — як суходіл), g.border — кордон СРСР червоним пунктиром (border:false — opacity 0). g.land, g.lakes, g.xy(lon, lat);
  g.pt: peshawar, bodo, sverdlovsk, degtyarsk, moscow, lakeVan, adana, perm, paris, berlin (+ kiev, ankara, kabul, tehran, oslo, helsinki, leningrad, murmansk).
  Маршрут — на тих самих (x, y, s): `mapRoute(m.content, 0, 0, 1, {d: `M ${e.pt.peshawar} L ${e.pt.sverdlovsk} L ${e.pt.bodo}`, dashed: false})`. Масштаб не залежить від w × h (більша рамка — більше мапи).
- `newspaper(p,x,y,s,{w=300, h=400, title, titleFont='Podkova', date, headline, photo=true, fold, rot, tone})` — газетна шпальта, (0,0) — центр. title ('PRAVDA', 'NEW YORK HERALD'),
  date ('MAY 6, 1960'), headline — до 3 рядків, сам зменшується (`g.setHeadline('…')`). photo — місце під знімок: g.photo — група в його центрі, g.photoWH = [w,h]:
  `photoPrint(np.photo, 0, 0, 1, {w: np.photoWH[0], h: np.photoWH[1], border: 6})`. g.sheet, g.title, g.date, g.headline, g.columns. Літери — TX (typeIn не працює; «друк» — opacity рядків).
- `orderRedBanner(p,x,y,s,{rot, glint})` — орден Червоного Прапора на п'ятикутній колодці (червона стрічка з білими смугами): вінок, червона зірка, прапор угорі, серп і молот у білому колі;
  (0,0) — верх колодки, ≈ 52 × 92 (як medal). g.ribbon, g.badge, g.banner, g.star, g.glint.
- `silverStar(p,x,y,s,{rot, loop, glint})` — Срібна зірка США: золотиста зірка з вінком і срібною зірочкою на прямокутній стрічці (water / білі / червона посередині); (0,0) — верх стрічки,
  ≈ 48 × 80 (як airForceCross). g.ribbon, g.star, g.glint. Поруч із medal і airForceCross — на page-25, плитка «one scale».
- `trussBridge(p,x,y,s,{tone, barrier=true, rail=true})` — консольно-ферменний міст Глінікке збоку: (0,0) — проїжджа частина посередині (фігурки стоять на y = 0), ≈ 1120 × 360; ферма найвища над
  биками (±200), бики, вода (g.water), береги. Посередині білий шлагбаум і біла лінія на палубі (g.line). Шари: g.truss → g.deck → **g.walk** (фігурки: `person(br.walk, -300, 0, 1, …, LWc / (sМосту * 1))`)
  → g.rail (поручень спереду) → g.barrier. Стріла: `T(br.boom, {rotation: -75, svgOrigin: br.boomAt.join(' ')}, at)`. tone — ironM (зелений міст — 'var(--leafDk)'). g.piers.
- `sa2Launcher(p,x,y,s,{elev=30, missile=true, flame, flip, tone})` — пускова С-75 (SA-2) збоку: хрестова платформа з опорами, поворотна основа, підйомник, балка з ракетою missile({type:'sam'})
  (ніс виступає за балку), (0,0) — земля під серединою, ≈ 340 × 250. Кут: `T(l.pose, {elev: 55, duration: 1.5}, at)` (підйомник їде сам). Старт: `T(l.missile, {x: 1400, duration: 1.2,
  ease: 'power2.in'}, at)` — x іде вздовж балки; g.msl — сама ракета (g.msl.flame, g.msl.booster); g.base, g.rail, g.pivot = [-20,-96]. missile:false — порожня балка.
- `hallSU(p,x,y,s,{w=1920, h=1080, emblem, flags, drapes, rows=2})` — готове тло «зала Верховної Ради» (як situationRoom), (0,0) — лівий верхній кут: стіна з пілястрами, герб (як у сцені 07, у вінку),
  червоні завіси, два FLAG_SU на тих самих місцях, що в сцені 07 (x 200 і 1620), підлога від g.floorY (900 при 1080), ряди крісел спинками до глядача. Трибуна: `lectern(p, ...hl.stageAt, 1)`
  (у координатах тла; при s ≠ 1 — помножити). Депутати — у g.rowsIn[i] (за спинками ряду i, обрізано по краях тла). g.wall, g.emblem (g.emblemAt), g.drapes, g.flags, g.rows.
- `courtroom(p,x,y,s,{w=1920, h=1080, lit=true, dock=true, evidence=true})` — готове тло «зала суду» (Колонна зала, 1960): білі колони, дві люстри (g.lamps — світло), герб, суддівський стіл на
  підвищенні з трьома кріслами, лава підсудного з поручнем ліворуч, стіл доказів зі скляною вітриною праворуч, паркет від g.floorY (h·0,86). Фігурки s ≈ 2.2: судді — у g.judges на g.judgeAt[i]
  (видно голову й плечі), підсудний — у g.dockIn на g.dockAt. Речі під склом — у g.evidence ((0,0) — середина стільниці): `silverDollar(cr.evidence, -70, -30, .6, {lw: LWc / s / .6})`.
  g.wall, g.columns, g.emblem, g.chairs, g.bench, g.dock, g.table, g.glass.
- Відповідність назв із bible: easel → `easelBoard`; решта — ті самі імена. Нові імена kit: `silverDollar destructSwitch lectern easelBoard eurasiaMap newspaper orderRedBanner silverStar
  trussBridge sa2Launcher hallSU courtroom` — свої змінні називай `coin1`, `sw1`, `pod1`, `easelG`, `eu2`, `paper1`, `order1`, `star1`, `br1`, `sa2`, `hall1`, `court1`.
  Службові (не викликати й не брати імена): `_f111 _hinge111 _fit111`.
Kit 1.12.0 (шортс short-10 «Ghost Tape #10», В'єтнам 1966; дозвіл власника 25.11; усі `(p,x,y,s,opts)` →g; нових кольорів і товщин немає; усе старе малюється піксель у піксель як у 1.11.0;
каталог — `etalons/gallery/page-27.jpg`, `page-28.jpg` (файл `scene-7.html`)):
- `cassette(p,x,y,s,{label='GHOST TAPE #10', rot})` — компакт-касета спереду: (0,0) — центр, ≈ 110 × 70 (у руку s ≈ .5, у бульбашку ≈ .7; читається й при s 2). Корпус ironD, паперова наклейка paper
  з червоною смужкою й написом label (Caveat, до 16 знаків; довший стискається), віконце з двома котушками. g.reels — [ліва, права]: крутити
  `T(c.reels[0], {rotation: 360, svgOrigin: c.reelAt[0], duration: 1, ease: 'none'}, at)` (обидві — двома твінами, у кожної свій центр g.reelAt[i]; або в live()); g.label, g.body.
- `tapeDeck(p,x,y,s,{flip, lit})` — переносна дека 1960-х спереду: (0,0) — низ посередині (стоїть на пульті чи рамі дверей), ≈ 160 × 90. Згори щілина: **касету ставити в g.inSlot** — групу
  ЗА передньою стінкою, (0,0) = g.slotAt = [0,-84] (центр касети): `cassette(d.inSlot, 0, 0, 1, {lw: LWc / sДеки})` — видно верхню половину. «Виштовхнути» — рух касети вгору всередині g.inSlot
  (`T(касета, {y: -120, …}, at)`; виходить із-за стінки); «вбити» — навпаки, з y −60 до 0. Клавіші g.keys — [PLAY, REC]: натиснути `T(d.keys[1], {y: 4, duration: .06}, at)`.
  g.lamp — червона лампа запису (opacity 0; lit:true — горить), g.body — передня стінка (клавіші, лампа, лічильник), g.grille — гучномовець. flip — дзеркало, написи PLAY/REC не дзеркаляться.
  (Чому не g.slot: `slot` — вбудована властивість DOM-елемента, туди не можна покласти групу.)
- `mixConsole(p,x,y,s,{faders=['FUNERAL','ECHO','GIRL','GHOST'], vu='SPOOK', lit})` — передня панель пульта звукозапису: (0,0) — середина верхнього краю, ≈ 840 × 270 (x −420…420, y 0…270).
  Дерев'яний бортик wood, панель ironD. Ліворуч ніша під деку: `tapeDeck(p, x + c.deckAt[0]*s, y + c.deckAt[1]*s, c.deckS*s)` (g.deckAt = [−300,42], g.deckS = 1.4 — ширина ніші під цей масштаб).
  REC — велика червона кнопка g.rec (центр g.recAt = [−210,110] — для squash/svgOrigin), g.recLight — її сяйво (opacity 0; lit:true — світиться). VU — це `gauge` 0…10 із червоною зоною від 7
  у (−100,104): `T(c.vu.needle, {rotation: c.vu.deg(9), svgOrigin: '0 0'}, at)`; під ним паперова табличка vu. Праворуч до 4 повзунків у x 10, 120, 230, 340 з паперовими підписами
  (Golos 16 → ≈ 27 px при s 1.7): g.faders[i] — ручка внизу, угору `T(c.faders[0], {y: -c.travel, duration: .3}, at)` (g.travel = 120), g.faderAt[i] = [x, 190] — центр ручки внизу.
  g.knobs — дрібні ручки (по дві над кожним повзунком і три ліворуч; крутити навколо g.knobAt[i]), g.body — усе нерухоме. За bible short-10 при `C(1, 540, 960)`: пульт у (510, 1140) s 1.
- `studioMic(p,x,y,s)` — студійний мікрофон 1960-х на стійці: (0,0) — підлога, ≈ 50 × 270. g.head — голівка-капсула з решіткою на вилці (g.headAt = [0,−240] — центр, звідти кільця звуку),
  g.stand — основа, штанга, кабель. Голівка на рівні обличчя фігурки sФ на тій самій підлозі — при s ≈ .5·sФ.
- `speakerPod(p,x,y,s,{flip, rot})` — гучномовець психвійни для дверей Huey: ящик-підсилювач ironD, 2 × 3 рупори (задній ряд темніший), кронштейн; (0,0) — точка кріплення кронштейна,
  рупори праворуч, ≈ 90 × 75 (s 1). У Huey: `speakerPod(h.cabinOut, -36, -10, .6, {flip: true, rot: -30, lw: LWc / sГелікоптера})` — біля переднього краю прорізу, рупорами вниз-ліворуч
  (Huey з flip:true; без flip — `36, -10, .6, {rot: 30}`). g.horns — 6 рупорів (3 задні, 3 передні) · g.waves — дуги звуку від рупорів (opacity 0; g.waveArcs — кожна; g.waveAt — центр рупорів)
  · g.dent — прим'ятий перед (opacity 0) · g.sparks — іскри влучання (opacity 0) · g.box.
- `spiritShrine(p,x,y,s,{smoke})` — в'єтнамська придорожня каплиця для блукаючих душ (miếu): будиночок на кам'яному стовпчику, червоний дах із загнутими кінцями, темна ніша без написів
  і зображень; на полиці — горщик пахощів із трьома паличками, чашечка, тарілочка з фруктами; (0,0) — земля, ≈ 110 × 220. g.tips — жар на кінчиках (opacity; smoke:true — горить з кадру 0,
  інакше 0) · g.smoke — три тонкі хвилясті цівки ≈ 600 угору, що тоншають і бліднуть (opacity 0, доки не smoke). Рости: `gsap.set(sh.smoke, {opacity: 1, scaleY: 0, svgOrigin: sh.smokeAt})`
  у SET і `T(sh.smoke, {scaleY: 1, duration: 1}, at)`; хилити — `T(sh.smoke, {skewX: -12}, at)` (окремо від росту, не внахлест). **svgOrigin — лише раз, у set**: якщо повторити
  його в твіні групи, що вже має поворот/масштаб, GSAP перераховує центр і група з'їжджає (у плитці галереї листок «приземлявся» на 75 одиниць убік);
  g.smokeAt = '0 -166' (кінчики паличок), g.wisps — кожна цівка, g.roof, g.house, g.offerings. Шанобливо: жодних написів, облич і комічних звуків поруч.
- `wisp(p,x,y,s)` — бліде м'яке світло (блукаюча душа): кругле біле ядро + короткий круглий ореол sunHalo/paper із м'яким краєм, БЕЗ обличчя, хвоста й «простирадла»; (0,0) — центр, ≈ 40 × 40.
  g.core, g.halo — мерехтіти повільно, кожну окремо (`T(w.core, {opacity: .5, duration: .9, ease: 'sine.inOut'}, at)`).
- `lightPool(p,x,y,s,{rx=145, ry=rx})` — пляма світла ліхтаря на землі без конуса: еліпс paper із м'яким краєм (8 кілець, у центрі ≈ .3), кладеться поверх темної заслони; (0,0) — центр;
  ry не задано — коло (як лінза лупи в short-10). g.rings — кільця (зовнішнє першим). Тремтіння й рух — самою групою.
- Нове у функціях 1.12.0 (без цих опцій вони малюють те саме, що й у 1.11.0):
  · `helicopter({type:'huey', cabin:true})` — відчинений проріз дверей: темне нутро з сидінням і ременями за дверима; двері обрізані по корпусу й можуть від'їхати повністю:
    `T(h.door, {x: h.doorOpen, duration: .6}, at)` (g.doorOpen = −100; старе `{x: -34}` теж працює). **g.cabin** — група в прорізі, обрізана по ньому, за дверима: (0,0) — середина підлоги прорізу,
    без дзеркала навіть із flip (свої x рахуй сам: перед Huey з flip — мінус), напр. бортмеханік від пояса `person(h.cabin, 6, 30, .5, 'pilot', false, false, LWc / sГелікоптера, {…})`,
    дека на рамі `tapeDeck(h.cabin, -30, -2, .2, {lw: LWc / sГелікоптера})`. **g.cabinOut** — те саме місце без обрізання й ПОВЕРХ дверей (те, що стирчить назовні: speakerPod).
    **g.doorAt** = [x, y] — центр прорізу в координатах гелікоптера з урахуванням flip: камера на прорізі — `C(k, x + h.doorAt[0]*s, y + h.doorAt[1]*s)` (g.doorAt є й без cabin).
  · `hatProp(p,x,y,s,{type:'pith', buried, leaf, hatTone, band})` — в'єтнамський пробковий шолом без емблеми (mudLt, темна стрічка mud), збоку, (0,0) — низ крис посередині, ≈ 60 × 40.
    buried:true — нижня частина під горбиком землі soilDk із листям і корінням (g.mound); leaf:true — сухий листок на крисах з кадру 0. g.leaf є завжди (без leaf — opacity 0): «упасти» —
    `gsap.set(h.leaf, {opacity: 1, y: -200, rotation: -30, svgOrigin: h.leafAt})` і `T(h.leaf, {y: 0, rotation: 0, duration: 1.2, ease: 'sine.inOut'}, at)` (svgOrigin лише в set — див. spiritShrine); g.leafAt = '20 -7', g.hat.
  · `calendarPage({fit:true})` — велике поле day (рік '1966') само зменшує шрифт, щоб стати в аркуш із полями (≤ 120 з 140). Без fit чотири цифри теж малюються (як у сцені 02-33), але впритул
    до країв, а '2009' вилазить за аркуш. Рік у day: `{pages: ['1966','1967','1968'].map(y => ({day: y, month: '', year: ''})), fit: true}`.
- Відповідність назв із bible short-10 → kit: cassette, tapeDeck, mixConsole, studioMic, speakerPod, spiritShrine, wisp, lightPool — ті самі імена; tapeDeck g.slotAt — те саме, касета — у g.inSlot;
  helicopter huey g.doorAt, g.cabin → `helicopter({…, cabin: true})` (+ g.cabinOut, g.doorOpen); hatProp type 'pith' — те саме; calendarPage з роком у day → опція `fit: true`.
- Нові імена kit: `cassette tapeDeck mixConsole studioMic speakerPod spiritShrine wisp lightPool` — свої змінні називай `tape1`, `deck1`, `desk1`, `mic1`, `spk1`, `shrine1`, `soul1`, `pool1`.
  Службові (не викликати й не брати імена): `_f112 _HUEY112 _hueyCabin112 _pith112`.
Kit 1.13.0 (шортс short-11 «Operation Rooster 53», 1969; дозвіл власника 25.11 — рівно два предмети; нових кольорів, товщин і шрифтів немає; усе старе малюється піксель у піксель як у 1.12.0;
каталог — `etalons/gallery/page-29.jpg`, `page-30.jpg` (файл `scene-8.html`); картинка-звірка — `videos/short-11-rooster-53/out/kit-1.13.0-sheet.jpg`):
- `p12Radar(p,x,y,s,{antenna=true, folded=0, lay=0, air=0, shadow, spare=false, label='P-12'})` → g — радянська РЛС П-12 збоку за рецептом bible short-11: кабіна-фургон ironL
  (двері, віконце, трафарет label Podkova 44, вентиляція, два вушка під гаки) на чотириколісному причепі ironD із дишлом; на даху опорна плита щогли ironM з 4 шестигранними болтами;
  щогла ironL і антена (дві балки по 8 прутів, стійки, розпірки від верху щогли). **(0,0) — земля під серединою причепа, колеса стоять на y 0**; s 1 ≈ 650 × 790
  (кабіна x −220…220, y −275…−65; дах −275; плита −300…−275; верх щогли −610; балки антени −760 і −660; прути ±30 від балки). Кадр петлі bible: `p12Radar(p, 540, 1400, 1)`.
  Опції-стани: `antenna:false` — без щогли й антени (лише кабіна з плитою й болтами, як у 03); `air` 0..1 — причіп у повітрі, колеса провисають на ресорах на 10 (тінь тоді типово схована);
  `shadow` — тінь landDk під колесами (закриває 4 відбитки опор майданчика); `folded`, `lay` — початкові значення pose; `spare:true` — зайвий болт видно з кадру 0.
  Вміння в **g.pose** (твінити, не ставити transform самим групам): `folded` 0..1 — прути лягають до 10 % (`T(r.pose, {folded: 1, duration: .4}, at)`);
  `lay` 0..1 — щогла з антеною перекидається назад навколо плити (0,−300) і лягає пласко на дах (`T(r.pose, {lay: 1, duration: .6, ease: 'power2.in'}, at)`; ширина лишається 540 — по центру даху);
  `air` 0..1 — колеса провисають (`T(r.pose, {air: 1, duration: .3}, at)` + `T(r.shadow, {opacity: 0, …}, at)`, коли причіп відривається).
  Групи (transform вільний): g.trailer · g.wheels — 4 колеса (крутити `T(r.wheels[i], {rotation: 90, svgOrigin: r.wheelAt[i]}, at)`) · g.cabin — кабіна з плитою, болтами, вушками (без щогли)
  · g.mastBase · **g.bolts** — 4 болти плити, кожен окремо (центри g.boltAt[i] = 'x −287': `T(r.bolts[0], {y: -120, rotation: 300, svgOrigin: r.boltAt[0], duration: .5}, at)` — по черзі через .15)
  · **g.spare** — зайвий болт на даху під антеною (opacity 0; центр g.spareAt = '110 −284'; викотити: `T(r.spare, {opacity: 1, duration: .05}, at)` і `T(r.spare, {x: 150, rotation: 360, svgOrigin: r.spareAt}, at)`)
  · **g.rig** — щогла + антена разом (піднімати складену антену з даху: `T(r.rig, {y: -900}, at)`) · g.mast · g.antenna · g.elements (усі прути) · g.shadow · g.label.
  Точки: **g.eyes** = [[−195,−282],[195,−282]] — вушка під гаки (у світі: `x + r.eyes[i][0]*s`, `y + r.eyes[i][1]*s`); **g.rigAt()** → [x,y] точки троса на антені (середина верхньої балки) за поточної pose
  (за lay:1 — [0,−331]); g.mastTop() → [x,y] верху щогли. Мініатюра на мапі — та сама функція з s .28 (lw: LWc — щоб контур не роздувся).
  Кабіну з причепом на тросі несуть цілою групою: рухати/гойдати саму g (або обгортку з тросами), squash ресор — `squash(r, at)`.
- `helicopter(p,x,y,s,{type:'ch53', flip, gear=true, tone='var(--ironM)', marks=false, alarm=false, burst=false})` — нова опція: важкий транспортний CH-53 «Sea Stallion» збоку, ніс праворуч,
  (0,0) — земля під колесами (як у huey), ≈ 600 завдовжки з хвостом (≈ 1,5 × huey), гвинт ≈ 600, до втулки 222. Шестилопатевий гвинт (збоку — довга пара й дві вкорочені), два двигуни на даху,
  спонсон з основними колесами, носова стійка, кормова рампа, високий хвостовий пілон із 4-лопатевим гвинтом. `marks` — кокарда на хвостовій балці (як у roundel: 'il', 'us', …; false — без).
  Ті самі частини, що в huey: g.rotor (`gsap.set(h.rotor, {scaleX: Math.cos(g * 46)})` у live()), g.disc, g.tailRotor, g.hub ([10,−222]), g.gear, g.body; gear:false — у польоті. Нове:
  · **g.hookXY** = [x,y] — точка троса на гаку під черевом у координатах гелікоптера (з урахуванням flip; [10,−17]); **g.hookAt** = [x,y] тієї ж точки в координатах parent на момент виклику
    (трос: `limb(p, 'M ' + h.hookAt.join(' ') + ' L …', 'var(--ironXD)', 1.6)`; якщо гелікоптер потім рухається — `x + h.hookXY[0]*s`, `y + h.hookXY[1]*s` від його нових x, y); g.hook — сам гак.
  · **g.hose** — гідравлічний шланг під черевом біля гака (ironD, латунні муфти sun): g.hoseLine — цілий; g.coupling — муфта, що рветься (центр **g.burstAt** = '−26 −32' для svgOrigin:
    тремтіти/випинатись `T(h.coupling, {scale: 1.35, svgOrigin: h.burstAt, duration: .12, repeat: 5, yoyo: true}, at)`); лопнути на `at`: `T(h.hoseLine, {opacity: 0, duration: .02}, at)`,
    `T(h.hoseEnds[0], {opacity: 1, duration: .02}, at)` (і [1]), `T(h.spray, {opacity: 1, duration: .02}, at)`; **g.hoseEnds** — [задній, передній] обірвані кінці (бити: rotation навколо g.hoseEndAt[i]);
    **g.spray** — віяло з 12 крапель ink (g.drops — кожна; розлетітись: `gsap.set(h.spray, {scale: 0, svgOrigin: h.burstAt})` у SET і `T(h.spray, {scale: 1, duration: .25}, at)`). burst:true — уже лопнув з кадру 0.
  · **g.cockpit** — група в боковому вікні кабіни, обрізана по склу, без дзеркала навіть із flip: (0,0) — середина низу вікна; пілот від плечей —
    `person(h.cockpit, 0, 38, .7, 'pilot', false, false, LWc / sГелікоптера, {mood: 'calm'})` (рука, крапля поту — у його групах); g.cockpitAt = [x,y] у координатах гелікоптера.
    **g.alarm** — червона лампа тривоги у вікні (opacity 0; alarm:true — горить; блимати `T(h.alarm, {opacity: 1, duration: .1, repeat: 5, yoyo: true}, at)`).
  Старі виклики (`type` 'huey' / 'cobra', cabin, flip, gear, tone) малюються як у 1.12.0 байт у байт — ch53 іде окремою гілкою.
- Відповідність назв із bible short-11 → kit: p12Radar — те саме ім'я; g.cabin, g.trailer, g.wheels, g.mast, g.antenna, g.elements, g.eyes, g.bolts, g.rig — ті самі; «elements scaleY → .1» →
  `pose.folded`; «rig лягає пласко навколо (0,−300)» → `pose.lay`; «колеса в повітрі» → `air`; «без rig» (03) → `antenna:false`; helicopter type 'ch53' — те саме; g.hook / g.hookXY — ті самі (+ g.hookAt);
  g.hose — те саме (+ hoseLine, coupling, hoseEnds, spray); g.cockpit — те саме (+ g.alarm).
- Нові імена kit: `p12Radar` — свої змінні називай `radar1`, `p12`; службові (не викликати й не брати імена): `_f113 _limb113 _ch53113`.
Kit 1.14.0 (шортс short-14 «Mathias Rust», Червона площа 1987; дозвіл власника 26.11 — рівно два предмети; нових кольорів, товщин і шрифтів немає; старе не змінено — код лише дописано
в кінець draw.js, усе старе малюється як у 1.13.0; каталог — `etalons/gallery/page-31.jpg`, `page-32.jpg` (файл `scene-9.html`)):
- `cessna(p,x,y,s,{view:'side'|'front'|'top', flip, gear=true, shadow=gear, reg='D-ECJB', tone='var(--white)', flat=false})` → g — Cessna 172 Руста: білий високоплан (tone),
  червона смуга accent уздовж борту, червоний кок, крило на підкосі, триколісне шасі з обтічниками коліс, дволопатевий гвинт із червоними кінчиками.
  · **side** — ніс праворуч, **(0,0) — земля під серединою**, ≈ 360 завдовжки (кок x 185 … кермо −178; ≈ 0,85 від mig25), верх кіля y −150, вісь гвинта **g.hub = [170,−64]**;
    реєстрація `reg` (Golos Text 14, ink) на хвостовій частині борту над смугою — текст не дзеркалиться з flip; `reg:''` — без напису.
  · **front** — (0,0) — земля під носовим колесом, розмах 400 (крило y −114…−102), гвинт навколо (0,−64), підкоси, три колеса в обтічниках.
  · **top** — (0,0) — центр, ніс праворуч, розмах 400, довжина ≈ 300; мініатюра на мапі — та сама функція з малим s і `lw: LWc` (носом на захід — `flip:true`).
  · `gear:false` — без шасі й тіні; `shadow` — тінь landDk під колесами (типово = gear; у польоті з шасі — **`shadow:false`**, як у кадрі петлі);
    `flat:true` — лише силует кольору tone без контуру й деталей: тінь на шторі — `cessna(p, x, y, s, {view:'top', flat:true, tone:'var(--ink)'})` + `gsap.set(тінь, {opacity: .3})`.
  · Групи: **g.prop** — лопаті; side/top крутити в live(): `gsap.set(c.prop, {scaleY: Math.cos(g * 60), svgOrigin: '0 0'})`; front — `T(c.prop, {rotation: 720, svgOrigin: '0 0', duration: 2}, at)`
    · **g.disc** — розмитий диск (opacity 0; на ходу `gsap.set(c.disc, {opacity: .45})` + `gsap.set(c.prop, {opacity: 0})` — так у кадрі петлі фаза гвинта не стрибає на шві; зупинка: диск гасне, prop зʼявляється)
    · **g.cockpit** — група в боковому вікні кабіни (front — у лобовому склі), обрізана по склу, без дзеркала навіть із flip: (0,0) — середина низу вікна;
      Руст від плечей: `person(c.cockpit, 0, 32, .48, 'none', false, false, LWc / sCessna, {outfit:'flight', coat:'var(--accent)', hair:'var(--hM)', mood:'calm'})`
      (навушники: `headphones(rust, 0, 0, 1, {lw: LWc / (sCessna * .48)})`; погляд — `T(rust.pose, {look: …})`); g.cockpitAt = [x,y] у координатах літака
    · **g.wheels** — [ближнє основне, носове, дальнє основне]; котитись: `T(c.wheels[i], {rotation: 360, svgOrigin: c.wheelAt[i], duration: 1}, at)` (видно низ коліс під обтічниками)
    · g.gear — шасі (стійки, колеса, обтічники) · g.door — шов і ручка дверей (двері не відчиняються) · g.shadow · g.body · g.reg · g.hub.
  · Масштаб у bible: кадр петлі s 1.5 (≈ 540), спереду на мосту s 1.3 (розмах 520, висота 198 — Руст s 1.1 у півтора раза нижчий), у небі поруч із mig25 s 1.3 — cessna s .6.
  · Нахил −4° (кадр петлі): обгортка `el(mid, 'g', {transform: 'translate(x y) rotate(-4)'})` → `cessna(обгортка, 0, 0, 1.5, {flip: true, shadow: false})`; рух — на обгортці.
- `redSquare(p,x,y,s,{w=1080, h=1920, deckY=1300, time=1, clouds=true})` → g — готове вертикальне тло (як situationRoom): **(0,0) — лівий верхній кут**, w × h. Кадр петлі: `redSquare(mid, 0, 0, 1, {deckY: 1300})`.
  Згори донизу: небо sky з 4 хмарами (**g.clouds** — статичні, без live()); **Спаська вежа** g.tower ліворуч від центру (вісь x 330; ширина 230 унизу, 210 на ярусі годинника) — брама, ярус годинника
  y 660…858, дзвіниця з арками, восьмигранник, шатро leafDk, **g.star** — рубінова зірка (центр **g.starAt = [330, 422]**, промені 27: y 395…449); **годинник g.clock** — центр **g.clockAt = [330, 760]**,
  **g.clockR = 88** (золоте кільце sun, темний циферблат night3, 12 золотих позначок без цифр і 48 хвилинних рисок — векторні, читаються при C(4)); невелика вежа на стіні (x 590);
  кремлівська стіна **g.wall** (accentDk, тіло y 990…1150, «ластівки» y 950…992, шви цегли); **собор Василя Блаженного g.cathedral** праворуч (x 742…1018, верх шатра y ≈ 670, основа 1176):
  центральне шатро і 8 цибулин **g.domes** (кольори accent, sun, leafDk, hL, flame, ironL зі смугами-завитками; **g.domeAt[i]** — верхівка; без хрестів і написів);
  земля **g.ground** від **g.groundY = 1150**; міст: далекий гранітний парапет **g.parapet** (deckY−100…deckY−30), проїжджа частина **g.deck** (смуга ironL deckY−30…deckY+34 з розміткою;
  **люди, ліхтар і Cessna стоять на y = deckY**, g.deckY), гранітний фасад мосту з пологою аркою (g.deck), під ним ріка **g.water** до h.
  · Годинник — **g.pose.time** (години: 1 = 1:00, 12.5 = 12:30; опція `time`, типово 1): обидві стрілки разом — `T(rs.pose, {time: 3, duration: 2}, at)` (хвилинна робить повні оберти);
    або кожна окремо — **g.hourHand / g.minHand** (стоять там, куди поставив time; крутити `T(rs.minHand, {rotation: 360, svgOrigin: '0 0', duration: 2}, at)` — їхній нуль у центрі годинника).
  · Крупний план годинника: `CAM(at, 4, 330, 760)` — циферблат ≈ 0,65 ширини кадру, над ним арки дзвіниці й башточки; зірки в кадрі C(4) не видно (вона на 340 вище центру).
  · `w` ширше 1080 — панорама для руху камери: споруди стоять на тих самих частках ширини (вежа на 330/1080·w), по y усе на місці; `h` — лише довжина ріки донизу; для горизонтального кадру — камера, а не h.
  · Жодного тексту й прапорів. Порядок шарів у групі: небо, хмари, мала вежа, стіна, Спаська вежа, земля, собор, парапет, ріка, міст — фігурки й Cessna ставити в mid ПІСЛЯ тла.
- Відповідність назв із bible short-14 → kit: cessna — те саме ім'я й опції (+ shadow, flat); g.prop, g.disc, g.cockpit, g.door, g.wheels, g.shadow, g.body, g.reg — ті самі (+ g.gear, g.wheelAt, g.hub, g.cockpitAt);
  redSquare — те саме ім'я; g.star, g.clock, g.clockAt, g.hourHand, g.minHand, g.domes, g.deck, g.parapet, g.water — ті самі (+ g.pose.time, g.clockR, g.starAt, g.domeAt, g.wall, g.tower, g.cathedral, g.clouds, g.groundY, g.deckY).
- Нові імена kit: `cessna redSquare` — свої змінні називай `plane1`, `c172`, `rs`, `square1`; службові (не викликати й не брати імена): `_f114`.
Kit 1.15.0 (відео 08 «Almaz: the Space Cannon»; дозвіл власника 26.11 — рівно шість предметів зі списку A bible; нових кольорів, товщин і шрифтів немає; старе не змінено — код лише дописано
в кінець draw.js, усе старе малюється як у 1.14.0; каталог — `etalons/gallery/page-33.jpg`, `page-34.jpg` (файл `scene-10.html`); картинка-звірка — `videos/08-almaz-space-cannon/out/kit-1.15.0-sheet.jpg`):
- `almazStation(p,x,y,s,{view:'side'|'top', cannon=true, panels=2, tag, cutaway=false, flame=false, tone='var(--hL)'})` → g — станція Almaz / Salyut: великий циліндр r 62, конус, малий циліндр r 44,
  стикувальний вузол спереду, блок двигунів ззаду, сонячні панелі. **Ніс праворуч, (0,0) — середина осі корпусу**; ≈ 600 завдовжки (сопла x −332 … вузол 270, дуло гармати до 336),
  з панелями збоку ≈ 520 заввишки (панель 90 × 180 на штанзі; згори 120 × 230). Без гармати (`cannon:false`) — Salyut 1 / 4 / 5.
  · **side** — гармата в обтічнику під черевом малого циліндра, дуло на y 53; **top** — панелі на всю ширину, гармата під корпусом (видно лише дуло перед носом, y 0); cutaway — лише для side.
  · `panels` — 0, 2 (одна пара на великому циліндрі, x −120) або 4 (пари x −180 і 134, як Salyut 1); `flame:true` — двигуни горять з кадру 0.
  · Частини: **g.cannon** (обтічник і ствол; opacity 0 при cannon:false) · **g.barrel** — ствол (віддача: `T(st.barrel, {x: -12, duration: .08, yoyo: true, repeat: 1}, at)`)
    · **g.flash** — спалах біля дула (opacity 0: `T(st.flash, {opacity: 1, duration: .04}, at)`), **g.muzzleXY** = [336, 53] (top — [336, 0]) — точка дула в координатах станції
    · **g.panels[i]** — панелі окремо: [верхня, нижня] на кожну пару; відірвати: `T(st.panels[0], {x: -50, y: -60, rotation: -40, svgOrigin: st.panelAt[0], duration: 1}, at)`; **g.panelAt[i]** — точка кріплення
    · **g.thrusters** — блок двигунів, у ньому **g.flame** (opacity 0, доки не flame) — гальмівний імпульс і «проти віддачі»
    · **g.tagAt** = [−300, 38] — точка під блоком двигунів, де висить бирка; `tag` — рядок (лице бирки) або опції fileTag (`{label:'SALYUT', front:'SCIENCE LAB', back:'CANNON'}`) → **g.tag** — сама бирка
      (fileTag; перевернути `st.tag.turn(at)`). Бирку окремо: `fileTag(mid, x + (st.tagAt[0] + 6) * s, y + (st.tagAt[1] + 56) * s, s, {...})` — так висить і вбудована.
    · **cutaway:true** — розріз великого циліндра: стіни wall, підлога, **g.seats[i]** — два порожні крісла (x −52 і 14, підлога y 52), телескоп, пульт; **g.interior** — увесь розріз;
      вікно в розрізі переходить у стіну (−104, −14).
    · **g.window** — ілюмінатор (на малому циліндрі (198, −8) або в стіні розрізу), **g.windowGlow** — вогник усередині (opacity 0; для 11 — `T(st.windowGlow, {opacity: 1, duration: 3}, at)`); g.windowAt
    · **g.dockXY** = [270, 0] — стикувальний вузол (Союз носом до нього — обгортка `scale(-1 1)`, бо soyuz малюється носом праворуч) · g.body · g.view.
  · Масштаб: на орбіті в кадрі 1920 × 1080 — s 1.2–1.5 (≈ 750–900 завдовжки); на стенді «вітрини» (03) — s .4–.5 у ряд. Падіння (01, 08) — обгортка з rotate(25…35) над orbitBg ocean:'pacific'.
- `soyuz(p,x,y,s,{view:'side', panels=true, sep=0, helmets=false, chute=false})` → g — Союз 1970-х збоку: **побутовий відсік (куля) праворуч**, спускний апарат («фара»), приладовий відсік
  із розтрубом і соплом; **(0,0) — центр спускного апарата**; ≈ 400 завдовжки (сопло x −216 … штир 178), з панелями ±208. view — лише 'side'.
  · **g.pose.sep** 0..1 — розділення модулів (12): `T(sz.pose, {sep: 1, duration: 2}, at)` — g.orbital відходить праворуч (+90) і повертається на 10°, g.service — ліворуч (−110) на −8°, g.descent на місці.
  · Частини: **g.orbital** · **g.descent** (центр g.descentAt = [0,0]) · **g.service** · **g.panels** — [верхня, нижня] на приладовому відсіку (g.panelAt); panels:false — Союз без панелей (Союз-12 і далі)
    · **g.valve** — клапан угорі спускного апарата (0, −50): **g.valveCap** — кришечка (відкрити `T(sz.valveCap, {rotation: -110, svgOrigin: sz.valveAt, duration: .3}, at)`) і **g.air** — тонкі сірі цівки (opacity 0)
    · **g.hatch** — люк на вершині спускного апарата (видно, коли sep > 0; відчинити `T(sz.hatch, {rotation: -100, svgOrigin: sz.hatchAt}, at)`)
    · **g.window** — ілюмінатор спускного апарата (−8, 6), **g.windowIn** — два шоломи без облич, обрізані по склу (opacity 0; `helmets:true` — видно з кадру 0) — для 07; у 12 шоломів немає — не вмикати
    · **g.chute** — парашут спуску (смуги flame / white; opacity 0, доки не chute) — **намальований у напрямку вершини (праворуч)** і їде разом із g.descent:
      спуск — повернути апарат вершиною вгору `gsap.set(sz.descent, {rotation: -90, svgOrigin: '0 0'})` (тоді купол над ним), приладовий і побутовий відсіки сховати (opacity 0) або відвести sep 1.
    · g.dockXY = [180, 0] — штир стикування.
- `orbitBg(p,x,y,s,{w=1920, h=1080, earth:'curve'|'disc'|'none', night=false, ocean, stars=110, seed=7})` → g — готове тло космосу (як nightDesert): **(0,0) — лівий верхній кут**, w × h.
  Небо night4, **g.stars** — зірки (свій сідований рандом, однакові в усіх сценах), **g.earth** — уся Земля: океан water, суша leafDk, хмари white (opacity .85), тонкий шар атмосфери **g.atmo**.
  · `earth:'curve'` — дуга знизу, верх дуги **g.horizonY** = 0,64·h (до країв кадру дуга опускається ще на ≈ 220); `'disc'` — уся куля в центрі (**g.earthAt**, **g.earthR** = 0,36·min(w,h)); `'none'` — лише зірки.
  · **g.surface** — суша й хмари всередині кулі; повільний оберт у live(): `gsap.set(o.surface, {x: -((g * 14) % o.period)})` (**g.period** — крок повтору, шву не видно).
  · **g.terminator** — тінь ночі на правому боці Землі (прибрати `gsap.set(o.terminator, {opacity: 0})`); `night:true` — нічна Земля (night1 / nWater) з вогниками міст flameLt, термінатор схований.
  · `ocean:'pacific'` — сам океан без суші, більше хмар і відблиски, дуга вище (0,42·h) — для падіння станції (01, 08). `seed` — інше розташування зірок і хмар.
  · Фігурки й техніку ставити в mid ПІСЛЯ тла. w ширше кадру — панорама (дуга лишається по центру w).
- `rocket(p,x,y,s,{type:'proton'|'soyuz', stages, flame=false, payload=true, seed=5})` → g — ракета-носій **носом угору, (0,0) — низ сопел першого ступеня** (як missile icbm), ≈ 560 заввишки, без написів.
  proton — перший ступінь із центральним блоком і трьома видимими боковими баками, другий, верхній (третій), обтічник (ширина ≈ 150); soyuz — чотири конічні бокові блоки, центральний, верхній на фермі,
  обтічник із САС (ширина ≈ 155).
  · **g.stages[i]** — ступені знизу вгору (proton: [перший, другий]; soyuz: [бокові блоки, центральний]); відпасти: `T(rk.stages[0], {y: 160, rotation: 8, opacity: 0, duration: 1.5}, at)`;
    `stages` — скільки з них ще на місці (2 — усі; 1 — без першого; 0 — лише верхній і обтічник), відпалі сховані (opacity 0). g.stageY[i] / **g.upperY** — низ ступеня по y.
  · **g.flames[i]** — вогонь під g.stages[i], останній — під g.upper; **g.flame** — вогонь найнижчого ступеня, що лишився (opacity 0, доки не flame). Ступінь відпав — `T(rk.flames[0], {opacity: 0}, at)`, `T(rk.flames[1], {opacity: 1}, at + .2)`.
  · **g.upper** — верхній ступінь (вибухає в 04), **g.payload** — обтічник (payload:false — схований; відлетіти `T(rk.payload, {y: -120}, at)`).
  · **g.burst** — спалах вибуху на g.upperAt (opacity 0) · **g.debris** — 9 уламків по одному (opacity 0, лежать на місці верхнього ступеня; **g.debrisDir[i]** = [dx, dy] — куди летіти):
    `gsap.set(rk.upper, {opacity: 0})` на at, далі для кожного `T(rk.debris[i], {opacity: 1, duration: .02}, at)` і `T(rk.debris[i], {x: rk.debrisDir[i][0], y: rk.debrisDir[i][1], rotation: 200, svgOrigin: '0 ' + rk.upperAt[1], duration: 1.5}, at)`.
  · Нахил на траєкторії — обгортка з rotate; масштаб: старт у кадрі 1920 × 1080 — s 1.0–1.2 (≈ 800–950 з вогнем).
- `tank(p,x,y,s,{tone='var(--water)', flip, stripe=true})` → g — узагальнений середній танк 1960-х без знаків і номерів, збоку, ніс праворуч, **(0,0) — земля під серединою**; корпус ≈ 316 (як bus 308),
  гармата до x 223, верх башточки y −146. tone типово **той самий, що в bus** («одна фарба», 03): `bus(mid, 600, 900, 1)` і `tank(mid, 1300, 900, 1)` стоять на одній лінії, одного розміру;
  stripe — біла смуга на борту, як у bus. Частини: g.hull · g.tracks · **g.wheels** (5 котків + зірочка й лінивець; котити `T(t.wheels[i], {rotation: 360, svgOrigin: t.wheelAt[i]}, at)`) · **g.turret** (башта з гарматою)
  · **g.barrel** (підняти `T(t.barrel, {rotation: -8, svgOrigin: t.barrelAt}, at)`) · g.muzzleXY — дуло. Замість «bus({armor:true})» з bible — окрема функція tank (bus не змінено).
- `voskhodCapsule(p,x,y,s,{burnt=true, hatch='closed'|'open', snow=false})` → g — куля спускного апарата Восходу-2, **(0,0) — земля під кулею**, r 100 (центр **g.ballAt** = [0, −100]), дві антени.
  burnt — обпалений лівий бік (кіптява ironD / ironXD, смуги); **g.hatch** — кришка люка з болтами (петля **g.hatchAt** = '56 −140'; відчинити `T(c.hatch, {rotation: 115, svgOrigin: c.hatchAt, duration: .8}, at)`;
  hatch:'open' — відчинена з кадру 0), під нею **g.hatchHole** — темний отвір; **g.windows** — два ілюмінатори; **g.snow** — замет довкола низу (snow:true; інакше opacity 0). Поруч із Леоновим s 2.0 — s 1.6–1.8.
- Відповідність назв із bible (список A) → kit: усі шість імен функцій і опцій зі списку — ті самі; частини g.cannon, g.flash, g.muzzleXY, g.panels[i], g.thrusters, g.flame, g.tagAt, g.seats[i], g.window, g.valve, g.hatch,
  g.windowIn, g.chute, g.earth, g.stars, g.terminator, g.stages[i], g.upper, g.debris — ті самі. Відмінності: «вогник у вікні» — окрема група **g.windowGlow** усередині g.window; soyuz `pose.sep` — **g.pose.sep**;
  нові опції soyuz `helmets`, `chute` (у bible лише частини g.windowIn, g.chute); телескоп у розрізі — без окремої групи (у g.interior); `tank` — окрема функція, не `bus({armor:true})`;
  voskhodCapsule hatch — 'closed' | 'open'; «у снігу» — опція `snow`. Додатково: g.barrel, g.panelAt, g.tag, g.dockXY, g.windowAt, g.interior; soyuz g.orbital, g.descent, g.service, g.valveCap, g.air;
  orbitBg g.surface, g.period, g.atmo, g.horizonY, g.earthAt, g.earthR; rocket g.flames, g.payload, g.burst, g.debrisDir, g.upperAt, g.stageY, g.upperY; tank g.turret, g.barrel, g.wheels; voskhodCapsule g.hatchHole, g.windows, g.snow.
- Нові імена kit: `almazStation soyuz orbitBg rocket tank voskhodCapsule` — свої змінні називай `station1`, `sz`, `orbit1`, `rk`, `tank1`, `capsule1`; службові (не викликати й не брати імена): `_f115 _panel115`.
Kit 1.16.0 (відео 09 «D-21: the drone that went to China»; рішення власника — bible 09, «Потрібно в kit», пункти 1–6 і 9; нових кольорів, товщин і шрифтів немає; старе не змінено — код лише
дописано в кінець draw.js, у `aircraft` додано тільки два рядки-диспетчери (m21, c130), усе старе малюється як у 1.15.0; каталог — `etalons/gallery/page-35.jpg`, `page-36.jpg` (файл `scene-11.html`);
картинка-звірка — `videos/09-d21-drone/out/kit_1.16.0_preview.png`):
- `d21(p,x,y,s,{view:'side'|'top'|'front', flip, flame, booster, boosterFlame, wreck, burnt, hatchOut})` → g — дрон D-21: чорний клин ink, центральний забірник із конусом, гострі чайни
  вздовж борту, один кіль над соплом, сопло ПВРД. **Ніс праворуч, (0,0) — середина осі**; ≈ 300 завдовжки (сопло x −150 … конус 150) — **0,4 від sr71 на тому самому s** (sr71 ≈ 760);
  корпус r 14, кіль до y −52; згори розмах ≈ 132; спереду — коло забірника r 14, крило ±68, кіль угору. Крупний план у кадрі 1920 × 1080 — s 2.0 (≈ 600).
  · **g.hatch** — капсула під черевом (side: сірий ironL «бочонок» x −2…70, y 4…22, центр **g.hatchAt** = [34, 13]); вистрибнути `T(d.hatch, {y: 60, duration: .2}, at)`; **g.hatchHole** —
    темна щілина на її місці (opacity 0; `hatchOut:true` — капсули вже немає, щілину видно). Згори капсули не видно (g.hatch / g.hatchHole — порожні групи).
  · **g.flame** — полум'я ПВРД із «ромбами» (opacity 0, доки не flame; front — немає) · **g.spike** — конус забірника (зсунути `T(d.spike, {x: -12}, at)`)
  · **g.parts** — шматки для розпаду (вибух, зіткнення): side — [кіль, хвіст із соплом, середина, ніс із конусом]; top — [верхнє крило, нижнє крило, хвіст, ніс]; front — [крило, кіль, корпус].
    Розлетітись: `d.parts.forEach((q, i) => T(q, {x: …, y: …, rotation: …, duration: 1}, at))` (g.hatch і g.flame — окремо).
  · `booster:true` — ракетний прискорювач D-21B під черевом, довший за дрон (x −198 … 150, вісь y 34, з підчеревним кілем; згори видно сопло позаду й ніс біля конуса): **g.booster**,
    у ньому **g.boosterFlame** (opacity 0, доки не boosterFlame); відпасти `T(d.booster, {y: 80, rotation: 6, opacity: 0, duration: 1.2}, at)`; g.boosterAt = [−24, 34].
  · `burnt:true` — обгорілий: корпус тьмяний ironXD із плямами сажі ink і смугами mudD (на чистому ink сажі не видно); `wreck:true` — уламок у музеї (01, 13): burnt + обламаний ніс
    без конуса й забірника, від кіля лишився рваний пеньок; (0,0) той самий. g.fin (top) — смуга кіля згори; g.view.
- `aircraft({type:'m21', view:'side'|'top'|'front', drone=true, droneFlame, pilot=true, gear, flame})` → g — M-21: **та сама графіка, розміри й (0,0), що sr71/a12** (≈ 760, ink, без знаків
  і напису), два ліхтарі тандемом — **g.pilots = [передній, задній]** (front — один), пілон на спині **g.pylon** (side x −132 … −44, між кілями).
  · `drone:true` — D-21 на пілоні на тому самому масштабі: **g.drone** — обгортка без transform (відходить окремо угору-вперед:
    `T(m.drone, {x: 70, y: -60, rotation: -4, svgOrigin: m.droneAt.join(' '), duration: 2}, at)`), **g.d21** — сам дрон (усі його частини: `m.d21.flame`, `m.d21.parts`, `m.d21.hatch`…),
    **g.droneAt** — центр осі дрона (side [−90, −129], top [−90, 0], front [0, −128]). Збоку дрон стоїть між кілями: ближній кіль M-21 перекриває його хвіст. `droneFlame:true` — ПВРД дрона горить з кадру 0.
  · g.parts, g.spikeL / g.spikeR, g.flame, g.glow, g.drips, g.canopy, g.gear, g.chute, g.bay — **як у sr71** (пілон і дрон у g.parts не входять).
- `aircraft({type:'c130', view:'side'|'top', hook=false, gear=true, marks='us', tone})` → g — JC-130 Hercules: сірий ironL, пряме високорозташоване крило, чотири турбогвинтові мотори,
  задерта корма з рампою, високий кіль. (0,0) як у решти aircraft (side — земля під серединою, gear:false — у польоті, висота та сама; top — центр); ≈ 720 завдовжки (ніс x 358 … стабілізатор −364),
  кіль до y −302, розмах ≈ 948 (top). У кадрі s 1.0 (≈ 700).
  · **g.props** — гвинти (side 2 — ближній і дальній, top 4), крутити як у patrolPlane: у live() `j.props.forEach((q, i) => gsap.set(q, {scaleY: Math.cos(g * 50 + i)}))`; **g.discs** — розмиті диски (opacity 0).
  · `hook:true` — гак JC-130: **g.poles** — дві довгі жердини з-під рампи (side від (−216, −70) назад-донизу до x ≈ −440; гойднути `T(j.poles, {rotation: -6, svgOrigin: '-216 -70'}, at)`),
    **g.hook** — трос між кінцями жердин із гаками; **g.hookAt** — точка гака (side [−438, 56], top [−488, 0]) — туди чіпляються стропи купола / капсула на тросі. Без hook — обидві групи opacity 0.
  · g.body · g.ramp (side) · g.engines · g.canopy · g.gear · g.marks.
- `hatchPod(p,x,y,s,{open, xray, chute, wet, float, tones})` → g — капсула-«люк» D-21 окремо: округлий циліндр ironL збоку, **(0,0) — центр капсули**, ≈ 160 × 64 (вушко згори до y −46);
  з куполом ≈ 250 × 320 (верх купола y −274). Поряд із d21 s 2.0 — s ≈ .9; панорама моря — s 1.4.
  · **g.bob** — сама капсула з вікном (гойдання на воді: `T(hp.bob, {y: 6, rotation: 4, svgOrigin: '0 0', duration: 1.2, yoyo: true, repeat: 5}, at)`).
  · **g.window** — вікно-розріз (еліпс 92 × 34, центр **g.windowAt** = '0 2'): темна порожнина з трьома гніздами **g.slots** (центри **g.slotAt** = [[−26, 4], [0, 4], [26, 4]]) і **g.content** —
    порожня група, обрізана по вікну: туди сцена ставить вміст з kit — `photoCamera(hp.content, hp.slotAt[0][0], hp.slotAt[0][1], .32)`, `filmReel(…, .24)`, `chip(…, .3, {label: 'NAV'})`.
    Вікно сховане (opacity 0), доки не `open` / `xray`; «рентген» з нуля: `gsap.set(hp.window, {opacity: 1, scale: 0, svgOrigin: hp.windowAt})`, далі `T(hp.window, {scale: 1, duration: .3}, at)`.
  · **g.lid** — кришка вікна (петля **g.lidAt** = '−46 2'; open:true — відчинена на 115°; xray:true — кришки не видно).
  · **g.chute** — вантажний купол (той самий купол, що в parachute, без фігурки; opacity 0, доки не chute): **g.canopy**, **g.lines**; точка строп **g.chuteAt** = '0 −44';
    скласти купол (гак зачепив): `T(hp.canopy, {scaleY: .2, svgOrigin: hp.chuteAt, duration: .3}, at)`; розкрити з нуля — scale 0 → 1 навколо g.chuteAt.
  · `wet:true` — мокра: **g.drips** (у ній **g.drops** — краплі по одній, падати `T(hp.drops[i], {y: 20, opacity: 0}, at)`); `float:true` — на воді: **g.water** — смуга води з брижами спереду
    (не гойдається з g.bob). **g.splash** — сплеск (корона бризок і кільце; opacity 0). g.lugAt = [0, −38] — вушко.
- `chinaMap(p,x,y,s,{w=480, h=256, ussr=true, labels=false, sea, land, china, ussrTone})` → g — Китай із Хайнанем, південний Сибір і Казахстан (СРСР blush), Монголія, Корея, Японія, Тайвань,
  узбережжя до Тихого океану в рамці w × h (типово 480 × 256 — рівно в mapSheet 560 × 316 при s = 1), **(0,0) — центр рамки (104° с. д., 36° пн. ш.)**, усе за рамкою обрізано (як caribbeanMap).
  Масштаб — min(w / 68, h / 37) пікселів на градус: ширша чи вища рамка показує більше території, а не розтягує. Кольори: sea (white), land (land), china (sun), ussrTone (blush); `ussr:false` — СРСР як суходіл.
  · Групи: **g.china**, **g.ussr**, g.land (решта суходолу), g.labels (`labels:true` — CHINA, USSR, MONGOLIA, PACIFIC шрифтом Golos Text; інакше порожня).
  · **g.xy(lon, lat)** → [x, y]; **g.pt**: lopnur (полігон Лобнор), beijing, yunnan, siberia (південь Сибіру, Тува), hainan, pacific (океан на схід від Тайваню).
    Маршрут — на тих самих (x, y, s), що й мапа: `mapRoute(m.content, 0, 0, 1, {d: \`M ${c.pt.lopnur} Q 60 -40 ${c.pt.pacific}\`})`; шпильки — `mapPin(m.content, c.pt.beijing[0], c.pt.beijing[1], 1)`.
- `sheep(p,x,y,s,{flip, walk, look=0, tone='var(--white)'})` → g — вівця пастуха (09) збоку, **ніс праворуч, (0,0) — земля під серединою**, ≈ 84 × 60 (поруч із trooper s 1 — по пояс).
  Кудлате тіло tone з одним контуром, темна морда й ноги. `walk:true` — ноги ходять у `libLive(g)` (класи ox). Частини: g.body · **g.head** (щипати траву:
  `T(sh.head, {rotation: 28, svgOrigin: sh.headAt, duration: .6, yoyo: true, repeat: 3}, at)`) · g.legs · g.eye. 2–3 у кадрі — різні flip і s .85–1.1.
- `ramjetCut(p,x,y,s,{flame=false, air=false, flip})` → g — ПВРД D-21 у розрізі збоку (окрема функція, не `d21({cut})`): обичайка зі стінками в розрізі (штрихування), центральний конус,
  дифузор, форсунки, стабілізатори полум'я, камера згоряння, сопло. **Вхід праворуч, як ніс d21** (`flip:true` — вхід ліворуч, для пояснення «зліва направо»); **(0,0) — середина осі**;
  ≈ 570 × 132 (обичайка x −276 … 266, конус до 300; зі стрілками повітря до 440 і струменем до −440). Крупно в кадрі — s 2.5–3.
  · **g.flame** — вогонь у камері й струмінь із сопла з «ромбами» (opacity 0, доки не flame) · **g.air** — стрілки повітря white (opacity 0, доки не air), **g.arrows[i]** — кожна окремо
    ([0..3] — перед входом, [4..7] — у дифузорі; «текти» `T(r.arrows[i], {x: -40, repeat: 3}, at)`) · **g.spike** · **g.holders** · **g.injectors** · **g.casing**.
  · **g.pt** — точки для підписів і стрілок (уже з урахуванням flip): inlet [300, 0], spike [150, 0], diffuser [60, 0], chamber [−80, 0], throat [−210, 0], nozzle [−272, 0], exhaust [−380, 0].
- Відповідність назв із bible 09 → kit: d21 — те саме ім'я й опції (+ `boosterFlame`); g.hatch, g.hatchAt, g.flame, g.spike, g.parts, g.booster, g.boosterFlame — ті самі (+ g.hatchHole, g.boosterAt, g.fin, g.view);
  aircraft m21 — g.drone, g.pilots, g.parts — ті самі (+ g.d21, g.droneAt, g.pylon, опція `droneFlame`); aircraft c130 — g.props, g.hook, g.poles — ті самі (+ g.discs, g.hookAt, g.ramp, g.engines, g.body);
  hatchPod — g.content, g.chute, g.canopy, g.lines, g.bob, g.splash — ті самі; опція «x-ray» → `xray`; `wet` — краплі (g.drips), а «на воді» — окрема опція `float` (g.water)
  (+ g.window, g.windowAt, g.slots, g.slotAt, g.lid, g.lidAt, g.chuteAt, g.drops, g.lugAt); chinaMap — те саме ім'я, опції й g.pt (+ g.xy, g.land, g.labels, кольори); sheep — те саме
  (+ look, tone; g.head, g.headAt, g.body, g.legs, g.eye); ramjetCut — окрема функція (варіант `d21({cut:true})` не робили), опції flame, air (+ flip; g.pt, g.arrows).
- Нові імена kit: `d21 hatchPod chinaMap sheep ramjetCut` — свої змінні називай `d21a`, `drone1`, `pod1`, `cn1`, `sheep1`, `ram1`; службові (не викликати й не брати імена): `_f116 _hide116 _plume116 _m21 _c130`.
Kit 1.17.0 (шортс short-15 «F11F Tiger: the jet that shot itself down»; рішення власника — bible short-15, «Потрібно в kit», пункт 1; нових кольорів, товщин і шрифтів немає;
старе не змінено — код лише дописано в кінець draw.js, у `aircraft` додано тільки рядок-диспетчер (f11f), усе старе малюється як у 1.16.0; каталог — `etalons/gallery/page-37.jpg`
(файл `scene-12.html`); картинка-звірка поруч із f86 — `videos/short-15-f11f-tiger/critic/kit-f11f.jpg`). Снаряд `cannonShell` не додано — сцени складають його з примітивів (рецепт у bible):
- `aircraft({type:'f11f', view:'side'|'top'|'front', marks='us', number, gear=true, flame, crack, tone='var(--glass)', flip})` → g — Grumman F11F-1 Tiger (ВМС США, 1956): темно-синій glass,
  тонкий «пляшковий» фюзеляж (area rule — найвужчий біля крила), бічні забірники одразу за ліхтарем, тонке стрілоподібне крило посередині, стрілоподібний кіль, низький стабілізатор,
  одне сопло, краплеподібний світлий ліхтар (smoke) з пілотом; білі літери **NAVY** і кокарда (`marks:'us'`; `marks:false` — без обох; інший знак — ще й на кілі); `number` — білий номер на кілі (side).
  **≈ 400 завдовжки** (ніс x 206, ПВТ до 224 … сопло −200; f86 ≈ 370 на тому самому s), кіль до y −174, вісь фюзеляжу y −78, розмах 330 (top, front).
  (0,0) як у решти aircraft: side — земля під серединою (gear:false — у польоті, висота та сама); top — центр; front — земля під носом. Кадр петлі short-15: s 1.9 → ≈ 760 px.
  · **g.pilot** — голова в шоломі (з підголівником) у ліхтарі (side, top; front — `g.pilot = g.cockpit`) · **g.canopy** · **g.body** · **g.gear** · **g.marks**
  · **g.guns** — чотири дула 20-мм гармат під забірниками; **g.gunAt** — [[x,y]×4] у координатах літака (з урахуванням flip): side [109, −64.85…−55.85], top [107, ±16…±21], front [±27 / ±35, −61]
    — звідти вилітають снаряди; **g.flash** — чотири дульні спалахи (opacity 0: `T(t.flash, {opacity: 1, duration: .04}, at)`), кожен окремо — **g.flashes[i]**
  · **g.flame** — форсаж із «ромбами» (opacity 0, доки не flame; front — порожня) · **g.smoke** — група на зрізі сопла (дим малювати в ній, як g.exhaust у jeep), **g.smokeAt** — та точка
  · **g.intake** — група за кромкою забірника, обрізана по отвору (side — ближній забірник, top — нижній, front — правий на екрані); у side і top обріз пропускає ще й усе попереду отвору
    в його смузі, тож снаряд, що наздоганяє літак, видно, поки він не пірне за кромку. Вміст — у координатах літака, без дзеркала навіть із flip; **g.intakeAt** — центр отвору (side [96, −82.5]).
    Снаряд «пірнає»: `const sh = el(t.intake, 'g', {transform: 'translate(' + (t.intakeAt[0] + 110) + ' ' + t.intakeAt[1] + ')'})` (овал ironM із пояском), далі `T(sh, {x: t.intakeAt[0] - 40, duration: .4}, at)`.
  · front: **g.windshield** (= g.canopy) · **g.cockpit** — група в лобовому склі, обрізана по склу ((0,0) — середина низу скла, **g.cockpitAt** = [0, −98]); пілот від плечей
    `person(t.cockpit, 0, 40, .7, 'pilot', false, false, LWc / s, {outfit: 'flight', mood: 'calm'})` (шолом трохи обрізаний верхом скла) · **g.crack** — зіркоподібна тріщина на склі
    поверх пілота (opacity 0, доки не `crack`; `T(t.crack, {opacity: 1, duration: .03}, at)`), **g.crackAt** — центр [5, −117]. У side і top g.cockpit, g.windshield, g.crack — порожні групи.
- Відповідність назв із bible short-15 → kit: усі опції й частини ті самі (g.pilot, g.guns, g.gunAt, g.flash, g.flame, g.intake, g.intakeAt, g.smoke, g.canopy, g.gear, g.marks, g.body,
  g.cockpit, g.windshield, g.crack, g.crackAt); додатково g.flashes, g.smokeAt, g.cockpitAt, g.view. Службові імена (не викликати й не брати): `_f117 _f11f`.
Kit 1.18.0 (шортс short-16 «Blue Peacock: the chicken-heated nuke»; дозвіл власника 28.11 — рівно один предмет; нових кольорів, товщин і шрифтів немає; старе не змінено — код лише
дописано в кінець draw.js, усе старе малюється піксель у піксель як у 1.17.0; каталог — `etalons/gallery/page-38.jpg` (файл `scene-13.html`); картинка-звірка — `videos/short-16-blue-peacock/out/kit-1.18.0-sheet.jpg`):
- `chicken(p,x,y,s,{flip, sketch=false, look=0, tone='var(--white)', lw})` → g — курка-несучка збоку, **дзьоб праворуч** (flip — ліворуч), **(0,0) — земля між лапами**, ≈ 102 × 108 при s 1
  (хвіст x −54 … дзьоб 48; гребінець до y −108; у кадрі петлі short-16 s 1.25 ≈ 128 × 135 — стає у відсік 230 × 180). Кругле тіло tone, голова з гребінцем і борідкою accent, дзьоб sun, лапи flame,
  складене крило hL з перами, хвіст-віничок, тінь landDk. Стиль і контур — як у sheep / ox (LWc). Поруч із person s 1 справжня курка — s ≈ .5.
  · **`sketch:true`** — креслення: ті самі обриси лініями `var(--paper)` на заливці `var(--night3)` (сітку аркуша під куркою не видно), деталі (пера, око, гребінець, пальці) — теж лініями paper,
    без кольорів і тіні. Товщина контуру типово 3 (= `--lw` стилю; без sketch — LWc), `lw` — інша з наявних. Ставити на темний аркуш night3/night4.
  · Частини — групи, твінити їх (рух і поворот однієї курки — на різних групах, check не любить накладки): **g.body** — тулуб з усім, крім лап (надутися:
    `T(h.body, {scale: 1.15, svgOrigin: h.bodyAt, duration: .15, yoyo: true, repeat: 1}, at)`; **g.bodyAt** = '−2 −46') · **g.head** — шия з головою, гребінцем, оком, дзьобом (клювок:
    `T(h.head, {rotation: 30, svgOrigin: h.neckAt, duration: .1, yoyo: true, repeat: 1}, at)` — дзьоб уперед-униз, до 45 — б'є об миску; **g.neckAt** = '18 −64', основа шиї за тулубом)
    · **g.eye** (кліп: `T(h.eye, {scaleY: .1, svgOrigin: h.eyeAt, duration: .06, yoyo: true, repeat: 1}, at)`; **g.eyeAt** = '30 −91'; зіниця — g.pupil, її рухає лише pose.look)
    · **g.wing** (змах: `T(h.wing, {rotation: 35, svgOrigin: h.wingAt, duration: .1, yoyo: true, repeat: 3}, at)`; **g.wingAt** = '10 −56' — плече; **додатний кут — кінчик крила вгору**,
    від'ємний — крило опускається передом догори) · **g.tail** · **g.legs** · **g.comb** — гребінець і борідка (у g.head).
  · **g.pose.look** −2…2 — зіниця вперед (+, до дзьоба) / назад (−), 0 — на глядача; голова при цьому не крутиться: `T(h.pose, {look: 2, duration: .2}, at)`; g.setLook(v) — одразу. Із flip «вперед» —
    теж до дзьоба (у кадрі петлі short-16 henL look 2 і henR look 2 — обидві дивляться до центру).
  · **g.fan** — «павиний» хвіст: віяло з 9 пер із «вічками» за спиною (звичайний режим — leafLt / leaf / sun; sketch — лініями paper), сховане (opacity 0). Розкрити: у SET
    `gsap.set(h.fan, {scale: 0, svgOrigin: h.fanAt})`, у TIMELINE **один** твін `T(h.fan, {scale: 1, opacity: 1, duration: .3}, at)` (два твіни на g.fan в один час — накладка);
    уже розкрите з кадру 0 — `gsap.set(h.fan, {opacity: 1})`. **g.fanAt** = '−26 −60' (біля хвоста); **g.feathers[i]** — кожне перо (гойдати rotation навколо g.fanAt). Віяло сидить у g.body — надувається разом із нею.
  · Усі точки (bodyAt, neckAt, eyeAt, wingAt, fanAt) — у координатах курки без дзеркала; з flip рухи дзеркаляться самі (ті самі виклики для henL і henR).
- Відповідність назв із bible short-16 → kit: chicken — те саме ім'я й опції; g.body, g.bodyAt, g.head, g.neckAt, g.eye, g.eyeAt, g.wing, g.wingAt, g.tail, g.legs, g.comb, g.pose.look, g.fan, g.fanAt — ті самі
  (+ g.pupil, g.feathers, g.setLook). Увага: змах у direction (rotation −35 / −40) піднімає перед крила, а не кінчик — для справжнього змаху кут додатний (+35 / +40); клювок (+30 / +45) — як у direction.
- Нові імена kit: `chicken` — свої змінні називай `hen1`, `henL`, `henR`; службове (не викликати й не брати ім'я): `_f118`.
Kit 1.19.0 (відео 10 «Project Azorian»; дозвіл власника 28.11 — bible 10, «Потрібно в kit», пункти 1–9; нових кольорів, товщин і шрифтів немає; старе не змінено — код лише дописано
в кінець draw.js; у старі функції додано тільки рядки-диспетчери: `submarine` (type 'golf2'), `foldedFlag` (stripes), `courtroom` (emblem), `_flagEmblemOf` / `_flagEmblem` (FLAG_SU_NAVY);
без нових опцій усе малюється піксель у піксель як у 1.18.0 (сторінки 1–38 перезняті — 0 відмінних пікселів); каталог і картинка-звірка — `etalons/gallery/page-39.jpg`, `page-40.jpg`,
`page-41.jpg` (звірка всіх нових предметів разом; файл `scene-14.html`)):
- `glomarExplorer(p,x,y,s,{view:'side', cutaway=false, doors='closed'|'open', pipe=0, crates=0, flag=FLAG_US, name=true, foam=true, legs=0, tone, flip})` → g — Hughes Glomar Explorer (1973)
  збоку: світлий корпус (white, низ ironL, червона смуга по ватерлінії), висока ґратчаста вишка-дерик посередині на кардановій платформі, дві колони docking legs обабіч неї, портальний кран над стелажем
  труб, дві труби й рубка з гелімайданчиком на кормі, надбудова з містком на носі. **Ніс праворуч, (0,0) — ватерлінія посередині**; ≈ 914 завдовжки (корма x −452 … ніс 462), палуба g.deckY = −70,
  кіль g.keelY = 46, верх вишки y −462. Уся довжина в кадрі 1920 × 1080 — s ≈ 1.9 (вишка тоді виходить за верх кадру ≈ на третину); увесь корабель із вишкою — s ≈ 1.6–1.7.
  · **g.derrick** — вишка з платформою · **g.legs** — обидві docking legs (піднято: низ на кілі; опустити `T(e.legs, {y: 220, duration: 2}, at)`; `legs: 220` — опущені з кадру 0)
  · **g.pipe** — колона труби від підлоги вишки (y −112) вниз крізь басейн; довжина під кілем — **g.pose.pipe** секцій по 60 футів (**g.sec** = 88 px на секцію, рисками стиків):
    `T(e.pose, {pipe: 6, duration: 3}, at)` (або по секції за твін — «60 футів за раз»); **g.pipeTip** — група на кінці труби (їде з pose.pipe): `captureVehicle(e.pipeTip, 0, 0, .32, {lw: LWc / s})`;
    g.pipeTipY() — y кінця труби. g.ftPx ≈ 1.48 px на фут (масштаб корабля).
  · **cutaway:true** — розріз середини (x −150 … 150, від палуби до кіля): **g.pool** — місячний басейн (темний колодязь x −125 … 125, вода g.poolWater від ватерлінії), **g.poolIn** — група в басейні
    в координатах корабля (між колодязем і колонами docking legs): `captureVehicle(e.poolIn, 0, -66, .32, {lw: LWc / s})` — клешня рівно вміщається; g.poolAt = [0,0]. Без cutaway g.pool / g.poolIn порожні.
  · **g.doors** = [ліва, права] — донні стулки під басейном (y 46…53, видно й без розрізу): відсунути `T(e.doors[0], {x: -134}, at)`, `T(e.doors[1], {x: 134}, at)`; `doors:'open'` — відсунуті з кадру 0
    (g.doorL, g.doorR — ті самі групи).
  · **g.crates[i]** — 8 ящиків на гелімайданчику, кожен окремо (стос 4 + 3 + 1, знизу вгору), видно перші `crates` штук, решта opacity 0: `T(e.crates[5], {opacity: 1, duration: .2}, at)`;
    g.crateAt[i] — низ-середина ящика (куди його ставить гак гелікоптера); g.helipad.
  · **g.name** — напис HUGHES GLOMAR EXPLORER на борту біля носа (окрема група, не дзеркалиться; центр **g.nameAt** = [300, −38]): «натягнути» `gsap.set(e.name, {scaleX: 0, svgOrigin: '300 -38'})` →
    `T(e.name, {scaleX: 1}, at)`; `name:false` — схований. · **g.flag** — прапор на кормі (FLAG_US; null — без) · **g.foam** — бурун і слід · g.gantry, g.hull.
- `captureVehicle(p,x,y,s,{open=1, fingers=5, crack=0, hold=false, flip})` → g — клешня Clementine збоку: «вуздечка» до труби, довгий сталевий хребет-ферма ironM, 5 пар вигнутих пальців знизу,
  опори breakout legs на кінцях. **(0,0) — точка кріплення до труби (g.pipeAt = [0,0])**; ≈ 624 × 386 (хребет x −312 … 312, y 66 … 132; шарніри пальців y 124; гаки до y ≈ 336; опори до 342).
  На весь кадр — s ≈ 2.2; у басейні / на трубі корабля — s_корабля · .32.
  · **g.pose.close** 0…1 (= 1 − open): 0 — пальці розведені (відхилені до глядача й від нього — збоку вкорочені й трохи розходяться), 1 — замкнені під корпусом: `T(cv.pose, {close: 1, duration: .6}, at)`;
    «смикнулись» — короткий твін close .2 → 0 → 1 з yoyo.
  · **g.fingers[i]** — ближній палець пари i (зліва направо; з тріщиною): зламати `T(cv.fingers[i], {rotation: 40, x: 30, y: 90, opacity: 0, svgOrigin: cv.fingerAt[i], duration: .5}, at)`;
    **g.fingersFar[i]** — дальній палець; **g.pairs[i]** = [ближній, дальній] — зламати пару одним твіном `T(cv.pairs[i], {…, svgOrigin: cv.fingerAt[i]}, at)`; **g.fingerAt[i]** — шарнір, рядок 'x 124'
    (у координатах клешні без дзеркала). Ці групи не чіпають pose.close — рух і злам не сваряться.
  · **g.crack** — тріщина на пальці 2 (g.fingers[1]); **g.pose.crack** 0…1 — довжина тріщини (`T(cv.pose, {crack: .6, duration: .4}, at)`; 05 → .3, 07 → .7, 08 → 1); **g.crackAt** — середина тріщини (наїзд камери).
  · **g.hold** — група між пальцями (позаду ближніх, попереду дальніх), координати клешні; **g.holdAt** = [0, 296] — вісь човна s .8, днище лягає на гаки (y 320):
    `submarine(cv.hold, 0, 296, .8, {type: 'golf2', wreck: true, lw: LWc / s})`; ніс 38 футів крупно — `submarine(cv.hold, -840, 236, 2.8, {type: 'golf2', part: 'bow', wreck: true, lw: LWc / s})`.
    `hold:'sub'|'bow'|'aft'` малює це саме (g.wreck — той човен). · **g.legs** — опори breakout legs · g.near / g.far — службові (їх крутить pose.close; не твінити).
- `submarine({type:'golf2', part:null|'bow'|'aft', wreck, xray, surfaced, star=true, number, tone, flip, periscope, snorkel, antenna})` → g — радянський дизельний ракетний човен проєкту 629А «Golf II»
  (K-129): як Foxtrot, але довший (корпус x −300 … 338, гвинт до −324) і з довгою високою рубкою (x 10 … 244, верх y −140): ззаду три ракетні шахти з кришками згори (**g.hatches[i]**), спереду місток;
  шноркель, перископ, антена (сховати — як у Foxtrot, g.mastDrop). (0,0) — середина корпусу на осі, як у submarine.
  · **part:'bow'** — лише носові ≈ 38 футів (x 262 … 338) з рваним краєм ззаду; **'aft'** — решта з рубкою й шахтами, рваний край спереду; обидві на тих самих x, y, s стикуються зубець у зубець
    (у 08 розвести: `T(aft, {x: '-=40', y: '+=300', rotation: 8, …})`); **g.partAt** — центр намальованої частини (для камери).
  · **wreck:true** — уламок на дні: тьмяний ironD (типово), плями мулу mudD (**g.mud**), вм'ятини, обірваний леєр, щогли сховані, без бульбашок, піни й ліхтаря, зірка тьмяна.
  · **xray:true** — «рентген» рубки: **g.xray** — вікно на ракетній частині рубки (opacity 0 без xray; показати `T(sub.xray, {opacity: 1}, at)`), у ньому **g.xrayMissiles** — масив 3 ракет у шахтах
    (кожна окремо: підсвітити, підняти `T(sub.xrayMissiles[1], {y: -20}, at)`; g.missiles — те саме), g.xrayIn, g.xrayAt = [90, −84].
  · g.sail, g.hull, g.below, g.star, g.props, g.bubbles, g.foam, g.bridge / g.bridgeAt — як у Foxtrot. cutaway, view 'top', snow, lamp, hatch для golf2 немає (g.lamp, g.hatch, g.snow — порожні групи).
- `deepSea(p,x,y,s,{w=1920, h=3240, surface=true, seabed=true, scale=true, marks=[], depth=16500, size=24, scaleX=110, particles=90, seed=3})` → g — готове тло вертикального розрізу океану (як orbitBg):
  **(0,0) — лівий верхній кут**, усе обрізано по w × h. Смуга неба sky і хвилі вгорі (g.surfaceY = 140; без surface — 0), вода темнішає донизу смугами (water → waterDk → mudD → mudXD → nWaterLt →
  nWater → nWaterDk → night4), частинки «морського снігу», дно з мулом і камінням (**g.seabedY** = h − 170; без seabed — h). Панорама вниз — камера по y від 0 до h.
  · **g.yAt(feet)** → y глибини (0 ft = g.surfaceY, depth = g.seabedY); g.feetAt(y) — навпаки. · **g.scale** — вертикальна лінійка ліворуч (x = scaleX): риски кожні 1 000 ft, підписи кожні 2 000 ft і на дні
    (0 FT … 16,500 FT, Golos Text white, розмір size; scale:false — схована). · `marks: [[12500, 'TITANIC'], [16500, 'K-129']]` — червоні мітки з підписом sun (**g.marks[i]**, підпис від x = g.marksX).
  · g.sky, g.water, **g.particles** (дрейф у live(): `gsap.set(ds.particles, {y: -((g * 6) % 40)})`), g.waves, **g.seabed**, g.inner. Предмети ставити в mid ПІСЛЯ тла:
    `liner(mid, 900, ds.yAt(12500), 1, {wreck: true})`, `submarine(mid, 1100, ds.seabedY - 6, 1, {type: 'golf2', wreck: true})`.
- `liner(p,x,y,s,{wreck=false, lights=false, flip})` → g — силует «Титаніка»: довгий чорний корпус ironXD з білою смугою й червоним низом, біла надбудова з вікнами, **чотири труби** sun з чорними
  верхами (g.funnels), дві щогли з антеною. Ніс праворуч, **(0,0) — ватерлінія посередині**, ≈ 702 × 212 (корпус x −350 … 352, труби до y −176, щогли до −190).
  · **wreck:true** — носова половина на дні: тьмяна, у мулі, рваний край ліворуч, без труб, повалена щогла; **(0,0) — дно під серединою уламка** (x −46 … 346, верх y ≈ −128).
  · **g.lights** — прожектори й рамка «музею» (opacity 0, доки не lights; `T(t.lights, {opacity: 1, duration: 1.5}, at)`): **g.beams** — два конуси світла згори (g.beamAt), **g.frame** — золота рамка
    навколо (sun, кутики hM). g.body.
- `hmbBarge(p,x,y,s,{roof='closed'|'open', sunk=0, flip})` → g — баржа HMB-1: довга низька темна коробка (ironD) з дахом-ангаром і написом HMB-1. **(0,0) — ватерлінія посередині (на плаву)**,
  ≈ 624 × 172 (x −312 … 312, верх даху y −122, дно 50).
  · **g.roofL / g.roofR** — половини даху (x −312 … 0 / 0 … 312): розсунути `T(h.roofL, {x: -300, duration: 1.5}, at)`, `T(h.roofR, {x: 300, …}, at)`; roof:'open' — розсунуті з кадру 0.
  · **g.inside** — група всередині (між задньою й передньою стінками): `captureVehicle(h.inside, 0, -118, .45, {lw: LWc / s})`; **g.wall** — передня стінка з написом (показати нутро: `T(h.wall, {opacity: .25}, at)`).
  · **g.pose.sunk** 0…1 — баржа осідає під воду на g.depthPx = 230: `T(h.pose, {sunk: 1, duration: 4}, at)`; поки 0 < sunk < 1, над дахом самі видно баластні бульбашки (**g.bubbles** — зовнішня група,
    її opacity — для сцени). Воду поверх — сценою (`waterCover` / смуга води). g.body.
- `FLAG_SU_NAVY` — військово-морський прапор СРСР: біле поле, синя (glass) смуга внизу (1/6), червоні зірка й серп-молот у верхній половині, як решта FLAG_* (емблема сама): `flagTile(…,{stripes: FLAG_SU_NAVY})`,
  `flagPole(…,{stripes: FLAG_SU_NAVY})`, `freighter({flag: FLAG_SU_NAVY})`, `burialBox`, `foldedFlag({stripes})`.
- `burialBox(p,x,y,s,{flag=FLAG_SU_NAVY, tilt=0, flip})` → g — сталевий контейнер для поховання в морі: ironM, заклепки, ребра, ручки з боків, накритий прапором, що звисає на передню стінку
  хвилястим краєм. **(0,0) — дно посередині**, 220 × 90 (кришка до y −96, ручки до ±122). Поруч із person s 1 — s ≈ .6.
  · **g.drape** — прапор (flag:null — без прапора) · **g.box** — усе, що нахиляється · **g.pose.tilt** — нахил у градусах навколо правого нижнього кута (край дошки; з flip — лівого; g.tiltAt):
    `T(bb.pose, {tilt: 24, duration: 1.5}, at)`, далі сам ящик за борт — `T(bb, {x: '+=60', y: '+=200', opacity: 0, …}, at2)`; `tilt: 12` — нахилений з кадру 0.
- `foldedFlag({stripes: FLAG_*})` — трикутник складеного прапора з будь-якого FLAG_*: смуги паралельно основі; FLAG_SU_NAVY — біле поле, синя смуга біля основи, червоні зірка й серп-молот (g.stars);
  без stripes або FLAG_US — як було. Розмір, (0,0), rot, shadow — ті самі.
- `courtroom({emblem})` — `emblem:false` — над суддями без герба (g.emblem порожня), `emblem:'us'` — кругла печатка США (золоте кільце, синє коло, 13 білих зірок, щит); без опції (або 'su') — як було.
- `tvSet(p,x,y,s,{on=true, label='', flip})` → g — телевізор 1970-х на чотирьох ніжках: дерев'яний корпус wood, опуклий екран у темній рамці, дві ручки й решітка динаміка праворуч, антена-«вуса».
  **(0,0) — підлога посередині**, ≈ 240 × 330 (корпус x −120 … 120, y −226 … −36; антена до −320). Екран — центр **g.screenAt** = [−30, −150], 160 × 116 (g.screenW, g.screenH).
  · **g.content** — вміст екрана, обрізаний по склу, (0,0) — центр екрана: `studioMic(tv.content, 0, 22, .3, {lw: LWc / s})`; `label:'NATIONAL TV'` — червоний рядок унизу екрана (у g.content).
    on:false — екран темний, g.content і g.glow сховані (увімкнути: `T(tv.content, {opacity: 1}, at)`, `T(tv.glow, {opacity: 1}, at)`).
  · **g.glow** — тепле світло екрана навколо · **g.knobs** — ручки (g.knobAt) · g.antenna, g.shine.
- Відповідність назв із bible 10 → kit: усі імена функцій, опцій і груп — ті самі (glomarExplorer g.pool, g.poolIn, g.doors, g.pipe + pose.pipe, g.crates, g.name, g.flag, g.foam, g.legs, g.derrick;
  captureVehicle open, fingers, crack, hold, pose.close, pose.crack, g.fingers[i], g.fingerAt[i], g.crack, g.hold, g.pipeAt; submarine type 'golf2', part, wreck, g.xrayMissiles; deepSea surface, seabed,
  scale, marks, g.scale, g.yAt, g.seabedY; liner wreck, lights, g.lights; hmbBarge roof, sunk, g.roofL, g.roofR, g.inside, pose.sunk, g.bubbles; FLAG_SU_NAVY; burialBox flag, tilt, g.drape;
  foldedFlag stripes; tvSet on, label, g.content, g.glow, g.knobs; courtroom emblem false | 'us'). Уточнення: **g.doors — масив [ліва, права]**; **pose.pipe — у секціях по 60 футів** (88 px);
  **crates — скільки з 8 ящиків видно**; **g.fingers[i] — ближній палець пари** (пару разом — g.pairs[i]); «розкриті» пальці — вкорочені збоку, а не розвернуті; **g.xrayMissiles — масив 3 ракет**
  усередині вікна g.xray (показувати g.xray); deepSea h типово 3240 (= 1080 · 3), marks — масив [фути, підпис]; burialBox tilt — ще й g.pose.tilt. Додатково: glomarExplorer legs (опція), g.pipeTip,
  g.pipeTipY, g.sec, g.ftPx, g.poolWater, g.poolAt, g.doorL/R, g.crateAt, g.nameAt, g.helipad, g.gantry, g.hull, g.deckY, g.keelY; captureVehicle g.fingersFar, g.pairs, g.crackAt, g.holdAt, g.legs, g.wreck;
  golf2 g.hatches, g.partAt, g.mud, g.missiles; deepSea depth, size, scaleX, particles, seed, g.feetAt, g.surfaceY, g.marks, g.marksX, g.particles, g.water, g.seabed; liner g.beams, g.frame, g.funnels, g.body;
  hmbBarge g.wall, g.body, g.depthPx; burialBox g.box, g.tiltAt; tvSet g.screenAt, g.antenna, g.shine, g.knobAt.
- Нові імена kit: `glomarExplorer captureVehicle deepSea liner hmbBarge burialBox tvSet FLAG_SU_NAVY` — свої змінні називай `ship1`, `gx`, `claw`, `cv1`, `deep1`, `ds`, `titanic`, `ln1`, `barge1`,
  `box1`, `tv1`; службові (не викликати й не брати імена): `_f119 _golf119 _ffold119 _court119 _flagEmblem119`.
Kit 1.20.0 (відео 11 «The War of the Pacific», 1879; усі `(p,x,y,s,opts)` →g; нових кольорів і товщин немає; усе старе малюється як у 1.19.0;
каталог — `etalons/gallery/page-42.jpg … page-44.jpg`, файл `scene-15.html`):
- `FLAG_CL` (біла вгорі, червона внизу, кантон glass із білою зіркою) · `FLAG_PE` (три вертикальні: accent / white / accent) · `FLAG_BO` (accent / sun / leaf) — як решта FLAG_*:
  `flagPole(…,{stripes: FLAG_PE})`, `flagTile(…,{stripes: FLAG_CL})`, `warship({flag: FLAG_BO})`. `foldedFlag` / `burialBox` вертикальних смуг FLAG_PE не малюють.
- `pacificMap(p,x,y,s,{w=560, h=760, sea, peru, bolivia, chile, labels=false, view})` — захід Південної Америки, кордони 1879; **(0,0) — центр рамки**, за рамкою обрізано. Кольори: Перу sun, Болівія leaf,
  Чилі blush, море waterLt, інші країни hL. **view** типово за формою рамки: `'all'` — від Ліми до півдня від Антофагасти; у горизонтальній (w > h·1.1, напр. `{w:760,h:440}`) — `'south'`:
  від Тітікаки до півдня від Антофагасти, **Ліми й Чоррільйоса в кадрі немає** (точки g.pt.lima / chorrillos тоді за рамкою). `view:'all'` можна задати й явно.
  · **g.peru, g.bolivia, g.chile, g.tarapaca, g.tacnaZone, g.aricaZone** — частини (три останні лежать усередині g.peru, кордонів між ними в спокої не видно).
  · **g.litoral** — болівійське узбережжя окремим шматком (тонкий контур; під ним море): відсунути `T(m.litoral, {x: -90, rotation: -5, svgOrigin: m.litoralAt, duration: 1}, at)`.
  · **g.desert** — крапки Атаками поза узбережжям Болівії, **g.litoralDots** — крапки на g.litoral (їдуть із ним); «густішають» — твінити обидві.
  · **g.border** — червоний пунктир кордонів 1879 (видно одразу), **g.borderSegs** — 6 шматків з півночі на південь (промалювати по черзі: SET opacity 0, далі T по одному). **g.ring** (opacity 0) — пунктир довкола Болівії без моря.
  · **g.tint(name, tone='var(--blush)')** → група з **opacity 0**, name: `litoral | tarapaca | tacnaZone | aricaZone`; повторний виклик з тими самими name і tone дає ту саму групу.
    Перефарбувати: `const t1 = m.tint('litoral'); T(t1, {opacity: 1, duration: 1}, at)`. Від півдня на північ: `gsap.set(t1, {opacity: 1}); t1.pose.fill = 0; T(t1.pose, {fill: 1, duration: 1.4}, at)`.
  · **g.hatch(name, tone='var(--accent)')** → група косої штриховки, **g.lines** — риски по черзі, усі opacity 0: `h1.lines.forEach((q, i) => T(q, {opacity: 1, duration: .05}, at + i * .04))`. Викликати в BUILD.
  · **g.lineD** — готові `d` ліній для `mapRoute`: loa, s24, camarones (північна межа Тарапаки), sama, line1929, litoralEast, peruBolivia. **g.d** — контури litoral / tarapaca / tacnaZone / aricaZone.
  · **g.xy(lon, lat)** → [x,y]; **g.pt**: lima, chorrillos, tacna, arica, iquique, pisagua, angamos, mejillones, antofagasta, calama, lapaz, titicaca. `mapRoute` / `mapPin` — як у koreaMap
    (той самий x, y, s; шпилька — на `x + g.pt.calama[0]*s`). **g.labels** (opacity 0 без labels), **g.label** = {peru, bolivia, chile}. Ще: g.land, g.lake, g.waves (зсувати по x).
- `coin(p,x,y,s,{label='10', sub='CENTAVOS', glint=false, rot})` — монета Ø 120, sun, рифлений край; **(0,0) — центр**. Котити: `T(c, {rotation: 360, svgOrigin: '0 0'}, at)` (рух по x — окремою обгорткою).
  **g.face** — середина з написом, **g.glint** — відблиск (opacity 0 без glint). У руку: `coin(fig.hand, 0, 0, .2, {lw: LWc / sФігурки})`.
- `writingDesk(p,x,y,s,{open=0, lock=true, tone})` — деревʼяний письмовий стіл XIX ст. на точених ніжках, одна велика шухляда; **(0,0) — підлога посередині**, ≈ 424 × 220.
  · **g.pose.open** 0…1: `T(d.pose, {open: 1, duration: .5}, at)` — шухляда виїжджає вниз-уперед на 96. · **g.content** — (0,0) центр нутра, їде з шухлядою й обрізане по прорізу (при open 0 не видно нічого):
    `envelope(d.content, 0, 0, 1, {w: 160})`. · **g.drawer** — передня стінка (не твінити: її веде pose.open). · **g.top** — група на стільниці, (0,0) — середина верху: предмет ставити низом на y 0.
  · **g.lockAt** = [0,-164] (при open 0; відкрита шухляда — y + 96·open), **g.lock** — накладка замка (lock:false — схована).
- `seabird(p,x,y,s,{state:'fly'|'stand', flip})` — гуанай, ≈ 70, дзьоб праворуч. **stand: (0,0) — земля між лапами; fly: (0,0) — середина тулуба.**
  · **g.wingL / g.wingR** (дальнє / ближнє): махати `T(bd.wingR, {rotation: 30, svgOrigin: bd.shoulder}, at)` або **g.pose.flap** 1 (вгору) … 0 … −1 (вниз), лише в польоті —
    у live(): `bd.pose.flap = Math.sin(g * 9)`. · **g.head** (кивок навколо **g.headAt**), **g.body**.
- `warship(p,x,y,s,{type, flag=null, flip, smoke=true, foam=true})` — корабель збоку, ніс праворуч, **(0,0) — ватерлінія посередині** (днище до y 18 — воду поверх малює сцена). **flag типово null — передавай явно.**
  type: `'huascar'` ≈ 525 (типовий; низький темний борт із білою смугою, таранний ніс, одна кругла башта з гарматою, жовта труба, місток, одна щогла з марсом) · `'ironclad'` ≈ 645 (вищий борт, каземат із портами,
  дві щогли) · `'corvette'` ≈ 550 з бушпритом (деревʼяна, три щогли з реями, труба) · `'schooner'` ≈ 350 з бушпритом (без труби) · `'transport'` ≈ 520 (пасажирський пароплав без гармат) · `'launch'` ≈ 225 (катер 1960-х).
  · **g.hull, g.funnel, g.masts, g.smoke, g.flag, g.foam, g.bridge** (надбудови, місток, шлюпки), **g.deckY** (палуба), **g.bridgeAt** — де стояти людині (huascar [−16,−96]; person s ≈ .55 при корабля s 1).
  · **g.holes** — 3 пробоїни, кожна opacity 0: `T(sh.holes[0], {opacity: 1, duration: .1}, at)`.
  · huascar: **g.turret** (з гарматою), **g.gun**, **g.turretAt** — вісь: повернути гарматою назад `T(sh.turret, {scaleX: -1, svgOrigin: sh.turretAt, duration: .6}, at)`;
    **g.muzzleAt** — дуло (носом уперед; у повернутої башти x = 2·74 − 176 = −28). В інших типів g.turret порожня.
  · smoke:false — дим схований (увімкнути opacity), schooner і launch диму не мають. foam:false — без буруна. Значок на мапі: `warship(…, k, {type: 'huascar', lw: LWc * .7})`, k ≈ .2.
- `statue(p,x,y,s,{plaque='ABAROA', tone='var(--stone)'})` — камʼяний памʼятник: цивільний у капелюсі з рушницею в кроці вперед на східчастому постаменті; **(0,0) — земля під серединою**, ≈ 200 × 425
  (ноги постаті на y −224). **g.figure, g.plinth, g.plaque**.
- Нові імена kit: `pacificMap coin writingDesk seabird warship statue FLAG_CL FLAG_PE FLAG_BO` — свої змінні називай `map1`, `pm`, `coin1`, `desk1`, `bird1`, `ship1`, `statue1`; службові (не брати):
  `_f120 _band120 _flagEmblem120 _PAC120`. (`coin` заведено як властивість window, щоб готова сцена 03 відео 07 зі своєю `const coin` і далі працювала.)
Kit 1.21.0 (відео 12 «Operation Chavín de Huántar», Ліма 1996–97; дозвіл власника 30.11 — bible 12, «Потрібно в kit», пункти 1–12; нових кольорів, товщин і шрифтів немає; старе не змінено — код лише
дописано в кінець draw.js; у старі функції додано тільки рядки-диспетчери: `hatFn` ('miner' → `_hat121`), `_outfit` ('jersey', 'vest' → `_fit121`); сторінки 1–21, 25–26, 31 перезняті — байт у байт ті самі;
каталог — `etalons/gallery/page-45.jpg`, `page-46.jpg`, файл `scene-16.html`):
- `residenceCut(p,x,y,s,{tone, dig=0, time=3+23/60, hole=false, soil=true, garden=true, furniture, curtains})` — двоповерхова резиденція без передньої стіни («лялькова хата»). **(0,0) — рівень землі
  (підлога зали) у точці x 0**; межі ≈ x −780 … 700, y −702 (комин) … 360 (низ ґрунту) — **увесь розріз у кадрі 1920 × 1080 при s ≈ 1** (g.box = [−780,−700,1480,1060]). Фігурка s 1 (≈ 121) — у пів кімнати.
  Будинок x −660 … 200: внизу кухня (x −640 … −430), сходи (−430 … −260), зала з паркетом (−300 … 180); перекриття y −270 … −250; нагорі три кімнати з матрацами й сходовий майданчик з поруччям
  (підлога 2-го поверху y −270); дах до y −640. Праворуч сад x 200 … 680 із наметом і муром; під усім — ґрунт soil y 0 … 360 із шахтою ліворуч (x −722).
  · **Групи для фігурок** (стоять перед задньою стіною; фігурки з `lw: LWc / s`): **g.kitchen, g.hall, g.upstairs** (у ній **g.rooms[0..2]**), **g.garden**, а шахтарів — у **g.tunnels**.
    **g.spots** = {kitchen, hall (5 точок), rooms (по одній на кімнату), garden} — [x, y] ніг: `person(rc.hall, ...rc.spots.hall[0], 1, 'cap', false, false, LWc / s, {outfit:'jersey'})`.
  · **Тунелі**: три гілки від шахти — kitchen (до x −540), hall (до x −40, під дірку), tent (до x 470); магістраль на y 230 (g.trunkY), ширина 56 (g.tunnelW; шахтар s ≈ .4 стоїть на y 250).
    **g.pose.dig** 0…1 — усі три разом; окремо **g.pose.digKitchen / digHall / digTent**: `T(rc.pose, {digHall: 1, duration: 3}, at)`. Довжина кожної гілки — від шахти до її кінця
    (у спільній магістралі видно найдовшу). Опція `dig: .5` або `dig: {hall: 1, tent: .3}`. **g.tipXY(name)** → [x,y] кінця гілки зараз (шахтар біля забою); g.tunnelAt — кінці (y 46), g.shaftAt.
  · **g.hole** — дірка в підлозі зали над кінцем гілки hall (opacity 0, доки не hole; **g.holeAt** = [−40,−6]).
  · **g.clock** — настінний годинник у залі (центр g.clockAt = [−55,−172]), **g.hourHand / g.minHand**; **g.pose.time** — години дробом: `T(rc.pose, {time: 3 + 23/60, duration: 2}, at)` (3:17 → 3:23).
  · **tone:'wood'** — та сама хата деревʼяна (дошки, без меблів, годинника, штор, намету й кущів; furniture / curtains можна ввімкнути явно). soil:false — без ґрунту й тунелів, garden:false — без саду.
  · Ще: g.house, g.soil, g.tunnel {kitchen, hall, tent}, g.windows, g.curtains (штори sun з червоною смугою — та сама тканина, що в curtainBall), g.furniture, g.stairs, g.roof, g.tent, g.shrubs, g.gardenAll.
- `curtainBall(p,x,y,s,{rot=0, tone='var(--sun)', stripe='var(--accent)', tape='var(--paper)', shadow=false})` — мʼяч зі згорнутої штори в скотчі, Ø ≈ 30, **(0,0) — центр**.
  **g.ball** — крутити `T(b.ball, {rotation: 360, svgOrigin: '0 0'}, at)` (політ — самою групою), g.tape, **g.shadow** — тінь на y 17 (opacity; shadow:true — з кадру 0).
- Убір **hat 'miner'** (person / trooper) — жовта каска sun із ліхтариком; сам вдягає overalls mudLt (COAT/PANTS/OUTFIT.miner). Промінь праворуч: **fig.beam** (opacity; `beam:false` — схований,
  `beamDir:'left'` — ліворуч), **fig.lamp** — скло ліхтарика. `person(mid, x, y, 1, 'miner')`.
- Одяг **outfit 'jersey'** `{tone, stripe='var(--white)', number}` — футболка клубу без емблем: смуга на грудях і номер (колір stripe). Рукави фігурки беруть **coat**, тому колір футболки задавай через coat
  (tone лише перефарбовує тулуб): `person(…, 'cap', false, false, LWc, {outfit:'jersey', coat:'var(--accent)', stripe:'var(--white)', number:'10', pants:'var(--ironXD)'})`.
- Одяг **outfit 'vest'** `{vestTone='var(--ironXD)', tie}` — темний бронежилет з липучками поверх костюма (сорочку й краватку видно в комірі): `person(…, 'none', false, false, LWc, {outfit:'vest', coat:'var(--ironM)'})`.
- `ambulance(p,x,y,s,{flip, light=false, label='AMBULANCE', door=0, doors=0, tone='var(--white)'})` — швидка-фургон 1990-х збоку, ніс праворуч, **(0,0) — земля під серединою**, ≈ 290 × 140 (bus ≈ 300):
  біла, червона смуга, хрест, напис (не дзеркалиться), дві мигалки. **g.light** — сяйво мигалок (opacity; блимати) · **g.wheels** · **g.pose.door** 0…1 — бічні розсувні двері їдуть назад, видно темний салон:
  **g.inside** — група в салоні ((0,0) — підлога посередині прорізу 52 × 98, клип; `trooper(a.inside, 0, 0, .7, {…, lw: LWc / s})`) · **g.doors** + **g.pose.doors** 0…1 — задні двері відчиняються за корму.
- `apc(p,x,y,s,{tone='var(--leafDk)', flip, hatch=false})` — колісний БТР 1990-х без знаків, 4 колеса, башточка з кулеметом; ніс праворуч, **(0,0) — земля під серединою**, ≈ 380 × 155 (як tank).
  g.hull · **g.wheels** (центри g.wheelAt) · **g.turret**, **g.barrel** (навколо g.barrelAt) · **g.hatch** (навколо g.hatchAt; hatch:true — відчинений).
- `guitar(p,x,y,s,{xray=false, rot=0, tone='var(--woodLt)'})` — акустична гітара, **(0,0) — низ корпусу посередині**, ≈ 90 × 256; у руки фігурці — s ≈ .45. **g.xray** — «рентгенівське вікно» в нижній деці
  (opacity 0 без xray; центр g.xrayAt), у ньому **g.radio** — рація з антеною (g.antenna, g.led — блимати) · g.strings · g.body · g.neck.
- Реквізит для мікрофонів (bible п. 8; усі →g, s = 1 — крупний план):
  · `book(p,x,y,s,{open=false, hollow=true, title='', tone='var(--accent)'})` — **(0,0) — низ посередині**. Закрита: обкладинка 114 × 152 з написом; розкрита: розворот 236 × 150, у правій сторінці
    схованка (hollow). **g.inside** — група в схованці ((0,0) — її центр, g.insideAt; у закритій схована) · g.cover, g.pages. `bugMic(bk.inside, 0, -20, .9, {lw: LWc / s})`.
  · `waterBottle(p,x,y,s,{level=.75})` — 19-літрова бутиль для кулера, **(0,0) — низ посередині**, ≈ 96 × 168. **g.inside** — група у воді (за склом, клип по бутлі; (0,0) — g.insideAt = [0,−40]) · g.water · g.cap.
  · `boardGame(p,x,y,s,{open=true, lift=0, title='GAME', tone='var(--accent)'})` — коробка в три чверті, **(0,0) — низ передньої стінки посередині**, ≈ 280 × 110. open — дошка з клітинками й фішками
    (**g.board**, **g.pieces**), інакше кришка з написом (g.lid). **g.pose.lift** 0…1 — дошка (кришка) піднімається на 80, під нею тайник **g.inside** ((0,0) — центр дна, g.insideAt).
  · `bugMic(p,x,y,s,{wire=true, rot=0})` — мікрофон «з сірникову голівку»: **(0,0) — центр голівки** (r 6), корпус донизу, дротик хвилькою ≈ 78. g.head, g.wire, g.led.
- `speakerStack(p,x,y,s,{waves=false, flip})` — концертний стек: 2 × 2 басові кабінети й рупорний зверху на кейсі з колесами, **(0,0) — земля посередині**, ≈ 176 × 310; хвилі праворуч.
  **g.cones** — 4 динаміки (центри g.coneAt); **g.pose.boom** 0…1 — «качають»: у live() `sp.pose.boom = Math.abs(Math.sin(g * 30))` · **g.waves** (opacity 0 без waves), g.waveArcs, g.waveAt.
- `chavinTemple(p,x,y,s,{galleries=1, cut=true, under=true})` — камʼяний храм Чавін у розрізі: дві тераси з кладкою, святилище згори, чорно-білий портал, підземні галереї. **(0,0) — земля посередині**,
  ≈ 740 × 470 (x −370 … 370, y −322 … 150; under:false — без смуги ґрунту, галереї тоді обрізано по землі). **g.pose.galleries** 0…1 — галереї промальовуються від порталу по черзі:
  `gsap.set(t.pose, {galleries: 0}); T(t.pose, {galleries: 1, duration: 2}, at)` (g.galleries, g.galleryLines). **g.heads** — голови-шипи на стіні, **g.head** — велика (центр g.headAt = [200,−192]) · g.portal.
- `faxMachine(p,x,y,s,{text='I RESIGN', paper=0, sub=true})` — офісний факс 2000 р., **(0,0) — стіл під серединою**, ≈ 260 × 110 (з аркушем — до y −250). **g.pose.paper** 0…1 — аркуш виїжджає вгору
  зі щілини: `T(fx.pose, {paper: 1, duration: 2}, at)`; **g.paper** (клип по щілині), **g.text** — напис угорі аркуша (sub — рядки й підпис під ним), **g.led** — індикатор (opacity), g.handset, g.tray.
- Відповідність bible 12 → kit: п. 1 residenceCut — g.hall, g.kitchen, g.upstairs, g.garden, g.tent, g.tunnels, g.hole, g.clock, pose.dig (+ digKitchen/digHall/digTent), pose.time, tone 'wood'
  (точки для гравців — g.spots); п. 2 curtainBall; п. 3 hat 'miner' + fig.beam; п. 4 outfit 'jersey' {tone, stripe, number}; п. 5 ambulance g.light, g.doors (+ бічні двері g.door, g.inside);
  п. 6 outfit 'vest'; п. 7 guitar({xray}) g.radio; п. 8 book / waterBottle / boardGame / bugMic (мікрофон); п. 9 speakerStack g.waves, g.cones (+ pose.boom); п. 10 apc; п. 11 chavinTemple g.galleries
  (pose.galleries), g.head; п. 12 faxMachine g.paper (pose.paper).
- Нові імена kit: `residenceCut curtainBall ambulance apc guitar book waterBottle boardGame bugMic speakerStack chavinTemple faxMachine` — свої змінні називай `rc`, `house1`, `ball1`, `amb1`, `apc1`,
  `gtr`, `book1`, `bottle1`, `game1`, `mic1`, `stack1`, `temple1`, `fax1`; службові (не брати): `_f121 _tube121 _hat121 _fit121` (`book` заведено як властивість window, як coin, — готові сцени 08 відео 04 і 10 відео 10 зі своєю `const book` працюють).
Kit 1.22.0 (відео 13 «Kinmen: odd days», Кіньмень 1958–79; дозвіл власника; усі `(p,x,y,s,opts)` →g; нових кольорів, товщин і шрифтів немає; старе не змінено — код лише дописано в кінець draw.js;
сторінки 1–46 перезняті — байт у байт ті самі, що до зміни; каталог — `etalons/gallery/page-47.jpg`, файл `scene-17.html`):
- `artilleryShell(p,x,y,s,{rot=0, flip, tone='steel'|'rust', leaflet=false, casing=false})` — артснаряд 1950-х збоку, ніс праворуч, **(0,0) — центр дна**, ≈ 160 × 44 (x 0 … 160, y −22 … 22):
  корпус ironM (x 0 … 92), мідний поясок mudLt (x 12 … 24), оживальний ніс (до x 146), підривник ironD (до 160). rot — поворот навколо (0,0) (стоїть носом угору — `rot: -90`).
  · **tone 'rust'** — корпус і ніс mud з плямами mudD (поясок і підривник ті самі).
  · **leaflet:true** — агітаційний снаряд: шов уздовж осі, **g.top** — верхня половина корпусу (з верхом пояска); відкинути навколо заднього краю шва **g.topAt** = [0,0]:
    `T(sh.top, {rotation: -40, svgOrigin: '0 0', duration: .4}, at)` (з flip — та сама команда). Під нею **g.scroll** — згорнутий сувій paper (x 8 … 88, y −13 … 13; у закритому не видно):
    витягти `T(sh.scroll, {x: 40, y: -46, rotation: -12, svgOrigin: '48 0', duration: .5}, at)`. g.body / g.band тоді — нижня половина.
  · **casing:true** — порожня гільза без носа й підривника (≈ 98 × 44, відкритий торець із темним нутром; g.nose і g.fuze порожні). Можна з leaflet і rust.
  · Групи: **g.body, g.band, g.nose, g.fuze, g.top, g.scroll** (без leaflet g.top і g.scroll порожні). Фігурці в руки — s ≈ .35.
- `cleaver(p,x,y,s,{rot=0, flip})` — китайський ніж-сікач: прямокутне лезо ≈ 120 × 56 ironL (обух угорі, риска й світла фаска вздовж леза), руків'я wood 50 × 14 з двома заклепками й сталевою втулкою.
  **(0,0) — кінець руків'я** (крутити навколо нього), лезо праворуч; ≈ 172 × 56 (x 0 … 172, y −14 … 42). У руку: `cleaver(fig.hand, 0, 0, .3, {rot: -35, lw: LWc / sФігурки})`. **g.blade**, g.handle.
- `anvil(p,x,y,s)` — ковадло ironD з рогом ліворуч на дерев'яному пні wood; **(0,0) — середина низу пня**, ≈ 172 × 118 (ріг до x −112, п'ята до x 60, пень x −50 … 50, висота 70).
  **g.top** — група на робочій поверхні ((0,0) — її середина, **g.topAt** = [0,−118]): предмет ставити низом на y 0 — `cleaver(a.top, -40, -8, .5, {lw: LWc / s})` · g.anvil, g.stump.
- `forge(p,x,y,s,{smoke=true})` — горно: цегляний короб stone 180 × 112 з бортиком, жар ember і вогонь угорі (як campfire), зольник-арка спереду; **(0,0) — земля посередині**,
  ≈ 192 × 215 (вогонь до y −215, дим до y −316). **g.flame** — полум'я ((0,0) групи — y −116; гойдати `T(fg.flame, {scaleY: 1.15, svgOrigin: '0 0', yoyo: true, repeat: 3}, at)`, гасити opacity),
  **g.smoke** (smoke:false — порожня), g.coals, g.box.
- `aim9(p,x,y,s,{rot=0, flip})` — ракета AIM-9 Sidewinder збоку: тонка труба ironL 150 × 10 (з головкою), скляна головка glass, 4 малі трикутні рулі біля носа (верхній, нижній, ближній; дальній
  захований), крила з «роллеронами» біля хвоста, жовта й коричнева смуги; **ніс праворуч, (0,0) — центр**, ≈ 154 × 44 (x −79 … 75, y −22 … 22). Під крило літака s ≈ .5.
  **g.seeker** — головка (блимнути / підсвітити), **g.fins** — верхні й нижні рулі та крила (за трубою), g.finsNear — ближні (на трубі), g.rollerons, g.body,
  g.flame — вихлоп (opacity 0; пуск: `T(m.flame, {opacity: 1, duration: .1}, at)`), сопло g.nozzleAt = [−79,0].
- Нові імена kit: `artilleryShell cleaver anvil forge aim9` — свої змінні називай `shell1`, `sh`, `knife1`, `cl1`, `anv`, `anvil1`, `forge1`, `fg`, `missile1`, `m9`; службових імен немає.
Kit 1.23.0 (відео 14 «Checkpoint Charlie», Берлін 1961; дозвіл власника; нових кольорів, товщин і шрифтів немає; старе не змінено — код дописано в кінець draw.js, у `tank` лише рядок-диспетчер
для `model`; без model танк малюється тим самим кодом — сторінки 1–47 і сцени з tank дають 0 відмінних пікселів; каталог — `etalons/gallery/page-48.jpg`, файл `scene-18.html`):
- `berlinWall(p,x,y,w=1200,{strip=false, s=1})` — ранній мур 1961–62, вигляд спереду. **Четвертий параметр — довжина w, не масштаб** (масштаб — опція s). **(0,0) — земля посередині**
  (як barrack / hangar), мур x −w/2 … w/2: 5 рядів бетонних блоків stone 80 × 40 упереміш (верх y −200 ≈ дві фігурки s = 1), зверху Y-кронштейни через ≈ 120 і три нитки колючого дроту (до y −254).
  · **strip:true** — «смуга смерті» перед муром: розрівняний пісок land y 0 … 86 і ліхтарі на вигнутих бетонних стовпах через ≈ 420 (голова y −330).
  · Групи: **g.wall** (блоки), **g.brackets**, **g.wire**, **g.strip** (без strip порожня), **g.lamps**, **g.glow** — конуси світла ліхтарів (opacity 0; увімкнути `T(w.glow, {opacity: .8}, at)`);
    g.topY = −200, g.wireY = [−222, −238, −252]. Фігурки ставити на y 0 (біля муру) або на смугу y 20 … 80 (перед ним).
- `checkpointBooth(p,x,y,s,{label='CHECKPOINT', sign, flag=true})` — маленька дерев'яна будка 1961 р., біла, з трьома вікнами спереду, пласким дахом, мішками з піском (sandbags) навколо низу
  і флагштоком зі стягом США ліворуч (x −104, до y −290). **(0,0) — земля посередині будки**, будка x −62 … 62, дах y −162, табличка label над дахом до y −206 (ширина за текстом).
  **sign** — текст окремого знака на двох стовпчиках праворуч (дошка x 112 … 292, низ y −96; рядки переносяться самі, ≈ 15 знаків): `{sign: 'YOU ARE LEAVING THE AMERICAN SECTOR'}`.
  Групи: g.booth, g.windows, **g.inside** (у вікнах, обрізано по рамі x −50 … 50, y −124 … −76 — вартовий: `person(cb.inside, 0, -10, 1, 'peaked', false, false, LWc / s)`), g.sandbags, **g.label**, g.labelText, **g.flag** (flagPole; g.flag.cloth),
  **g.sign** (порожня без sign), g.signText — рядки знака.
- `boomGate(p,x,y,s,{flip, len=300})` — шлагбаум: біла стійка з червоними смугами, стріла в червоно-білу смугу з противагою ironD, рогатка під кінцем стріли. **(0,0) — земля під стійкою**,
  стріла праворуч до x len (flip — ліворуч), y −86 … −74. **g.boom** — стріла з противагою; шарнір **g.boomAt = '0 -80'**: підняти `T(b.boom, {rotation: -80, svgOrigin: b.boomAt, duration: .8}, at)`
  (з flip — та сама команда, стріла теж іде вгору). g.post, g.rest.
- `idCard(p,x,y,s,{label='DIPLOMAT', open=true, tone='var(--glass)'})` — **(0,0) — центр**. Розкрита книжечка 252 × 164: ліворуч порожнє фото 48 × 64 (**g.photo** — група, (0,0) — центр фото,
  g.photoAt = [−84,−30]; обличчя: `face(...)` або голова фігурки в g.photo) і риски тексту, праворуч напис label червоним, рядки й підпис. **open:false** — обкладинка 124 × 164 кольору tone з гербом-кругом
  і зіркою, label угорі, PASSPORT унизу. Групи: g.cover, g.pages, g.photo, g.lines, g.label (текст).
- `ticket(p,x,y,s,{text='THEATER', rot=0, tone='var(--sun)'})` — квиток 220 × 70, **(0,0) — центр**; текст за довжиною зменшується сам, під ним ADMIT ONE; перфорація x 60.
  **g.stub** — корінець праворуч (номер No 0417 упоперек): відірвати `T(t.stub, {x: 34, y: 18, rotation: 18, svgOrigin: '60 0', duration: .3}, at)` (g.stubAt = [60,0]) · g.body · g.text.
- `berlinMap(p,x,y,s,{labels=true, us, uk, fr, su})` — контур поділеного Берліна; центр (Мітте) збільшено «лупою», щоб точки біля кордону не злипались. **(0,0) — центр контуру**, 400 × ≈ 358.
  **g.sectors.us / .uk / .fr / .su** — заливки (path; типово sun / leafLt / waterLt / blush; гасити або блимати opacity), g.labels — AMERICAN / BRITISH / FRENCH / SOVIET (labels:false — сховані).
  **g.border** — лінія Схід/Захід як `mapRoute` dashed:false (pathLength 1): малювати `m.border.setAttribute('stroke-dashoffset', 1)` у SET і `T(m.border, {attr: {'stroke-dashoffset': 0}, duration: 1.5}, at)`.
  **g.pt.checkpointCharlie / friedrichstrasse** (станція, на Сході) **/ zimmerstrasse / brandenburgGate** — [x,y] у локальних координатах; `mapPin(p, x + pt[0] * s, y + pt[1] * s, s * .8)`. g.xy(lon, lat) → [x,y].
- `tank` — нові опції (корпус ≈ 320, (0,0) — земля під серединою, ніс праворуч, як старий; спільні групи ті самі: g.hull, g.tracks, g.wheels / g.wheelAt, g.turret, g.barrel / g.barrelAt, g.muzzleXY):
  · **model:'m48'** (tone типово leafDk) — широка лита башта-«черепаха» з кошиком ззаду й командирською башточкою, гармата з Т-подібним дульним гальмом (до x 234), 5 котків + 4 опорні ролики (**g.rollers**),
    біла зірка в колі на борту (**g.star**; `star:false` — без). **blade:true** → **g.blade** — бульдозерний ніж спереду (до x 204); опустити/підняти навколо **g.bladeAt = '112 -30'**: `T(t.blade, {rotation: -8, svgOrigin: t.bladeAt}, at)`.
  · **model:'t55'** (tone типово fgA) — низька куляста башта з ежектором на гарматі (до x 240), прожектор, 5 великих котків «зірочкою» без опорних роликів, бочки ззаду. Номер на башті (`number:'312'`)
    і червона зірка на борту — **g.marks** (не дзеркалиться з flip). **marks:false** → на їх місці свіжі темні плями фарби mudXD — **g.paintPatches**.
  · Без model — старий танк 1.15.0 без змін.
- Нові імена kit: `berlinWall checkpointBooth boomGate idCard ticket berlinMap` — свої змінні називай `wall1`, `booth1`, `cb`, `gate1`, `bg1`, `card1`, `pass1`, `tk1`, `ticket1`, `map1`, `bm`;
  службові (не брати): `_f123 _barb123 _wrap123 _tank123`.
Kit 1.24.0 (відео 15 «Storm-333», Кабул 1979; дозвіл власника — bible 15, «Потрібно в kit», пункти 1–2; нових кольорів, товщин і шрифтів немає; старе не змінено — код лише дописано
в кінець draw.js, усе старе малюється як у 1.23.0; каталог — `etalons/gallery/page-49.jpg`, `page-50.jpg` (файл `scene-19.html`)):
- `tajbegPalace(p,x,y,s,{light:'day'|'dusk'|'night', hill=true, road=hill, mines=hill, lit})` — палац Тадж-Бек: масивна триповерхова будівля (головний корпус x −260 … 260), кутові вежі-виступи
  (x ±252 … ±352, вищі, до y −348), центральний ризаліт (x −92 … 92) з ганком — двері-арка, 4 колони, навіс із балюстрадою, сходи на цоколі. Третій поверх — арочні вікна, нижче — прямокутні з хрестом рами.
  · **hill:true** — (0,0) — земля під серединою пагорба, ≈ 1560 × 724 (пагорб x −780 … 780, плато y −380, палац на ньому); **hill:false** — (0,0) — земля під серединою палацу, ≈ 724 × 350.
  · **light** — лише палітра токенів: day (wall, hill2), dusk (wall2, soil), night (night1–4, ironM; таблички accentDk). Небо не малюється — тло ставить сцена (sky / dusk1–3 / night4).
  · **lit** — які вікна світяться: `true` / `false` / число 0…1 (opacity усіх) / масив номерів `[0, 3, 8]`; типово day — жодне, dusk і night — усі.
  · **g.windows[i]** — світло вікна i (скло sun + ореол sunHalo; темне скло під ним лишається): гасити по одному `T(t.windows[i], {opacity: 0, duration: .2}, at)`, світити — opacity 1.
    30 вікон, порядок — рядами згори вниз, у рядку зліва направо: 0–10 — третій поверх, 11–21 — другий, 22–29 — перший (у ризаліті першого поверху вікон немає — там ганок).
    **g.windowAt[i]** = [x,y] — центр вікна в координатах палацу-групи (для наїзду камери або спалаху).
  · **g.porch** — двері, колони, навіс, сходи (крупно в 11: `CAM(at, 3, x + t.porchAt[0] * s, y + (t.porchAt[1] - 60) * s)`); **g.porchAt** — поріг дверей, **g.stairsAt** — низ сходів (= край плато).
  · **g.road** — серпантин (смуга 14 з пунктиром) від підніжжя праворуч до сходів; **g.roadPts** — 6 точок віражів знизу вгору ([600,0] … [40,−380]): машину вести від точки до точки
    `T(car1, {x: x + t.roadPts[2][0] * s, y: y + t.roadPts[2][1] * s, duration: 1.2}, at)` (car носом у бік руху — flip). road:false — без дороги, точки є.
  · **g.mines** — 6 табличок MINES на кілках (червоні плашки Podkova 11) між петлями серпантину; **g.mine[i]** — кожна окремо (зʼявлятись по одній — opacity / scale).
  · g.hill — пагорб (тінь праворуч, каміння, кущі), g.body — корпус, вежі, ризаліт, рами вікон, g.palace — увесь палац (рухати/гасити разом), g.baseY = −380 (або 0), g.topY — верх веж.
  · Масштаб: фігурка s 1 (≈ 115) — у пів поверху (поверх ≈ 80); у загальному плані 07 — `tajbegPalace(mid, 960, 1040, 1.1)` (пагорб на всю ширину кадру); у 09 (машина вгору схилом) s ≈ 1.2 + car s ≈ .5.
- `diningTable(p,x,y,s,{view:'side'|'top', n=6, chairs=true, steam=true, tint=0})` — довгий бенкетний стіл під білою скатертиною до підлоги, n місць, на кожному миска супу (soupBowl) з парою.
  · **side** — (0,0) — підлога посередині, стільниця y −48 (під фігурку s 1), довжина n · 80 (x −n·40 … n·40), край скатертини хвилями y −11, видно лише ніжки внизу; стільці ЗА столом — спинки
    з червоною оббивкою до y −98. Миски — по центру місць на стільниці (s .2 від soupBowl; пара до y ≈ −84).
    Фігурки за стіл: `person(dt.seats[i], 0, 0, 1, 'none', false, false, LWc / s, {outfit: 'suit', …})` — **g.seats[i]** стоїть у **g.seatAt[i]** = [x, 18] (нижче підлоги, щоб над столом були груди
    й голова), між стільцем і столом; нижче краю скатертини фігурки обрізано (ноги не видно).
  · **top** — (0,0) — центр, стіл 150 завширшки, ceil(n/2) · 90 + 40 завдовжки (зі скатертиною +28), місця по обидва боки: перші ceil(n/2) — верхній ряд, решта — нижній, зліва направо;
    стільці частково під столом (спинка — смуга зовні), посередині доріжка hL.
  · **g.chairs[i]** — стілець місця i: «порожній стілець» — просто без фігурки; відсунути `T(dt.chairs[i], {y: -30, rotation: -12, svgOrigin: …})`, прибрати — opacity 0. chairs:false — групи порожні.
  · **g.bowls[i]** — soupBowl місця i з усіма його групами й pose (нижче); **g.steam[i]** = g.bowls[i].steam (пара гасне: `T(dt.steam[i], {opacity: 0}, at)`); **g.bowlAt[i]** = [x,y] низ миски.
    Перекинути миску: `T(dt.bowls[i].tip, {rotation: 100, svgOrigin: dt.bowls[i].tipAt, duration: .35}, at)` + `T(dt.bowls[i].spill, {opacity: 1}, at + .2)` + пара opacity 0.
    Пара у всіх: у live() `dt.bowls.forEach((b, i) => gsap.set(b.pose, {puff: g * .6 + i * .13}))`. g.table, g.cloth, g.topY = −48 (side).
- `soupBowl(p,x,y,s,{view:'side'|'top', tint=0, steam=true, bubbles=false, plate=true})` — біла миска з червоною смужкою на білій тарілці, суп flame з морквою ember і відблиском sun, дві струмки пари.
  · **side** — (0,0) — стіл під серединою, ≈ 148 × 62 (тарілка rx 74, вінця y −52), пара до y −172. **top** — (0,0) — центр, тарілка r 74, миска r 58, суп r 48.
  · **pose.tint** 0…1 — суп зеленіє (шар **g.green** — leaf з плямами leafDk поверх **g.soup**): гачок «суп позеленів» — `T(b.pose, {tint: 1, duration: 1.5}, at)`; опція tint — початкове (true = 1).
  · **g.steam** — пара (steam:false — opacity 0), **g.wisps** — два струмені; хвилювання — **pose.puff** (фаза, кожні 1 — повний цикл): у live() `gsap.set(b.pose, {puff: g * .6})`
    (без live пара стоїть нерухомо у фазі .25).
  · **g.bubbles** — булькання (bubbles:false — opacity 0; показати `T(b.bubbles, {opacity: 1}, at)`), **g.bubble[i]** — 3 бульки; ростуть і лопаються від **pose.boil**: у live() `gsap.set(b.pose, {boil: g * 1.2})`.
  · **g.tip** — миска + суп + пара; перекинути навколо краю ніжки **g.tipAt** (side '26 −7', top '58 0'): `T(b.tip, {rotation: 100, svgOrigin: b.tipAt, duration: .35}, at)`;
    **g.spill** — калюжа супу праворуч (opacity 0 → 1). g.plate (plate:false — без тарілки), g.bowl. Крупно в кадрі — s 2…3; фігурці на долоню — s ≈ .3.
- Відповідність назв із bible 15 → kit: tajbegPalace — те саме ім'я; g.porch, g.windows, g.road, g.mines — ті самі (+ g.windowAt, g.mine, g.roadPts, g.porchAt, g.stairsAt, g.hill, g.body, g.palace);
  варіант night — `{light: 'night'}`; diningTable — те саме (вид згори — `{view: 'top'}`), g.bowls, g.steam — ті самі (+ g.chairs, g.seats, g.seatAt, g.bowlAt); soupBowl — те саме, tint — те саме, булькання — g.bubbles + pose.boil.
- Нові імена kit: `tajbegPalace diningTable soupBowl` — свої змінні називай `palace1`, `tb`, `table1`, `dt`, `bowl1`, `sb`; службові (не брати): `_f124 _PAL124`.
Рух бібліотеки:
- `libLive(g)` — у live(): хода, тулуби, колеса, пара, пес, treeSway (опора −20,980 як у 00a). **`g` тут — загальний час, перший параметр `live(g, cx, cy, s)`,
  а не фігурка.** До 1.2.0 `libLive(фігурка)` або `libLive()` давали `rotate(NaN …)` у ногах і тулубах усіх фігурок (так вийшло в сцені 13, де фігурки
  теж звуться `g`); тепер усе, що не число, замінюється загальним часом. libLive щокадру сам пише transform ніг `.pLegL/.pLegR` і тулуба `.pBody` —
  їх не твінити; ходу вмикати й вимикати через `fig.pose.walk`.

## debate.js — стиль USA Debate (2.0.0; еталони — etalons/debate/scene.html, 9:16 — scene-v.html)
Кожна сцена каналу будується на цьому модулі; draw.js лишається для предметів сюжету (у кольорах палітри нижче).
- **Палітра** (тільки ці токени): фон YES `--dYes1/--dYes2`, підлога `--dYesFloor`, світло `--dYesLt`; фон NO
  `--dNo1/--dNo2/--dNoFloor/--dNoLt`; акцент `--dPink` (`--dPinkDk`), текст `--dWhite`, папір `--dPaper`, контур і
  силуети `--dInk`, тінь `--dShade`, віньєтка `--dVig`, розрив `--dTear`, перемога/рамки `--dWin`, рідкісний третій
  акцент `--dTeal`. **YES завжди ліворуч і синій, NO — праворуч і фіолетовий.**
- **Шрифт**: `Anton` (`.t-anton`) — усі написи в кадрі; цифри теж.
- `debateStage(p, {floor, tear, words, vignette})` → `{floor, tearX, yes, no}` — розірваний поділ, підлога, великі YES/NO.
- `particles(p, {n=24, y0, y1, big, op})` → list; у `live(g)`: `particlesLive(list, g)`.
- `debater(p, x, y, s, {side, persona 'glasses'|'bun', mood, pose 'down'|'raise'|'point', label, flip})` →
  `{g, head, face, arm, hand, glow, side}`; (x, y) — низ трибуни по центру. Постійні герої: YES — окуляри, NO — гулька.
  Рухома рука — з боку суперника: `raise` і `point` завжди спрямовані до опонента (2.1.0).
- `moderator(p, x, y, s, {mood})` → `{g, head, face, glow}` — по центру на розриві, нижче за дебатерів.
- `mood(who, at, m, d=.18)` — calm|angry|smug|shock|sad|laugh; `gesture(who, at, pose, d=.3)`; `recoil(who, at, a=6)`.
  Кожен — дія (потрібен звук). Повертають `{at, end}`.
- `talkLive(who, g, spans)` у `live(g)` — рот, хвилі й світло трибуни, поки роль говорить; `spans` — `[[start, end], …]`
  у ЗАГАЛЬНИХ секундах з `voice/turns.json` (`turns.filter(t => t.speaker === 'YES').map(t => [t.start, t.end])`).
  Звуку не потребує.
- `slamWord(p, text, at, {x, y, size=200, rot, step=.05, from 'top'|'left'|'right', maxW, shake=14})` →
  `{g, letters, hits, end, echo(t), underline(t), out(t)}` — кінетичне слово-удар; (x, y) — середина базової лінії.
  Звук — на `hits[останній]` (або на кожну літеру при step ≥ .25). Одне слово-удар на репліку, ≤ 3 слова.
- `bubble(p, x, y, text, at, {icon 'x'|'heart'|'check', s, rot, drift=-40, out})` — реакція «залу» біля сторони.
- `statCard(p, x, y, big, small, source, at, {s, out})` → `{at, land, end}` — цифра з джерелом (джерело ОБОВʼЯЗКОВЕ,
  те саме, що в sources.md); (x, y) — лівий верхній кут, картка 310×200·s.
- `roundTag(p, x, y, text, at, {out, size=52})` → `{at, hit, end}` — OPENING / ROUND 1 / CROSSFIRE / CLOSING.
- `motionBanner(p, x, y, text, {size=54, at})` — тема дебатів згори, живе весь ролик.
- `debateVignette(p)` — останній шар.
- **Облік сторін (2.3.0).** `slamWord`, `bubble`, `statCard` приймають `side: 'YES'|'NO'`; без нього сторона — за x
  (лівіше середини — YES, правіше — NO, ±8% ширини від центру — MID). Предмет по центру (вертикаль!) — ОБОВʼЯЗКОВО `side`,
  інакше `gate balance` падає. `CUT`/`CAM` із зумом ≥ 1.35 рахуються як крупний план сторони за cx. Реакція залу
  (`crowdOoh`, `crowdGasp`, `applause`) належить тій стороні, чий прийом був ≤ 1.5 с перед нею.
  `?check` пише рядок `balance: YES slam … card … bubble … crowd … close …s | NO … | MID …`.
Порядок підключення: `debate.js` після `fx.js` і перед `sound.js` (уже в scene-template.html).
- **Темп 2.4.0** (власник: «сповільни анімацію»): типові тривалості довші — `mood` .3, `gesture` .45, `recoil` .85,
  `slamWord` step .08 (літера падає .32), `bubble` .45, `statCard` .5, `roundTag` .22, банер .5.
- **Предмети дебатів (2.4.0)** — тільки вони, предмети `draw.js`/`fx.js` у дебатній сцені ловить `check`
  (дозволені лише геометричні `rectD`, `rrectD`, `circleD`, `ellD`, `archD`, `starPts`, `rr`). Еталон `etalons/debate/props/`.
  - `dStamp(p, text, at, {x, y, size=96, rot=-8})` → `{g, fall, hit, end}` — рожевий штамп падає й гупає (звук на `hit`).
  - `dIdCard(p, x, y, s, {label})` → `{g}` — посвідчення 300×190·s, рожева смуга з `label` (KID, ADULT…).
  - `dLock(p, x, y, s, {open})` → `{g, shackle}` — замок; дужку анімувати через `shackle`.
  - `dLens(p, x, y, s)` → `{g, glass}` — лупа, (x, y) — центр скла, руків'я вниз-праворуч.
  - `dPhone(p, x, y, s, {text, sub})` → `{g, screen, text}` — смартфон 220×420·s з написом на екрані.
  - `dPlate(p, x, y, label, {value='?', size=56})` → `{g, value}` — табличка «AGE: ?».
  Усі статичні (крім `dStamp`): поява — T(g, …) у TIMELINE; кожна поява — дія зі звуком.
- **Обкладинки** — `kit/thumbs-template.html` (копія → `videos/<slug>/package/thumbs.html`): `?v=1|2|3` (лоб у лоб, дві
  цифри, табло), `&lang=<код>` (словник TXT), `&t=2.5` (кінцевий кадр). Еталон — `etalons/debate/thumbs-sheet.jpg`.

## fx.js — один виклик у TIMELINE; звуку не ставлять, повертають секунди подій
- `typeIn(letters, at, step=.06, d=.35)` → {letters:[t…], end} — друк по літері.
- `punchIn(letters, at, step=.04, peak=1.15, d1=.14, d2=.2)` → {letters, end} — 0→peak→1; shake() сам.
- `stamp(word, at, {parent=#mid, x, y, size=124, rot=-10, w, h})` → {fall, hit, end} — штамп падає й б'є в `at`.
- `crossOut(parent, at, {x=0, y=0, w=256, h=74})` → {strokes:[t,t], end} — червоний хрест двома рисками.
- `achievement(text, sub, at, {x=960, y=250, out=at+3, icon(g), parent=HUD})` → {sparks, out, end} — плашка ACHIEVEMENT UNLOCKED.
- `aside(text, at, dur=1.5, {x=960, y=812, rot=-2, parent=HUD})` → {out, end} — репліка «вбік».
- `statBar(parent, [{x,h,w=120,tone,dot,d=.45,at}], at, {y=950, step=.94, base:[x1,x2]})` → {grow, end} — стовпці з фігурок.
- `hudLayer()` → `<svg id="hud">` над камерою (координати кадру, без камери й тряски).
- `speedrun(at, {zero, stop})` → {stop, end} — таймер у куті. **Одиниці різні, не плутати:** `at` і `stop` — ЛОКАЛЬНІ секунди цієї сцени (як усе в TIMELINE),
  `zero` — АБСОЛЮТНА секунда ролика, від якої таймер рахує (типово — момент `at` цієї сцени). Таймер показує `загальний час − zero` і завмирає на локальній `stop`.
  Один таймер на кілька сцен: у всіх той самий `zero` (з bible), а `stop` — лише в останній і перерахований: `stop = абсолютна секунда зупинки − data-start сцени`.
  Приклад: zero 199.74, зупинка на 256.10 ролика, сцена 13 має data-start 244.13 → `speedrun(0, {zero: 199.74, stop: 11.97})`; у сценах 11 і 12 — без `stop`.
- `genreShift(at, {dur=.4, vig=.85})` → {end} — світ сіріє + віньєтка; dur 0 = сірий з кадру 0.
- `toast(sub, at, {x=1490, y=944, out=at+3, icon(g)})` → {out, end} — темний тост «ACHIEVEMENT UNLOCKED» знизу.
- `statPanel([{label, value 0..1, at}], at, {out, note, noteAt})` → {rows, note, end} — панель смуг згори; value 0 — велике «0».
- `counter(at, {parent=#mid, x, y, from=0, ticks:[t…]})` → {ticks, end} — бейдж-лічильник, +1 на кожен tick.
  1.7.0: числа до 4 цифр — від 100 бейдж стає «пігулкою» того самого стилю, 4 цифри — з комою тисяч (`comma:false` — без; `digits` — скільки розрядів наперед);
  цифри котяться «одометром» (кожен розряд — свій стовпчик, нулі попереду сховані, число по центру). Тіки — не частіше ніж через .33 с (squash), інакше OVERLAP.
  Швидкий прокат великих чисел — `roll: {at, to, d=1, ease='power2.out'}` (або масив): ОДИН твін значення замість сотень тіків, check не падає; на at + d — squash «приземлення».
  Приклади: `counter(3, {x: 1500, y: 200, from: 0, roll: {at: 3.4, to: 4000, d: 1}})` (0 → 4,000), `counter(3, {from: 1, roll: {at: 3.4, to: 27, d: 1}})` (1 → 27).
  Повертає ще `rolls: [{at, land, end}]` і `pose` (`gsap.set(c.pose, {value: 120})` — одразу). Звук прокату — у SOUND, напр.
  `const r = c.rolls[0]; for (let i = 0; i < 10; i++) click(r.at + i * (r.land - r.at) / 12, 1 + i * .08, .1); thud(r.land, 160, .25);`
  Виклик без roll/digits із числами до 99 малює рівно те саме, що й до 1.7.0.
- `ringMark(parent, at, {x, y, rx=60, ry=34, rot=0, dur=.5, ease='none', tone='var(--accent)', thin, lw=3})` → {g, ring, at, dur, end} — червоне кільце «запамʼятай» (1.7.0):
  еліпс із центром (x, y) малюється маркером від лівої точки (stroke-dashoffset 1 → 0) за dur. Типово товсте — як у відео 04 (намальоване — піксель у піксель із mapRoute dashed:false);
  `thin:true` — тонке, як у сцені 03 відео 05 («Hold on to that»). rot — нахил у градусах; `tone:'var(--ironL)'` — сіре повернення; `at: null` — кільце вже намальоване (те саме кільце
  повертається в іншій сцені). g — обгортка: рухати, масштабувати, гасити разом із підписом. Звук ставить SOUND: `marker(r.at - .03, r.dur, .08)` (сіре тихе повернення — без маркера, `quiet`).
  Кільце справді малюється по ходу твіну: ringMark твінить атрибут `stroke-dashoffset`. Твін `strokeDashoffset` (style) GSAP округлює до цілих px — лінія з pathLength 1 тоді не малюється,
  а зʼявляється стрибком на середині твіну (так у готових сценах 04 і 05-03, у mapRoute і crossOut). Перемалювати кільце самому: `r.ring.setAttribute('stroke-dashoffset', 1); T(r.ring, {attr: {'stroke-dashoffset': 0}, duration: .5}, at)`.
  Приклад: `const r1 = ringMark(mid, 35.85, {x: 4602, y: 778, rx: 46, ry: 26, dur: .88, thin: true});` → у sound(): `marker(r1.at - .03, r1.dur, .08);`

## sound.js — у `function sound(){}`; p: .05 тихо … .6 удар (максимум)
Два джерела на одній шині: **записи** з бібліотеки `sounds/` — `sfx(name, t, {gain=1, rate=1, pan=0, offset=0, dur})`
(імʼя з `sounds/index.json`, напр. `paper_flip_01`; невідоме імʼя — CHECK FAIL; файли декодуються до старту самі),
і **синтез** нижче. Спершу шукай запис потрібної родини (`npm run sounds -- list <родина>`), синтез — коли запису нема
або треба точний тон. Обидва пишуться в `window.__soundLog` {name,t} (вкладені й noise/tone — ні) → рядки sounds/silent.
Свідому тишу познач `quiet(a, b)` у TIMELINE.
- Сирі: `noise(t,dur,type,f,q,p,a=.01,f2)` · `tone(t,f,dur,p,type='sine',f2)` · `env(g,t,a,p,rel)` · `at(t)` · `r()` · `ctx master nb`.
- `whoosh(t,d,f0,f1,p=.2)` рух камери · `thud(t,f=90,p=.6)` удар · `rustle(t,d,k=1,p=.1)` папір/тканина · `click(t,k=1,p=.25)` плашка/літера.
- `metal(t,p=1)` дзвін металу · `rip(t,d)` рветься папір · `flaps(t,n,dt)` крила · `step(t,p=.2)` крок · `marker(t,d=.4,p=.07)` маркер.
- `beat(stepS=.5,p=1,from=0,to=DUR-.1)` тихий біт · `drone(f,p,type)` дрон на всю сцену · `chime(t)` «дзень».
- `ping(t,p=1)` повідомлення · `riser(t,dur=2,p=1)` наростання.
- `fmBell(t,f=600,dur=.5,p=.2,ratio=1.4,idx=200)` · `crunch(t,f=90,dur=.3,p=.4)` зброя · `chordStab(t,freqs,dur=.4,p=.15,type)`.
- `arpeggio(t,notes,step=.05,dur=.09,p=.12)` 8-біт · `glitch(t,dur=.3,p=.15)` календар/перемотка · `gong(t,f=180,dur=1.6,p=.3)`.
- `formantBlip(t,p=.12)` репліка вбік · `droplet(t,p=.1)` вода · `pluck(t,f=220,p=.2)` карта · `flutter(t,n=4,p=.1)` сторінки.
- `heart(t,p)` серцебиття · `pad(t,dur,f,p,type,att=.05,rel=.03,f2,gl=.45,p2)` стійкий тон · `bed(t,dur,type,f,q,p,att,rel,p2)` стійкий шум.
- `muffle(t,dur,freq=500)` приглушити весь звук на час dur.

**Дебатне шоу (2.2.0)** — основні звуки каналу; що на яку подію — таблиця в `docs/SOUND_SPEC.md`:
- `slamSound(w,p=.85,f=80)` — озвучка цілого `slamWord` (w — те, що він повернув): `letterTaps` (тихий стук літер, у журналі
  один запис) + `slamHit` на останній літері. Так 2 записи на слово, а не по thud на літеру (інакше thud > 30% → `gate sound`).
- `slamHit(t,p=1)` важке приземлення · `roundBell(t,n=2,p=1)` дзвін раунду «дзинь-дзинь» · `micTap(t,p=.2)` ведучий до мікрофона.
- `crowdOoh(t,dur=1.1,p=.14)` «у-у-у» залу на удар · `crowdGasp(t,p=.12)` «о-о» на несподівану цифру ·
  `applause(t,dur=2,p=.2)` оплески (бульбашка) · `murmur(t,dur=2,p=.06)` гомін у паузі (≤ 3 с).
- `statPop(t,p=1)` поява картки з цифрою · `cutSwish(t,p=.1)` склейка CUT · `buzzer(t,dur=.45,p=.16)` час вийшов ·
  `timerTick(t,n=3,step=1,p=.12)` відлік.
- **Заборонені на каналі** (`gate sound` падає, `config.sound.forbidden`): `vineBoom`, `bonk`, `scratchPro`, `mgsAlert`,
  `cashRegister`, `achievementUnlock`, `arpeggio`, `drone`, `beat` — функції лишились у kit лише для сумісності.

## Вертикаль (1.4.0)
Формат 1080×1920 задається через `data-w="1080" data-h="1920"` на `#root`; віньєтка (`#vig`, 100% кадру) і розмиття переднього плану (`fgblur`) підлаштовуються самі.
Предмети й текст компонувати під вузьку колонку (≈1080 по ширині); швидкість камери в _selfCheck рахується від W, тому рухи по вертикалі робити плавнішими.
