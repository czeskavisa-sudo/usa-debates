/* kit/draw.js — примітиви й бібліотека обʼєктів плаского вектора. Тіла скопійовані 1:1 з paraguay-00a (зразок стилю);
   archD/layer/starPts/polyD/TX — з paraguay-12. Сцена лише викликає ці функції; свої копії з тими ж іменами ?check не пропустить.
   Кожна форма = одна пласка заливка var(--токен) + рівний контур .e; деталі .d, світлі риски .m, без контуру .n. */

/* ---- текст ---- */
// слово з окремих літер (друк по літері): повертає масив груп, які анімуєш scale 0 → 1.
// Розкладка перераховується після завантаження шрифтів — літери мають бути невидимі (scale 0) до своєї появи.
function buildWord(parent, word, o = {}) {
  const { x = W / 2, y = H / 2, size = 92, font = 'Podkova', weight = 800, fill = 'var(--txt)', maxW = W * .3 } = o; _fontOk(font);
  const st = `font-family:'${font}',Georgia,serif;font-weight:${weight};font-size:${size}px`;
  const groups = [], scalers = [];
  for (const ch of word) {
    const g = el(parent, 'g'), s = el(g, 'g');
    el(s, 'text', { x: 0, y: size * .35, 'text-anchor': 'middle' }, `${st};fill:${fill}`).textContent = ch;
    groups.push(g); scalers.push(s);
  }
  const layout = () => {
    const m = el(parent, 'text', {}, st); m.textContent = word;
    const adv = [...word].map((_, i) => m.getSubStringLength(i, 1)); parent.removeChild(m);
    const tot = adv.reduce((a, b) => a + b, 0), k = tot > maxW ? maxW / tot : 1;
    let cx = x - tot * k / 2;
    groups.forEach((g, i) => { g.setAttribute('transform', `translate(${cx + adv[i] * k / 2} ${y}) scale(${k})`); cx += adv[i] * k; });
  };
  layout(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  return scalers;
}
function TX(parent,x,y,t,size,o={}){ const {font='Podkova', fill='var(--txt)', ls=0, anchor='middle', weight=800}=o; _fontOk(font);
  const e=el(parent,'text',{x,y,'text-anchor':anchor},`font-family:'${font}',Georgia,serif;font-weight:${weight};font-size:${size}px;letter-spacing:${ls}px;fill:${fill}`); e.textContent=t; return e; }

function labelPlate(parent,x,y,text,size,font,id,plate){ _fontOk(font);
  const outer=el(parent,'g',{transform:`translate(${x} ${y})`});
  const inner=el(outer,'g',{id});
  const pl = plate ? P(inner,'M 0 0','var(--white)') : null;
  const t=el(inner,'text',{x:0,y:0,'text-anchor':'middle'}, `font-family:'${font}',sans-serif;font-weight:800;font-size:${size}px;fill:var(--txt)`); t.textContent=text;
  const ul=el(inner,'path',{d:'M 0 0', fill:'none'}, `stroke:var(--accent);stroke-width:${Math.max(5,size*.065).toFixed(1)}px;stroke-linecap:round`);
  const fit=()=>{ const w=t.getComputedTextLength();
    if(pl) pl.setAttribute('d', rrectD(-w/2-34,-size*1.08,w+68,size*1.72,16));
    ul.setAttribute('d', `M ${-w/2+4} ${size*.3} Q 0 ${size*.2} ${w/2-4} ${size*.32}`); };
  fit(); if(document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  return inner;
}

/* ---- примітиви ---- */
const LWc = 2.4;      // контур персонажів і техніки, px світу
function rr(a,b){ return a+(b-a)*rnd(); }
function P(parent,d,tone,cls){ return el(parent,'path',{d, fill:tone, class:cls||'e'}); }
function Ld(parent,d){ return el(parent,'path',{d, fill:'none', class:'d'}); }       // тонка лінія деталі
function Lm(parent,d){ return el(parent,'path',{d, fill:'none', class:'m'}); }       // світла риска на темному
function F(parent,d,tone){ return el(parent,'path',{d, fill:tone, class:'n'}); }     // заливка без контуру
function rectD(x,y,w,h){ return `M ${x} ${y} L ${x+w} ${y} L ${x+w} ${y+h} L ${x} ${y+h} Z`; }
function rectR(x,y,w,h){ return `M ${x} ${y} L ${x} ${y+h} L ${x+w} ${y+h} L ${x+w} ${y} Z`; }   // той самий напрямок обходу, що й circleD
function rrectD(x,y,w,h,r){ r=Math.min(r,w/2,h/2); return `M ${x+r} ${y} L ${x+w-r} ${y} Q ${x+w} ${y} ${x+w} ${y+r} L ${x+w} ${y+h-r} Q ${x+w} ${y+h} ${x+w-r} ${y+h} L ${x+r} ${y+h} Q ${x} ${y+h} ${x} ${y+h-r} L ${x} ${y+r} Q ${x} ${y} ${x+r} ${y} Z`; }
function circleD(cx,cy,r){ return `M ${cx-r} ${cy} a ${r} ${r} 0 1 0 ${r*2} 0 a ${r} ${r} 0 1 0 ${-r*2} 0 Z`; }
function ellD(cx,cy,rx,ry){ return `M ${cx-rx} ${cy} a ${rx} ${ry} 0 1 0 ${rx*2} 0 a ${rx} ${ry} 0 1 0 ${-rx*2} 0 Z`; }
// група з масштабом s; lw — бажана товщина контуру в пікселях світу
function G(parent,x,y,s,attrs={},lw=LWc,rot=0){ return el(parent,'g',{transform:`translate(${x} ${y}) scale(${s})${rot?` rotate(${rot})`:''}`, ...attrs}, `--lw:${(lw/s).toFixed(3)}px`); }
// обʼєднання кіл з одним зовнішнім контуром (хмара, крона, дим): спершу подвійний контур, потім заливка поверх
function blob(parent,circles,tone,extra=''){
  const d = circles.map(([x,y,r])=>circleD(x,y,r)).join(' ')+extra;
  P(parent,d,tone,'e2'); F(parent,d,tone);
}
// «ковбаска» з контуром: рука, нога, жердина
function limb(parent,d,tone,wd){
  el(parent,'path',{d, fill:'none'}, `stroke:var(--line);stroke-width:calc(${wd}px + var(--lw) * 2);stroke-linecap:round;stroke-linejoin:round`);
  el(parent,'path',{d, fill:'none'}, `stroke:${tone};stroke-width:${wd}px;stroke-linecap:round;stroke-linejoin:round`);
}
function leaf(g,x0,y0,x1,y1,w,tone){
  const dx=x1-x0, dy=y1-y0, L=Math.hypot(dx,dy), nx=-dy/L*w, ny=dx/L*w;
  const mx=(x0+x1)/2, my=(y0+y1)/2-L*.22;
  P(g,`M ${x0} ${y0} Q ${mx+nx} ${my+ny} ${x1} ${y1} Q ${mx-nx} ${my-ny} ${x0} ${y0} Z`,tone);
}
function archD(x,y,w,h){ return `M ${x} ${y+h} L ${x} ${y+w/2} A ${w/2} ${w/2} 0 0 1 ${x+w} ${y+w/2} L ${x+w} ${y+h} Z`; }
function layer(parent,lw,attrs={}){ return el(parent,'g',attrs,`--lw:${lw}px`); }
const starPts=(cx,cy,R,r,n=5,a0=-Math.PI/2)=>{ const o=[]; for(let i=0;i<n*2;i++){ const a=a0+i*Math.PI/n, q=i%2?r:R; o.push([cx+Math.cos(a)*q, cy+Math.sin(a)*q]); } return o; };
const polyD=a=>'M '+a.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L ')+' Z';

/* ---- небо, рельєф, рослини, земля (river/street/rails — під розкладку 00a: вулиця y 960, річка x>1690) ---- */
function sun(parent,x,y,r){
  for(let i=0;i<12;i++){ const a=i/12*Math.PI*2; Ld(parent,`M ${x+Math.cos(a)*(r+14)} ${y+Math.sin(a)*(r+14)} L ${x+Math.cos(a)*(r+30)} ${y+Math.sin(a)*(r+30)}`); }
  P(parent, circleD(x,y,r),'var(--white)');
}
function hillBand(parent,y0,amp,step,tone,x0=-900,x1=3100){
  let d=`M ${x0} 1200 L ${x0} ${y0}`;
  for(let x=x0;x<x1;x+=step){ const h=y0-amp*(.45+.55*rnd()); d+=` Q ${x+step/2} ${h} ${x+step} ${y0-amp*.12*rnd()}`; }
  P(parent, d+` L ${x1} 1200 Z`, tone);
}
function palm(parent,x,y,s,o={}){
  const {trunk='var(--hD)', frond='var(--leaf)', dead=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  P(g,'M -7 0 Q 0 -90 12 -170 L 22 -170 Q 12 -90 7 0 Z',trunk);
  for(let i=1;i<7;i++) Ld(g,`M ${-6+i*2.6} ${-i*24} l 10 -3`);
  const tips = dead ? [[-40,-120],[-14,-118],[30,-122],[52,-128]] : [[-82,-150],[-66,-196],[-24,-224],[34,-222],[80,-196],[92,-150],[-20,-148],[44,-150]];
  tips.forEach(([tx,ty])=>leaf(g,17,-172,tx,ty,dead?6:12,frond));
  if(!dead) P(g, circleD(17,-172,8),'var(--hD)');
  return g;
}
function cloud(parent,x,y,s){
  const g=el(parent,'g');
  blob(g,[[x-48*s,y+2*s,18*s],[x-16*s,y-14*s,28*s],[x+22*s,y-8*s,26*s],[x+52*s,y+4*s,16*s]],'var(--white)', rectR(x-48*s,y+2*s,100*s,18*s));
  Ld(g,`M ${x-10*s} ${y-26*s} q ${12*s} ${-8*s} ${22*s} ${2*s}`);
  return g;
}
function river(parent){
  P(parent, rectD(1690,850,1500,700),'var(--water)');
  for(let r=0;r<9;r++){ const y=880+r*r*7+r*14; for(let x=1730+(r%2)*60; x<3150; x+=120+rr(0,70)){ const w=26+r*5; F(parent,`M ${x} ${y} q ${w/2} ${-5-r*.6} ${w} 0 q ${-w/2} ${2.5+r*.3} ${-w} 0 Z`,'var(--waterLt)'); } }
}
function street(parent){
  P(parent, rectD(-900,960,2625,600),'var(--land)');
  F(parent, rectD(-900,961.5,2623,22),'var(--landDk)');              // тінь від будинків уздовж стін
  for(let y=1078, k=0; y<1520; k++){
    const sw=30+(y-1000)*.16, sh=7+(y-1000)*.035;
    for(let x=-900+(k%2)*sw*.7; x<1700-sw; x+=sw*1.45+rr(0,24)) if(rnd()<.62) F(parent, rrectD(x,y,sw,sh,sh/2),'var(--landDk)');
    y += 20+(y-1000)*.12;
  }
  // набережна: камʼяна стінка до води
  P(parent, rectD(1712,960,20,600),'var(--stone)');
}
function rails(parent){
  F(parent, rectD(-900,1047,2608,18),'var(--landDk)');
  for(let x=-896;x<1700;x+=30) F(parent, rectD(x,1052,16,10),'var(--hD)');
  P(parent, rectD(-905,1048,2610,6),'var(--hXD)','d');
}

/* ---- архітектура (dmg = зруйнований варіант) ---- */
function roof(parent,x,y,w,h,dmg){
  const o=16, k=h*.32;
  P(parent, `M ${x-o} ${y} L ${x+w+o} ${y} L ${x+w+o-k} ${y-h} L ${x-o+k} ${y-h} Z`, 'var(--roof)');
  const rows=Math.max(2,Math.round(h/20));
  for(let i=1;i<rows;i++){ const yy=y-h*i/rows, kk=k*i/rows; Ld(parent,`M ${x-o+kk} ${yy} L ${x+w+o-kk} ${yy}`); }
  P(parent, rectD(x-o-5,y-4,w+2*o+10,10),'var(--roofDk)');
  if(dmg){
    const hx=x+w*rr(.15,.45), hw=w*rr(.3,.42);
    P(parent, `M ${hx} ${y+6} L ${hx+hw*.1} ${y-h*.55} L ${hx+hw*.3} ${y-h*.3} L ${hx+hw*.45} ${y-h-2} L ${hx+hw*.62} ${y-h*.45} L ${hx+hw*.8} ${y-h*.7} L ${hx+hw} ${y+6} L ${hx+hw*.7} ${y+22} L ${hx+hw*.4} ${y+14} L ${hx+hw*.18} ${y+26} Z`, 'var(--glass)');
    Ld(parent, `M ${hx+hw*.05} ${y-h*.2} L ${hx+hw*.9} ${y-h*.6} M ${hx+hw*.25} ${y+4} L ${hx+hw*.55} ${y-h*.75}`);
  }
}
function shutter(parent,x,y,w,h){
  P(parent, rectD(x,y,w,h),'var(--hM)');
  for(let yy=y+9; yy<y+h-4; yy+=8) Ld(parent, `M ${x+4} ${yy} L ${x+w-4} ${yy}`);
}
function win(parent,x,y,w,h,dmg){
  P(parent, rectD(x-6,y-12,w+12,12),'var(--hL)');
  P(parent, rectD(x,y,w,h),'var(--glass)');
  if(!dmg){
    F(parent, `M ${x+4} ${y+h*.42} L ${x+w*.42} ${y+4} L ${x+w*.62} ${y+4} L ${x+4} ${y+h*.62} Z`,'var(--hXD)');
    Lm(parent, `M ${x+w/2} ${y+3} L ${x+w/2} ${y+h-3} M ${x+3} ${y+h*.45} L ${x+w-3} ${y+h*.45}`);
    shutter(parent,x-w*.42-3,y,w*.42,h); shutter(parent,x+w+3,y,w*.42,h);
  } else {
    F(parent, `M ${x+w*.1} ${y-14} Q ${x+w*.25} ${y-46} ${x+w*.18} ${y-70} Q ${x+w*.5} ${y-40} ${x+w*.62} ${y-82} Q ${x+w*.86} ${y-44} ${x+w*.9} ${y-14} Z`,'var(--hD)');
    P(parent, rectD(x-6,y-12,w+12,12),'var(--hL)');
    P(parent, `M ${x+1.5} ${y+1.5} L ${x+w*.45} ${y+1.5} L ${x+w*.2} ${y+h*.22} L ${x+1.5} ${y+h*.35} Z`,'var(--hXD)','d');
    P(parent, `M ${x+w-1.5} ${y+h-1.5} L ${x+w*.6} ${y+h-1.5} L ${x+w*.8} ${y+h*.75} Z`,'var(--hXD)','d');
    const g=el(parent,'g',{transform:`translate(${x+w+3} ${y+4}) rotate(22)`});
    shutter(g,0,0,w*.5,h*.9);
  }
  P(parent, rectD(x-9,y+h,w+18,9),'var(--hM)');
}
function balcony(parent,x,y,w,dmg){
  if(dmg){
    P(parent, `M ${x} ${y} L ${x+w*.55} ${y} L ${x+w*.5} ${y+10} L ${x} ${y+10} Z`,'var(--hD)');
    const g=el(parent,'g',{transform:`translate(${x+w*.5} ${y}) rotate(14)`});
    Ld(g, `M 0 0 L ${w*.45} 0 M 0 -24 L ${w*.45} -24`);
    for(let i=0;i<4;i++) Ld(g, `M ${6+i*w*.12} 0 L ${6+i*w*.12} -24`);
    Ld(parent, `M ${x} ${y-24} L ${x+w*.5} ${y-24}`);
    for(let i=0;i<4;i++) Ld(parent, `M ${x+6+i*w*.13} ${y} L ${x+6+i*w*.13} ${y-24}`);
    return;
  }
  for(let i=0;i<3;i++){ const px=x+w*(.18+i*.32); P(parent, `M ${px-8} ${y-24} L ${px+8} ${y-24} L ${px+6} ${y-12} L ${px-6} ${y-12} Z`,'var(--hD)','d');
    blob(parent, [[px-7,y-30,7],[px,y-35,8],[px+7,y-30,7]],'var(--leaf)'); }
  P(parent, rectD(x,y,w,10),'var(--hD)');
  P(parent, rectD(x-3,y-27,w+6,5),'var(--glass)','d');
  for(let bx=x+8; bx<x+w-4; bx+=12) Ld(parent, `M ${bx} ${y} L ${bx} ${y-24}`);
}
function clock(parent,x,y,r,dmg){
  P(parent, circleD(x,y,r+6),'var(--hL)');
  P(parent, circleD(x,y,r),'var(--white)');
  for(let i=0;i<12;i++){ const a=i/12*Math.PI*2; Ld(parent,`M ${x+Math.cos(a)*r*.78} ${y+Math.sin(a)*r*.78} L ${x+Math.cos(a)*r*.9} ${y+Math.sin(a)*r*.9}`); }
  if(!dmg) P(parent, `M ${x} ${y} L ${x} ${y-r*.62} M ${x} ${y} L ${x+r*.42} ${y+r*.12}`,'none');
  else { P(parent, `M ${x} ${y} L ${x-r*.5} ${y+r*.3} M ${x} ${y} L ${x+r*.1} ${y+r*.6}`,'none');
         Ld(parent, `M ${x-r*.8} ${y-r*.4} L ${x-r*.1} ${y-r*.05} L ${x+r*.5} ${y-r*.6} M ${x-r*.1} ${y-r*.05} L ${x+r*.2} ${y+r*.8}`); }
  P(parent, circleD(x,y,2.6),'var(--line)','n');
}
function archDoor(parent,x,y,w,h,dmg){
  const arc=(dx,dw,top)=>`M ${x+dx} ${y+h} L ${x+dx} ${top+dw/2} A ${dw/2} ${dw/2} 0 0 1 ${x+dx+dw} ${top+dw/2} L ${x+dx+dw} ${y+h} Z`;
  P(parent, arc(-9,w+18,y-9),'var(--hL)');
  P(parent, arc(0,w,y), dmg?'var(--glass)':'var(--hXD)');
  if(!dmg){
    Lm(parent, `M ${x+w/2} ${y+w*.2} L ${x+w/2} ${y+h-2} M ${x+w*.24} ${y+w*.42} L ${x+w*.24} ${y+h-2} M ${x+w*.76} ${y+w*.42} L ${x+w*.76} ${y+h-2}`);
    P(parent, circleD(x+w*.4,y+h*.6,3),'var(--hM)','d'); P(parent, circleD(x+w*.6,y+h*.6,3),'var(--hM)','d');
  } else {
    const g=el(parent,'g',{transform:`translate(${x+4} ${y+h}) rotate(-28)`});
    P(g, rectD(0,-h*.55,w*.42,h*.55),'var(--hXD)');
    Lm(g, `M ${w*.21} ${-h*.5} L ${w*.21} -4`);
  }
}
function doubleDoor(parent,x,y,w,h,dmg){
  P(parent, rectD(x-8,y-10,w+16,h+10),'var(--hL)');
  if(!dmg){
    P(parent, rectD(x,y,w,h),'var(--hD)');
    Ld(parent, `M ${x+w/2} ${y} L ${x+w/2} ${y+h}`);
    for(const dx of [0,w/2]){ Lm(parent, `M ${x+dx+8} ${y+10} L ${x+dx+w/2-8} ${y+10} L ${x+dx+8} ${y+h-10} L ${x+dx+w/2-8} ${y+h-10}`); }
  } else {
    P(parent, rectD(x,y,w,h),'var(--glass)');
    const g=el(parent,'g',{transform:`translate(${x+w} ${y+h}) rotate(18)`});
    P(g, rectD(-w*.48,-h*.75,w*.48,h*.75),'var(--hD)');
    Lm(g, `M ${-w*.42} ${-h*.68} L ${-w*.08} ${-h*.08}`);
  }
}
function awning(parent,x,y,w,dmg){
  const top=y-46, n=6;
  if(!dmg){
    P(parent, `M ${x} ${y} L ${x+w} ${y} L ${x+w-14} ${top} L ${x+14} ${top} Z`,'var(--white)');
    for(let i=0;i<n;i+=2){ const a=i/n, b=(i+1)/n; F(parent, `M ${x+w*a} ${y-1.5} L ${x+w*b} ${y-1.5} L ${x+14+(w-28)*b} ${top+1.5} L ${x+14+(w-28)*a} ${top+1.5} Z`,'var(--accent)'); }
    P(parent, `M ${x} ${y} L ${x+w} ${y} L ${x+w-14} ${top} L ${x+14} ${top} Z`,'none');
    let d=`M ${x} ${y} L ${x+w} ${y} L ${x+w} ${y+12}`; const sw=w/n;
    for(let i=n-1;i>=0;i--) d+=` A ${sw/2} ${sw/2*.7} 0 0 1 ${x+sw*i} ${y+12}`;
    P(parent, d+' Z','var(--white)');
  } else {
    P(parent, `M ${x+14} ${top} L ${x+w-14} ${top} L ${x+w*.8} ${top+22} L ${x+w*.62} ${top+8} L ${x+w*.45} ${top+34} L ${x+w*.28} ${top+12} L ${x+w*.1} ${top+40} Z`,'var(--hL)');
    Ld(parent, `M ${x+14} ${top} L ${x+4} ${y+20} M ${x+w-14} ${top} L ${x+w-6} ${y-10}`);
  }
}
function bellTower(parent,x,y,dmg){   // x — лівий край вежі (ширина 60), y — низ вежі
  const tw=60, th=170;
  if(!dmg){
    P(parent, rectD(x,y-th,tw,th),'var(--wall)');
    P(parent, `M ${x+12} ${y-98} L ${x+12} ${y-128} A 18 18 0 0 1 ${x+48} ${y-128} L ${x+48} ${y-98} Z`,'var(--glass)');
    P(parent, `M ${x+20} ${y-104} Q ${x+20} ${y-126} ${x+30} ${y-126} Q ${x+40} ${y-126} ${x+40} ${y-104} Z`,'var(--hD)','d');
    P(parent, rectD(x-6,y-th-8,tw+12,10),'var(--hL)');
    P(parent, `M ${x-4} ${y-th-8} L ${x+tw/2} ${y-th-62} L ${x+tw+4} ${y-th-8} Z`,'var(--roof)');
    P(parent, `M ${x+tw/2} ${y-th-62} L ${x+tw/2} ${y-th-118}`,'none');
    P(parent, rectD(x+tw/2,y-th-118,40,24),'var(--white)','d');
    F(parent, rectD(x+tw/2+1,y-th-117,38,7),'var(--accent)');
    F(parent, rectD(x+tw/2+1,y-th-102,38,7),'var(--hXD)');
    P(parent, rectD(x+tw/2,y-th-118,40,24),'none','d');
  } else {
    P(parent, `M ${x} ${y} L ${x} ${y-th*.72} L ${x+12} ${y-th*.8} L ${x+22} ${y-th*.66} L ${x+36} ${y-th*.86} L ${x+46} ${y-th*.7} L ${x+tw} ${y-th*.76} L ${x+tw} ${y} Z`,'var(--hM)');
    P(parent, `M ${x+12} ${y-98} L ${x+12} ${y-112} L ${x+48} ${y-112} L ${x+48} ${y-98} Z`,'var(--glass)');
    Ld(parent, `M ${x+40} ${y-th*.7} L ${x+30} ${y-80} L ${x+38} ${y-50}`);
  }
}
function crack(parent,x,y,h){
  let cx=x, cy=y, d=`M ${cx} ${cy}`;
  for(let i=1;i<=5;i++){ cy=y+h*i/5; cx+=(i%2?1:-1)*rr(6,14); d+=` L ${cx} ${cy}`; }
  P(parent,d,'none');
}
function rubble(parent,x,y,w){
  const c=[]; for(let i=0;i<Math.round(w/18);i++) c.push([x+rr(8,w-8), y-rr(0,14), rr(8,15)]);
  blob(parent,c,'var(--hD)', rectR(x,y-6,w,6));
  for(let i=0;i<4;i++){ const bx=x+rr(10,w-20); P(parent, rectD(bx,y-rr(16,30),rr(14,22),8),'var(--hL)','d'); }
}
function wing(parent,o,dmg){
  const {x,y,w,h=380,roofH=70,windows=2,balc=true,arch=null,clockAt=null,awn=false,dbl=false,church=false,tone='var(--wall)'} = o;
  if(church) bellTower(parent, x+w/2-30, y-roofH*.45, dmg);
  P(parent, rectD(x,y,w,h), dmg?'var(--hM)':tone);
  F(parent, rectD(x+1.5,y+h-36,w-3,34.5), dmg?'var(--hD)':'var(--wall2)');
  Ld(parent, `M ${x} ${y+h-36} L ${x+w} ${y+h-36}`);
  if(church){
    const pd = dmg ? `M ${x-12} ${y} L ${x+w*.3} ${y-roofH*.6} L ${x+w*.38} ${y-roofH*.48} L ${x+w*.5} ${y-roofH*.9} L ${x+w*.58} ${y-roofH*.5} L ${x+w*.72} ${y-roofH*.42} L ${x+w*.8} ${y-roofH*.26} L ${x+w+12} ${y} Z`
                   : `M ${x-12} ${y} L ${x+w/2} ${y-roofH} L ${x+w+12} ${y} Z`;
    P(parent, pd, dmg?'var(--hM)':tone);
    if(!dmg){ Ld(parent, `M ${x+22} ${y-8} L ${x+w/2} ${y-roofH+22} L ${x+w-22} ${y-8} Z`);
      P(parent, circleD(x+w/2,y-roofH*.42,17),'var(--glass)'); Lm(parent, `M ${x+w/2} ${y-roofH*.42-14} L ${x+w/2} ${y-roofH*.42+14} M ${x+w/2-14} ${y-roofH*.42} L ${x+w/2+14} ${y-roofH*.42}`); }
    P(parent, rectD(x-14,y-5,w+28,10),'var(--hL)');
  } else roof(parent,x,y,w,roofH,dmg);
  const wy=y+h*.2, ww=Math.min(56,w/(windows+1)*.5), wh=78;
  for(let i=1;i<=windows;i++){ const wx=x+w*i/(windows+1)-ww/2; win(parent,wx,wy,ww,wh,dmg); }
  if(balc) balcony(parent,x+w*.1,y+h*.2+wh+14,w*.8,dmg);
  if(clockAt!=null) clock(parent,x+clockAt,y+30,22,dmg);
  if(arch!=null) archDoor(parent,x+arch,y+h*.6,w*.26,h*.4,dmg);
  else if(dbl) doubleDoor(parent,x+w*.3,y+h*.6,w*.4,h*.4,dmg);
  if(awn) awning(parent, x+w*.06, y+h*.6, w*.52, dmg);
  if(dmg){ crack(parent,x+w*rr(.08,.2),y+12,h*.55); crack(parent,x+w*rr(.8,.92),y+40,h*.4); rubble(parent,x-16,y+h+6,w*.45); }
}

/* ---- персонажі (explainer): велика овальна голова, очі-крапки з бліком, рум'янець, проста лінія рота ----
   Локальні координати: ноги в (0,0); ноги обертаються навколо (0,-32), тулуб .pBody — навколо (0,-32). */
const COAT  = {top:'var(--hXD)', soldier:'var(--accent)', brim:'var(--white)', scarf:'var(--hL)', kepi:'var(--accent)', shako:'var(--glass)', bicorne:'var(--hXD)',
  pilot:'var(--leafDk)', peaked:'var(--fgA)', police:'var(--glass)', cap:'var(--hL)', fedora:'var(--hXD)', none:'var(--ironM)', marine:'var(--hM)'};   // XX ст. (1.1.0)
const PANTS = {top:'var(--glass)', soldier:'var(--hL)', brim:'var(--hD)', scarf:'var(--hD)', kepi:'var(--white)', shako:'var(--white)', bicorne:'var(--glass)',
  pilot:'var(--leafDk)', peaked:'var(--glass)', police:'var(--hXD)', cap:'var(--hL)', fedora:'var(--glass)', none:'var(--ironD)', marine:'var(--hM)'};
// одяг XX ст., який шапка тягне за собою (можна перебити o.outfit): flight — льотний комбінезон, overalls — робочий, suit — костюм із краваткою, uniform — кітель
const OUTFIT = {pilot:'flight', peaked:'uniform', police:'uniform', cap:'overalls', fedora:'suit', none:'suit'};
function face(g,cy,sad){   // 1.2.0: зіниці — у двох групах (повертає їх парою), щоб погляд можна було переводити; порядок малювання той самий
  const ey=[];
  for(const sx of [-1,1]){ const e=el(g,'g'); ey.push(e);
    F(e, circleD(sx*6.2,cy-1,2.6),'var(--line)');
    F(e, circleD(sx*6.2+.9,cy-2,.95),'var(--white)');
    F(g, ellD(sx*11.2,cy+5.5,3.4,2.1),'var(--blush)');
  }
  if(sad){ P(g,`M -10 ${cy-6} L -3.5 ${cy-8.5} M 10 ${cy-6} L 3.5 ${cy-8.5}`,'none');
           P(g,`M -4 ${cy+9.5} Q 0 ${cy+6.5} 4 ${cy+9.5}`,'none'); }
  else P(g,`M -4.2 ${cy+7} Q 0 ${cy+10.5} 4.2 ${cy+7}`,'none');
  return ey;
}
// вміння фігурок (1.2.0). Числові вміння лежать в окремому обʼєкті g.pose — його твінять і ставлять через gsap, і це не конфліктує
// з рухом самої фігурки (check не дозволяє двом твінам одного елемента перетинатись у часі):
//   погляд  T(fig.pose, {look: -4, duration: .2}, at)   — зсув зіниць, ті самі одиниці, що в опції look; g.setLook(v) — одразу; g.eyes — самі зіниці (пара груп);
//   хода    gsap.set(fig.pose, {walk: 0}); T(fig.pose, {walk: 1, duration: .2}, at) — сила ходи 0..1 для libLive; fig.pose.pace — темп.
// Рука: g.arm (права на екрані), g.armL — крутити навколо плеча; g.hand — порожня група в долоні (малюй у ній предмет, (0,0) — долоня;
// їде й крутиться разом із рукою); g.handXY() → [x,y] долоні в координатах шару фігурки (для мотузки чи предмета, що висить окремо)
function _pose(g,name,get,set){ if(!g.pose) g.pose={}; Object.defineProperty(g.pose,name,{configurable:true, enumerable:true, get, set}); return g.pose; }
function _lookable(g,ey,look0=0){ let v=look0; g.eyes=ey;
  _pose(g,'look',()=>v,n=>{ v=+n||0; for(const e of ey) e.setAttribute('transform',`translate(${+(v-look0).toFixed(2)} 0)`); });
  g.setLook=n=>{ g.pose.look=n; return g; };
}
function _walker(g,pace=8){ let w=1, pc=pace; _pose(g,'walk',()=>w,n=>{ w=+n||0; }); _pose(g,'pace',()=>pc,n=>{ pc=+n||0; }); }
function _handy(g,hand){ g.hand=hand;
  g.handXY=()=>{ const a=g.parentNode&&g.parentNode.getCTM&&g.parentNode.getCTM(), b=hand.getCTM(); if(!a||!b) return [0,0]; const m=a.inverse().multiply(b); return [m.e,m.f]; };
}
function hatFn(g,type,o={}){
  if(type==='top'){ P(g, rrectD(-11,-136,22,25,3),'var(--glass)'); F(g, rectD(-9.5,-117,19,4.5),'var(--hD)'); P(g, ellD(0,-111,19,3.8),'var(--glass)'); }
  else if(type==='soldier'){ P(g,'M -13 -109 L -12 -127 Q 0 -131 12 -127 L 13 -109 Z','var(--glass)');
    P(g,'M -14 -109 Q -2 -103 17 -107 L 15 -111 Z','var(--shoe)'); P(g, circleD(0,-119,3.6),'var(--accent)','d'); }
  else if(type==='brim'){ const t=o.brimTone||'var(--hM)';   // 1.6.0: brimTone — темний капелюх до темного одягу (person/trooper беруть його з hatTone); band — стрічка на тулії
    P(g, ellD(0,-112,13,10),t); if(o.band) F(g,'M -12.9 -113.2 L 12.9 -113.2 L 11.6 -116.6 L -11.6 -116.6 Z',o.band);
    P(g, ellD(0,-109,26,4.6),t); Ld(g,'M -12 -113 Q 0 -110 12 -113'); }
  // 1.6.0: гермошолом висотного скафандра — обличчя не видно ніколи (візор на все обличчя), кругла заглушка-порт під візором
  else if(type==='pressure'){ const t=o.hatTone||'var(--white)';
    P(g, circleD(0,-101,24), t);
    P(g,'M -17 -108 Q -16 -121 0 -121 Q 16 -121 17 -108 L 16 -95 Q 0 -86 -16 -95 Z','var(--glass)');
    F(g,'M -11 -114 Q -6 -118 1 -118 L -1 -114.5 Q -6 -114 -9 -110 Z','var(--hXD)'); Lm(g,'M 8 -116 Q 13 -112 13 -104');
    Ld(g,'M -21 -112 Q -24 -100 -20 -88 M 21 -112 Q 24 -100 20 -88');
    P(g, circleD(0,-84,3.6),'var(--ironM)','d'); F(g, circleD(0,-84,1.4),'var(--ironXD)');
    P(g, rrectD(-15,-81,30,6,3),'var(--ironM)','d'); }
  // військові (з Paraguay): kepi (14) | shako (14) | bicorne (25)
  else if(type==='kepi'){ P(g,'M -13 -109 L -12 -127 Q 0 -131 12 -127 L 13 -109 Z','var(--glass)'); F(g, rectD(-12.5,-115,25,3.5),'var(--hM)');
    P(g,'M -14 -109 Q -2 -103 17 -107 L 15 -111 Z','var(--shoe)');
    P(g, circleD(0,-120,4.6),'var(--accent)','d'); F(g, circleD(0,-120,2.6),'var(--white)'); F(g, circleD(0,-120,1.1),'var(--glass)'); }
  else if(type==='shako'){ P(g,'M -14 -108 L -12.5 -140 L 12.5 -140 L 14 -108 Z','var(--glass)'); F(g, rectD(-13,-118,26,4),'var(--hM)');
    P(g, polyD(starPts(0,-127,5.5,2.4)),'var(--hL)','d'); P(g, ellD(0,-149,4.5,9),'var(--white)');
    P(g,'M -15 -108 Q -2 -102 18 -106 L 16 -110 Z','var(--shoe)'); }
  else if(type==='bicorne'){ P(g,'M -26 -104 Q -14 -134 0 -136 Q 14 -134 26 -104 Q 13 -112 0 -111 Q -13 -112 -26 -104 Z','var(--glass)');
    Lm(g,'M -20 -108 Q -10 -127 0 -128 Q 10 -127 20 -108'); P(g, circleD(-10,-118,4.4),'var(--accent)','d'); F(g, circleD(-10,-118,1.8),'var(--white)'); }
  // XX ст. (1.1.0): pilot | peaked | police | cap (o.back — задом наперед) | fedora | none (зачіска) | marine; o.hatTone — колір убору, o.hair — волосся
  else if(type==='pilot'){ P(g,'M -19.5 -93 Q -22 -121 0 -121 Q 22 -121 19.5 -93 Q 19 -88 15.5 -88 Q 16 -109 0 -109 Q -16 -109 -15.5 -88 Q -19 -88 -19.5 -93 Z', o.hatTone||'var(--white)');
    P(g, polyD(starPts(0,-115,4.4,1.9)),'var(--accent)','d'); }
  else if(type==='peaked'){ P(g,'M -14 -109 L -21 -121 Q -12 -130 0 -130 Q 12 -130 21 -121 L 14 -109 Z', o.hatTone||'var(--fgA)');
    F(g,'M -13.4 -110 L -16 -114.6 L 16 -114.6 L 13.4 -110 Z', o.band||'var(--accent)');
    P(g,'M -15 -109 Q -2 -103 18 -107 L 16 -111 Z','var(--shoe)');
    P(g, circleD(0,-121.5,3.6),'var(--hL)','d'); F(g, circleD(0,-121.5,1.5),'var(--accent)'); }
  else if(type==='police'){ P(g,'M -13.5 -109 L -16 -122 Q 0 -128 16 -122 L 13.5 -109 Z', o.hatTone||'var(--glass)'); F(g, rectD(-13,-114,26,3.5), o.band||'var(--hM)');
    P(g,'M -14 -109 Q -2 -103 17 -107 L 15 -111 Z','var(--shoe)');
    P(g, polyD(starPts(0,-119.6,4.6,2.1)),'var(--hL)','d'); }
  else if(type==='cap'){ const t=o.hatTone||'var(--hM)';
    P(g,'M -16.5 -105 Q -18 -121 0 -121 Q 18 -121 16.5 -105 Q 0 -111 -16.5 -105 Z',t);
    Ld(g,'M 0 -120.5 L 0 -108.5');
    if(o.back) Ld(g,'M -6 -108.6 Q 0 -113 6 -108.6'); else P(g,'M -15 -107 Q -2 -101 21 -104.5 L 17.5 -109.5 Z',t);
    F(g, circleD(0,-121,1.7),'var(--line)'); }
  else if(type==='fedora'){ const t=o.hatTone||'var(--glass)';
    P(g,'M -13 -110 Q -15 -128 -6 -129.5 Q 0 -126 6 -129.5 Q 15 -128 13 -110 Z',t); F(g, rectD(-12.4,-116,24.8,4.5), o.band||'var(--hD)'); P(g, ellD(0,-110,25,4.4),t); }
  else if(type==='none'){ P(g,'M -17 -99 Q -18.5 -119.5 0 -119.5 Q 18.5 -119.5 17 -99 Q 14 -108 6 -109.5 Q -6 -108 -17 -99 Z', o.hair||'var(--hair)'); }
  else if(type==='marine'){ P(g,'M -20 -101 Q -22 -122 0 -122 Q 22 -122 20 -101 Q 0 -108 -20 -101 Z', o.hatTone||'var(--hM)'); Ld(g,'M -19.8 -106.5 Q 0 -113 19.8 -106.5'); }
  else if(type==='sailor' || type==='beskozyrka') _hat18(g,type,o);   // 1.8.0
  else if(type==='ushanka' || type==='parka') _hat19(g,type,o);       // 1.9.0
  else if(type==='miner') _hat121(g,type,o);                        // 1.21.0: каска шахтаря з ліхтариком
  else { P(g,'M -17 -100 Q -17 -119 0 -119 Q 17 -119 17 -100 Q 0 -111 -17 -100 Z','var(--white)'); }
}
// деталі одягу XX ст. поверх стандартного тулуба (плечі y −77, поділ y −30); coat — колір тулуба
function _outfit(g,fit,coat,o={}){
  if(fit==='flight'){ Ld(g,'M -6 -79.5 L 0 -72 L 6 -79.5 M 0 -72 L 0 -29 M -18.6 -42 Q 0 -38.5 18.6 -42');
    P(g, rectD(4.5,-66,8,7),coat,'d'); P(g, rectD(-12.5,-66,7,5),'var(--hL)','d'); }
  else if(fit==='overalls'){ Ld(g,'M -9.5 -79 L -7 -62 M 9.5 -79 L 7 -62 M -18.4 -40 Q 0 -36.5 18.4 -40');
    P(g, rrectD(-7,-62,14,11,2),coat,'d'); F(g, circleD(-7,-62,1.6),'var(--hXD)'); F(g, circleD(7,-62,1.6),'var(--hXD)'); }
  else if(fit==='suit'){ P(g,'M -5.5 -79.4 L 0 -60 L 5.5 -79.4 Z','var(--white)','d');
    P(g,'M -1.7 -77.5 L 1.7 -77.5 L 2.4 -66 L 0 -62 L -2.4 -66 Z', o.tie||'var(--accent)','d');
    Ld(g,'M -5.5 -79.4 L -9.5 -67 L 0 -60 M 5.5 -79.4 L 9.5 -67 L 0 -60');
    F(g, circleD(0,-53,1.8),'var(--hM)'); F(g, circleD(0,-44,1.8),'var(--hM)'); }
  else if(fit==='uniform'){ Ld(g,'M -6 -79.5 L 0 -74 L 6 -79.5');
    for(const by of [-68,-59,-50]) F(g, circleD(0,by,1.8),'var(--hL)');
    for(const sx of [-1,1]) P(g, rrectD(sx>0?7:-15,-80.5,8,3.6,1.6), o.band||'var(--accent)','d');
    P(g, rectD(-18.5,-41,37,6),'var(--shoe)','d'); P(g, rectD(-3.2,-41.6,6.4,7.2),'var(--hL)','d'); }
  else if(fit==='pressure'){ Ld(g,'M 0 -76 L 0 -31 M -18.6 -42 Q 0 -38.5 18.6 -42 M -16 -56 L -8 -56 M 8 -56 L 16 -56');   // 1.6.0: висотний скафандр
    limb(g,'M -4 -59 Q -12 -50 -9 -41 Q -6 -33 -13 -27','var(--ironD)',3.4); P(g, rrectD(-7.5,-63,7,6,2),'var(--ironM)','d');   // шланг від грудей
    P(g, rrectD(5,-68,8,6,2),'var(--hM)','d'); }
  else if(!_fit18(g,fit,coat,o) && !_fit19(g,fit,coat,o)) _fit121(g,fit,coat,o);   // 1.8.0: sailor, telnyashka; 1.9.0: parka; 1.21.0: jersey, vest
}
// обличчя з настроєм і поглядом (як у trooper): mood grim | calm | sad, look — зсув зіниць
function _mood(g,cy,mood,look=0){
  const ey=[];
  for(const sx of [-1,1]){ const e=el(g,'g'); ey.push(e); F(e, circleD(sx*6.2+look,cy-1,2.6),'var(--line)'); F(e, circleD(sx*6.2+look+.9,cy-2,.95),'var(--white)'); F(g, ellD(sx*11.2,cy+5.5,3.4,2.1),'var(--blush)'); }
  if(mood==='sad'){ P(g,`M -10 ${cy-6} L -3.5 ${cy-8.5} M 10 ${cy-6} L 3.5 ${cy-8.5}`,'none'); P(g,`M -4 ${cy+9.5} Q 0 ${cy+6.5} 4 ${cy+9.5}`,'none'); }
  else if(mood==='grim'){ P(g,`M -10 ${cy-9} L -3 ${cy-6.5} M 10 ${cy-9} L 3 ${cy-6.5}`,'none'); P(g,`M -3.5 ${cy+8} L 3.5 ${cy+8}`,'none'); }
  else P(g,`M -4.2 ${cy+7} Q 0 ${cy+10.5} 4.2 ${cy+7}`,'none');
  return ey;
}
function person(parent,x,y,s,hat,dmg,walk,lw=LWc,o={}){   // o (1.1.0): {outfit, coat, pants, tie, hatTone, band, hair, back, mood, look}
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(0,0,21,4.2),'var(--landDk)');
  const fit=o.outfit||OUTFIT[hat]||null;
  const pants=o.pants||PANTS[hat]||PANTS.scarf, coat=dmg?'var(--hM)':(o.coat||COAT[hat]||COAT.scarf);
  const mk=(cls,sx)=>{ const lg = walk? el(g,'g',{class:cls}) : g;
    limb(lg,`M ${sx*6} -36 L ${sx*6.5} -8`,pants,8.5);
    P(lg, ellD(sx*8.5,-4,8.5,4.6),'var(--shoe)'); };
  mk('pLegL',-1); mk('pLegR',1);
  const body=el(g,'g',{class:'pBody'});
  if(hat==='scarf' && !fit){
    P(body,'M -14 -77 Q -18 -54 -25 -16 Q 0 -9 25 -16 Q 18 -54 14 -77 Q 0 -83 -14 -77 Z',coat);
    F(body,'M -24.2 -21.5 Q 0 -14.5 24.2 -21.5 L 24.6 -17 Q 0 -10.5 -24.6 -17 Z','var(--hD)');
    F(body,'M -13.3 -76 Q 0 -81.5 13.3 -76 L 14.8 -62 Q 0 -58 -14.8 -62 Z','var(--white)');
    Ld(body,'M -14.8 -62 Q 0 -58 14.8 -62');
  } else if(hat==='brim' && !fit){
    P(body,'M -24 -36 L -14 -78 Q 0 -84 14 -78 L 24 -36 Q 0 -30 -24 -36 Z',coat);
    F(body,'M -22.8 -41 Q 0 -35 22.8 -41 L 21.8 -45.5 Q 0 -39.5 -21.8 -45.5 Z','var(--hD)');
    Ld(body,'M -6 -79 Q 0 -73 6 -79');
  } else {
    P(body,'M -15 -77 Q -20 -52 -18 -30 Q 0 -26 18 -30 Q 20 -52 15 -77 Q 0 -83 -15 -77 Z',coat);
    if(fit) _outfit(body,fit,coat,o);
    else if(hat==='top'){ P(body,'M -5 -79 L 0 -64 L 5 -79 Z','var(--white)','d'); F(body, circleD(0,-56,1.8),'var(--hM)'); F(body, circleD(0,-46,1.8),'var(--hM)'); }
    else if(hat==='soldier'){ Lm(body,'M -12 -75 L 13 -38 M 12 -75 L -13 -38'); P(body, rectD(-18.5,-41,37,6),'var(--hL)','d'); }
  }
  // 1.2.0: кожна рука — своя група (g.arm права на екрані, g.armL ліва; плече (±12.5,-73)), у правій долоні — g.hand
  if(hat==='brim' && !fit){ for(const sx of [-1,1]){ const ag=el(body,'g'); if(sx>0){ g.arm=ag; _handy(g, el(ag,'g',{transform:'translate(21 -42)'})); } else g.armL=ag;
    P(ag, circleD(sx*21,-42,4.6),'var(--skin)'); } }
  else for(const sx of [-1,1]){
    const ag=el(body,'g'); if(sx>0) g.arm=ag; else g.armL=ag;
    limb(ag,`M ${sx*12.5} -73 Q ${sx*19} -61 ${sx*19.5} -49`, hat==='scarf'&&!fit?'var(--white)':coat, 7.5);
    if(sx>0) _handy(g, el(ag,'g',{transform:'translate(19.5 -45.5)'}));
    P(ag, circleD(sx*19.5,-45.5,4.6), hat==='pressure'?'var(--white)':'var(--skin)');   // 1.6.0: у скафандрі — рукавиці
  }
  if(dmg) { P(body, rectD(4,-62,8,8),'var(--hD)','d'); Ld(body,'M -10 -40 L -6 -34 L -12 -30'); }
  if(hat==='scarf') P(body,'M -20 -95 Q -22 -121 0 -121 Q 22 -121 20 -95 L 23 -72 Q 0 -66 -23 -72 Z','var(--white)');
  P(body, ellD(0,-97,17,17.5),'var(--skin)');
  _lookable(g, (o.mood||o.look) ? _mood(body,-97,o.mood||'calm',o.look||0) : face(body,-97,dmg), o.look||0);
  hatFn(body,hat, hat==='brim'&&o.hatTone ? {...o, brimTone:o.hatTone} : o);   // 1.6.0: hatTone для 'brim' — лише через person/trooper (прямі виклики hatFn старих сцен не змінились)
  g.dataset.px=x;
  if(walk) _walker(g);   // 1.2.0: сила й темп ходи для libLive — g.pose.walk (0 — стоїть), g.pose.pace
  return g;
}
function dog(parent,x,y,s,thin){   // дивиться ліворуч (дзеркало); голова #dogHead крутиться навколо (16,-12)
  const g=el(parent,'g',{transform:`translate(${x} ${y}) scale(${-s} ${s})`},`--lw:${(LWc/s).toFixed(3)}px`);
  F(g, ellD(0,0,26,3.6),'var(--landDk)');
  limb(g,'M -22 -20 Q -32 -26 -33 -36','var(--hM)',3.5);
  for(const lx of [-14,12]) { limb(g,`M ${lx} -14 L ${lx+1} -3`,'var(--hD)',4.5); }
  P(g,'M -23 -17 Q -24 -28 -11 -28 L 11 -29 Q 21 -29 21 -19 Q 19 -12 9 -12 L -14 -12 Q -23 -12 -23 -17 Z','var(--hM)');
  if(thin) Ld(g,'M -8 -26 Q -6 -20 -8 -15 M -2 -26 Q 0 -20 -2 -15 M 4 -26 Q 6 -20 4 -15');
  for(const lx of [-18,16]) { limb(g,`M ${lx} -14 L ${lx+1} -3`,'var(--hM)',4.5); }
  const dh=el(g,'g',{id:'dogHead'});
  P(dh,'M 12 -24 L 19 -36 L 27 -28 L 19 -17 Z','var(--hM)');
  P(dh, circleD(24,-33,8.5),'var(--hM)');
  P(dh, rrectD(26,-33,13,8.5,4),'var(--hL)');
  F(dh, circleD(38.5,-30.5,2.2),'var(--line)');
  F(dh, circleD(25.5,-35,1.9),'var(--line)');
  P(dh,'M 19 -40 Q 13 -33 17 -25 Q 22 -31 22 -38 Z','var(--hD)');
  if(thin) P(dh,'M 22 -40 L 28 -38.5','none');
}
function ox(parent,x,y,s,walk){   // дивиться праворуч; ноги крутяться навколо (lx,-40)
  const g=G(parent,x,y,s);
  F(g, ellD(4,0,52,5),'var(--landDk)');
  const leg=(lx,cls,tone)=>{ const lg = walk? el(g,'g',{class:cls,'data-lx':lx}) : g;
    limb(lg,`M ${lx} -48 L ${lx} -8`,tone,10); P(lg, rrectD(lx-6.5,-8.5,13,8.5,2),'var(--shoe)'); };
  leg(-22,'oxLegB','var(--hL)'); leg(34,'oxLegA','var(--hL)');
  leg(-32,'oxLegA','var(--white)'); leg(24,'oxLegB','var(--white)');
  limb(g,'M -42 -78 Q -54 -66 -50 -44','var(--white)',3.5);
  blob(g,[[-50,-42,5.5],[-48,-37,4.5]],'var(--hD)');
  P(g,'M -44 -64 Q -48 -89 -22 -89 L 14 -91 Q 30 -101 42 -87 Q 50 -72 42 -56 Q 38 -44 26 -44 L -32 -44 Q -46 -46 -44 -64 Z','var(--white)');
  F(g, ellD(-16,-75,12,8),'var(--hL)'); F(g, ellD(12,-63,8,5.5),'var(--hL)');
  P(g,'M 46 -91 Q 43 -106 32 -110 Q 47 -110 52 -93 Z','var(--white)');
  P(g,'M 36 -87 Q 50 -97 62 -85 L 70 -67 Q 73 -57 64 -55 L 56 -57 Q 44 -62 38 -72 Z','var(--white)');
  P(g, ellD(66,-61,8,6.5),'var(--hM)');
  F(g, circleD(69,-62,1.6),'var(--line)');
  F(g, circleD(52,-79,2.5),'var(--line)'); F(g, circleD(52.9,-80,.85),'var(--white)');
  P(g,'M 40 -87 L 27 -90 L 35 -80 Z','var(--hL)');
  return g;
}
function sack(parent,x,y,tone='var(--hL)'){
  P(parent,`M ${x-12} ${y} Q ${x-15} ${y-18} ${x-5} ${y-22} L ${x-3} ${y-27} L ${x+3} ${y-27} L ${x+5} ${y-22} Q ${x+15} ${y-18} ${x+12} ${y} Z`,tone);
  Ld(parent,`M ${x-5} ${y-22} L ${x+5} ${y-22}`);
}
function cart(parent,x,y,s,dmg){   // колесо #cartWheel крутиться навколо (0,-30)
  const g=G(parent,x,y,s,{},LWc,dmg?-18:0);
  if(!dmg) limb(g,'M 40 -52 L 150 -55','var(--hD)',5);
  for(let i=0;i<4;i++) sack(g,-38+i*25,-64, i%2?'var(--hL)':'var(--white)');
  P(g, rrectD(-56,-70,108,26,3),'var(--hD)');
  Ld(g,'M -56 -57 L 52 -57');
  for(const px of [-50,46]) P(g, rectD(px-3,-88,6,20),'var(--hD)','d');
  const cw=el(g,'g',dmg?{}:{id:'cartWheel'});
  P(cw, circleD(0,-30,30),'var(--hM)');
  P(cw, circleD(0,-30,23),'var(--hL)','d');
  for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; P(cw,`M ${Math.cos(a)*6} ${-30+Math.sin(a)*6} L ${Math.cos(a)*23} ${-30+Math.sin(a)*23}`,'none'); }
  P(cw, circleD(0,-30,6.5),'var(--hD)');
  if(dmg) Ld(g,'M 52 -60 L 80 -76 M -56 -48 L -78 -36');
  return g;
}

/* ---- техніка й пропси ---- */
function wheel(parent,cx,cy,r,spokes){
  P(parent, circleD(cx,cy,r),'var(--hM)');
  P(parent, circleD(cx,cy,r*.77),'var(--hL)','d');
  for(let i=0;i<spokes;i++){ const a=i/spokes*Math.PI*2; P(parent,`M ${cx+Math.cos(a)*7} ${cy+Math.sin(a)*7} L ${cx+Math.cos(a)*r*.77} ${cy+Math.sin(a)*r*.77}`,'none'); }
  P(parent, circleD(cx,cy,7),'var(--hD)');
}
function train(parent,x,y,s,dmg){   // колеса #wheelA (70,10) і #wheelB (-30,10), рейка під ними на y=40
  const g=G(parent,x,y,s);
  if(!dmg) person(g,-55,-30,.55,'brim',false,false,LWc/s);
  el(g,'path',{d: rectD(-82,-98,72,76)+' '+rectD(-72,-90,32,28), fill: dmg?'var(--hM)':'var(--hD)', 'fill-rule':'evenodd', class:'e'});
  P(g, rrectD(-90,-108,88,11,3),'var(--hXD)');
  P(g, rrectD(-14,-72,156,48,12), dmg?'var(--hD)':'var(--hXD)');
  for(const bx of [24,64,104]) P(g, rectD(bx,-72,6,48),'var(--hM)','d');
  P(g,'M 44 -71 Q 45 -88 56 -88 Q 67 -88 68 -71 Z','var(--hM)');
  if(!dmg){ P(g,'M 105 -71 L 107 -84 L 97 -100 L 125 -100 L 115 -84 L 117 -71 Z','var(--glass)'); P(g, rrectD(94,-106,34,7,2),'var(--hXD)'); }
  else P(g,'M 105 -71 L 107 -84 L 100 -91 L 113 -96 L 115 -84 L 117 -71 Z','var(--glass)');
  P(g, rrectD(127,-87,17,16,3), dmg?'var(--glass)':'var(--white)');
  P(g, rectD(-88,-26,252,14),'var(--glass)');
  P(g,'M 150 -12 L 182 38 L 150 38 Z','var(--hD)'); Ld(g,'M 160 4 L 160 38 M 170 20 L 170 38');
  P(g, circleD(128,24,16),'var(--hM)'); P(g, circleD(128,24,5),'var(--hD)');
  const whA=el(g,'g',dmg?{}:{id:'wheelA'}); wheel(whA,70,10,30,8);
  const whB=el(g,'g',dmg?{}:{id:'wheelB'}); wheel(whB,-30,10,30,8);
  if(dmg){
    P(g,'M 20 -72 L 30 -84 L 38 -70 L 50 -80 L 52 -62 L 40 -50 L 26 -56 Z','var(--glass)');
    for(let i=0;i<4;i++){ const rx=rr(-60,140), ry=rr(-130,-110); P(g, rectD(rx,ry,rr(8,14),rr(5,8)),'var(--hD)','d'); }
  } else {
    const sg=el(g,'g',{id:'steamG'});
    for(let i=0;i<3;i++){ const px=105+i*8, py=-104-i*14, r=8+i*2.5, pg=el(sg,'g');
      blob(pg,[[px-r*.7,py+r*.2,r*.7],[px,py-r*.25,r],[px+r*.75,py+r*.15,r*.68]],'var(--white)'); }
  }
  return g;
}
function flatcar(parent,x,y,s,dmg){
  const g=G(parent,x,y,s,{},LWc,dmg?5:0);
  if(!dmg){ for(let i=0;i<3;i++) sack(g,-26+i*27,-44,'var(--white)'); for(let i=0;i<4;i++) sack(g,-40+i*27,-24, i%2?'var(--white)':'var(--hL)'); }
  else { sack(g,-30,-24,'var(--hL)'); }
  P(g, rectD(-62,-10,160,12),'var(--glass)');
  P(g, rectD(-66,-26,172,16),'var(--hD)');
  for(let lx=-40; lx<106; lx+=26) Ld(g,`M ${lx} -26 L ${lx} -10`);
  wheel(g,-40,24,16,6); wheel(g,80,24,16,6);
  if(dmg) Ld(g,'M -66 -26 L -30 -60 L 10 -30');
}
function steamboat(parent,x,y,s,dmg){
  const g=G(parent,x,y,s,{},LWc,dmg?-14:0);
  if(!dmg){
    P(g, rectD(58,-82,3,56),'var(--hXD)','d');
    P(g, rectD(61,-82,24,15),'var(--white)','d'); F(g, rectD(62,-81,22,4.5),'var(--accent)'); F(g, rectD(62,-72.5,22,4.5),'var(--hXD)'); P(g, rectD(61,-82,24,15),'none','d');
    P(g, rectD(12,-74,14,46),'var(--glass)'); P(g, rectD(9,-79,20,7),'var(--hXD)');
    const sg=el(g,'g',{id:'shipSteamG'});
    for(let i=0;i<3;i++){ const px=18+i*4, py=-86-i*10, r=7+i*2, pg=el(sg,'g');
      blob(pg,[[px-r*.7,py+r*.2,r*.7],[px,py-r*.25,r],[px+r*.75,py+r*.15,r*.68]],'var(--white)'); }
  } else { P(g,'M 12 -28 L 14 -58 L 22 -52 L 28 -60 L 26 -28 Z','var(--glass)'); }
  P(g, rectD(-60,-34,118,7),'var(--hD)');
  P(g, rectD(-54,-28,104,34), dmg?'var(--hL)':'var(--white)');
  for(let i=0;i<6;i++) P(g, rrectD(-46+i*16,-21,9,11,2),'var(--glass)','d');
  P(g, rectD(-16,-52,26,18),'var(--hL)'); P(g, rectD(-10,-47,14,8),'var(--glass)','d');
  P(g,'M -94 4 L 94 4 Q 88 26 70 28 L -72 28 Q -90 24 -94 4 Z', 'var(--hXD)');
  Lm(g,'M -88 11 L 88 11');
  P(g,'M -74 6 A 26 26 0 0 1 -22 6 Z','var(--hD)');
  for(let i=1;i<6;i++){ const a=Math.PI+i/6*Math.PI; Ld(g,`M -48 6 L ${-48+Math.cos(a)*24} ${6+Math.sin(a)*24}`); }
  if(dmg) P(g,'M 20 8 L 34 4 L 42 16 L 30 24 L 22 20 Z','var(--glass)');
  return g;
}
function waterCover(parent,x,y,w,h){   // вода поверх корпусу — човен «сидить» у річці
  F(parent, rectD(x,y,w,h),'var(--water)');
  P(parent, `M ${x} ${y} q ${w/8} -5 ${w/4} 0 t ${w/4} 0 t ${w/4} 0 t ${w/4} 0`,'none','d');
}
function barrel(parent,x,y,s,dmg){
  const g=G(parent,x,y,s,{},LWc,dmg?78:0);
  P(g,'M -16 -30 Q -22 0 -16 30 L 16 30 Q 22 0 16 -30 Z','var(--hM)');
  for(const ry of [-17,17]) P(g,`M -18.6 ${ry-3} Q 0 ${ry+1} 18.6 ${ry-3} L 18.6 ${ry+2} Q 0 ${ry+6} -18.6 ${ry+2} Z`,'var(--hXD)','d');
  Ld(g,'M -6 -29 L -7 29 M 6 -29 L 7 29');
  P(g, ellD(0,-30,16,4),'var(--hD)');
}
function crate(parent,x,y,s){
  const g=G(parent,x,y,s);
  P(g, rectD(-22,-44,44,44),'var(--hM)');
  Ld(g,'M -22 -36 L 22 -36 M -22 -8 L 22 -8 M -18 -36 L 18 -8');
}
function ropeCoil(parent,x,y,s){
  const g=G(parent,x,y,s);
  P(g, ellD(0,0,24,9),'var(--hL)');
  for(const k of [.72,.46,.22]) Ld(g, ellD(0,-1,24*k,9*k));
}
function lamppost(parent,x,y,h,lit){
  P(parent, rectD(x-3,y-h,6,h),'var(--glass)');
  P(parent, rrectD(x-8,y-14,16,14,3),'var(--glass)');
  P(parent, `M ${x-10} ${y-h-4} L ${x+10} ${y-h-4} L ${x+8} ${y-h-30} L ${x-8} ${y-h-30} Z`, lit?'var(--white)':'var(--hD)');
  P(parent, `M ${x-13} ${y-h-30} L ${x+13} ${y-h-30} L ${x} ${y-h-42} Z`,'var(--glass)');
}
function telegraphPole(parent,x,y,h,dmg){
  const g = dmg ? el(parent,'g',{transform:`rotate(-9 ${x} ${y})`}) : parent;
  P(g, rectD(x-4,y-h,8,h),'var(--hD)');
  for(const dy of [12,34]){ P(g, rectD(x-32,y-h+dy,64,6),'var(--hD)');
    for(const dx of [-26,26]) P(g, rrectD(x+dx-3,y-h+dy-7,6,7,2),'var(--white)','d'); }
}
function tree(parent,x,y,s,sway,burnt){   // #treeSway гойдається навколо основи стовбура
  const g = sway ? el(parent,'g',{id:'treeSway'}) : el(parent,'g');
  P(g, `M ${x-10*s} ${y} Q ${x-6*s} ${y-40*s} ${x-4*s} ${y-74*s} L ${x+5*s} ${y-74*s} Q ${x+7*s} ${y-40*s} ${x+11*s} ${y} Z`, burnt?'var(--hXD)':'var(--hD)');
  if(burnt){ P(g, `M ${x} ${y-70*s} L ${x-30*s} ${y-112*s} M ${x+2*s} ${y-74*s} L ${x+28*s} ${y-118*s} M ${x-14*s} ${y-92*s} L ${x-34*s} ${y-90*s}`,'none'); return g; }
  blob(g, [[0,-96,44],[-36,-78,32],[36,-78,32],[-18,-116,32],[22,-114,30],[-50,-100,24],[50,-98,24]].map(([dx,dy,r])=>[x+dx*s,y+dy*s,r*s]),'var(--leaf)');
  [[-20,-112],[14,-94],[-38,-82],[30,-118]].forEach(([dx,dy])=>Ld(g, `M ${x+dx*s} ${y+dy*s} q ${6*s} ${-7*s} ${13*s} ${-2*s}`));
  return g;
}
function grass(parent,x,y,s){ P(parent,`M ${x} ${y} L ${x-7*s} ${y-12*s} L ${x-1*s} ${y-5*s} L ${x+2*s} ${y-17*s} L ${x+5*s} ${y-5*s} L ${x+11*s} ${y-11*s} L ${x+9*s} ${y} Z`,'var(--leaf)','d'); }
function smoke(parent,x,y,h,dir){
  const c=[]; for(let i=0;i<9;i++){ const t=i/8; c.push([x+dir*t*t*h*.5+Math.sin(i*1.7)*10, y-t*h, 22+t*44]); }
  blob(parent,c,'var(--smoke2)');
  c.slice(1,6).forEach(([cx,cy,r])=>F(parent, circleD(cx+r*.25,cy+r*.2,r*.5),'var(--smoke)'));
}
function pier(parent,x,y,w,h,dmg){
  for(let px=x+130;px<x+w;px+=72) P(parent, rectD(px,y+h,12,48),'var(--hXD)');
  P(parent, rectD(x,y,w,h),'var(--hM)');
  for(let lx=x+28; lx<x+w; lx+=28) Ld(parent, `M ${lx} ${y} L ${lx} ${y+h}`);
  P(parent, rectD(x,y+h,w,14),'var(--hD)');
  if(dmg){ P(parent, `M ${x+150} ${y+20} L ${x+200} ${y+14} L ${x+214} ${y+60} L ${x+178} ${y+82} L ${x+146} ${y+60} Z`,'var(--water)');
           P(parent, `M ${x+260} ${y+40} L ${x+300} ${y+36} L ${x+296} ${y+70} L ${x+262} ${y+74} Z`,'var(--water)'); }
}

/* ---- військове (з Paraguay; кожна функція — один найкращий варіант зі сцени, вказаної в коментарі) ----
   Інтерфейс: name(parent, x, y, s, opts) → g; контакт із землею в (0,0), якщо не сказано інше.
   flip — дзеркало (внутрішня група scale(-1 1), бо G не приймає відʼємний s). */

/* ---- артилерія ---- */
// гармата (03): дуло ліворуч; g.wheel — колесо (крутити з transformOrigin '50% 50%'), g.puff (opacity 0) — дим біля дула
function cannon(parent,x,y,s,o={}){
  const {flip=false, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), f=el(g,'g',{transform:`translate(0 -15)${flip?' scale(-1 1)':''}`});
  F(f, ellD(10,15,80,5),'var(--landDk)');
  P(f,'M -18 -42 L 22 -54 L 40 -42 L 84 10 L 82 15 L 68 15 L 18 -22 L -12 -18 Z','var(--hD)');
  Ld(f,'M 30 -36 L 74 8');
  const b=el(f,'g',{transform:'rotate(-6 0 -50)'});
  P(b,'M 34 -61 Q 48 -50 34 -39 L -64 -44 L -64 -56 Z','var(--glass)');
  P(b, rrectD(-74,-59,12,18,3),'var(--glass)');
  Lm(b,'M 14 -58 L 14 -41 M -22 -56 L -22 -44 M -50 -55 L -50 -45');
  P(b, circleD(46,-50,5),'var(--glass)','d');
  P(f, circleD(12,-48,5),'var(--hM)','d');
  g.wheel=el(f,'g'); wheel(g.wheel,-5,-13,28,10);
  g.puff=el(f,'g',{},'opacity:0');
  blob(g.puff,[[-92,-62,14],[-108,-52,12],[-104,-74,11],[-122,-62,10]],'var(--white)');
  return g;
}
// піраміда ядер (03): rows рядів, ядро радіуса r
function ballPile(parent,x,y,s,o={}){
  const {r=7, rows=3, lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  for(let row=0; row<rows; row++) for(let i=0;i<rows-row;i++){ const cx=(i-(rows-row-1)/2)*r*2, cy=-r-row*r*1.7;
    P(g, circleD(cx,cy,r),'var(--glass)','d'); F(g, circleD(cx-r*.35,cy-r*.35,r*.28),'var(--hXD)'); }
  return g;
}
// склад (21): два ящики, бочка, ядра — kit crate/barrel + ballPile
function supplyPile(parent,x,y,s){
  const g=el(parent,'g');
  crate(g,x,y,s); crate(g,x+46*s,y+4*s,.8*s); barrel(g,x-50*s,y-17*s,.9*s); ballPile(g,x+106*s,y+16*s,s,{r:8});
  return g;
}

/* ---- табір ---- */
// намет (26): фронт білий, бічна стінка праворуч, розтяжки, вимпел
function tent(parent,x,y,s,o={}){
  const {flip=false, pennant=true, lw=2.2} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  F(b, ellD(30,0,160,10),'var(--landDk)');
  P(b,'M 0 -170 L 140 -152 L 200 -8 L 110 0 Z','var(--hM)');
  Ld(b,'M 46 -164 L 140 -30 M 94 -158 L 172 -20');
  P(b,'M 0 -170 L -110 0 L 110 0 Z','var(--white)');
  P(b,'M 0 -148 L -34 0 L 34 0 Z','var(--glass)');
  P(b,'M 0 -148 L -34 0 L -58 0 Q -34 -64 0 -148 Z','var(--hL)');
  Ld(b,'M -56 -86 L 56 -86');
  Ld(b,'M -78 -50 L -160 4 M 170 -60 L 238 2');
  P(b, rectD(-164,-6,6,12),'var(--hD)','d'); P(b, rectD(236,-4,6,12),'var(--hD)','d');
  limb(b,'M 0 -168 L 0 -196','var(--hD)',3);
  if(pennant) P(b,'M 2 -196 L 26 -190 L 2 -183 Z','var(--accent)','d');
  return g;
}
// багаття з казанком на тринозі (26): g.flame (полум'я), g.smoke (дим)
function campfire(parent,x,y,s,o={}){
  const {smoke=true, lw=2.2} = o;
  const g=G(parent,x,y,s,{},lw), f1=v=>Math.round(v*10)/10;
  F(g, ellD(0,0,50,7),'var(--landDk)');
  g.smoke=el(g,'g'); if(smoke) blob(g.smoke,[[8,-108,12],[18,-130,16],[6,-158,20],[22,-190,24]],'var(--smoke2)');
  for(const [a,b] of [[-36,2],[36,2],[8,8]]) limb(g,`M ${a} ${b} L 0 -96`,'var(--hXD)',3);
  g.flame=el(g,'g');
  P(g.flame,'M -24 -4 Q -28 -28 -12 -42 Q -12 -28 -4 -24 Q -2 -46 8 -54 Q 6 -32 16 -26 Q 22 -36 20 -44 Q 34 -26 24 -4 Z','var(--hL)');
  P(g.flame,'M -12 -4 Q -14 -18 -5 -27 Q 0 -17 4 -15 Q 6 -25 12 -29 Q 17 -15 11 -4 Z','var(--white)','d');
  Ld(g,'M 0 -96 L 0 -66');
  P(g,'M -18 -66 L 18 -66 Q 21 -44 0 -40 Q -21 -44 -18 -66 Z','var(--glass)'); P(g, ellD(0,-66,18,4),'var(--hXD)');
  P(g,'M -34 -10 L 30 2 L 28 9 L -36 -3 Z','var(--hD)'); P(g,'M 34 -10 L -30 2 L -28 9 L 36 -3 Z','var(--roof)');
  for(let i=0;i<9;i++){ const a=Math.PI*(.05+i/8*.9); P(g, ellD(f1(Math.cos(a)*44),f1(4+Math.sin(a)*3),7,4.5),'var(--stone)','d'); }
  return g;
}
// бочка-водовозка на двох колесах (22): дишло праворуч; g.wheel крутиться навколо (-4,-32)
function waterCart(parent,x,y,s,o={}){
  const {lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(4,0,72,6),'var(--landDk)');
  limb(g,'M 44 -46 L 128 -30','var(--hD)',5); limb(g,'M 128 -30 L 128 -6','var(--hD)',4);
  P(g, rrectD(-62,-98,112,58,27),'var(--hM)');
  for(const bx of [-36,22]) P(g, rectD(bx-3.5,-98.5,7,59),'var(--hXD)','d');
  P(g, ellD(50,-69,9,27),'var(--hD)'); Ld(g, ellD(50,-69,4,12));
  P(g, rrectD(-12,-108,12,12,2),'var(--hXD)','d');
  const w=g.wheel=el(g,'g');
  P(w, circleD(-4,-32,30),'var(--hM)'); P(w, circleD(-4,-32,23),'var(--hL)','d');
  for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; P(w,`M ${-4+Math.cos(a)*6} ${-32+Math.sin(a)*6} L ${-4+Math.cos(a)*23} ${-32+Math.sin(a)*23}`,'none'); }
  P(w, circleD(-4,-32,6.5),'var(--hD)');
  return g;
}
// прапор на древку (13): основа-горбик, древко, вістря; хвиляста тканина зі смуг stripes; dir 1 — праворуч, -1 — ліворуч
// emblem: star | sun | diamond | canton | null (для FLAG_* підставляється сам); g.cloth — тканина (гойдати)
const FLAG_PY = ['var(--accent)','var(--white)','var(--glass)'];
const FLAG_AR = ['var(--waterLt)','var(--white)','var(--waterLt)'];
const FLAG_BR = ['var(--leafDk)'];
const FLAG_UY = ['var(--white)','var(--waterLt)','var(--white)','var(--waterLt)','var(--white)'];
// XX ст. (1.2.0): синій = glass (як у FLAG_PY), зелений = leafDk, чорний = shoe; емблема підставляється сама (hammer | usCanton | disc | david | stars3)
const FLAG_SU = ['var(--accent)'];
const FLAG_US = ['var(--accent)','var(--white)','var(--accent)','var(--white)','var(--accent)','var(--white)','var(--accent)'];
const FLAG_JP = ['var(--white)'];
const FLAG_IL = ['var(--white)','var(--glass)','var(--white)','var(--white)','var(--white)','var(--glass)','var(--white)'];
const FLAG_IQ = ['var(--accent)','var(--white)','var(--shoe)'];
function _flagEmblemOf(st){ return st===FLAG_PY?'star':st===FLAG_AR?'sun':st===FLAG_BR?'diamond':st===FLAG_UY?'canton':st===FLAG_SU?'hammer':st===FLAG_US?'usCanton':st===FLAG_JP?'disc':st===FLAG_IL?'david':st===FLAG_IQ?'stars3':st===FLAG_UN?'un':st===FLAG_KR?'kr':st===FLAG_KP?'kp':st===FLAG_SU_NAVY?'suNavy':st===FLAG_CL?'cl':st===FLAG_PE?'pe':null; }
// емблема на полотнищі c: ex,ey — центр, k = висота/90, x0,y0 — верх біля древка, dir — куди летить, ch × w — розмір, yo(x) — хвиля
function _flagEmblem(c,emblem,q){
  const {ex,ey,k,x0,y0,dir,ch,w,yo} = q, f1=v=>Math.round(v*10)/10;
  if(emblem==='star'){ const r=ch*.14; P(c, circleD(ex,ey,r),'var(--white)','d'); F(c, polyD(starPts(ex,ey,r*.6,r*.25)),'var(--hM)'); }
  else if(emblem==='diamond'){ P(c,`M ${ex-54*k} ${ey} L ${ex} ${ey-36*k} L ${ex+54*k} ${ey} L ${ex} ${ey+36*k} Z`,'var(--hL)','d'); P(c, circleD(ex,ey,18*k),'var(--water)','d'); Lm(c,`M ${ex-17*k} ${ey+3*k} Q ${ex} ${ey-6*k} ${ex+17*k} ${ey+3*k}`); }
  else if(emblem==='sun'){ P(c, circleD(ex,ey,12*k),'var(--hM)','d'); for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; Ld(c,`M ${ex+Math.cos(a)*15*k} ${ey+Math.sin(a)*15*k} L ${ex+Math.cos(a)*21*k} ${ey+Math.sin(a)*21*k}`); } }
  else if(emblem==='canton'){ const cx=x0+dir*27*k; P(c, rectD(cx-24*k,y0+2*k,48*k,40*k),'var(--white)','d'); P(c, circleD(cx,y0+22*k,9*k),'var(--hM)','d'); }
  else if(emblem==='disc') P(c, circleD(f1(ex),f1(ey),f1(ch*.29)),'var(--accent)','d');
  else if(emblem==='hammer'){ const cx=x0+dir*w*.2, cy=y0+ch*.36+yo(cx);
    P(c, polyD(starPts(cx,cy-16*k,7*k,3*k)),'var(--hL)','d');
    el(c,'path',{d:`M ${f1(cx-8*k)} ${f1(cy+11*k)} L ${f1(cx-3.5*k)} ${f1(cy+6.5*k)} A ${f1(8.5*k)} ${f1(8.5*k)} 0 1 0 ${f1(cx-2*k)} ${f1(cy-9.5*k)} M ${f1(cx+8*k)} ${f1(cy+11*k)} L ${f1(cx-5*k)} ${f1(cy-3*k)} M ${f1(cx-8.5*k)} ${f1(cy-2*k)} L ${f1(cx-3*k)} ${f1(cy-7.5*k)}`, fill:'none'},'stroke:var(--hL);stroke-width:calc(var(--lw) * 1.1);stroke-linecap:round;stroke-linejoin:round'); }
  else if(emblem==='usCanton'){ const cw=w*.42, chh=ch*4/7, cx0=Math.min(x0,x0+dir*cw), cy0=y0+yo(x0+dir*cw/2);
    P(c, rectD(f1(cx0),f1(cy0),f1(cw),f1(chh)),'var(--glass)','d');
    let d=''; for(let r=0;r<3;r++) for(let i=0;i<4;i++) d+=circleD(f1(cx0+cw*(i+.5)/4),f1(cy0+chh*(r+.5)/3),f1(Math.max(1,ch*.024)))+' '; F(c,d,'var(--white)'); }
  else if(emblem==='david'){ const r=ch*.2, t=a0=>polyD([0,1,2].map(i=>[ex+Math.cos(a0+i*2.0944)*r, ey+Math.sin(a0+i*2.0944)*r]));
    el(c,'path',{d:t(-Math.PI/2)+' '+t(Math.PI/2), fill:'none'},'stroke:var(--glass);stroke-width:calc(var(--lw) * .8);stroke-linejoin:round'); }
  else if(emblem==='un' || emblem==='kr' || emblem==='kp') _flagEmblem15(c,emblem,q);   // 1.5.0
  else if(emblem==='suNavy') _flagEmblem119(c,q);   // 1.19.0: FLAG_SU_NAVY
  else if(emblem==='cl' || emblem==='pe') _flagEmblem120(c,emblem,q);   // 1.20.0: FLAG_CL, FLAG_PE
  else if(emblem==='stars3'){ let d=''; for(const dx of [-1,0,1]) d+=polyD(starPts(ex+dx*w*.2, y0+ch/2+yo(ex+dx*w*.2), ch*.11, ch*.046))+' '; F(c,d,'var(--leafDk)'); }
}
function flagPole(parent,x,y,s,o={}){
  const {stripes=FLAG_PY, h=300, w=150, ch=90, amp=7, dir=1, base=true, lw=3} = o;
  const emblem = 'emblem' in o ? o.emblem : _flagEmblemOf(stripes);
  const g=G(parent,x,y,s,{},lw);
  if(base){ P(g, ellD(0,2,30,7),'var(--roofDk)'); P(g,'M -20 0 L -8 -34 L 8 -34 L 20 0 Z','var(--roof)'); }
  limb(g,`M 0 ${base?-30:0} L 0 ${-h}`,'var(--hD)',7);
  P(g,`M -6 ${-h} L 0 ${-h-26} L 6 ${-h} Z`,'var(--hL)');
  P(g, circleD(0,-h+2,6),'var(--hL)','d');
  const c=g.cloth=el(g,'g'), x0=dir*4, x1=dir*(w+4), y0=-h+10, n=stripes.length, N=12, k=ch/90;
  const yo=xx=>amp*Math.sin((xx-x0)/(x1-x0)*Math.PI*1.6);
  const edge=j=>{ const a=[]; for(let i=0;i<=N;i++){ const xx=x0+(x1-x0)*i/N; a.push([xx, y0+ch*j/n+yo(xx)]); } return a; };
  for(let j=0;j<n;j++) F(c, polyD([...edge(j),...edge(j+1).reverse()]), stripes[j]);
  P(c, polyD([...edge(0),...edge(n).reverse()]),'none');
  const ex=(x0+x1)/2, ey=y0+ch/2+yo(ex);
  if(emblem==='star'){ const r=ch*.14; P(c, circleD(ex,ey,r),'var(--white)','d'); F(c, polyD(starPts(ex,ey,r*.6,r*.25)),'var(--hM)'); }
  else if(emblem==='diamond'){ P(c,`M ${ex-54*k} ${ey} L ${ex} ${ey-36*k} L ${ex+54*k} ${ey} L ${ex} ${ey+36*k} Z`,'var(--hL)','d'); P(c, circleD(ex,ey,18*k),'var(--water)','d'); Lm(c,`M ${ex-17*k} ${ey+3*k} Q ${ex} ${ey-6*k} ${ex+17*k} ${ey+3*k}`); }
  else if(emblem==='sun'){ P(c, circleD(ex,ey,12*k),'var(--hM)','d'); for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; Ld(c,`M ${ex+Math.cos(a)*15*k} ${ey+Math.sin(a)*15*k} L ${ex+Math.cos(a)*21*k} ${ey+Math.sin(a)*21*k}`); } }
  else if(emblem==='canton'){ const cx=x0+dir*27*k; P(c, rectD(cx-24*k,y0+2*k,48*k,40*k),'var(--white)','d'); P(c, circleD(cx,y0+22*k,9*k),'var(--hM)','d'); }
  else if(emblem) _flagEmblem(c, emblem, {ex,ey,k,x0,y0,dir,ch,w,yo});   // 1.2.0: hammer | usCanton | disc | david | stars3
  return g;
}

/* ---- природа фронту ---- */
// кущ (18): 5 кіл із бліками leafLt; tone/hi — заливка й блік
function bush(parent,x,y,s,o={}){
  const {tone='var(--leaf)', hi='var(--leafLt)', lw=3} = o;
  const g=G(parent,x,y,s,{},lw), c=[];
  for(let i=0;i<5;i++){ const r=16+rnd()*12; c.push([(i-2)*20, -r*.6-(i%2)*8, r]); }
  blob(g, c, tone, rectR(-48,-10,96,10));
  c.slice(0,3).forEach(([cx,cy,r])=>F(g, circleD(cx-r*.25,cy-r*.3,r*.38),hi));
  Ld(g,'M -20 -18 q 8 -8 16 -2 M 12 -26 q 8 -8 16 -2');
  return g;
}
// очерет (16): 7 листків двох тонів + 2 рогози
function reeds(parent,x,y,s,o={}){
  const {lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  for(let i=0;i<7;i++){ const dx=(i-3)*7, h=70+((i*37)%5)*12, lean=((i*53)%7-3)*6;
    leaf(g, dx, 0, dx+lean, -h, 4.5, i%2?'var(--leaf)':'var(--leafDk)'); }
  for(const [dx,h] of [[-12,92],[9,104]]){ limb(g,`M ${dx} 0 L ${dx+2} ${-h}`,'var(--hD)',2); P(g, rrectD(dx-3,-h-20,10,24,5),'var(--hXD)'); }
  return g;
}
// стовп диму над полем (27): h — висота, lean — знос верху, w — товщина, drift — скільки клубів шапки пливе за вітром
function smokeCol(parent,x,y,s,o={}){
  const {h=200, lean=150, w=1, drift=2, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), c=[], core=[], n=10;
  for(let i=0;i<n;i++){ const t=i/(n-1), cx=lean*t*t, cy=-t*h, r=(20+t*44)*w;
    core.push([cx,cy,r]); c.push([cx,cy,r],[cx-r*.62,cy+r*.22+rr(-5,5),r*rr(.48,.66)],[cx+r*.6,cy-r*.08+rr(-5,5),r*rr(.5,.7)]); }
  const [tx,ty,tr]=core[n-1];
  for(let k=1;k<=drift;k++) c.push([tx+k*tr*.92, ty+k*8+rr(-14,14), tr*rr(.68,.92)]);
  blob(g,c,'var(--smoke2)');
  for(let i=3;i<n;i+=2){ const [cx,cy,r]=core[i]; F(g, ellD(cx+r*.32,cy+r*.3,r*.46,r*.3),'var(--smoke)'); }
  [core[n-1],core[n-4]].forEach(([cx,cy,r])=>Ld(g,`M ${cx-r*.55} ${cy-r*.32} q ${r*.24} ${-r*.3} ${r*.56} ${-r*.12}`));
  return g;
}
// кущ переднього плану (23) — для розмитого #fg; mud — болотяна купина
function fgClump(parent,x,y,s,o={}){
  const {tA='var(--fgA)', tB='var(--fgB)', mud=false, lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  if(mud){ blob(g,[[-70,-6,42],[-14,-30,56],[50,-14,48],[96,4,34]],tA,rectR(-70,-6,166,200));
    for(let i=0;i<4;i++){ const bx=-50+i*40; P(g,`M ${bx-6} -20 L ${bx-1} ${-92-i*14} L ${bx+6} -20 Z`,tB); } return g; }
  for(let i=0;i<8;i++){ const bx=-70+i*20, h=rr(120,200), lean=rr(-34,34); P(g,`M ${bx-9} 0 Q ${bx+lean*.3} ${-h*.6} ${bx+lean} ${-h} Q ${bx+lean*.2+6} ${-h*.5} ${bx+9} 0 Z`, i%2?tA:tB); }
  blob(g,[[-50,-6,40],[0,-22,48],[52,-6,40]],tB,rectR(-50,-6,102,200));
  return g;
}

/* ---- зброя ---- */
// рушниця (26): приклад у (0,0), ствол угору; L — довжина, bay — багнет, rot — нахил
function musket(parent,x,y,s,o={}){
  const {L=150, bay=false, rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  P(g, rectD(-1.6,-L,3.2,L-30),'var(--glass)');
  if(bay) P(g,`M -1.2 ${-L} L 0 ${-L-30} L 1.4 ${-L} Z`,'var(--hL)');
  P(g,`M -5 0 L 5 0 L 5.5 -6 L 3.5 -34 L 3 ${-L+28} L -2.6 ${-L+28} L -3 -34 L -6 -8 Z`,'var(--hD)');
  P(g, rectD(-3.6,-42,7.2,8),'var(--glass)','d');
  Ld(g,'M 3 -31 q 6 2 4 8');
  for(const by of [-L+40,-L+72]) P(g, rectD(-3.4,by,6.8,3.2),'var(--hXD)','d');
  return g;
}
// піраміда з трьох рушниць з багнетами (26)
function musketStack(parent,x,y,s,o={}){
  const {lw=2} = o;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(0,0,46,5),'var(--landDk)');
  const k=lw/s; musket(g,-26,0,.72,{rot:14,bay:true,lw:k}); musket(g,26,0,.72,{rot:-14,bay:true,lw:k}); musket(g,4,4,.72,{rot:-2,bay:true,lw:k});
  return g;
}
// шабля (06): (0,0) — центр гарди, клинок донизу (+y), руків'я вгору; rot — поворот
function sabre(parent,x,y,s,o={}){
  const {rot=0, lw=2.2} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=el(g,'g',{transform:'translate(-24 -2.5)'});
  P(b,'M 17 6 L 31 6 L 31 184 L 24 208 L 17 184 Z','var(--white)');
  Ld(b,'M 24 16 L 24 180');
  F(b,'M 27 12 L 30 12 L 30 182 L 27 182 Z','var(--hL)');
  P(b, rrectD(-2,-3,52,11,5),'var(--hM)');
  P(b, circleD(-2,2.5,6),'var(--hM)','d'); P(b, circleD(50,2.5,6),'var(--hM)','d');
  P(b, rrectD(17,-40,14,38,5),'var(--accent)');
  for(let yy=-34; yy<-6; yy+=7) Ld(b,`M 17 ${yy} L 31 ${yy+4}`);
  P(b, circleD(24,-46,8),'var(--hM)');
  return g;
}

/* ---- люди й коні ---- */
// бойовий солдат у кепі (21): side 'al' — союзник (темний мундир, гвинтівка з багнетом уліво), 'py' — парагваєць (червона сорочка, босий)
// walk — крок; mood grim|calm|sad; look — зсув зіниць; flag — несе прапор; item: rammer | ball | linstock | aim
function trooper(parent,x,y,s,o={}){
  const {side='al', walk=false, look=0, mood='grim', flag=false, item=null, lw=LWc, hat=null, outfit=null} = o;
  const g=G(parent,x,y,s,{},lw);
  // XX ст. (1.1.0): hat/outfit роблять фігурку сучасною — без рушниці, у взутті, одяг і убір як у person (hat без значення — зачіска 'none')
  const modern = hat!=null || outfit!=null, mh = hat||'none', fit = outfit||OUTFIT[mh]||null;
  const coat = o.coat || (modern ? COAT[mh]||COAT.none : side==='py' ? 'var(--accent)' : 'var(--hXD)'), pants = o.pants || (modern ? PANTS[mh]||PANTS.none : side==='py' ? 'var(--white)' : 'var(--hL)'),
    foot = modern ? 'var(--shoe)' : side==='py' ? 'var(--skin)' : 'var(--shoe)';
  F(g, ellD(0,0,21,4.2),'var(--landDk)');
  if(walk==='live'){   // 1.2.0: ноги як у person — їх веде libLive (g.pose.walk — сила 0..1, g.pose.pace — темп)
    for(const [cls,sx] of [['pLegL',-1],['pLegR',1]]){ const lg=el(g,'g',{class:cls}); limb(lg,`M ${sx*6} -36 L ${sx*6.5} -8`,pants,8.5); P(lg, ellD(sx*8.5,-4,8.5,4.6),foot); }
    g.dataset.px=x; }
  else if(walk){ limb(g,'M -5 -36 L -13 -8',pants,8.5); limb(g,'M 5 -36 L 12 -8',pants,8.5); P(g, ellD(-16,-4,8.5,4.6),foot); P(g, ellD(15,-4,8.5,4.6),foot); }
  else { limb(g,'M -6 -36 L -6.5 -8',pants,8.5); limb(g,'M 6 -36 L 6.5 -8',pants,8.5); P(g, ellD(-8.5,-4,8.5,4.6),foot); P(g, ellD(8.5,-4,8.5,4.6),foot); }
  if(flag){ limb(g,'M 16 -20 L 22 -186','var(--roof)',3.5);
    const bd=(y0,t)=>P(g,`M 21 ${y0} Q 40 ${y0+8} 60 ${y0} Q 80 ${y0-8} 98 ${y0} L 98 ${y0+14} Q 80 ${y0+6} 60 ${y0+14} Q 40 ${y0+22} 21 ${y0+14} Z`,t);
    bd(-184,'var(--hL)'); bd(-170,'var(--white)'); bd(-156,'var(--hL)'); P(g, circleD(60,-163,5),'var(--hM)','d'); }
  P(g,'M -15 -77 Q -20 -52 -18 -30 Q 0 -26 18 -30 Q 20 -52 15 -77 Q 0 -83 -15 -77 Z',coat);
  if(modern){ if(fit) _outfit(g,fit,coat,o); }
  else if(side==='al'){ Lm(g,'M -12 -75 L 13 -38 M 12 -75 L -13 -38'); P(g, rectD(-18.5,-41,37,6),'var(--hL)','d'); }
  else { P(g,'M -6 -79 L 0 -68 L 6 -79 Z','var(--white)','d'); P(g, rectD(-18.5,-41,37,6),'var(--white)','d'); }
  if(side==='al' && !flag && !modern){
    limb(g,'M 24 -30 L -36 -96','var(--roof)',4); P(g,'M -34 -94 L -52 -116 L -38 -98 Z','var(--white)','d');
    limb(g,'M 12.5 -73 Q 18 -58 8 -48',coat,7.5); limb(g,'M -12.5 -73 Q -20 -70 -12 -64',coat,7.5);
    P(g, circleD(8,-46,4.6),'var(--skin)'); P(g, circleD(-12,-64,4.6),'var(--skin)');
  } else if(item==='rammer'){
    limb(g,'M -30 -10 L 44 -118','var(--roof)',3.5); P(g, rrectD(36,-134,18,22,6),'var(--hXD)','d');
    for(const sx of [-1,1]) limb(g,`M ${sx*12.5} -73 Q ${sx*18} -62 ${sx>0?16:-2} -58`,coat,7.5);
    P(g, circleD(16,-58,4.6),'var(--skin)'); P(g, circleD(-2,-58,4.6),'var(--skin)');
  } else if(item==='ball'){
    for(const sx of [-1,1]) limb(g,`M ${sx*12.5} -73 Q ${sx*20} -60 ${sx*7} -52`,coat,7.5);
    P(g, circleD(0,-56,9),'var(--glass)'); P(g, circleD(-7,-52,4.6),'var(--skin)'); P(g, circleD(7,-52,4.6),'var(--skin)');
  } else if(item==='linstock'){
    limb(g,'M 22 -20 L 30 -126','var(--roof)',3); blob(g,[[32,-134,5],[36,-142,6],[33,-150,4]],'var(--white)');
    limb(g,'M 12.5 -73 Q 22 -66 24 -56',coat,7.5); limb(g,'M -12.5 -73 Q -19 -61 -19.5 -49',coat,7.5);
    P(g, circleD(24,-54,4.6),'var(--skin)'); P(g, circleD(-19.5,-45.5,4.6),'var(--skin)');
  } else if(item==='aim'){
    limb(g,'M -10 -66 L 56 -76','var(--roof)',4); F(g, rectD(54,-79,6,3),'var(--glass)');
    limb(g,'M 12.5 -73 Q 22 -70 30 -71',coat,7.5); limb(g,'M -12.5 -73 Q -6 -66 4 -68',coat,7.5);
    P(g, circleD(31,-71,4.6),'var(--skin)'); P(g, circleD(5,-68,4.6),'var(--skin)');
  } else if(flag){
    for(const sx of [-1,1]) limb(g,`M ${sx*12.5} -73 Q ${sx*19} -61 ${sx*19.5} -49`,coat,7.5);
    limb(g,'M 12.5 -73 Q 22 -62 18 -50',coat,7.5);
    P(g, circleD(-19.5,-45.5,4.6),'var(--skin)'); P(g, circleD(18,-48,4.6),'var(--skin)');
  } else {   // 1.2.0: вільні руки — g.armL / g.arm: пара груп [рукав, кисть] (порядок малювання як був), плече (±12.5,-73); долоня g.hand
    const sl=[-1,1].map(sx=>{ const a=el(g,'g'); limb(a,`M ${sx*12.5} -73 Q ${sx*19} -61 ${sx*19.5} -49`,coat,7.5); return a; });
    const hd=[-1,1].map(sx=>{ const a=el(g,'g'); if(sx>0) _handy(g, el(a,'g',{transform:'translate(19.5 -45.5)'})); P(a, circleD(sx*19.5,-45.5,4.6), mh==='pressure'&&modern?'var(--white)':'var(--skin)'); return a; });
    g.armL=[sl[0],hd[0]]; g.arm=[sl[1],hd[1]];
  }
  P(g, ellD(0,-97,17,17.5),'var(--skin)');
  _lookable(g, _mood(g,-97,mood,look), look);   // обличчя з настроєм (21); погляд можна твінити (g.pose.look)
  if(walk==='live') _walker(g);
  if(modern){ hatFn(g,mh, mh==='brim'&&o.hatTone ? {...o, brimTone:o.hatTone} : o); return g; }
  P(g,'M -13 -109 L -12 -127 Q 0 -131 12 -127 L 13 -109 Z', side==='py'?'var(--hXD)':'var(--glass)');
  F(g, rectD(-12.2,-115,24.4,4), side==='py'?'var(--white)':'var(--hD)');
  P(g, side==='py'?'M -14 -109 Q -2 -103 17 -107 L 15 -111 Z':'M 14 -109 Q 2 -103 -17 -107 L -15 -111 Z','var(--shoe)');
  P(g, circleD(0,-121,3.4), side==='py'?'var(--accent)':'var(--white)','d');
  return g;
}
// кінь (29), дивиться праворуч, копита в (0,0); rider — вершник-офіцер у кепі з плюмажем;
// g.arm — рука з шаблею, обертати навколо плеча (12.5,-128) (у дзеркалі — той самий локальний центр)
function horse(parent,x,y,s,o={}){
  const {rider=true, flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  for(const [a,c] of [[-30,-34],[30,34]]){ limb(b,`M ${a} -50 L ${c} -8`,'var(--hD)',7); P(b, rrectD(c-5,-8,10,8,2),'var(--shoe)'); }
  P(b,'M -44 -76 Q -64 -66 -62 -34 Q -54 -50 -42 -62 Z','var(--hXD)');
  P(b,'M -46 -70 Q -46 -88 -24 -88 L 22 -90 Q 40 -90 44 -74 Q 46 -56 30 -52 L -30 -52 Q -46 -54 -46 -70 Z','var(--hM)');
  P(b,'M 26 -84 Q 34 -112 50 -124 L 60 -118 Q 76 -104 82 -96 Q 84 -89 77 -87 L 70 -90 Q 60 -96 53 -100 Q 47 -84 44 -70 Z','var(--hM)');
  P(b,'M 28 -86 Q 36 -114 52 -126 L 57 -121 Q 43 -108 37 -84 Z','var(--hXD)');
  P(b,'M 51 -123 L 49 -135 L 57 -125 Z','var(--hM)');
  F(b, circleD(62,-110,2),'var(--line)'); F(b, circleD(79,-92,1.3),'var(--line)');
  Ld(b,'M 74 -100 L 60 -104 L 40 -96');
  for(const [a,c] of [[-24,-27],[36,41]]){ limb(b,`M ${a} -54 L ${c} -8`,'var(--hM)',7.5); P(b, rrectD(c-5.5,-8,11,8,2),'var(--shoe)'); }
  P(b, rrectD(-19,-92,36,24,4),'var(--hL)'); Ld(b,'M -15 -76 L 13 -76');
  if(!rider) return g;
  limb(b,'M 2 -94 Q 8 -76 8 -62','var(--hL)',8.5); P(b, ellD(11,-60,8,4.5),'var(--shoe)');
  P(b,'M -15 -132 Q -20 -107 -18 -88 Q 0 -84 18 -88 Q 20 -107 15 -132 Q 0 -138 -15 -132 Z','var(--glass)');
  P(b, rectD(-18.5,-98,37,6),'var(--hD)','d');
  for(const sx of [-1,1]) P(b, ellD(sx*15,-132,7,3.5),'var(--hL)','d');
  limb(b,'M -12.5 -128 Q -19 -116 -16 -104','var(--glass)',7.5); P(b, circleD(-15,-101,4.6),'var(--skin)');
  P(b, ellD(0,-152,17,17.5),'var(--skin)');
  for(const sx of [-1,1]) F(b, circleD(sx*6.2+2,-151,2.4),'var(--line)');
  P(b,'M -10.5 -158.5 L -3.5 -155.5 M 10.5 -158.5 L 3.5 -155.5','none');
  P(b,'M -9 -141 Q 0 -146 9 -141 Q 0 -143 -9 -141 Z','var(--hXD)');
  P(b,'M -13 -163 L -12 -181 Q 0 -185 12 -181 L 13 -163 Z','var(--hXD)');
  P(b,'M -15 -163 Q 0 -158 16 -162 L 15 -166 Z','var(--shoe)');
  P(b,'M 2 -183 Q -2 -200 8 -206 Q 6 -194 6 -183 Z','var(--white)');
  const arm=g.arm=el(b,'g');
  P(arm,'M 18 -100 L 22 -100 L 25 -56 L 23 -50 L 21 -56 Z','var(--hL)');
  P(arm,'M 14 -103 Q 20 -99 27 -102','none');
  limb(arm,'M 12.5 -128 Q 19 -116 19.5 -104','var(--glass)',7.5); P(arm, circleD(19.5,-101,4.6),'var(--skin)');
  return g;
}
// шеренга далеких солдатів одним набором шляхів (26): від x до x+w по базі y; s≥.6 — очі, s≥1 — брови, вуса, чоботи;
// rows>1 — ряди вглиб, кожен нижче на dy і більший у grow разів (як у 26: .68 → .82)
function armyRow(parent,x,y,s,o={}){
  const {w=600, rows=1, dy=38*s, grow=1.2, coat='var(--glass)', legs='var(--hL)', kepi='var(--hXD)'} = o;
  const f1=v=>Math.round(v*10)/10, out=el(parent,'g');
  for(let k=0;k<rows;k++){ const sk=s*Math.pow(grow,k), yk=y+dy*k, eyes='eyes' in o ? o.eyes : sk>.6;
    const g=el(out,'g',{},`--lw:${f1(Math.max(.9,2.4*Math.sqrt(sk)))}px`);
    const q=v=>f1(v*sk), near=sk>=1; let dR='',dB='',dL='',dC='',dH='',dK='',dX='',dE='',dBr='',dM='',dBm='',dBt='';
    for(let xx=x; xx<x+w; xx+=46*sk*rr(.95,1.15)){
      const X=f1(xx+rr(-4,4)*sk), Y=f1(yk+rr(-2,2)*sk), A=(ax,ay)=>`${f1(X+ax*sk)} ${f1(Y+ay*sk)}`;
      dR+=`M ${A(-25,-150)} h ${q(3)} v ${q(112)} h ${q(-3)} Z `;
      dB+=`M ${A(-24.6,-150)} l ${q(1.2)} ${q(-26)} l ${q(1.4)} ${q(26)} Z `;
      dL+=`M ${A(-12,-36)} h ${q(24)} l ${q(-1)} ${q(36)} h ${q(-9)} l ${q(-2)} ${q(-18)} l ${q(-2)} ${q(18)} h ${q(-9)} Z `;
      dC+=`M ${A(-16,-80)} q ${q(-5)} ${q(25)} ${q(-4)} ${q(48)} q ${q(20)} ${q(5)} ${q(40)} 0 q ${q(1)} ${q(-23)} ${q(-4)} ${q(-48)} q ${q(-16)} ${q(-6)} ${q(-32)} 0 Z `;
      dX+=`M ${A(-12,-77)} L ${A(15,-38)} `;
      dH+=circleD(X, f1(Y-98*sk), q(16))+' ';
      dK+=`M ${A(-14,-111)} l ${q(2)} ${q(-19)} q ${q(12)} ${q(-4)} ${q(24)} 0 l ${q(2)} ${q(19)} Z `;
      if(eyes) dE+=circleD(f1(X-6*sk),f1(Y-99*sk),q(2.4))+' '+circleD(f1(X+6*sk),f1(Y-99*sk),q(2.4))+' ';
      if(near){ dX+=`M ${A(12,-77)} L ${A(-15,-38)} `;
        dBr+=`M ${A(-10.5,-106.5)} L ${A(-3,-103.5)} M ${A(10.5,-106.5)} L ${A(3,-103.5)} M ${A(-4,-89.5)} L ${A(4,-89.5)} `;
        dM+=`M ${A(-8,-91.5)} Q ${A(0,-96)} ${A(8,-91.5)} Q ${A(0,-89)} ${A(-8,-91.5)} Z `;
        dBm+=`M ${A(-15.5,-111)} Q ${A(-2,-105)} ${A(17,-109)} L ${A(15,-113)} Z `;
        dBt+=`M ${A(-13,-14)} h ${q(13)} v ${q(13)} h ${q(-13)} Z M ${A(1,-14)} h ${q(13)} v ${q(13)} h ${q(-13)} Z `; }
    }
    P(g,dR,'var(--glass)'); P(g,dB,'var(--hL)'); P(g,dL,legs); if(near) P(g,dBt,'var(--shoe)'); P(g,dC,coat); Lm(g,dX); P(g,dH,'var(--skin)'); if(eyes) F(g,dE,'var(--line)');
    if(near){ P(g,dBr,'none','d'); P(g,dM,'var(--shoe)','d'); } P(g,dK,kepi); if(near) P(g,dBm,'var(--shoe)');
  }
  return out;
}

/* ---- укріплення ---- */
// фортеця Умайта (17): стіна з кладкою, бійниці з гарматами, брама, дві вежі, парапет, церква позаду; (0,0) — низ брами
// g.flag — прапор на правій вежі (гойдати rotate навколо (0,0) групи)
function fortress(parent,x,y,s,o={}){
  const {church=true, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), f=el(g,'g',{transform:'translate(-960 -640)'});
  if(church){
    P(f,'M 872 440 L 872 352 L 960 312 L 1048 352 L 1048 440 Z','var(--wall)');
    P(f,'M 862 356 L 960 306 L 1058 356 L 1052 362 L 960 316 L 868 362 Z','var(--roof)');
    P(f, circleD(960,362,16),'var(--glass)','d'); Ld(f,'M 944 362 L 976 362 M 960 346 L 960 378');
    for(const ax of [900,1020]) P(f,`M ${ax-10} 440 L ${ax-10} 400 Q ${ax} 388 ${ax+10} 400 L ${ax+10} 440 Z`,'var(--glass)','d');
    P(f, rectD(818,300,52,140),'var(--wall2)'); P(f,'M 812 300 L 844 270 L 876 300 Z','var(--roof)');
    P(f,'M 832 340 L 832 318 Q 844 306 856 318 L 856 340 Z','var(--glass)','d'); P(f, circleD(844,326,5),'var(--hM)','d');
    Ld(f,'M 844 270 L 844 252 M 837 259 L 851 259');
  }
  P(f, rectD(700,440,520,200),'var(--stone)');
  for(let r=0;r<7;r++){ const yy=440+r*28.5; if(r) Ld(f,`M 700 ${yy} L 1220 ${yy}`);
    for(let xx=700+(r%2?30:0)+60; xx<1220; xx+=62) Ld(f,`M ${xx} ${yy} L ${xx} ${yy+28.5}`); }
  for(const ex of [812,868,1052,1108]){ P(f, rrectD(ex-17,494,34,24,6),'var(--glass)'); P(f, circleD(ex,506,7),'var(--hXD)','d'); }
  P(f,'M 908 640 L 908 560 Q 908 528 960 528 Q 1012 528 1012 560 L 1012 640 Z','var(--wall2)');
  P(f,'M 922 640 L 922 566 Q 922 544 960 544 Q 998 544 998 566 L 998 640 Z','var(--roofDk)');
  Ld(f,'M 941 548 L 941 640 M 960 544 L 960 640 M 979 548 L 979 640 M 922 590 L 998 590');
  for(const tx0 of [655,1150]){
    P(f, rectD(tx0,330,115,310),'var(--wall2)');
    F(f, rectD(tx0+80,334,32,302),'var(--wall)');
    P(f, rectD(tx0-6,330,127,16),'var(--hD)');
    for(let i=0;i<3;i++) P(f, rectD(tx0+i*43,310,28,22),'var(--wall2)');
    for(const sy of [380,470,560]) P(f, rrectD(tx0+52,sy,10,34,5),'var(--glass)','d');
    for(let r=0;r<6;r++) Ld(f,`M ${tx0+12+(r%2)*40} ${360+r*46} l 30 0`);
  }
  P(f, rectD(700,432,520,20),'var(--stone)');
  for(let i=0;i<8;i++) P(f, rectD(700+i*65,414,40,20),'var(--stone)');
  const fl=g.flag=el(el(f,'g',{transform:'translate(1208 330)'}),'g');
  P(fl, rectD(-2.5,-80,5,80),'var(--hXD)'); P(fl, circleD(0,-82,5),'var(--hM)','d');
  P(fl,'M 2.5 -78 Q 30 -84 58 -76 L 58 -66 Q 30 -74 2.5 -68 Z','var(--accent)','d');
  P(fl,'M 2.5 -68 Q 30 -74 58 -66 L 58 -56 Q 30 -64 2.5 -58 Z','var(--white)','d');
  P(fl,'M 2.5 -58 Q 30 -64 58 -56 L 58 -46 Q 30 -54 2.5 -48 Z','var(--glass)','d');
  return g;
}
// дерев'яна сторожова вежа (24)
function watchTower(parent,x,y,s,o={}){
  const {lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  for(const dx of [-22,22]) limb(g,`M ${dx} 0 L ${dx*.6} -150`,'var(--hD)',6);
  Ld(g,'M -20 -20 L 15 -75 M 20 -20 L -15 -75 M -17 -80 L 15 -135 M 17 -80 L -15 -135');
  P(g, rectD(-26,-168,52,20),'var(--hM)');
  Ld(g,'M -13 -168 L -13 -148 M 0 -168 L 0 -148 M 13 -168 L 13 -148');
  P(g,'M -32 -168 L 32 -168 L 0 -202 Z','var(--roof)');
  return g;
}
// габіон — плетений кошик із землею (18)
function gabion(parent,x,y,s,o={}){
  const {lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  P(g, rrectD(-14,-34,28,34,4),'var(--hD)');
  Ld(g,'M -7 -32 L -7 -2 M 0 -32 L 0 -2 M 7 -32 L 7 -2 M -14 -17 L 14 -17');
  P(g, ellD(0,-34,14,4.5),'var(--hM)','d');
  return g;
}
// мішки з піском у два ряди (21): n мішків у нижньому ряду, крок 30
function sandbags(parent,x,y,s,o={}){
  const {n=4, lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  for(let i=0;i<n;i++){ const bx=i*30; P(g,`M ${bx-16} 0 Q ${bx-18} -16 ${bx-4} -17 L ${bx+10} -17 Q ${bx+18} -14 ${bx+16} 0 Z`,'var(--hL)'); }
  for(let i=0;i<n-1;i++){ const bx=15+i*30; P(g,`M ${bx-16} -15 Q ${bx-18} -30 ${bx-4} -31 L ${bx+10} -31 Q ${bx+18} -28 ${bx+16} -15 Z`,'var(--white)'); }
  return g;
}
// фашина — в'язка хмизу (21): лівий край у (0,0), довжина 96
function fascine(parent,x,y,s,o={}){
  const {lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  P(g, rrectD(0,-26,96,26,13),'var(--hM)');
  for(const k of [7,13,19]) Ld(g,`M 10 ${-26+k} L 86 ${-26+k}`);
  for(const k of [24,72]) P(g, rectD(k,-27,6,28),'var(--roofDk)','d');
  return g;
}

/* ---- флот ---- */
// броненосець (23): ніс праворуч, (0,0) ≈ ватерлінія; g.smoke — дим із труби
function ironclad(parent,x,y,s,o={}){
  const {flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  g.smoke=el(b,'g');
  blob(g.smoke,[[-2,-150,12],[-20,-163,16],[-46,-173,20],[-80,-180,23],[-116,-183,21],[-146,-182,15]],'var(--smoke2)');
  F(g.smoke, circleD(-48,-170,9),'var(--smoke)'); F(g.smoke, circleD(-84,-176,11),'var(--smoke)'); F(g.smoke, circleD(-118,-179,9),'var(--smoke)');
  Ld(b,'M 98 -136 L 152 -26 M 98 -136 L 14 -120 M 98 -136 L 40 -68');
  P(b, rectD(95.5,-140,5,118),'var(--hD)','d'); P(b, rectD(82,-122,32,4),'var(--hD)','d'); P(b, circleD(98,-142,4),'var(--hL)','d');
  P(b, rectD(-142,-88,4,64),'var(--hD)','d');
  P(b,'M -142 -88 L -182 -86 L -180 -62 L -142 -64 Z','var(--leafDk)');
  P(b,'M -161 -84 L -174 -75 L -161 -66 L -148 -75 Z','var(--hL)','d'); F(b, circleD(-161,-75,3.4),'var(--hD)');
  P(b, rectD(-9,-120,20,58),'var(--glass)'); F(b, rectD(-7.5,-111,17,6),'var(--ironL)'); P(b, rectD(-12,-124,26,6),'var(--ironXD)');
  P(b,'M -76 -24 L -62 -68 L 64 -68 L 78 -24 Z','var(--ironM)');
  F(b,'M -71 -28 L -59 -64 L -42 -64 L -54 -28 Z','var(--ironL)');
  Ld(b,'M -70 -36 L 74 -36');
  for(const px of [-30,4,38]){ P(b, rrectD(px-10,-62,20,16,3),'var(--ironXD)'); P(b, circleD(px,-54,4.6),'var(--ironD)','d'); }
  P(b, rectD(-68,-74,136,8),'var(--ironD)');
  P(b, rrectD(80,-44,28,20,3),'var(--ironM)'); F(b, rectD(85,-39,18,5),'var(--glass)');
  P(b,'M -154 -26 L 140 -26 L 150 -10 L 170 8 L 150 16 L -134 16 Q -158 10 -154 -26 Z','var(--ironD)');
  F(b,'M -152 -14 L 146 -14 L 151 -8 L -151 -8 Z','var(--ironXD)');
  P(b, rectD(-156,-30,298,6),'var(--ironXD)','d');
  Lm(b,'M -148 4 L 152 4');
  P(b,'M 154 12 Q 178 2 200 12 Q 180 19 152 19 Z','var(--white)','d');
  Lm(b,'M -150 13 Q -172 9 -192 13 M -142 19 Q -172 19 -198 23');
  return g;
}

/* ---- могили, карти, таблички, документи ---- */
// хрест на могилі (25)
function graveCross(parent,x,y,s,o={}){
  const {lw=1.9} = o;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(0,1,18,4.5),'var(--landDk)');
  P(g,'M -4 0 L -4 -29 L -15 -29 L -15 -36 L -4 -36 L -4 -46 L 4 -46 L 4 -36 L 15 -36 L 15 -29 L 4 -29 L 4 0 Z','var(--hD)');
  return g;
}
// аркуш мапи в дерев'яній рамці (12): центр у (0,0); компас, масштабна лінійка, кнопки по кутах;
// малюй вміст у g.content (лежить під компасом і кнопками; поле вмісту — відступ ~30 від краю рамки)
function mapSheet(parent,x,y,s,o={}){
  const {w=560, h=316, compass=true, scale=true, lw=2.2} = o;
  const g=G(parent,x,y,s,{},lw), X=w/2, Y=h/2;
  P(g, rectD(-X,-Y,w,h),'var(--roof)'); Lm(g, rectD(-X+8,-Y+8,w-16,h-16));
  P(g, rectD(-X+18,-Y+18,w-36,h-36),'var(--white)');
  g.content=el(g,'g');
  if(scale) Ld(g,`M ${-X+36} ${Y-40} L ${-X+96} ${Y-40} M ${-X+36} ${Y-44} L ${-X+36} ${Y-36} M ${-X+66} ${Y-44} L ${-X+66} ${Y-36} M ${-X+96} ${Y-44} L ${-X+96} ${Y-36}`);
  if(compass){ const cx=X-54, cy=-Y+50; P(g, circleD(cx,cy,16),'var(--white)','d'); P(g, polyD(starPts(cx,cy,15,4,4,-Math.PI/2)),'var(--hD)','d'); TX(g,cx,cy-20,'N',11); }
  for(const [px,py] of [[-X+10,-Y+8],[X-10,-Y+8],[-X+10,Y-12],[X-10,Y-12]]) P(g, circleD(px,py,6),'var(--hM)','d');
  return g;
}
// кнопка-шпилька на мапі (01): r — радіус голівки
function mapPin(parent,x,y,s,o={}){
  const {r=7, tone='var(--glass)', lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  el(g,'path',{d:ellD(r*.5,r*.8,r*.9,r*.55),class:'n'},'fill:var(--line);opacity:.18');
  P(g, circleD(0,0,r), tone);
  F(g, circleD(-r*.33,-r*.33,r*.32),'var(--white)');
  return g;
}
// маршрут на мапі: d — шлях у локальних координатах; dashed — пунктир (11), інакше суцільна лінія (12),
// готова до «малювання» (pathLength 1, анімуй strokeDashoffset 1 → 0); повертає сам path
function mapRoute(parent,x,y,s,o={}){
  const {d='M 0 0 L 100 0', dashed=true, lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  return dashed ? el(g,'path',{d, fill:'none'},'stroke:var(--accent);stroke-width:calc(var(--lw) * 1.33);stroke-dasharray:10 8;stroke-linecap:round')
                : el(g,'path',{d, fill:'none', pathLength:'1', 'stroke-dasharray':'1'},'stroke:var(--accent);stroke-width:calc(var(--lw) * 2.33);stroke-linecap:round');
}
// стрілка (22): від (0,0) праворуч на len; rot — поворот, tone — колір
function mapArrow(parent,x,y,s,o={}){
  const {len=52, rot=0, tone='var(--hXD)', lw=2.4} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  limb(g,`M 0 0 L ${len-10} 0`,tone,5); P(g,`M ${len-14} -11 L ${len+4} 0 L ${len-14} 11 Z`,tone);
  return g;
}
// стовп-покажчик (18): дошка-стрілка з назвою і планка з роком; g.letters / g.subLetters — літери для typeIn/punchIn
function signPost(parent,x,y,s,o={}){
  const {text='TUYUTI', sub='1866', lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(0,2,40,8),'var(--landDk)');
  P(g,'M -9 6 L 9 6 L 7 -150 L -7 -150 Z','var(--hD)');
  Ld(g,'M -2 -14 L -2 -52 M 3 -30 L 3 -62');
  P(g,'M -152 -238 L 142 -238 L 172 -187 L 142 -136 L -152 -136 Z','var(--white)');
  Ld(g,'M -140 -226 L 136 -226 L 158 -187 L 136 -148 L -140 -148 Z');
  if(sub){ P(g, rectD(-80,-122,160,52),'var(--hL)'); Ld(g,'M -72 -114 L 72 -114 M -72 -78 L 72 -78'); }
  for(const [nx,ny] of [[-144,-230],[-144,-144],[132,-230],[132,-144],...(sub?[[-72,-118],[72,-118],[-72,-74],[72,-74]]:[])]) F(g, circleD(nx,ny,3),'var(--glass)');
  g.letters=buildWord(g, text, {x:0, y:-186, size:68, font:'Podkova', fill:'var(--ink)', maxW:270});
  g.subLetters=sub ? buildWord(g, sub, {x:0, y:-98, size:40, font:'Golos Text', weight:800, fill:'var(--accent)', maxW:140}) : [];
  return g;
}
// вивіска з подвійною рамкою (03): центр у (0,0)
function placard(parent,x,y,s,o={}){
  const {text='FOUNDRY', size=19, w=112, lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  P(g, rrectD(-w/2,-size*.85,w,size*1.5,5),'var(--white)');
  Ld(g, rrectD(-w/2+5,-size*.85+5,w-10,size*1.5-10,3));
  TX(g,0,size*.32,text,size,{font:'Podkova'});
  return g;
}
// договір на сувої з гербовою печаткою (13): центр аркуша в (0,0);
// g.sigs — підписи (pathLength 1; strokeDashoffset 1 → 0 малює), g.seal — печатка (штампувати scale/rotation навколо 0 0)
function treaty(parent,x,y,s,o={}){
  const {title='TREATY', sub='OF THE TRIPLE ALLIANCE', names=['BRAZIL','ARGENTINA','URUGUAY'], year='1865', lw=2.4} = o;
  const g=G(parent,x,y,s,{},lw);
  P(g, rectD(-262,-182,524,364),'var(--white)');
  for(const yy of [-196, 170]){ P(g, rrectD(-284,yy,568,26,13),'var(--hD)'); Lm(g,`M -270 ${yy+8} L 270 ${yy+8}`);
    for(const xx of [-292, 292]) P(g, circleD(xx,yy+13,15),'var(--hXD)'); }
  Ld(g, rectD(-240,-160,480,322));
  TX(g,0,-106,title,48,{ls:8});
  if(sub) TX(g,0,-74,sub,20,{font:'Golos Text',fill:'var(--hXD)',ls:3});
  Ld(g,'M -196 -58 L 196 -58');
  for(let i=0;i<5;i++) Ld(g,`M -196 ${-34+i*20} L ${i===4 ? 40 : (i%2 ? 96 : 120)} ${-34+i*20}`);
  const SIG=['M -196 110 q 10 -26 20 -6 t 18 -2 q 8 -18 16 2 t 24 -8 l 14 4','M -52 112 q 6 -30 18 -10 q 10 16 20 -6 q 8 -14 18 4 t 22 -6 l 22 -2','M 100 108 q 14 -20 22 0 t 20 -4 q 10 -20 18 6 l 30 -6'];
  g.sigs=[];
  names.slice(0,3).forEach((n,i)=>{ const cx=[-150,0,150][i]; Ld(g,`M ${cx-62} 116 L ${cx+62} 116`); TX(g,cx,140,n,15,{font:'Golos Text',fill:'var(--hXD)',ls:1});
    g.sigs.push(el(g,'path',{d:SIG[i], pathLength:'1', 'stroke-dasharray':'1'},'fill:none;stroke:var(--ink);stroke-width:calc(var(--lw) * 1.42);stroke-linecap:round;stroke-linejoin:round')); });
  const sl=g.seal=el(el(g,'g',{transform:'translate(176 -2)'}),'g');
  P(sl,'M -14 38 L -30 84 L -18 77 L -9 90 L 6 44 Z','var(--accentDk)','d');
  P(sl,'M 14 38 L 30 84 L 18 77 L 9 90 L -6 44 Z','var(--accentDk)','d');
  P(sl, polyD(Array.from({length:28},(_,i)=>{ const a=i/28*Math.PI*2, r=i%2?56:61; return [Math.cos(a)*r, Math.sin(a)*r]; })),'var(--accent)');
  P(sl, circleD(0,0,45),'var(--accentDk)','d');
  Lm(sl, circleD(0,0,37));
  F(sl, polyD(starPts(-19,-8,9,3.8))+' '+polyD(starPts(0,-14,11,4.6))+' '+polyD(starPts(19,-8,9,3.8)),'var(--hL)');
  TX(sl,0,22,year,15,{font:'Golos Text',fill:'var(--hL)',ls:2});
  return g;
}

/* ---- XX століття (kit 1.1.0, відео про МіГ-25): літак, аеродром, прилад, дитина, магніт, думка ----
   Той самий інтерфейс: name(parent, x, y, s, opts) → g; flip — дзеркало; частини для анімації — поля g.*.
   Сріблястий метал = сірі тони броненосця (iron*, smoke2); нових кольорів немає. */

// ряд заклепок від (x0,y0) до (x1,y1) і зварний шов зі стібками — деталі крупного плану
function _rivets(g,x0,y0,x1,y1,n){ let d=''; for(let i=0;i<n;i++){ const t=n>1?i/(n-1):0; d+=circleD(+(x0+(x1-x0)*t).toFixed(1),+(y0+(y1-y0)*t).toFixed(1),1.2)+' '; } F(g,d,'var(--line)'); }
function _weld(g,x0,y0,x1,y1){ const L=Math.hypot(x1-x0,y1-y0), ux=(x1-x0)/L, uy=(y1-y0)/L; let d=`M ${x0} ${y0} L ${x1} ${y1}`;
  for(let t=4;t<L-2;t+=6){ const px=x0+ux*t, py=y0+uy*t; d+=` M ${(px-uy*2.6).toFixed(1)} ${(py+ux*2.6).toFixed(1)} L ${(px+uy*2.6).toFixed(1)} ${(py-ux*2.6).toFixed(1)}`; } Ld(g,d); }
// МіГ-25: view side (ніс праворуч, (0,0) — земля під серединою фюзеляжу) | top (ніс праворуч, (0,0) — центр) | front ((0,0) — земля під носом)
// number — бортовий номер на повітрозабірнику (side); shiny — уявний блискучий Foxbat (білий, іскри g.sparks, «хижі» повітрозабірники);
// gear:false — без шасі й тіні (у польоті); canopyOpen, chute, flame, tire:'burst' — стартовий стан; rivets, welds — деталі крупного плану
// g.wingL g.wingR (знімні) · g.canopy (side: крутити навколо (90,-90)) · g.chute · g.flame · g.engines · g.intakes · g.gear · g.noseTire / g.noseTireBurst · g.sparks
function mig25(parent,x,y,s,o={}){
  const {view='side', flip=false, number='31', shiny=false, gear=true, pilot=true, stars=true, canopyOpen=false, chute=false, flame=false, tire='ok', rivets=false, welds=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  const body=shiny?'var(--white)':'var(--smoke2)', dk=shiny?'var(--hL)':'var(--ironL)', cone=shiny?'var(--ironL)':'var(--ironD)', noz=shiny?'var(--ironD)':'var(--ironXD)';
  const hide=(grp,on)=>{ if(!on) grp.setAttribute('style','opacity:0'); return grp; };
  const star=(p,cx,cy,r)=>{ if(stars) P(p, polyD(starPts(cx,cy,r,r*.42)),'var(--accent)','d'); };
  const spark=(cx,cy,r)=>P(g.sparks, polyD(starPts(cx,cy,r,r*.26,4)),'var(--white)','d');
  if(view==='top'){
    g.chute=hide(el(b,'g'),chute);
    Ld(g.chute,'M -330 -52 L -206 0 L -330 52 M -350 0 L -206 0');
    P(g.chute,'M -330 -54 Q -398 0 -330 54 Q -347 0 -330 -54 Z','var(--white)'); Ld(g.chute,'M -363 -18 Q -350 -17 -338 -18 M -363 18 Q -350 17 -338 18');
    g.flame=hide(el(b,'g'),flame);
    for(const cy of [-21,21]){ P(g.flame,`M -210 ${cy-13} Q -266 ${cy-15} -318 ${cy} Q -266 ${cy+15} -210 ${cy+13} Z`,'var(--flame)');
      P(g.flame,`M -210 ${cy-7} Q -248 ${cy-8} -280 ${cy} Q -248 ${cy+8} -210 ${cy+7} Z`,'var(--flameLt)','d'); }
    for(const k of [-1,1]) P(b,`M -128 ${k*40} L -188 ${k*100} L -224 ${k*100} L -200 ${k*40} Z`,dk);
    for(const k of [-1,1]){ const w=el(b,'g'); if(k<0) g.wingL=w; else g.wingR=w;
      P(w,`M 62 ${k*40} L -36 ${k*152} L -96 ${k*152} L -84 ${k*40} Z`,body);
      Ld(w,`M -52 ${k*146} L -74 ${k*46}`); star(w,-22,k*96,13);
      if(rivets){ _rivets(w,52,k*46,-36,k*144,13); _rivets(w,-88,k*144,-80,k*48,11); }
      if(welds) _weld(w,6,k*96,-78,k*96); }
    g.engines=el(b,'g');
    for(const cy of [-21,21]){ P(g.engines, rrectD(-218,cy-16,28,32,5),noz); Lm(g.engines,`M -210 ${cy-12} L -210 ${cy+12}`); }
    P(b,'M 218 0 Q 182 -13 132 -16 L 106 -18 L 98 -42 L -196 -42 L -200 0 L -196 42 L 98 42 L 106 18 L 132 16 Q 182 13 218 0 Z',body);
    P(b,'M 218 0 Q 200 -6.5 176 -10.5 L 176 10.5 Q 200 6.5 218 0 Z',cone); Ld(b,'M 218 0 L 242 0');
    g.intakes=el(b,'g');
    for(const k of [-1,1]){ P(g.intakes,`M 106 ${k*18} L 98 ${k*42} L 84 ${k*42} L 92 ${k*18} Z`,'var(--glass)'); Ld(g.intakes,`M 84 ${k*42} L 70 ${k*18} L 92 ${k*18}`); }
    Ld(b,'M 96 0 L -196 0 M 70 -18 L -190 -18 M 70 18 L -190 18');
    for(const k of [-1,1]) P(b, rrectD(-178,k*34-3.5,82,7,3.5),dk);
    g.canopy=el(b,'g'); P(g.canopy, ellD(128,0,27,10.5),'var(--glass)'); Lm(g.canopy,'M 118 -9.5 L 118 9.5'); F(g.canopy,'M 132 -6 L 146 -4 L 148 -1 L 132 -2.5 Z','var(--hXD)');
    if(rivets){ _rivets(b,90,-36,-186,-36,24); _rivets(b,90,36,-186,36,24); _rivets(b,168,-9,168,9,5); }
    if(welds){ for(const wx of [40,-40,-120]) _weld(b,wx,-41,wx,41); }
    g.gear=el(b,'g'); g.noseTire=el(g.gear,'g'); g.noseTireBurst=el(g.gear,'g');
    g.sparks=el(b,'g'); if(shiny){ spark(226,-16,13); spark(-30,-160,11); spark(-206,60,10); spark(60,58,8); }
    return g;
  }
  if(view==='front'){
    if(gear) F(b, ellD(0,0,150,6),'var(--landDk)');
    g.chute=el(b,'g'); g.flame=el(b,'g'); g.engines=el(b,'g');   // ззаду, спереду не видно
    for(const k of [-1,1]) P(b,`M ${k*58} -60 L ${k*128} -55 L ${k*128} -50.5 L ${k*58} -53.5 Z`,dk);
    for(const k of [-1,1]){ P(b,`M ${k*34} -88 L ${k*47} -152 L ${k*54} -152 L ${k*47} -88 Z`,body); }
    for(const k of [-1,1]){ const w=el(b,'g'); if(k<0) g.wingL=w; else g.wingR=w;
      P(w,`M ${k*56} -79 L ${k*198} -66 L ${k*198} -60.5 L ${k*56} -66 Z`,body);
      if(rivets) _rivets(w,k*64,-73.5,k*190,-63,12);
      if(welds) _weld(w,k*120,-72.4,k*120,-64.2); }
    g.gear=el(b,'g'); g.noseTire=el(g.gear,'g'); g.noseTireBurst=el(g.gear,'g');
    if(gear){
      for(const k of [-1,1]){ P(g.gear, rectD(k*44-2.2,-48,4.4,28),dk,'d'); P(g.gear, rrectD(k*44-5.5,-25,11,25,4),'var(--glass)'); }
      P(g.gear, rectD(-2,-48,4,30),dk,'d');
      P(g.noseTire, rrectD(-4.8,-21,9.6,21,4),'var(--glass)');
      P(g.noseTireBurst,'M -11 0 Q -13 -9 -5 -10 L 5 -10 Q 13 -9 11 0 Z','var(--glass)'); P(g.noseTireBurst,'M -11 -4 L -19 -10 L -13 -1 Z M 11 -4 L 19 -10 L 13 -1 Z','var(--glass)','d');
      hide(tire==='burst'?g.noseTire:g.noseTireBurst,false);
    }
    g.canopy=el(b,'g'); P(g.canopy,'M -13 -86 Q -13 -109 0 -109 Q 13 -109 13 -86 Z','var(--glass)'); Lm(g.canopy,'M 0 -108 L 0 -92');
    g.intakes=el(b,'g');
    for(const k of [-1,1]){ P(g.intakes, rrectD(k>0?20:-62,-91,42,47,4),body); P(g.intakes, rrectD(k>0?29:-57,-86.5,28,37,3),'var(--glass)');
      F(g.intakes, rectD(k>0?31:-55,-84.5,24,7),'var(--hXD)');
      if(shiny){ P(g.intakes,`M ${k*26} -93 L ${k*64} -103`,'none'); P(g.intakes,`M ${k*30} -50.5 l ${k*4.5} -7 l ${k*4.5} 7 l ${k*4.5} -7 l ${k*4.5} 7 l ${k*4.5} -7 l ${k*4.5} 7 Z`,'var(--white)','d'); }
      if(rivets){ _rivets(g.intakes,k*24,-88,k*24,-48,7); _rivets(g.intakes,k*59,-88,k*59,-48,7); } }
    P(b, circleD(0,-68,24),body); P(b, circleD(0,-68,13.5),cone); F(b, circleD(0,-68,2.2),'var(--line)');
    if(rivets) for(let i=0;i<10;i++){ const a=i/10*Math.PI*2; F(b, circleD(+(Math.cos(a)*19).toFixed(1),+(-68+Math.sin(a)*19).toFixed(1),1.2),'var(--line)'); }
    if(welds) _weld(b,-22,-58,22,-58);
    g.sparks=el(b,'g'); if(shiny){ spark(-60,-160,12); spark(204,-76,10); spark(-150,-88,8); }
    return g;
  }
  // side
  if(gear) F(b, ellD(4,0,206,6),'var(--landDk)');
  g.chute=hide(el(b,'g'),chute);
  Ld(g.chute,'M -324 -150 L -198 -92 L -324 -42 M -344 -96 L -198 -92');
  P(g.chute,'M -324 -152 Q -398 -96 -324 -40 Q -342 -96 -324 -152 Z','var(--white)'); Ld(g.chute,'M -359 -114 Q -346 -113 -334 -114 M -359 -78 Q -346 -79 -334 -78');
  g.flame=hide(el(b,'g'),flame);
  P(g.flame,'M -204 -85 Q -266 -88 -322 -70 Q -266 -52 -204 -55 Z','var(--flame)'); P(g.flame,'M -204 -79 Q -246 -80 -282 -70 Q -246 -60 -204 -61 Z','var(--flameLt)','d');
  g.wingL=el(b,'g'); P(g.wingL,'M 46 -82 L -62 -78 L -92 -72 L -58 -69 L 34 -72 Z',dk);                       // дальнє крило — за фюзеляжем
  P(b,'M -48 -91 L -134 -152 L -174 -152 L -144 -91 Z',dk);                                                 // дальній кіль
  g.gear=el(b,'g'); g.noseTire=el(g.gear,'g'); g.noseTireBurst=el(g.gear,'g');
  if(gear){
    P(g.gear, rectD(-38.5,-50,5,30),dk,'d'); P(g.gear, circleD(-36,-13,13),'var(--glass)'); P(g.gear, circleD(-36,-13,5),'var(--hM)','d');
    P(g.gear, rectD(116,-52,4,36),dk,'d');
    P(g.noseTire, circleD(118,-10,10),'var(--glass)'); P(g.noseTire, circleD(118,-10,3.8),'var(--hM)','d');
    P(g.noseTireBurst,'M 105 0 Q 103 -9 111 -10 L 125 -10 Q 133 -9 131 0 Z','var(--glass)'); P(g.noseTireBurst,'M 105 -4 L 96 -10 L 103 -1 Z M 131 -4 L 140 -10 L 133 -1 Z','var(--glass)','d');
    P(g.noseTireBurst, circleD(118,-9,3.8),'var(--hM)','d');
    hide(tire==='burst'?g.noseTire:g.noseTireBurst,false);
  }
  g.engines=el(b,'g'); P(g.engines, rrectD(-206,-87,36,33,5),noz); Lm(g.engines,'M -198 -83 L -198 -58 M -190 -84 L -190 -57');
  if(pilot){ P(b, circleD(120,-94,9),'var(--white)'); F(b, circleD(123,-97,2),'var(--accent)'); }      // шолом пілота під ліхтарем
  P(b,'M 218 -72 Q 180 -84 138 -88 L 60 -92 L -172 -90 L -178 -52 L 96 -48 Q 150 -52 186 -62 Q 206 -66 218 -72 Z',body);
  P(b,'M 218 -72 Q 199 -78 179 -82 L 186 -62 Q 206 -66 218 -72 Z',cone); Ld(b,'M 218 -72 L 243 -73');
  g.canopy=el(b,'g',canopyOpen?{transform:'rotate(-38 90 -90)'}:{});
  P(g.canopy,'M 90 -90.5 Q 100 -111 124 -109 Q 143 -105 153 -86 Z','var(--glass)'); Lm(g.canopy,'M 131 -106 L 133 -88.5');
  F(g.canopy,'M 100 -97 L 108 -105 L 116 -105 L 104 -94 Z','var(--hXD)');
  Ld(b,'M 14 -68 L -174 -68 M -110 -89 L -112 -53');
  P(b,'M -110 -49 L -150 -34 L -174 -34 L -160 -50 Z',dk);                                                  // підфюзеляжний гребінь
  g.intakes=el(b,'g');
  P(g.intakes,'M 110 -90 L 98 -47 L 12 -47 L 12 -90 Z',body); F(g.intakes,'M 13.5 -55 L 99 -55 L 97.2 -48.5 L 13.5 -48.5 Z',dk);
  P(g.intakes,'M 110 -90 L 98 -47 L 86 -47 L 98 -90 Z','var(--glass)');
  if(shiny){ P(g.intakes,'M 84 -99 L 116 -88','none'); P(g.intakes,'M 100.5 -56 l -5 -3 l 6.6 -3 l -5 -3 l 6.6 -3 l -5 -3 l 6.6 -3 l -5 -3 l 6.6 -3 L 108.6 -80 Z','var(--white)','d'); }
  if(number){ const tg=el(g.intakes,'g',{transform:`translate(50 0)${flip?' scale(-1 1)':''}`}); TX(tg,0,-62,number,25,{font:'Golos Text',fill:'var(--accent)'}); }
  P(b,'M -116 -65 L -194 -59 L -216 -53 L -186 -50.5 L -120 -56 Z',body);                                    // стабілізатор
  g.wingR=el(b,'g'); P(g.wingR,'M 36 -76 L -74 -71 L -106 -64.5 L -70 -61.5 L 24 -65 Z',body); Ld(g.wingR,'M -62 -70 L -76 -63');
  P(b,'M -64 -91 L -150 -152 L -190 -152 L -160 -91 Z',body); Ld(b,'M -176 -150 L -150 -93'); star(b,-140,-121,12);   // ближній кіль
  if(rivets){ _rivets(b,170,-80.5,62,-88.5,12); _rivets(b,-4,-87,-168,-86,18); _rivets(b,-4,-52.5,-170,-55.5,18); _rivets(g.intakes,18,-86,18,-58,6); _rivets(g.intakes,24,-86,92,-86,9);
    _rivets(b,-74,-95,-148,-147,9); _rivets(b,-156,-97,-184,-147,7); _rivets(g.wingR,26,-72,-70,-68,11); }
  if(welds){ _weld(b,150,-85.5,156,-55); _weld(b,-30,-89.5,-30,-50); _weld(b,-86,-89.5,-88,-51.5); _weld(b,-96,-112,-172,-112); }
  g.sparks=el(b,'g'); if(shiny){ spark(228,-92,13); spark(-196,-164,11); spark(120,-120,9); spark(-40,-40,8); }
  return g;
}

/* ---- аеродром ---- */
// злітна смуга, вид збоку-згори, як street: (0,0) — лівий верхній кут полотна; w — довжина, h — ширина полотна; техніку ставити на y + h/2;
// marks — осьова лінія (g.marks); end: 'left' | 'right' | 'both' — торець із «зеброю» порога
function runway(parent,x,y,s,o={}){
  const {w=1400, h=72, marks=true, end=null, tone='var(--stone)', lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  P(g, rectD(0,h,w,9),'var(--ironL)'); P(g, rectD(0,0,w,h),tone);
  for(let jx=170; jx<w-40; jx+=220) Ld(g,`M ${jx} 2 L ${jx} ${h-2}`);
  g.marks=el(g,'g');
  if(marks){ const L=end==='left'||end==='both', R=end==='right'||end==='both';
    for(let mx=(L?120:24); mx<w-(R?170:70); mx+=110) F(g.marks, rrectD(mx,h/2-3,58,6,3),'var(--white)');
    for(const ex of [...(L?[26]:[]), ...(R?[w-26-58]:[])]) for(let i=0;i<5;i++) F(g.marks, rectD(ex,9+i*(h-18-6)/4,58,6),'var(--white)'); }
  return g;
}
// радіомачта з розтяжками (антена в кінці смуги): основа в (0,0), h — висота; g.mast — уся мачта (валити навколо (0,0)), g.light — вогник
function radioMast(parent,x,y,s,o={}){
  const {h=300, wires=true, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), n=6, hw=t=>10-6.5*t;
  F(g, ellD(0,1,30,5),'var(--landDk)');
  const m=g.mast=el(g,'g');
  if(wires){ const a=h*.36; Ld(m,`M 0 ${-h*.74} L ${-a} 0 M 0 ${-h*.74} L ${a} 0 M 0 ${-h*.42} L ${-a} 0 M 0 ${-h*.42} L ${a} 0`);
    for(const ax of [-a,a]) P(m, rectD(ax-4.5,-5,9,8),'var(--hD)','d'); }
  P(m,`M ${-hw(0)} 0 L ${-hw(1)} ${-h} L ${hw(1)} ${-h} L ${hw(0)} 0 Z`,'var(--white)');
  for(let i=0;i<n;i+=2){ const a=i/n, c=(i+1)/n; F(m,`M ${-hw(a)+1.5} ${-h*a} L ${-hw(c)+1.5} ${-h*c} L ${hw(c)-1.5} ${-h*c} L ${hw(a)-1.5} ${-h*a} Z`,'var(--accent)'); }
  let d=''; for(let i=0;i<n;i++){ const a=i/n, c=(i+1)/n; d+=`M ${-hw(a)} ${-h*a} L ${hw(c)} ${-h*c} M ${hw(a)} ${-h*a} L ${-hw(c)} ${-h*c} M ${-hw(c)} ${-h*c} L ${hw(c)} ${-h*c} `; }
  Ld(m,d); P(m,`M ${-hw(0)} 0 L ${-hw(1)} ${-h} L ${hw(1)} ${-h} L ${hw(0)} 0 Z`,'none');
  P(m, rectD(-14,-7,28,7),'var(--stone)');
  Ld(m,`M 0 ${-h} L 0 ${-h-40} M -9 ${-h-14} L 9 ${-h-14} M -6 ${-h-26} L 6 ${-h-26}`);
  g.light=el(m,'g'); P(g.light, circleD(0,-h-42,5),'var(--accent)','d');
  return g;
}
// диспетчерська вежа: основа в (0,0); g.beacon — маячок на даху
function controlTower(parent,x,y,s,o={}){
  const {lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(0,1,56,7),'var(--landDk)');
  P(g,'M -30 0 L -24 -192 L 24 -192 L 30 0 Z','var(--wall)'); F(g,'M 12 -190.5 L 22.6 -190.5 L 28.4 -1.5 L 15 -1.5 Z','var(--wall2)');
  for(const wy of [-150,-104]) P(g, rrectD(-9,wy,10,22,3),'var(--glass)','d');
  P(g, rectD(-12,-38,20,38),'var(--hXD)'); Lm(g,'M -2 -34 L -2 -3');
  P(g,'M -44 -196 L -57 -252 L 57 -252 L 44 -196 Z','var(--glass)');
  F(g,'M -40 -214 L -32 -246 L -22 -246 L -31 -214 Z','var(--hXD)');
  Lm(g,'M -18 -199 L -23 -249 M 18 -199 L 23 -249');
  P(g, rectD(-54,-200,108,9),'var(--hD)');
  Ld(g,'M -54 -214 L 54 -214'); for(let rx=-54; rx<=54; rx+=18) Ld(g,`M ${rx} -200 L ${rx} -214`);
  P(g, rectD(-64,-262,128,11),'var(--roof)'); P(g,'M -42 -262 L -32 -276 L 32 -276 L 42 -262 Z','var(--roofDk)');
  Ld(g,'M 16 -276 L 16 -316 M 9 -304 L 23 -304 M 11 -294 L 21 -294');
  g.beacon=el(g,'g'); P(g.beacon, circleD(-14,-282,6.5),'var(--accent)','d');
  return g;
}
// ангар з арковим дахом, вид спереду: середина воріт у (0,0); w × hh; open — ворота розсунуті; g.doorL, g.doorR — стулки (зсувати по x)
function hangar(parent,x,y,s,o={}){
  const {w=420, hh=190, open=false, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), top=(px,W2,H2)=>-H2*.5-H2*.5*Math.sqrt(Math.max(0,1-(px/W2)*(px/W2)));
  const arch=(W2,H2)=>{ const a=[[-W2,0]]; for(let i=0;i<=28;i++){ const px=-W2+2*W2*i/28; a.push([px,top(px,W2,H2)]); } a.push([W2,0]); return polyD(a); };
  F(g, ellD(0,1,w*.58,8),'var(--landDk)');
  P(g, arch(w/2+10,hh+10),'var(--roof)'); P(g, arch(w/2-4,hh-6),'var(--wall2)');
  const dw=w*.62, dh=hh*.62;
  for(let rx=-w/2+18; rx<w/2-6; rx+=22) if(Math.abs(rx)>dw/2+6) Ld(g,`M ${rx} -3 L ${rx} ${(top(rx,w/2-4,hh-6)+5).toFixed(1)}`);
  P(g, circleD(0,-hh*.8,11),'var(--glass)','d'); Lm(g,`M -8 ${-hh*.8} L 8 ${-hh*.8}`);
  P(g, rectD(-dw/2-7,-dh-8,dw+14,8),'var(--hD)');
  P(g, rectD(-dw/2,-dh,dw,dh),'var(--glass)');
  for(const k of [-1,1]){ const d=el(g,'g'), off=open?k*dw*.4:0, x0=(k<0?-dw/2:0)+off; if(k<0) g.doorL=d; else g.doorR=d;
    P(d, rectD(x0,-dh,dw/2,dh),'var(--hM)'); for(let rx=x0+18; rx<x0+dw/2-4; rx+=18) Ld(d,`M ${rx} ${-dh+3} L ${rx} -3`);
    P(d, rectD(x0+(k<0?dw/2-10:4),-dh*.5-9,6,18),'var(--hXD)','d'); }
  return g;
}
// вітровказ («панчоха»): основа щогли в (0,0); dir 1 — дме праворуч, -1 — ліворуч; g.sock — конус (гойдати навколо (0,-150))
function windsock(parent,x,y,s,o={}){
  const {dir=1, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), n=5, N=10;
  F(g, ellD(0,1,18,4),'var(--landDk)');
  limb(g,'M 0 0 L 0 -156','var(--hD)',4.5);
  const c=g.sock=el(g,'g'), ed=k=>{ const a=[]; for(let i=0;i<=N;i++){ const t=i/N; a.push([dir*(4+t*92), -150+t*t*14+k*(14-8.5*t)]); } return a; };
  const tp=ed(-1), bt=ed(1);
  P(c, polyD([...tp,...bt.slice().reverse()]),'var(--white)');
  for(let j=0;j<n;j+=2){ const i0=j*2, i1=j*2+2; F(c, polyD([...tp.slice(i0,i1+1),...bt.slice(i0,i1+1).reverse()]),'var(--accent)'); }
  P(c, polyD([...tp,...bt.slice().reverse()]),'none');
  P(g, ellD(dir*4,-150,3.5,14),'var(--hL)','d');
  return g;
}

/* ---- прилад, магніт, думка ---- */
// круглий прилад (Mach, паливо, g): центр у (0,0), r — радіус шкали; шкала 270° від min (ліворуч унизу) до max (праворуч унизу),
// ticks — кількість великих поділок із цифрами, redFrom — початок червоної зони; g.needle дивиться на min:
// T(g.needle, {rotation: g.deg(значення), svgOrigin: '0 0'}, at); g.deg(v) — кут у градусах для значення v
function gauge(parent,x,y,s,o={}){
  const {min=0, max=3, ticks=6, label='MACH', redFrom=null, r=64, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), rad=v=>(135+270*(Math.min(max,Math.max(min,v))-min)/(max-min))*Math.PI/180, f1=v=>Math.round(v*10)/10;
  const pt=(v,q)=>`${f1(Math.cos(rad(v))*q)} ${f1(Math.sin(rad(v))*q)}`;
  g.deg=v=>270*(Math.min(max,Math.max(min,v))-min)/(max-min);
  P(g, circleD(0,0,r+9),'var(--glass)'); P(g, circleD(0,0,r),'var(--white)');
  if(redFrom!=null) el(g,'path',{d:`M ${pt(redFrom,r*.84)} A ${f1(r*.84)} ${f1(r*.84)} 0 ${g.deg(max)-g.deg(redFrom)>180?1:0} 1 ${pt(max,r*.84)}`, fill:'none'},`stroke:var(--accent);stroke-width:${f1(r*.11)}px`);
  g.needle=el(g,'g');   // під цифрами, щоб стрілка на спокої не закривала поділку
  P(el(g.needle,'g',{transform:'rotate(135)'}),`M ${f1(-r*.2)} ${f1(-r*.055)} L ${f1(r*.8)} 0 L ${f1(-r*.2)} ${f1(r*.055)} Z`,'var(--accent)','d');
  let dM='', dm='';
  for(let i=0;i<=ticks;i++){ const v=min+(max-min)*i/ticks; dM+=`M ${pt(v,r*.74)} L ${pt(v,r*.92)} `;
    if(i<ticks){ const v2=min+(max-min)*(i+.5)/ticks; dm+=`M ${pt(v2,r*.82)} L ${pt(v2,r*.92)} `; }
    TX(g, f1(Math.cos(rad(v))*r*.55), f1(Math.sin(rad(v))*r*.55+r*.07), String(f1(v)), r*.2, {font:'Golos Text'}); }
  P(g,dM,'none'); Ld(g,dm);
  if(label) TX(g,0,r*.76,label,r*.16,{font:'Golos Text',fill:'var(--hXD)',ls:1});
  P(g, circleD(0,0,r*.1),'var(--glass)');
  return g;
}
// підковоподібний магніт: центр у (0,0), полюси донизу; rot — поворот
function magnet(parent,x,y,s,o={}){
  const {rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  P(g,'M -36 34 L -36 -4 A 36 36 0 0 1 36 -4 L 36 34 L 14 34 L 14 -4 A 14 14 0 0 0 -14 -4 L -14 34 Z','var(--accent)');
  Lm(g,'M -29 6 L -29 -4 A 29 29 0 0 1 -8 -31.5');
  for(const sx of [-36,14]) P(g, rectD(sx,16,22,18),'var(--smoke2)');
  return g;
}
// хмарка-думка: центр у (0,0), w × h; tail: 'left' | 'right' | null — хвостик із кружечків униз (g.tail); вміст малюй у g.content (центр 0,0)
function thoughtBubble(parent,x,y,s,o={}){
  const {w=280, h=170, tail='left', lw=3} = o;
  const g=G(parent,x,y,s,{},lw), c=[], n=11, K=[1,.82,1.06,.9,1.1,.86,1,.92,1.08,.84,.98];
  for(let i=0;i<n;i++){ const a=i/n*Math.PI*2-.5; c.push([Math.cos(a)*w*.36, Math.sin(a)*h*.3, h*.25*K[i]]); }
  blob(g,c,'var(--white)', ellD(0,0,w*.4,h*.36));
  Ld(g,`M ${-w*.3} ${-h*.36} q ${w*.05} ${-h*.08} ${w*.11} ${-h*.02}`);
  g.tail=el(g,'g');
  if(tail){ const k=tail==='right'?1:-1; [[.3,.66,.085],[.41,.83,.058],[.48,.95,.036]].forEach(([tx,ty,tr])=>P(g.tail, circleD(k*w*tx,h*ty,h*tr),'var(--white)')); }
  g.content=el(g,'g');
  return g;
}
// дитина (≈ 3 роки): ноги в (0,0), зріст ≈ 92 — та сама голова, короткий тулуб; пальтечко coat, шапка з помпоном hat;
// toy:'plane' — дерев'яний літачок у піднятій руці (g.toy); g.arm — рука з іграшкою (махати навколо плеча (10.5,-43)); mood calm | sad
function child(parent,x,y,s,o={}){
  const {toy='plane', coat='var(--hM)', hat='var(--accent)', mood='calm', walk=false, look=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(0,0,17,3.6),'var(--landDk)');
  for(const sx of [-1,1]){ const lg = walk ? el(g,'g',{class:sx<0?'pLegL':'pLegR','data-hip':-20}) : g;   // 1.2.0: walk — ноги веде libLive навколо (0,-20)
    limb(lg,`M ${sx*5} -20 L ${sx*5.5} -7`,'var(--glass)',7.5); P(lg, ellD(sx*7.5,-3.6,7.5,4.2),'var(--shoe)'); }
  if(walk){ g.dataset.px=x; _walker(g,10); }
  P(g,'M -12 -46 Q -18 -30 -17 -15 Q 0 -11 17 -15 Q 18 -30 12 -46 Q 0 -51 -12 -46 Z',coat);
  Ld(g,'M 0 -47 L 0 -13.5'); F(g, circleD(-4,-36,1.7),'var(--hXD)'); F(g, circleD(-4,-26,1.7),'var(--hXD)');
  limb(g,'M -10.5 -43 Q -16.5 -35 -17 -27',coat,6.8); P(g, circleD(-17,-23.5,4.2),'var(--skin)');
  const arm=g.arm=el(g,'g'); g.toy=el(arm,'g');
  if(toy==='plane'){ limb(arm,'M 10.5 -43 Q 20 -43 26 -51',coat,6.8);
    const t=el(g.toy,'g',{transform:'translate(33 -63) rotate(-16)'});
    P(t,'M -16 -4 L -23 -15 L -14 -15 L -9 -5 Z','var(--wood)'); P(t, rrectD(-20,-5.5,40,11,5.5),'var(--wood)');
    P(t, rrectD(-9,-1.5,20,6,3),'var(--woodLt)','d'); P(t, circleD(19.5,0,2.8),'var(--accent)','d'); Ld(t,'M 22.6 -8 L 22.6 8');
    _handy(g, el(arm,'g',{transform:'translate(27.5 -54.5)'})); P(arm, circleD(27.5,-54.5,4.2),'var(--skin)'); }
  else { limb(arm,'M 10.5 -43 Q 16.5 -35 17 -27',coat,6.8); _handy(g, el(arm,'g',{transform:'translate(17 -23.5)'})); P(arm, circleD(17,-23.5,4.2),'var(--skin)'); }
  P(g, ellD(0,-64,16.5,17),'var(--skin)');
  { const ey=face(g,-64,mood==='sad'); _lookable(g,ey,0); if(look) g.pose.look=look; }
  P(g,'M -17.5 -67 Q -19.5 -88 0 -88 Q 19.5 -88 17.5 -67 Q 0 -75 -17.5 -67 Z',hat);
  P(g,'M -17.8 -66.5 Q 0 -74.5 17.8 -66.5 L 17.6 -71.5 Q 0 -79.5 -17.6 -71.5 Z','var(--white)','d');
  P(g, circleD(0,-90,4.8),'var(--white)','d');
  return g;
}


/* ---- kit 1.2.0 (відео про МіГ-25, хвилі 2+): бирка, інші літаки, кокарди й прапори, радар, календар, порт, електроніка, реквізит, декорації ----
   Той самий інтерфейс: name(parent, x, y, s, opts) → g; flip — дзеркало; частини для анімації — поля g.*.
   Числові вміння лежать у g.pose (look, walk, pace, drop, open) і твіняться окремо від самого предмета: T(g.pose, {drop: 60, duration: 1}, at). Нових кольорів немає. */

// кокарда (розпізнавальний знак) на літак: центр у (0,0), r — радіус; mark: su (червона зірка) | us (зірка в колі з білими смугами) | jp (хіномару) | il (зірка Давида) | iq (трикутник)
function roundel(parent,x,y,s,o={}){
  const {mark='su', r=12, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  if(mark==='us'){ P(g, rrectD(-r*2.05,-r*.34,r*4.1,r*.68,r*.12),'var(--white)','d'); P(g, circleD(0,0,r),'var(--glass)','d'); F(g, polyD(starPts(0,0,r*.84,r*.35)),'var(--white)'); }
  else if(mark==='jp'){ P(g, circleD(0,0,r),'var(--white)','d'); F(g, circleD(0,0,r*.72),'var(--accent)'); }
  else if(mark==='il'){ P(g, circleD(0,0,r),'var(--white)','d'); const q=r*.74, t=a0=>polyD([0,1,2].map(i=>[Math.cos(a0+i*2.0944)*q, Math.sin(a0+i*2.0944)*q]));
    el(g,'path',{d:t(-Math.PI/2)+' '+t(Math.PI/2), fill:'none'},'stroke:var(--glass);stroke-width:calc(var(--lw) * .7);stroke-linejoin:round'); }
  else if(mark==='iq'){ P(g, polyD([[0,-r],[r*.94,r*.66],[-r*.94,r*.66]]),'var(--leafDk)','d'); F(g, polyD([[0,-r*.48],[r*.48,r*.38],[-r*.48,r*.38]]),'var(--white)'); F(g, circleD(0,r*.06,r*.17),'var(--accent)'); }
  else if(mark==='kp'){ P(g, circleD(0,0,r),'var(--accent)','d'); F(g, circleD(0,0,r*.84),'var(--glass)'); F(g, circleD(0,0,r*.6),'var(--white)'); F(g, polyD(starPts(0,0,r*.56,r*.23)),'var(--accent)'); }   // 1.8.0: ВПС КНДР
  else P(g, polyD(starPts(0,0,r,r*.42)),'var(--accent)','d');
  return g;
}
// плаский прапорець (на карту, стіл, корму, табличку): лівий верхній кут у (0,0), w × h; stripes — як у flagPole (FLAG_*), емблема підставляється сама
function flagTile(parent,x,y,s,o={}){
  const {stripes=FLAG_SU, w=60, h=40, lw=3} = o;
  const emblem = 'emblem' in o ? o.emblem : _flagEmblemOf(stripes);
  const g=G(parent,x,y,s,{},lw), n=stripes.length;
  for(let j=0;j<n;j++) F(g, rectD(0,h*j/n,w,h/n+(j<n-1?.5:0)), stripes[j]);
  _flagEmblem(g, emblem, {ex:w/2, ey:h/2, k:h/90, x0:0, y0:0, dir:1, ch:h, w, yo:()=>0});
  P(g, rectD(0,0,w,h),'none');
  return g;
}

// манільська бирка речдоку на мотузці (еталон — «TO: THE WEST» у сцені 01): (0,0) — центр отвору, бирка праворуч (96×52);
// label — дрібний рядок згори ('EXHIBIT A'), front — великий напис лиця, back — напис звороту (вирок, червоним); довгі написи самі стають у два рядки;
// side:'back' — одразу зворотом; g.flip — уся бирка (scaleX навколо svgOrigin '40 0'), g.front / g.back — сторони, g.rope — петля мотузки (path; свою мотузку пиши в його d);
// g.turn(at, d=.3) — перевернути на другий бік (ставить твіни сам, повертає {mid, end})
function fileTag(parent,x,y,s,o={}){
  const {label='EXHIBIT A', front='', back='', side='front', rope=true, lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  g.rope=Ld(g, rope ? 'M -1.5 -4 Q -10 -24 -3 -40 Q 7 -24 1.5 -4 M -3 -40 L -6 -56' : 'M 0 0');
  const fl=g.flip=el(g,'g'), shape=polyD([[-4,-26],[96,-26],[96,26],[-4,26],[-16,14],[-16,-14]]);
  const lines=t=>{ t=String(t); if(t.length<=10 || !t.includes(' ')) return [t];
    let best=-1; for(let i=0;i<t.length;i++) if(t[i]===' ' && (best<0 || Math.abs(i-t.length/2)<Math.abs(best-t.length/2))) best=i;
    return [t.slice(0,best), t.slice(best+1)]; };
  const fit=(t,max)=>+Math.max(7,Math.min(max, 78/(Math.max(1,t.length)*.65))).toFixed(1);
  const mk=(tone,small,big,fill)=>{ const q=el(fl,'g'); P(q,shape,tone); P(q, circleD(0,0,9),'var(--boardDk)','d'); F(q, circleD(0,0,5.5),'var(--paper)');
    const B=big?lines(big):[], rows=[...(small?[[small,1]]:[]), ...B.map(t=>[t,0])], n=rows.length;
    const Y = n===1 ? [5.5] : n===2 ? (small ? [-8,16] : [-3,15]) : [-13,2.5,17.5], MAX = n===1 ? 17 : n===2 ? (small ? 15 : 14) : 12.5;
    rows.forEach(([t,sm],i)=>TX(q,54,Y[i],t, sm ? fit(t, n===3 ? 9.5 : 11) : fit(t,MAX), {font:'Golos Text', fill: sm ? 'var(--ink)' : fill, weight:700}));
    return q; };
  g.front=mk('var(--board)', label, front, 'var(--ink)');
  g.back=mk('var(--boardLt)', back ? '' : label, back || front, 'var(--accent)');
  g.side=side==='back'?'back':'front';
  (g.side==='back'?g.front:g.back).setAttribute('style','opacity:0');
  g.turn=(at,d=.3)=>{ const from=g.side==='back'?g.back:g.front, to=g.side==='back'?g.front:g.back; g.side=g.side==='back'?'front':'back';
    T(fl,{scaleX:0,duration:d/2,ease:'power1.in',svgOrigin:'40 0'},at);
    T(from,{opacity:0,duration:.01,data:'leg'},at+d/2); T(to,{opacity:1,duration:.01,data:'leg'},at+d/2);
    T(fl,{scaleX:1,duration:d/2,ease:'power1.out',svgOrigin:'40 0',data:'leg'},at+d/2+.01);
    return {mid:at+d/2, end:at+d+.01}; };
  return g;
}

/* ---- інші літаки (сімʼя mig25: ті самі сірі, контур, ліхтар, шасі) ---- */
// type: f15 | f4 | fa18 (винищувачі, довжина ≈ 420, як МіГ) | b70 (≈ 730) | b727 (≈ 660) | c5 (≈ 770) — великі зменшені до ≈ 1,7 довжини винищувача, не в масштабі;
// view: side (ніс праворуч, (0,0) — земля під серединою) | top (ніс праворуч, (0,0) — центр); marks: us | jp | il | iq | su | false (типово us, b727 — jp);
// gear:false — у польоті (без шасі й тіні); flame — форсаж; tone — свій колір корпусу.
// g.flame (opacity 0, доки не flame) · g.gear · g.marks · g.engines (сопла; у b70 top — шість) · c5 side: g.nose — відкидний ніс (rotation −62 навколо svgOrigin '300 -150'), g.hold — темний отвір за ним
const _JET = {
  f15: {body:'var(--hL)', dk:'var(--smoke2)', cone:'var(--ironL)', mk:'us'},
  f4:  {body:'var(--stone)', dk:'var(--smoke)', cone:'var(--glass)', mk:'us'},
  fa18:{body:'var(--ironL)', dk:'var(--ironM)', cone:'var(--ironD)', mk:'us'},
  b70: {body:'var(--white)', dk:'var(--hL)', cone:'var(--ironD)', mk:'us'},
  b727:{body:'var(--white)', dk:'var(--hL)', cone:'var(--hL)', mk:'jp'},
  c5:  {body:'var(--smoke2)', dk:'var(--ironL)', cone:'var(--ironD)', mk:'us'},
  b52: {body:'var(--smoke2)', dk:'var(--ironM)', cone:'var(--ironD)', mk:'us'},      // 1.3.0
  f104:{body:'var(--smoke2)', dk:'var(--ironL)', cone:'var(--ironD)', mk:'us'},
  bizjet:{body:'var(--white)', dk:'var(--hL)', cone:'var(--hL)', mk:false},
  f86: {body:'var(--hL)', dk:'var(--smoke2)', cone:'var(--ironL)', mk:'us'},       // 1.8.0
};
const _JTOP = {   // верхня половина контуру (y ≤ 0), далі дзеркалиться: fus — фюзеляж, wing — крило, stab — стабілізатор, noz — сопла [x, cy, w, h], can — ліхтар [cx, rx, ry], fin — кілі [x, cy, довжина], mk — знак на крилі [x, y, r]
  f15: {fus:[[214,0],[192,-6],[152,-12],[106,-16],[98,-38],[-152,-38],[-196,-28],[-200,0]], wing:[[44,-38],[-62,-140],[-106,-140],[-96,-38]], stab:[[-146,-36],[-204,-90],[-232,-90],[-204,-28]],
        noz:[[-222,16,28,26]], can:[128,27,10.5], fin:[[-172,31,66]], mk:[-52,-92,13], lines:'M 96 0 L -196 0 M 70 -18 L -190 -18 M 70 18 L -190 18', intake:[106,98,84,92,18,38]},
  f4:  {fus:[[212,0],[188,-7],[150,-13],[112,-16],[92,-30],[-112,-30],[-150,-15],[-202,-8],[-202,0]], wing:[[62,-30],[-52,-130],[-98,-130],[-102,-30]], stab:[[-150,-13],[-208,-70],[-232,-70],[-198,-8]],
        noz:[[-152,19,34,20]], can:[114,38,9.5], fin:[[-196,0,84]], mk:[-44,-84,12], lines:'M 96 0 L -112 0', intake:[98,92,80,86,15,30], frames:[104,128]},
  fa18:{fus:[[206,0],[182,-6],[142,-10],[110,-12],[62,-21],[22,-34],[-150,-34],[-190,-25],[-194,0]], wing:[[12,-34],[-40,-126],[-86,-126],[-92,-34]], stab:[[-140,-32],[-192,-86],[-218,-86],[-196,-25]],
        noz:[[-214,13,26,22]], can:[112,28,9.5], fin:[[-130,27,56]], mk:[-48,-84,11], lines:'M 80 0 L -190 0', tips:[-126]},
  b70: {fus:[[352,0],[322,-7],[280,-12],[236,-14],[70,-16],[-344,-16],[-344,0]], wing:[[84,-14],[-330,-174],[-352,-174],[-352,-14]], stab:[[258,-12],[232,-54],[210,-54],[218,-12]],
        noz:[[-376,8,26,14],[-376,24,26,14],[-376,40,26,14]], can:[270,13,6], fin:[[-338,34,96]], mk:[-200,-76,16], lines:'M -70 -50 L -350 -50 M -70 50 L -350 50 M -70 -50 L -70 50 M 230 0 L -344 0'},
  b727:{fus:[[324,0],[304,-13],[272,-21],[238,-24],[-232,-24],[-300,-15],[-334,-5],[-334,0]], wing:[[66,-24],[-62,-196],[-98,-196],[-84,-24]], stab:[[-292,-5],[-346,-78],[-370,-78],[-342,-5]],
        noz:[], can:[296,10,9], fin:[[-330,0,110]], mk:[-52,-110,15], lines:'M 240 0 L -220 0', pods:[[-298,36,78,20]]},
  c5:  {fus:[[382,0],[366,-26],[332,-44],[292,-50],[-204,-50],[-322,-30],[-388,-10],[-388,0]], wing:[[134,-50],[-14,-336],[-66,-336],[-48,-50]], stab:[[-332,-9],[-386,-124],[-416,-124],[-388,-9]],
        noz:[], can:[330,12,20], fin:[[-390,0,116]], mk:[6,-190,20], lines:'M 290 0 L -204 0', pods:[[70,-150,66,24],[30,-228,66,24]]},
  f86: {fus:[[188,0],[180,-12],[154,-19],[104,-21],[-110,-19],[-162,-13],[-184,-9],[-184,0]], wing:[[46,-21],[-44,-150],[-76,-150],[-54,-21]], stab:[[-140,-13],[-184,-64],[-204,-64],[-188,-10]],   // 1.8.0
        noz:[[-196,0,14,16]], can:[110,26,10], fin:[[-182,0,74]], mk:[-36,-98,11], lines:'M 96 0 L -170 0'},
};
function aircraft(parent,x,y,s,o={}){
  const {type='f15', view='side', flip=false, gear=true, flame=false, tone=null, number='', lw=LWc} = o;
  const J=_JET[type]||_JET.f15, mk='marks' in o ? o.marks : J.mk;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  const body=tone||J.body, dk=J.dk, cone=J.cone, noz='var(--ironXD)';
  const hide=(grp,on)=>{ if(!on) grp.setAttribute('style','opacity:0'); return grp; };
  const mark=(cx,cy,r,m=mk)=>{ if(m) roundel(g.marks,cx,cy,1,{mark:m,r,lw:lw/s}); };
  const fl=(nx,cy,L=110,h=15)=>{ P(g.flame,`M ${nx} ${cy-h} Q ${nx-L*.52} ${cy-h-2} ${nx-L} ${cy} Q ${nx-L*.52} ${cy+h+2} ${nx} ${cy+h} Z`,'var(--flame)');
    P(g.flame,`M ${nx} ${cy-h*.55} Q ${nx-L*.36} ${cy-h*.6} ${nx-L*.66} ${cy} Q ${nx-L*.36} ${cy+h*.6} ${nx} ${cy+h*.55} Z`,'var(--flameLt)','d'); };
  const wh=(cx,r=12,top=-52)=>{ P(g.gear, rectD(cx-2.2,top,4.4,-top-r*1.6),dk,'d'); P(g.gear, circleD(cx,-r-.8,r),'var(--glass)'); P(g.gear, circleD(cx,-r-.8,r*.38),'var(--hM)','d'); };
  const canopy=(d,frames,glint)=>{ g.canopy=el(b,'g'); P(g.canopy,d,'var(--glass)'); Lm(g.canopy,frames); F(g.canopy,glint,'var(--hXD)'); };
  // 1.3.0: номер на кілі (b70 side) — текст не дзеркалиться разом із літаком
  const finNo=(p,cx,cy,size)=>{ if(number==='' || number==null) return; const tg=el(p,'g',{transform:`translate(${cx} ${cy})${flip?' scale(-1 1)':''}`}); TX(tg,0,size*.36,String(number),size,{font:'Golos Text',fill:'var(--ink)'}); };
  if(type==='b52' || type==='f104' || type==='bizjet') return _jet13(g,b,o,{type,view,flip,gear,flame,s,lw,J,mk,body,dk,cone,noz,hide,mark,fl,wh,canopy});
  if(type==='sr71' || type==='a12') return _sr71(g,b,o,{type,view,flip,gear,flame,s,lw,J,mk,body,dk,cone,noz,hide,mark,wh,finNo});   // 1.6.0
  if(type==='u2') return _u2(g,b,o,{view,flip,gear,flame,s,lw,mk,body,dk,hide,mark,fl});                                              // 1.7.0
  if(type==='mig17' || type==='f102') return _jet19(g,b,o,{type,view,flip,gear,flame,s,lw,J,mk,body,dk,cone,noz,hide,mark,fl,wh});   // 1.9.0
  if(type==='m21') return _m21(g,b,o,{type,view,flip,gear,flame,s,lw,J,mk,body,dk,cone,noz,hide,mark,wh,finNo});                     // 1.16.0
  if(type==='c130') return _c130(g,b,o,{view,flip,gear,s,lw,mk,body,dk,mark});                                                        // 1.16.0
  if(type==='f11f') return _f11f(g,b,o,{view,flip,gear,flame,s,lw,mk,body,dk,cone,mark,wh});                                       // 1.17.0
  if(type==='b70' && view==='front') return _b70Front(g,b,o,{gear,s,lw,body,dk,cone,noz,hide});
  if(view==='top'){
    const T0=_JTOP[type]||_JTOP.f15, sym=a=>polyD([...a, ...a.slice().reverse().map(([px,py])=>[px,-py])]), side=(a,k)=>polyD(a.map(([px,py])=>[px,k*py]));
    g.flame=hide(el(b,'g'),flame); g.gear=el(b,'g');
    for(const [nx,cy,nw,nh] of T0.noz) for(const k of [-1,1]) fl(nx+4,k*cy,type==='b70'?92:104,nh*.5);
    for(const k of [-1,1]) P(b, side(T0.stab,k), type==='b727'||type==='c5'||type==='b70' ? body : dk);
    if(T0.pods) for(const [px,py,pw,ph] of T0.pods) for(const k of [-1,1]){ P(b, rrectD(px,k*py-ph/2,pw,ph,ph*.45),body); P(b, rrectD(px+pw-7,k*py-ph/2+2,6,ph-4,2.5),'var(--glass)','d'); P(b, rrectD(px-7,k*py-ph*.32,9,ph*.64,2.5),noz,'d'); }
    const tipParts=[];
    for(const k of [-1,1]){ const wp=P(b, side(T0.wing,k), body); const [a,c,d2,e]=T0.wing; const wl=Ld(b,`M ${(c[0]+d2[0])/2+10} ${k*(c[1]+6)} L ${e[0]+12} ${k*(e[1]-8)}`);
      if(T0.tips) P(b, rrectD(T0.wing[2][0]-8,k*T0.tips[0]-3,62,6,3),dk,'d');
      if(type==='b70') tipParts.push(_b70TopTip(g,b,k,wp,wl,body)); }
    g.engines=el(b,'g');
    for(const [nx,cy,nw,nh] of T0.noz) for(const k of [-1,1]){ P(g.engines, rrectD(nx,k*cy-nh/2,nw,nh,Math.min(5,nh*.3)),noz); Lm(g.engines,`M ${nx+7} ${k*cy-nh/2+3} L ${nx+7} ${k*cy+nh/2-3}`); }
    P(b, sym(T0.fus), body);
    P(b, polyD([T0.fus[0],T0.fus[1],[T0.fus[1][0],-T0.fus[1][1]]]), cone);
    if(T0.intake){ const [a,c,d2,e,y0,y1]=T0.intake; for(const k of [-1,1]) P(b,`M ${a} ${k*y0} L ${c} ${k*y1} L ${d2} ${k*y1} L ${e} ${k*y0} Z`,'var(--glass)'); }
    Ld(b,T0.lines);
    if(type==='b727'){ F(b, rectD(-226,-3,460,6),'var(--accent)'); }
    if(type==='c5') F(b, sym([[330,0],[300,-16],[-200,-16],[-320,-8],[-360,0]]),'var(--white)');
    for(const [fx,fy,fL] of T0.fin) for(const k of (fy?[-1,1]:[1])){
      if(type==='b70'){ const fg=el(b,'g'); if(k<0) g.finL=fg; else g.finR=fg; P(fg, rrectD(fx,k*fy-3,fL,6,3),dk); }
      else P(b, rrectD(fx,k*fy-3,fL,6,3),dk); }
    { const [cx,rx,ry]=T0.can; g.canopy=el(b,'g'); P(g.canopy, ellD(cx,0,rx,ry),'var(--glass)');
      if(rx>20){ Lm(g.canopy,(T0.frames||[cx-rx*.36]).map(fx=>`M ${fx} ${-ry+1} L ${fx} ${ry-1}`).join(' ')); F(g.canopy,`M ${cx+4} ${-ry*.58} L ${cx+rx*.62} ${-ry*.36} L ${cx+rx*.7} ${-ry*.08} L ${cx+4} ${-ry*.24} Z`,'var(--hXD)'); } }
    g.marks=el(b,'g'); { const [mx,my,mr]=T0.mk; mark(mx,my,mr); mark(mx,-my,mr); }
    if(type==='b70') _tipsPose(g,o,th=>tipParts.forEach(f=>f(th)));
    return g;
  }
  // side
  g.flame=hide(el(b,'g'),flame); g.gear=el(b,'g');
  if(type==='f4'){
    if(gear) F(b, ellD(0,0,198,6),'var(--landDk)');
    fl(-146,-57,96,9);
    b.appendChild(g.gear); if(gear){ wh(-18,13,-50); wh(122,10,-52); }
    g.engines=el(b,'g'); P(g.engines, rrectD(-154,-68,32,22,4),noz); Lm(g.engines,'M -146 -64 L -146 -50');
    P(b,'M 212 -64 Q 190 -78 158 -84 L 124 -92 L 40 -93 L -40 -88 L -150 -84 L -202 -80 L -202 -73 L -130 -67 L -124 -50 L 60 -47 Q 150 -50 188 -58 Q 204 -60 212 -64 Z',body);
    P(b,'M 212 -64 Q 194 -75 170 -81 L 176 -55.5 Q 198 -59 212 -64 Z',cone);
    canopy('M 70 -93 Q 86 -111 118 -109 Q 146 -104 158 -84 L 124 -92 Z','M 98 -109 L 99 -93 M 127 -107 L 129 -91','M 78 -98 L 86 -106 L 93 -106 L 83 -96 Z');
    Ld(b,'M 10 -70 L -128 -70 M -60 -87 L -62 -50');
    P(b,'M 80 -87 L 74 -56 L 24 -56 L 24 -87 Z',body); P(b,'M 80 -87 L 74 -56 L 64 -56 L 70 -87 Z','var(--glass)');
    P(b,'M -146 -80 L -214 -64 L -234 -54 L -206 -54 L -150 -71 Z',body);
    P(b,'M 44 -63 L -62 -57 L -96 -49 L -62 -46.5 L 30 -52 Z',body); Ld(b,'M -54 -56 L -70 -48');
    P(b,'M -108 -85 L -172 -152 L -202 -152 L -196 -80 Z',body); Ld(b,'M -190 -150 L -180 -83');
    g.marks=el(b,'g'); mark(48,-72,9); if(mk && mk!=='us') mark(-178,-126,9);
    return g;
  }
  if(type==='fa18'){
    if(gear) F(b, ellD(0,0,186,6),'var(--landDk)');
    fl(-196,-70,100,11);
    P(b,'M -64 -88 L -90 -150 L -122 -150 L -112 -87 Z',dk);
    b.appendChild(g.gear); if(gear){ wh(-26,12,-54); wh(106,10,-54); }
    g.engines=el(b,'g'); P(g.engines, rrectD(-200,-83,32,26,5),noz); Lm(g.engines,'M -192 -79 L -192 -61');
    P(b,'M 204 -68 Q 180 -78 150 -82 L 120 -90 L 70 -92 L -60 -90 L -164 -85 L -170 -58 L 60 -52 Q 140 -54 178 -61 Q 196 -64 204 -68 Z',body);
    P(b,'M 204 -68 Q 190 -74 172 -78.5 L 176 -61.5 Q 194 -64.5 204 -68 Z',cone);
    canopy('M 74 -92 Q 90 -114 120 -111 Q 143 -106 152 -84 L 120 -90 Z','M 112 -110 L 114 -90.5','M 84 -99 L 92 -107 L 100 -107 L 89 -96.5 Z');
    Ld(b,'M 116 -80 L 20 -75 M -80 -89 L -82 -57');
    P(b,'M 42 -73 L 36 -52.5 L -6 -53.5 L -6 -73 Z',body); P(b,'M 42 -73 L 36 -52.5 L 28 -52.7 L 34 -73 Z','var(--glass)');
    P(b,'M -122 -70 L -190 -64 L -212 -57 L -184 -55 L -126 -61 Z',body);
    P(b,'M 16 -76 L -68 -72 L -92 -66 L -64 -64 L 6 -67 Z',body); P(b, rrectD(-110,-68.5,50,4.6,2.3),dk,'d');
    P(b,'M -52 -89 L -80 -154 L -112 -154 L -100 -88 Z',body); Ld(b,'M -100 -152 L -90 -90');
    g.marks=el(b,'g'); mark(66,-74,8); if(mk && mk!=='us') mark(-88,-128,8);
    return g;
  }
  if(type==='b70'){
    if(gear) F(b, ellD(0,0,336,7),'var(--landDk)');
    fl(-356,-69,128,14);
    g.tipL=el(b,'g'); b.insertBefore(g.tipL, b.firstChild);                                          // дальній кінчик — за полумʼям і корпусом
    g.finL=el(b,'g'); P(g.finL,'M -238 -98 L -300 -166 L -342 -166 L -322 -98 Z',dk);
    b.appendChild(g.gear); if(gear){ wh(-66,12,-54); P(g.gear, rectD(-241,-54,6,30),dk,'d'); for(const cx of [-252,-224]){ P(g.gear, circleD(cx,-13.8,13),'var(--glass)'); P(g.gear, circleD(cx,-13.8,5),'var(--hM)','d'); } }
    g.engines=el(b,'g'); P(g.engines, rrectD(-364,-85,30,32,5),noz); Lm(g.engines,'M -356 -81 L -356 -57 M -348 -82 L -348 -56');
    P(b,'M 8 -84 L -36 -52 L -346 -52 L -346 -86 Z',body); F(b,'M -34.5 -59.5 L -344.5 -59.5 L -344.5 -53.5 L -43 -53.5 Z',dk);
    P(b,'M 8 -84 L -36 -52 L -52 -52 L -8 -84 Z','var(--glass)');
    P(b,'M 352 -90 Q 330 -99 300 -103 Q 276 -113 250 -111 L 150 -105 L -20 -100 L -342 -98 L -342 -84 L 60 -82 L 220 -80 Q 300 -80 352 -90 Z',body);
    P(b,'M 352 -90 Q 336 -96.5 318 -100.5 L 322 -84 Q 340 -85.5 352 -90 Z',cone); Ld(b,'M 352 -90 L 378 -91');
    g.canopy=el(b,'g'); P(g.canopy,'M 262 -110 L 296 -103.4 L 287 -98.5 L 258 -101.5 Z','var(--glass)','d');
    Ld(b,'M 240 -92 L -20 -91');
    P(b,'M 254 -99 L 200 -95.5 L 184 -91 L 206 -90 L 248 -92.5 Z',body);
    P(b,'M 72 -97 L -250 -91 L -346 -78 L -302 -76 L 40 -88 Z',body); Ld(b,'M -236 -90 L -292 -78');
    g.tipR=el(b,'g');
    g.finR=el(b,'g'); P(g.finR,'M -214 -99 L -280 -170 L -324 -170 L -300 -98 Z',body); Ld(g.finR,'M -310 -168 L -290 -100'); finNo(g.finR,-270,-130,30);
    g.marks=el(b,'g'); mark(116,-91,7); if(mk && mk!=='us') mark(-280,-140,11);
    const tipF=_b70SideTip(g.tipL,'var(--hD)',-12,-2), tipN=_b70SideTip(g.tipR,'var(--hM)',0,0);   // нижній бік опущеного кінчика — у тіні
    _tipsPose(g,o,th=>{ tipF(th); tipN(th); });
    return g;
  }
  if(type==='b727'){
    if(gear) F(b, ellD(0,0,304,7),'var(--landDk)');
    b.appendChild(g.gear); if(gear){ wh(238,10,-64); P(g.gear, rectD(-43,-64,6,42),dk,'d'); for(const cx of [-53,-29]){ P(g.gear, circleD(cx,-12.8,12),'var(--glass)'); P(g.gear, circleD(cx,-12.8,4.6),'var(--hM)','d'); } }
    P(b,'M -212 -110 L -288 -198 L -328 -198 L -296 -106 Z',body);
    P(b,'M -188 -111 Q -194 -131 -222 -131 L -264 -131 L -244 -110 Z',body); P(b,'M -188 -111 Q -194 -131 -222 -131 L -232 -131 Q -206 -129 -201 -111 Z','var(--glass)');
    P(b,'M 324 -84 Q 314 -102 284 -109 Q 262 -113 240 -113 L -236 -113 Q -296 -108 -332 -97 L -332 -91 Q -290 -72 -226 -64 L 250 -62 Q 302 -64 324 -84 Z',body);
    F(b,'M 322.4 -82.5 Q 301 -65.4 250 -63.5 L -226 -65.5 Q -282 -72.6 -322 -88 Z',dk);
    F(b,'M 318 -92 L -322 -92 L -326 -89.5 L -318 -87 L 320 -87 Z','var(--accent)');
    P(b,'M 324 -84 Q 314 -102 284 -109 Q 262 -113 240 -113 L -236 -113 Q -296 -108 -332 -97 L -332 -91 Q -290 -72 -226 -64 L 250 -62 Q 302 -64 324 -84 Z','none');
    { let d=''; for(let wx=-176; wx<=236; wx+=14.5) d+=rrectD(+wx.toFixed(1),-104,7,6.5,2)+' '; F(b,d,'var(--glass)'); }
    g.canopy=el(b,'g'); P(g.canopy,'M 284 -108.4 L 307 -98 L 297 -95.6 L 279 -101.5 Z','var(--glass)','d');
    Ld(b,'M 258 -106 L 258 -89 M 266 -106 L 266 -89 M 258 -106 L 266 -106');
    g.engines=el(b,'g'); P(g.engines, rrectD(-304,-101,14,16,3),noz,'d'); P(g.engines, rrectD(-296,-105,80,24,11),body); P(g.engines, ellD(-218,-93,4.5,10.5),'var(--glass)','d'); Ld(g.engines,'M -262 -105 L -262 -81');
    P(b,'M 52 -71 L -70 -63 L -118 -56 L -84 -53.5 L 22 -60 Z',dk); Ld(b,'M -62 -62 L -80 -55');
    P(b,'M -272 -199 L -352 -203 L -368 -197 L -342 -193.5 L -290 -191.5 Z',body);
    g.marks=el(b,'g'); mark(-276,-152,13);
    return g;
  }
  if(type==='c5'){
    if(gear) F(b, ellD(0,0,366,8),'var(--landDk)');
    P(b,'M -268 -148 L -342 -240 L -388 -240 L -368 -128 Z',body);
    b.appendChild(g.gear); if(gear){ P(g.gear, rectD(226,-44,5,24),dk,'d'); for(const cx of [220,240]){ P(g.gear, circleD(cx,-11.8,11),'var(--glass)'); P(g.gear, circleD(cx,-11.8,4.2),'var(--hM)','d'); }
      for(let i=0;i<4;i++){ const cx=-82+i*36; P(g.gear, circleD(cx,-12.8,12),'var(--glass)'); P(g.gear, circleD(cx,-12.8,4.6),'var(--hM)','d'); } }
    g.hold=el(b,'g'); P(g.hold, rectD(276,-147,26,105),'var(--glass)'); Lm(g.hold,'M 282 -60 L 296 -60 M 282 -72 L 296 -72');
    const hull='M 300 -150 L -210 -150 Q -312 -146 -390 -128 L -390 -119 Q -312 -76 -232 -44 L 296 -40 Z';
    P(b,hull,body); F(b,'M 298.6 -148.5 L -210 -148.5 Q -311 -144.5 -388.5 -127 L -388.5 -121.5 Q -330 -108 -200 -104 L 297 -100 Z','var(--white)'); P(b,hull,'none');
    F(b,'M 262 -144 L 293 -144 L 293 -136 L 266 -136 Z','var(--glass)'); Ld(b,'M 120 -100 L 120 -46 M 150 -100 L 150 -46 M 120 -100 L 150 -100');
    if(gear) P(b,'M 84 -47 Q 72 -29 30 -27 L -84 -27 Q -118 -31 -122 -47 Z',dk);
    else P(b,'M 84 -47 Q 72 -33 30 -31 L -84 -31 Q -118 -35 -122 -47 Z',dk);
    g.engines=el(b,'g');
    for(const ex of [58,-30]){ P(g.engines, rectD(ex+22,-140,9,14),dk,'d'); P(g.engines, rrectD(ex-9,-125,13,17,3),noz,'d'); P(g.engines, rrectD(ex,-130,68,26,12),body); P(g.engines, ellD(ex+64,-117,4.6,11.5),'var(--glass)','d'); Ld(g.engines,`M ${ex+26} -130 L ${ex+26} -104`); }
    P(b,'M 124 -153 L -52 -148 L -116 -136 L -68 -133 L 98 -141.5 Z',dk); Ld(b,'M -44 -147 L -66 -135');
    P(b,'M -326 -241 L -418 -245 L -434 -239 L -406 -235.5 L -346 -233 Z',body);
    g.nose=el(b,'g'); const vis='M 300 -150 Q 352 -147 378 -112 Q 390 -90 374 -66 Q 352 -42 296 -40 Z';
    P(g.nose,vis,body); F(g.nose,'M 300.6 -148.4 Q 351 -145.6 376.6 -112.4 Q 380.4 -106.6 382 -100 L 298.6 -100 Z','var(--white)'); P(g.nose,vis,'none');
    P(g.nose,'M 384.5 -92 Q 386 -80 379.5 -70 Q 372 -80 373 -92 Q 376 -99 384.5 -92 Z',cone,'d');
    g.marks=el(b,'g'); mark(200,-76,12); if(mk && mk!=='us') mark(-340,-190,14);
    return g;
  }
  if(type==='f86'){   // 1.8.0: F-86 Sabre, ≈ 370 (у масштабі з mig15 ≈ 330): круглий повітрозабірник у носі, краплеподібний ліхтар, стріловидні крило й кіль, стабілізатор низько на хвості
    if(gear) F(b, ellD(0,0,186,6),'var(--landDk)');
    fl(-190,-75,104,10);
    P(b,'M 44 -63 L -54 -61 L -94 -55.5 L -70 -53 L 34 -57 Z',dk);                                  // дальнє крило
    P(b,'M -138 -84 L -190 -86 L -204 -82 L -186 -79 L -140 -79 Z',dk);                             // дальній стабілізатор
    b.appendChild(g.gear); if(gear){ wh(-14,12,-52); wh(132,9,-54); }
    g.engines=el(b,'g'); P(g.engines, rrectD(-194,-82,18,14,4),noz); Lm(g.engines,'M -187 -79 L -187 -71');
    const hull='M 184 -86 Q 166 -94 136 -96 L 40 -97 Q -60 -95 -130 -89 L -180 -83 L -180 -68 L -120 -60 Q -40 -50 30 -50 L 110 -50 Q 156 -52 178 -60 Z';
    P(b,hull,body);
    P(b, ellD(181,-73,6,13.5),body); P(b, ellD(183,-73,3.8,10.5),'var(--glass)');                       // круглий повітрозабірник у носі
    F(b,'M 148 -93.4 L 176 -90 L 173 -88 L 148 -91 Z',cone);                                         // протиблікова смуга перед ліхтарем
    F(b, rectD(152,-80,9,2.6)+' '+rectD(150,-75,9,2.6)+' '+rectD(148,-70,9,2.6),'var(--glass)');   // гармати
    canopy('M 66 -96 Q 76 -119 104 -120 Q 130 -119 148 -95 Z','M 126 -116 L 132 -96','M 80 -103 L 90 -113 L 99 -113 L 86 -100 Z');
    Ld(b,'M 34 -76 L -170 -78 M -88 -95 L -90 -56');
    Ld(b,'M -100 -82 L -126 -80 L -126 -67');                                                       // гальмівний щиток
    P(b,'M 42 -58 L -60 -54 L -104 -46 L -78 -43.5 L 30 -50 Z',body); Ld(b,'M -54 -53 L -72 -45.5 M 30 -56 L -50 -52');
    P(b,'M -96 -92 L -152 -160 L -176 -160 L -178 -84 Z',body); Ld(b,'M -165 -156 L -167 -88');
    P(b,'M -132 -79 L -196 -76 L -216 -70 L -190 -68 L -136 -72 Z',body);
    finNo(b,-142,-102,16);
    g.marks=el(b,'g'); mark(-50,-74,9); if(mk && mk!=='us') mark(-152,-130,9);
    return g;
  }
  // f15 (типово)
  if(gear) F(b, ellD(0,0,200,6),'var(--landDk)');
  fl(-204,-71,112,13);
  P(b,'M 40 -80 L -64 -77 L -92 -72 L -60 -70 L 30 -72 Z',dk);
  P(b,'M -96 -88 L -132 -156 L -166 -156 L -150 -88 Z',dk);
  b.appendChild(g.gear); if(gear){ wh(-30,13,-52); wh(114,10,-52); }
  g.engines=el(b,'g'); P(g.engines, rrectD(-208,-86,36,30,5),noz); Lm(g.engines,'M -200 -82 L -200 -60 M -192 -83 L -192 -59');
  P(b,'M 212 -68 Q 186 -80 152 -84 L 128 -90 L 60 -92 L -168 -88 L -176 -56 L 90 -50 Q 150 -52 184 -60 Q 202 -63 212 -68 Z',body);
  P(b,'M 212 -68 Q 196 -75 176 -79.5 L 181 -60.5 Q 200 -63 212 -68 Z',cone);
  canopy('M 72 -92 Q 92 -118 128 -113 Q 152 -107 162 -84 L 128 -90 Z','M 120 -113 L 122 -90.5','M 86 -100 L 96 -110 L 106 -110 L 92 -97 Z');
  Ld(b,'M 20 -70 L -172 -70 M -100 -88 L -102 -54');
  P(b,'M 104 -88 L 92 -50 L 30 -50 L 30 -88 Z',body); F(b,'M 31.5 -58 L 93 -58 L 91 -51.5 L 31.5 -51.5 Z',dk);
  P(b,'M 104 -88 L 92 -50 L 80 -50 L 92 -88 Z','var(--glass)');
  P(b,'M -118 -68 L -196 -62 L -220 -55 L -190 -53 L -122 -59 Z',body);
  P(b,'M 30 -78 L -78 -73 L -108 -66 L -74 -63.5 L 18 -67 Z',body); Ld(b,'M -66 -72 L -80 -65');
  P(b,'M -80 -89 L -118 -160 L -154 -160 L -138 -89 Z',body); Ld(b,'M -142 -158 L -128 -91');
  g.marks=el(b,'g'); mark(58,-71,9); if(mk && mk!=='us') mark(-124,-130,10);
  return g;
}

/* ---- kit 1.3.0 (відео про B-70): кінчики крил b70, вигляд спереду, b52, f104, bizjet ---- */
// кут кінчиків b70 живе в g.pose.tips (градуси 0..90): T(j.pose, {tips: 65, duration: 1.2}, at); g.tipXY('R'|'L') → [x,y] кінця кінчика в координатах шару літака.
// Поки кут 0, зайвого в малюнку немає навіть прихованого (сцени на kit 1.2.0 малюються піксель у піксель): частини кінчиків зʼявляються з першим ненульовим кутом.
function _tipsPose(g,o,apply){
  let v=+o.tips||0; const put=()=>apply(Math.max(0,Math.min(90,v))*Math.PI/180);
  _pose(g,'tips',()=>v,n=>{ v=+n||0; put(); }); put();
  // 1.3.1: рахується з атрибутів transform від кінчика до шару, без getCTM — порожня група кінчика (кут 0) давала null і [0,0]
  g.tipXY=(sd='R')=>{ const t=String(sd).toUpperCase()==='L'?g.tipL:g.tipR; if(!t||!t._pt) return [0,0];
    let [x,y]=t._pt;
    for(let e=t; e && e!==g.parentNode; e=e.parentNode){ const l=e.transform&&e.transform.baseVal; if(l) for(let i=l.numberOfItems-1;i>=0;i--){ const m=l.getItem(i).matrix; [x,y]=[m.a*x+m.c*y+m.e, m.b*x+m.d*y+m.f]; } }
    return [+x.toFixed(2), +y.toFixed(2)]; };
}
const _tipVis=(e,on)=>{ if(on) e.removeAttribute('visibility'); else e.setAttribute('visibility','hidden'); };
// згори: зовнішня третина крила (від шарніра |y| = 110) стискається до шарніра як cos(кута) і темнішає; при 0° — суцільне крило 1.2.0 (wp, wl), інакше — внутрішня частина + кінчик
function _b70TopTip(g,b,k,wp,wl,body){
  const H=110, tg=el(b,'g'); if(k<0) g.tipL=tg; else g.tipR=tg;
  let parts=null;
  return th=>{ const c=Math.cos(th), Y=py=>+(k*(H+(py-H)*c)).toFixed(1), on=th>1e-4;
    tg._pt=[-341, Y(174)];
    if(!on && !parts) return;
    if(!parts){ const inner=P(b, polyD([[84,-14],[-164.4,-H],[-352,-H],[-352,-14]].map(([px,py])=>[px,k*py])), body), il=Ld(b,`M -334.8 ${k*-106} L -340 ${k*-22}`);
      b.insertBefore(inner,tg); b.insertBefore(il,tg);
      parts={inner, il, tp:P(tg,'M 0 0',body), sh:F(tg,'M 0 0','var(--hM)'), to:P(tg,'M 0 0','none'), tl:Ld(tg,'M 0 0')}; }   // sh — тінь, густішає з кутом
    const {inner,il,tp,sh,to,tl}=parts, pd=polyD([[-164.4,Y(H)],[-330,Y(174)],[-352,Y(174)],[-352,Y(H)]]);
    for(const e of [tp,sh,to]) e.setAttribute('d',pd); sh.setAttribute('opacity',+(Math.sin(th)*.6).toFixed(3));
    tl.setAttribute('d', `M -331 ${Y(168)} L -334.3 ${Y(114)}`);
    for(const e of [inner,il,tp,sh,to,tl]) _tipVis(e,on);
    for(const e of [wp,wl]) _tipVis(e,!on); };
}
// збоку: кінчик звисає під крилом трикутником заввишки 72·sin(кута) від шарніра (-164…-344); дальній — темніший і зсунутий назад (dx, dy)
function _b70SideTip(tg,tone,dx,dy){
  const yh=px=>-80.8+(px+164)*(3/-180), f=v=>+v.toFixed(1); let q=null;
  return th=>{ const d=72*Math.sin(th);
    tg._pt=[-344+dx, f(yh(-344)+d+dy)];
    if(d<=.3 && !q) return;
    if(!q){ const hn=el(tg,'g',dx||dy?{transform:`translate(${dx} ${dy})`}:{}); q={pn:P(hn,'M 0 0',tone), ln:Ld(hn,'M 0 0')}; }
    q.pn.setAttribute('d', polyD([[-164,yh(-164)],[-324,yh(-324)+d],[-344,yh(-344)+d],[-344,yh(-344)]]));
    q.ln.setAttribute('d', `M -333 ${f(yh(-333)+d*.2)} L -334 ${f(yh(-334)+d*.86)}`);
    _tipVis(q.pn,d>.3); _tipVis(q.ln,d>8); };
}
// b70 спереду: (0,0) — земля під носом, розмах ≈ 400; кінчики (g.tipL — лівий на екрані, g.tipR — правий) обертаються на шарнірах (±124, −89);
// кілі g.finL g.finR; сопел, полумʼя й знаків спереду не видно (порожні g.engines, g.flame, g.marks)
function _b70Front(g,b,o,c){
  const {gear,body,dk,cone}=c, HX=124, HY=-89;
  if(gear) F(b, ellD(0,0,176,6),'var(--landDk)');
  g.flame=el(b,'g'); g.engines=el(b,'g'); g.marks=el(b,'g');
  for(const k of [-1,1]){ const f=el(b,'g'); if(k<0) g.finL=f; else g.finR=f; P(f,`M ${k*35} -90 L ${k*37} -170 L ${k*43} -170 L ${k*45} -90 Z`,body); Ld(f,`M ${k*40} -162 L ${k*40} -96`); }
  P(b,'M -124 -91 L -40 -92.5 L 40 -92.5 L 124 -91 L 124 -87 L 40 -85.5 L -40 -85.5 L -124 -87 Z',body);
  const tips=[-1,1].map(k=>{ const tg=el(b,'g'); if(k<0) g.tipL=tg; else g.tipR=tg; const hn=el(tg,'g');
    P(hn,`M ${k*HX} -91 L ${k*200} -90 L ${k*200} -88 L ${k*HX} -87 A 2 2 0 0 ${k>0?1:0} ${k*HX} -91 Z`,body);
    return [k,hn,tg]; });
  P(b, rrectD(-47,-88,94,39,3),body);                                                   // короб повітрозабірників під крилом
  for(const k of [-1,1]){ P(b, rrectD(k>0?6:-42,-83.5,36,28,2),'var(--glass)'); F(b, rectD(k>0?7.5:-40.5,-82,33,6.5),'var(--hXD)'); }
  F(b, rectD(-45.5,-54.5,91,4),dk);
  g.gear=el(b,'g');
  if(gear){
    for(const k of [-1,1]){ P(g.gear, rectD(k*40-2.2,-50,4.4,30),dk,'d'); Ld(g.gear,`M ${k*28} -14 L ${k*52} -14`); for(const wx of [k*28,k*52]) P(g.gear, rrectD(wx-5.5,-27,11,27,4.5),'var(--glass)'); }
    P(g.gear, rectD(-2,-84,4,66),dk,'d'); for(const wx of [-6,6]) P(g.gear, rrectD(wx-4,-18,8,18,3.5),'var(--glass)');
  }
  for(const k of [-1,1]) P(b,`M ${k*12} -101.5 L ${k*64} -100.5 L ${k*64} -98 L ${k*12} -96.5 Z`,body);   // переднє горизонтальне оперення
  P(b, ellD(0,-98,15.5,15),body);
  g.canopy=el(b,'g'); P(g.canopy,'M -10.5 -108 L -7 -121 L 7 -121 L 10.5 -108 Z','var(--glass)'); Lm(g.canopy,'M 0 -119.5 L 0 -109.5');
  P(b, circleD(0,-96,8.5),cone); F(b, circleD(0,-96,2),'var(--line)');
  _tipsPose(g,o,th=>{ const dg=+(th*180/Math.PI).toFixed(2), L=200-HX; for(const [k,hn,tg] of tips){ hn.setAttribute('transform',`rotate(${k*dg} ${k*HX} ${HY})`);
    tg._pt=[+(k*(HX+L*Math.cos(th))).toFixed(2), +(HY+L*Math.sin(th)).toFixed(2)]; } });
  return g;
}
// b52 (≈ 620), f104 (≈ 400, Т-хвіст g.tail), bizjet (Learjet, ≈ 300, баки на кінчиках, g.tail) — ті самі правила, що й у решти aircraft
function _jet13(g,b,o,c){
  if(c.type==='b52'){ const K=.88; b=el(b,'g',{transform:`scale(${K})`},`--lw:${(c.lw/(c.s*K)).toFixed(3)}px`); c.s*=K;   // B-52 коротший за B-70: ≈ 620 проти 730, лінія та сама
    c.mark=(cx,cy,r,m=c.mk)=>{ if(m) roundel(g.marks,cx,cy,1,{mark:m,r,lw:c.lw/c.s}); }; }
  g.flame=c.hide(el(b,'g'),c.flame); g.gear=el(b,'g'); g.engines=el(b,'g'); g.marks=el(b,'g'); g.canopy=el(b,'g');
  c.sym=a=>polyD([...a, ...a.slice().reverse().map(([px,py])=>[px,-py])]); c.side=(a,k)=>polyD(a.map(([px,py])=>[px,k*py]));
  c.put=(...e)=>{ for(const q of e) b.appendChild(q); };                                 // переставити групу на поточне місце в порядку малювання
  return c.type==='b52' ? _b52(g,b,o,c) : c.type==='f104' ? _f104(g,b,o,c) : _bizjet(g,b,o,c);
}
// B-52: сірий, низ білий; вісім двигунів у чотирьох гондолах g.engines (g.pods — кожна гондола з пілоном окремо);
// engines: 'old' (типово, з кіптявою) | 'new' (білі) | false (лише порожні пілони); only:'engines' — лише гондоли без літака (нові двигуни на гак: ті самі x, y, s — стануть рівно під пілони)
function _b52(g,b,o,c){
  const {view,gear,body,dk,cone,noz,mark,wh,sym,side,put}=c, eng='engines' in o ? o.engines : 'old', only=o.only==='engines';
  const podT=eng==='new'?'var(--white)':'var(--ironL)', podD='var(--ironM)'; g.pods=[];
  const pod = view==='top'
    ? (cx,cy)=>{ const q=el(g.engines,'g'); g.pods.push(q);
        for(const dy of [-6.5,6.5]){ P(q, rrectD(cx-46,cy+dy-4.5,10,9,3),noz,'d'); P(q, rrectD(cx-40,cy+dy-6,82,12,6),podT); P(q, rrectD(cx+35,cy+dy-4,5,8,2),'var(--glass)','d'); }
        if(eng!=='new') F(q, rrectD(cx-36,cy-2,30,4,2),podD); return q; }
    : (cx,cy)=>{ const q=el(g.engines,'g'); g.pods.push(q);
        P(q, rrectD(cx-52,cy-8,12,16,3),noz,'d'); P(q, rrectD(cx-44,cy-11,86,22,10),podT);
        P(q, ellD(cx+40,cy,4,9.5),'var(--glass)','d'); Ld(q,`M ${cx-32} ${cy+1} L ${cx+28} ${cy+1}`);
        if(eng!=='new') F(q, rrectD(cx-42,cy+3.5,26,6,3),podD); return q; };
  const PT=[[8,118],[-96,226]], PS=[[8,-66,-107],[-96,-58,-98]];
  const pods=()=>{ if(eng===false) return; if(view==='top'){ for(const [cx,py] of PT) for(const k of [-1,1]) pod(cx,k*py); } else for(const [cx,cy] of PS) pod(cx,cy); };
  if(only){ pods(); return g; }
  if(view==='top'){
    const fus=[[322,0],[314,-12],[290,-21],[250,-24],[-210,-24],[-300,-18],[-344,-8],[-344,0]];
    for(const k of [-1,1]) P(b, side([[-236,-20],[-302,-118],[-330,-118],[-338,-12]],k), body);
    for(const k of [-1,1]) P(b, rrectD(-196,k*292-6,104,12,6), body);                    // підвісні баки біля кінчиків
    put(g.engines); pods();
    for(const k of [-1,1]){ P(b, side([[60,-24],[-176,-336],[-214,-336],[-118,-24]],k), body); Ld(b,`M -111 ${k*40} L -197 ${k*320}`); }
    P(b, sym(fus), body); P(b, polyD([fus[0],fus[1],[fus[1][0],-fus[1][1]]]), cone); Ld(b,'M 250 0 L -170 0');
    put(g.canopy); P(g.canopy, rrectD(266,-10,30,20,8),'var(--glass)','d'); Lm(g.canopy,'M 281 -8 L 281 8');
    P(b, rrectD(-344,-3.5,170,7,3.5),dk);                                                 // кіль ребром
    put(g.marks); mark(-106,-180,15); mark(-106,180,15);
    return g;
  }
  const hull='M 322 -76 Q 318 -98 296 -104 L 282 -112 Q 266 -118 240 -117 L 206 -110 L -200 -110 Q -290 -108 -340 -100 L -344 -88 Q -300 -70 -236 -56 L -120 -50 L 280 -50 Q 314 -54 322 -76 Z';
  if(gear) F(b, ellD(-6,0,330,7),'var(--landDk)');
  P(b,'M -232 -100 L -318 -112 L -346 -110 L -316 -104 L -240 -96 Z',dk);                  // дальній стабілізатор
  P(b, rrectD(-360,-101,22,16,4),'var(--ironD)','d'); Ld(b,'M -358 -96 L -378 -97 M -358 -90 L -378 -90');   // хвостова гарматна установка
  P(b,hull,body); F(b,'M 320 -66 Q 311 -52.5 280 -51.5 L -120 -51.5 L -236 -57.5 Q -280 -66 -322 -82 L -120 -72 L 280 -70 Z','var(--white)'); P(b,hull,'none');
  P(b,'M 322 -76 Q 319 -95 303 -102 Q 297 -78 301 -51.5 Q 317 -56 322 -76 Z',cone);
  put(g.canopy); P(g.canopy,'M 282 -110 L 268 -115.5 L 242 -115.5 L 244 -108 Z','var(--glass)','d'); Lm(g.canopy,'M 262 -114.5 L 262 -109 M 252 -114.5 L 252 -108.5');
  Ld(b,'M 206 -108 L 206 -52 M -140 -108 L -140 -52 M 40 -53 L -100 -53');
  put(g.gear); if(gear){ for(const cx of [136,162,-122,-96]) wh(cx,12,-51); P(g.gear, rectD(-228,-86,3.6,72),dk,'d'); P(g.gear, circleD(-226.2,-8.6,7.8),'var(--glass)'); P(g.gear, circleD(-226.2,-8.6,3),'var(--hM)','d'); }
  P(b,'M -168 -109 L -262 -236 L -314 -236 L -336 -101 Z',body); Ld(b,'M -300 -234 L -318 -104');
  P(b,'M -226 -94 L -322 -100 L -352 -94 L -316 -89 L -232 -88 Z',body);
  P(b,'M 44 -113 L -150 -103 L -244 -88 L -214 -84 L 20 -105 Z',body); Ld(b,'M -146 -101 L -206 -89');
  for(const [cx,cy,wy] of PS) P(b,`M ${cx+2} ${cy-9} L ${cx+14} ${wy} L ${cx+40} ${wy} L ${cx+30} ${cy-9} Z`,dk);   // пілони лишаються на крилі
  put(g.engines); pods();
  put(g.marks); mark(150,-80,12); if(c.mk && c.mk!=='us') mark(-282,-196,14);
  return g;
}
// F-104: тонкий фюзеляж-голка, коротке пряме крило, напівконусні повітрозабірники; Т-хвіст (кіль + стабілізатор угорі) — окрема група g.tail
function _f104(g,b,o,c){
  const {view,gear,body,dk,cone,noz,mark,fl,wh,canopy,sym,side,put,s,lw}=c;
  g.tail=el(b,'g');
  if(view==='top'){
    const fus=[[214,0],[190,-5],[150,-10],[112,-13],[-160,-13],[-196,-9],[-196,0]];
    fl(-206,0,104,8);
    for(const k of [-1,1]){ P(b, side([[30,-13],[-12,-84],[-40,-84],[-52,-13]],k), body); Ld(b,`M -36 ${k*-78} L -44 ${k*-20}`); }
    put(g.engines); P(g.engines, rrectD(-210,-9,18,18,4),noz); Lm(g.engines,'M -203 -5 L -203 5');
    for(const k of [-1,1]){ P(b, side([[66,-13],[58,-21],[22,-21],[16,-13]],k), body); F(b, side([[64.6,-13.6],[57.6,-20.2],[53,-20.2],[59,-13.6]],k),'var(--glass)'); }
    P(b, sym(fus), body); P(b, polyD([fus[0],fus[1],[fus[1][0],-fus[1][1]]]), cone); Ld(b,'M 214 0 L 250 0 M 104 0 L -150 0');
    put(g.canopy); P(g.canopy, ellD(120,0,22,7.5),'var(--glass)'); F(g.canopy,'M 124 -4.4 L 136 -2.8 L 138 -.6 L 124 -1.8 Z','var(--hXD)');
    put(g.tail); P(g.tail, rrectD(-194,-3,98,6,3),dk); P(g.tail, sym([[-124,0],[-126,-3],[-172,-58],[-196,-58],[-196,-3],[-196,0]]),body); Ld(g.tail,'M -186 -50 L -190 -8 M -186 50 L -190 8');
    put(g.marks); mark(-26,-54,8); mark(-26,54,8);
    return g;
  }
  if(gear) F(b, ellD(4,0,198,6),'var(--landDk)');
  fl(-204,-74,104,10);
  put(g.gear); if(gear){ wh(-36,12,-62); wh(118,9,-62); }
  put(g.engines); P(g.engines, rrectD(-208,-84,20,20,4),noz); Lm(g.engines,'M -200 -80 L -200 -68');
  P(b,'M -146 -62 L -172 -48 L -186 -48 L -184 -64 Z',dk);                                 // підфюзеляжний гребінь
  P(b,'M 214 -75 Q 196 -77 170 -81 Q 140 -86 112 -87 L -158 -87 L -196 -83 L -196 -66 L -158 -61 L 112 -61 Q 150 -63 176 -68 Q 200 -73 214 -75 Z',body);
  P(b,'M 214 -75 Q 202 -76.6 188 -79 L 190 -70.4 Q 204 -73.4 214 -75 Z',cone); Ld(b,'M 214 -75 L 250 -75');
  canopy('M 84 -86.5 Q 98 -101 120 -100.5 Q 138 -98 148 -86 Z','M 112 -100.5 L 113 -87','M 94 -91.5 L 102 -97.5 L 109 -97.5 L 99 -89.5 Z');
  Ld(b,'M 20 -74 L -156 -74 M -100 -87 L -101 -61');
  P(b,'M 66 -82.5 L 20 -84 L 20 -64 L 66 -65.5 Z',body); P(b,'M 66 -82.5 L 66 -65.5 L 60 -65.5 L 60 -82.5 Z','var(--glass)'); P(b,'M 77 -74 L 63 -79 L 63 -69 Z',cone,'d');
  P(b,'M 30 -70 L -42 -68 L -54 -60 L -16 -57.5 L 22 -62 Z',body); Ld(b,'M -32 -67 L -42 -59.5');
  put(g.tail);
  P(g.tail,'M -122 -151 L -184 -156 L -204 -152 L -180 -148 L -126 -147 Z',dk);
  P(g.tail,'M -96 -87 L -146 -148 L -182 -148 L -192 -86 Z',body); Ld(g.tail,'M -170 -146 L -180 -89');
  P(g.tail,'M -128 -149 L -192 -152 L -214 -147 L -188 -143 L -132 -144 Z',body);
  if(c.mk && c.mk!=='us') roundel(g.tail,-156,-118,1,{mark:c.mk,r:9,lw:lw/s});
  put(g.marks); mark(-64,-74,8);
  return g;
}
// бізнес-джет (Learjet 23): малий, білий із червоною смугою, ряд круглих вікон, баки на кінчиках крил, два двигуни на хвості (g.engines); Т-хвіст g.tail; типово без знаків
function _bizjet(g,b,o,c){
  const {view,gear,body,dk,cone,noz,mark,wh,sym,side,put,s,lw}=c;
  g.tail=el(b,'g');
  const nac=(cx,cy,tone)=>{ P(g.engines, rrectD(cx-35,cy-5.5,8,11,3),noz,'d'); P(g.engines, rrectD(cx-29,cy-8.5,58,17,8.5),tone); P(g.engines, ellD(cx+28,cy,3,6.5),'var(--glass)','d'); Ld(g.engines,`M ${cx-14} ${cy-8} L ${cx-14} ${cy+8}`); };
  if(view==='top'){
    const fus=[[150,0],[140,-9],[118,-14],[90,-15],[-70,-15],[-130,-9],[-152,-4],[-152,0]];
    for(const k of [-1,1]){ P(b, side([[36,-15],[-6,-120],[-34,-120],[-52,-15]],k), body); Ld(b,`M -30 ${k*-112} L -44 ${k*-24}`); }
    for(const k of [-1,1]){ P(b, ellD(-20,k*124,40,7.5),body); F(b, rectD(14,k*124-3.2,4,6.4),'var(--accent)'); }
    put(g.engines); for(const k of [-1,1]) nac(-92,k*26,body);
    P(b, sym(fus), body); P(b, polyD([fus[0],fus[1],[fus[1][0],-fus[1][1]]]), cone);
    put(g.canopy); P(g.canopy,'M 120 -10 Q 132 -7 136 0 Q 132 7 120 10 Q 116 0 120 -10 Z','var(--glass)','d');
    put(g.tail); P(g.tail, rrectD(-156,-3,64,6,3),dk); P(g.tail, sym([[-128,0],[-130,-3],[-160,-56],[-178,-56],[-176,-3],[-176,0]]),body);
    put(g.marks); mark(-14,-80,9); mark(-14,80,9);
    return g;
  }
  const hull='M 150 -67 Q 140 -80 118 -87 Q 104 -91 84 -91 L -70 -91 Q -112 -89 -150 -81 L -150 -75 Q -112 -62 -60 -56 L 96 -56 Q 134 -57 150 -67 Z';
  if(gear) F(b, ellD(0,0,140,5),'var(--landDk)');
  put(g.gear); if(gear){ wh(-24,9,-56); wh(100,7,-56); }
  P(b,hull,body); F(b,'M 147 -69.6 L -140 -78 L -140 -74.6 L 148.6 -66.4 Z','var(--accent)'); P(b,hull,'none');
  put(g.canopy); P(g.canopy,'M 96 -90.6 L 116 -87.4 Q 124 -85 128 -80 L 102 -80 Z','var(--glass)','d'); Lm(g.canopy,'M 110 -88 L 113 -80.8');
  { let d=''; for(let i=0;i<5;i++) d+=ellD(72-i*17,-80,4.2,3.6)+' '; F(b,d,'var(--glass)'); }
  Ld(b,'M -52 -90 L -52 -57');
  // 1.3.1: ближній бак на кінчику — на рівні низу фюзеляжу, як на справжньому Learjet; нижче черева він читався як шасі-лижа навіть при gear:false
  P(b,'M 46 -61 L -30 -60 L -60 -57.5 L -42 -56 L 34 -57 Z',body); Ld(b,'M -24 -59.5 L -38 -57');
  P(b,'M 4 -60 Q -4 -66.5 -34 -67 Q -68 -66.5 -80 -60 Q -68 -53.5 -34 -53 Q -4 -53.5 4 -60 Z',body); F(b, rectD(-8,-65.4,4,10.8),'var(--accent)');
  put(g.engines); nac(-92,-101,dk); nac(-86,-96,body);
  put(g.tail);
  P(g.tail,'M -122 -153 L -164 -157 L -178 -153 L -160 -149 L -126 -149 Z',dk);
  P(g.tail,'M -94 -90 L -134 -150 L -160 -150 L -150 -81 Z',body); Ld(g.tail,'M -152 -148 L -146 -86');
  P(g.tail,'M -126 -151 L -170 -154 L -186 -150 L -166 -146 L -130 -146 Z',body);
  if(c.mk && c.mk!=='us') roundel(g.tail,-142,-120,1,{mark:c.mk,r:8,lw:lw/s});
  put(g.marks); mark(-60,-96,6);
  return g;
}

/* ---- радар і календар ---- */
// круглий екран радара: центр у (0,0), r — радіус екрана; rings — кола дальності; blips — мітки [[dx,dy]…] у частках r;
// g.sweep — промінь (крутити rotation навколо svgOrigin '0 0'), g.blips — усі мітки (групи), g.blip — перша (гасити opacity)
function radarScope(parent,x,y,s,o={}){
  const {r=120, rings=3, blips=[[.42,-.34]], lw=3} = o;
  const g=G(parent,x,y,s,{},lw), f1=v=>Math.round(v*10)/10;
  P(g, circleD(0,0,r+13),'var(--glass)');
  for(let i=0;i<4;i++){ const a=Math.PI/4+i*Math.PI/2; F(g, circleD(f1(Math.cos(a)*(r+6.5)),f1(Math.sin(a)*(r+6.5)),2.4),'var(--hM)'); }
  P(g, circleD(0,0,r),'var(--night3)');
  let d=`M ${-r+6} 0 L ${r-6} 0 M 0 ${-r+6} L 0 ${r-6} `;
  for(let i=1;i<=rings;i++) d+=circleD(0,0,f1(r*i/(rings+1)))+' ';
  for(let i=0;i<24;i++){ const a=i/24*Math.PI*2; d+=`M ${f1(Math.cos(a)*r*.93)} ${f1(Math.sin(a)*r*.93)} L ${f1(Math.cos(a)*(r-2))} ${f1(Math.sin(a)*(r-2))} `; }
  el(g,'path',{d, fill:'none'},'stroke:var(--smoke);stroke-width:calc(var(--lw) * .55);stroke-linecap:round');
  g.sweep=el(g,'g');
  { const a=-Math.PI/2, a2=a-.62; el(g.sweep,'path',{d:`M 0 0 L ${f1(Math.cos(a2)*(r-3))} ${f1(Math.sin(a2)*(r-3))} A ${r-3} ${r-3} 0 0 1 ${f1(Math.cos(a)*(r-3))} ${f1(Math.sin(a)*(r-3))} Z`, class:'n'},'fill:var(--leafLt);opacity:.3');
    Lm(g.sweep,`M 0 0 L 0 ${-r+3}`); }
  g.blips=blips.map(([bx,by])=>{ const q=el(g,'g'); el(q,'path',{d:circleD(f1(bx*r),f1(by*r),r*.09), class:'n'},'fill:var(--flameLt);opacity:.3'); F(q, circleD(f1(bx*r),f1(by*r),r*.042),'var(--flameLt)'); return q; });
  g.blip=g.blips[0]||el(g,'g');
  P(g, circleD(0,0,r*.035),'var(--hL)','d');
  return g;
}
// відривний календар: центр аркуша ≈ (0,0), 160 × 196; day/month/year — верхній аркуш; pages:[{day,month,year},…] — кілька аркушів (перший зверху);
// g.pages — аркуші згори донизу (зривати: T(g.pages[0], {rotation:-24, x:-50, y:260, opacity:0, svgOrigin:'-70 -62', duration:.5}, at)), g.top — верхній
function calendarPage(parent,x,y,s,o={}){
  const {day='6', month='SEPTEMBER', year='1976', pages=null, fit=false, lw=3} = o;
  const list=pages&&pages.length?pages:[{day,month,year}], g=G(parent,x,y,s,{},lw);
  // 1.12.0: fit:true — велике поле day (рік '1966') сам зменшує шрифт, щоб стати в аркуш із полями (≤ 120 з 140); без fit — рівно як у 1.11.0
  const fitDay=t=>{ const sz=parseFloat(t.style.fontSize), go=()=>{ try{ t.style.fontSize=sz+'px'; const L=t.getComputedTextLength(); if(L>120) t.style.fontSize=_f112(sz*120/L)+'px'; }catch(e){} };
    go(); if(document.fonts && document.fonts.ready) document.fonts.ready.then(go); return t; };
  P(g, rrectD(-80,-98,160,196,8),'var(--boardXD)');
  for(let i=2;i>=1;i--) P(g, rectD(-70,-62+i*4,140,150),'var(--hL)','d');
  g.pages=[];
  list.slice().reverse().forEach(pg=>{ const q=el(g,'g'), m=String(pg.month==null?month:pg.month), dd=String(pg.day==null?day:pg.day), yy=String(pg.year==null?year:pg.year); g.pages.unshift(q);
    P(q, rectD(-70,-62,140,150),'var(--white)'); F(q, rectD(-68.5,-60.5,137,32),'var(--accent)'); Ld(q,'M -70 -28 L 70 -28');
    TX(q,0,-37.5,m,+Math.min(20,150/(Math.max(3,m.length)*.74)).toFixed(1),{font:'Golos Text',fill:'var(--white)',ls:1});
    { const td=TX(q,0,52,dd,+Math.min(84,150/(Math.max(1,dd.length)*.62)).toFixed(1),{font:'Podkova'}); if(fit) fitDay(td); }
    if(yy) TX(q,0,78,yy,17,{font:'Golos Text',fill:'var(--hXD)',ls:2}); });
  g.top=g.pages[0];
  P(g, rrectD(-76,-84,152,24,6),'var(--glass)'); Lm(g,'M -66 -76 L 66 -76');
  for(const rx of [-38,38]){ P(g, circleD(rx,-70,5),'var(--paper)','d'); limb(g,`M ${rx} -70 L ${rx} -92`,'var(--smoke2)',3.5); }
  return g;
}

/* ---- порт ---- */
// сучасний вантажний корабель: ніс праворуч, (0,0) ≈ ватерлінія, довжина ≈ 500; flag — прапор на кормі (FLAG_*; null — без); cargo — ящики на палубі;
// g.smoke — дим із труби, g.flag — прапор, g.cargo — ящики
function freighter(parent,x,y,s,o={}){
  const {flag=FLAG_SU, flip=false, cargo=true, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  g.smoke=el(b,'g');
  blob(g.smoke,[[-152,-164,10],[-168,-178,14],[-194,-190,18],[-228,-198,20],[-262,-202,16]],'var(--smoke2)'); F(g.smoke, circleD(-196,-187,8),'var(--smoke)'); F(g.smoke, circleD(-230,-195,9),'var(--smoke)');
  P(b, rectD(57.5,-142,5,114),'var(--hD)','d'); Ld(b,'M 60 -138 L 124 -74 M 60 -138 L -4 -74'); P(b, circleD(60,-144,4),'var(--hL)','d');
  P(b, rectD(-64.5,-126,5,98),'var(--hD)','d'); Ld(b,'M -62 -122 L -14 -66');
  g.cargo=el(b,'g');
  if(cargo) for(const [cx,cy,cw,chh,t] of [[84,-54,42,26,'var(--hM)'],[130,-50,36,22,'var(--hL)'],[98,-78,32,24,'var(--hL)'],[-44,-52,46,24,'var(--hM)'],[6,-48,32,20,'var(--white)'],[-34,-72,30,20,'var(--hL)']]){
    P(g.cargo, rectD(cx,cy,cw,chh),t); Ld(g.cargo,`M ${cx} ${cy+6} L ${cx+cw} ${cy+6} M ${cx+4} ${cy+6} L ${cx+cw-4} ${cy+chh}`); }
  P(b, rectD(-206,-94,98,66),'var(--white)'); P(b, rectD(-198,-120,72,28),'var(--white)'); P(b, rectD(-210,-97,106,6),'var(--hL)','d');
  for(let i=0;i<6;i++) P(b, rrectD(-198+i*14.5,-84,8.5,9.5,2),'var(--glass)','d');
  for(let i=0;i<6;i++) P(b, rrectD(-198+i*14.5,-62,8.5,9.5,2),'var(--glass)','d');
  P(b, rectD(-192,-113,60,10),'var(--glass)','d'); Lm(b,'M -172 -112 L -172 -104 M -152 -112 L -152 -104');
  P(b,'M -170 -120 L -166 -156 L -138 -156 L -134 -120 Z','var(--glass)'); F(b,'M -167.2 -146.5 L -136.8 -146.5 L -135.6 -135 L -168.4 -135 Z','var(--accent)');
  P(b,'M -236 -30 L 214 -30 L 250 -46 L 264 -46 L 234 6 Q 228 16 212 16 L -214 16 Q -238 12 -240 -6 Z','var(--ironD)');
  F(b,'M -239 1 L 235.6 1 L 232 8 Q 226 14.5 212 14.5 L -214 14.5 Q -234 11 -239 1 Z','var(--accent)');
  P(b,'M -236 -30 L 214 -30 L 250 -46 L 264 -46 L 234 6 Q 228 16 212 16 L -214 16 Q -238 12 -240 -6 Z','none');
  P(b, rectD(-238,-34,452,6),'var(--ironXD)','d'); Lm(b,'M -226 -16 L 236 -16');
  P(b, circleD(226,-26,4),'var(--ironXD)','d');
  P(b,'M 238 12 Q 260 2 282 12 Q 264 19 236 19 Z','var(--white)','d'); Lm(b,'M -236 13 Q -258 9 -278 13 M -228 19 Q -258 19 -284 23');
  g.flag=el(b,'g');
  if(flag){ P(g.flag, rectD(-232,-76,3,44),'var(--hXD)','d');   // прапор летить за корму; дзеркало всередині тримає крижі біля древка в обох напрямках
    flagTile(el(g.flag,'g',{transform:'translate(-250 -64) scale(-1 1)'}), -18, -12, 1, {stripes:flag, w:36, h:24, lw:lw/s}); }
  return g;
}
// портовий кран: (0,0) — земля під серединою порталу, стріла праворуч; load — ящик на гаку; drop — довжина троса; g.pose.drop твіниться: T(crane.pose,{drop:60,duration:1},at);
// g.hook — гак із вантажем, g.load — сам ящик, g.jib — стріла
function portCrane(parent,x,y,s,o={}){
  const {flip=false, load=true, drop=150, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  F(b, ellD(0,2,96,8),'var(--landDk)');
  Ld(b,'M -50 -24 L 21 -150 M 50 -24 L -21 -150');
  for(const dx of [-62,62]) P(b,`M ${dx-9} 0 L ${dx*.42-5} -152 L ${dx*.42+5} -152 L ${dx+9} 0 Z`,'var(--ironM)');
  P(b, rectD(-74,-22,148,9),'var(--ironD)'); P(b, rectD(-48,-160,96,12),'var(--ironD)');
  P(b, rectD(-84,-198,50,30),'var(--ironXD)');
  P(b,'M -20 -214 L -8 -292 L 6 -292 L 12 -214 Z','var(--ironM)'); Ld(b,'M -17 -220 L 8 -252 M 10 -220 L -12 -252 M -12 -252 L 7 -284 M 8 -252 L -9 -284');
  P(b, rectD(-34,-212,62,52),'var(--wall)'); P(b, rectD(2,-202,20,18),'var(--glass)','d'); F(b,'M 4 -190 L 12 -200 L 17 -200 L 4 -186 Z','var(--hXD)'); P(b, rectD(-38,-218,70,8),'var(--roof)');
  Ld(b,'M -1 -292 L 236 -338 M -1 -292 L -60 -198');
  g.jib=el(b,'g'); P(g.jib,'M 14 -204 L 232 -342 L 242 -334 L 28 -190 Z','var(--accent)');
  { let d=''; for(let i=0;i<7;i++){ const t0=i/7, t1=(i+.5)/7, t2=(i+1)/7; d+=`M ${(18+218*t0).toFixed(1)} ${(-200-138*t0).toFixed(1)} L ${(26+216*t1).toFixed(1)} ${(-193-142*t1).toFixed(1)} L ${(18+218*t2).toFixed(1)} ${(-200-138*t2).toFixed(1)} `; } Lm(g.jib,d); }
  P(g.jib, circleD(236,-338,6),'var(--ironXD)','d');
  const cable=Ld(b,'M 236 -338 L 236 -188'); g.hook=el(b,'g'); g.load=el(g.hook,'g');
  P(g.hook,'M 236 0 L 236 8 Q 236 17 229 17 Q 223 17 223 11','none'); P(g.hook, rectD(231,-7,10,8),'var(--ironXD)','d');
  if(load){ Ld(g.load,'M 232 17 L 214 36 M 232 17 L 258 36'); P(g.load, rectD(214,36,44,44),'var(--hM)'); Ld(g.load,'M 214 44 L 258 44 M 214 72 L 258 72 M 218 44 L 254 72'); }
  let dv=drop; const put=()=>{ cable.setAttribute('d',`M 236 -338 L 236 ${(-338+dv).toFixed(1)}`); g.hook.setAttribute('transform',`translate(0 ${(-338+dv).toFixed(1)})`); };
  _pose(g,'drop',()=>dv,n=>{ dv=+n||0; put(); }); put();
  return g;
}

/* ---- електроніка ---- */
// радіолампа: (0,0) — низ ніжок, висота ≈ 122; glow — світиться; g.glow — жар (opacity 0, доки не glow)
function vacuumTube(parent,x,y,s,o={}){
  const {glow=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  for(const px of [-13,-4.5,4.5,13]) P(g, rectD(px-1.6,-12,3.2,12),'var(--smoke2)','d');
  P(g,'M -22 -34 L -22 -90 Q -22 -114 0 -114 Q 22 -114 22 -90 L 22 -34 Z','var(--white)'); P(g,'M -4 -113 Q 0 -126 4 -113','var(--white)','d');
  g.glow=el(g,'g',{},glow?'':'opacity:0'); el(g.glow,'path',{d:ellD(0,-70,17,27), class:'n'},'fill:var(--flame);opacity:.55'); F(g.glow, ellD(0,-66,10,17),'var(--flameLt)');
  Ld(g,'M -7 -50 L -7 -34 M 7 -50 L 7 -34 M 0 -92 L 0 -100');
  P(g, rrectD(-10,-92,20,42,3),'var(--ironL)'); Ld(g,'M -10 -82 L 10 -82 M -10 -72 L 10 -72 M -10 -62 L 10 -62');
  P(g, ellD(0,-101,9,3),'var(--ironD)','d');
  Ld(g,'M -16.5 -94 Q -16.5 -106 -8 -109.5');
  P(g, rrectD(-25,-37,50,26,4),'var(--glass)'); Lm(g,'M -18 -28 L 18 -28');
  return g;
}
// мікросхема (вид згори): центр у (0,0); pins — ніжок з кожного боку; label — напис; burnt — згоріла; g.burn — тріщина, кіптява й димок (opacity 0, доки не burnt)
function chip(parent,x,y,s,o={}){
  const {pins=7, label='', burnt=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), w=pins*12+12;
  for(let i=0;i<pins;i++){ const px=-w/2+12+i*12; P(g, rectD(px-3,-27,6,11),'var(--smoke2)','d'); P(g, rectD(px-3,16,6,11),'var(--smoke2)','d'); }
  P(g, rrectD(-w/2,-18,w,36,3),'var(--glass)');
  F(g,`M ${-w/2+1.3} -6 A 6 6 0 0 1 ${-w/2+1.3} 6 Z`,'var(--ironXD)'); F(g, circleD(-w/2+13,10,2),'var(--hL)');
  if(label) TX(g,6,4.5,label,+Math.min(13,(w-34)/(label.length*.68)).toFixed(1),{font:'Golos Text',fill:'var(--hL)',ls:1});
  g.burn=el(g,'g',{},burnt?'':'opacity:0');
  F(g.burn, ellD(8,0,w*.24,12),'var(--shoe)'); Lm(g.burn,`M ${-w*.1} -14 L 4 -5 L -2 1 L 12 8 L 8 15`);
  blob(g.burn,[[10,-34,8],[18,-48,11],[10,-64,13]],'var(--smoke2)');
  return g;
}

/* ---- дрібний реквізит (масштаб s = 1 відповідає фігурці s = 1; у руку: малюй у fig.hand з lw: LWc / s фігурки) ---- */
// пістолет: (0,0) — низ рукоятки, ствол праворуч; g.flash — спалах пострілу (opacity 0)
function pistol(parent,x,y,s,o={}){
  const {rot=0, flip=false, flash=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  P(b,'M -9 -25 L 27 -25 L 27 -17 L 7 -17 L 2 0 L -11 0 L -7 -15 L -9 -17 Z','var(--glass)'); Ld(b,'M 7 -17 Q 15 -8 5.5 -10'); Lm(b,'M -4 -21 L 22 -21'); Ld(b,'M -6 -5 L 1 -5');
  g.flash=el(b,'g',{},flash?'':'opacity:0'); P(g.flash, polyD(starPts(39,-21,16,5,6,0)),'var(--flameLt)','d'); F(g.flash, circleD(38,-21,4),'var(--white)');
  return g;
}
// фотоапарат зі спалахом: центр у (0,0); g.flash — спалах (opacity 0, доки не flash)
function photoCamera(parent,x,y,s,o={}){
  const {flash=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  P(g, rrectD(-10,-19,15,8,2),'var(--glass)'); P(g, rrectD(8,-23,10,11,2),'var(--hL)');
  P(g, rrectD(-18,-12,36,23,3),'var(--glass)'); F(g, rectD(-16.5,-3,33,4),'var(--ironD)');
  P(g, circleD(-1,-1,8.5),'var(--ironL)'); P(g, circleD(-1,-1,4.8),'var(--shoe)','d'); F(g, circleD(-2.6,-2.6,1.3),'var(--white)');
  g.flash=el(g,'g',{},flash?'':'opacity:0'); P(g.flash, polyD(starPts(13,-18,22,6,4)),'var(--white)','d'); F(g.flash, polyD(starPts(13,-18,11,4,4,-Math.PI/4)),'var(--flameLt)');
  return g;
}
// дисковий телефон: (0,0) — низ посередині; tone — колір корпусу; g.handset — слухавка (підіймати), g.cord — шнур
function phone(parent,x,y,s,o={}){
  const {tone='var(--glass)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), f1=v=>Math.round(v*10)/10;
  g.cord=Ld(g,'M -25 -5 q -9 1 -10 8 q -1 6 -8 4 q -7 -2 -8 5 q -1 6 -9 3');
  P(g,'M -29 0 L -23 -22 Q -21 -28 -14 -28 L 14 -28 Q 21 -28 23 -22 L 29 0 Z',tone);
  P(g, circleD(0,-12.5,10),'var(--hL)','d'); { let d=''; for(let i=0;i<9;i++){ const a=-.4+i/9*Math.PI*1.75; d+=circleD(f1(Math.cos(a)*6.6),f1(-12.5+Math.sin(a)*6.6),1.3)+' '; } F(g,d,'var(--line)'); }
  F(g, circleD(0,-12.5,2.6),tone);
  for(const cx of [-17,12]) P(g, rectD(cx,-33,5,6),tone,'d');
  g.handset=el(g,'g'); P(g.handset,'M -33 -37 Q -35 -29 -27 -29 L -23 -29 Q -19 -29 -18 -33 Q 0 -38 18 -33 Q 19 -29 23 -29 L 27 -29 Q 35 -29 33 -37 Q 28 -46 0 -46 Q -28 -46 -33 -37 Z',tone);
  Lm(g.handset,'M -18 -41 Q 0 -44.5 18 -41');
  return g;
}
// мікрофони пресконференції: (0,0) — стіл під серединою; n — скільки
function pressMics(parent,x,y,s,o={}){
  const {n=4, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), T1=['var(--glass)','var(--ironM)','var(--hXD)','var(--shoe)','var(--ironD)'];
  P(g, rrectD(-n*7-6,-5,n*14+12,5,2),'var(--ironD)','d');
  for(let i=0;i<n;i++){ const dx=(i-(n-1)/2)*17, top=-44-((i*7)%3)*6, a=(i-(n-1)/2)*7;
    limb(g,`M ${(dx*.5).toFixed(1)} -4 Q ${(dx*.7).toFixed(1)} ${top*.5} ${dx.toFixed(1)} ${top+14}`,'var(--ironD)',2.4);
    const h=el(g,'g',{transform:`translate(${dx.toFixed(1)} ${top+14}) rotate(${a.toFixed(1)})`});
    P(h, rrectD(-5.5,-22,11,24,5.5),T1[i%5]); Lm(h,'M -3 -16 L 3 -16 M -3 -11 L 3 -11'); if(i%2===0) P(h, rectD(-7.5,-3,15,7),'var(--white)','d'); }
  return g;
}
// телетайп: (0,0) — низ посередині; стрічка паперу виходить згори: g.paper — аркуш (T(g.paper,{y:-70,…}) — виїжджає далі), g.lines — надруковані рядки
function teletype(parent,x,y,s,o={}){
  const {rows=9, lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(0,1,96,6),'var(--landDk)');
  g.paper=el(g,'g'); P(g.paper, rectD(-42,-136,84,124),'var(--white)'); g.lines=[];
  for(let i=0;i<rows;i++) g.lines.push(Ld(g.paper,`M -34 ${-124+i*11} L ${[30,18,26,8,32,20,28,12,24][i%9]} ${-124+i*11}`));
  P(g,'M -80 0 L -80 -58 Q -80 -68 -70 -70 L -58 -100 L 58 -100 L 70 -70 Q 80 -68 80 -58 L 80 0 Z','var(--ironM)');
  P(g, rrectD(-54,-96,108,11,5.5),'var(--glass)'); F(g, rectD(-46,-101.5,92,3),'var(--ironXD)');
  P(g, rectD(-22,-66,44,11),'var(--hL)','d'); Ld(g,'M -16 -60.5 L 16 -60.5');
  P(g,'M -68 -6 L -61 -46 L 61 -46 L 68 -6 Z','var(--ironD)');
  { let d=''; for(let r=0;r<3;r++) for(let i=0;i<10-r;i++) d+=circleD(+(-49.5+r*5.5+i*11).toFixed(1),-38+r*11,3)+' '; F(g,d,'var(--hL)'); }
  for(const fx of [-66,54]) P(g, rectD(fx,0,12,5),'var(--ironXD)','d');
  return g;
}
// маленьке авто 1970-х, вид збоку: (0,0) — земля під серединою, ніс праворуч; tone — колір; g.wheels — колеса
function car(parent,x,y,s,o={}){
  const {tone='var(--accent)', flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  F(b, ellD(0,0,64,4.6),'var(--landDk)');
  P(b,'M -57 -12 L -57 -27 Q -56 -33 -45 -34 L -31 -35 L -21 -51 Q -19 -54 -13 -54 L 14 -54 Q 20 -54 23 -50 L 34 -35 L 50 -32 Q 58 -30 58 -23 L 58 -12 Z',tone);
  P(b,'M -25 -37 L -17 -49.5 L -4 -49.5 L -4 -37 Z','var(--glass)','d'); P(b,'M 1 -37 L 1 -49.5 L 13 -49.5 Q 16 -49.5 18 -46.5 L 26 -37 Z','var(--glass)','d');
  Ld(b,'M -1.5 -35 L -1.5 -14 M 6 -30 L 12 -30');
  P(b, rrectD(-61,-18,9,6,2),'var(--hL)','d'); P(b, rrectD(52,-18,9,6,2),'var(--hL)','d'); P(b, circleD(54,-26,2.8),'var(--flameLt)','d');
  g.wheels=[-34,34].map(wx=>{ const q=el(b,'g'); P(q, circleD(wx,-11.5,11.5),'var(--glass)'); P(q, circleD(wx,-11.5,4.8),'var(--hL)','d'); return q; });
  return g;
}
// риштування: (0,0) — земля посередині; w × h, levels ярусів, bays прольотів; g.levels — яруси знизу вгору (показувати по одному — «росте»)
function scaffold(parent,x,y,s,o={}){
  const {w=300, h=210, levels=3, bays=3, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), lh=h/levels, bw=w/bays, f1=v=>Math.round(v*10)/10;
  g.levels=[];
  for(let L=0;L<levels;L++){ const q=el(g,'g'), y0=f1(-L*lh), y1=f1(-(L+1)*lh); g.levels.push(q);
    for(let i=0;i<bays;i++) if((i+L)%2===0) Ld(q,`M ${f1(-w/2+i*bw)} ${y0} L ${f1(-w/2+(i+1)*bw)} ${y1}`); else Ld(q,`M ${f1(-w/2+(i+1)*bw)} ${y0} L ${f1(-w/2+i*bw)} ${y1}`);
    for(let i=0;i<=bays;i++) limb(q,`M ${f1(-w/2+i*bw)} ${y0} L ${f1(-w/2+i*bw)} ${y1}`,'var(--ironL)',4);
    P(q, rectD(-w/2-9,y1-3.5,w+18,7),'var(--hM)'); }
  return g;
}
// лупа: (0,0) — центр скла, ручка вниз-праворуч; r — радіус; rot — поворот; g.lens — скло
function magnifier(parent,x,y,s,o={}){
  const {r=18, rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), k=r*.7071;
  limb(g,`M ${(k+3).toFixed(1)} ${(k+3).toFixed(1)} L ${(k+r*1.15).toFixed(1)} ${(k+r*1.15).toFixed(1)}`,'var(--hD)',r*.34);
  g.lens=el(g,'path',{d:circleD(0,0,r), class:'e'},'fill:var(--white);fill-opacity:.5');
  el(g,'path',{d:circleD(0,0,r+2.4), fill:'none'},'stroke:var(--smoke2);stroke-width:calc(var(--lw) * .9)'); P(g, circleD(0,0,r+3.6),'none','d');
  Ld(g,`M ${(-r*.58).toFixed(1)} ${(-r*.3).toFixed(1)} Q ${(-r*.5).toFixed(1)} ${(-r*.62).toFixed(1)} ${(-r*.16).toFixed(1)} ${(-r*.68).toFixed(1)}`);
  return g;
}
// лінійка: (0,0) — лівий край посередині, довжина len; rot — поворот
function ruler(parent,x,y,s,o={}){
  const {len=160, rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  P(g, rrectD(0,-11,len,22,3),'var(--boardLt)');
  { let d=''; for(let i=1, tx=8; tx<len-4; tx+=8, i++) d+=`M ${tx} -11 L ${tx} ${i%5===0?-1:-5} `; Ld(g,d); }
  F(g, circleD(len-9,4,2.4),'var(--line)');
  return g;
}
// бінокль (стоїть обʼєктивами донизу): (0,0) — низ посередині
function binoculars(parent,x,y,s,o={}){
  const {lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  Ld(g,'M -19 -44 Q -34 -66 0 -70 Q 34 -66 19 -44');
  for(const k of [-1,1]){ P(g, rrectD(k>0?4:-18,-52,14,12,3),'var(--ironM)'); P(g,`M ${k*4} -42 L ${k*5} -4 L ${k*25} -4 L ${k*21} -42 Z`,'var(--glass)'); Lm(g,`M ${k*8} -30 L ${k*20} -30`);
    P(g, ellD(k*15,-4,10.5,3.6),'var(--ironL)','d'); }
  P(g, rectD(-5,-34,10,13),'var(--ironD)','d'); P(g, circleD(0,-27.5,3),'var(--hM)','d');
  return g;
}
// мегафон: (0,0) — руківʼя знизу, розтруб праворуч; waves — «звук»; g.waves — дужки звуку (opacity 0, доки не waves)
function megaphone(parent,x,y,s,o={}){
  const {flip=false, waves=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  P(b,'M -5 -22 L -1 0 L 8 0 L 6 -22 Z','var(--glass)');
  P(b, rrectD(-22,-39,14,18,3),'var(--glass)');
  P(b,'M -9 -38 L 34 -54 L 34 -6 L -9 -22 Z','var(--white)'); F(b,'M 26 -50.4 L 33 -53 L 33 -7 L 26 -9.6 Z','var(--accent)'); P(b,'M -9 -38 L 34 -54 L 34 -6 L -9 -22 Z','none');
  P(b, ellD(34,-30,5.5,24),'var(--hL)');
  g.waves=el(b,'g',{},waves?'':'opacity:0'); Ld(g.waves,'M 48 -42 Q 55 -30 48 -18 M 58 -50 Q 69 -30 58 -10 M 68 -58 Q 83 -30 68 -2');
  return g;
}
// навісний замок: центр корпусу ≈ (0,8); open — відкритий; g.shackle — дужка (підняти y −7 і повернути rotation −30 навколо svgOrigin '-9 -4')
function padlock(parent,x,y,s,o={}){
  const {open=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  g.shackle=el(g,'g',open?{transform:'translate(0 -7) rotate(-30 -9 -4)'}:{});
  limb(g.shackle,'M -9 0 L -9 -13 A 9 9 0 0 1 9 -13 L 9 -3','var(--ironL)',4.6);
  P(g, rrectD(-16,-4,32,27,5),'var(--hM)'); Ld(g,'M -16 3 L 16 3');
  F(g, circleD(0,10,3.3)+' M -1.7 11 L 1.7 11 L 2.5 18.5 L -2.5 18.5 Z','var(--line)');
  return g;
}
// кишенькове дзеркальце: центр у (0,0); rot — поворот; g.glint — зайчик (opacity 0)
function pocketMirror(parent,x,y,s,o={}){
  const {rot=0, glint=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  limb(g,'M 0 13 L 0 30','var(--hD)',5);
  P(g, circleD(0,0,15),'var(--hM)'); P(g, circleD(0,0,11.5),'var(--white)','d');
  F(g,'M -7 3 L 3 -7 L 6 -7 L -7 6 Z M -2 8 L 8 -2 L 8 0.5 L 0.5 8 Z','var(--hL)');
  g.glint=el(g,'g',{},glint?'':'opacity:0'); P(g.glint, polyD(starPts(7,-8,17,4.5,4)),'var(--white)','d');
  return g;
}
// радарна антена-тарілка в ящику: (0,0) — земля посередині; crate:false — без ящика; label — напис на ящику; g.dish — тарілка
function radarDish(parent,x,y,s,o={}){
  const {crate:box=true, label='RADAR', lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(0,1,box?86:40,6),'var(--landDk)');
  g.dish=el(g,'g');
  P(g.dish, rectD(-6,-70,12,box?24:70),'var(--ironM)');
  P(g.dish, ellD(0,-102,48,36),'var(--smoke2)'); Ld(g.dish, ellD(0,-102,36,26)+' '+ellD(0,-102,20,14));
  Ld(g.dish,'M -34 -114 L 10 -98 M 30 -122 L 10 -98 M -2 -70 L 10 -98'); P(g.dish, circleD(10,-98,5),'var(--glass)','d');
  if(box){ P(g, rectD(-74,-56,148,56),'var(--hM)'); Ld(g,'M -74 -40 L 74 -40 M -74 -16 L 74 -16 M -40 -56 L -40 0 M 40 -56 L 40 0');
    P(g,'M -74 -56 L -66 -62 L -58 -55 L -50 -63 L -40 -55 L -30 -62 L -20 -55 L -8 -63 L 2 -55 L 12 -62 L 22 -55 L 34 -63 L 44 -55 L 54 -62 L 64 -55 L 74 -60 L 74 -52 L -74 -52 Z','var(--hL)','d');
    if(label) TX(g,0,-22.5,label,15,{font:'Golos Text',fill:'var(--hXD)',ls:2}); }
  return g;
}
// дитячий майданчик: гойдалка (і гірка, якщо slide): (0,0) — земля під гойдалкою; g.swing — сидіння з мотузками (гойдати навколо svgOrigin '0 -150')
function playground(parent,x,y,s,o={}){
  const {slide=true, lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(0,1,96,6),'var(--landDk)');
  for(const k of [-1,1]){ limb(g,`M ${k*84} 0 L ${k*62} -150`,'var(--accent)',5); limb(g,`M ${k*42} 0 L ${k*62} -150`,'var(--accent)',5); }
  limb(g,'M -68 -150 L 68 -150','var(--accent)',6);
  g.swing=el(g,'g'); Ld(g.swing,'M -14 -150 L -14 -42 M 14 -150 L 14 -42'); P(g.swing, rrectD(-21,-44,42,7,3),'var(--hM)');
  if(slide){ F(g, ellD(196,1,74,5),'var(--landDk)');
    for(const lx of [118,138]) limb(g,`M ${lx} 0 L ${lx+10} -98`,'var(--ironL)',4); Ld(g,'M 121 -24 L 141 -24 M 123.5 -48 L 143.5 -48 M 126 -72 L 146 -72');
    P(g,'M 150 -98 L 252 -8 L 268 -8 L 268 0 L 246 0 L 150 -84 Z','var(--smoke2)'); Lm(g,'M 162 -82 L 242 -12');
    P(g, rectD(124,-102,32,7),'var(--hM)'); limb(g,'M 152 -100 L 152 -124 L 128 -124','var(--ironL)',3); }
  return g;
}
// кінокотушка: центр у (0,0), радіус 42; tail — хвіст плівки; g.reel — сама бобіна (крутити навколо '0 0')
function filmReel(parent,x,y,s,o={}){
  const {tail=true, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), f1=v=>Math.round(v*10)/10;
  if(tail){ P(g,'M 22 32 Q 58 52 100 40 L 102 53 Q 58 66 14 43 Z','var(--hXD)'); Lm(g,'M 40 46 l 5 1.6 M 54 50 l 5 .8 M 68 51 l 5 -.4 M 82 49 l 5 -1.4'); }
  g.reel=el(g,'g'); F(g.reel, circleD(0,0,34),'var(--hXD)');
  let d=circleD(0,0,42)+' '+rectR(-4,-4,8,8); for(let i=0;i<5;i++){ const a=-Math.PI/2+i/5*Math.PI*2; d+=' '+circleD(f1(Math.cos(a)*24),f1(Math.sin(a)*24),10.5); }
  el(g.reel,'path',{d, fill:'var(--smoke2)', 'fill-rule':'evenodd', class:'e'});
  P(g.reel, circleD(0,0,10),'none','d');
  return g;
}
// джойстик із дротом: (0,0) — низ посередині; wire — дріт ліворуч; g.stick — ручка (хитати rotation навколо svgOrigin '0 -22'), g.wire — дріт (path)
function joystick(parent,x,y,s,o={}){
  const {wire=true, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  g.wire=Ld(g, wire ? 'M -34 -8 Q -52 -8 -58 2 Q -64 12 -78 8 Q -92 4 -100 12 Q -108 20 -124 14' : 'M 0 0');
  g.stick=el(g,'g'); limb(g.stick,'M 0 -22 L 0 -62','var(--ironL)',5); P(g.stick, circleD(0,-67,9.5),'var(--accent)'); F(g.stick, circleD(-3,-70,2.4),'var(--white)');
  P(g,'M -10 -22 Q 0 -36 10 -22 Z','var(--shoe)');
  P(g, rrectD(-27,-24,54,9,3),'var(--ironD)'); P(g, rrectD(-35,-17,70,17,4),'var(--glass)');
  P(g, circleD(-19,-24.5,4.2),'var(--accent)','d'); Lm(g,'M 8 -8 L 26 -8');
  return g;
}
// рахунок: центр у (0,0), 120 × 164; title — шапка, amount — сума червоним; rows — рядків; g.amount — сума (text)
function bill(parent,x,y,s,o={}){
  const {title='INVOICE', amount='$40,000', rows=4, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  { let d='M -60 -82 L 60 -82 L 60 76'; for(let i=0;i<10;i++) d+=` L ${60-i*12-6} ${i%2?76:82} L ${60-(i+1)*12} 76`; P(g,d+' Z','var(--white)'); }
  TX(g,0,-58,title,+Math.min(17,104/(Math.max(3,title.length)*.72)).toFixed(1),{font:'Golos Text',ls:1}); Ld(g,'M -48 -48 L 48 -48');
  { let d=''; for(let i=0;i<rows;i++){ const yy=-32+i*14; d+=`M -48 ${yy} L ${[6,-4,12,0][i%4]} ${yy} M 28 ${yy} L 48 ${yy} `; } Ld(g,d); }
  Ld(g,'M -48 30 L 48 30');
  g.amount=TX(g,0,58,amount,+Math.min(24,108/(Math.max(3,amount.length)*.62)).toFixed(1),{font:'Golos Text',fill:'var(--accent)'});
  return g;
}
// сувій, що розкочується праворуч: (0,0) — лівий валик посередині; len — повна довжина, h — висота; text — напис;
// open — частка розгортання 0..1; g.pose.open твіниться: gsap.set(scr.pose,{open:0}); T(scr.pose,{open:1,duration:1.2},at); g.paper, g.roll (правий валик), g.text
let _kitClipN=0;
function paperScroll(parent,x,y,s,o={}){
  const {len=420, h=70, text='', open=1, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), id='kitClip'+(++_kitClipN), cr=el(el(g,'clipPath',{id}),'rect',{x:0,y:-h/2-4,width:len,height:h+8});
  g.paper=P(g, rectD(0,-h/2,len,h),'var(--white)');
  const inner=el(g,'g',{'clip-path':`url(#${id})`}); Ld(inner,`M 6 ${-h/2+7} L ${len-6} ${-h/2+7} M 6 ${h/2-7} L ${len-6} ${h/2-7}`);
  g.text=TX(inner,len/2,h*.17,text,+Math.min(h*.5,(len-60)/(Math.max(1,text.length)*.66)).toFixed(1),{font:'Podkova',ls:2});
  const roll=q=>{ P(q, rrectD(-9,-h/2-7,18,h+14,8),'var(--hD)'); Lm(q,`M -3 ${-h/2} L -3 ${h/2}`); for(const yy of [-h/2-10,h/2+10]) P(q, circleD(0,yy,5.5),'var(--hXD)','d'); };
  roll(el(g,'g')); g.roll=el(g,'g'); roll(g.roll);
  let v=open; const put=()=>{ const L=Math.max(0,Math.min(1,v))*len; g.paper.setAttribute('d',rectD(0,-h/2,+L.toFixed(1),h)); cr.setAttribute('width',+Math.max(0,L-4).toFixed(1)); g.roll.setAttribute('transform',`translate(${+L.toFixed(1)} 0)`); };
  _pose(g,'open',()=>v,n=>{ v=+n||0; put(); }); put();
  return g;
}
// латка-нашивка зі стібками: центр у (0,0), w × h; tone — тканина; rot — поворот
function clothPatch(parent,x,y,s,o={}){
  const {w=64, h=46, tone='var(--hL)', rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  P(g, rrectD(-w/2,-h/2,w,h,6),tone);
  el(g,'path',{d:rrectD(-w/2+5,-h/2+5,w-10,h-10,3), fill:'none'},'stroke:var(--line);stroke-width:calc(var(--lw) * .55);stroke-dasharray:5 4;stroke-linecap:round');
  return g;
}

/* ---- kit 1.3.0: ракета, фотознімок, пожежна машина ---- */
// ракета носом угору: (0,0) — низ сопла (земля, стартовий стіл); rot — нахил у градусах навколо (0,0);
// type: icbm (Minuteman, ≈ 300 заввишки, три ступені, без крил) | sam (зенітна, ≈ 230, прискорювач із великими крилами);
// flame — вогонь під соплом (g.flame, opacity 0, доки не flame); g.booster — прискорювач sam (можна відкинути), g.body — уся ракета без вогню
function missile(parent,x,y,s,o={}){
  if(o.type==='slam' || o.type==='burevestnik') return _cruise(parent,x,y,s,o);   // 1.9.0: крилаті ракети (нижче, розділ kit 1.9.0)
  const {type='icbm', flame=false, rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  g.flame=el(g,'g',{},flame?'':'opacity:0'); g.body=el(g,'g'); const b=g.body;
  if(type==='sam'){
    P(g.flame,'M -9 0 Q -12 44 0 96 Q 12 44 9 0 Z','var(--flame)'); P(g.flame,'M -5 0 Q -6.5 28 0 60 Q 6.5 28 5 0 Z','var(--flameLt)','d');
    g.booster=el(b,'g');
    for(const k of [-1,1]) P(g.booster,`M ${k*11} -8 L ${k*38} -4 L ${k*38} -20 L ${k*11} -52 Z`,'var(--ironL)');
    P(g.booster,'M -8 0 L -10 -9 L 10 -9 L 8 0 Z','var(--ironXD)','d');
    P(g.booster, rrectD(-12,-76,24,68,3),'var(--smoke2)'); Ld(g.booster,'M 0 -8 L 0 -48 M -12 -64 L 12 -64');
    P(g.booster, rrectD(-2.5,-50,5,44,2),'var(--ironM)','d');                               // переднє крило ребром
    for(const k of [-1,1]){ P(b,`M ${k*8} -96 L ${k*24} -104 L ${k*24} -124 L ${k*8} -146 Z`,'var(--ironL)'); P(b,`M ${k*7} -186 L ${k*15} -188 L ${k*15} -196 L ${k*7} -204 Z`,'var(--ironL)'); }
    P(b,'M -9 -76 L -9 -200 Q -8 -220 0 -232 Q 8 -220 9 -200 L 9 -76 Z','var(--hL)');
    P(b,'M -8.6 -202 Q -7.5 -219 0 -232 Q 7.5 -219 8.6 -202 Z','var(--ironD)');
    Ld(b,'M -9 -160 L 9 -160'); P(b, rrectD(-2,-146,4,50,2),'var(--ironM)','d'); P(b, rrectD(-1.6,-204,3.2,18,1.6),'var(--ironM)','d');
    return g;
  }
  P(g.flame,'M -14 0 Q -19 62 0 134 Q 19 62 14 0 Z','var(--flame)'); P(g.flame,'M -8 0 Q -10 40 0 86 Q 10 40 8 0 Z','var(--flameLt)','d');
  P(b,'M -13 0 L -10 -13 L 10 -13 L 13 0 Z','var(--ironXD)');
  P(b, rrectD(-17,-132,34,120,3),'var(--white)'); F(b, rectD(-15.5,-24,31,7),'var(--glass)'); Ld(b,'M 9 -30 L 9 -124');
  P(b,'M -17 -132 L -15 -140 L 15 -140 L 17 -132 Z','var(--ironD)','d');
  P(b, rrectD(-15,-208,30,70,3),'var(--white)'); F(b, rectD(-13.5,-150,27,6),'var(--glass)');
  P(b,'M -15 -208 L -13 -214 L 13 -214 L 15 -208 Z','var(--ironD)','d');
  P(b, rrectD(-13,-252,26,40,3),'var(--white)');
  P(b,'M -13 -250 Q -12 -280 0 -300 Q 12 -280 13 -250 Z','var(--ironD)'); Lm(b,'M -5 -258 Q -4 -276 0 -288');
  return g;
}
// фотознімок із білою рамкою: центр у (0,0); w × h — увесь знімок із рамкою (типово 240 × 180), border — ширина рамки (12), bg — тло кадру, rot — нахил;
// малюй будь-що з kit у g.content: (0,0) — центр кадру, усе зайве обрізається по кадру; g.frame — рамка (path)
function photoPrint(parent,x,y,s,o={}){
  const {w=240, h=180, border=12, bg='var(--waterLt)', rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), iw=w-border*2, ih=h-border*2, id='kitClip'+(++_kitClipN);
  el(el(g,'clipPath',{id}),'rect',{x:-iw/2, y:-ih/2, width:iw, height:ih});
  g.frame=P(g, rectD(-w/2,-h/2,w,h),'var(--white)');
  F(g, rectD(-iw/2,-ih/2,iw,ih), bg);
  g.content=el(el(g,'g',{'clip-path':`url(#${id})`}),'g');
  P(g, rectD(-iw/2,-ih/2,iw,ih),'none','d');
  return g;
}
// пожежна машина 1960-х, вид збоку: (0,0) — земля під серединою, ніс праворуч, ≈ 230 завдовжки (car ≈ 120); tone — колір (типово accent);
// light — мигалка горить (g.light — сяйво: блимати opacity); g.wheels — колеса; g.ladder — драбина на даху
function fireTruck(parent,x,y,s,o={}){
  const {tone='var(--accent)', flip=false, light=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  F(b, ellD(0,0,116,5),'var(--landDk)');
  const box='M -110 -16 L -110 -80 Q -110 -86 -104 -86 L 38 -86 L 38 -16 Z', cab='M 38 -16 L 38 -88 Q 38 -92 43 -92 L 80 -92 Q 88 -92 92 -85 L 106 -58 Q 110 -52 110 -44 L 110 -16 Z';
  P(b,box,tone); P(b,cab,tone);
  F(b,'M -108.6 -52 L 108.6 -52 L 108.6 -46 L -108.6 -46 Z','var(--white)'); P(b,box,'none'); P(b,cab,'none');
  Ld(b,'M -74 -84 L -74 -54 M -38 -84 L -38 -54 M 2 -84 L 2 -54 M -74 -44 L -74 -18 M -38 -44 L -38 -18 M 2 -44 L 2 -18');
  P(b, circleD(-56,-68,11),'var(--glass)','d'); P(b, circleD(-56,-68,4.5),'var(--hL)','d');                  // котушка рукава
  P(b,'M 48 -84 L 79 -84 Q 83 -84 85 -80 L 97 -58 L 48 -58 Z','var(--glass)','d'); F(b,'M 53 -80 L 60 -80 L 53 -67 L 50 -67 Z','var(--hXD)');
  Ld(b,'M 64 -44 L 64 -18 M 68 -40 L 76 -40');
  P(b, rrectD(102,-25,12,7,2),'var(--hL)','d'); P(b, circleD(105,-36,3.5),'var(--flameLt)','d'); P(b, rrectD(-114,-25,10,7,2),'var(--hL)','d');
  g.ladder=el(b,'g'); Ld(g.ladder,'M -92 -90 L -92 -86 M 18 -90 L 18 -86');
  P(g.ladder, rectD(-118,-98,150,8),'none','d'); { let d=''; for(let lx=-106; lx<30; lx+=12) d+=`M ${lx} -98 L ${lx} -90 `; Ld(g.ladder,d); }
  g.light=el(b,'g',{},light?'':'opacity:0'); P(g.light, polyD(starPts(62,-99,26,8,8)),'var(--flameLt)','d');
  P(b,'M 55 -92 L 55 -97 Q 55 -104 62 -104 Q 69 -104 69 -97 L 69 -92 Z','var(--ember)'); F(b,'M 58 -98.5 L 60 -101.5 L 62 -101.5 L 59.5 -97.5 Z','var(--white)');
  g.wheels=[-80,-50,76].map(wx=>{ const q=el(b,'g'); P(q, circleD(wx,-14,14),'var(--glass)'); P(q, circleD(wx,-14,5.6),'var(--hL)','d'); return q; });
  return g;
}

/* ---- декорації ---- */
// море з хвилями: (0,0) — лівий край лінії горизонту; w × h; rows — рядів гребенів; g.rows — ряди (зсувати по x для руху)
function sea(parent,x,y,s,o={}){
  const {w=1920, h=320, rows=6, tone='var(--water)', lite='var(--waterLt)', lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  { const n=Math.max(1,Math.round(w/96)), q=+(w/n/4).toFixed(2); let d=`M 0 ${h} L 0 0`; for(let i=0;i<n;i++) d+=` q ${q} -7 ${q*2} 0 t ${q*2} 0`; P(g,d+` L ${w} ${h} Z`,tone); }
  g.rows=[];
  for(let r=0;r<rows;r++){ const q=el(g,'g'), yy=+(22+(h-50)*Math.pow(r/Math.max(1,rows-1),1.5)).toFixed(1), ww=24+r*7; g.rows.push(q); let d='';
    for(let xx=14+(r%2)*70; xx<w-ww-14; xx+=ww*3.4+rr(0,ww*2)) d+=`M ${xx.toFixed(1)} ${yy} q ${ww/2} ${-5-r*.7} ${ww} 0 q ${-ww/2} ${2.5+r*.35} ${-ww} 0 Z `;
    F(q,d,lite); }
  return g;
}
// маяк: (0,0) — основа; lit — горить; g.beam — промінь (opacity 0, доки не lit; крутити scaleX), g.lamp — вогонь
function lighthouse(parent,x,y,s,o={}){
  const {lit=false, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), hw=t=>21-8*t, yy=t=>-22-130*t;
  g.beam=el(g,'g',{},lit?'':'opacity:0'); el(g.beam,'path',{d:'M 8 -167 L 250 -204 L 250 -124 Z', class:'n'},'fill:var(--flameLt);opacity:.45');
  P(g,'M -50 0 Q -44 -22 -20 -25 L 22 -25 Q 44 -21 52 0 Z','var(--stone)'); Ld(g,'M -30 -12 q 8 -6 16 0 M 14 -10 q 8 -5 15 1');
  const tower=`M ${-hw(0)} ${yy(0)} L ${-hw(1)} ${yy(1)} L ${hw(1)} ${yy(1)} L ${hw(0)} ${yy(0)} Z`;
  P(g,tower,'var(--white)');
  for(const [a,c] of [[.2,.42],[.62,.84]]) F(g,`M ${-hw(a)+1.5} ${yy(a)} L ${-hw(c)+1.5} ${yy(c)} L ${hw(c)-1.5} ${yy(c)} L ${hw(a)-1.5} ${yy(a)} Z`,'var(--accent)');
  P(g,tower,'none');
  P(g, archD(-6,-48,12,26),'var(--hXD)','d'); P(g, rrectD(-4,-104,8,13,3),'var(--glass)','d');
  P(g, rectD(-21,-159,42,7),'var(--hD)'); Ld(g,'M -19 -169 L 19 -169 M -19 -169 L -19 -159 M 19 -169 L 19 -159 M -9 -169 L -9 -159 M 9 -169 L 9 -159');
  P(g, rectD(-11,-181,22,22),'var(--glass)'); g.lamp=el(g,'g',{},lit?'':'opacity:0'); F(g.lamp, rectD(-9.5,-179.5,19,19),'var(--flameLt)'); Lm(g,'M -4 -180 L -4 -160 M 4 -180 L 4 -160');
  P(g,'M -16 -181 L 0 -200 L 16 -181 Z','var(--roof)'); P(g, circleD(0,-203,3.4),'var(--hM)','d');
  return g;
}
// японський будиночок із вигнутим черепичним дахом: (0,0) — земля посередині; w × h стіни; tone — стіна, roofTone — дах
function jpHouse(parent,x,y,s,o={}){
  const {w=120, h=64, tone='var(--wall)', roofTone='var(--glass)', lw=3} = o;
  const g=G(parent,x,y,s,{},lw), f1=v=>Math.round(v*10)/10, X=w/2;
  P(g, rectD(-X,-h,w,h),tone); F(g, rectD(-X+1.5,-13,w-3,11.5),'var(--wall2)'); Ld(g,`M ${-X} -13 L ${X} -13`);
  P(g, rectD(f1(-X*.62),f1(-h*.7),f1(w*.26),f1(h*.7)),'var(--hL)','d'); Ld(g,`M ${f1(-X*.36)} ${f1(-h*.7)} L ${f1(-X*.36)} 0 M ${f1(-X*.62)} ${f1(-h*.46)} L ${f1(-X*.1)} ${f1(-h*.46)} M ${f1(-X*.62)} ${f1(-h*.23)} L ${f1(-X*.1)} ${f1(-h*.23)}`);
  P(g, rectD(f1(X*.14),f1(-h*.68),f1(w*.3),f1(h*.36)),'var(--glass)','d'); Lm(g,`M ${f1(X*.44)} ${f1(-h*.66)} L ${f1(X*.44)} ${f1(-h*.34)}`);
  const top=-h-38, d=`M ${-X-18} ${-h+3} Q ${-X-8} ${-h-5} ${-X+6} ${-h-9} L ${f1(-X*.56)} ${top} L ${f1(X*.56)} ${top} L ${X-6} ${-h-9} Q ${X+8} ${-h-5} ${X+18} ${-h+3} Z`;
  P(g,d,roofTone);
  { let l=''; for(let i=1;i<7;i++){ const t=i/7, bx=f1(-X-8+(w+16)*t), tx=f1(-X*.56+X*1.12*t); l+=`M ${bx} ${-h-3} L ${tx} ${top+4} `; } Lm(g,l); }
  P(g, rrectD(f1(-X*.56-6),top-6,f1(X*1.12+12),9,4),roofTone);
  return g;
}
// японське містечко: ряд будиночків (сідовані розміри й тони) і маяк на мисі праворуч: (0,0) — лівий край землі; w — ширина, n — будиночків;
// g.houses — будиночки, g.lighthouse — маяк (його g.beam, g.lamp), або null
function jpTown(parent,x,y,s,o={}){
  const {w=700, n=5, light=true, lit=false, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), k=lw/s, TW=['var(--wall)','var(--wall2)','var(--hL)','var(--white)'], TR=['var(--glass)','var(--hXD)','var(--ironD)'];
  const span=light?w-150:w; g.houses=[];
  for(let i=0;i<n;i++){ const hw=span/n, sc=rr(.78,1), cx=hw*(i+.5)+rr(-8,8);
    g.houses.push(jpHouse(g,cx,i%2?-10:0,sc,{w:Math.min(150,hw/sc*.86), h:rr(52,70), tone:TW[i%4], roofTone:TR[i%3], lw:k})); }
  g.lighthouse=null;
  if(light){ P(g,`M ${w-160} 0 Q ${w-120} -40 ${w-70} -44 Q ${w-20} -40 ${w} 0 Z`,'var(--hill2)'); g.lighthouse=lighthouse(g,w-70,-40,.9,{lit,lw:k}); }
  return g;
}
// радянський барак (type:'barrack' — довгий деревʼяний, з пічними трубами) або панелька (type:'panel', floors поверхів): (0,0) — земля посередині; w — ширина
function barrack(parent,x,y,s,o={}){
  const {w=420, type='barrack', floors=5, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), X=w/2, f1=v=>Math.round(v*10)/10;
  F(g, ellD(0,1,X+20,7),'var(--landDk)');
  if(type==='panel'){ const fh=40, h=floors*fh+14, cols=Math.max(2,Math.round(w/64)), cw=w/cols;
    P(g, rectD(-X,-h,w,h),'var(--wall2)'); F(g, rectD(-X+1.5,-13,w-3,11.5),'var(--smoke2)');
    { let d=''; for(let f=0;f<=floors;f++) d+=`M ${-X} ${-14-f*fh} L ${X} ${-14-f*fh} `; for(let c=1;c<cols;c++) d+=`M ${f1(-X+c*cw)} ${-h} L ${f1(-X+c*cw)} -14 `; Ld(g,d); }
    for(let f=0;f<floors;f++) for(let c=0;c<cols;c++){ const cx=f1(-X+(c+.5)*cw), ty=-14-(f+1)*fh+9;
      if(f===0 && c%3===1){ P(g, rectD(cx-10,-40,20,40),'var(--hXD)','d'); P(g, rectD(cx-16,-46,32,6),'var(--hD)','d'); continue; }
      P(g, rectD(cx-11,ty,22,21),'var(--glass)','d'); Lm(g,`M ${cx} ${ty+2} L ${cx} ${ty+19}`);
      if(c%3===0 && f>0) P(g, rectD(cx-15,ty+17,30,9),'var(--hL)','d'); }
    P(g, rectD(-X-5,-h-8,w+10,9),'var(--hD)'); Ld(g,`M ${f1(X*.4)} ${-h-8} L ${f1(X*.4)} ${-h-40} M ${f1(X*.4-9)} ${-h-32} L ${f1(X*.4+9)} ${-h-32} M ${f1(X*.4-6)} ${-h-24} L ${f1(X*.4+6)} ${-h-24}`);
    return g; }
  for(const cx of [-X*.5,X*.42]){ P(g, rectD(f1(cx-8),-150,16,40),'var(--roofDk)'); P(g, rectD(f1(cx-11),-154,22,6),'var(--hXD)','d'); }
  P(g, rectD(-X,-84,w,84),'var(--hM)'); { let d=''; for(let yy=-70; yy<-4; yy+=14) d+=`M ${-X} ${yy} L ${X} ${yy} `; Ld(g,d); }
  P(g,`M ${-X-12} -84 L ${-X+16} -124 L ${X-16} -124 L ${X+12} -84 Z`,'var(--roofDk)'); Lm(g,`M ${-X+4} -98 L ${X-4} -98 M ${-X+12} -111 L ${X-12} -111`);
  const n=Math.max(2,Math.floor(w/70));
  for(let i=0;i<n;i++){ const cx=f1(-X+w*(i+.5)/n); if(i===Math.floor(n/2)){ P(g, rectD(cx-13,-56,26,56),'var(--hXD)'); Lm(g,`M ${cx} -52 L ${cx} -4`); P(g, rectD(cx-19,-3,38,5),'var(--stone)','d'); continue; }
    P(g, rectD(cx-14,-66,28,30),'var(--glass)','d'); Lm(g,`M ${cx} -64 L ${cx} -38 M ${cx-12} -51 L ${cx+12} -51`); P(g, rectD(cx-17,-36,34,5),'var(--hL)','d'); }
  return g;
}
// ялина: (0,0) — основа стовбура, висота ≈ 150; snow — сніг на гілках; tone — хвоя
function spruce(parent,x,y,s,o={}){
  const {snow=true, tone='var(--leafDk)', lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  P(g, rectD(-4.5,-18,9,18),'var(--hD)');
  for(let i=0;i<3;i++){ const y0=-14-i*34, hw=40-i*9;
    P(g,`M ${-hw} ${y0} L 0 ${y0-56} L ${hw} ${y0} Q ${hw*.5} ${y0+7} 0 ${y0+2} Q ${-hw*.5} ${y0+7} ${-hw} ${y0} Z`,tone);
    if(snow){ const a=hw*.5, yb=y0-28; P(g,`M ${-a} ${yb} L 0 ${y0-56} L ${a} ${yb} Q ${a*.62} ${yb+7} ${a*.3} ${yb} Q 0 ${yb+8} ${-a*.34} ${yb} Q ${-a*.66} ${yb+7} ${-a} ${yb} Z`,'var(--white)','d'); } }
  return g;
}
// тайга: смуга ялин у два ряди (далекий світліший): (0,0) — лівий край землі; w — ширина, n — ялин у ближньому ряду; snow — сніг і замет під ногами; g.trees — ялини
function taiga(parent,x,y,s,o={}){
  const {w=1200, n=12, snow=true, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), k=lw/s; g.trees=[];
  for(let i=0;i<n+1;i++) g.trees.push(spruce(g, w*(i+rr(.1,.6))/(n+1), -14, rr(.62,.8), {snow, tone:'var(--leaf)', lw:k}));
  if(snow){ const m=Math.max(1,Math.round(w/120)), q=+(w/m/4).toFixed(2); let d='M 0 14 L 0 -8'; for(let i=0;i<m;i++) d+=` q ${q} -9 ${q*2} 0 t ${q*2} 0`; P(g,d+` L ${w} 14 Z`,'var(--white)'); }
  for(let i=0;i<n;i++) g.trees.push(spruce(g, w*(i+rr(.25,.75))/n, rr(2,10), rr(.9,1.2), {snow, lw:k}));
  return g;
}
// нічна пустеля — готове тло: (0,0) — лівий верхній кут, w × h; horizon — частка висоти до обрію; stars — зірок; moon — місяць;
// g.stars — зірки (блимати opacity), g.moon, g.dunes — дюни (три смуги)
function nightDesert(parent,x,y,s,o={}){
  const {w=1920, h=1080, horizon=.62, stars=70, moon=true, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), hz=h*horizon, f1=v=>Math.round(v*10)/10;
  F(g, rectD(-60,-60,w+120,hz+100),'var(--night4)'); F(g, rectD(-60,f1(hz*.5),w+120,f1(hz*.5+40)),'var(--night3)');
  g.stars=[]; for(let i=0;i<stars;i++){ const sx=f1(rr(10,w-10)), sy=f1(rr(10,hz-40)), big=i%9===0;
    g.stars.push(big ? F(g, polyD(starPts(sx,sy,7,1.8,4)),'var(--hL)') : F(g, circleD(sx,sy,f1(rr(1.1,2.4))),'var(--hL)')); }
  g.moon=el(g,'g'); if(moon){ P(g.moon, circleD(f1(w*.82),f1(hz*.24),38),'var(--hL)'); F(g.moon, circleD(f1(w*.82-12),f1(hz*.24-8),7),'var(--hM)'); F(g.moon, circleD(f1(w*.82+10),f1(hz*.24+12),5),'var(--hM)'); }
  g.dunes=[];
  [[hz,70,300,'var(--night2)'],[hz+(h-hz)*.3,90,380,'var(--night1)'],[hz+(h-hz)*.62,110,460,'var(--mudLt)']].forEach(([y0,amp,step0,tone],j)=>{
    const q=el(g,'g'), m=Math.max(2,Math.round((w+120)/step0)), step=(w+120)/m; g.dunes.push(q); let d=`M -60 ${h+60} L -60 ${f1(y0)}`, c='';
    for(let i=0, xx=-60; i<m; i++, xx=f1(-60+i*step)){ const top=f1(y0-amp*(.4+.6*rnd())), e=f1(y0-amp*.1*rnd()); d+=` Q ${f1(xx+step*.42)} ${top} ${f1(xx+step)} ${e}`;
      if(j>0) c+=`M ${f1(xx+step*.2)} ${f1(top+(y0-top)*.56)} Q ${f1(xx+step*.4)} ${f1(top+6)} ${f1(xx+step*.62)} ${f1(top+(y0-top)*.5)} `; }
    P(q,d+` L ${w+60} ${h+60} Z`,tone); if(c) el(q,'path',{d:c, fill:'none'},'stroke:var(--land);stroke-width:calc(var(--lw) * .55);stroke-linecap:round;opacity:.4'); });
  return g;
}
// кабінет / ситуаційна кімната — готове тло: (0,0) — лівий верхній кут, w × h; clocks — підписи годинників; table:false — без столу;
// g.map — настінна мапа (g.map.content — шар поверх суші, координати від центру мапи), g.clocks, g.table — стіл (стільниця на y ≈ h·0,77)
function situationRoom(parent,x,y,s,o={}){
  const {w=1920, h=1080, clocks=['MOSCOW','TOKYO','WASHINGTON'], table=true, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), f1=v=>Math.round(v*10)/10, k=lw/s;
  F(g, rectD(0,0,w,h),'var(--wall2)');
  P(g, rectD(-10,f1(h*.6),w+20,f1(h*.42)),'var(--desk)'); { let d=''; for(let xx=w*.04; xx<w; xx+=w*.115) d+=rrectD(f1(xx),f1(h*.635),f1(w*.085),f1(h*.17),6)+' '; el(g,'path',{d, fill:'var(--deskDk)', class:'d'}); }
  P(g, rectD(-10,f1(h*.585),w+20,f1(h*.022)),'var(--deskDk)');
  const mw=w*.5, mh=h*.4, mx=w*.36, my=h*.32;
  g.map=el(g,'g',{transform:`translate(${f1(mx)} ${f1(my)})`});
  P(g.map, rectD(f1(-mw/2-16),f1(-mh/2-16),f1(mw+32),f1(mh+32)),'var(--roof)'); Lm(g.map, rectD(f1(-mw/2-9),f1(-mh/2-9),f1(mw+18),f1(mh+18)));
  P(g.map, rectD(f1(-mw/2),f1(-mh/2),f1(mw),f1(mh)),'var(--white)');
  { let d=''; for(let i=1;i<6;i++) d+=`M ${f1(-mw/2+mw*i/6)} ${f1(-mh/2+4)} L ${f1(-mw/2+mw*i/6)} ${f1(mh/2-4)} `; for(let i=1;i<4;i++) d+=`M ${f1(-mw/2+4)} ${f1(-mh/2+mh*i/4)} L ${f1(mw/2-4)} ${f1(-mh/2+mh*i/4)} `;
    el(g.map,'path',{d, fill:'none'},'stroke:var(--hL);stroke-width:calc(var(--lw) * .55)'); }
  const U=(px,py)=>`${f1(px*mw/2)} ${f1(py*mh/2)}`, land=a=>'M '+a.map(([px,py])=>U(px,py)).join(' L ')+' Z';
  P(g.map, [land([[-.9,-.62],[-.62,-.74],[-.42,-.6],[-.5,-.3],[-.62,-.06],[-.7,-.24],[-.84,-.3]]), land([[-.6,.04],[-.44,.02],[-.36,.3],[-.46,.72],[-.56,.4]]),
    land([[-.16,-.62],[.06,-.7],[.5,-.72],[.86,-.6],[.9,-.34],[.7,-.2],[.62,.02],[.44,-.1],[.3,.1],[.18,-.14],[.02,-.2],[-.1,-.36]]), land([[-.1,-.1],[.1,-.08],[.16,.2],[.06,.62],[-.04,.3],[-.14,.1]]),
    land([[.6,.36],[.8,.3],[.86,.52],[.68,.6]])].join(' '),'var(--hL)','d');
  g.map.content=el(g.map,'g');
  for(const [px,py] of [[-mw/2-8,-mh/2-8],[mw/2+8,-mh/2-8],[-mw/2-8,mh/2+8],[mw/2+8,mh/2+8]]) P(g.map, circleD(f1(px),f1(py),5),'var(--hM)','d');
  g.clocks=clocks.map((t,i)=>{ const q=el(g,'g'), cx=f1(w*.74+i*w*.085), cy=f1(h*.17), r=f1(w*.026); clock(q,cx,cy,r); TX(q,cx,f1(cy+r+30),t,f1(w*.0085),{font:'Golos Text',fill:'var(--hXD)',ls:1}); return q; });
  for(const lx of [w*.2,w*.6]){ Ld(g,`M ${f1(lx)} 0 L ${f1(lx)} ${f1(h*.05)}`); P(g,`M ${f1(lx-46)} ${f1(h*.085)} L ${f1(lx-22)} ${f1(h*.05)} L ${f1(lx+22)} ${f1(h*.05)} L ${f1(lx+46)} ${f1(h*.085)} Z`,'var(--glass)'); F(g, ellD(f1(lx),f1(h*.087),30,5),'var(--flameLt)'); }
  g.table=el(g,'g');
  if(table){ P(g.table,`M ${f1(w*.06)} ${f1(h*.93)} L ${f1(w*.13)} ${f1(h*.77)} L ${f1(w*.87)} ${f1(h*.77)} L ${f1(w*.94)} ${f1(h*.93)} Z`,'var(--woodLt)'); Lm(g.table,`M ${f1(w*.15)} ${f1(h*.79)} L ${f1(w*.85)} ${f1(h*.79)}`);
    P(g.table, rectD(f1(w*.06),f1(h*.93),f1(w*.88),f1(h*.09)),'var(--woodDk)'); }
  return g;
}

/* ---- стандартний рух обʼєктів бібліотеки (хода, тулуб, колеса, пара, голова пса, дерево) — викликати з live(g) ---- */
// g — ЗАГАЛЬНИЙ ЧАС (перший параметр live(g, cx, cy, s)), а не фігурка. До 1.2.0 виклик libLive(фігурка) або libLive() давав
// rotate(NaN …) у ногах і тулубі всіх фігурок; тепер будь-що, крім числа, замінюється загальним часом.
// Хода: ноги .pLegL/.pLegR (person з walk, trooper walk:'live', child walk) гойдаються із силою fig.pose.walk (0 — стоїть, 1 — іде) і темпом fig.pose.pace.
function libLive(g) {
  if (typeof g !== 'number' || !isFinite(g)) g = PART_START + tl.time();
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d), amp = f => num(f.pose && f.pose.walk, 1), pace = f => num(f.pose && f.pose.pace, 8);
  const hip = l => (l.dataset.hip ? +l.dataset.hip : -32);
  const st = $('steamG'); if (st) [...st.children].forEach((c, i) => { const ph = (g * 18 + i * 40) % 60; c.setAttribute('transform', `translate(0 ${-ph * .9}) scale(${1 + ph * .02})`); c.setAttribute('opacity', Math.max(0, 1 - ph / 55)); });
  const st2 = $('shipSteamG'); if (st2) [...st2.children].forEach((c, i) => { const ph = (g * 14 + i * 45) % 60; c.setAttribute('transform', `translate(${Math.sin(g + i) * 3} ${-ph * .8})`); c.setAttribute('opacity', Math.max(0, 1 - ph / 50)); });
  const tw = $('treeSway'); if (tw) tw.setAttribute('transform', `rotate(${Math.sin(g * .6) * 1.2} -20 980)`);
  document.querySelectorAll('.pBody').forEach(b => { const px = +b.parentElement.dataset.px || 0; b.setAttribute('transform', `rotate(${Math.sin(g * 1.4 + px * .05) * 1.6} 0 -32)`); });
  const dh = $('dogHead'); if (dh) dh.setAttribute('transform', `rotate(${Math.sin(g * 2.2) * 12} 16 -12)`);
  const wA = $('wheelA'); if (wA) wA.setAttribute('transform', `rotate(${g * 70} 70 10)`);
  const wB = $('wheelB'); if (wB) wB.setAttribute('transform', `rotate(${g * 70} -30 10)`);
  const cwA = $('cartWheel'); if (cwA) cwA.setAttribute('transform', `rotate(${g * 150} 0 -30)`);
  document.querySelectorAll('.pLegL').forEach(l => { const f = l.parentElement, px = +f.dataset.px || 0; l.setAttribute('transform', `rotate(${Math.sin(g * pace(f) + px * .1) * 28 * amp(f)} 0 ${hip(l)})`); });
  document.querySelectorAll('.pLegR').forEach(l => { const f = l.parentElement, px = +f.dataset.px || 0; l.setAttribute('transform', `rotate(${Math.sin(g * pace(f) + px * .1 + Math.PI) * 28 * amp(f)} 0 ${hip(l)})`); });
  document.querySelectorAll('.oxLegA').forEach(l => { const lx = +l.dataset.lx || 0; l.setAttribute('transform', `rotate(${Math.sin(g * 7) * 20} ${lx} -40)`); });
  document.querySelectorAll('.oxLegB').forEach(l => { const lx = +l.dataset.lx || 0; l.setAttribute('transform', `rotate(${Math.sin(g * 7 + Math.PI) * 20} ${lx} -40)`); });
}

/* ====================================================================================================
   Kit 1.5.0 (відео про Operation Paul Bunyan, Корея 1976). Усе нове — окремі функції в кінці файлу; наявні не змінювались
   (єдине дотичне: _flagEmblemOf/_flagEmblem знають три нові емблеми, для старих прапорів результат той самий).
   Нових кольорів немає — лише var(--токени); товщини ліній ті самі (LWc, .e/.d/.m, limb).
   ==================================================================================================== */

/* ---- прапори Кореї (FLAG_* для flagTile/flagPole; емблема підставляється сама) ---- */
const FLAG_UN = ['var(--water)'];                                                        // ООН: світло-блакитне поле (water), біла емблема
const FLAG_KR = ['var(--white)'];                                                        // Південна Корея: біле поле, тегеук, чотири триграми
const FLAG_KP = ['var(--glass)','var(--white)','var(--accent)','var(--white)','var(--glass)'];   // КНДР: синя-біла-червона-біла-синя, червона смуга добудовується емблемою
function _flagEmblem15(c,emblem,q){
  const {ex,ey,k,x0,y0,dir,ch,w,yo} = q, f1=v=>Math.round(v*10)/10;
  if(emblem==='un'){
    const r=ch*.4, rot=(a0,l,wd,cx,cy,t)=>polyD([[cx+Math.cos(t)*l,cy+Math.sin(t)*l],[cx-Math.sin(t)*wd,cy+Math.cos(t)*wd],[cx-Math.cos(t)*l,cy-Math.sin(t)*l],[cx+Math.sin(t)*wd,cy-Math.cos(t)*wd]].map(([a,b])=>[f1(a),f1(b)]));
    F(c, circleD(f1(ex),f1(ey),f1(r*.62)),'var(--white)');
    Ld(c, ellD(f1(ex),f1(ey),f1(r*.62*.5),f1(r*.62))+` M ${f1(ex-r*.62)} ${f1(ey)} L ${f1(ex+r*.62)} ${f1(ey)} M ${f1(ex)} ${f1(ey-r*.62)} L ${f1(ex)} ${f1(ey+r*.62)}`);
    let d=''; for(const sx of [-1,1]) for(let i=0;i<7;i++){ const a=(35+i*13)*Math.PI/180, R=r*.9, px=ex+sx*Math.cos(a)*R, py=ey+Math.sin(a)*R;   // лавровий вінок знизу з обох боків
      d+=rot(0,r*.16,r*.07,px,py,sx*(a+Math.PI/2)*1)+' '; }
    F(c,d,'var(--white)');
  }
  else if(emblem==='kr'){
    const R=ch*.22, th=-33.7*Math.PI/180, ax=ex-R*Math.cos(th), ay=ey-R*Math.sin(th), bx=ex+R*Math.cos(th), by=ey+R*Math.sin(th), h=R/2;
    F(c, `M ${f1(ax)} ${f1(ay)} A ${f1(R)} ${f1(R)} 0 0 1 ${f1(bx)} ${f1(by)} A ${f1(h)} ${f1(h)} 0 0 1 ${f1(ex)} ${f1(ey)} A ${f1(h)} ${f1(h)} 0 0 0 ${f1(ax)} ${f1(ay)} Z`,'var(--accent)');
    F(c, `M ${f1(bx)} ${f1(by)} A ${f1(R)} ${f1(R)} 0 0 1 ${f1(ax)} ${f1(ay)} A ${f1(h)} ${f1(h)} 0 0 1 ${f1(ex)} ${f1(ey)} A ${f1(h)} ${f1(h)} 0 0 0 ${f1(bx)} ${f1(by)} Z`,'var(--glass)');
    const pat=[[1,1,1],[1,0,1],[0,1,0],[0,0,0]], ang=Math.atan2(ch,w), hl=ch*.1, ht=ch*.017, gp=ch*.047;   // 1 — суцільна смуга, 0 — розірвана
    let d=''; [[-1,-1,0],[1,-1,2],[-1,1,1],[1,1,3]].forEach(([sx,sy,pi])=>{ const ux=sx*Math.cos(ang*.9), uy=sy*Math.sin(ang*1.15), L=Math.hypot(ux,uy), nx=ux/L, ny=uy/L, tx=-ny, ty=nx, cx0=ex+sx*w*.3*(w>ch*1.2?.82:1), cy0=ey+sy*ch*.31;
      pat[pi].forEach((solid,i)=>{ const o=(i-1)*gp, cx=cx0+nx*o, cy=cy0+ny*o, seg=(a,b)=>polyD([[cx+tx*a-nx*ht,cy+ty*a-ny*ht],[cx+tx*b-nx*ht,cy+ty*b-ny*ht],[cx+tx*b+nx*ht,cy+ty*b+ny*ht],[cx+tx*a+nx*ht,cy+ty*a+ny*ht]].map(([px,py])=>[f1(px),f1(py)]));
        d += solid ? seg(-hl,hl)+' ' : seg(-hl,-hl*.2)+' '+seg(hl*.2,hl)+' '; }); });
    F(c,d,'var(--shoe)');
  }
  else if(emblem==='kp'){
    const N=12, top=[], bot=[]; for(let i=0;i<=N;i++){ const xx=x0+dir*w*i/N, yy=yo(xx); top.push([f1(xx),f1(y0+ch*.24+yy)]); bot.push([f1(xx),f1(y0+ch*.76+yy)]); }
    F(c, polyD([...top,...bot.reverse()]),'var(--accent)');
    const cx=x0+dir*w*.34, cy=y0+ch/2+yo(cx), r=ch*.17;
    P(c, circleD(f1(cx),f1(cy),f1(r)),'var(--white)','d'); F(c, polyD(starPts(f1(cx),f1(cy),f1(r*.92),f1(r*.38))),'var(--accent)');
  }
}

/* ---- тополя ---- */
// poplar: висока вузька крона-колона; (0,0) — основа стовбура, висота ≈ 355. Групи: g.fall — усе, що падає (стовбур + g.branches + g.crown),
// g.crown — крона (ховати/зменшувати), g.branches — нижні гілки (g.limbs — кожна окремо; «підрізати»: T(l, {scale: 0, opacity: 0, svgOrigin: …})), g.stump — пеньок (opacity 0, доки не state:'stump').
// Падіння: T(t.fall, {rotation: 84, svgOrigin: '4 -4', duration: 1.4, ease: 'power2.in'}, at); потім T(t.stump, {opacity: 1}, at) — пеньок. state:'stump' — дерево вже зрубане: лише пеньок (fall приховано).
// cut:'saw' (рівний зріз) | 'axe' (зубчастий, V-зарубка). Крона tone — як у tree/spruce.
function poplar(parent,x,y,s,o={}){
  const {state='full', cut='saw', tone='var(--leaf)', trunk='var(--hD)', lw=3} = o;
  const g=G(parent,x,y,s,{},lw), hide=(q,on)=>{ if(!on) q.setAttribute('style','opacity:0'); return q; };
  F(g, ellD(4,1,34,6),'var(--landDk)');
  g.stump=hide(el(g,'g'), state==='stump');
  P(g.stump, cut==='axe' ? 'M -15 1 Q -11 -16 -9 -30 L -5 -35 L -2 -29 L 2 -38 L 6 -31 L 10 -36 Q 11 -16 16 1 Z' : 'M -15 1 Q -11 -16 -9 -34 L 9 -34 Q 11 -16 16 1 Z', trunk);
  if(cut!=='axe'){ P(g.stump, ellD(0,-34,9,3.3),'var(--hL)','d'); Ld(g.stump, ellD(0,-34,5,1.8)+' M 0 -34 L 5 -35'); }
  else { F(g.stump,'M -2 -29 L 2 -38 L 6 -31 L 2 -26 Z','var(--hL)'); }
  Ld(g.stump,'M -4 -4 Q -5 -14 -4 -22 M 6 -5 Q 7 -14 5 -24');
  g.fall=hide(el(g,'g'), state!=='stump');
  P(g.fall,'M -15 1 Q -9 -10 -7 -44 L -5 -330 L 5 -330 L 7 -44 Q 9 -10 16 1 Z',trunk);
  Ld(g.fall,'M -3 -4 Q -4 -60 -3 -118 M 4 -8 Q 5 -50 4 -96 M -2 -140 L -2 -190');
  g.branches=el(g.fall,'g'); g.limbs=[];
  [[-1,-62,40,-18],[1,-84,46,-22],[-1,-106,34,-14],[1,-130,30,-12],[-1,-152,26,-10]].forEach(([sx,by,len,rise],i)=>{
    const q=el(g.branches,'g'); g.limbs.push(q);
    limb(q,`M ${sx*3} ${by} Q ${sx*len*.5} ${by-rise*.2} ${sx*len} ${by-rise}`,trunk,4.5);
    blob(q,[[sx*len,by-rise-8,10+(i%2)*2],[sx*(len-12),by-rise-4,8],[sx*(len+7),by-rise-22,8]],tone);
  });
  g.crown=el(g.fall,'g');
  const cr=[[0,-345,8],[-1,-326,13],[2,-304,18],[-2,-278,22],[2,-250,24],[-1,-222,25],[1,-194,24],[-1,-166,21],[0,-142,17],[-9,-262,14],[10,-232,14],[-10,-200,14],[9,-170,12],[-7,-308,10],[8,-288,11],[-7,-140,10],[8,-130,9]];
  blob(g.crown,cr,tone);
  [[-9,-310],[5,-282],[-14,-246],[6,-252],[-6,-210],[8,-196],[-10,-170],[3,-150],[-3,-130]].forEach(([dx,dy])=>Ld(g.crown,`M ${dx} ${dy} q 5 -8 11 -3`));
  F(g.crown,'M -15 -250 Q -20 -230 -15 -210 Q -18 -232 -15 -250 Z M 13 -180 Q 18 -168 13 -150 Q 16 -168 13 -180 Z','var(--leafLt)');
  return g;
}

/* ---- інструменти (у fig.hand і окремо) ---- */
// axe: (0,0) — долоня на руків'ї; голова вгору й вправо (лезо праворуч), руків'я вниз; довжина ≈ 85 (s ≈ .8 під фігурку s = 1);
// у руку: axe(fig.hand, 0, 0, .8, {lw: LWc / sФігурки}); rot — нахил навколо (0,0) (замах — T(fig.arm, …) або rot у обгортці); g.blade — лезо окремо (блиск)
function axe(parent,x,y,s,o={}){
  const {rot=0, flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  limb(b,'M 0 26 L 0 -56','var(--wood)',6.5); P(b, circleD(0,27,4.4),'var(--woodDk)','d'); Ld(b,'M -1 16 L -1 -30');
  P(b,'M -8 -62 L 4 -62 L 4 -40 L -8 -40 Z','var(--ironM)');
  g.blade=el(b,'g'); P(g.blade,'M 4 -64 L 24 -74 Q 31 -52 24 -30 L 4 -40 Z','var(--ironL)'); Lm(g.blade,'M 24 -70 Q 28 -52 23 -35'); Ld(g.blade,'M 8 -56 L 17 -54');
  return g;
}
// chainsaw: (0,0) — верхня ручка (долоня), шина вправо; довжина ≈ 105; g.chain — ланцюг (path із пунктиром: у live() `sw.chain.style.strokeDashoffset = -g*40`),
// g.shake — корпус (дрібна вібрація: T(sw.shake,{y:-1,…})); у руку: chainsaw(fig.hand, 0, 0, .8, {lw: LWc / sФігурки}); run:true — з білою пилкою-стружкою g.chips (opacity 0, доки не run)
function chainsaw(parent,x,y,s,o={}){
  const {rot=0, flip=false, run=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  const w=el(b,'g'); g.shake=w;
  P(w, rrectD(30,14,80,18,9),'var(--ironL)'); Ld(w,'M 38 20 L 100 20 M 38 26 L 100 26');
  g.chain=el(w,'path',{d:'M 34 12.5 L 100 12.5 Q 113 23 100 33.5 L 34 33.5', fill:'none'},'stroke:var(--ironXD);stroke-width:calc(var(--lw) * 1.5);stroke-dasharray:5 4;stroke-linecap:round;stroke-linejoin:round');
  P(w,'M -24 22 Q -24 8 -10 8 L 22 8 Q 34 8 34 20 L 34 34 Q 34 44 22 44 L -10 44 Q -24 44 -24 32 Z','var(--accent)'); F(w,'M -22 36 L 32 36 L 32 38 Q 32 42 22 42.5 L -10 42.5 Q -22 42.5 -22 36 Z','var(--accentDk)');
  Ld(w,'M -14 18 L 22 18 M -14 24 L 22 24'); P(w, rrectD(-4,2,22,8,3),'var(--hD)','d');
  limb(w,'M -18 14 Q -20 0 -4 0 L 12 0 Q 24 0 24 14','var(--shoe)',5);                                   // верхня ручка: тут долоня (0,0 у g)
  P(w, circleD(4,34,3.6),'var(--ironD)','d'); P(w, polyD([[34,32],[44,40],[38,46]]),'var(--ironM)','d');
  g.chips=el(b,'g',{},run?'':'opacity:0'); F(g.chips, circleD(122,18,2.6)+' '+circleD(130,8,2.2)+' '+circleD(128,32,2.4)+' '+circleD(140,20,1.8),'var(--hL)');
  return g;
}

/* ---- гелікоптери ---- */
// helicopter: type 'huey' (UH-1, ≈ 410 завдовжки з хвостом) | 'cobra' (AH-1, вужчий, з крильцями-ракетами); вигляд збоку, ніс праворуч, (0,0) — земля під серединою полозів;
// flip — дзеркало; gear:false — без полозів і тіні (у польоті). tone — корпус (типово оливковий leafDk).
// Групи: g.rotor — головний гвинт (симетричний навколо втулки, крутити як у сторону: у live() `gsap.set(h.rotor, {scaleX: Math.cos(g * 46)})`),
// g.disc — розмитий диск гвинта (opacity 0; показати 0,25–0,4 при розкрутці й сховати сам g.rotor), g.tailRotor — хвостовий гвинт (rotation, крутиться навколо своєї осі),
// g.hub = [x,y] втулки, g.gear — полози, g.door (huey) — зсувні двері (T(h.door,{x:-34})), g.pods (cobra) — ракетні блоки, g.turret (cobra) — підборідна гармата, g.body — корпус.
// 1.13.0: type 'ch53' — важкий транспортний CH-53 (≈ 600 завдовжки, гак підвісу g.hookXY/g.hookAt, гідравлічний шланг g.hose, g.cockpit) — див. _ch53113 наприкінці файлу.
function helicopter(parent,x,y,s,o={}){
  if(o.type==='ch53') return _ch53113(parent,x,y,s,o);   // 1.13.0: окрема гілка, решта типів — рівно як у 1.12.0
  const {type='huey', flip=false, gear=true, tone='var(--leafDk)', cabin=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, dk='var(--ironD)', hub=[-6,type==='cobra'?-132:-166];
  const hide=(q,on)=>{ if(!on) q.setAttribute('style','opacity:0'); return q; };
  if(gear) F(b, ellD(-30,0,170,6),'var(--landDk)');
  g.gear=hide(el(b,'g'),gear);
  g.body=el(b,'g');
  // хвостова балка й кіль (позаду корпусу)
  const tailY=type==='cobra'?-80:-92;
  P(g.body, type==='cobra' ? 'M -100 -86 L -256 -78 L -258 -68 L -100 -62 Z' : 'M -78 -108 L -246 -98 L -248 -86 L -78 -76 Z', tone);
  P(g.body, type==='cobra' ? 'M -232 -78 L -262 -138 L -246 -138 L -214 -77 Z' : 'M -226 -98 L -254 -150 L -238 -150 L -212 -97 Z', tone);
  P(g.body, rrectD(-232,tailY-1,36,6,3),'var(--hD)','d');
  g.tailRotor=el(el(b,'g',{transform:`translate(-250 ${type==='cobra'?-112:-122})`}),'g'); P(g.tailRotor, rrectD(-3,-26,6,52,3),dk); F(g.tailRotor, circleD(0,0,3.4),'var(--hL)');
  if(type==='cobra'){
    P(g.body,'M 148 -46 Q 146 -62 124 -64 L 100 -84 L 70 -86 L 56 -104 L 18 -108 L -30 -98 L -104 -90 L -112 -64 L -30 -48 L 60 -38 Q 120 -36 148 -46 Z',tone);
    P(g.body,'M 142 -50 Q 138 -62 122 -64 L 102 -82 L 86 -82 L 98 -58 Q 120 -50 142 -50 Z','var(--glass)','d'); Lm(g.body,'M 104 -80 L 118 -62');
    P(g.body,'M 80 -88 L 66 -86 L 58 -102 L 28 -105 L 44 -88 Z','var(--glass)','d'); Lm(g.body,'M 46 -100 L 56 -88');
    Ld(g.body,'M 20 -108 L 18 -44 M -30 -98 L -30 -50 M 60 -88 L 60 -40');
    P(g.body,'M -50 -108 L -36 -124 L 10 -125 L 16 -108 Z',tone); P(g.body, rrectD(-62,-112,16,10,4),dk,'d');   // двигун
    g.pods=[]; for(const [px,py] of [[-14,-50],[28,-44]]){ const q=el(b,'g'); g.pods.push(q); P(q, rectD(px-4,py-14,8,16),'var(--ironM)','d'); P(q, rrectD(px-36,py-10,72,18,8),'var(--ironL)'); { let d=''; for(let i=0;i<4;i++) d+=circleD(px+24-i*13,py-1,3)+' '; F(q,d,'var(--ironXD)'); } P(q, rrectD(px+30,py-8,10,14,4),'var(--accentDk)','d'); }
    P(b,'M -2 -64 L 10 -50 L 60 -48 L 62 -58 Z',tone,'d');                                                          // крильце
    g.turret=el(b,'g'); P(g.turret, circleD(130,-32,9),dk); limb(g.turret,'M 134 -30 L 160 -22',dk,4.5); F(g.turret, circleD(130,-32,3),'var(--ironL)');
    if(gear){ for(const cx of [92,-52]){ limb(g.gear,`M ${cx} -40 L ${cx+(cx>0?10:-6)} -8`,dk,4.5); } limb(g.gear,'M -96 -6 L 128 -6',dk,5); limb(g.gear,'M 128 -6 Q 140 -6 146 -16',dk,5); P(g.gear, circleD(-96,-6,3),dk,'d'); }
  } else {
    P(g.body,'M 150 -62 Q 150 -94 118 -110 L 70 -122 L 20 -126 L -40 -122 L -78 -112 L -90 -90 L -90 -52 Q -60 -38 -10 -36 L 90 -36 Q 148 -38 150 -62 Z',tone);
    P(g.body,'M 146 -62 Q 144 -92 116 -108 L 86 -112 L 86 -64 Z','var(--glass)','d'); Lm(g.body,'M 114 -104 Q 134 -88 138 -66 M 100 -108 L 100 -66');
    Ld(g.body,'M 84 -112 L 84 -40 M -36 -122 L -36 -38');
    if(cabin) _hueyCabin112(g,b,flip);
    else g.doorAt=[flip?-20:20,-74];   // без cabin малюнок рівно як у 1.11.0 (g.cabin немає)
    g.door=el(cabin?el(b,'g',{'clip-path':`url(#${g.doorClip})`}):b,'g'); P(g.door, rectD(-30,-104,100,60),tone,'d'); P(g.door, rrectD(-18,-96,54,30,4),'var(--glass)','d'); Lm(g.door,'M 8 -94 L 8 -68'); Ld(g.door,'M 52 -104 L 52 -46 M -26 -56 L 66 -56');
    if(cabin) g.cabinOut=el(b,'g',{transform:g.cabinTr});   // 1.12.0: поверх дверей
    P(b,'M -50 -124 L -40 -144 L 22 -146 L 38 -126 Z',tone); P(b, rrectD(-62,-140,18,12,5),dk,'d'); Ld(b,'M -28 -142 L -22 -126 M -8 -144 L -4 -126 M 12 -144 L 16 -126');
    P(b,'M -104 -110 L -112 -124 L -96 -124 L -84 -110 Z',tone,'d');
    if(gear){ for(const cx of [-42,56]) limb(g.gear,`M ${cx} -36 L ${cx+(cx>0?10:-8)} -9`,dk,4.5); limb(g.gear,'M -104 -6 L 118 -6',dk,5.5); limb(g.gear,'M 118 -6 Q 134 -6 142 -22',dk,5.5); }
  }
  // головний гвинт: щогла, втулка, диск (прихований) і лопаті — симетричні навколо втулки
  limb(b,`M -6 ${hub[1]+22} L -6 ${hub[1]}`,dk,6);
  const rb=el(b,'g',{transform:`translate(${hub[0]} ${hub[1]})`});
  g.disc=el(rb,'g',{},'opacity:0'); el(g.disc,'path',{d:ellD(0,0,208,11),class:'n'},'fill:var(--smoke2);opacity:.55');
  g.rotor=el(rb,'g'); P(g.rotor, rrectD(-200,-3.5,400,7,3.5),dk); F(g.rotor, circleD(0,0,7),'var(--ironXD)'); Lm(g.rotor,'M -170 -1 L -40 -1 M 40 -1 L 170 -1');
  g.hub=hub;
  return g;
}

/* ---- авіаносець ---- */
// carrier: вигляд збоку, ніс праворуч, (0,0) ≈ ватерлінія посередині, ≈ 840 завдовжки (масштабується як freighter; s ≈ .5–.6 на широкий кадр);
// planes:true — три винищувачі на палубі (g.planes), flag — прапор на щоглі острова (FLAG_US за замовчуванням; null — без), flip — дзеркало.
// Групи: g.island — острів (надбудова), g.radar — антена на щоглі (крутити scaleX), g.deck — палуба, g.planes, g.flag, g.foam — піна вздовж борту (зсувати по x).
function carrier(parent,x,y,s,o={}){
  const {flip=false, planes=true, flag=FLAG_US, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  const hull='M -410 -66 L 446 -66 L 424 -34 Q 396 6 330 16 L 250 22 L -300 22 Q -390 18 -412 -24 Z';
  P(b,hull,'var(--ironD)');
  F(b,'M -410 -2 Q -392 12 -300 18 L 250 18 L 330 12 Q 392 2 414 -26 L 394 -24 Q 360 -4 330 0 L 250 6 L -300 6 Q -380 6 -410 -12 Z','var(--accentDk)');
  P(b,hull,'none');
  { let d=''; for(let i=0;i<26;i++) d+=circleD(-330+i*30,-44,3.2)+' '; F(b,d,'var(--ironXD)'); }
  Ld(b,'M -400 -54 L 430 -54'); Lm(b,'M -380 -28 L 380 -28');
  P(b,'M -270 -66 L -270 -48 L -240 -48 L -240 -66 Z','var(--ironXD)','d'); P(b,'M 300 -66 L 300 -48 L 330 -48 L 330 -66 Z','var(--ironXD)','d');   // ліфти
  g.deck=el(b,'g');
  P(g.deck,'M -416 -78 L 404 -78 L 450 -68 L 440 -66 L -406 -66 Z','var(--ironL)'); Lm(g.deck,'M -380 -73 L 120 -73 M 190 -73 L 400 -73');
  P(g.deck,'M -330 -66 L -300 -50 L -240 -50 L -250 -66 Z','var(--ironM)','d');   // спонсон
  g.planes=el(b,'g');
  if(planes) for(const [cx,fl] of [[-250,0],[-150,0],[330,1]]) aircraft(g.planes,cx,-78,.2,{type:'fa18',flip:!!fl,gear:true,lw:lw/s});
  g.island=el(b,'g');
  P(g.island,'M 58 -78 L 58 -128 L 76 -136 L 150 -136 L 160 -124 L 160 -78 Z','var(--ironL)');
  P(g.island,'M 74 -136 L 80 -168 L 146 -168 L 150 -136 Z','var(--ironM)');
  P(g.island,'M 84 -168 L 86 -186 L 140 -186 L 142 -168 Z','var(--ironL)');
  for(let i=0;i<5;i++) P(g.island, rrectD(88+i*12,-182,8,7,1.5),'var(--glass)','d');
  for(let i=0;i<4;i++) P(g.island, rrectD(86+i*16,-156,10,9,2),'var(--glass)','d');
  { let d=''; for(let i=0;i<4;i++) d+=circleD(72+i*22,-106,4)+' '; F(g.island,d,'var(--ironXD)'); }
  Ld(g.island,'M 58 -118 L 160 -118 M 78 -186 L 78 -204 M 122 -186 L 122 -214'); limb(g.island,'M 112 -186 L 112 -226','var(--ironD)',4);
  g.radar=el(el(b,'g',{transform:'translate(112 -232)'}),'g'); P(g.radar, rrectD(-24,-4,48,8,4),'var(--ironD)'); F(g.radar, circleD(0,6,3),'var(--ironXD)');
  g.flag=el(b,'g');
  if(flag){ limb(g.flag,'M 130 -214 L 130 -250','var(--hXD)',3); flagTile(el(g.flag,'g',{transform:'translate(130 -236) scale(-1 1)'}), -26, -12, 1, {stripes:flag, w:26, h:17, lw:lw/s}); }
  g.foam=el(b,'g'); F(g.foam,'M -420 16 Q -400 6 -380 16 Q -350 8 -320 18 Q -280 8 -240 18 Q -200 8 -150 18 Q -90 8 -30 18 Q 30 8 100 18 Q 170 8 240 18 Q 300 8 360 14 Q 400 4 432 -10 L 440 -4 Q 410 14 360 22 L -420 22 Z','var(--white)');
  return g;
}

/* ---- Корейський півострів для мапи ---- */
// koreaMap: контур півострова, (0,0) — центр рамки, висота ≈ 300, ширина ≈ 175 (умовна проєкція; s підганяє під мапу: у mapSheet 560×316 → s ≈ .9).
// Групи: g.north (КНДР) · g.south (Південна Корея, з островом Чеджу) · g.dmz — лінія розмежування (пунктир; окрема група, можна показувати/ховати/пульсувати).
// Сумісність із mapRoute/mapPin: ставити їх на ті самі (x, y, s), а точки брати з g.xy(lon, lat) → [x, y] у локальних координатах контуру (або готових g.pt:
// seoul, pyongyang, panmunjom, busan, incheon, wonsan). Приклад: mapRoute(m.content?…, x, y, s, {d: `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`}).
function koreaMap(parent,x,y,s,o={}){
  const {dmz=true, north='var(--land)', south='var(--leafLt)', lw=2.4} = o;
  const g=G(parent,x,y,s,{},lw), cx0=127.5, cy0=38.05, kx=27, ky=30;
  const xy=(lon,lat)=>[+((lon-cx0)*kx).toFixed(1), +((cy0-lat)*ky).toFixed(1)];
  g.xy=xy;
  const sm=(pts,closed)=>{ const p=pts.map(([a,b])=>xy(a,b)); let d=`M ${p[0][0]} ${p[0][1]}`; const n=p.length;
    for(let i=0;i<(closed?n:n-1);i++){ const p0=p[(i-1+n)%n], p1=p[i], p2=p[(i+1)%n], p3=p[(i+2)%n]; const a=closed||i>0?p0:p1, c=closed||i<n-2?p3:p2;
      d+=` C ${(p1[0]+(p2[0]-a[0])/6).toFixed(1)} ${(p1[1]+(p2[1]-a[1])/6).toFixed(1)} ${(p2[0]-(c[0]-p1[0])/6).toFixed(1)} ${(p2[1]-(c[1]-p1[1])/6).toFixed(1)} ${p2[0]} ${p2[1]}`; }
    return d; };
  const dmzPts=[[126.68,37.78],[127.0,37.95],[127.5,38.32],[128.0,38.38],[128.37,38.62]];
  const northCoast=[[126.68,37.78],[125.7,37.72],[125.35,38.05],[125.2,38.6],[125.35,39.05],[125.1,39.55],[124.7,39.75],[124.35,39.85],[125.0,40.1],[125.5,40.5],[126.0,41.0],[126.6,41.55],[127.3,41.5],[128.0,42.0],[129.0,42.4],[129.9,42.4],[130.6,42.3],[130.0,41.6],[129.3,40.8],[128.3,40.1],[127.65,39.85],[127.45,39.2],[128.0,38.7],[128.37,38.62]];
  const southCoast=[[128.37,38.62],[128.55,38.2],[128.75,37.7],[129.1,36.9],[129.4,36.0],[129.5,35.5],[129.2,35.1],[128.7,34.95],[128.0,34.9],[127.5,34.72],[126.8,34.3],[126.3,34.6],[126.4,35.1],[126.55,35.7],[126.75,36.0],[126.4,36.7],[126.55,37.2],[126.6,37.6],[126.68,37.78]];
  const ln=(pts)=>{ const p=pts.map(([a,b])=>xy(a,b)); return p.map(([a,b],i)=>(i?'L ':'M ')+a+' '+b).join(' '); };
  const dm=sm(dmzPts,false), dmRev=sm(dmzPts.slice().reverse(),false);
  g.north=el(g,'g'); P(g.north, sm(northCoast,false)+' C '+dmRev.split(' C ').slice(1).join(' C ')+' Z',north);
  g.south=el(g,'g'); P(g.south, sm(southCoast,false)+' C '+dm.split(' C ').slice(1).join(' C ')+' Z',south);
  P(g.south, ellD(...xy(126.55,33.38),11,4.6),south);
  Ld(g.north,'M '+xy(126.7,40.4).join(' ')+' q 8 6 14 0 M '+xy(128.4,40.9).join(' ')+' q 8 6 14 0');
  g.dmz=el(g,'g',{},dmz?'':'opacity:0');
  el(g.dmz,'path',{d:dm, fill:'none'},'stroke:var(--accent);stroke-width:calc(var(--lw) * 4);opacity:.28;stroke-linecap:round');
  el(g.dmz,'path',{d:dm, fill:'none'},'stroke:var(--accent);stroke-width:calc(var(--lw) * 1.2);stroke-dasharray:9 6;stroke-linecap:round');
  g.pt={seoul:xy(127.0,37.57), pyongyang:xy(125.75,39.02), panmunjom:xy(126.68,37.95), busan:xy(129.05,35.15), incheon:xy(126.6,37.5), wonsan:xy(127.45,39.15)};
  return g;
}

/* ---- Bridge of No Return ---- */
// bridge: короткий бетонний міст над струмком, вигляд збоку; (0,0) — рівень води посередині, ≈ 520 завдовжки з берегами (прольот 400, поручні з труб);
// g.water — ряди брижів (зсувати по x), g.deck — настил, g.rail — поручні, g.posts — стовпчики. rails:false — без поручнів.
function bridge(parent,x,y,s,o={}){
  const {rails=true, lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  P(g,'M -330 44 L -330 -58 L -226 -58 Q -198 -56 -190 -30 L -184 44 Z','var(--land)'); P(g,'M 330 44 L 330 -58 L 226 -58 Q 198 -56 190 -30 L 184 44 Z','var(--land)');
  grass(g,-290,-58,1.6); grass(g,-250,-58,1.3); grass(g,276,-58,1.5); grass(g,236,-58,1.2);
  F(g, rectD(-186,-4,372,48),'var(--water)');
  g.water=el(g,'g'); for(let r=0;r<3;r++){ const q=el(g.water,'g'); let d=''; for(let xx=-170+r*38; xx<150; xx+=104) d+=`M ${xx} ${6+r*14} q 18 -5 36 0 q -18 3 -36 0 Z `; F(q,d,'var(--waterLt)'); }
  for(const px of [-128,128]){ P(g, rectD(px-14,-52,28,86),'var(--smoke2)'); Ld(g,`M ${px-14} -30 L ${px+14} -30 M ${px-14} -8 L ${px+14} -8`); }
  P(g,'M -178 -50 L -190 -40 L -190 -52 Z M 178 -50 L 190 -40 L 190 -52 Z','var(--smoke)','d');
  g.deck=el(g,'g'); P(g.deck, rectD(-214,-72,428,22),'var(--stone)'); F(g.deck, rectD(-212.5,-52,425,2.5),'var(--smoke2)');
  Ld(g.deck,'M -214 -64 L 214 -64 M -72 -72 L -72 -50 M 72 -72 L 72 -50 M -144 -72 L -144 -50 M 144 -72 L 144 -50');
  g.rail=el(g,'g'); g.posts=el(g.rail,'g');
  if(rails){ for(let i=0;i<=8;i++){ const px=-208+i*52; P(g.posts, rectD(px-4,-112,8,40),'var(--smoke2)','d'); }
    limb(g.rail,'M -208 -108 L 208 -108','var(--ironL)',4.5); limb(g.rail,'M -208 -90 L 208 -90','var(--ironM)',3.5); }
  return g;
}

/* ---- транспорт ---- */
// armyTruck: військова вантажівка з брезентом збоку, ніс праворуч, (0,0) — земля під серединою, ≈ 290 × 125 (car ≈ 120, fireTruck ≈ 230);
// cover:false — без брезенту (порожній кузов з бортами); tone — кабіна; canvas — брезент; g.wheels (три колеса), g.cover (брезент, opacity), g.light — фара-сяйво (opacity 0)
function armyTruck(parent,x,y,s,o={}){
  const {flip=false, cover=true, tone='var(--leafDk)', canvas='var(--leaf)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  F(b, ellD(-6,0,140,5),'var(--landDk)');
  P(b, rectD(-140,-36,282,10),'var(--ironD)','d');
  g.wheels=[-96,-52,100].map(wx=>{ const q=el(b,'g'); P(q, circleD(wx,-22,22),'var(--glass)'); P(q, circleD(wx,-22,9),'var(--hL)','d'); P(q, circleD(wx,-22,3),'var(--ironM)','d'); return q; });
  P(b,'M -134 -66 L 66 -66 L 66 -34 L -134 -34 Z','var(--wood)'); Ld(b,'M -134 -58 L 66 -58 M -134 -50 L 66 -50 M -134 -42 L 66 -42');
  g.cover=el(b,'g',{},cover?'':'opacity:0');
  P(g.cover,'M -130 -66 L -130 -102 Q -128 -128 -100 -130 L 24 -130 Q 56 -128 62 -100 L 64 -66 Z',canvas);
  Ld(g.cover,'M -86 -128 L -88 -66 M -42 -130 L -42 -66 M 2 -130 L 2 -66 M 40 -126 L 46 -66'); Lm(g.cover,'M -118 -112 Q -80 -120 -34 -121');
  P(g.cover,'M -130 -70 Q -142 -70 -142 -62 L -138 -34 L -130 -34 Z',canvas,'d');
  if(!cover){ P(b, rectD(-132,-86,4,22),'var(--woodDk)','d'); P(b, rectD(60,-86,4,22),'var(--woodDk)','d'); }
  P(b,'M 66 -34 L 66 -96 Q 66 -102 72 -102 L 98 -102 Q 106 -102 110 -96 L 120 -78 L 148 -74 Q 158 -72 160 -62 L 160 -34 Z',tone);
  P(b,'M 74 -96 L 74 -72 L 112 -72 L 104 -92 Z','var(--glass)','d'); Lm(b,'M 80 -94 L 80 -76');
  Ld(b,'M 66 -62 L 118 -62 M 118 -78 L 118 -34 M 130 -62 L 154 -62 M 130 -54 L 154 -54 M 130 -46 L 154 -46');
  P(b, circleD(154,-62,5),'var(--flameLt)','d'); P(b, rrectD(154,-36,12,10,3),'var(--ironD)','d'); P(b, rrectD(-142,-30,10,10,3),'var(--ironD)','d');
  g.light=el(b,'g',{},'opacity:0'); F(g.light,'M 160 -66 L 230 -90 L 230 -34 Z','var(--flameLt)');
  P(b,'M 60 -22 Q 70 -34 82 -22 Z','var(--ironXD)','d');
  return g;
}
// bus: рейсовий автобус збоку, ніс праворуч, (0,0) — земля під серединою, ≈ 310 × 108; tone — корпус (типово water), g.wheels, g.door (передні двері — зсув), g.windows
function bus(parent,x,y,s,o={}){
  const {flip=false, tone='var(--water)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  F(b, ellD(0,0,148,5),'var(--landDk)');
  const body='M -150 -18 L -150 -96 Q -150 -104 -142 -104 L 130 -104 Q 142 -104 148 -94 L 154 -62 L 154 -18 Z';
  P(b,body,tone); F(b,'M -149 -50 L 153 -50 L 153 -42 L -149 -42 Z','var(--white)'); P(b,body,'none');
  P(b, rrectD(-146,-100,160,9,3),'var(--glass)','d');
  g.windows=el(b,'g'); for(let i=0;i<7;i++) P(g.windows, rrectD(-138+i*38,-90,32,30,4),'var(--glass)','d');
  P(g.windows,'M 130 -92 L 140 -92 Q 146 -90 148 -82 L 150 -62 L 130 -62 Z','var(--glass)','d'); Lm(g.windows,'M -126 -86 L -126 -64 M -88 -86 L -88 -64');
  g.door=el(b,'g'); P(g.door, rectD(100,-90,26,72),'var(--hM)','d'); Ld(g.door,'M 113 -90 L 113 -18'); P(g.door, rectD(103,-86,8,30),'var(--glass)','d'); P(g.door, rectD(116,-86,8,30),'var(--glass)','d');
  P(b, rrectD(148,-34,10,8,2),'var(--hL)','d'); P(b, circleD(150,-52,3.6),'var(--flameLt)','d'); P(b, rrectD(-155,-34,8,8,2),'var(--accent)','d');
  g.wheels=[-96,92].map(wx=>{ const q=el(b,'g'); P(q, circleD(wx,-16,18),'var(--glass)'); P(q, circleD(wx,-16,7.5),'var(--hL)','d'); P(q, circleD(wx,-16,2.6),'var(--ironM)','d'); return q; });
  return g;
}

/* ====================================================================================================
   Kit 1.6.0 (відео 05 про SR-71 Blackbird, шортси short-05 Davy Crockett і short-06 Emu War). Усе нове — окремі функції в кінці файлу.
   Наявні змінено точково, і без нових опцій вони малюють те саме, що в 1.5.0: aircraft знає типи sr71/a12; hatFn — убір 'pressure'
   і hatTone/band для 'brim'; _outfit — одяг 'pressure'; person/trooper — рукавиці у скафандрі. Нових кольорів і товщин немає.
   ==================================================================================================== */
COAT.pressure='var(--sun)'; PANTS.pressure='var(--sun)'; OUTFIT.pressure='pressure';   // золотистий висотний скафандр
_JET.sr71={body:'var(--ink)', dk:'var(--night3)', cone:'var(--ironD)', mk:'us'};
_JET.a12 ={body:'var(--ink)', dk:'var(--night3)', cone:'var(--ironD)', mk:false};

// лінія деталі кольором-токеном (на чорному корпусі звичайна Ld не видна); k — частка --lw
function _Ls(p,d,tone,k=.55){ return el(p,'path',{d, fill:'none'},`stroke:${tone};stroke-width:calc(var(--lw) * ${k});stroke-linecap:round;stroke-linejoin:round`); }
// власний сідований рандом предмета: не чіпає rnd() сцени, тож предмет однаковий у будь-якій сцені (кадр петлі піксель у піксель)
function _rng(seed=1){ let v=(seed>>>0)||1; return ()=>(v=(v*1664525+1013904223)>>>0)/4294967296; }
// гладкий контур через точки [x,y] (Catmull-Rom, як у koreaMap)
function _geoD(p,closed=true){ const n=p.length, f=v=>+v.toFixed(1); let d=`M ${f(p[0][0])} ${f(p[0][1])}`;
  for(let i=0;i<(closed?n:n-1);i++){ const p0=p[(i-1+n)%n], p1=p[i], p2=p[(i+1)%n], p3=p[(i+2)%n], a=closed||i>0?p0:p1, c=closed||i<n-2?p3:p2;
    d+=` C ${f(p1[0]+(p2[0]-a[0])/6)} ${f(p1[1]+(p2[1]-a[1])/6)} ${f(p2[0]-(c[0]-p1[0])/6)} ${f(p2[1]-(c[1]-p1[1])/6)} ${f(p2[0])} ${f(p2[1])}`; }
  return d+(closed?' Z':''); }
const _drop=(x,y,k=1)=>`M ${x} ${y-5*k} Q ${x+4*k} ${y+k} ${x} ${y+3.5*k} Q ${x-4*k} ${y+k} ${x} ${y-5*k} Z`;

/* ---- SR-71 / A-12 (через aircraft) ---- */
// aircraft({type:'sr71'|'a12', view:'side'|'top'|'front'}): чорний (ink), ≈ 760 завдовжки (side, top), розмах ≈ 396 (top, front).
// side — ніс праворуч, (0,0) — земля під серединою; top — ніс праворуч, (0,0) — центр; front — (0,0) — земля під носом. gear:false — у польоті, висота та сама.
// Опції: marks (sr71 — 'us', a12 — false), number — бортовий номер червоним на ближньому кілі (side), pilot=true — шоломи в ліхтарях,
// flame (форсаж із трьома «ромбами»), glow (жар передніх крайок), drips (краплі під черевом), bay (відкритий відсік з обʼєктивом, side), chute (гальмівний парашут).
// Частини: g.spikeL / g.spikeR — конуси забірників (side: дальній/ближній, top: верхній/нижній, front: лівий/правий на екрані); зсув уздовж осі: T(j.spikeR, {x: -30}, at)
// · g.flame · g.glow · g.drips (g.drops — кожна крапля) · g.canopy (sr71 — 2 ліхтарі, a12 — 1) · g.pilots (шоломи) · g.bay · g.chute · g.gear · g.marks · g.lettering
// · g.parts — шматки, що розходяться (side: дальня гондола, хвіст, середина, ніс, ближня гондола з кілем; top: крило L, крило R, хвіст, середина, ніс; front: корпус, ліве, праве).
function _sr71(g,b,o,c){
  const {type,view,flip,gear,flame,s,lw,body,dk,cone,mark,wh,hide}=c, a12=type==='a12', pilot=o.pilot!==false, mk=c.mk;
  const LX=(p,d)=>_Ls(p,d,'var(--ironXD)',.6), HI=(p,d)=>_Ls(p,d,'var(--ironD)',.8);
  g.parts=[]; const part=()=>{ const q=el(b,'g'); g.parts.push(q); return q; };
  const plume=(x0,cy,h,L)=>{ P(g.flame,`M ${x0} ${cy-h} Q ${x0-L*.5} ${cy-h-3} ${x0-L} ${cy} Q ${x0-L*.5} ${cy+h+3} ${x0} ${cy+h} Z`,'var(--flame)');
    for(let i=0;i<3;i++){ const cx=x0-L*(.22+i*.22), w=L*.075*(1-i*.15), hh=h*.6*(1-i*.18); P(g.flame, polyD([[cx-w,cy],[cx,cy-hh],[cx+w,cy],[cx,cy+hh]]),'var(--flameLt)','d'); } };
  const fin=(p,d,tone)=>P(p,d,tone);
  const glowLayer=()=>{ g.glow=el(b,'g',{},o.glow?'':'opacity:0'); return d=>_Ls(g.glow,d,'var(--ember)',1.9); };
  const drips=pts=>{ g.drips=el(b,'g',{},o.drips?'':'opacity:0'); g.drops=pts.map(([px,py])=>{ const q=el(g.drips,'g'); P(q,_drop(px,py),'var(--water)','d'); return q; }); };

  if(view==='top'){
    const NX=82, NW=19;
    g.chute=hide(el(b,'g'),!!o.chute); Ld(g.chute,'M -452 -48 L -382 0 L -452 48 M -472 0 L -382 0');
    P(g.chute,'M -452 -50 Q -522 0 -452 50 Q -470 0 -452 -50 Z','var(--white)'); Ld(g.chute,'M -490 -18 Q -477 -17 -464 -18 M -490 18 Q -477 17 -464 18');
    g.flame=hide(el(b,'g'),flame); for(const k of [-1,1]) plume(-360,k*NX,17,170);
    g.gear=el(b,'g'); g.marks=el(b,'g'); g.bay=el(b,'g');
    for(const k of [-1,1]){ const q=part(), Y=v=>k*v;
      P(q,`M -40 ${Y(101)} L -272 ${Y(196)} L -302 ${Y(196)} L -326 ${Y(101)} Z`,body);                   // зовнішнє крило
      HI(q,`M -52 ${Y(106)} L -266 ${Y(191)}`); LX(q,`M -150 ${Y(108)} L -290 ${Y(150)}`);
      const sp=el(q,'g'); if(k<0) g.spikeL=sp; else g.spikeR=sp;
      P(sp, polyD([[60,Y(NX)-15],[120,Y(NX)],[60,Y(NX)+15]]),cone); Lm(sp,`M 70 ${Y(NX)-9} L 112 ${Y(NX)-1.5}`);
      P(q, rrectD(-330,Y(NX)-NW,394,NW*2,8),body);                                                         // гондола
      P(q, rrectD(-360,Y(NX)-21,32,42,6),'var(--ironD)'); LX(q,`M -346 ${Y(NX)-20} L -346 ${Y(NX)+20}`);
      P(q, rrectD(58,Y(NX)-NW,8,NW*2,3),'var(--ironXD)','d');                                            // губа забірника
      LX(q,`M 20 ${Y(NX)-NW} L 20 ${Y(NX)+NW} M -120 ${Y(NX)-NW} L -120 ${Y(NX)+NW} M -236 ${Y(NX)-NW} L -236 ${Y(NX)+NW}`);
      HI(q,`M 50 ${Y(NX)-k*14} L -320 ${Y(NX)-k*14}`);
      P(q, rrectD(-346,Y(NX-12)-4,146,8,4),dk);                                                          // кіль, завалений до осі
    }
    const tail=part(); P(tail, polyD([[-60,-64],[-326,-64],[-326,-18],[-352,-12],[-378,-5],[-384,0],[-378,5],[-352,12],[-326,18],[-326,64],[-60,64]]),body);
    F(tail,'M -60 -13 L -340 -12 Q -366 -8 -376 0 Q -366 8 -340 12 L -60 13 Z',dk); LX(tail,'M -250 -64 L -250 -14 M -250 14 L -250 64');
    const mid=part(); P(mid,'M -60 -64 L 62 -64 Q 110 -50 140 -42 L 140 42 Q 110 50 62 64 L -60 64 Z',body);
    F(mid, rectD(-60.5,-13,201,26),dk); LX(mid,'M 30 -60 L 30 -14 M 30 14 L 30 60');
    const nose=part(); P(nose, a12 ? 'M 140 -42 Q 250 -20 300 -9 Q 344 -4 384 0 Q 344 4 300 9 Q 250 20 140 42 Z' : 'M 140 -42 Q 262 -12 384 0 Q 262 12 140 42 Z',body);
    F(nose,'M 139.5 -12 L 280 -9 Q 330 -5 348 0 Q 330 5 280 9 L 139.5 12 Z',dk); Ld(nose,'M 384 0 L 404 0');
    HI(nose, a12 ? 'M 150 -37 Q 240 -20 296 -11' : 'M 150 -37 Q 250 -15 360 -3'); HI(nose, a12 ? 'M 150 37 Q 240 20 296 11' : 'M 150 37 Q 250 15 360 3');
    g.canopy=el(nose,'g'); g.pilots=[];
    const cans = a12 ? [[220,22,8]] : [[226,19,7.5],[182,15,6.5]];
    for(const [cx,rx,ry] of cans){ P(g.canopy, ellD(cx,0,rx,ry),'var(--glass)');
      if(pilot){ const q=el(g.canopy,'g'); g.pilots.push(q); P(q, circleD(cx+2,0,4.8),'var(--white)'); }
      F(g.canopy,`M ${cx+rx*.3} ${-ry*.62} L ${cx+rx*.72} ${-ry*.34} L ${cx+rx*.76} ${-ry*.06} L ${cx+rx*.3} ${-ry*.26} Z`,'var(--hXD)'); }
    g.lettering=el(b,'g');
    const GL=glowLayer();
    for(const k of [-1,1]){ GL(a12?`M 384 0 Q 344 ${k*4} 300 ${k*9} Q 250 ${k*20} 140 ${k*42} Q 110 ${k*50} 62 ${k*64}`:`M 384 0 Q 262 ${k*12} 140 ${k*42} Q 110 ${k*50} 62 ${k*64}`);
      GL(`M -40 ${k*101} L -272 ${k*196}`); GL(`M 62 ${k*NX-15} L 120 ${k*NX} L 62 ${k*NX+15}`); }
    drips([]);
    return g;
  }
  if(view==='front'){
    if(gear) F(b, ellD(0,0,172,6),'var(--landDk)');
    g.flame=el(b,'g'); g.chute=el(b,'g'); g.marks=el(b,'g'); g.bay=el(b,'g'); g.lettering=el(b,'g');
    g.gear=el(b,'g');
    if(gear){ P(g.gear, rectD(-2,-74,4,52),dk,'d'); for(const wx of [-5.5,5.5]) P(g.gear, rrectD(wx-3.5,-24,7,24,3),'var(--glass)');
      for(const k of [-1,1]){ P(g.gear, rectD(k*82-2,-62,4,36),dk,'d'); Ld(g.gear,`M ${k*82-14} -13 L ${k*82+14} -13`); for(const dx of [-11,0,11]) P(g.gear, rrectD(k*82+dx-4,-26,8,26,3.5),'var(--glass)'); } }
    const C=part();
    P(C,'M -64 -83 Q -30 -86 0 -99 Q 30 -86 64 -83 Q 30 -80 0 -72 Q -30 -80 -64 -83 Z',body);
    HI(C,'M -52 -85.5 Q -24 -89 -6 -96 M 52 -85.5 Q 24 -89 6 -96'); Lm(C,'M -62 -83 L -30 -83.5 M 62 -83 L 30 -83.5');
    P(C, circleD(0,-85,6.5),cone); F(C, circleD(0,-85,1.8),'var(--line)');
    g.canopy=el(C,'g'); g.pilots=[];
    P(g.canopy,'M -12 -97 Q -12 -112 0 -112 Q 12 -112 12 -97 Z','var(--glass)');
    if(pilot){ const q=el(g.canopy,'g'); g.pilots.push(q); P(q, circleD(0,-103,6),'var(--white)'); F(q,'M -4.2 -104 Q 0 -107 4.2 -104 L 4 -100.6 Q 0 -99 -4 -100.6 Z','var(--glass)'); }
    Lm(g.canopy,'M -8 -107 Q 0 -112 8 -107');
    for(const k of [-1,1]){ const q=part(), X=v=>k*v;
      P(q,`M ${X(96)} -84 L ${X(198)} -79 L ${X(198)} -76 L ${X(96)} -77 Z`,body);
      P(q,`M ${X(72)} -97 L ${X(89)} -97 L ${X(73)} -156 L ${X(65)} -156 Z`,body); HI(q,`M ${X(80)} -100 L ${X(69)} -150`);
      P(q, circleD(X(82),-80,22),body); HI(q,`M ${X(82)-15} -94 Q ${X(82)} -101 ${X(82)+15} -94`);
      P(q, circleD(X(82),-80,18),'var(--glass)','d');
      const sp=el(q,'g'); if(k<0) g.spikeL=sp; else g.spikeR=sp;
      P(sp, circleD(X(82),-80,10),cone); F(sp,`M ${X(82)-8} -82 A 8 8 0 0 1 ${X(82)+2} -89.6 A 9.4 9.4 0 0 0 ${X(82)-8} -82 Z`,'var(--ironL)'); F(sp, circleD(X(82),-80,1.6),'var(--line)'); }
    const GL=glowLayer(); for(const k of [-1,1]) GL(circleD(k*82,-80,20)); GL('M -64 -83 Q -30 -86 0 -99 Q 30 -86 64 -83');
    drips([[-22,-64],[18,-62],[-82,-52],[82,-52]]);
    return g;
  }
  // side
  if(gear) F(b, ellD(0,0,340,7),'var(--landDk)');
  g.chute=hide(el(b,'g'),!!o.chute);
  Ld(g.chute,'M -452 -134 L -378 -86 L -452 -38 M -474 -86 L -378 -86');
  P(g.chute,'M -452 -136 Q -532 -86 -452 -36 Q -470 -86 -452 -136 Z','var(--white)'); Ld(g.chute,'M -490 -104 Q -476 -103 -462 -104 M -490 -68 Q -476 -69 -462 -68');
  g.flame=hide(el(b,'g'),flame); plume(-360,-80,19,170);
  const NAC='M 64 -96 Q 40 -101 0 -102 L -328 -102 L -328 -58 L 0 -58 Q 40 -59 64 -64 Z';                          // гондола зі звуженою обичайкою
  const far=part(), fo=el(far,'g',{transform:'translate(-10 -6)'});
  fin(fo,'M -196 -101 L -292 -158 L -328 -158 L -340 -101 Z',dk);
  g.spikeL=el(fo,'g'); P(g.spikeL,'M 64 -93 L 122 -80 L 64 -67 Z','var(--ironXD)');
  P(fo,NAC,dk); P(fo,'M -328 -101 L -358 -104 L -358 -56 L -328 -59 Z',dk);
  g.gear=el(b,'g');
  if(gear){ wh(198,10,-70); P(g.gear, circleD(-64,-13.8,13),dk); wh(-74,13,-60); }
  const tail=part(); P(tail,'M -380 -90 Q -352 -99 -300 -100 L -60 -100 L -60 -68 L -300 -68 Q -352 -72 -380 -83 Z',body);
  const mid=part(); P(mid,'M -60 -100 L 140 -100 L 140 -68 L -60 -68 Z',body);
  Lm(mid,'M 140 -82.6 L 66 -82.2'); LX(mid,'M 100 -99 L 100 -83 M 100 -81 L 100 -69'); HI(mid,'M -50 -97 L 136 -97');
  g.bay=el(mid,'g',{},o.bay?'':'opacity:0');
  P(g.bay, rectD(70,-71,62,4),'var(--glass)','d');
  P(g.bay,'M 70 -68 L 60 -50 L 67 -48 L 77 -68 Z',body,'d'); P(g.bay,'M 132 -68 L 142 -50 L 135 -48 L 125 -68 Z',body,'d');
  P(g.bay, rrectD(86,-69,30,16,3),'var(--ironM)'); LX(g.bay,'M 86 -62 L 116 -62');
  P(g.bay, ellD(101,-52,17,5.5),'var(--glass)'); Lm(g.bay,'M 91 -53.5 Q 100 -56.5 110 -54.5'); F(g.bay, circleD(106,-52.5,1.6),'var(--white)');
  const nose=part(); P(nose,'M 140 -100 L 250 -99 Q 330 -96 382 -86 L 383 -84.5 Q 330 -74 250 -69 L 140 -68 Z',body);
  Ld(nose,'M 383 -85.3 L 406 -85.3');
  Lm(nose, a12 ? 'M 300 -80.8 Q 250 -82 200 -82.6 L 140 -82.6' : 'M 368 -85 Q 300 -81.4 200 -82.6 L 140 -82.6');             // вилиця (у A-12 коротша)
  HI(nose,'M 146 -97 L 250 -96.4 Q 320 -94 366 -88'); LX(nose,'M 300 -95 L 300 -84 M 160 -99 L 160 -83');
  g.lettering=el(nose,'g');
  if(mk){ const tg=el(g.lettering,'g',{transform:`translate(196 -87)${flip?' scale(-1 1)':''}`}); TX(tg,0,3,'U.S. AIR FORCE',8.5,{font:'Golos Text',fill:'var(--white)',ls:.5}); }
  g.canopy=el(nose,'g'); g.pilots=[];
  const cans = a12 ? [[206,256,-113]] : [[214,258,-112],[166,204,-109]];
  for(const [x0,x1,top] of cans){ const m=(x0+x1)/2; P(g.canopy,`M ${x0} -99 Q ${x0+6} ${top} ${m+4} ${top} Q ${x1-4} ${top+1} ${x1} -99 Z`,'var(--glass)'); }
  if(pilot) for(const [x0,x1] of cans){ const q=el(g.canopy,'g'), hx=(x0+x1)/2+2, hy=-105.6; g.pilots.push(q);
    P(q, circleD(hx,hy,6.2),'var(--white)'); F(q,`M ${hx+1} ${hy-3.2} Q ${hx+6.4} ${hy-2.4} ${hx+5.8} ${hy+2.6} L ${hx+1.4} ${hy+2} Z`,'var(--glass)'); }
  for(const [x0,x1,top] of cans){ const m=(x0+x1)/2; Lm(g.canopy,`M ${m-5} ${top+1.5} L ${m-7} -100.5`); F(g.canopy,`M ${x1-13} ${top+3.2} L ${x1-8} ${top+4} L ${x1-4.6} -102 L ${x1-9.4} -102 Z`,'var(--hXD)'); }
  const near=part();
  g.spikeR=el(near,'g'); P(g.spikeR,'M 64 -93 L 122 -80 L 64 -67 Z',cone); Lm(g.spikeR,'M 72 -89 L 114 -81.4');
  P(near,NAC,body);
  P(near,'M -328 -101 L -358 -104 L -358 -56 L -328 -59 Z','var(--ironD)'); P(near, ellD(-358,-80,3.5,23),'var(--ironXD)','d'); LX(near,'M -341 -102 L -341 -58');
  P(near, ellD(64,-80,4,16),'var(--ironXD)','d');
  LX(near,'M 24 -100 L 24 -60 M -110 -101 L -110 -59 M -230 -101 L -230 -59 M 52 -69 L -322 -69');
  HI(near,'M 50 -97 Q 30 -98.6 0 -98.8 L -322 -98.8');
  const nf=el(near,'g'); fin(nf,'M -196 -101 L -292 -158 L -328 -158 L -340 -101 Z',body); LX(nf,'M -302 -154 L -310 -104'); HI(nf,'M -206 -104 L -290 -154.5');
  if(o.number!=null && o.number!==''){ const tg=el(nf,'g',{transform:`translate(-286 -126)${flip?' scale(-1 1)':''}`}); TX(tg,0,5,String(o.number),14,{font:'Golos Text',fill:'var(--accent)'}); }
  g.marks=el(near,'g'); mark(-150,-80,9);
  const GL=glowLayer();
  GL('M 383 -85.3 Q 330 -96 250 -99'); GL(a12?'M 300 -80.8 Q 250 -82 200 -82.6 L 66 -82.2':'M 368 -85 Q 300 -81.4 200 -82.6 L 66 -82.2'); GL('M 66 -92 L 122 -80 L 66 -68'); GL('M -198 -102 L -292 -158'); GL('M 64 -95 L 64 -65');
  drips([[180,-62],[112,-62],[24,-52],[-92,-52],[-206,-52]]);
  return g;
}

/* ---- злиток ---- */
// ingot: брусок-трапеція в легкому ракурсі згори, (0,0) — земля під серединою, ≈ 124 × 46; label — великий напис на лиці ('Ti'), stamp — червоний штамп ('USSR'; '' — без);
// g.label (текст), g.stamp — штамп (група; центр у g.stampAt = [x,y], туди ставити кільце маркера), g.top — верхня грань (блиск); rot — нахил навколо (0,0)
function ingot(parent,x,y,s,o={}){
  const {label='Ti', stamp='USSR', rot=0, tone='var(--ironL)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  F(g, ellD(0,1,66,5),'var(--landDk)');
  P(g,'M -62 0 L -56 -12 L -43 -42 L -48 -30 Z','var(--ironM)'); P(g,'M 62 0 L 56 -12 L 43 -42 L 48 -30 Z','var(--ironD)');
  g.top=el(g,'g'); P(g.top,'M -48 -30 L 48 -30 L 43 -42 L -43 -42 Z','var(--smoke2)'); Lm(g.top,'M -40 -38.5 L 26 -38.5');
  P(g,'M -62 0 L 62 0 L 48 -30 L -48 -30 Z',tone); Lm(g,'M -46 -28 L 46 -28');
  g.label=TX(g, stamp?-20:0, -6, label, 24, {font:'Podkova', fill:'var(--ink)'});
  g.stamp=el(g,'g'); g.stampAt=[22,-15];
  if(stamp){ const sg=el(g.stamp,'g',{transform:'translate(22 -15) rotate(-6)'});
    el(sg,'path',{d:rrectD(-21,-8,42,16,3), fill:'none'},'stroke:var(--accent);stroke-width:calc(var(--lw) * .9)');
    TX(sg,0,4,stamp,11,{font:'Golos Text',fill:'var(--accent)',ls:.6}); }
  return g;
}

/* ---- мапи США і Балтики (як koreaMap: точки з g.xy(lon, lat) або готові g.pt) ---- */
// usaMap: контур 48 штатів, (0,0) — центр, ≈ 474 × 252 (у mapSheet 560×316 ставити в m.content із s ≈ .95; компас тоді — compass:false або s ≈ .9).
// g.land — контур (path), g.xy(lon, lat) → [x,y]; g.pt: la, dc, burbank (Skunk Works), palmdale, edwards, beale, groom (Area 51), sf, ny, dulles.
// Маршрут: const [a,b] = [us.pt.la, us.pt.dc]; mapRoute(m.content, 0, 0, s, {d: `M ${a} Q 0 ${a[1]-120} ${b}`, dashed:false})
function usaMap(parent,x,y,s,o={}){
  const {tone='var(--land)', lw=2.4} = o;
  const g=G(parent,x,y,s,{},lw), lon0=-95.85, lat0=37.2, kx=8.2, ky=10.4;
  const xy=(lon,lat)=>[+((lon-lon0)*kx).toFixed(1), +((lat0-lat)*ky).toFixed(1)]; g.xy=xy;
  const C=[[-124.7,48.4],[-123.4,48.2],[-122.8,48.5],[-122.75,49],[-115,49],[-105,49],[-95.15,49],[-95.15,49.38],[-94.6,48.7],[-93,48.6],[-91.5,48.1],[-89.6,48],
    [-91,47.4],[-92.1,46.75],[-91.2,46.85],[-90.4,46.6],[-89.2,46.8],[-88.6,46.95],[-88,47.45],[-87.8,47.1],[-87.3,46.5],[-86.5,46.45],[-85.6,46.7],[-85,46.75],[-84.6,46.45],[-84.1,46.2],
    [-84.7,45.95],[-85.5,46.1],[-86.3,45.9],[-87,45.7],[-87.6,45.1],[-88,44.6],[-87.7,44],[-87.9,43.2],[-87.85,42.5],[-87.6,41.85],[-87.2,41.62],[-86.8,41.75],[-86.5,42.2],[-86.25,42.8],
    [-86.45,43.6],[-86.25,44.6],[-85.6,45.1],[-85,45.75],[-84.75,45.78],[-84,45.4],[-83.4,45],[-83.3,44.4],[-83,44.05],[-82.6,43.6],[-82.45,43],[-82.6,42.6],[-83.1,42.3],[-83.45,41.75],
    [-82.7,41.45],[-81.7,41.5],[-80.5,41.95],[-79.8,42.2],[-79.05,42.65],[-78.9,42.95],[-79.05,43.25],[-78,43.36],[-77.6,43.27],[-76.6,43.45],[-76.2,43.55],[-76.25,44.1],[-75.8,44.4],
    [-75,44.95],[-74.7,45],[-73.3,45],[-71.5,45],[-71.1,45.3],[-70.8,45.4],[-70.25,45.95],[-70,46.7],[-69.25,47.45],[-68.3,47.35],[-67.8,47.05],[-67.8,45.95],[-67.45,45.6],[-67,44.9],
    [-67.9,44.4],[-68.8,44.3],[-69.8,43.8],[-70.25,43.65],[-70.7,43.05],[-70.8,42.7],[-71,42.3],[-70.6,42],[-70,41.8],[-69.95,41.65],[-70.5,41.55],[-71.3,41.45],[-72.5,41.25],[-73.6,40.95],
    [-74,40.6],[-74.05,40.1],[-74.4,39.4],[-74.95,38.93],[-75.08,38.75],[-75.1,38.3],[-75.4,37.9],[-75.95,37.15],[-76.05,36.95],[-75.9,36.5],[-75.5,35.6],[-75.55,35.25],[-76.5,34.7],
    [-77.4,34.5],[-77.95,33.9],[-78.6,33.85],[-79.2,33.25],[-79.9,32.7],[-80.6,32.3],[-81.1,31.85],[-81.3,31.2],[-81.45,30.4],[-81.2,29.6],[-80.6,28.4],[-80.4,27.5],[-80.05,26.5],
    [-80.15,25.75],[-80.4,25.2],[-80.9,25.15],[-81.15,25.4],[-81.8,26.1],[-82.2,26.8],[-82.65,27.5],[-82.75,28.2],[-82.7,29],[-83.2,29.4],[-83.7,29.95],[-84.3,30.05],[-85,29.65],
    [-85.4,29.7],[-86.2,30.4],[-87.2,30.35],[-88,30.4],[-88.6,30.35],[-89.4,30.3],[-89.6,30.15],[-89.4,29.75],[-89.15,29.05],[-89.7,29.3],[-90.3,29.1],[-91.3,29.3],[-92.3,29.55],
    [-93.3,29.75],[-94.3,29.6],[-94.8,29.3],[-95.4,28.9],[-96.4,28.35],[-97,27.85],[-97.35,27.2],[-97.4,26.5],[-97.15,25.95],[-97.7,26],[-98.3,26.15],[-99.1,26.5],[-99.5,27.5],
    [-100.3,28.4],[-100.65,29.1],[-101.4,29.77],[-102.3,29.88],[-102.7,29.7],[-103.1,29],[-103.5,29.1],[-104,29.35],[-104.5,29.7],[-104.9,30.55],[-105.6,31.1],[-106.5,31.78],
    [-108.2,31.78],[-108.2,31.33],[-111.07,31.33],[-114.8,32.5],[-114.72,32.72],[-117.12,32.53],[-117.3,33.1],[-117.9,33.6],[-118.4,33.75],[-118.5,34.03],[-119.2,34.15],[-119.6,34.4],
    [-120.5,34.45],[-120.65,34.9],[-120.85,35.4],[-121.3,35.65],[-121.9,36.3],[-121.95,36.6],[-122.4,37.2],[-122.5,37.75],[-122.95,38.05],[-123.4,38.5],[-123.75,38.95],[-123.8,39.8],
    [-124.35,40.4],[-124.15,40.9],[-124.2,41.75],[-124.4,42.4],[-124.5,42.85],[-124.2,43.5],[-124.05,44.6],[-123.95,45.5],[-123.95,46.2],[-124.1,46.9],[-124.2,47.5]];
  g.land=P(g, _geoD(C.map(([a,b2])=>xy(a,b2))), tone);
  Ld(g,`M ${xy(-110,44).join(' ')} q 7 -7 14 0 M ${xy(-106,40).join(' ')} q 7 -7 14 0 q 7 -7 14 0 M ${xy(-114,40).join(' ')} q 6 -6 12 0`);   // гори
  g.pt={la:xy(-118.24,34.05), dc:xy(-77.04,38.9), burbank:xy(-118.35,34.18), palmdale:xy(-118.1,34.6), edwards:xy(-117.9,34.9), beale:xy(-121.44,39.14),
    groom:xy(-115.8,37.24), sf:xy(-122.42,37.77), ny:xy(-74,40.7), dulles:xy(-77.45,38.95)};
  return g;
}
// europeMap: Балтика й захід СРСР у рамці w × h (типово 480 × 256 — рівно в mapSheet 560×316 при s = 1), (0,0) — центр рамки, усе за рамкою обрізано; море — sea (типово white, як папір).
// Групи: g.land (решта суходолу) · g.ussr (СРСР з Прибалтикою й Калінінградом) · g.sweden · g.frg (ФРН) · g.border — кордон СРСР (суходолом і вздовж берега; червоний пунктир, окрема група) · g.lakes.
// g.xy(lon, lat) → [x,y]; g.pt: leningrad, moscow, stockholm, kaliningrad, riga, tallinn, helsinki, gotland, copenhagen, oslo, berlin, hamburg, nordholz, warsaw, minsk, mildenhall.
function europeMap(parent,x,y,s,o={}){
  const {w=480, h=256, sea='var(--white)', land='var(--land)', ussr='var(--blush)', sweden='var(--sun)', frg='var(--leaf)', lw=2.4} = o;
  const g=G(parent,x,y,s,{},lw), lon0=20, lat0=57.5, kx=12, ky=22.3;
  const xy=(lon,lat)=>[+((lon-lon0)*kx).toFixed(1), +((lat0-lat)*ky).toFixed(1)]; g.xy=xy;
  const id='kitClip'+(++_kitClipN), cl=el(g,'clipPath',{id}); el(cl,'rect',{x:-w/2, y:-h/2, width:w, height:h});
  // усе, що за рамкою, притиснуто до рамки + 14: видима частина та сама, а getBBox мапи ≈ рамка (вписування в плитку чи кадр працює)
  const mx=w/2+14, my=h/2+14, xyc=(lon,lat)=>{ const [px,py]=xy(lon,lat); return [Math.max(-mx,Math.min(mx,px)), Math.max(-my,Math.min(my,py))]; };
  const L=pts=>_geoD(pts.map(([a,b2])=>xyc(a,b2))), Lo=pts=>_geoD(pts.map(([a,b2])=>xyc(a,b2)),false), poly=pts=>polyD(pts.map(([a,b2])=>xyc(a,b2)));
  const main=[[-6,40],[-4,47],[1.6,50.9],[2.5,51.1],[3.6,51.4],[4.2,51.95],[4.6,52.5],[4.8,53],[5.6,53.4],[6.9,53.45],[7.2,53.7],[8,53.6],[8.6,53.9],[8.6,54.5],[8.6,55],[8.1,55.5],
    [8.1,56.5],[8.3,57.1],[9.6,57.6],[10.6,57.75],[10.5,57.2],[10.3,56.6],[10.9,56.4],[10.3,56],[9.8,55.5],[9.9,54.9],[10.2,54.4],[11,54.35],[11.1,54],[12.1,54.2],[13,54.4],[13.6,54.5],
    [14.2,53.95],[15.5,54.15],[16.5,54.5],[17.7,54.8],[18.6,54.7],[18.6,54.4],[19.6,54.45],[19.95,54.9],[20.5,54.95],[21.1,55.25],[21.1,55.7],[21.05,56.4],[21,56.8],[21.6,57.4],
    [22.6,57.75],[23.3,57],[24,56.95],[24.4,57.3],[24.3,57.9],[24.5,58.35],[23.5,58.6],[23.5,59.2],[24.6,59.45],[26,59.6],[28,59.45],[29,59.9],[30.2,59.9],[29.5,60.2],[28.7,60.6],
    [27,60.5],[25.5,60.25],[24.9,60.15],[23,59.85],[22.3,60.3],[21.4,60.75],[21.3,61.6],[21.5,62.4],[21.6,63.1],[22.5,63.8],[23.7,64.3],[24.6,64.9],[25.4,65.4],[24.15,65.85],
    [22.2,65.6],[21.4,64.8],[20.9,64.2],[20.3,63.8],[19.2,63.4],[18.3,62.8],[17.4,62.3],[17.3,61.7],[17.1,61],[17.2,60.7],[18.4,60.3],[18.9,59.9],[18.3,59.4],[17.6,58.9],[16.8,58.6],
    [16.6,57.9],[16.5,57.2],[16.2,56.6],[15.6,56.15],[14.7,56.15],[14.3,55.55],[13.4,55.35],[12.95,55.55],[12.9,55.9],[12.6,56.2],[12.9,56.6],[12.3,57.2],[11.9,57.7],[11.3,58.3],
    [11.2,59],[10.6,59.3],[10.7,59.9],[10.4,59.3],[9.8,59],[9,58.6],[8,58.1],[7,58],[6,58.3],[5.5,58.8],[5.3,59.5],[5,60.4],[5,61.2],[5,62],[6,62.5],[7,62.9],[8.5,63.5],[10,64.5],
    [12,66],[15,68],[20,70],[26,71],[30,70],[38,69],[48,68],[48,40]];
  const isl=[[[12.6,56.05],[12.6,55.7],[12.4,55.3],[12.1,54.95],[11.5,55.2],[11.1,55.45],[11,55.75],[11.6,55.95],[12,56.1]], [[10.4,55.6],[10.8,55.3],[10.6,55.05],[10,55.1],[9.8,55.35],[10,55.55]],
    [[11,54.85],[11.9,54.75],[11.8,54.6],[11.1,54.65]], [[14.7,55.2],[14.9,55.3],[15.15,55.15],[15.05,55],[14.75,55.05]], [[18.15,57.1],[18.2,57.6],[18.75,57.95],[19.1,57.85],[18.9,57.45],[18.6,57.1],[18.35,56.9]],
    [[16.4,56.2],[16.6,56.2],[17.1,57.35],[16.9,57.3]], [[21.8,58.3],[22.3,58.6],[23.1,58.55],[23.3,58.3],[22.6,58.05],[22,57.95]], [[22.2,58.85],[22.6,59.05],[23,58.85],[22.6,58.7]],
    [[19.6,60.1],[20.3,60.4],[20.5,60.1],[19.9,59.95]], [[-6,50],[1.45,51.3],[1.75,52.5],[1.7,52.75],[1.3,52.95],[0.3,52.85],[0.35,53.1],[0.2,53.5],[-0.6,54.5],[-1.6,55.6],[-6,58]]];
  const landD=L(main)+' '+isl.map(L).join(' ');
  const cid='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id:cid}),'path',{d:landD});
  const view=el(g,'g',{'clip-path':`url(#${id})`});
  F(view, rectD(-w/2-4,-h/2-4,w+8,h+8), sea);
  g.land=el(view,'g'); P(g.land, landD, land);
  const ov=el(g.land,'g',{'clip-path':`url(#${cid})`});
  g.ussr=el(ov,'g'); F(g.ussr, poly([[19.62,54.45],[19,55],[20,56.5],[21.3,58.2],[21.8,59.1],[23,59.65],[25,59.75],[26.5,59.95],[27.8,60.1],[27.8,60.55],[28.6,61],[29.3,61.3],[30,61.7],
    [31,62.3],[31.5,62.85],[30.6,63.5],[30,64],[29.9,66],[29,69],[31,71],[50,71],[50,45],[24.2,48],[24,50.8],[23.6,51.5],[23.2,52.2],[23.6,52.7],[23.9,53.2],[23.5,53.95],[22.8,54.36],[21,54.37]]), ussr);
  g.sweden=el(ov,'g'); F(g.sweden, poly([[11.25,59.1],[11.6,59.6],[11.85,59.9],[12.5,60.3],[12.3,61],[12.8,61.4],[12.2,62],[12.1,62.6],[12.3,63.3],[14,65],[16.5,67.5],[20,69.5],[23.5,68],
    [24.15,65.85],[22.5,65.2],[20.5,63.5],[19.5,61.5],[19.3,60.3],[19.3,59.5],[19.5,58],[19.5,56.8],[17.5,56.2],[15.8,55.9],[14.6,55.45],[13.5,55.25],[12.7,55.35],[12.65,55.6],[12.65,56.05],
    [12.2,56.6],[11.6,57.4],[11,58.2],[11,58.9]]), sweden);
  g.frg=el(ov,'g'); F(g.frg, poly([[5.5,55],[8.65,54.9],[9.45,54.83],[10,54.82],[10.8,54.6],[11,54.1],[10.92,53.95],[10.8,53.7],[11.2,53.3],[11.5,53.05],[11,52.85],[10.8,52.4],[11,52],
    [10.5,51.7],[10.2,50.5],[5.5,50.5],[6,51.9],[6.8,52.4],[7.05,52.65],[7.2,53.25],[6.8,53.6]]), frg);
  for(const pts of [[[8.65,54.9],[9.45,54.83],[10,54.82]], [[10.92,53.95],[10.8,53.7],[11.2,53.3],[11.5,53.05],[11,52.85],[10.8,52.4],[11,52],[10.5,51.7]], [[7.2,53.25],[7.05,52.65],[6.8,52.4],[6,51.9]],
    [[11.25,59.1],[11.6,59.6],[11.85,59.9],[12.5,60.3],[12.3,61],[12.8,61.4],[12.2,62],[12.1,62.6],[12.3,63.3]], [[14.2,53.95],[14.3,53.3],[14.6,52.6],[14.75,52.1],[14.95,51.4]]])
    Ld(g.land, Lo(pts));
  P(g.land, landD, 'none');
  g.lakes=el(view,'g'); P(g.lakes, L([[30,60.3],[30.9,59.95],[32.5,60.1],[32.9,60.9],[32.3,61.6],[31.3,61.7],[30.5,61.3],[29.9,60.8]]), sea);
  P(g.lakes, L([[34.4,61.2],[35.6,61.1],[36.4,61.8],[35.9,62.6],[35,62.9],[34.6,62.3]]), sea);
  Ld(view,`M ${xy(18.5,55.6).join(' ')} q 5 -4 10 0 q 5 -4 10 0 M ${xy(21.5,59.2).join(' ')} q 5 -4 10 0 M ${xy(20.2,62).join(' ')} q 5 -4 10 0`);   // хвилі на морі
  g.border=el(view,'g');
  const bd=Lo([[30.6,63.5],[31.5,62.85],[31,62.3],[30,61.7],[29.3,61.3],[28.6,61],[27.8,60.55],[27.5,60.2],[26.5,59.9],[25,59.75],[23.4,59.55],[22.3,59.2],[21.5,58.9],[21.35,58.3],
    [21.3,57.5],[20.8,56.8],[20.7,56],[20.6,55.4],[19.9,55.1],[19.4,54.7],[19.62,54.45],[21,54.37],[22.8,54.36],[23.5,53.95],[23.9,53.2],[23.6,52.7],[23.2,52.2],[23.6,51.5],[24,50.6]]);
  el(g.border,'path',{d:bd, fill:'none'},'stroke:var(--accent);stroke-width:calc(var(--lw) * 3.6);opacity:.22;stroke-linecap:round;stroke-linejoin:round');
  el(g.border,'path',{d:bd, fill:'none'},'stroke:var(--accent);stroke-width:calc(var(--lw) * 1.2);stroke-dasharray:8 5;stroke-linecap:round;stroke-linejoin:round');
  g.pt={leningrad:xy(30.3,59.95), moscow:xy(37.6,55.75), stockholm:xy(18.07,59.33), kaliningrad:xy(20.5,54.7), riga:xy(24.1,56.95), tallinn:xy(24.75,59.44), helsinki:xy(24.94,60.17),
    gotland:xy(18.5,57.5), copenhagen:xy(12.57,55.68), oslo:xy(10.75,59.91), berlin:xy(13.4,52.52), hamburg:xy(10,53.55), nordholz:xy(8.66,53.77), warsaw:xy(21,52.23), minsk:xy(27.56,53.9), mildenhall:xy(.49,52.36)};
  P(g, rectD(-w/2,-h/2,w,h),'none','d');
  return g;
}

/* ---- парашут людини ---- */
// parachute: state 'open' — купол із 5 секцій над фігуркою, (0,0) — ноги фігурки, ≈ 330 заввишки (фігурка s 1 ≈ 120) | 'ground' — купол лежить на землі праворуч від (0,0).
// figure (типово так у 'open') — person із hat (типово 'pilot') і опціями fig (як o в person; 'pressure' — скафандр); руки підняті до строп.
// g.canopy — купол зі стропами: розкрити `gsap.set(pc.canopy, {scale: 0, svgOrigin: '0 0'}); T(pc.canopy, {scale: 1, svgOrigin: '0 0', duration: .4}, at)` — росте з рук;
// g.fig — фігурка (або null), g.hub = [0,-101] — точка, де сходяться стропи; tones — кольори секцій.
function parachute(parent,x,y,s,o={}){
  const {state='open', hat='pilot', fig={}, tones=['var(--white)','var(--paper)'], lw=LWc} = o, figure='figure' in o ? o.figure : state==='open';
  const g=G(parent,x,y,s,{},lw); g.fig=null; g.hub=[0,-101];
  if(state==='ground'){
    F(g, ellD(128,1,132,6),'var(--landDk)');
    g.canopy=el(g,'g');
    Ld(g.canopy,'M 0 -3 L 44 -12 M 0 -3 L 52 -30 M 0 -3 L 60 -46');
    const hum=[[216,24,14],[186,34,20],[150,44,28],[112,50,36],[70,50,44]];
    hum.forEach(([cx,hw,hh],i)=>{ P(g.canopy,`M ${cx-hw} 0 Q ${cx-hw*.9} ${-hh*1.25} ${cx} ${-hh} Q ${cx+hw*.9} ${-hh*.8} ${cx+hw} 0 Z`, tones[(i+1)%tones.length]);
      Ld(g.canopy,`M ${cx-hw*.3} -2 Q ${cx-hw*.2} ${-hh*.5} ${cx+hw*.1} ${-hh*.85}`); });
    if(figure){ g.fig=person(g,-26,0,1,hat,false,false,lw/s,fig); }
    return g;
  }
  const wrap=el(g,'g',{transform:'translate(0 -101)'}); g.canopy=el(wrap,'g');
  const A=-230, xs=[-112,-67,-22,22,67,112], sk=xs.map(xx=>[xx, +(-130-8*(1-(xx/112)**2)).toFixed(1)]);
  Ld(g.canopy, sk.map(([xx,yy])=>`M ${xx<0?-27:27} 3.6 L ${xx} ${yy}`).join(' '));
  const ctrl=([xx,yy])=>[+(xx*1.08).toFixed(1), +(A+(yy-A)*.08).toFixed(1)];
  for(let i=0;i<5;i++){ const a=sk[i], b2=sk[i+1], ca=ctrl(a), cb=ctrl(b2), mx=(a[0]+b2[0])/2, my=Math.max(a[1],b2[1])+12;
    P(g.canopy,`M 0 ${A} Q ${ca[0]} ${ca[1]} ${a[0]} ${a[1]} Q ${mx} ${my} ${b2[0]} ${b2[1]} Q ${cb[0]} ${cb[1]} 0 ${A} Z`, tones[i%tones.length]); }
  P(g.canopy, ellD(0,A+3,9,3.4),'var(--hL)','d');
  if(figure){ const f=g.fig=person(g,0,0,1,hat,false,false,lw/s,fig);
    f.arm.setAttribute('transform','rotate(-135 12.5 -73)'); f.armL.setAttribute('transform','rotate(135 -12.5 -73)'); }
  return g;
}

/* ---- секундомір ---- */
// stopwatch: центр циферблата (0,0), r — радіус (типово 60, усього ≈ 140 × 170); sec — початкове положення стрілки (секунди), text — цифри на табло ('00:00').
// g.hand — стрілка (дивиться на 0): T(sw.hand, {rotation: sw.deg(15), svgOrigin: '0 0'}, at); g.deg(sec) → кут; g.crown — коронка (натиснути: T(sw.crown, {y: 4})),
// g.text — текст табло, g.setText('64:20') — змінити одразу
function stopwatch(parent,x,y,s,o={}){
  const {r=60, sec=0, text='00:00', rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  const btn=el(g,'g',{transform:'rotate(42)'}); P(btn, rrectD(-6,-r-19,12,12,3),'var(--ironL)');
  g.crown=el(g,'g'); P(g.crown, rectD(-6,-r-20,12,14),'var(--ironL)'); P(g.crown, rrectD(-13,-r-31,26,13,5),'var(--ironL)'); Ld(g.crown,`M -6 ${-r-29} L -6 ${-r-20} M 0 ${-r-29} L 0 ${-r-20} M 6 ${-r-29} L 6 ${-r-20}`);
  P(g, circleD(0,0,r+10),'var(--ironM)'); Lm(g,`M ${-(r+5)*.7} ${-(r+5)*.7} A ${r+5} ${r+5} 0 0 1 ${(r+5)*.2} ${-(r+5)*.98}`);
  P(g, circleD(0,0,r),'var(--white)');
  let d=''; for(let i=0;i<60;i++){ const a=i/60*Math.PI*2, r0=i%5?r*.88:r*.8; d+=`M ${(Math.sin(a)*r0).toFixed(1)} ${(-Math.cos(a)*r0).toFixed(1)} L ${(Math.sin(a)*r*.95).toFixed(1)} ${(-Math.cos(a)*r*.95).toFixed(1)} `; } Ld(g,d);
  P(g, rrectD(-r*.44,r*.24,r*.88,r*.32,4),'var(--hL)','d');
  g.text=TX(g,0,r*.5,text,+(r*.24).toFixed(1),{font:'Golos Text',fill:'var(--ink)',ls:1}); g.setText=t=>{ g.text.textContent=t; return g; };
  g.hand=el(g,'g'); P(g.hand,`M -2.4 ${r*.2} L -1.2 ${-r*.84} L 1.2 ${-r*.84} L 2.4 ${r*.2} Z`,'var(--accent)');
  if(sec) g.hand.setAttribute('transform',`rotate(${sec*6})`);
  P(g, circleD(0,0,5.5),'var(--accentDk)','d'); F(g, circleD(0,0,1.8),'var(--white)');
  g.deg=v=>v*6;
  return g;
}

/* ---- Davy Crockett: джип, безвідкатна гармата, атомний «кавун», ковпак-єнот ---- */
// jeep: армійський M38 збоку, ніс праворуч, (0,0) — земля під серединою, ≈ 330 × 130 (колеса r 34; s ≈ 2.6 — кадр петлі short-05).
// Фігурки садити в g.seatF / g.seatR (передне/заднє сидіння): trooper(j.seatF, 0, 0, 1, {lw: LWc / sДжипа, …}) — фігурка в масштабі джипа, видно від грудей над бортом;
// усе, що нижче підлоги кузова, обрізано (вистрибнути за борт — показати окрему фігурку поза джипом). g.wheels (r 34: крутити навколо '-88 -34' і '92 -34'), g.star (зірка — блиск),
// g.exhaust — група на кінці вихлопної труби (дим малювати в ній; g.exhaustXY), g.mount = [x,y] — місце гармати на задній палубі (recoillessRifle mount:'jeep'), g.body — кузов
function jeep(parent,x,y,s,o={}){
  const {flip=false, tone='var(--leafDk)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  F(b, ellD(0,0,156,6),'var(--landDk)');
  P(b, rrectD(-168,-106,16,66,7),'var(--ink)'); _Ls(b,'M -160 -100 L -160 -46','var(--ironD)',.9);                       // запаска ззаду
  g.exhaust=el(b,'g',{transform:'translate(-160 -40)'}); g.exhaustXY=[-160,-40];
  limb(b,'M -112 -40 L -158 -40','var(--ironD)',4);
  P(b, rrectD(4,-108,16,30,5),'var(--hXD)'); P(b, rrectD(-88,-104,15,26,5),'var(--hXD)');                              // спинки сидінь
  const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'rect',{x:-240, y:-600, width:480, height:556});
  const seats=el(b,'g',{'clip-path':`url(#${id})`});
  g.seatR=el(seats,'g',{transform:'translate(-44 -22)'}); g.seatF=el(seats,'g',{transform:'translate(30 -24)'});
  g.wheels=[-88,92].map(wx=>{ const q=el(b,'g'); P(q, circleD(wx,-34,34),'var(--ink)'); _Ls(q, circleD(wx,-34,27),'var(--ironD)',.7);
    P(q, circleD(wx,-34,17),'var(--ironM)','d'); P(q, circleD(wx,-34,6.5),'var(--ironL)','d');
    let d=''; for(let i=0;i<5;i++){ const a=i/5*Math.PI*2; d+=circleD(+(wx+Math.cos(a)*11.5).toFixed(1),+(-34+Math.sin(a)*11.5).toFixed(1),1.6)+' '; } F(q,d,'var(--ironXD)'); return q; });
  g.body=el(b,'g');
  P(g.body,'M -152 -82 L -24 -82 Q -10 -82 -2 -72 Q 8 -64 26 -64 L 46 -64 L 46 -44 L -49.3 -44 A 40 40 0 0 0 -126.7 -44 L -152 -44 Z',tone);   // кузов-ванна з вирізом дверей
  F(g.body,'M -150.6 -80.6 L -24 -80.6 Q -11 -80.6 -3.4 -71 L -1 -68.6 L -150.6 -74.6 Z','var(--mudD)'); P(g.body,'M -152 -82 L -24 -82 Q -10 -82 -2 -72 Q 8 -64 26 -64 L 46 -64','none');
  Ld(g.body,'M -60 -78 L -60 -48 M -152 -50 L -128 -50 M -48 -50 L 46 -50'); P(g.body, rrectD(-155,-74,6,9,2),'var(--accent)','d');
  P(g.body,'M 44 -92 L 150 -92 L 156 -88 L 156 -74 L 44 -74 Z',tone);                                                     // капот
  Ld(g.body,'M 48 -86 L 150 -86'); P(g.body, rrectD(150,-92,10,46,3),tone); Ld(g.body,'M 153 -86 L 153 -52 M 157 -86 L 157 -52');
  P(g.body, circleD(156,-80,4.4),'var(--hL)','d');
  P(g.body,'M 40 -74 L 162 -74 Q 170 -74 170 -66 L 40 -66 Z',tone);                                                       // плаське крило
  P(g.body, rrectD(164,-52,12,8,2),'var(--ironD)','d'); P(g.body, rrectD(-160,-50,10,8,2),'var(--ironD)','d');
  P(g.body,'M 46 -95 L 136 -95 L 136 -92 L 46 -92 Z','var(--ironM)','d'); P(g.body, circleD(46,-93.5,3),'var(--ironD)','d');          // відкинуте вітрове скло
  limb(g.body,'M 30 -72 L 42 -98','var(--ironXD)',2.4); P(g.body, ellD(43,-99,3,9),'none','d');                          // кермо
  g.star=el(g.body,'g'); P(g.star, circleD(104,-83,7.5),'var(--paper)','d'); F(g.star, polyD(starPts(104,-83,6.4,2.6)),'var(--white)'); P(g.star, polyD(starPts(104,-83,6.4,2.6)),'none','d');
  g.mount=[-70,-82];
  return g;
}
// recoillessRifle: безвідкатна гармата M28/M29 збоку, дуло праворуч; size 'small' (≈ 190, M28) | 'big' (≈ 340, M29); mount 'tripod' — тринога на землі, (0,0) — земля під опорою |
// 'jeep' — коротка тумба, (0,0) — палуба джипа (j.mount); elev — кут підйому, градуси. g.tube — труба: T(rf.tube, {rotation: -22, svgOrigin: '0 0'}, at) (кут від'ємний — дуло вгору);
// g.tip — група на дулі (снаряд: atomicRound(rf.tip, 0, 0, k, {lw: LWc / sГармати / k}) — шток іде в дуло), g.back — група за розтрубом (задув), g.legs, g.pivot = [x,y] опори
function recoillessRifle(parent,x,y,s,o={}){
  const {size='small', mount='tripod', elev=0, flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  const big=size==='big', L=big?340:190, D=big?24:15, H=mount==='jeep'?(big?36:30):(big?112:80), x0=-L*.3, x1=L*.7;
  g.legs=el(b,'g');
  if(mount==='jeep'){ P(g.legs, rrectD(-14,-6,28,6,2),'var(--ironD)','d'); limb(g.legs,`M 0 -4 L 0 ${-H+6}`,'var(--ironM)',big?7:5.5); }
  else { F(b, ellD(0,0,H*.75,4),'var(--landDk)');
    limb(g.legs,`M 0 ${-H} L ${-H*.12} 0`,'var(--ironD)',big?5:4);
    limb(g.legs,`M 0 ${-H} L ${H*.62} -1`,'var(--ironM)',big?5.5:4.5); limb(g.legs,`M 0 ${-H} L ${-H*.66} -1`,'var(--ironM)',big?5.5:4.5);
    for(const fx of [H*.62,-H*.66]) P(g.legs, rrectD(fx-6,-3,12,4,2),'var(--ironD)','d'); }
  g.pivot=[0,-H];
  const wrap=el(b,'g',{transform:`translate(0 ${-H})`}); g.tube=el(wrap,'g'); if(elev) g.tube.setAttribute('transform',`rotate(${-elev})`);
  const t=g.tube, r=D/2;
  g.back=el(t,'g',{transform:`translate(${x0-D*1.3} 0)`});
  P(t, rrectD(-D*.7,-r*.2,D*1.4,D*.9,3),'var(--ironM)','d');                                                              // люлька на опорі
  P(t, rrectD(x0+D*.6,r+2,(x1-x0)*.62,D*.32,2),'var(--ironD)','d'); Ld(t,`M ${x0+D*.6+(x1-x0)*.62} ${r+2+D*.16} L ${x0+D*.6+(x1-x0)*.75} ${r+2+D*.16}`);   // рушниця-пристрілювач
  limb(t,`M ${x0+D*.9} ${r} L ${x0+D*.6} ${r+D*.95}`,'var(--ironXD)',big?5:4);                                         // руків'я спуску
  P(t, polyD([[x0+2,-r*.8],[x0-D*1.3,-r*1.5],[x0-D*1.3,r*1.5],[x0+2,r*.8]]),'var(--ironXD)');                            // розтруб
  P(t, rrectD(x0,-r,x1-x0,D,r*.6),'var(--ironD)'); Lm(t,`M ${x0+D} ${-r*.45} L ${x1-D*.6} ${-r*.45}`);
  P(t, rrectD(x1-D*.5,-r*1.15,D*.5,r*2.3,2),'var(--ironM)','d');
  Ld(t,`M ${x0+(x1-x0)*.35} ${-r} L ${x0+(x1-x0)*.35} ${r} M ${x0+D*.5} ${-r} L ${x0+D*.5} ${r}`);
  P(t, rrectD(-D*.4,-r-D*.55,D*.9,D*.55,2),'var(--ironM)','d'); P(t, rrectD(D*.1,-r-D*.48,D*.35,D*.3,1.5),'var(--glass)','d');   // приціл
  g.tip=el(t,'g',{transform:`translate(${x1} 0)`});
  return g;
}
// atomicRound: снаряд M388 «атомний кавун» збоку, ніс праворуч; (0,0) — кінець штока, що входить у дуло; ≈ 128 × 44 (яйце 80 × 44 + шток).
// g.fins — 4 стабілізатори (розкрити по черзі: gsap.set(rd.fins, {scale: 0, svgOrigin: '50 0'}); T(rd.fins[i], {scale: 1, svgOrigin: '50 0', duration: .08}, at)),
// g.trefoil — знак радіації (g.halo — жовте сяйво за ним, opacity 0), g.hatAt = [88,-22] — куди садити coonskinCap; fins:false — стабілізатори складені (scale 0).
// cut:true — розрізаний уздовж: g.top — верхня половина (знімається), g.bottom — нижня з розрізом, g.core — сіре ядро зі знаком радіації в дротах
function atomicRound(parent,x,y,s,o={}){
  const {cut=false, fins=true, rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), cx=88, RX=40, RY=22;
  P(g, rrectD(0,-4,54,8,3),'var(--ironM)'); Ld(g,'M 12 -4 L 12 4 M 20 -4 L 20 4');
  const finD=[[[60,-12],[44,-32],[33,-32],[40,-9]],[[60,12],[44,32],[33,32],[40,9]],[[58,-6],[38,-20],[30,-19],[40,-3]],[[58,6],[38,20],[30,19],[40,3]]];
  g.fins=[];
  [2,3].forEach(i=>{ const q=el(g,'g'); P(q, polyD(finD[i]),'var(--ironM)'); g.fins[i]=q; });
  const stripes=k=>F(k,[-.62,-.22,.22,.62].map(v=>`M ${cx-RX+3} 0 Q ${cx} ${(v*RY*2-5).toFixed(1)} ${cx+RX-3} 0 Q ${cx} ${(v*RY*2+5).toFixed(1)} ${cx-RX+3} 0 Z`).join(' '),'var(--leafDk)');
  const egg=ellD(cx,0,RX,RY);
  const tref=p=>{ const q=el(p,'g'); g.trefoil=q; g.halo=el(q,'g',{},'opacity:0'); F(g.halo, circleD(cx+12,-2,15),'var(--sunHalo)');
    P(q, circleD(cx+12,-2,8),'var(--sun)','d'); const c0=[cx+12,-2]; let d='';
    for(const a0 of [-30,-150,90]){ const a1=(a0-30)*Math.PI/180, a2=(a0+30)*Math.PI/180, r1=2.2, r2=7;
      d+=`M ${(c0[0]+Math.cos(a1)*r1).toFixed(2)} ${(c0[1]+Math.sin(a1)*r1).toFixed(2)} L ${(c0[0]+Math.cos(a1)*r2).toFixed(2)} ${(c0[1]+Math.sin(a1)*r2).toFixed(2)} A ${r2} ${r2} 0 0 1 ${(c0[0]+Math.cos(a2)*r2).toFixed(2)} ${(c0[1]+Math.sin(a2)*r2).toFixed(2)} L ${(c0[0]+Math.cos(a2)*r1).toFixed(2)} ${(c0[1]+Math.sin(a2)*r1).toFixed(2)} Z `; }
    F(q, d+circleD(c0[0],c0[1],1.4),'var(--ink)'); return q; };
  if(!cut){ g.egg=el(g,'g'); P(g.egg,egg,'var(--leaf)'); stripes(g.egg); P(g.egg,egg,'none'); P(g.egg, circleD(cx+RX+1,0,3.2),'var(--ironM)','d'); tref(g.egg); }
  else {
    g.bottom=el(g,'g'); const bot=`M ${cx-RX} 0 A ${RX} ${RY} 0 0 0 ${cx+RX} 0 Z`, topD=`M ${cx-RX} 0 A ${RX} ${RY} 0 0 1 ${cx+RX} 0 Z`;
    P(g.bottom,bot,'var(--leaf)'); F(g.bottom,[.22,.62].map(v=>`M ${cx-RX+3} 0 Q ${cx} ${(v*RY*2-5).toFixed(1)} ${cx+RX-3} 0 Q ${cx} ${(v*RY*2+5).toFixed(1)} ${cx-RX+3} 0 Z`).join(' '),'var(--leafDk)'); P(g.bottom,bot,'none');
    P(g.bottom, ellD(cx,0,RX,8),'var(--white)'); P(g.bottom, ellD(cx,0,RX-6,5.5),'var(--ironD)','d');
    g.core=el(g.bottom,'g'); Ld(g.core,`M ${cx-28} 1 Q ${cx-18} -8 ${cx-8} -4 M ${cx+28} 1 Q ${cx+20} -9 ${cx+9} -5 M ${cx-20} 3 Q ${cx-10} 6 ${cx-4} 2 M ${cx+22} 3 Q ${cx+12} 7 ${cx+5} 2`);
    P(g.core, circleD(cx,-4,10.5),'var(--ironM)'); Lm(g.core,`M ${cx-6} -10 Q ${cx-2} -13 ${cx+3} -12`);
    tref(el(g.core,'g',{transform:`translate(${cx} -4) scale(.62) translate(${-(cx+12)} 2)`}));
    g.top=el(g,'g'); P(g.top,topD,'var(--leaf)'); F(g.top,[-.62,-.22].map(v=>`M ${cx-RX+3} 0 Q ${cx} ${(v*RY*2-5).toFixed(1)} ${cx+RX-3} 0 Q ${cx} ${(v*RY*2+5).toFixed(1)} ${cx-RX+3} 0 Z`).join(' '),'var(--leafDk)'); P(g.top,topD,'none');
    P(g.top, `M ${cx+RX-2} 0 A 3.2 3.2 0 0 1 ${cx+RX+4.2} 0 Z`,'var(--ironM)','d');
  }
  [0,1].forEach(i=>{ const q=el(g,'g'); P(q, polyD(finD[i]),'var(--ironL)'); Ld(q,`M ${finD[i][0][0]-6} ${finD[i][0][1]*.9} L ${finD[i][1][0]+2} ${finD[i][1][1]*.92}`); g.fins[i]=q; });
  if(!fins) g.fins.forEach(q=>q.setAttribute('transform','matrix(0.0001 0 0 0.0001 50 0)'));
  g.hatAt=[cx,-RY];
  return g;
}
// coonskinCap: ковпак-єнот, (0,0) — низ ковпака посередині (на голову: y голови − 14), ≈ 60 × 40 + хвіст 70 (ліворуч-донизу; flip — праворуч);
// g.tail — хвіст: гойдати T(cap.tail, {rotation: 12, svgOrigin: '-22 -14'}, at) (у flip — '22 -14'); g.dome — купол
function coonskinCap(parent,x,y,s,o={}){
  const {flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  g.tail=el(b,'g');
  const seg=[[-50,40,6.5,'var(--mud)'],[-45,28,7,'var(--hM)'],[-39,16,7.5,'var(--mud)'],[-33,5,8,'var(--hM)'],[-26,-6,8.5,'var(--mud)']];
  seg.forEach(([sx,sy,rr2,tone],i)=>{ const nx=i<4?seg[i+1]:[-20,-16], a=Math.atan2(nx[1]-sy,nx[0]-sx)*180/Math.PI;
    P(g.tail, ellD(0,0,rr2*1.2,rr2), tone).setAttribute('transform',`translate(${sx} ${sy}) rotate(${a.toFixed(1)})`); });
  Ld(g.tail,'M -52 45 L -54 49 M -48 46 L -47 50');
  g.dome=el(b,'g');
  let dd='M -31 0'; for(let i=0;i<=30;i++){ const t=Math.PI-i/30*Math.PI, q=i%2?1.1:-.4; dd+=` L ${(Math.cos(t)*(30+q)).toFixed(1)} ${(-1-Math.sin(t)*(37+q)).toFixed(1)}`; }
  P(g.dome, dd+' L 31 0 Z','var(--mudLt)');
  Ld(g.dome,'M -18 -24 q 2 -4 5 -5 M -6 -31 q 1 -4 4 -5 M 8 -30 q 1 -4 4 -4 M 17 -22 q 1 -4 4 -5 M -22 -12 q 1 -4 4 -5 M 21 -11 q 1 -4 4 -5 M -9 -18 q 1 -4 4 -5 M 3 -21 q 1 -4 4 -5 M 10 -12 q 1 -4 4 -4 M -14 -8 q 1 -4 4 -4');
  P(g.dome, rrectD(-31,-7,62,8,3),'var(--mud)','d');
  return g;
}

/* ---- Emu War: ему, кулемет Lewis, гільзи, медаль ---- */
// emu: (0,0) — земля між лапами, ≈ 120 заввишки (вищий за людину s 1), ніс праворуч (flip — ліворуч). Опції: walk — ходу веде libLive (як у фігурок), look — зсув зіниці, medal — медаль на шиї.
// Частини: g.body (випнути груди: scale навколо '-2 -64'), g.neck (шия з головою; дзьобнути/пити: rotation навколо '20 -76'), g.head (нахил навколо '34 -112'),
// g.eye (кліп: scaleY навколо '36 -115'), g.pupil, g.legL / g.legR (стегно (0,-46)), g.medal (opacity). Вміння в g.pose: look (±2), walk (0..1.5 — 1.5 «стройовий» крок), pace (8 — хода, 16 — біг).
function emu(parent,x,y,s,o={}){
  const {flip=false, walk=false, look=0, medal:hasMedal=false, shadow=true, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  if(shadow) F(b, ellD(2,0,26,4),'var(--landDk)');
  const leg=(cls,dx,tone)=>{ const q=el(b,'g',walk?{class:cls,'data-hip':'-46'}:{});
    limb(q,`M ${dx} -46 L ${dx-7} -24 L ${dx+3} -4`,tone,4.2); Ld(q,`M ${dx+2} -2 L ${dx+14} -1 M ${dx+2} -2 L ${dx+11} -6.5 M ${dx+2} -2 L ${dx-5} -1`); return q; };
  g.legL=leg('pLegL',-3,'var(--ironD)'); g.legR=leg('pLegR',1,'var(--ironM)');
  g.neck=el(b,'g');
  limb(g.neck,'M 18 -74 Q 31 -86 27 -97 Q 23 -107 31 -111','var(--ironL)',8);
  g.head=el(g.neck,'g');
  P(g.head, polyD([[42,-115.5],[53.5,-112.5],[42.5,-109.5]]),'var(--hXD)');
  P(g.head, ellD(36,-113,8.5,6.5),'var(--ironL)');
  g.eye=el(g.head,'g'); P(g.eye, circleD(36,-115,4),'var(--white)','d');
  g.pupil=el(g.eye,'g'); F(g.pupil, circleD(36.4+look,-115,2),'var(--ink)'); F(g.pupil, circleD(37+look,-115.8,.7),'var(--white)');
  g.body=el(b,'g');
  P(g.body,'M -37 -64 Q -38 -86 -8 -89 Q 22 -90 30 -72 Q 35 -58 22 -48 Q 18 -40 13 -46 Q 9 -38 4 -45 Q -1 -37 -6 -45 Q -11 -37 -16 -45 Q -22 -38 -26 -47 Q -34 -42 -35 -50 Q -42 -50 -37 -64 Z','var(--mud)');   // кругле тіло з кошлатою бахромою
  _Ls(g.body,'M -28 -70 q 4 -4 9 -1 M -14 -80 q 4 -4 9 -1 M 2 -80 q 4 -4 9 -1 M 16 -72 q 3 -3 7 -1 M -22 -59 q 4 -4 9 -1 M -6 -66 q 4 -4 9 -1 M 9 -61 q 4 -4 9 -1 M -31 -55 q 3 -3 6 -1 M -10 -53 q 4 -4 9 -1 M 6 -51 q 3 -3 6 -1','var(--mudLt)',.9);
  g.medal=el(b,'g',{},hasMedal?'':'opacity:0');
  medal(g.medal,22,-74,.42,{loop:22,lw:lw/s});
  _lookable(g,[g.pupil],look); _walker(g,8);
  g.dataset.px=x; if(b!==g){ b.pose=g.pose; b.dataset.px=x; }
  return g;
}
// lewisGun: кулемет Lewis збоку, дуло праворуч, (0,0) — під пістолетним руків'ям (кулемет стоїть на сошках на тій самій землі), ≈ 172 завдовжки; rot — нахил навколо (0,0).
// g.drum — диск-магазин (окрема група: відпасти, лежати поруч), g.drumTicks — риски диска; «крутити»: T(lg.pose, {spin: 6, duration: 1}, at) (або lg.drumTicks.style.strokeDashoffset у live());
// g.bipod — сошки, g.flash — спалах на дулі (opacity 0), g.spring — пружинка збоку (opacity 0), g.muzzle = [122,-27], g.gun — усе, крім сошок
function lewisGun(parent,x,y,s,o={}){
  const {flip=false, rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  g.bipod=el(b,'g'); limb(g.bipod,'M 92 -21 L 84 0','var(--ironD)',3.2); limb(g.bipod,'M 92 -21 L 104 0','var(--ironM)',3.4); P(g.bipod, circleD(92,-20,3),'var(--ironD)','d');
  g.gun=el(b,'g'); const q=g.gun;
  P(q,'M -12 -34 L -50 -26 L -52 -12 L -45 -12 L -12 -22 Z','var(--wood)'); Ld(q,'M -44 -24 L -46 -13'); P(q, rrectD(-54,-27,6,16,2),'var(--ironD)','d');
  P(q,'M -2 -20 L 8 -20 L 3 0 L -6 0 Z','var(--wood)'); Ld(q,'M 9 -19 Q 13 -11 7 -8');
  P(q, polyD([[100,-37],[113,-31],[113,-23],[100,-17]]),'var(--ironD)'); limb(q,'M 112 -27 L 121 -27','var(--ironXD)',3.2);
  P(q, rrectD(20,-38,82,22,7),'var(--ironD)'); Ld(q,'M 34 -38 L 34 -16 M 46 -38 L 46 -16 M 58 -38 L 58 -16 M 70 -38 L 70 -16 M 82 -38 L 82 -16'); Lm(q,'M 26 -33.5 L 96 -33.5');
  P(q, rrectD(-14,-37,38,19,4),'var(--ironM)'); Ld(q,'M -4 -37 L -4 -18'); P(q, circleD(14,-27,2.6),'var(--ironL)','d');
  g.drum=el(q,'g'); P(g.drum, ellD(5,-45,28,7.5),'var(--ironM)'); P(g.drum, ellD(5,-47,8,2.8),'var(--ironD)','d');
  g.drumTicks=el(g.drum,'path',{d:'M -19 -43.5 A 24 5 0 0 0 29 -43.5', fill:'none'},'stroke:var(--ironXD);stroke-width:calc(var(--lw) * 2);stroke-dasharray:2.4 4');
  let sp=0; _pose(g,'spin',()=>sp,n=>{ sp=+n||0; g.drumTicks.style.strokeDashoffset=(-sp*6).toFixed(2); });
  g.flash=el(b,'g',{},'opacity:0'); P(g.flash, polyD(starPts(132,-27,15,6,8)),'var(--flameLt)','d'); F(g.flash, polyD(starPts(131,-27,7,3,6)),'var(--flame)');
  g.spring=el(b,'g',{},'opacity:0'); limb(g.spring,'M 2 -36 l -5 -3 l 9 -3 l -9 -3 l 9 -3 l -9 -3 l 9 -3 l -4 -2','var(--ironL)',1.6);
  g.muzzle=[122,-27];
  return g;
}
// casing: гільза .303, центр (0,0), ≈ 9 × 24 (дно знизу); rot — поворот навколо центру
const _CASE=[[-4.5,12],[4.5,12],[4.5,9.5],[4,9],[4,-3],[2.6,-6.5],[2.6,-12],[-2.6,-12],[-2.6,-6.5],[-4,-3],[-4,9],[-4.5,9.5]];
function casing(parent,x,y,s,o={}){
  const {rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  P(g, polyD(_CASE),'var(--flame)'); F(g, rectD(-4.4,9,8.8,2.9),'var(--ember)'); Ld(g,'M -4 9 L 4 9 M -4 -3 L 4 -3');
  _Ls(g,'M -1.8 6.5 L -1.8 -2.5','var(--sun)',.8);
  return g;
}
// casingHeap: гора стріляних гільз, (0,0) — середина основи на землі, w × h (типово 720 × 280); seed — свій рандом (однакова гора в будь-якій сцені).
// g.grow — гора: виростити T(heap.grow, {scaleY: 1, svgOrigin: '0 0', duration: .4}, at) після gsap.set(heap.grow, {scaleY: 0, svgOrigin: '0 0'}); g.loose — розсипані біля підніжжя (loose:false — без)
function casingHeap(parent,x,y,s,o={}){
  const {w=720, h=280, seed=7, loose=true, n=Math.round(w*h/2300), k=1.4, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), R=_rng(seed), f1=v=>+v.toFixed(1);
  F(g, ellD(0,3,w*.52,9),'var(--landDk)');
  g.grow=el(g,'g');
  const top=xx=>-h*Math.pow(Math.max(0,1-(2*xx/w)**2),.75);
  const rad=Math.max(12,w/24), circ=[];
  for(let xx=-w/2+rad*.6; xx<=w/2-rad*.6; xx+=rad*.95) circ.push([f1(xx), f1(top(xx)+rad*.75), f1(rad*(.85+R()*.3))]);
  let base=`M ${-w/2} 0`; for(let i=0;i<=24;i++){ const xx=-w/2+w*i/24; base+=` L ${f1(xx)} ${f1(top(xx)+rad*.8)}`; } base+=` L ${w/2} 0 Z`;
  blob(g.grow,circ,'var(--flame)',' '+base);
  const pts=[]; for(let t=0;t<n*30 && pts.length<n;t++){ const xx=(R()-.5)*w*.94, yy=top(xx)+rad*.3+R()*(-top(xx)-rad*.5);
    if(yy>-6 || pts.some(([px,py])=>Math.hypot(px-xx,py-yy)<15*k)) continue; pts.push([xx,yy,R()*360]); }
  pts.sort((a2,b2)=>a2[1]-b2[1]);
  const tr=(px,py,a,[cx,cy])=>{ const c=Math.cos(a*Math.PI/180), sn=Math.sin(a*Math.PI/180); return [f1(px+(cx*c-cy*sn)*k), f1(py+(cx*sn+cy*c)*k)]; };
  let dB='', dR='', dH='';
  for(const [px,py,a] of pts){ dB+=polyD(_CASE.map(q=>tr(px,py,a,q)))+' '; dR+=polyD([[-4.4,9],[4.4,9],[4.4,11.9],[-4.4,11.9]].map(q=>tr(px,py,a,q)))+' ';
    const h1=tr(px,py,a,[-1.8,6.5]), h2=tr(px,py,a,[-1.8,-2.5]); dH+=`M ${h1[0]} ${h1[1]} L ${h2[0]} ${h2[1]} `; }
  P(g.grow,dB,'var(--flame)','d'); F(g.grow,dR,'var(--ember)'); _Ls(g.grow,dH,'var(--sun)',.8);
  g.loose=el(g,'g');
  if(loose) for(const [px,a] of [[-w*.56,70],[-w*.5,-20],[-w*.43,100],[w*.47,30],[w*.53,-70],[w*.58,15]]) casing(g.loose,f1(px),-5,k,{rot:a,lw:lw/s});
  return g;
}
// medal: медаль на стрічці, (0,0) — верх стрічки (затиск у пальцях), ≈ 24 × 46; loop — довжина стрічки-петлі навколо шиї (0 — без);
// g.ribbon, g.disk, g.glint — зірочка блиску (opacity 0); гойдати весь предмет навколо (0,0); у руку: medal(fig.hand, 0, 0, .7, {lw: LWc / sФігурки})
function medal(parent,x,y,s,o={}){
  const {rot=0, loop=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  g.ribbon=el(g,'g');
  if(loop){ for(const k of [-1,1]){ P(g.ribbon,`M ${k*9} 2 L ${k*(loop*.42+3)} ${-loop} L ${k*(loop*.42-3)} ${-loop} L ${k*3} 2 Z`, k<0?'var(--accent)':'var(--paper)'); } }
  F(g.ribbon, rectD(-10,0,10,24),'var(--accent)'); F(g.ribbon, rectD(0,0,10,24),'var(--paper)'); F(g.ribbon, rectD(-3,0,3,24),'var(--paper)');
  P(g.ribbon, rectD(-10,0,20,24),'none'); P(g.ribbon, rrectD(-11,-2,22,5,2),'var(--sun)','d');
  P(g, circleD(0,25,2.6),'none','d');
  g.disk=el(g,'g'); P(g.disk, circleD(0,36,12),'var(--sun)'); Ld(g.disk, circleD(0,36,8.8)); F(g.disk, polyD(starPts(0,36,7,3)),'var(--ink)');
  g.glint=el(g,'g',{},'opacity:0'); P(g.glint, polyD(starPts(8,28,7,1.8,4)),'var(--white)','d');
  return g;
}

/* ====================================================================================================
   Kit 1.7.0 (відео 05 про SR-71: U-2, термометр, пусковий візок «Buick»; у fx.js — ringMark і counter на 3–4 цифри).
   Наявне змінено точково: aircraft знає тип u2. Без нових опцій усе малюється піксель у піксель як у 1.6.0. Нових кольорів і товщин немає.
   ==================================================================================================== */
_JET.u2={body:'var(--ironXD)', dk:'var(--night3)', cone:'var(--ironD)', mk:false};

/* ---- U-2 (через aircraft) ---- */
// aircraft({type:'u2', view:'side'|'top'}): розвідник-«планер» 1960 р., темний (ironXD), типово без знаків; фюзеляж ≈ 340, розмах ≈ 665 (≈ 2 × довжини), один двигун.
// side — ніс праворуч, (0,0) — земля під серединою; шасі-«велосипед»: головне під носом, хвостове, «pogo» під ближнім крилом; gear:false — у польоті, висота та сама.
// top — ніс праворуч, (0,0) — центр. Частини: g.wingL / g.wingR — крила окремо (top: верхнє / нижнє; side: дальнє / ближнє), корені — g.rootL / g.rootR = [x,y]:
// відламати T(j.wingR, {x: 60, y: 150, rotation: 70, svgOrigin: j.rootR.join(' ')}, at) · g.tail (кіль) · g.canopy · g.engines (сопло) · g.flame (вихлоп, opacity 0, доки не flame)
// · g.gear · g.marks (знаки, якщо marks; у top — на крилах, їдуть разом із крилом).
function _u2(g,b,o,c){
  const {view,gear,flame,s,lw,mk,body,dk,hide,mark,fl}=c;
  const HI=(p,d)=>_Ls(p,d,'var(--ironD)',.7);
  g.flame=hide(el(b,'g'),flame); g.gear=el(b,'g'); g.engines=el(b,'g'); g.marks=el(b,'g');
  if(view==='top'){
    const sym=a=>polyD([...a, ...a.slice().reverse().map(([px,py])=>[px,-py])]);
    fl(-170,0,78,6);
    for(const k of [-1,1]){ const w=el(b,'g'), Y=v=>k*v; if(k<0){ g.wingL=w; g.rootL=[-12,-12]; } else { g.wingR=w; g.rootR=[-12,12]; }
      P(w,`M 22 ${Y(12)} L 7 ${Y(316)} Q 4 ${Y(332)} -8 ${Y(332)} Q -20 ${Y(332)} -23 ${Y(318)} L -46 ${Y(12)} Z`,body);
      HI(w,`M -35 ${Y(22)} L -15 ${Y(300)} M -23.8 ${Y(178)} L -33.5 ${Y(178)} M 13 ${Y(30)} L 2 ${Y(296)}`);
      if(mk) roundel(w,-8,Y(240),1,{mark:mk,r:12,lw:lw/s}); }
    for(const k of [-1,1]) P(b,`M -116 ${k*8} L -133 ${k*60} Q -136 ${k*66} -142 ${k*66} L -151 ${k*64} L -156 ${k*8} Z`,body);
    b.appendChild(g.engines); P(g.engines, rrectD(-171,-6,10,12,3),'var(--ink)');
    const fus=[[168,0],[162,-4],[148,-8.5],[128,-11.5],[100,-13],[70,-14],[30,-14.5],[-20,-14],[-80,-12],[-130,-9.5],[-158,-7],[-164,-6],[-164,0]];
    P(b, sym(fus), body); F(b,'M 168 0 L 162 -4 L 154 -6.8 L 154 6.8 L 162 4 Z',dk);
    for(const k of [-1,1]){ P(b,`M 64 ${k*13} Q 62 ${k*21} 54 ${k*21} L 30 ${k*19} Q 24 ${k*17} 22 ${k*14} Z`,body); F(b, ellD(60.5,k*17,2.2,3.4),'var(--ink)'); }
    HI(b,'M 84 0 L -100 0 M -40 -13 L -40 13');
    g.tail=el(b,'g'); P(g.tail, rrectD(-164,-3,62,6,3),dk);
    g.canopy=el(b,'g'); P(g.canopy, ellD(104,0,15,7),'var(--glass)'); Lm(g.canopy,'M 100 -6 L 100 6'); F(g.canopy,'M 108 -4.4 L 115 -2.6 L 116 -.6 L 108 -1.6 Z','var(--hXD)');
    b.appendChild(g.marks);
    return g;
  }
  if(gear) F(b, ellD(0,0,172,5),'var(--landDk)');
  fl(-168,-45,78,6);
  g.wingL=el(b,'g'); g.rootL=[-12,-56]; P(g.wingL,'M 22 -54 L 9 -64 Q 6 -66 0 -66 L -18 -65 L -46 -55 Z',dk);
  g.tail=el(b,'g'); P(g.tail,'M -100 -58 L -132 -126 Q -136 -134 -144 -134 L -158 -134 Q -164 -134 -164 -126 L -166 -52 Z',body); HI(g.tail,'M -138 -124 L -150 -58');
  b.appendChild(g.engines); P(g.engines, rrectD(-172,-50.5,10,10,3),'var(--ink)');
  b.appendChild(g.gear);
  if(gear){ P(g.gear, rectD(30,-32,4,20),dk,'d'); P(g.gear, circleD(32,-10.5,10.5),'var(--glass)'); P(g.gear, circleD(32,-10.5,4),'var(--hM)','d');
    P(g.gear, rectD(-122,-38,3,30),dk,'d'); P(g.gear, circleD(-120.5,-6.5,6.5),'var(--glass)'); P(g.gear, circleD(-120.5,-6.5,2.4),'var(--hM)','d'); }
  const hull='M 168 -45 Q 158 -51 140 -55.5 L 118 -59 L 60 -62 L -40 -61.5 L -110 -58 L -150 -54.5 L -167 -51 L -167 -40.5 L -140 -37 L -60 -32 L 20 -30.5 L 90 -31.5 Q 130 -34 152 -39 Q 162 -42 168 -45 Z';
  P(b,hull,body); F(b,'M 166.6 -45 Q 161 -42.6 154 -40.6 L 155 -50 Q 161 -47.8 166.6 -45 Z',dk);
  HI(b,'M 60 -60.5 L 60 -31.5 M -40 -60 L -40 -32.5 M 136 -55 L 134 -36 M 118 -58 L -100 -57');
  P(b,'M 84 -51 Q 85 -41 75 -40.5 L 44 -42 L 44 -51.5 Z',body); F(b,'M 83.6 -50.6 Q 84.4 -41.6 77 -41 Q 79.6 -46 83.6 -50.6 Z','var(--ink)');
  g.canopy=el(b,'g'); P(g.canopy,'M 92 -60.6 Q 98 -73 112 -73.5 Q 125 -73 131 -58.6 Z','var(--glass)'); Lm(g.canopy,'M 111 -72.5 L 112 -60.5'); F(g.canopy,'M 98 -63 L 103 -69 L 108 -69.5 L 102 -63 Z','var(--hXD)');
  P(b,'M -122 -49 L -150 -47.5 L -172 -43 L -150 -41.5 L -124 -44.5 Z',body);
  g.wingR=el(b,'g'); g.rootR=[-12,-47]; P(g.wingR,'M 26 -49 L 10 -30 Q 6 -26 -2 -26 L -22 -27 L -48 -46 Z',body); HI(g.wingR,'M -37 -42 L -15 -30.5');
  if(gear){ P(g.gear, rectD(-8,-28,4,14),dk,'d'); P(g.gear, circleD(-6,-7,7),'var(--glass)'); P(g.gear, circleD(-6,-7,2.6),'var(--hM)','d'); }   // pogo — за крилом, як і стійки за фюзеляжем
  b.appendChild(g.marks); if(mk) mark(-70,-46,8);
  return g;
}

/* ---- термометр (як у сцені 03 відео 05) ---- */
// thermometer: скляна трубка з кулькою, червоний стовпчик і поділки з підписами; (0,0) — центр кульки, трубка ≈ 40 × 284 угору (з підписами ≈ 110 завширшки, з плашкою ≈ 366 заввишки).
// o: min = 0, max = 500, step = 100 (поділки через step від min до max), unit = '°F', value = min — рівень стовпчика на старті, plate = true — плашка градусів над трубкою,
//    text — напис плашки (типово `${max}${unit}`; плашка ширшає під довгий напис), lw = 3 (як у сцені 03).
// g.column — стовпчик: росте scaleY навколо svgOrigin '0 0': T(th.column, {scaleY: th.lvl(500), svgOrigin: '0 0', duration: .3}, at); g.lvl(v) → scaleY для значення v
// (лінійно, можна й нижче min — «порожній»); g.topY(v) → y верхівки стовпчика (куди ставити плашку чи стрілку); g.plate — плашка окремою групою (впасти згори, squash),
// g.text — її напис, g.setText('800°F'); g.tube, g.bulb, g.ticks.
function thermometer(parent,x,y,s,o={}){
  const {min=0, max=500, step=100, unit='°F', value=min, plate=true, lw=3} = o, text=o.text!=null?String(o.text):`${max}${unit}`;
  const g=G(parent,x,y,s,{},lw), n=Math.max(1,Math.round((max-min)/step));
  g.lvl=v=>+((34+230*(v-min)/(max-min))/264).toFixed(4); g.topY=v=>+(-264*g.lvl(v)).toFixed(1);
  g.tube=el(g,'g'); P(g.tube, rrectD(-20,-284,40,280,20),'var(--white)');
  g.bulb=el(g,'g'); P(g.bulb, circleD(0,0,30),'var(--white)'); F(g.bulb, circleD(0,0,20),'var(--accent)');
  g.column=el(g,'g',{transform:`scale(1 ${g.lvl(value)})`}); F(g.column, rectD(-7,-264,14,264),'var(--accent)');
  g.ticks=el(g,'g');
  for(let i=0;i<=n;i++){ const ty=+(-34-230*i/n).toFixed(1); Ld(g.ticks,`M 20 ${ty} L 34 ${ty}`);
    TX(g.ticks,42,ty+6,String(+(min+(max-min)*i/n).toFixed(1)),15,{font:'Golos Text',anchor:'start',fill:'var(--ink)',weight:700}); }
  g.plate=el(g,'g',{},plate?'':'opacity:0'); const pw=Math.max(184,Math.round(text.length*23.6+66));
  P(g.plate, rrectD(-pw/2,-366,pw,62,14),'var(--accent)'); g.text=TX(g.plate,0,-322,text,38,{font:'Podkova',fill:'var(--white)'});
  g.setText=t=>{ g.text.textContent=t; return g; };
  return g;
}

/* ---- пусковий візок «Buick» (AG330) ---- */
// buickCart: візок збоку — платформа на 4 колесах, два мотори V8 (блоки ironM, червоні клапанні кришки, вихлопні патрубки, білі таблички BUICK) і вертикальний вал до сопла.
// Тягло праворуч, (0,0) — земля під серединою платформи, ≈ 340 × 150 (вал складено). Опції: flip, label = 'BUICK' (напис табличок), plates = true (таблички видно; false — сховані, opacity 0),
// shaft = 0..1 — вал висунуто вгору на reach (160), tone — платформа (ironD).
// Частини: g.engines — [лівий, правий] мотори (тремтіти: T(c.engines[0], {y: -3, duration: .05}, at)) · g.plates — таблички (вистрибнути: scale навколо svgOrigin g.plateAt[i])
// · g.exhaust — групи на зрізах патрубків (дим малювати в них; g.exhaustXY — їхні точки) · g.wheels — 4 колеса: [дальнє ліве, дальнє праве, ближнє ліве, ближнє праве]
// (ближні крутити навколо '-104 -19' і '104 -19') · g.pose.shaft — висунути вал: T(c.pose, {shaft: 1, duration: .6}, at); g.shaftTop() → [x,y] верхівки вала · g.body — платформа.
function buickCart(parent,x,y,s,o={}){
  const {flip=false, label='BUICK', plates=true, shaft=0, reach=160, tone='var(--ironD)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, fx=v=>flip?-v:v;
  F(b, ellD(8,0,166,5),'var(--landDk)');
  const tire=(q,cx,cy,r,far)=>{ P(q, circleD(cx,cy,r), far?'var(--ink)':'var(--glass)'); if(!far){ P(q, circleD(cx,cy,r*.45),'var(--hL)','d'); P(q, circleD(cx,cy,r*.16),'var(--ironM)','d'); } };
  g.wheels=[-104,104].map(wx=>{ const q=el(b,'g'); tire(q,wx-8,-23,18,true); return q; });
  limb(b,'M 140 -42 L 184 -26','var(--ironXD)',5); P(b, circleD(189,-24,7),'var(--ironM)'); F(b, circleD(189,-24,3),'var(--ink)');
  g.body=el(b,'g'); P(g.body, rrectD(-150,-56,296,18,5),tone); Lm(g.body,'M -140 -51.5 L 136 -51.5'); Ld(g.body,'M -150 -44 L 146 -44 M -60 -44 L -60 -38 M 60 -44 L 60 -38');
  for(const wx of [-104,104]){ const q=el(b,'g'); tire(q,wx,-19,19,false); g.wheels.push(q); }
  P(b, rrectD(-22,-104,44,50,6),'var(--ironD)'); Ld(b,'M -22 -90 L 22 -90 M -22 -72 L 22 -72');                                   // редуктор
  g.engines=[]; g.plates=[]; g.plateAt=[]; g.exhaust=[]; g.exhaustXY=[];
  for(const [i,cx] of [[0,-78],[1,78]]){ const q=el(b,'g'), sd=i?1:-1, px=cx+sd*56; g.engines.push(q);
    P(q, rrectD(cx-44,-70,88,16,4),'var(--ironD)');                                                                       // піддон
    limb(q,`M ${cx+sd*40} -86 L ${px} -86 L ${px} -128`,'var(--ironXD)',7);                                              // патрубок
    const ex=el(q,'g',{transform:`translate(${px} -132)`}); g.exhaust.push(ex); g.exhaustXY.push([fx(px),-132]);
    P(q, rrectD(cx-48,-108,96,40,6),'var(--ironM)'); Ld(q,`M ${cx-48} -98 L ${cx+48} -98`);
    P(q, rrectD(cx-44,-122,88,16,7),'var(--accent)'); Lm(q,`M ${cx-34} -118 L ${cx+30} -118`);                         // клапанна кришка
    F(q, [-30,-10,10,30].map(bx=>circleD(cx+bx,-111.5,1.8)).join(' '),'var(--accentDk)');
    P(q, ellD(cx,-127,22,6),'var(--ironL)'); Lm(q,`M ${cx-14} -128.5 L ${cx+8} -128.5`);                                     // повітряний фільтр
    const pl=el(q,'g',{},plates&&label?'':'opacity:0'); g.plates.push(pl); g.plateAt.push(`${cx} -88`);
    P(pl, rrectD(cx-31,-97,62,18,4),'var(--white)','d');
    TX(el(pl,'g',{transform:`translate(${cx} -83.5)${flip?' scale(-1 1)':''}`}),0,0,label||'BUICK',13,{font:'Golos Text',fill:'var(--ink)',ls:1.5}); }
  // вал: гільза, висувна труба (обрізана над гільзою) і головка-муфта
  const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'rect',{x:-20, y:-140-reach-30, width:40, height:reach+30});
  const inner=el(el(b,'g',{'clip-path':`url(#${id})`}),'g'); P(inner, rectD(-5,-140,10,reach),'var(--ironXD)'); Lm(inner,`M -1.5 -132 L -1.5 ${-132+reach}`);
  P(b, rrectD(-8,-140,16,38,3),'var(--ironXD)'); Lm(b,'M -3 -134 L -3 -108');
  const head=el(b,'g'); P(head, rrectD(-11,-151,22,12,3),'var(--ironL)'); Ld(head,'M -5 -151 L -5 -139 M 0 -151 L 0 -139 M 5 -151 L 5 -139');
  g.shaft=inner; let sv=0;
  const put=()=>{ const t=`translate(0 ${+(-reach*sv).toFixed(2)})`; inner.setAttribute('transform',t); head.setAttribute('transform',t); };
  _pose(g,'shaft',()=>sv,v=>{ sv=Math.max(0,Math.min(1,+v||0)); put(); }); g.pose.shaft=shaft;
  g.shaftTop=()=>[0,+(-151-reach*sv).toFixed(1)];
  return g;
}

/* ====================================================================================================
   Kit 1.8.0 (відео 06 про B-59 і Карибську кризу: підводний човен, торпеди, відсіки, есмінець, P2V, мапа Кариб, конверт, тека, навушники, матроські убори).
   Усе нове — окремі функції в кінці файлу. Наявне змінено точково: hatFn знає убори 'sailor' і 'beskozyrka', _outfit — одяг 'sailor' і 'telnyashka'
   (нові гілки стоять перед старими «інакше»; для старих уборів і одягу результат той самий). Нових кольорів і товщин немає.
   ==================================================================================================== */
COAT.sailor='var(--ironXD)'; PANTS.sailor='var(--ironXD)'; OUTFIT.sailor='sailor';             // американський матрос: темна форма, білий «dixie cup»
COAT.beskozyrka='var(--ink)'; PANTS.beskozyrka='var(--ink)'; OUTFIT.beskozyrka='telnyashka';  // радянський матрос: темна форменка, тільняшка, безкозирка

// убори 1.8.0 (викликає hatFn): 'sailor' — білий «dixie cup» із загнутими крисами; 'beskozyrka' — безкозирка: пласке донце, чорний околиш
// із золотими «літерами», кокарда-зірка, дві стрічки за спиною (праворуч). hatTone — колір донця / шапочки.
function _hat18(g,type,o){
  if(type==='sailor'){ const t=o.hatTone||'var(--white)';
    P(g,'M -12.5 -112 Q -14 -127.5 0 -128 Q 14 -127.5 12.5 -112 Z',t); Ld(g,'M -4 -126 Q 0 -119 -1 -113');
    P(g, rrectD(-18.5,-117,37,9,4.5),t); Ld(g,'M -16 -112.5 Q 0 -110.5 16 -112.5'); return true; }
  if(type==='beskozyrka'){ const t=o.hatTone||'var(--white)';
    P(g,'M 12 -111 Q 21 -103 23.5 -89 L 25.2 -92.2 L 27.4 -89.6 Q 25.4 -104.5 15.5 -112 Z M 15 -110.5 Q 26 -105 30.4 -93 L 31.6 -96.6 L 34.2 -94.6 Q 30.4 -107.5 18 -111.8 Z','var(--ink)','d');
    P(g,'M -14.5 -109 L -18.5 -120 Q 0 -124.5 18.5 -120 L 14.5 -109 Z',t); P(g, ellD(0,-120.6,19.6,3.6),t);
    P(g,'M -15.4 -116.5 L 15.4 -116.5 L 14.6 -108.6 Q 0 -106.4 -14.6 -108.6 Z','var(--ink)');
    F(g,[-10,-6,-2,2,6,10].map(bx=>rectD(bx-1.3,-113.4,2.6,1.6)).join(' '),'var(--sun)');
    P(g, ellD(0,-119.4,3.6,2.8),'var(--sun)','d'); F(g, polyD(starPts(0,-119.4,2.4,1)),'var(--accent)'); return true; }
  return false;
}
// одяг 1.8.0 (викликає _outfit): 'sailor' — виріз із білою футболкою, чорна краватка-хустка, біла облямівка коміра;
// 'telnyashka' — виріз зі смугастою тільняшкою, світлі смуги гюйса, ремінь із золотою бляхою
function _fit18(g,fit,coat,o){
  if(fit==='sailor'){ P(g,'M -6.5 -79.4 L 0 -65 L 6.5 -79.4 Z','var(--white)','d');
    Lm(g,'M -10 -79.6 L -2.2 -64.5 M 10 -79.6 L 2.2 -64.5');
    P(g,'M -3.6 -67.4 L 3.6 -67.4 L 2.2 -63 L 3.6 -55 L 0 -58 L -3.6 -55 L -2.2 -63 Z','var(--ink)','d');
    P(g, rectD(-18.5,-41,37,5),'var(--shoe)','d'); return true; }
  if(fit==='telnyashka'){ P(g,'M -6.5 -79.4 L 0 -63 L 6.5 -79.4 Z','var(--white)','d');
    Ld(g,'M -5.2 -76.6 L 5.2 -76.6 M -3.9 -73.2 L 3.9 -73.2 M -2.6 -69.8 L 2.6 -69.8 M -1.3 -66.4 L 1.3 -66.4');
    Lm(g,'M -10.5 -79.8 L -2.4 -63.6 M 10.5 -79.8 L 2.4 -63.6');
    P(g, rectD(-18.5,-41,37,6),'var(--shoe)','d'); P(g, rrectD(-4.2,-42.2,8.4,8.4,1.5),'var(--sun)','d'); return true; }
  return false;
}

/* ---- знак радіації (як у atomicRound): центр (cx, cy), r — радіус жовтого кола ---- */
function _trefoil18(p,cx,cy,r){
  P(p, circleD(cx,cy,r),'var(--sun)','d'); let d='';
  for(const a0 of [-30,-150,90]){ const a1=(a0-30)*Math.PI/180, a2=(a0+30)*Math.PI/180, r1=r*.275, r2=r*.875, f=v=>v.toFixed(2);
    d+=`M ${f(cx+Math.cos(a1)*r1)} ${f(cy+Math.sin(a1)*r1)} L ${f(cx+Math.cos(a1)*r2)} ${f(cy+Math.sin(a1)*r2)} A ${r2} ${r2} 0 0 1 ${f(cx+Math.cos(a2)*r2)} ${f(cy+Math.sin(a2)*r2)} L ${f(cx+Math.cos(a2)*r1)} ${f(cy+Math.sin(a2)*r1)} Z `; }
  F(p, d+circleD(cx,cy,r*.175),'var(--ink)');
}

/* ---- торпеда 533 мм ---- */
// torpedo: view 'side' — ніс праворуч, (0,0) — середина осі, ≈ 416 × 36 (g.r = 18 — радіус: на ложе ставити y − 18·s) | 'front' — вид у ніс, (0,0) — центр, коло r 18.
// nuclear — бойова частина ironL із червоним поясом і знаком радіації; label — номер на борту ('1'); split:true — бойова частина відсунута вперед на 70
// (зістикувати: T(t.warhead, {x: 0, duration: .5}, at)); rot — нахил навколо (0,0); flip — ніс ліворуч.
// Частини: g.warhead (бойова частина), g.body (тіло з хвостом), g.props — два співвісні гвинти (крутити: gsap.set(t.props[0], {scaleY: Math.cos(g * 40)}) — і [1] у протифазі),
// g.halo — жовте сяйво знака (opacity 0; glow:true — видно), g.trefoil, g.label.
function torpedo(parent,x,y,s,o={}){
  const {view='side', nuclear=false, split=false, label='', rot=0, flip=false, glow=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, R=18;
  g.r=R; g.props=[];
  if(view==='front'){
    g.body=el(b,'g'); P(g.body, circleD(0,0,R),'var(--ironM)'); Lm(g.body,'M -11 -11 Q -4 -16 4 -16');
    g.warhead=el(b,'g'); P(g.warhead, circleD(0,0,R*.8), nuclear?'var(--ironL)':'var(--ironM)','d');
    if(nuclear) el(g.warhead,'path',{d:circleD(0,0,R*.74)+' '+circleD(0,0,R*.5), 'fill-rule':'evenodd', class:'n'},'fill:var(--accent)');
    g.halo=el(g.warhead,'g',{},glow?'':'opacity:0'); F(g.halo, circleD(0,0,R*.62),'var(--sunHalo)');
    g.trefoil=el(g.warhead,'g'); if(nuclear) _trefoil18(g.trefoil,0,0,R*.42); else { P(g.trefoil, circleD(0,0,R*.22),'var(--ironD)','d'); }
    g.label=el(b,'g');
    return g;
  }
  g.body=el(b,'g');
  // хвіст: хрестові стабілізатори, конус, два співвісні гвинти
  for(const k of [-1,1]) P(g.body,`M -150 ${k*15} L -182 ${k*32} L -194 ${k*32} L -192 ${k*8} Z`,'var(--ironD)');
  P(g.body,'M -150 -18 L -150 18 L -192 7 Q -197 0 -192 -7 Z','var(--ironM)'); Ld(g.body,'M -170 -12.5 L -170 12.5');
  P(g.body, rrectD(-198,-2.5,44,5,2.5),'var(--ironD)','d');
  P(g.body, rectD(-212,-2,16,4),'var(--ironXD)','d');
  for(const [px,ph] of [[-201,24],[-210,20]]){ const q=el(el(g.body,'g',{transform:`translate(${px} 0)`}),'g'); g.props.push(q); P(q, rrectD(-2.6,-ph,5.2,ph*2,2.6),'var(--ironXD)'); }
  // тіло
  P(g.body, rectD(-152,-R,276,R*2),'var(--ironM)');
  Lm(g.body,'M -140 -10 L 110 -10'); Ld(g.body,'M -60 -18 L -60 18 M 40 -18 L 40 18');
  F(g.body, rectD(-140,7,250,5),'var(--ironD)');
  g.label=el(g.body,'g');
  if(label!=='' && label!=null){ const lg=el(g.label,'g',{transform:`translate(-12 0)${flip?' scale(-1 1)':''}`});
    P(lg, circleD(0,0,12.5),'var(--white)','d'); TX(lg,0,6.4,String(label),String(label).length>1?13:18,{font:'Golos Text',fill:'var(--ink)'}); }
  // бойова частина
  g.warhead=el(b,'g',{}, ''); if(split) g.warhead.setAttribute('transform','translate(70 0)');
  const wt=nuclear?'var(--ironL)':'var(--ironM)';
  P(g.warhead,`M 120 ${-R} L 166 ${-R} Q 198 ${-R} 204 0 Q 198 ${R} 166 ${R} L 120 ${R} Z`,wt);
  Ld(g.warhead,'M 122 -18 L 122 18'); Lm(g.warhead,'M 130 -10 L 172 -10');
  if(nuclear) F(g.warhead,'M 132.6 -16.6 L 144 -16.6 L 144 16.6 L 132.6 16.6 Z','var(--accent)');
  g.halo=el(g.warhead,'g',{},glow?'':'opacity:0'); F(g.halo, circleD(170,0,24),'var(--sunHalo)');
  g.trefoil=el(g.warhead,'g'); if(nuclear) _trefoil18(g.trefoil,170,0,10.5);
  P(g.warhead, circleD(203,0,2.6),'var(--ironD)','d');
  return g;
}

/* ---- навчальний глибинний заряд ---- */
// practiceCharge: заряд завбільшки з гранату — темний циліндрик із кільцем; (0,0) — центр тіла, ≈ 13 × 26 (у долоню фігурки s 1: practiceCharge(fig.hand, 0, -4, 1, {lw: LWc / sФігурки})).
// g.flash — підводний спалах (opacity 0; flash:true — видно), g.bubbles — кільце бульбашок навколо (opacity 0; bubbles:true), g.body; rot — нахил.
function practiceCharge(parent,x,y,s,o={}){
  const {rot=0, flash=false, bubbles=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  g.flash=el(g,'g',{},flash?'':'opacity:0');
  F(g.flash, polyD(starPts(0,0,44,16,9)),'var(--sunHalo)'); F(g.flash, polyD(starPts(0,0,27,11,9,-Math.PI/2+Math.PI/9)),'var(--flameLt)'); F(g.flash, circleD(0,0,11),'var(--white)');
  g.bubbles=el(g,'g',{},bubbles?'':'opacity:0');
  for(let i=0;i<11;i++){ const a=i/11*Math.PI*2-Math.PI/2, rr2=30+(i%3)*5; P(g.bubbles, circleD(+(Math.cos(a)*rr2).toFixed(1),+(Math.sin(a)*rr2).toFixed(1),[3.4,2.4,4.2][i%3]),'var(--white)','d'); }
  g.body=el(g,'g');
  limb(g.body, circleD(2.6,-13.2,3.4),'var(--ironL)',1.8);
  P(g.body, rrectD(-3.4,-10.4,6.8,4,1.2),'var(--ironM)','d');
  P(g.body, rrectD(-6.5,-7.4,13,16.4,3.6),'var(--ironXD)');
  F(g.body, rectD(-6.2,-1.6,12.4,2.6),'var(--ironD)'); _Ls(g.body,'M -3.6 -4.6 L -3.6 6.2','var(--ironM)',.7);
  return g;
}

/* ---- конверт із сургучем ---- */
// envelope: зворот конверта з трикутним клапаном, (0,0) — центр, w × h (120 × 76); flap 'closed' | 'open' (клапан відкинуто вгору); seal — червона сургучна печатка (на закритому);
// tone — папір (white). Частини: g.flap — клапан (закрити: T(e.flap, {scaleY: 1, svgOrigin: e.flapAt}, at), відкрити — scaleY −1), g.seal — печатка (squash навколо e.sealAt),
// g.inside — група між задньою стінкою й кишенею (те, що «вкладають» у конверт, ховається за кишенею), g.tagAt = [x,y] — дірочка в куті для бирки на мотузці
// (fileTag(p, ex + (e.tagAt[0] + 6)·s, ey + (e.tagAt[1] + 56)·s, s) — мотузка бирки сягає саме дірочки); rot — нахил.
function envelope(parent,x,y,s,o={}){
  const {w=120, h=76, flap='closed', seal=true, rot=0, tone='var(--white)', lw=3} = o;
  const g=G(parent,x,y,s,{},lw,rot), X=w/2, Y=h/2, f1=v=>Math.round(v*10)/10, tipY=f1(Y*.3);
  P(g, rectD(-X,-Y,w,h),'var(--hM)');
  g.inside=el(g,'g');
  P(g,`M ${-X} ${-Y} L ${-X*.12} ${f1(Y*.12)} Q 0 ${f1(Y*.2)} ${X*.12} ${f1(Y*.12)} L ${X} ${-Y} L ${X} ${Y} L ${-X} ${Y} Z`,tone);
  Ld(g,`M ${-X} ${Y} L ${f1(-X*.16)} ${f1(Y*.16)} M ${X} ${Y} L ${f1(X*.16)} ${f1(Y*.16)}`);
  g.flap=el(g,'g'); g.flapAt=`0 ${-Y}`;
  P(g.flap,`M ${-X} ${-Y} L ${f1(-X*.1)} ${f1(tipY-3)} Q 0 ${tipY+1} ${f1(X*.1)} ${f1(tipY-3)} L ${X} ${-Y} Z`,tone);
  Lm(g.flap,`M ${f1(-X+10)} ${f1(-Y+4)} L ${f1(-X*.2)} ${f1(tipY-12)}`);
  if(flap==='open') g.flap.setAttribute('transform',`matrix(1 0 0 -1 0 ${-2*Y})`);
  g.sealAt=`0 ${f1(tipY-4)}`;
  g.seal=el(g,'g',{}, seal&&flap!=='open'?'':'opacity:0');
  P(g.seal, polyD(starPts(0,tipY-4,12.5,10.8,11)),'var(--accent)'); P(g.seal, circleD(0,tipY-4,7.2),'var(--accentDk)','d');
  F(g.seal, polyD(starPts(0,tipY-4,4.6,2)),'var(--accent)'); Lm(g.seal,`M -7 ${f1(tipY-11)} Q -3 ${f1(tipY-14)} 2 ${f1(tipY-13.5)}`);
  g.tagAt=[f1(X-11),f1(-Y+10)]; P(g, circleD(g.tagAt[0],g.tagAt[1],2.6),'var(--hD)','d');
  return g;
}

/* ---- манільська тека справи ---- */
// folder: тека, що лежить обкладинкою до глядача; (0,0) — центр, w × h (230 × 170) + язичок угорі; tab — підпис на язичку ('B-59'), tabX — центр язичка (частка від −1 до 1, 0.5),
// label — напис на наклейці обкладинки ('' — порожня наклейка; null — без наклейки), open = 0..1 — обкладинка відкинута ліворуч через корінець (−w/2);
// відкривати: T(f.pose, {open: 1, duration: .5}, at). paper — аркуш усередині. tone — картон (board), rot — нахил.
// Частини: g.cover (обкладинка; g.coverFront / g.coverIn — лице й зворот, перемикаються самі), g.content — група вмісту ((0,0) — центр теки, лежить на аркуші під обкладинкою),
// g.tab, g.back. Усі заливки суцільні: дві теки, покладені одна на одну, не просвічують.
function folder(parent,x,y,s,o={}){
  const {w=230, h=170, tab='B-59', tabX=.5, label='', open=0, paper=true, tone='var(--board)', rot=0, lw=3} = o;
  const g=G(parent,x,y,s,{},lw,rot), X=w/2, Y=h/2, f1=v=>Math.round(v*10)/10;
  const tw=Math.max(70,Math.min(w*.46,String(tab||'').length*11+34)), tc=f1(tabX*(X-tw/2-6));
  g.back=el(g,'g');
  P(g.back,`M ${-X} ${-Y} L ${f1(tc-tw/2)} ${-Y} L ${f1(tc-tw/2+8)} ${-Y-24} L ${f1(tc+tw/2-8)} ${-Y-24} L ${f1(tc+tw/2)} ${-Y} L ${X} ${-Y} L ${X} ${Y} L ${-X} ${Y} Z`,tone);
  g.tab=el(g.back,'g'); if(tab) TX(g.tab,tc,-Y-6,String(tab),+Math.min(17,(tw-18)/(String(tab).length*.66)).toFixed(1),{font:'Golos Text',fill:'var(--ink)',weight:700});
  F(g.back, rectD(-X+3,-Y+3,w-6,h-6),'var(--boardLt)'); P(g.back, rectD(-X,-Y,w,h),'none');
  if(paper){ P(g.back, rectD(-X+14,-Y+10,w-30,h-20),'var(--white)','d'); let d=''; for(let i=0;i<6;i++){ const yy=f1(-Y+32+i*((h-60)/5)); d+=`M ${-X+30} ${yy} L ${f1(X-34-(i%3)*18)} ${yy} `; } Ld(g.back,d); }
  g.content=el(g,'g');
  g.cover=el(g,'g');
  g.coverIn=el(g.cover,'g',{},'opacity:0'); P(g.coverIn, rectD(-X,-Y,w,h),'var(--boardLt)'); Lm(g.coverIn,`M ${-X+12} ${-Y+12} L ${-X+12} ${Y-12}`);
  g.coverFront=el(g.cover,'g'); P(g.coverFront, rectD(-X,-Y,w,h),tone); Ld(g.coverFront,`M ${-X+10} ${-Y} L ${-X+10} ${Y}`);
  if(label!=null){ P(g.coverFront, rectD(f1(-X*.5),f1(-Y*.34),f1(X),f1(Y*.46)),'var(--white)','d');
    if(label) TX(g.coverFront,0,f1(-Y*.11+7),String(label),+Math.min(22,X*.9/(String(label).length*.62)).toFixed(1),{font:'Golos Text',fill:'var(--ink)',weight:700}); }
  let ov=0;
  const put=()=>{ const sx=+(1-2*ov).toFixed(4); g.cover.setAttribute('transform',`matrix(${sx} 0 0 1 ${f1(-X*(1-sx))} 0)`);
    g.coverFront.setAttribute('style',sx<0?'opacity:0':''); g.coverIn.setAttribute('style',sx<0?'':'opacity:0'); };
  _pose(g,'open',()=>ov,v=>{ ov=Math.max(0,Math.min(1,+v||0)); put(); }); g.pose.open=open;
  return g;
}

/* ---- навушники (убір на фігурку) ---- */
// headphones: дужка над головою й дві чашки на вухах, шнур донизу. Координати — як у фігурки: (0,0) — ноги, голова в (0,−97).
// На фігурку: headphones(fig, 0, 0, 1, {lw: LWc / sФігурки}) — якщо fig це person, навушники самі сідають у тулуб і хитаються з ним (libLive); поверх убору ('cap' тощо).
// Окремо (на столі): headphones(p, x, y + 100·s, s, {rot}) — центр дужки тоді в (x, y). top — висота дужки (−124; для високих уборів −132).
// Частини: g.cupL / g.cupR — чашки (зняти одну: T(h.cupR, {rotation: -40, svgOrigin: '18 -106'}, at)), g.band — дужка, g.cord — шнур.
function headphones(parent,x,y,s,o={}){
  const {tone='var(--ironXD)', band='var(--ink)', cord=true, top=-124, rot=0, lw=LWc} = o;
  const host=(parent && parent.querySelector && parent.querySelector(':scope > g.pBody')) || parent;
  const g=G(host,x,y,s,{},lw,0); if(rot) g.setAttribute('transform',`translate(${x} ${y}) scale(${s}) rotate(${rot} 0 -100)`);
  g.cord=el(g,'g',{},cord?'':'opacity:0'); _Ls(g.cord,'M -20 -89 Q -27 -74 -23 -60 Q -19 -46 -27 -34','var(--ironXD)',.9);
  g.band=el(g,'g'); limb(g.band,`M -18.6 -103 Q -20.5 ${top} 0 ${top} Q 20.5 ${top} 18.6 -103`,band,2.8); _Ls(g.band,`M -12 ${top+4} Q 0 ${top-.5} 12 ${top+4}`,'var(--ironM)',.5);
  const cup=(k)=>{ const q=el(g,'g'); P(q, ellD(k*19.6,-97,5.4,9),tone); P(q, ellD(k*15.6,-97,2.4,7.6),'var(--ironM)','d'); _Ls(q,`M ${k*21} -103 L ${k*21} -92`,'var(--ironD)',.6); return q; };
  g.cupL=cup(-1); g.cupR=cup(1);
  return g;
}

/* ---- підводний човен проєкту 641 «Foxtrot» (B-59) ---- */
// submarine: view 'side' — ніс праворуч, (0,0) — середина корпусу на осі (вона ж ватерлінія, коли surfaced), ≈ 630 × 64 (корпус) + рубка 92 і щогли ще до 90 над нею;
//            'top' — ніс праворуч, (0,0) — центр, ≈ 630 × 52 (+ рулі). Масштабується, як freighter/carrier (s ≈ .5–1.5 на кадр).
// Опції: surfaced — на поверхні: нижня половина корпусу схована (g.below opacity 0), біля ватерлінії піна (g.foam); без surfaced — човен цілий під водою, з корми бульбашки (g.bubbles).
//   cutaway:true (side) — бічний розріз на 5 відсіків: торпедний (3 апарати, запасні торпеди), центральний пост під рубкою (перископ, драбина, карта), батарейний
//   (два ряди банок, койки), дизельний (два дизелі), кормовий (електромотор); корпус у розрізі завжди цілий (воду спереду малює сцена).
//   snow — сніг на палубі й рубці (g.snow: танути opacity → 0); lamp — сигнальний ліхтар світить (g.lamp); hatch:true — люк рубки відчинено;
//   periscope / snorkel / antenna = true — щогли висунуто (false — сховано в рубці); star — червона зірка на рубці; number — бортовий номер на рубці; tone — корпус (ironXD); flip.
// Частини: g.periscope, g.snorkel, g.antenna — щогли (сховати: T(sub.periscope, {y: sub.mastDrop.periscope}, at), висунути — {y: 0}) · g.lamp · g.hatch (відчинити:
//   T(sub.hatch, {rotation: -110, svgOrigin: sub.hatchAt}, at)) · g.bridge — місце для фігурок на містку: (0,0) — підлога містка, усе нижче кромки рубки обрізано; фігурки малювати
//   в масштабі 1 з lw: LWc / (s · sub.bridgeK): person(sub.bridge, 0, 0, 1, 'peaked', false, false, LWc / (s * sub.bridgeK), {…}); місця по x: −120 … 60
//   · g.props — гвинти (крутити у live(): sub.props.forEach(q => gsap.set(q, {scaleY: Math.cos(g * 30)}))) · g.below · g.foam · g.bubbles · g.snow · g.sail (рубка) · g.hull
//   · g.compartments — [торпедний, центральний, батарейний, дизельний, кормовий] (групи з власним світлим тлом: «згасити» відсік — opacity) · g.battery (g.cells — кожна банка).
function submarine(parent,x,y,s,o={}){
  if(o.type==='golf2') return _golf119(parent,x,y,s,o);   // 1.19.0: проєкт 629А «Golf II» (K-129)
  const {view='side', surfaced=false, cutaway=false, snow=false, flip=false, star=true, number='', lamp=false, hatch=false,
         periscope=true, snorkel=true, antenna=true, tone='var(--ironXD)', lw=LWc} = o, K19=o.type==='k19', DX=K19?34:0;   // 1.9.0: type 'k19'
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, dk='var(--ironD)', k=lw/s;
  const hide=(q,on)=>{ if(!on) q.setAttribute('style','opacity:0'); return q; };
  g.mastDrop={periscope:72, snorkel:56, antenna:88}; g.bridgeK=.45; g.props=[]; g.compartments=[]; g.cells=[];
  if(view==='top') return _subTop18(g,b,{surfaced,snow,lamp,hatch,tone,dk,hide,k});
  // щогли — позаду рубки й корпусу, тож сховані в рубці не видно
  const mast=(name,up,draw)=>{ const q=el(b,'g'); if(!(K19 && name==='snorkel')) draw(DX?el(q,'g',{transform:`translate(${DX} 0)`}):q); if(!up) q.setAttribute('transform',`translate(0 ${g.mastDrop[name]})`); g[name]=q; };
  mast('snorkel',snorkel,q=>{ P(q, rectD(51,-170,11,74),dk); P(q, rrectD(48,-180,17,12,3),'var(--ironM)'); _Ls(q,'M 54.5 -166 L 54.5 -130','var(--ironM)',.6); });
  mast('periscope',periscope,q=>{ P(q, rectD(70.5,-190,5,94),'var(--ironM)'); P(q, rrectD(68,-198,10,13,3),dk); F(q, rrectD(74,-195,4,4,1),'var(--glass)'); });
  mast('antenna',antenna,q=>{ P(q, rectD(85.5,-206,3,110),dk); P(q, rrectD(78,-210,18,6,3),'var(--ironM)','d'); P(q, circleD(87,-213,2.6),'var(--ironM)','d'); });
  // корпус: g.below — цілий силует з усім, що під водою; поверх — верхня половина (обрізана по ватерлінії) і все, що над нею
  const HULL='M -276 -12 Q -258 -26 -232 -32 L 246 -34 Q 282 -34 298 -24 Q 312 -12 308 4 Q 302 24 266 30 L -196 30 Q -244 28 -272 8 Q -282 0 -276 -12 Z';
  const span=(q,clip)=>{
    P(q, rectD(-298,-2.4,22,4.8),dk,'d');                                                                         // вал
    const pr=el(el(q,'g',{transform:'translate(-296 -1)'}),'g'); g.props.push(pr); P(pr, ellD(0,-11,3.6,11),'var(--ironL)'); P(pr, ellD(0,11,3.6,11),'var(--ironL)'); P(pr, circleD(0,0,4),dk,'d');
    P(q,'M -254 -16 L -276 -36 L -288 -36 L -284 -8 Z',tone); P(q,'M -254 12 L -276 32 L -288 32 L -284 4 Z',tone);   // перо руля (над і під хвостом)
    P(q,HULL,tone);
    P(q,'M -238 -4 L -282 -7 L -284 -1 L -240 2 Z',dk);                                                           // кормові рулі глибини
    if(clip) return;
    _Ls(q,'M -200 20 L 262 20','var(--ironD)',.7);
  };
  g.below=hide(el(b,'g'),!surfaced); span(g.below,false);
  { const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'rect',{x:-400, y:-400, width:800, height:400});
    g.hull=el(b,'g',{'clip-path':`url(#${id})`}); span(g.hull,true); }
  _Ls(b,'M -228 -30 L 250 -31.6','var(--ironD)',1.1); _Ls(b,'M -246 -12 L 290 -12','var(--ironD)',.6);
  { let d=''; for(let xx=-206; xx<236; xx+=11) if(K19 ? (xx<-56 || xx>162) : (xx<8 || xx>142)) d+=rrectD(xx,-25.5,6.5,3.4,1.2)+' '; F(b,d,'var(--ink)'); }           // шпигати надбудови
  P(b,'M 234 -21 L 270 -23 L 272 -17.5 L 236 -15.5 Z',dk);                                                           // носові рулі
  { let d=''; for(const [a,c] of (K19?[[-214,-56],[164,250]]:[[-214,8],[146,250]])){ for(let xx=a; xx<=c; xx+=22) d+=`M ${xx} -33 L ${xx} -44 `; d+=`M ${a} -44 L ${c} -44 `; } Ld(b,d); }   // леєр
  // рубка
  g.sail=el(b,'g');
  if(K19){   // 1.9.0: K-19 (проєкт 658 «Hotel») — довга рубка: місток спереду, ззаду три шахти ракет із кришками
    P(g.sail,'M -48 -33 Q -42 -80 -32 -108 Q -29 -116 -20 -116 L 84 -116 L 90 -128 L 148 -128 Q 158 -128 159 -118 L 168 -33 Z',tone);
    _Ls(g.sail,'M -26 -107 L 84 -107 M 94 -121 L 154 -121','var(--ironD)',.7); _Ls(g.sail,'M -38 -84 L 162 -84','var(--ironD)',.5);
    for(const mx of [0,30,60]) P(g.sail, rrectD(mx-12,-119.5,24,4.4,2),'var(--ironM)','d');
    for(let i=0;i<3;i++) P(g.sail, rrectD(136+i*7.5,-117,5,4,1.2),'var(--glass)','d');
  } else {
  P(g.sail,'M 22 -33 Q 32 -70 40 -112 L 44 -126 L 114 -126 Q 124 -126 125 -116 L 134 -33 Z',tone);
  _Ls(g.sail,'M 43 -119 L 120 -119','var(--ironD)',.7); _Ls(g.sail,'M 35 -84 L 128 -84','var(--ironD)',.5);
  for(let i=0;i<3;i++) P(g.sail, rrectD(102+i*7.5,-115,5,4,1.2),'var(--glass)','d'); }
  g.star=el(g.sail,'g'); { const sx=K19?128:94;   // 1.9.0: зірка — окремою групою
  if(star){ P(g.star, circleD(sx,-60,13),'var(--white)','d'); F(g.star, polyD(starPts(sx,-60,11,4.6)),'var(--accent)'); } }
  if(number!=='' && number!=null){ const tg=el(g.sail,'g',{transform:`translate(${K19?(star?70:100):(star?58:80)} -54)${flip?' scale(-1 1)':''}`}); TX(tg,0,0,String(number),String(number).length>3?15:19,{font:'Golos Text',fill:'var(--white)'}); }
  // місток: фігурки (обрізані по кромці рубки), вітрове скло, люк, ліхтар
  { const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'rect',{x:K19?86:20, y:-600, width:K19?90:120, height:474});
    g.bridgeAt=[98+DX,-102]; g.bridge=el(el(b,'g',{'clip-path':`url(#${id})`}),'g',{transform:`translate(${98+DX} -102) scale(${g.bridgeK})`}); }
  g.hatchAt=`${96+DX} -127`; g.hatch=el(b,'g'); P(g.hatch, rrectD(96+DX,-129.5,15,4.5,2),'var(--ironM)','d'); if(hatch) g.hatch.setAttribute('transform',`rotate(-110 ${96+DX} -127)`);
  if(K19){ P(b,'M 142 -128 L 145 -135 L 155 -135 Q 160 -134 159.5 -128 Z',dk,'d'); limb(b,'M 154 -135 L 154 -141','var(--ironD)',2); P(b, rrectD(149,-149,10,8,2.5),'var(--ironM)','d'); }
  else {
  P(b,'M 108 -126 L 111 -133 L 121 -133 Q 126 -132 125.5 -126 Z',dk,'d');
  limb(b,'M 120 -133 L 120 -139','var(--ironD)',2); P(b, rrectD(115,-147,10,8,2.5),'var(--ironM)','d'); }
  // сніг
  g.snow=hide(el(b,'g'),snow);
  { let d='M -236 -29 L -236 -34', i=0; for(let xx=-226; xx<=246; xx+=12, i++){ const sl=-(xx+232)/478*2; d+=` Q ${xx-6} ${(-41.5-(i%3)*1.4+sl).toFixed(1)} ${xx} ${(-37.4-(i%2)+sl).toFixed(1)}`; }
    d+=' L 250 -30.5 L -236 -28 Z'; P(g.snow,d,'var(--white)','d'); }
  if(K19) P(g.snow,'M -26 -114 Q -18 -122 -6 -118 Q 6 -124 18 -118 Q 32 -124 44 -118 Q 58 -124 70 -118 Q 80 -122 86 -117 L 92 -127 Q 104 -134 116 -129 Q 128 -135 140 -130 L 145 -134 Q 152 -136 158 -133 Q 161 -127 159 -118 L 155 -126 L 91 -125 L 85 -114 L -26 -113 Z','var(--white)','d');
  else P(g.snow,'M 42 -124 Q 46 -132 54 -129 Q 60 -134 68 -129 Q 76 -134 84 -129 Q 92 -133 100 -128 L 109 -133.5 Q 116 -137 122 -134 Q 127 -134 126 -128 Q 127 -120 124 -116 L 120 -123 L 42 -122 Z','var(--white)','d');
  P(g.snow,'M 236 -20.5 Q 248 -25 260 -22 Q 268 -25 271 -22 L 270 -20 L 236 -18.5 Z','var(--white)','d');
  // розріз
  if(cutaway) _subCut18(g,b,k,K19);
  _subXray19(g,b,o,k);   // 1.9.0: «рентгенівське вікно» в носі (g.xray), K-19: реактор (g.reactorAt, g.trefoil, g.halo)
  g.reactorAt=[-120,-34]; g.halo=el(b,'g'); g.trefoil=el(b,'g');
  if(K19){ F(g.halo, circleD(-120,-15,20),'var(--sunHalo)'); if(!o.glow) g.halo.setAttribute('style','opacity:0'); _trefoil18(g.trefoil,-120,-15,8); if(!o.trefoil) g.trefoil.setAttribute('style','opacity:0'); }
  // піна, бульбашки, світло ліхтаря
  g.foam=hide(el(b,'g'),surfaced);
  P(g.foam,'M 300 -5 Q 324 -9 348 3 Q 326 9 300 5 Z','var(--white)','d');
  { let d='M -280 -2.5'; for(let xx=-266; xx<=300; xx+=14) d+=` Q ${xx-7} -6 ${xx} -2.5`; d+=' L 300 3 L -280 3 Z'; F(g.foam,d,'var(--white)'); }
  P(g.foam,'M -284 -3 Q -302 -9 -322 -3 Q -342 -9 -366 -2 L -364 4 Q -340 1 -318 5 Q -298 1 -284 4 Z','var(--white)','d');
  g.bubbles=hide(el(b,'g'),!surfaced);
  for(const [bx,by,br] of [[-304,-16,4],[-318,-32,3],[-309,-48,5],[-326,-64,3.4],[-316,-82,4.4],[-332,-98,3],[-322,-114,3.8]]) P(g.bubbles, circleD(bx,by,br),'var(--white)','d');
  const LX=K19?154:120; g.lamp=hide(el(b,'g'),lamp); el(g.lamp,'path',{d:circleD(LX,-143,17), class:'n'},'fill:var(--flameLt);opacity:.5'); F(g.lamp, circleD(LX,-143,5),'var(--white)');
  return g;
}
// розріз човна (side): 5 відсіків у межах міцного корпусу
function _subCut18(g,b,k,K19){
  const IN='M -238 -21 L 268 -22.5 Q 291 -21 294 -5 Q 293 13 270 21.5 L -214 21.5 Q -242 18 -252 3 Q -255 -13 -238 -21 Z';
  const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'path',{d:IN});
  const cut=el(b,'g',{'clip-path':`url(#${id})`});
  const B=[300,150,10,-90,-180,-262], FL=[8,6,-4,6,6];
  B.slice(0,5).forEach((x1,i)=>{ const x0=B[i+1], q=el(cut,'g'); g.compartments.push(q);
    F(q, rectD(x0,-30,x1-x0,62),'var(--wall2)'); F(q, rectD(x0,FL[i],x1-x0,3.2),'var(--ironD)');
    { let d=''; for(let lx=x0+18; lx<x1-8; lx+=36) d+=circleD(lx,-18.5,2.2)+' '; F(q,d,'var(--flameLt)'); } });
  const [C0,C1,C2,C3,C4]=g.compartments;
  // торпедний: три апарати (кришки), запасні торпеди на стелажі
  for(const ty of [-13,-1.5,10]){ P(C0, rrectD(238,ty-4.5,64,9,2),'var(--ironM)','d'); P(C0, circleD(238,ty,5),'var(--ironL)','d'); }
  Ld(C0,'M 166 -5 L 226 -5 M 166 7 L 226 7');
  torpedo(C0,198,-11,.13,{lw:k*.6}); torpedo(C0,198,1,.13,{lw:k*.6, nuclear:true});
  // центральний пост: перископ, драбина в рубку, штурманський стіл, прилади, штурвал
  P(C1, rectD(70.5,-26,5,32),'var(--ironM)','d'); P(C1, rrectD(65,-6,16,7,2),'var(--ironD)','d');
  F(C1, rectD(110,-26,16,5),'var(--ink)'); Ld(C1,'M 113 -21 L 113 6 M 123 -21 L 123 6 M 113 -15 L 123 -15 M 113 -9 L 123 -9 M 113 -3 L 123 -3 M 113 3 L 123 3');
  P(C1, rectD(20,-3,30,5),'var(--woodLt)','d'); Ld(C1,'M 24 2 L 24 6 M 46 2 L 46 6');
  for(const gx of [24,36]){ P(C1, circleD(gx,-14,4.2),'var(--white)','d'); Ld(C1,`M ${gx} -14 L ${gx+2.5} -16.5`); }
  _sbWheel(C1,94,-10,6,'var(--accent)');
  // батарея: банки під палубою центрального й батарейного відсіків
  g.battery=el(cut,'g');
  const cell=(cx,cy)=>{ const q=el(g.battery,'g'); g.cells.push(q); P(q, rectD(cx-4.3,cy,8.6,10),'var(--hM)','d'); F(q, rectD(cx-3,cy+1.2,2,1.6)+' '+rectD(cx+1,cy+1.2,2,1.6),'var(--ink)'); };
  for(let cx=-84; cx<4; cx+=10.4){ cell(cx,-.6); cell(cx,10); }
  for(let cx=18; cx<146; cx+=10.4) cell(cx,9.6);
  for(const bx of [-82,-40]){ P(C2, rrectD(bx,-17,36,4.5,2),'var(--hL)','d'); Ld(C2,`M ${bx} -12.5 L ${bx} -6 M ${bx+36} -12.5 L ${bx+36} -6`); }
  // дизелі з вихлопом
  if(K19){ P(C3, rrectD(-160,-22,36,40,12),'var(--ironL)'); Ld(C3,'M -160 -8 L -124 -8 M -160 4 L -124 4'); _trefoil18(C3,-142,-2,6.4); P(C3, rrectD(-118,-16,20,30,4),'var(--ironM)'); limb(C3,'M -124 -14 L -118 -14','var(--ironD)',2); }   // 1.9.0: K-19 — реактор
  else for(const dx of [-170,-130]){ P(C3, rrectD(dx,-13,32,19,3),'var(--ironD)'); P(C3, rrectD(dx+2,-17,28,5,2),'var(--accentDk)','d'); limb(C3,`M ${dx+16} -17 L ${dx+16} -26`,'var(--ironM)',2.4); }
  // кормовий: електромотор і вал
  P(C4, rrectD(-232,-12,38,18,7),'var(--ironM)'); Ld(C4,'M -222 -12 L -222 6 M -210 -12 L -210 6'); limb(C4,'M -232 -3 L -262 -3','var(--ironD)',3);
  // переборки з круглими лазами
  for(const bx of B.slice(1,5)){ P(cut, rectD(bx-3.5,-26,7,52),'var(--ironD)','d'); P(cut, ellD(bx,-7,2.6,6.5),'var(--ink)'); }
  P(b,IN,'none');
}
// вентиль-штурвал (для відсіків): центр (cx,cy), радіус r
function _sbWheel(p,cx,cy,r,tone){
  const q=el(p,'g'), f=v=>+v.toFixed(2);
  limb(q,`M ${f(cx-r*.78)} ${cy} L ${f(cx+r*.78)} ${cy} M ${cx} ${f(cy-r*.78)} L ${cx} ${f(cy+r*.78)}`,tone,Math.max(.8,r*.16));
  limb(q,circleD(cx,cy,r),tone,Math.max(1,r*.26)); P(q, circleD(cx,cy,r*.24),'var(--ironD)','d');
  return q;
}
// човен згори
function _subTop18(g,b,c){
  const {surfaced,snow,lamp,hatch,tone,dk,hide}=c;
  const sym=a=>polyD([...a, ...a.slice().reverse().map(([px,py])=>[px,-py])]);
  g.foam=hide(el(b,'g'),surfaced);
  for(const k of [-1,1]) P(g.foam,`M 300 ${k*8} Q 336 ${k*26} 390 ${k*46} L 386 ${k*52} Q 330 ${k*32} 296 ${k*13} Z`,'var(--white)','d');
  F(g.foam,'M -288 -9 Q -340 -18 -430 -24 L -430 -15 Q -350 -10 -300 -3 L -300 3 Q -350 10 -430 15 L -430 24 Q -340 18 -288 9 Z','var(--white)');
  for(const k of [-1,1]) P(b,`M -238 ${k*20} L -256 ${k*42} L -270 ${k*42} L -268 ${k*14} Z`,tone);                // кормові рулі глибини
  for(const k of [-1,1]){ const pr=el(el(b,'g',{transform:`translate(-279 ${k*21})`}),'g'); g.props.push(pr); P(pr, rrectD(-2.4,-11,4.8,22,2.4),'var(--ironM)'); }
  P(b, rrectD(-316,-2.2,26,4.4,2),'var(--ink)','d');
  { const pr=el(el(b,'g',{transform:'translate(-292 0)'}),'g'); g.props.push(pr); P(pr, rrectD(-2.6,-17,5.2,34,2.6),'var(--ironM)'); P(pr, circleD(0,0,3.4),dk,'d'); }
  for(const k of [-1,1]) P(b, rrectD(242,k>0?24:-38,18,14,3),dk);                                                 // носові рулі
  g.below=el(b,'g');
  g.hull=el(b,'g'); P(g.hull, sym([[312,0],[305,-8],[290,-16],[264,-23],[220,-26],[-150,-26],[-212,-23],[-252,-16],[-276,-9],[-286,-3],[-286,0]]), tone);
  P(b, rrectD(-238,-8,490,16,8),dk); { let d=''; for(let xx=-226; xx<244; xx+=13) if(xx<8 || xx>148) d+=`M ${xx} -6 L ${xx} 6 `; _Ls(b,d,'var(--ironM)',.5); }
  g.sail=el(b,'g'); P(g.sail,'M 22 -9 Q 26 -11 44 -11 L 116 -11 Q 136 -10 140 0 Q 136 10 116 11 L 44 11 Q 26 11 22 9 Z',tone);
  P(g.sail, rrectD(96,-7,30,14,6),'var(--night3)','d');
  g.snorkel=el(b,'g'); P(g.snorkel, circleD(56,0,5.2),dk);
  g.periscope=el(b,'g'); P(g.periscope, circleD(73,0,3.6),'var(--ironM)');
  g.antenna=el(b,'g'); P(g.antenna, circleD(87,0,2.6),'var(--ironM)');
  g.hatchAt='104 0'; g.hatch=el(b,'g'); P(g.hatch, circleD(104,0,4.6),'var(--ironM)','d'); if(hatch) g.hatch.setAttribute('style','opacity:0');
  g.bridgeAt=[112,0]; g.bridge=el(b,'g',{transform:`translate(112 0) scale(${g.bridgeK})`});
  g.snow=hide(el(b,'g'),snow);
  for(const [sx,sy,sw,sh] of [[-220,-6,70,10],[-120,-5,90,9],[-10,-7,18,13],[160,-6,60,11],[230,-5,24,9],[20,-9,60,7],[30,3,40,6]])
    P(g.snow,`M ${sx} ${sy+sh/2} Q ${sx+sw*.2} ${sy-2} ${sx+sw*.45} ${sy+1} Q ${sx+sw*.7} ${sy-3} ${sx+sw} ${sy+sh*.4} Q ${sx+sw*.8} ${sy+sh+2} ${sx+sw*.5} ${sy+sh} Q ${sx+sw*.2} ${sy+sh+2} ${sx} ${sy+sh/2} Z`,'var(--white)','d');
  g.lamp=hide(el(b,'g'),lamp); el(g.lamp,'path',{d:circleD(128,-8,16), class:'n'},'fill:var(--flameLt);opacity:.5'); F(g.lamp, circleD(128,-8,4.6),'var(--white)');
  g.bubbles=hide(el(b,'g'),!surfaced); for(const [bx,by,br] of [[-300,-10,3.4],[-312,6,2.6],[-326,-4,4],[-340,10,3]]) P(g.bubbles, circleD(bx,by,br),'var(--white)','d');
  return g;
}

/* ---- американський есмінець 1940–50-х (клас Fletcher: USS Beale, Cony, Murray) ---- */
// destroyer: view 'side' — ніс праворуч, (0,0) ≈ ватерлінія посередині, ≈ 580 × 230 (з щоглою) — менший за carrier; 'top' — ніс праворуч, (0,0) — центр, ≈ 580 × 58.
// Опції: number — бортовий номер на носі ('471'; не дзеркалиться з flip), flag = FLAG_US (прапор на кормі; null — без), lamp — сигнальний ліхтар на крилі містка світить,
//   beam — прожектор світить, foam = true — бурун біля носа й слід, tone — корпус (ironL), flip.
// Частини: g.radar — антена на щоглі (side: крутити scaleX, top: rotation навколо svgOrigin d.radarAt) · g.lamp — ліхтар на крилі містка (блимати opacity) · g.beam — конус прожектора
//   (opacity 0, доки не beam; повертати rotation навколо svgOrigin d.beamAt) · g.rack — бомбоскидач на кормі з бочками (g.drums — кожна бочка; скочуються в бік d.rackAt)
//   · g.guns — [носова, кормова] башти (повертати rotation навколо d.gunAt[i]) · g.flag · g.foam · g.smoke — група над трубами (дим малювати в ній; d.smokeAt)
//   · d.wingAt = [x,y] — підлога крила містка (фігурки: trooper(p, x + d.wingAt[0]·s, y + d.wingAt[1]·s, .2·s, {hat:'sailor', …})).
function destroyer(parent,x,y,s,o={}){
  const {view='side', number='', flag=FLAG_US, lamp=false, beam=false, foam=true, tone='var(--ironL)', flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, k=lw/s, up='var(--smoke2)', dk='var(--ironD)', fx=v=>flip?-v:v;
  const hide=(q,on)=>{ if(!on) q.setAttribute('style','opacity:0'); return q; };
  const gun=(q,cx,cy,dir)=>{ const t=el(q,'g'); limb(t,`M ${cx+dir*14} ${cy-12} L ${cx+dir*46} ${cy-15}`,dk,3.6);
    P(t,`M ${cx-dir*20} ${cy} L ${cx-dir*18} ${cy-16} Q ${cx-dir*14} ${cy-21} ${cx-dir*2} ${cy-21} L ${cx+dir*10} ${cy-21} Q ${cx+dir*19} ${cy-19} ${cx+dir*21} ${cy-10} L ${cx+dir*22} ${cy} Z`,up);
    Ld(t,`M ${cx-dir*12} ${cy-6} L ${cx+dir*14} ${cy-6}`); return t; };
  if(view==='top') return _ddTop18(g,b,{lamp,beam,foam,tone,up,dk,hide,gun,k});
  g.smoke=el(b,'g'); g.smokeAt=[[fx(40),-124],[fx(-30),-124]];
  g.beamAt='134 -110'; g.beam=hide(el(b,'g'),beam); el(g.beam,'path',{d:'M 134 -114 L 480 -128 L 480 -30 Z', class:'n'},'fill:var(--flameLt);opacity:.42');
  // щогла з радаром (позаду надбудови)
  limb(b,'M 86 -60 L 84 -206','var(--ironD)',4); limb(b,'M 70 -60 L 83 -150 M 100 -60 L 85 -150','var(--ironD)',2.6);
  limb(b,'M 62 -170 L 108 -170','var(--ironD)',2.6); Ld(b,'M 64 -170 L 64 -160 M 106 -170 L 106 -160');
  g.radarAt='84 -214'; g.radar=el(el(b,'g',{transform:'translate(84 -214)'}),'g'); P(g.radar, rrectD(-24,-9,48,18,2),'var(--ironM)'); Ld(g.radar,'M -16 -9 L -16 9 M -8 -9 L -8 9 M 0 -9 L 0 9 M 8 -9 L 8 9 M 16 -9 L 16 9 M -24 0 L 24 0');
  // корпус
  const hull='M -286 -20 L 150 -28 Q 236 -34 290 -48 L 296 -48 L 270 4 Q 262 16 238 16 L -250 16 Q -278 14 -285 2 Z';
  P(b,hull,tone);
  F(b,'M -285 2 Q -278 14 -250 16 L 238 16 Q 262 16 269.4 5.2 L 271.4 1.4 L -285.2 -.4 Z','var(--accentDk)');
  F(b,'M -285.5 -3 L 273 -2.4 L 271.4 1.4 L -285.2 1.4 Z','var(--ink)');
  P(b,hull,'none');
  _Ls(b,'M -280 -16 L 150 -24 Q 236 -30 286 -43','var(--smoke2)',.8);
  { let d=''; for(const xx of [-246,-226,-206,-120,-100,170,190,210,230]) d+=circleD(xx, xx>0?-14-(xx-170)*.04:-10,2.6)+' '; F(b,d,'var(--ironD)'); }
  P(b, ellD(264,-30,5,3.2),'var(--ironD)','d');
  { let d=''; for(const [a,c,y0,y1] of [[-282,-160,-30,-31],[176,284,-42,-54]]){ for(let xx=a; xx<=c; xx+=20){ const yy=y0+(y1-y0)*(xx-a)/(c-a); d+=`M ${xx} ${(yy+9).toFixed(1)} L ${xx} ${yy.toFixed(1)} `; } d+=`M ${a} ${y0} L ${c} ${y1} `; } Ld(b,d); }
  // надбудови, труби, торпедний апарат
  P(b,'M -250 -21 L -250 -34 L -176 -34 L -176 -23 Z',up); P(b,'M -150 -24 L -150 -38 L -40 -38 L -40 -27 Z',up);
  P(b, rrectD(-126,-52,70,12,5),'var(--ironM)'); Ld(b,'M -112 -52 L -112 -40 M -98 -52 L -98 -40 M -84 -52 L -84 -40 M -70 -52 L -70 -40'); P(b, rectD(-96,-40,12,4),dk,'d');
  for(const [fx0,top] of [[28,-120],[-42,-116]]){ P(b,`M ${fx0} -30 L ${fx0+3} ${top} L ${fx0+30} ${top} L ${fx0+28} -30 Z`,up); P(b,`M ${fx0+2.6} ${top} L ${fx0+3} ${top-10} L ${fx0+31} ${top-10} L ${fx0+30} ${top} Z`,'var(--ink)'); Lm(b,`M ${fx0+9} ${top+12} L ${fx0+9} -40`); }
  P(b,'M 60 -30 L 60 -60 L 172 -60 L 176 -30 Z',up);
  P(b,'M 96 -60 L 96 -88 L 150 -88 Q 162 -88 166 -76 L 170 -60 Z',up);
  for(let i=0;i<5;i++) P(b, rrectD(116+i*9.4,-84,7,7,1.5),'var(--glass)','d');
  P(b, rrectD(84,-104,30,16,3),up); P(b, rrectD(122,-104,24,8,3),'var(--ironM)','d');
  P(b,'M 150 -90 L 178 -90 L 178 -86 L 150 -86 Z',dk,'d'); Ld(b,'M 152 -90 L 152 -97 L 178 -97 L 178 -90');           // крило містка
  g.wingAt=[164,-90];
  { const sl=el(b,'g'); limb(sl,'M 130 -104 L 130 -110','var(--ironD)',2); P(sl, rrectD(124,-119,16,11,4),'var(--ironM)','d'); F(sl, rrectD(137,-117,4,7,1.5),'var(--flameLt)'); }   // прожектор
  limb(b,'M 174 -97 L 174 -103','var(--ironD)',1.6); P(b, rrectD(169,-110,10,8,2.5),'var(--ironM)','d');                  // сигнальний ліхтар
  g.lamp=hide(el(b,'g'),lamp); el(g.lamp,'path',{d:circleD(178,-106,15), class:'n'},'fill:var(--flameLt);opacity:.5'); F(g.lamp, circleD(178,-106,4.4),'var(--white)');
  // башти
  g.gunAt=['205 -40','-212 -34']; g.guns=[gun(b,205,-40,1), gun(b,-212,-34,-1)];
  // бомбоскидач на кормі
  g.rackAt=[-288,-16]; g.rack=el(b,'g'); limb(g.rack,'M -284 -22 L -262 -32','var(--ironD)',2.4);
  g.drums=[[-276,-37.5],[-265,-42.5]].map(([dx,dy])=>{ const q=el(g.rack,'g'); P(q, rrectD(dx-5,dy,10,12,2.5),'var(--ironXD)'); _Ls(q,`M ${dx-5} ${dy+6} L ${dx+5} ${dy+6}`,'var(--ironM)',.6); return q; });
  // номер на носі (не дзеркалиться)
  if(number!=='' && number!=null){ const tg=el(b,'g',{transform:`translate(232 -20)${flip?' scale(-1 1)':''}`});
    TX(tg,1.6,1.6,String(number),22,{font:'Golos Text',fill:'var(--ink)'}); TX(tg,0,0,String(number),22,{font:'Golos Text',fill:'var(--white)'}); }
  g.flag=el(b,'g');
  if(flag){ P(g.flag, rectD(-282.5,-70,3,48),'var(--hXD)','d'); flagTile(el(g.flag,'g',{transform:'translate(-299 -58) scale(-1 1)'}), -18, -12, 1, {stripes:flag, w:36, h:24, lw:k}); }
  g.foam=hide(el(b,'g'),foam);
  P(g.foam,'M 268 -2 Q 290 -14 318 -4 Q 300 4 290 8 Q 280 6 268 4 Z','var(--white)','d');
  F(g.foam,'M -286 -2 Q -250 -8 -200 -2 Q -120 -7 -40 -1 Q 60 -7 160 -1 Q 220 -6 270 -2 L 268 4 L -286 4 Z','var(--white)');
  P(g.foam,'M -288 -3 Q -320 -10 -350 -2 Q -380 -9 -410 -1 L -408 5 Q -378 1 -348 6 Q -318 1 -288 4 Z','var(--white)','d');
  _ddPlaces19(g,b,164,-90,-258,-21);   // 1.9.0
  return g;
}
// есмінець згори
function _ddTop18(g,b,c){
  const {lamp,beam,foam,tone,up,dk,hide,gun,k}=c;
  const sym=a=>polyD([...a, ...a.slice().reverse().map(([px,py])=>[px,-py])]);
  g.foam=hide(el(b,'g'),foam);
  for(const kk of [-1,1]) P(g.foam,`M 280 ${kk*6} Q 320 ${kk*28} 380 ${kk*52} L 374 ${kk*58} Q 316 ${kk*36} 274 ${kk*12} Z`,'var(--white)','d');
  F(g.foam,'M -284 -14 Q -350 -26 -440 -34 L -440 34 Q -350 26 -284 14 Z','var(--white)');
  g.beamAt='134 -18'; g.beam=hide(el(b,'g'),beam); el(g.beam,'path',{d:'M 134 -18 L 480 -80 L 480 30 Z', class:'n'},'fill:var(--flameLt);opacity:.42');
  P(b, sym([[296,0],[282,-8],[240,-20],[160,-28],[0,-29],[-200,-27],[-262,-22],[-282,-14],[-288,-6],[-288,0]]), tone);
  _Ls(b,'M 280 0 L -280 0','var(--smoke2)',.6);
  P(b, rrectD(-250,-12,74,24,4),up); P(b, rrectD(-150,-14,110,28,4),up); P(b, rrectD(60,-18,116,36,5),up); P(b, rrectD(96,-14,64,28,5),up);
  for(let i=0;i<5;i++) P(b, rrectD(152,-11+i*4.8,6,3.4,1),'var(--glass)','d');
  P(b, rrectD(150,-24,28,6,2),dk,'d'); P(b, rrectD(150,18,28,6,2),dk,'d');
  P(b, rrectD(-124,-5,66,10,4),'var(--ironM)','d');
  for(const fx0 of [42,-28]){ P(b, ellD(fx0,0,16,11),up); P(b, ellD(fx0,0,11,7),'var(--ink)'); }
  g.gunAt=['205 0','-212 0']; g.guns=[];
  for(const [cx,dir] of [[205,1],[-212,-1]]){ const t=el(b,'g'); g.guns.push(t); limb(t,`M ${cx} 0 L ${cx+dir*46} 0`,dk,3.6); P(t, rrectD(cx-15,-12,30,24,10),up); Ld(t,`M ${cx-dir*6} -12 L ${cx-dir*6} 12`); }
  g.radarAt='84 0'; g.radar=el(el(b,'g',{transform:'translate(84 0)'}),'g'); P(g.radar, rrectD(-4,-24,8,48,2),'var(--ironM)'); F(g.radar, circleD(0,0,3),'var(--ironD)');
  g.rackAt=[-290,0]; g.rack=el(b,'g'); g.drums=[];
  for(const kk of [-1,1]){ limb(g.rack,`M -284 ${kk*9} L -256 ${kk*9}`,'var(--ironD)',2); for(const dx of [-276,-264]){ const q=el(g.rack,'g'); g.drums.push(q); P(q, circleD(dx,kk*9,4.6),'var(--ironXD)'); } }
  g.wingAt=[164,-22];
  g.lamp=hide(el(b,'g'),lamp); el(g.lamp,'path',{d:circleD(174,-24,15), class:'n'},'fill:var(--flameLt);opacity:.5'); F(g.lamp, circleD(174,-24,4.4),'var(--white)');
  g.smoke=el(b,'g'); g.smokeAt=[[42,0],[-28,0]]; g.flag=el(b,'g');
  _ddPlaces19(g,b,164,-22,-258,0);   // 1.9.0
  return g;
}

/* ---- протичовновий патрульний літак P2V «Neptune» ---- */
// patrolPlane: view 'side' — ніс праворуч, (0,0) — земля під серединою фюзеляжу (як у aircraft), ≈ 410 завдовжки з «жалом»; gear:false — у польоті (без шасі й тіні, висота та сама);
//              'top' — ніс праворуч, (0,0) — центр, розмах ≈ 440. Два поршневі мотори з гвинтами + дві малі реактивні гондоли під крилом, засклений ніс, довге «жало» на хвості,
//              великий обтічник радара під черевом, баки на кінчиках крил (top). marks = 'us' — кокарда й напис NAVY (false — без); flip; tone — корпус (ironL).
// Частини: g.props — гвинти (крутити у live(): pp.props.forEach(q => gsap.set(q, {scaleY: Math.cos(g * 50)})); на великій швидкості показати g.discs — розмиті диски, opacity)
//   · g.beam — конус прожектора під крилом (opacity 0, доки не beam; повертати rotation навколо svgOrigin pp.beamAt) · g.lamp — сам прожектор світить
//   · g.flash — спалах фотоапарата під черевом (opacity 0, доки не flash) · g.gear · g.marks · g.body.
function patrolPlane(parent,x,y,s,o={}){
  const {view='side', gear=true, marks='us', beam=false, flash=false, tone='var(--ironL)', flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, dk='var(--ironM)', k=lw/s;
  const hide=(q,on)=>{ if(!on) q.setAttribute('style','opacity:0'); return q; };
  const prop=(cx,cy,len)=>{ const w=el(b,'g',{transform:`translate(${cx} ${cy})`}); const d=el(w,'g',{},'opacity:0'); g.discs.push(d);
    el(d,'path',{d:ellD(0,0,4,len), class:'n'},'fill:var(--smoke2);opacity:.6');
    const q=el(w,'g'); g.props.push(q); P(q, ellD(0,-len*.52,3,len*.5),'var(--ironXD)'); P(q, ellD(0,len*.52,3,len*.5),'var(--ironXD)'); P(q, ellD(2,0,5,6),'var(--ironD)','d'); return q; };
  g.props=[]; g.discs=[];
  const flashD=(cx,cy)=>{ g.flash=hide(el(b,'g'),flash); F(g.flash, polyD(starPts(cx,cy,44,15,10)),'var(--sunHalo)'); F(g.flash, polyD(starPts(cx,cy,26,10,10,-Math.PI/2+Math.PI/10)),'var(--flameLt)'); F(g.flash, circleD(cx,cy,9),'var(--white)'); };
  if(view==='top'){
    g.beamAt='70 212'; g.beam=hide(el(b,'g'),beam); el(g.beam,'path',{d:'M 70 212 L 360 150 L 360 290 Z', class:'n'},'fill:var(--flameLt);opacity:.42');
    for(const kk of [-1,1]) P(b,`M -112 ${kk*6} L -138 ${kk*80} L -160 ${kk*80} L -158 ${kk*6} Z`,tone);          // стабілізатор
    for(const kk of [-1,1]) P(b,`M 72 ${kk*16} L 56 ${kk*206} L 10 ${kk*206} L -14 ${kk*16} Z`,tone);              // крило
    for(const kk of [-1,1]){ P(b, rrectD(-2,kk*212-7,72,14,7),tone); Ld(b,`M 14 ${kk*212-7} L 14 ${kk*212+7}`); }   // баки на кінцях
    for(const kk of [-1,1]){ P(b, rrectD(14,kk*122-8,62,16,7),dk); F(b, circleD(73,kk*122,4.6),'var(--ink)'); }      // реактивні гондоли
    for(const kk of [-1,1]){ P(b,`M 128 ${kk*62-13} Q 134 ${kk*62} 128 ${kk*62+13} L -36 ${kk*62+6} L -36 ${kk*62-6} Z`,tone); P(b, rrectD(118,kk*62-13,10,26,4),'var(--ironD)','d'); }
    P(b,'M 194 0 Q 192 -16 174 -19 L 120 -21 L -100 -16 L -150 -8 L -152 0 L -150 8 L -100 16 L 120 21 L 174 19 Q 192 16 194 0 Z',tone);
    P(b,'M -150 -5 L -206 -2 Q -216 0 -206 2 L -150 5 Z','var(--ironM)');
    P(b,'M 194 0 Q 192 -12 178 -14 L 172 -14 L 172 14 L 178 14 Q 192 12 194 0 Z','var(--glass)','d'); Lm(b,'M 182 -10 L 182 10');
    P(b, ellD(150,0,14,8),'var(--glass)','d'); P(b, rrectD(-150,-3,46,6,3),'var(--ironM)','d');
    Ld(b,'M 168 0 L -96 0 M 60 -206 L 64 -24 M 60 24 L 60 206');
    for(const kk of [-1,1]) prop(134,kk*62,44);
    g.lamp=hide(el(b,'g'),beam); el(g.lamp,'path',{d:circleD(70,212,12), class:'n'},'fill:var(--flameLt);opacity:.6'); F(g.lamp, circleD(70,212,4),'var(--white)');
    g.marks=el(b,'g'); if(marks) for(const kk of [-1,1]) roundel(g.marks,34,kk*150,1,{mark:marks,r:12,lw:k});
    flashD(-60,0); g.gear=el(b,'g'); g.body=b;
    return g;
  }
  if(gear) F(b, ellD(0,0,190,5.5),'var(--landDk)');
  g.beamAt='92 -52'; g.beam=hide(el(b,'g'),beam); el(g.beam,'path',{d:'M 92 -52 L 330 150 L 150 196 Z', class:'n'},'fill:var(--flameLt);opacity:.42');
  flashD(-46,-24);
  g.gear=hide(el(b,'g'),gear);
  P(g.gear, rectD(54,-62,5,42),'var(--ironD)','d'); P(g.gear, circleD(56,-13,13),'var(--glass)'); P(g.gear, circleD(56,-13,5),'var(--hM)','d');
  P(g.gear, rectD(158,-62,4,46),'var(--ironD)','d'); P(g.gear, circleD(160,-10,10),'var(--glass)'); P(g.gear, circleD(160,-10,4),'var(--hM)','d');
  g.body=el(b,'g');
  P(g.body,'M -100 -100 Q -116 -112 -124 -160 Q -128 -176 -140 -178 L -150 -177 Q -158 -150 -154 -92 Z',tone); Ld(g.body,'M -136 -170 L -146 -100');   // кіль
  P(g.body,'M -146 -90 L -208 -86 Q -218 -84 -208 -81 L -146 -76 Z','var(--ironM)');                                        // «жало» MAD
  P(g.body,'M 192 -80 Q 190 -96 172 -100 L 150 -104 Q 140 -114 118 -112 L 60 -106 L -60 -101 L -132 -94 L -152 -90 L -152 -76 L -60 -64 L 60 -60 L 150 -62 Q 188 -66 192 -80 Z',tone);
  P(g.body,'M 192 -80 Q 190 -96 172 -100 L 168 -100 L 168 -62 L 172 -62 Q 188 -66 192 -80 Z','var(--glass)','d'); Lm(g.body,'M 178 -96 L 178 -66 M 186 -88 L 186 -72');   // засклений ніс
  P(g.body,'M 120 -110 Q 138 -114 150 -104 L 122 -103 Z','var(--glass)','d');                                                              // ліхтар
  P(g.body,'M 62 -61 Q 92 -40 126 -61 Z','var(--hL)');                                                                                      // обтічник радара
  P(g.body,'M -110 -96 L -170 -99 L -172 -93 L -112 -90 Z',tone);                                                                         // стабілізатор
  Ld(g.body,'M -60 -101 L -60 -64 M 100 -106 L 100 -61');
  P(g.body, rrectD(22,-62,58,14,6),dk); F(g.body, circleD(77,-55,4),'var(--ink)');                                                     // реактивна гондола
  P(g.body,'M 74 -80 Q 70 -88 46 -88 L -14 -84 L -14 -78 L 70 -76 Z',tone);                                                              // крило
  P(g.body,'M 124 -88 Q 130 -88 130 -76 Q 130 -64 124 -62 L 76 -61 Q 40 -63 16 -75 Q 40 -87 76 -89 Z',tone);                          // мотогондола
  P(g.body, rrectD(116,-89,12,28,5),'var(--ironD)','d'); Ld(g.body,'M 104 -90 L 104 -61');
  P(g.body, rrectD(86,-60,14,7,3),'var(--ironM)','d');
  g.lamp=hide(el(b,'g'),beam); el(g.lamp,'path',{d:circleD(93,-53,11), class:'n'},'fill:var(--flameLt);opacity:.6'); F(g.lamp, circleD(93,-53,3.6),'var(--white)');
  prop(134,-75,44);
  g.marks=el(b,'g');
  if(marks){ roundel(g.marks,-40,-82,1,{mark:marks,r:11,lw:k}); const tg=el(g.marks,'g',{transform:`translate(-96 -73)${flip?' scale(-1 1)':''}`}); TX(tg,0,0,'NAVY',13,{font:'Golos Text',fill:'var(--ink)',ls:1}); }
  return g;
}

/* ---- відсіки човна зсередини: спільні деталі (u — одиниця розміру тла: min(w,h)/1080) ---- */
function _sbGauge(p,cx,cy,r,a=-40){ const q=el(p,'g'), f=v=>+v.toFixed(1), rad=a*Math.PI/180;
  P(q, circleD(cx,cy,r),'var(--ironD)'); P(q, circleD(cx,cy,r*.76),'var(--white)','d');
  let d=''; for(let i=0;i<7;i++){ const t=(-225+i*45)*Math.PI/180; d+=`M ${f(cx+Math.cos(t)*r*.56)} ${f(cy+Math.sin(t)*r*.56)} L ${f(cx+Math.cos(t)*r*.68)} ${f(cy+Math.sin(t)*r*.68)} `; } Ld(q,d);
  limb(q,`M ${cx} ${cy} L ${f(cx+Math.cos(rad)*r*.6)} ${f(cy+Math.sin(rad)*r*.6)}`,'var(--accent)',Math.max(1,r*.1)); F(q, circleD(cx,cy,r*.12),'var(--ink)');
  return q; }
// лампа на дроті: (x, y) — точка кріплення, len — довжина дроту; повертає {q, glow}
function _sbLamp(p,x,y,len,r,lit){ const q=el(p,'g'), f=v=>+v.toFixed(1), ly=f(y+len);
  const glow=el(q,'g',{},lit?'':'opacity:0'); el(glow,'path',{d:circleD(x,ly+r*.9,r*4.2), class:'n'},'fill:var(--flameLt);opacity:.28');
  Ld(q,`M ${x} ${y} L ${x} ${ly}`);
  P(q,`M ${f(x-r*.55)} ${ly} L ${f(x+r*.55)} ${ly} L ${f(x+r*1.2)} ${f(ly+r*.7)} L ${f(x-r*1.2)} ${f(ly+r*.7)} Z`,'var(--ironD)');
  P(q, circleD(x,f(ly+r*1.25),r*.78), lit?'var(--flameLt)':'var(--hM)');
  Ld(q,`M ${f(x-r*.95)} ${f(ly+r*.7)} Q ${f(x-r*1.05)} ${f(ly+r*1.9)} ${x} ${f(ly+r*2.15)} Q ${f(x+r*1.05)} ${f(ly+r*1.9)} ${f(x+r*.95)} ${f(ly+r*.7)} M ${x} ${f(ly+r*.7)} L ${x} ${f(ly+r*2.15)}`);
  F(glow, circleD(x,f(ly+r*1.25),r*.5),'var(--white)');
  return {q, glow}; }
// оболонка відсіку: стіна, склепіння стелі, шпангоути, труби під стелею, підлога; повертає {cy(x) — нижня крайка стелі, FY — підлога}
function _sbShell(g,w,h,u,o={}){
  const f1=v=>Math.round(v*10)/10, cE=h*.24, cC=h*.02, FY=f1(h*.86), cy=xx=>{ const t=(xx+20)/(w+40); return f1((1-t)*(1-t)*cE+2*(1-t)*t*cC+t*t*cE); };
  F(g, rectD(-10,-10,w+20,h+20),'var(--wall2)'); F(g, rectD(-10,f1(h*.62),w+20,f1(FY-h*.62)),'var(--hM)'); Ld(g,`M -10 ${f1(h*.62)} L ${w+10} ${f1(h*.62)}`);
  P(g,`M -12 -12 L ${w+12} -12 L ${w+12} ${f1(cE)} Q ${f1(w/2)} ${f1(cC)} -12 ${f1(cE)} Z`,'var(--ironM)');
  const n=o.ribs||Math.max(3,Math.round(w/300)), xs=[], ribs=[];
  for(let i=0;i<n;i++){ const xi=f1(w*(i+.5)/n), lean=(xi-w/2)*.1, hw=f1(15*u), q=el(g,'g'); xs.push(xi);
    if(o.skip && o.skip(xi)) continue;
    ribs.push(q); const top=cy(xi);
    P(q,`M ${f1(xi-hw)} ${FY} L ${f1(xi-hw+lean*.3)} ${top} Q ${f1(xi-hw+lean*.6)} ${f1(top*.45)} ${f1(xi-hw+lean*1.3)} -12 L ${f1(xi+hw+lean*1.3)} -12 Q ${f1(xi+hw+lean*.6)} ${f1(top*.45)} ${f1(xi+hw+lean*.3)} ${top} L ${f1(xi+hw)} ${FY} Z`,'var(--smoke2)');
    let d=''; for(let yy=top+40*u; yy<FY-20*u; yy+=62*u) d+=circleD(f1(xi+lean*.3*(FY-yy)/(FY-top)),f1(yy),3.2*u)+' '; F(q,d,'var(--ironD)'); }
  [[16,'var(--ironL)',20],[40,'var(--ironD)',13],[60,'var(--accentDk)',9]].forEach(([dy,tone,wd])=>limb(g,`M -30 ${f1(cE+dy*u)} Q ${f1(w/2)} ${f1(cC+dy*u)} ${w+30} ${f1(cE+dy*u)}`,tone,f1(wd*u)));
  Ld(g,`M -10 ${f1(cE+78*u)} Q ${f1(w*.25)} ${f1(cE+66*u)} ${f1(w*.5)} ${f1(cC*.5+cE*.5+70*u)} Q ${f1(w*.75)} ${f1(cE+60*u)} ${w+10} ${f1(cE+80*u)}`);
  P(g, rectD(-10,FY,w+20,f1(h-FY+10)),'var(--ironD)'); F(g, rectD(-10,FY,w+20,f1(7*u)),'var(--ironM)'); Ld(g,`M -10 ${FY} L ${w+10} ${FY}`);
  { let d=''; const st=f1(w/8); for(let xx=st/2; xx<w; xx+=st) d+=`M ${f1(xx)} ${f1(FY+7*u)} L ${f1(xx-(xx-w/2)*.2)} ${h+10} `; d+=`M -10 ${f1(FY+(h-FY)*.45)} L ${w+10} ${f1(FY+(h-FY)*.45)}`; _Ls(g,d,'var(--ironM)',.6); }
  return {cy, FY, xs, ribs};
}

// subInterior: готове тло відсіку зсередини (як situationRoom): (0,0) — лівий верхній кут, w × h (1920 × 1080; вертикаль — 1080 × 1920). Склепіння стелі, вигнуті шпангоути,
// труби під стелею, вентилі-штурвали, круглі прилади, щиток, підвісні лампи, кругла задрайка в сусідній відсік праворуч (door — прохід), підлога на y ≈ h·0,86.
// lamps — скільки ламп (3), lit — лампи світять. shaft:true — вертикальна шахта рубки (шир. ≈ 150·u, u = min(w,h)/1080) на shaftX (w/2) з вузькою драбиною від підлоги до
// люка нагорі: шахта йде вгору за межі тла до y = −shaftH (h·0,8) — камера їде вгору по драбині.
// Частини: g.lamps — лампи (гойдати навколо svgOrigin g.lampAt[i]: T(r.lamps[0], {rotation: 8, svgOrigin: r.lampAt[0]}, at)), g.glows — їхнє світло (тьмяніти opacity),
//   g.wheels — вентилі (крутити навколо g.wheelAt[i]), g.gauges, g.door — стулка задрайки (відчинена; зачинити: T(r.door, {x: r.doorShut}, at)), g.doorAt — центр проходу,
//   g.floorY — підлога (ставити фігурки), g.ladder, g.hatch (відчинити: T(r.hatch, {rotation: -100, svgOrigin: r.hatchAt}, at)), g.shaftTop — y верху шахти.
function subInterior(parent,x,y,s,o={}){
  const {w=1920, h=1080, shaft=false, lamps=3, lit=true, door=true, bench=false, red=0, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), f1=v=>Math.round(v*10)/10, u=Math.min(w,h)/1080;
  if(o.section) return _subSection19(g,w,h,u,o);   // 1.9.0: поперечний переріз корпусу
  const sx=f1(o.shaftX!=null?o.shaftX:w/2), sh=f1(o.shaftH!=null?o.shaftH:h*.8), sw=f1(150*u);
  const sh0=_sbShell(g,w,h,u,{skip: shaft ? xi=>Math.abs(xi-sx)<sw*.8 : null}); g.floorY=sh0.FY; g.ribs=sh0.ribs;
  // прилади, вентилі, щиток
  g.wheels=[]; g.wheelAt=[]; g.gauges=[];
  const vp=[w*.1, w*.66].map(f1);
  for(const vx of vp){ if(shaft && Math.abs(vx-sx)<sw) continue; limb(g,`M ${vx} ${f1(sh0.cy(vx)+20*u)} L ${vx} ${f1(h*.62)}`,'var(--ironL)',f1(14*u));
    P(g, rrectD(f1(vx-14*u),f1(h*.62-10*u),f1(28*u),f1(10*u),3),'var(--ironM)','d');
    const wy=f1(h*.44); g.wheels.push(_sbWheel(g,vx,wy,f1(38*u),'var(--accent)')); g.wheelAt.push(`${vx} ${wy}`); }
  for(const [gx,gy,gr,a] of [[.3,.34,40,-60],[.37,.36,30,-10],[.335,.47,26,-120],[.55,.3,34,-80],[.6,.4,24,-30]]){ const X=f1(w*gx), Y=f1(h*gy); if(shaft && Math.abs(X-sx)<sw*.9) continue; g.gauges.push(_sbGauge(g,X,Y,f1(gr*u),a)); }
  { const bx=f1(w*.43), by=f1(h*.42); if(!(shaft && Math.abs(bx+40*u-sx)<sw)){ P(g, rrectD(bx,by,f1(80*u),f1(96*u),6),'var(--ironL)'); Ld(g,`M ${f1(bx+10*u)} ${f1(by+30*u)} L ${f1(bx+70*u)} ${f1(by+30*u)}`);
    F(g,[0,1,2].map(i=>circleD(f1(bx+20*u+i*20*u),f1(by+16*u),f1(4.5*u))).join(' '),'var(--accent)'); F(g, circleD(f1(bx+20*u),f1(by+16*u),f1(4.5*u)),'var(--flameLt)');
    P(g, rrectD(f1(bx+26*u),f1(by+46*u),f1(28*u),f1(36*u),3),'var(--ironD)','d'); limb(g,`M ${f1(bx+40*u)} ${f1(by+64*u)} L ${f1(bx+52*u)} ${f1(by+52*u)}`,'var(--ironXD)',f1(5*u)); } }
  // задрайка в сусідній відсік
  g.door=el(g,'g'); g.doorAt=null;
  if(door){ const dx=f1(w*(w>=h?.86:.8)), dy=f1(h*.6), rx=f1(78*u), ry=f1(118*u); g.doorAt=[dx,dy];
    P(g, ellD(dx,dy,f1(rx*1.3),f1(ry*1.18)),'var(--ironL)'); P(g, ellD(dx,dy,rx,ry),'var(--night3)');
    F(g, circleD(dx,f1(dy-ry*.35),f1(10*u)),'var(--flameLt)'); el(g,'path',{d:circleD(dx,f1(dy-ry*.35),f1(40*u)), class:'n'},'fill:var(--flameLt);opacity:.18');
    { let d=''; for(let i=0;i<10;i++){ const a=i/10*Math.PI*2; d+=circleD(f1(dx+Math.cos(a)*rx*1.15),f1(dy+Math.sin(a)*ry*1.09),f1(4*u))+' '; } F(g,d,'var(--ironD)'); }
    const lx=f1(dx-rx*1.3-24*u); P(g.door, ellD(lx,dy,f1(rx*.42),f1(ry*1.08)),'var(--ironL)'); _sbWheel(g.door,lx,dy,f1(20*u),'var(--ironD)');
    g.doorShut=f1(dx-lx); }
  // шахта рубки з драбиною й люком
  g.ladder=el(g,'g'); g.hatch=el(g,'g'); g.shaftTop=null;
  if(shaft){ const top=-sh, L=f1(sx-sw/2), R=f1(sx+sw/2), cyS=sh0.cy(sx); g.shaftTop=top;
    P(g, rectD(L,top,sw,f1(cyS+12*u-top)),'var(--smoke2)');
    { let d=''; for(let yy=top+50*u; yy<cyS; yy+=70*u) d+=`M ${L} ${f1(yy)} Q ${sx} ${f1(yy+12*u)} ${R} ${f1(yy)} `; Ld(g,d); }
    for(const ex of [L,R]) P(g, rectD(f1(ex-(ex===L?16:0)*u),top,f1(16*u),f1(cyS+12*u-top)),'var(--ironD)');
    P(g, rrectD(f1(L-30*u),f1(cyS-6*u),f1(sw+60*u),f1(22*u),f1(8*u)),'var(--ironL)');
    const rl=f1(sx-34*u), rr2=f1(sx+34*u), ry0=f1(top+40*u);
    limb(g.ladder,`M ${rl} ${sh0.FY} L ${rl} ${ry0} M ${rr2} ${sh0.FY} L ${rr2} ${ry0}`,'var(--ironL)',f1(7*u));
    { let d=''; for(let yy=sh0.FY-40*u; yy>ry0+10*u; yy-=46*u) d+=`M ${rl} ${f1(yy)} L ${rr2} ${f1(yy)} `; limb(g.ladder,d,'var(--ironL)',f1(6*u)); }
    g.hatchAt=`${f1(L-6*u)} ${f1(top-6*u)}`;
    P(g.hatch, rrectD(f1(L-8*u),f1(top-14*u),f1(sw+16*u),f1(16*u),f1(6*u)),'var(--ironL)'); _sbWheel(g.hatch,sx,f1(top+8*u),f1(16*u),'var(--accent)');
    P(g, rrectD(f1(L-14*u),f1(top-18*u),f1(12*u),f1(22*u),3),'var(--ironD)','d'); }
  if(bench) _sbBench19(g,w,h,u,sh0.FY);   // 1.9.0
  // лампи
  g.lamps=[]; g.lampAt=[]; g.glows=[];
  for(let i=0;i<lamps;i++){ let lx=f1(w*(i+.5)/lamps); if(shaft && Math.abs(lx-sx)<sw) lx=f1(lx+(lx<sx?-1:1)*sw*.9); const ay=sh0.cy(lx);
    const L1=_sbLamp(g,lx,ay,f1(Math.min(h*.06,90*u)),f1(26*u),lit); g.lamps.push(L1.q); g.glows.push(L1.glow); g.lampAt.push(`${lx} ${ay}`); }
  g.red=el(g,'g',{},`opacity:${red}`); F(g.red, rectD(-10,-10,w+20,h+20),'var(--accent)');   // 1.9.0: аварійне червоне світло
  return g;
}

// torpedoRoom: готове тло носового торпедного відсіку: (0,0) — лівий верхній кут, w × h (1920 × 1080). Переборка з 6 апаратами 3 × 2 (номери 1–3 угорі, 4–6 унизу), червона лампа
// тривоги вгорі, лебідка (рейка під стелею, візок, ланцюг із гаком), ложемент унизу посередині, запасні торпеди на бічних стелажах (spares), підлога на y ≈ h·0,86.
// open — номери відчинених кришок ([1] — перша), lit — лампа тривоги горить, wash — червона заливка всього тла (0..1, g.wash; пульсувати opacity).
// Частини: g.doors[i] — кришка (відчинити: T(tr.doors[i], {scaleX: .14, svgOrigin: tr.hingeAt[i]}, at); зачинити — {scaleX: 1}); g.locks[i] — колесо-замок на кришці (крутити навколо tr.tubeAt[i]);
//   g.tubes[i] — група в отворі апарата за кришкою, обрізана по колу ((0,0) — центр отвору: torpedo(tr.tubes[0], 0, 0, k, {view:'front', nuclear:true, lw: LWc / s / k}));
//   g.tubeAt[i] = [x,y], g.tubeR — радіус отвору · g.lamp — світло лампи (opacity) · g.wash · g.winch — візок (їхати по x), g.hook — ланцюг із гаком (опускати по y)
//   · g.rack — ложемент, g.rackAt = [x,y] — центр торпеди на ложементі (вид у ніс, r = g.tubeR) · g.spares · g.floorY.
function torpedoRoom(parent,x,y,s,o={}){
  const {w=1920, h=1080, open=[], lit=true, wash=0, spares=true, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), f1=v=>Math.round(v*10)/10, u=Math.min(w,h)/1080;
  const sh0=_sbShell(g,w,h,u,{skip: xi=>xi>w*.12 && xi<w*.88}); g.floorY=sh0.FY;
  // бічні стелажі з запасними торпедами (видно хвости)
  g.spares=el(g,'g');
  if(spares) for(const sx of [w*.05, w*.95].map(f1)){ const R=f1(40*u), dir=sx<w/2?1:-1, ex=f1(w*(dir>0?.13:.87));
    for(let j=0;j<3;j++){ const cy=f1(h*.4+j*R*2.4);
      P(g.spares,`M ${sx} ${f1(cy-R)} L ${ex} ${f1(cy-R*.62)} L ${ex} ${f1(cy+R*.62)} L ${sx} ${f1(cy+R)} Z`,'var(--ironM)'); _Ls(g.spares,`M ${sx} ${f1(cy-R*.45)} L ${ex} ${f1(cy-R*.3)}`,'var(--ironL)',.7);
      P(g.spares, rrectD(f1(Math.min(sx,ex)),f1(cy+R*.95),f1(Math.abs(ex-sx)),f1(9*u),3),'var(--ironD)','d');
      P(g.spares, circleD(sx,cy,R),'var(--ironL)'); P(g.spares, circleD(sx,cy,f1(R*.64)),'var(--ironD)','d');
      P(g.spares, ellD(sx,f1(cy-R*.36),f1(R*.16),f1(R*.3)),'var(--ironXD)'); P(g.spares, ellD(sx,f1(cy+R*.36),f1(R*.16),f1(R*.3)),'var(--ironXD)'); F(g.spares, circleD(sx,cy,f1(R*.14)),'var(--ink)'); } }
  // переборка
  const BL=f1(w*.13), BR=f1(w*.87), BT=f1(h*.06), BB=sh0.FY, rr2=f1(h*.26);
  P(g,`M ${BL} ${BB} L ${BL} ${f1(BT+rr2)} Q ${BL} ${BT} ${f1(BL+rr2)} ${BT} L ${f1(BR-rr2)} ${BT} Q ${BR} ${BT} ${BR} ${f1(BT+rr2)} L ${BR} ${BB} Z`,'var(--smoke2)');
  el(g,'path',{d:`M ${f1(BL+14*u)} ${BB} L ${f1(BL+14*u)} ${f1(BT+rr2)} Q ${f1(BL+14*u)} ${f1(BT+14*u)} ${f1(BL+rr2)} ${f1(BT+14*u)} L ${f1(BR-rr2)} ${f1(BT+14*u)} Q ${f1(BR-14*u)} ${f1(BT+14*u)} ${f1(BR-14*u)} ${f1(BT+rr2)} L ${f1(BR-14*u)} ${BB}`, fill:'none'},`stroke:var(--ironL);stroke-width:${f1(10*u)}px`);
  { let d=''; for(let xx=BL+rr2; xx<BR-rr2; xx+=48*u) d+=circleD(f1(xx),f1(BT+26*u),f1(3.4*u))+' '; for(let yy=BT+rr2; yy<BB-20*u; yy+=48*u) d+=circleD(f1(BL+26*u),f1(yy),f1(3.4*u))+' '+circleD(f1(BR-26*u),f1(yy),f1(3.4*u))+' '; F(g,d,'var(--ironM)'); }
  // апарати
  const R=f1(Math.min(w*.066,h*.11)); g.tubeR=R; g.tubeAt=[]; g.hingeAt=[]; g.doors=[]; g.locks=[]; g.tubes=[];
  for(let i=0;i<6;i++){ const c=i%3, r=Math.floor(i/3), cx=f1(w*(.5+(c-1)*.215)), cy=f1(h*(.265+r*.32)); g.tubeAt.push([cx,cy]); g.hingeAt.push(`${f1(cx-R)} ${cy}`);
    P(g, circleD(cx,cy,f1(R*1.2)),'var(--ironD)');
    { let d=''; for(let j=0;j<12;j++){ const a=j/12*Math.PI*2; d+=circleD(f1(cx+Math.cos(a)*R*1.1),f1(cy+Math.sin(a)*R*1.1),f1(3.6*u))+' '; } F(g,d,'var(--ironL)'); }
    P(g, circleD(cx,cy,R),'var(--ink)'); _Ls(g, circleD(cx,cy,f1(R*.8))+' '+circleD(cx,cy,f1(R*.55)),'var(--night2)',.8);
    const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'path',{d:circleD(cx,cy,f1(R-2))});
    g.tubes.push(el(el(g,'g',{'clip-path':`url(#${id})`}),'g',{transform:`translate(${cx} ${cy})`}));
    for(const hy of [-.45,.45]) P(g, rrectD(f1(cx-R*1.24),f1(cy+hy*R-9*u),f1(R*.3),f1(18*u),3),'var(--ironXD)','d');
    const dq=el(g,'g'); g.doors.push(dq);
    P(dq, circleD(cx,cy,f1(R*.98)),'var(--ironL)'); Ld(dq, circleD(cx,cy,f1(R*.78)));
    { let d=''; for(let j=0;j<8;j++){ const a=j/8*Math.PI*2+Math.PI/8; d+=`M ${f1(cx+Math.cos(a)*R*.4)} ${f1(cy+Math.sin(a)*R*.4)} L ${f1(cx+Math.cos(a)*R*.76)} ${f1(cy+Math.sin(a)*R*.76)} `; } _Ls(dq,d,'var(--ironM)',.9); }
    P(dq, rrectD(f1(cx-R*1.02),f1(cy-R*.2),f1(R*.3),f1(R*.4),4),'var(--ironM)','d');
    g.locks.push(_sbWheel(dq,cx,cy,f1(R*.34),'var(--ironD)'));
    if(open.includes(i+1)) dq.setAttribute('transform',`matrix(.14 0 0 1 ${f1((cx-R)*.86)} 0)`);
    TX(g,cx,f1(cy-R*1.2-12*u),String(i+1),f1(30*u),{font:'Golos Text',fill:'var(--ink)'}); }
  // лампа тривоги
  { const lx=f1(w*.6075), ly=f1(h*.075), lr=f1(32*u), lc=f1(ly+lr+6*u); P(g, rrectD(f1(lx-44*u),f1(ly-6*u),f1(88*u),f1(16*u),4),'var(--ironD)');
    P(g, circleD(lx,lc,lr),'var(--accentDk)'); g.lamp=el(g,'g',{},lit?'':'opacity:0');
    el(g.lamp,'path',{d:circleD(lx,lc,f1(150*u)), class:'n'},'fill:var(--accent);opacity:.28'); P(g.lamp, circleD(lx,lc,lr),'var(--accent)'); F(g.lamp, circleD(f1(lx-lr*.3),f1(lc-lr*.3),f1(lr*.3)),'var(--flameLt)');
    Ld(g,`M ${f1(lx-lr)} ${lc} L ${f1(lx+lr)} ${lc} M ${lx} ${f1(lc-lr)} L ${lx} ${f1(lc+lr)}`); }
  // лебідка
  { const ry=f1(h*.035); limb(g,`M ${f1(w*.2)} ${ry} L ${f1(w*.8)} ${ry}`,'var(--ironD)',f1(16*u));
    const wx=f1(w*.395); g.winch=el(g,'g'); P(g.winch, rrectD(f1(wx-26*u),f1(ry-6*u),f1(52*u),f1(30*u),4),'var(--ironM)'); F(g.winch, circleD(f1(wx-14*u),ry,f1(6*u))+' '+circleD(f1(wx+14*u),ry,f1(6*u)),'var(--ironXD)');
    g.hook=el(g.winch,'g'); const hy=f1(h*.2);
    el(g.hook,'path',{d:`M ${wx} ${f1(ry+24*u)} L ${wx} ${hy}`, fill:'none'},`stroke:var(--ironXD);stroke-width:${f1(5*u)}px;stroke-dasharray:${f1(7*u)} ${f1(4*u)}`);
    limb(g.hook,`M ${wx} ${hy} L ${wx} ${f1(hy+14*u)} Q ${f1(wx+16*u)} ${f1(hy+18*u)} ${f1(wx+12*u)} ${f1(hy+32*u)} Q ${f1(wx)} ${f1(hy+42*u)} ${f1(wx-10*u)} ${f1(hy+30*u)}`,'var(--ironM)',f1(6*u)); }
  // ложемент
  g.rackAt=[f1(w/2),f1(sh0.FY-R*.62)];
  g.rack=el(g,'g'); { const rx=g.rackAt[0], ry=g.rackAt[1];
    P(g.rack,`M ${f1(rx-R*1.5)} ${f1(ry-R*.15)} L ${f1(rx-R*1.2)} ${f1(ry-R*.15)} Q ${f1(rx-R*1.1)} ${f1(ry+R*1.02)} ${rx} ${f1(ry+R*1.02)} Q ${f1(rx+R*1.1)} ${f1(ry+R*1.02)} ${f1(rx+R*1.2)} ${f1(ry-R*.15)} L ${f1(rx+R*1.5)} ${f1(ry-R*.15)} L ${f1(rx+R*1.5)} ${f1(sh0.FY+8*u)} L ${f1(rx-R*1.5)} ${f1(sh0.FY+8*u)} Z`,'var(--ironD)');
    F(g.rack, circleD(f1(rx-R*.7),f1(ry+R*.78),f1(8*u))+' '+circleD(f1(rx+R*.7),f1(ry+R*.78),f1(8*u))+' '+circleD(rx,f1(ry+R*1.02-2*u),f1(8*u)),'var(--ironL)'); }
  g.wash=el(g,'g',{},`opacity:${wash}`); F(g.wash, rectD(-10,-10,w+20,h+20),'var(--accent)');
  return g;
}

/* ---- мапа Кариб (Карибська криза) ---- */
// caribbeanMap: Флорида, Куба, Багами, Гаїті, Ямайка, Пуерто-Рико й Атлантика зі шматком Саргасового моря у рамці w × h (типово 480 × 256 — рівно в mapSheet 560×316 при s = 1),
// (0,0) — центр рамки, усе за рамкою обрізано (як europeMap). wide:true — уся Північна Атлантика від Кольського півострова до Кариб (маршрут човнів з Півночі): та сама рамка,
// інший масштаб, СРСР рожевий (g.ussr), Куба теж рожева. Кольори: sea (white), land (land), cuba (blush).
// Групи: g.land (суходіл), g.cuba, g.florida (США; у wide — уся Північна Америка), g.ussr (лише wide), g.sargasso — пляма саргасових водоростей, g.ring — лінія карантину: дуга пунктиром
// 500 морських миль навколо мису Майсі (ring:false — схована, opacity 0), g.washington — стрілка до Вашингтона з краю рамки (dc:true — видно; у wide Вашингтон у кадрі — шпилька).
// g.xy(lon, lat) → [x,y]; g.pt: miami, keywest, havana, banes (схід Куби), maisi, cuba, sargasso, washington (у звичайній мапі — точка на верхньому краї), bermuda (wide),
// kola, murmansk, northcape, faroes, azores (wide). Маршрут — як у europeMap: mapRoute(m.content, 0, 0, s, {d: `M ${c.pt.kola} Q … ${c.pt.sargasso}`}).
function caribbeanMap(parent,x,y,s,o={}){
  const {w=480, h=256, wide=false, sea='var(--white)', land='var(--land)', cuba='var(--blush)', ring=true, dc=false, lw=2.4} = o;
  const g=G(parent,x,y,s,{},lw), [lon0,lat0,kx,ky]=wide?[-28,41,3.43,3.88]:[-74.5,24.1,17,18.6];
  const xy=(lon,lat)=>[+((lon-lon0)*kx).toFixed(1), +((lat0-lat)*ky).toFixed(1)]; g.xy=xy;
  const id='kitClip'+(++_kitClipN), cl=el(g,'clipPath',{id}); el(cl,'rect',{x:-w/2, y:-h/2, width:w, height:h});
  const mx=w/2+14, my=h/2+14, xyc=(lon,lat)=>{ const [px,py]=xy(lon,lat); return [Math.max(-mx,Math.min(mx,px)), Math.max(-my,Math.min(my,py))]; };
  const L=pts=>_geoD(pts.map(([a,b2])=>xyc(a,b2))), Lo=pts=>_geoD(pts.map(([a,b2])=>xy(a,b2)),false);
  const k=wide?.42:1, tiny=(lon,lat,r)=>{ const [px,py]=xy(lon,lat); return ellD(px,py,r*1.4,r); };
  const CUBA=[[-84.95,21.86],[-84.4,22.18],[-83.8,22.6],[-83.3,22.9],[-82.85,23.0],[-82.36,23.14],[-81.9,23.12],[-81.58,23.06],[-81.15,23.15],[-80.6,23.02],[-80.07,22.92],[-79.6,22.63],
    [-79.1,22.4],[-78.4,22.32],[-77.8,21.95],[-77.25,21.62],[-76.7,21.3],[-76.13,21.12],[-75.72,20.97],[-75.3,20.75],[-74.9,20.65],[-74.5,20.35],[-74.13,20.22],[-74.3,20.05],[-74.75,19.97],
    [-75.15,19.92],[-75.82,19.97],[-76.5,19.95],[-77.0,19.88],[-77.32,19.88],[-77.72,19.84],[-77.6,20.15],[-77.2,20.35],[-77.15,20.6],[-77.55,20.72],[-77.99,20.7],[-78.5,21.0],[-78.75,21.55],
    [-79.3,21.62],[-79.98,21.75],[-80.45,22.05],[-80.9,22.05],[-81.15,22.1],[-81.65,22.2],[-82.05,22.4],[-82.1,22.65],[-82.75,22.7],[-83.1,22.45],[-83.4,22.25],[-83.95,22.1],[-84.4,21.82]];
  const JUVENTUD=[[-83.1,21.9],[-82.6,21.9],[-82.55,21.6],[-82.9,21.45],[-83.15,21.55]];
  const HISP=[[-73.42,19.83],[-72.8,19.93],[-72.2,19.78],[-71.6,19.88],[-70.9,19.85],[-70.3,19.67],[-69.9,19.64],[-69.2,19.35],[-68.35,18.6],[-68.9,18.4],[-69.9,18.45],[-70.5,18.2],
    [-71.1,18.25],[-71.4,17.65],[-71.7,17.7],[-72.6,18.17],[-73.4,18.2],[-74.0,18.25],[-74.47,18.45],[-74.0,18.6],[-73.4,18.55],[-72.8,18.45],[-72.35,18.6],[-72.75,19.0],[-72.8,19.4],[-72.95,19.7]];
  const JAM=[[-78.37,18.3],[-77.9,18.52],[-77.2,18.48],[-76.4,18.2],[-76.2,17.92],[-76.8,17.9],[-77.2,17.75],[-77.8,17.9],[-78.3,18.2]];
  const PR=[[-67.27,18.5],[-65.6,18.4],[-65.65,18.0],[-67.2,17.95]];
  const BAHAMAS=[[[-79.0,26.7],[-78.2,26.72],[-77.85,26.62],[-78.3,26.5],[-78.98,26.6]], [[-77.55,27.2],[-77.05,26.9],[-76.95,26.4],[-77.15,25.9],[-77.4,26.1],[-77.25,26.6],[-77.6,26.95]],
    [[-78.3,25.2],[-77.75,25.0],[-77.6,24.6],[-77.7,24.1],[-78.0,23.75],[-78.4,24.2],[-78.4,24.75]], [[-76.75,25.55],[-76.45,25.4],[-76.15,24.95],[-76.25,24.6],[-76.35,24.95],[-76.6,25.3]],
    [[-75.75,24.65],[-75.5,24.35],[-75.35,24.1],[-75.5,24.2],[-75.7,24.5]], [[-75.3,23.65],[-74.85,23.1],[-75.0,23.05],[-75.25,23.4]], [[-74.4,22.8],[-73.8,22.6],[-73.9,22.25],[-74.3,22.4]],
    [[-73.7,21.2],[-73.1,21.15],[-73.0,20.95],[-73.6,20.92]], [[-72.5,21.95],[-71.7,21.85],[-71.8,21.7],[-72.4,21.75]]];
  const DOTS=[[-77.4,25.03,.9],[-76.6,24.4,.8],[-76.2,24.0,.8],[-75.9,23.6,.7],[-74.5,24.05,.8],[-73.0,22.38,.8],[-65.6,18.3,.6]];
  const KEYS=[[-80.45,25.18],[-80.75,24.9],[-81.1,24.72],[-81.45,24.63],[-81.78,24.56]];
  const view=el(g,'g',{'clip-path':`url(#${id})`});
  F(view, rectD(-w/2-4,-h/2-4,w+8,h+8), sea);
  g.sargasso=el(view,'g'); { const [sx,sy]=xy(wide?-55:-64.5, wide?28:25.6), R=wide?46:70;
    el(g.sargasso,'path',{d:ellD(sx,sy,R,R*.62), class:'n'},'fill:var(--leafLt);opacity:.5');
    let d=''; for(let i=0;i<9;i++){ const a=i*2.4, rx=sx+Math.cos(a)*R*.62*((i%3)/3+.3), ry=sy+Math.sin(a)*R*.36*((i%2)/2+.4); d+=`M ${rx.toFixed(1)} ${ry.toFixed(1)} q 3 -3 6 0 q 3 3 6 0 `; }
    el(g.sargasso,'path',{d, fill:'none'},'stroke:var(--leafDk);stroke-width:calc(var(--lw) * .6);stroke-linecap:round'); }
  g.land=el(view,'g'); g.florida=el(g.land,'g'); g.cuba=el(g.land,'g'); g.ussr=el(g.land,'g');
  if(!wide){
    const US=[[-90.5,30.25],[-89.4,30.3],[-88.6,30.36],[-87.6,30.27],[-86.5,30.4],[-85.6,30.1],[-85.38,29.68],[-84.9,29.75],[-84.35,30.05],[-83.9,30.0],[-83.4,29.6],[-83.05,29.15],[-82.8,28.7],
      [-82.75,28.2],[-82.6,27.8],[-82.7,27.5],[-82.55,27.2],[-82.25,26.75],[-81.95,26.45],[-81.8,26.1],[-81.6,25.85],[-81.25,25.6],[-81.1,25.15],[-80.85,25.17],[-80.5,25.25],[-80.38,25.5],
      [-80.2,25.75],[-80.1,26.3],[-80.05,26.9],[-80.2,27.4],[-80.5,28.0],[-80.6,28.4],[-80.75,28.85],[-81.0,29.25],[-81.25,29.8],[-81.42,30.4],[-81.45,30.9],[-81.3,31.5],[-80.9,32.0],[-80,33],[-95,33],[-95,29.8]];
    const MEX=[[-91,21.3],[-90.0,21.2],[-88.5,21.6],[-87.4,21.55],[-86.8,21.4],[-86.9,20.8],[-87.5,20.2],[-87.6,19.5],[-87.8,18.6],[-88.2,17.6],[-88.3,16],[-92,16]];
    P(g.florida, L(US), land);
    P(g.land, L(MEX)+' '+L(HISP)+' '+L(JAM)+' '+L(PR)+' '+BAHAMAS.map(L).join(' '), land);
    F(g.land, DOTS.map(([a,b2,r])=>tiny(a,b2,r*2.2)).join(' ')+' '+KEYS.map(([a,b2])=>tiny(a,b2,1.7)).join(' '),land); el(g.land,'path',{d:DOTS.map(([a,b2,r])=>tiny(a,b2,r*2.2)).join(' ')+' '+KEYS.map(([a,b2])=>tiny(a,b2,1.7)).join(' '), fill:'none', class:'d'});
    P(g.cuba, L(CUBA)+' '+L(JUVENTUD), cuba);
    Ld(g.florida,`M ${xy(-81.9,28.3).join(' ')} q 4 -4 8 0 M ${xy(-81.2,27.1).join(' ')} q 4 -4 8 0`);
  } else {
    const AM=[[-45,0],[-52,5],[-57,6],[-60,8.5],[-61,10],[-62,10.7],[-64,10.6],[-66,10.6],[-68.2,10.5],[-69,11.5],[-70.2,11.6],[-71.2,12.3],[-72.2,11.9],[-74,11.3],[-75.5,10.5],[-76,9.3],
      [-77.4,8.6],[-79.5,9.5],[-81,8.9],[-82.5,9.6],[-83.6,11],[-83.7,12.5],[-83.4,14.5],[-83.2,15],[-84.5,15.9],[-86.5,15.8],[-88.3,15.7],[-88.2,17.5],[-87.6,19.6],[-87.4,21.4],[-86.8,21.5],
      [-88.5,21.5],[-90.4,21.2],[-90.5,19.8],[-91.5,18.5],[-94.5,18.2],[-95.8,18.8],[-96.5,19.8],[-97.3,21.5],[-97.7,22.4],[-97.2,25.9],[-97.4,26.8],[-97.0,28.0],[-95.4,28.9],[-94.3,29.6],
      [-93.3,29.75],[-92.3,29.55],[-91.3,29.3],[-90.3,29.1],[-89.2,29.2],[-89.6,30.15],[-88.6,30.35],[-87.2,30.35],[-86.2,30.4],[-85.4,29.7],[-84.3,30.05],[-83.7,29.95],[-83.0,29.1],
      [-82.7,28.2],[-82.65,27.5],[-82.2,26.8],[-81.8,26.1],[-81.1,25.15],[-80.4,25.2],[-80.15,25.75],[-80.05,26.5],[-80.6,28.4],[-81.2,29.6],[-81.45,30.4],[-81.1,31.85],[-80.6,32.3],
      [-79.2,33.25],[-77.95,33.9],[-76.5,34.7],[-75.5,35.6],[-75.9,36.6],[-75.4,37.9],[-75.1,38.3],[-74.95,38.93],[-74.4,39.4],[-74.0,40.5],[-73.6,40.95],[-72.0,41.1],[-70.6,41.6],[-70.0,41.8],
      [-70.6,42.6],[-70.7,43.1],[-70.0,43.8],[-68.8,44.3],[-67.0,44.8],[-65.7,43.5],[-63.5,44.6],[-61,45.2],[-60,45.9],[-60.4,46.9],[-59.3,47.6],[-57,47.6],[-55.5,46.9],[-54,47],[-53,46.7],
      [-52.6,47.6],[-53,48.5],[-53.6,49.3],[-55.4,49.6],[-55.9,50.6],[-55.8,51.6],[-56.8,52.2],[-56.0,53.6],[-57.5,54.6],[-59.6,55.4],[-61.5,56.5],[-62,57.8],[-63.5,59.5],[-64.6,60.3],
      [-65.3,59.8],[-67.2,58.4],[-68.2,58.8],[-69.3,58.9],[-69.8,60.0],[-70.6,61.0],[-72.0,61.6],[-74,62.2],[-76,62.3],[-77.9,62.4],[-78.1,61],[-77.4,59.5],[-77,58],[-76.6,56.4],[-77.3,55.3],
      [-79,54.6],[-79.5,52.5],[-78.9,51.5],[-80.0,51.3],[-82.3,52.9],[-82.3,55.1],[-85,55.3],[-87.5,56],[-89,56.9],[-92.5,57.2],[-94.2,58.8],[-94.8,60],[-94.2,61.4],[-93.2,62.2],[-91,62.9],
      [-90.5,63.6],[-88,64.2],[-87.2,65.3],[-86,66.3],[-84.9,67.2],[-82.5,66.5],[-81.5,67.5],[-83,69.5],[-85,69.8],[-87.5,68.2],[-89,68.8],[-90.5,69.4],[-92,70.4],[-94,71.9],[-100,72],[-100,0]];
    const STLAW=[[-64.8,47.0],[-64.5,46.2],[-62.5,45.75],[-61.3,46.2],[-60.5,47.0],[-59.5,47.7],[-58.5,48.5],[-57.4,50.4],[-57.0,51.4],[-59.5,50.3],[-63.0,50.2],[-66.5,50.0],[-68.5,49.0],[-66.5,49.1],[-64.6,48.8]];
    const BAFFIN=[[-61.5,66.6],[-62.5,65.2],[-64.4,63.4],[-65.4,62.0],[-66.6,61.9],[-68.4,62.4],[-71,63],[-72.5,64.2],[-75.5,64.4],[-77.7,64.5],[-78.2,65.4],[-73.5,66.5],[-73,67.6],[-75.4,68.3],
      [-76.8,69.3],[-79,70.0],[-81.5,69.8],[-85,70.2],[-87,71],[-89.8,71.8],[-90,73.5],[-85,73.6],[-80,73.6],[-76,72.7],[-72,71.6],[-68.6,70.4],[-67,69.4],[-65,67.8],[-63,67.1]];
    const GREEN=[[-44,59.8],[-48,61],[-50.5,63],[-52.5,65.5],[-53.5,68],[-54.5,70],[-56,72.5],[-58.5,74.5],[-66,76.5],[-70,78],[-20,80],[-18,76],[-19.5,74],[-21.5,72],[-22,70.3],[-26,69],[-32,68],
      [-35.5,66],[-38,65.5],[-40,64],[-41.5,62],[-43,60.5]];
    const ICE=[[-24,65.5],[-22,66.4],[-16,66.5],[-14.5,65.5],[-13.6,65],[-15,64.3],[-18.7,63.4],[-22.7,63.8],[-22,64.5],[-24,64.8]];
    const GB=[[-5.7,50.05],[-3,50.6],[1.4,51.2],[1.75,52.6],[0.3,53.4],[-0.5,54.5],[-1.6,55.6],[-2.1,56.9],[-1.8,57.6],[-3.3,58.6],[-5,58.6],[-5.7,57.5],[-5.6,56.3],[-4.9,55.5],[-5,54.8],[-3.3,54.9],
      [-3.0,53.9],[-3.1,53.3],[-4.6,53.3],[-4.2,52.3],[-5.2,51.8],[-3.3,51.4]];
    const IRL=[[-6,52.2],[-6.1,53.5],[-5.5,54.6],[-7.3,55.3],[-8.3,55.2],[-10,54.2],[-9.9,53.4],[-10.2,51.9],[-9.5,51.5],[-8,51.8]];
    const EUR=[[46,66.4],[46,4],[-20,4],[-13,8.5],[-15,11],[-16.8,13.5],[-17.5,14.7],[-16.5,19.5],[-16.3,22.5],[-14.8,25.5],[-13,27.6],[-9.8,29.5],[-9.6,31.5],[-8.5,33.3],[-6.8,34.2],[-5.9,35.8],
      [-6.3,36.5],[-7.4,37.2],[-8.9,37],[-8.8,38.5],[-9.5,38.8],[-8.9,40.5],[-8.8,42],[-9.3,43],[-8,43.7],[-5.5,43.5],[-1.8,43.4],[-1.3,44.6],[-1.2,46.2],[-2.2,47.1],[-4.5,47.9],[-4.7,48.6],
      [-3,48.8],[-1.6,48.7],[-1.4,49.7],[0.2,49.5],[1.6,50.2],[1.6,50.9],[2.5,51.1],[3.6,51.4],[4.6,52.5],[4.8,53],[5.6,53.4],[6.9,53.4],[8,53.6],[8.6,54.5],[8.1,55.5],[8.1,56.6],[8.4,57.1],
      [9.6,57.6],[10.6,57.7],[10.3,57.2],[10.3,56.3],[9.8,55.5],[10,54.8],[10.9,54],[12.1,54.2],[14.2,53.9],[16.5,54.5],[18.6,54.7],[19.6,54.4],[21.1,55.3],[21,56.8],[21.6,57.5],[22.6,57.75],
      [24.3,57.3],[24.3,57.9],[24.5,58.35],[23.5,58.6],[23.5,59.2],[26,59.6],[28,59.5],[30.2,59.9],[28.7,60.6],[25.5,60.25],[23,59.85],[21.4,60.75],[21.5,62.4],[22.5,63.8],[24.6,64.9],
      [25.4,65.4],[24.1,65.85],[22.2,65.6],[20.9,64.2],[19.2,63.4],[17.4,62.3],[17.1,61],[18.4,60.3],[18.9,59.9],[17.6,58.9],[16.6,57.9],[16.2,56.6],[15.6,56.15],[14.3,55.55],[12.9,55.6],
      [12.6,56.2],[12.3,57.2],[11.9,57.7],[11.2,59],[10.6,59.3],[9.8,59],[8,58.1],[7,58],[6,58.3],[5.3,59.5],[5,61.2],[6,62.5],[8.5,63.5],[10,64.5],[12,66],[15,68],[17,69.3],[20,70],
      [23,70.6],[26,71],[28,71],[30,70],[31,70.3],[33,69.4],[36,69.1],[40,68],[41.2,67.2],[40,66.2],[37,66.3],[34.5,66.6],[33,67],[32.6,66.3],[34.2,65.2],[34.8,64.4],[36.5,64.1],[37.8,64.4],
      [39.5,64.6],[40.6,64.7],[41.6,65.8],[43.5,66.3]];
    const MED=[[-5.5,36],[-2,36.7],[0,38.6],[0.2,39.9],[3.2,41.9],[3,43.2],[4.5,43.4],[6.5,43.1],[8.8,44.4],[10.2,43.9],[11,42.4],[12.5,41.4],[14,40.8],[15.7,40],[15.6,38],[16.6,38.5],[17.1,39],
      [16.6,40.5],[18.5,40.1],[16.9,41.2],[14,42.6],[12.4,44.2],[12.3,45.4],[13.7,45.6],[14.5,45.2],[15.5,44],[17.5,43],[19.4,41.8],[19.5,40.4],[21,38.2],[22.5,36.4],[23.2,38],[22.9,40.5],
      [24,40.8],[26,40.8],[26.4,40.1],[26.8,38.5],[27.5,37],[28.3,36.7],[30.5,36.3],[32.5,36.1],[34,36.4],[36,36.7],[35.8,35.5],[35,33.4],[34.2,31.3],[32.3,31.2],[30,31.4],[28,30.9],[25,31.6],
      [23,32.6],[20.1,32],[19.9,30.6],[18,30.8],[15.5,31.6],[15,32.6],[11.5,33.2],[10,34.3],[11.1,35.5],[10.3,37.1],[9.8,37.3],[8,36.9],[5,36.8],[3,36.8],[1,36.4],[-1.2,35.4],[-2.9,35.2],[-5.3,35.9]];
    const BLACK=[[28,41.6],[28.6,43.4],[29.6,45.2],[30.8,46.5],[32,46.1],[33.5,46],[33.5,44.6],[35,45],[36.5,45.3],[38,46.9],[39.7,47.1],[38.3,44.6],[41.5,41.6],[41,41],[38,40.9],[35,42],[33,42],[31,41.2],[29,41.2]];
    const ISL=[[[8.4,39.0],[9.8,39.2],[9.7,41.1],[8.2,40.9]], [[8.6,41.4],[9.5,41.6],[9.4,43.0],[8.7,42.6]], [[12.4,38.1],[15.6,38.3],[15.1,36.7],[12.6,37.6]], [[23.5,35.3],[26.3,35.2],[24.5,34.9]], [[32.3,35],[34.6,35.6],[33.8,34.6]]];
    P(g.florida, L(AM), land); P(g.land, L(BAFFIN)+' '+L(GREEN)+' '+L(ICE)+' '+L(GB)+' '+L(IRL)+' '+L(HISP)+' '+L(JAM)+' '+L(PR)+' '+BAHAMAS.slice(0,3).map(L).join(' '), land);
    const eur=P(g.land, L(EUR), land);
    const ov=el(g.land,'g'); const cid='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id:cid}),'path',{d:L(EUR)}); ov.setAttribute('clip-path',`url(#${cid})`);
    g.ussr=el(ov,'g'); F(g.ussr, polyD([[19.62,54.45],[19,55],[20,56.5],[21.3,58.2],[21.8,59.1],[23,59.65],[25,59.75],[26.5,59.95],[27.8,60.1],[27.8,60.55],[28.6,61],[29.3,61.3],[30,61.7],[31,62.3],
      [31.5,62.85],[30.6,63.5],[30,64],[29.9,66],[29,69],[30.8,69.8],[31,71],[50,75],[50,41],[41.5,41.5],[40,43.5],[36,45.5],[33,46],[29.7,45.3],[28.2,45.5],[28.2,46.5],[26.6,48.3],[22.9,48.0],
      [22.6,49.1],[24.1,50.8],[23.6,51.5],[23.2,52.2],[23.6,52.7],[23.9,53.2],[23.5,53.95],[22.8,54.36],[21,54.37]].map(([a,b2])=>xyc(a,b2))), o.ussr||'var(--blush)');
    P(g.land, L(MED)+' '+L(BLACK), sea); P(g.land, ISL.map(L).join(' '), land);
    P(g.florida, L(STLAW), sea);
    P(g.land, L(EUR), 'none');
    F(g.land, [[-64.75,32.3],[-28,38.5],[-25.5,37.8],[-31,39.5],[-16,28.3],[-15.5,28],[-7,62]].map(([a,b2])=>tiny(a,b2,1.6)).join(' '), land);
    el(g.land,'path',{d:[[-64.75,32.3],[-28,38.5],[-25.5,37.8],[-31,39.5],[-16,28.3],[-15.5,28],[-7,62]].map(([a,b2])=>tiny(a,b2,1.6)).join(' '), fill:'none', class:'d'});
    P(g.cuba, L(CUBA), cuba);
  }
  Ld(view,`M ${xy(wide?-40:-70,wide?50:28.5).join(' ')} q 5 -4 10 0 q 5 -4 10 0 M ${xy(wide?-30:-62,wide?20:20.2).join(' ')} q 5 -4 10 0 M ${xy(wide?-62:-85,wide?40:25.5).join(' ')} q 5 -4 10 0`);
  // лінія карантину: 500 морських миль (≈ 8,33° широти) навколо мису Майсі
  g.ring=el(view,'g',{},ring?'':'opacity:0');
  { const [cx,cy]=xy(-74.13,20.22), R=+(8.33*ky).toFixed(1), a0=-150*Math.PI/180, a1=64*Math.PI/180, f=v=>v.toFixed(1);
    const d=`M ${f(cx+Math.cos(a0)*R)} ${f(cy+Math.sin(a0)*R)} A ${R} ${R} 0 1 1 ${f(cx+Math.cos(a1)*R)} ${f(cy+Math.sin(a1)*R)}`;
    el(g.ring,'path',{d, fill:'none'},'stroke:var(--accent);stroke-width:calc(var(--lw) * 3.6);opacity:.22;stroke-linecap:round');
    el(g.ring,'path',{d, fill:'none'},'stroke:var(--accent);stroke-width:calc(var(--lw) * 1.2);stroke-dasharray:8 5;stroke-linecap:round'); }
  g.pt={miami:xy(-80.19,25.77), keywest:xy(-81.78,24.55), havana:xy(-82.36,23.13), banes:xy(-75.72,20.96), maisi:xy(-74.13,20.22), cuba:xy(-79.4,21.9),
    sargasso:xy(wide?-55:-64.5, wide?28:25.6), bermuda:xy(-64.75,32.3), kola:xy(33.4,69.2), murmansk:xy(33.08,68.97), northcape:xy(25.8,71.2), faroes:xy(-7,62), azores:xy(-28,38.5)};
  g.washington=el(g,'g',{},dc?'':'opacity:0');
  if(wide){ g.pt.washington=xy(-77.04,38.9); P(g.washington, circleD(g.pt.washington[0],g.pt.washington[1],3.2),'var(--accent)','d'); }
  else { const wx=xy(-77.04,38.9)[0]; g.pt.washington=[wx,+(-h/2+12).toFixed(1)];
    P(g.washington,`M ${wx-7} ${-h/2+22} L ${wx} ${-h/2+8} L ${wx+7} ${-h/2+22} Z`,'var(--accent)','d');
    TX(g.washington,wx+10,-h/2+20,'WASHINGTON',11,{font:'Golos Text',fill:'var(--ink)',anchor:'start',weight:700}); }
  P(g, rectD(-w/2,-h/2,w,h),'none','d');
  return g;
}

/* ====================================================================================================
   Kit 1.9.0 (відео 06 про B-59, друга черга, і шортси 07–09: Арктика й U-2, МіГ-17 і F-102, радіо, зимовий одяг і лижі, Білий дім, хрест і складений прапор,
   шафа справ, ваги, убір окремим предметом, сигнальний ліхтар, авіакомпас, балалайка, кувалда, сталева бочка, двері торпедного апарата).
   Усе нове — окремі функції в кінці файлу. Наявне змінено точково: aircraft знає типи mig17 і f102; hatFn — убори 'ushanka' і 'parka', _outfit — одяг 'parka';
   функції 1.8.0 (їх ще немає в готових сценах) отримали нові опції й групи: submarine (type 'k19', xray, g.star), destroyer (g.bridge, g.deck, g.racks),
   subInterior (section, bench, red, g.red, g.ribs). Без нових опцій усе малюється піксель у піксель як у 1.8.0. Нових кольорів і товщин немає.
   ==================================================================================================== */
_JET.mig17={body:'var(--ironL)', dk:'var(--ironM)', cone:'var(--ironD)', mk:'su'};
_JET.f102 ={body:'var(--smoke2)', dk:'var(--ironL)', cone:'var(--ink)', mk:'us'};
COAT.ushanka='var(--fgA)'; PANTS.ushanka='var(--fgA)'; OUTFIT.ushanka='uniform';      // радянський солдат узимку: кітель, хутряна шапка-вушанка
COAT.parka='var(--ironD)'; PANTS.parka='var(--ironXD)'; OUTFIT.parka='parka';         // капюшон парки накинуто: з хутра видно лише очі
const _f19=v=>Math.round(v*10)/10;

/* ---- полярна мапа: Аляска, Берингова протока, Чукотка, полюс ---- */
// arcticMap: азимутальна проєкція від Північного полюса, меридіан −170° дивиться вниз (Аляска праворуч унизу, Чукотка ліворуч, решта СРСР ліворуч і вгорі ліворуч),
// у рамці w × h (типово 480 × 256 — рівно в mapSheet 560×316 при s = 1; вертикальна мапа шортса — {w: 520, h: 760}), (0,0) — центр рамки, усе за рамкою обрізано.
// Полюс стоїть у (0, poleY) (типово −0,36·h), k — пікселів на градус широти (типово 0,62·h/24,25: Берингова протока на 0,26·h нижче центру); lon0 — меридіан, що дивиться вниз (−170).
// Кольори: sea (water — темніше за суходіл), land (land — Канада, Гренландія), alaska (sun), ussr (blush), ice — плями криги (white). Групи: g.land, g.alaska, g.ussr, g.ice, g.pole (позначка полюса),
// g.border — кордон СРСР — США (лінія 1867 р. від полюса через протоку на південний захід; червоний пунктир, окрема група, як у europeMap).
// g.xy(lon, lat) → [x,y]; g.pt: eielson, fairbanks, galena, kotzebue, nome, barrow, barter, pole, anadyr, pevek, chukotka (центр півострова), dezhnev, wrangel, bering.
// Маршрут — на тих самих (x, y, s), що й мапа: mapRoute(m.content, 0, 0, 1, {d: `M ${a.pt.eielson} Q … ${a.pt.pole}`}).
function arcticMap(parent,x,y,s,o={}){
  const {w=480, h=256, sea='var(--water)', land='var(--land)', alaska='var(--sun)', ussr='var(--blush)', ice='var(--white)', lon0=-170, lw=2.4} = o;
  const k=o.k!=null?o.k:+(h*.62/24.25).toFixed(3), pY=o.poleY!=null?o.poleY:_f19(-h*.36);
  const g=G(parent,x,y,s,{},lw);
  const xy=(lon,lat)=>{ const r=(90-lat)*k, a=(lon-lon0)*Math.PI/180; return [+(r*Math.sin(a)).toFixed(1), +(pY+r*Math.cos(a)).toFixed(1)]; }; g.xy=xy;
  const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'rect',{x:-w/2, y:-h/2, width:w, height:h});
  const mx=w/2+14, my=h/2+14, xyc=(lon,lat)=>{ const [px,py]=xy(lon,lat); return [Math.max(-mx,Math.min(mx,px)), Math.max(-my,Math.min(my,py))]; };
  const L=pts=>_geoD(pts.map(([a,b2])=>xyc(a,b2))), Lo=pts=>_geoD(pts.map(([a,b2])=>xy(a,b2)),false);
  const NA=[[-157.5,58.8],[-161.8,58.6],[-162.3,59.9],[-164.2,60.6],[-165.4,61.1],[-166.1,61.6],[-165.6,62.2],[-164.6,63.1],[-162.3,63.5],[-160.9,63.9],[-161.0,64.5],[-162.8,64.4],
    [-164.0,64.6],[-165.4,64.5],[-166.5,64.7],[-167.5,65.2],[-168.1,65.6],[-167.0,65.9],[-166.2,66.2],[-164.4,66.6],[-163.7,66.1],[-161.9,66.3],[-161.6,66.9],[-162.6,67.0],[-163.8,67.6],
    [-165.5,68.0],[-166.8,68.35],[-166.2,68.9],[-164.2,68.9],[-163.0,69.7],[-161.9,70.3],[-159.7,70.8],[-157.0,71.2],[-156.6,71.4],[-155.5,71.1],[-154.3,70.9],[-152.2,70.85],[-150.5,70.5],
    [-148.3,70.3],[-145.5,70.1],[-143.6,70.1],[-141.0,69.65],[-139.0,69.5],[-136.5,68.9],[-134.5,69.6],[-132.5,69.6],[-130.5,70.1],[-128.0,70.6],[-126.0,69.5],[-124.5,69.4],[-122.5,69.8],
    [-120.0,69.4],[-117.0,68.9],[-115.0,68.0],[-113.5,67.7],[-110.0,67.9],[-108.0,68.2],[-106.0,68.4],[-104.5,68.0],[-101.5,67.8],[-98.5,67.8],[-96.5,68.5],[-95.0,69.0],[-94.0,70.5],
    [-95.5,71.8],[-94.5,72.0],[-93.0,71.0],[-91.5,70.0],[-89.0,68.8],[-86.5,68.5],[-85.5,69.5],[-84.0,69.8],[-82.0,69.3],[-81.3,68.0],[-82.0,66.8],[-85.0,66.5],[-86.5,66.5],[-87.5,65.0],
    [-90.0,64.0],[-92.5,62.5],[-94.0,61.0],[-94.8,59.5],[-93.0,58.7],[-90.0,57.0],[-85.0,55.3],[-82.3,55.1],[-82.3,52.9],[-79.5,51.5],[-79.0,54.6],[-77.0,58.0],[-77.5,62.5],[-73.0,62.2],
    [-70.0,61.0],[-69.5,59.0],[-67.0,58.5],[-65.0,60.3],[-62.0,57.5],[-60.0,55.5],[-57.0,52.0],[-55.5,50.0],[-70,45],[-90,40],[-110,40],[-125,45],[-130,54.5],[-135,57],[-140,59.8],[-145,60.3],[-148,60.5],
    [-150,61.2],[-151.5,59.5],[-154,58.5],[-156.5,57.0],[-159,55.8],[-162.5,55.0],[-160.5,56.0]];
  const ISL=[[[-125.5,71.9],[-123.5,73.6],[-120.5,74.3],[-115.5,73.5],[-117.5,72.0],[-121.0,71.4],[-123.5,71.0]],                       // Банкс
    [[-118.5,71.5],[-117.5,72.8],[-113.0,73.2],[-108.0,73.0],[-104.5,71.0],[-102.0,69.8],[-106.0,69.2],[-110.0,68.8],[-113.5,69.2],[-117.0,69.8],[-119.0,70.7]],   // Вікторія
    [[-101,72.5],[-97.5,74.0],[-96.5,72.5],[-98.5,71.4]], [[-96.5,72.0],[-94.0,74.0],[-90.5,73.8],[-93.0,72.0]],
    [[-117,75.5],[-115,76.5],[-108,76],[-105.5,75.2],[-110,74.8],[-114.5,74.8]], [[-92,74.6],[-91,76.7],[-80,76],[-80,75.0],[-86,74.5]],
    [[-90.5,76.5],[-89,78.6],[-80,80.5],[-72,81.5],[-62,82.6],[-70,83.0],[-80,83.0],[-92,81.0],[-96,79.0],[-92,77.6]], [[-95,78],[-97,80.5],[-90,81.3],[-88,79.5]],
    [[-61.5,66.6],[-64.4,63.4],[-66.6,61.9],[-68.4,62.4],[-71,63],[-75.5,64.4],[-77.7,64.5],[-78.2,65.4],[-73.5,66.5],[-73,67.6],[-75.4,68.3],[-76.8,69.3],[-79,70.0],[-81.5,69.8],
     [-85,70.2],[-87,71],[-89.8,71.8],[-90,73.5],[-85,73.6],[-80,73.6],[-76,72.7],[-72,71.6],[-68.6,70.4],[-67,69.4],[-65,67.8],[-63,67.1]],                              // Баффінова Земля
    [[-44,59.8],[-48,61],[-50.5,63],[-52.5,65.5],[-53.5,68],[-54.5,70],[-56,72.5],[-58.5,74.5],[-66,76.5],[-72,78],[-68,79.5],[-62,81.3],[-50,82.3],[-38,83.5],[-28,83.4],[-20,82.2],
     [-12,81.5],[-17,80],[-19,78],[-19.5,76],[-21.5,72],[-22,70.3],[-26,69],[-32,68],[-35.5,66],[-38,65.5],[-40,64],[-41.5,62],[-43,60.5]],                             // Гренландія
    [[-171.8,63.7],[-170.3,63.75],[-168.7,63.3],[-169.6,63.0],[-171.6,63.3]]];                                                          // о. Святого Лаврентія (США)
  const EUR=[[-169.7,66.1],[-171.8,66.95],[-173.5,67.05],[-175.0,67.4],[-177.0,67.7],[-178.5,68.3],[-179.6,68.9],[178.0,69.4],[175.5,69.8],[172.5,69.9],[170.3,69.7],[169.5,69.0],
    [168.0,69.6],[166.0,69.6],[163.5,69.7],[161.2,69.6],[159.5,70.6],[157.0,71.0],[153.5,70.9],[151.0,71.3],[149.0,72.0],[146.0,72.3],[142.0,72.7],[139.5,72.0],[137.5,71.4],[135.0,71.6],
    [132.5,71.4],[130.0,71.0],[128.0,72.2],[126.5,73.4],[123.5,73.5],[120.0,73.0],[116.0,73.6],[113.5,73.6],[112.0,74.2],[110.0,74.3],[108.5,76.5],[104.3,77.7],[100.0,76.8],[97.0,76.0],
    [94.0,75.9],[89.0,75.5],[86.5,74.5],[86.0,73.7],[82.5,73.0],[81.0,72.3],[80.5,73.5],[76.0,72.8],[73.5,71.5],[72.5,72.8],[69.5,73.0],[68.0,70.6],[66.5,69.5],[60.5,68.8],[57.0,68.5],
    [53.5,68.2],[44.0,66.5],[40,66.2],[33,69.4],[30,70],[25,71],[20,69],[15,66],[20,55],[60,50],[100,50],[135,45],[140.7,53.0],[138.2,56.5],[141.0,58.8],[143.2,59.4],
    [146,59.2],[148.5,59.3],[150.8,59.6],[154.5,59.3],[157.5,61.4],[163.5,62.2],[160.5,59.5],[157.2,57.7],[156.0,55.5],[156.0,53.0],[156.6,51.0],[158.6,52.9],[160,54],[162,56],[163.5,58.0],
    [165,60],[170,60.2],[172.5,61.0],[174.5,61.8],[177.5,62.5],[179.1,62.3],[178.6,63.3],[177.0,64.3],[177.5,64.73],[178.8,64.9],[-179.5,65.4],[-178.0,65.5],[-176.0,65.0],[-174.5,64.7],[-173.2,64.4],
    [-172.2,64.4],[-172.8,65.0],[-171.5,65.5],[-170.5,65.9]];
  const SIB=[[[-177.6,71.15],[-178.6,71.55],[-180,71.55],[178.8,71.4],[179.3,71.0],[-179.4,70.9]],                                   // о. Врангеля
    [[137.5,75.0],[140,75.8],[143,76.0],[148,75.5],[150.5,75.2],[146,74.7],[141,74.0],[138,74.2]], [[96,78.5],[100,79.5],[102,80.5],[105,81.2],[107,80.5],[104,79],[100,78.3]],
    [[52,71],[54,72.5],[56,74.2],[60,75.8],[66,76.8],[68.5,76.6],[62,75.2],[58,73.8],[56,72.2],[55,70.6]], [[142,46],[143.5,49],[144.5,53],[143,54.3],[142.2,52],[142,48.5]]];
  const view=el(g,'g',{'clip-path':`url(#${id})`});
  F(view, rectD(-w/2-4,-h/2-4,w+8,h+8), sea);
  // крига: сталі плями (без рандому — мапа однакова в усіх сценах)
  g.ice=el(view,'g',{},ice?'':'opacity:0');
  { const Q=[[1,.8,1.05,.72,.95,.66],[.9,1.1,.7,1,.8,.95],[1.05,.7,.9,1.1,.75,.85]];
    for(const [lon,lat,r,a,qi] of [[-150,84.5,1.5,20,0],[-112,86.8,1.7,-30,1],[-62,85.4,1.3,40,2],[18,87.4,1.4,10,0],[118,84.8,1.6,-20,1],[168,82.6,1.4,30,2],[-176,79.6,1.2,-10,0],
        [-138,79,1.4,25,1],[-98,81.6,1.2,-15,2],[148,79.6,1.3,15,0],[-160,76.6,1.1,-25,1],[178,77.4,1.1,20,2],[62,82.6,1.4,0,0],[-28,86.4,1.2,-20,1],[88,86.4,1.3,35,2]]){
      const [cx,cy]=xy(lon,lat), pts=[]; for(let i=0;i<6;i++){ const t=i/6*Math.PI*2+a*Math.PI/180, q=Q[qi][i]*r*k; pts.push([+(cx+Math.cos(t)*q*1.5).toFixed(1), +(cy+Math.sin(t)*q).toFixed(1)]); }
      P(g.ice, polyD(pts), ice||'var(--white)', 'd'); } }
  g.land=el(view,'g');
  const naD=L(NA), cid='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id:cid}),'path',{d:naD});
  P(g.land, naD, land);
  g.alaska=el(el(g.land,'g',{'clip-path':`url(#${cid})`}),'g');
  F(g.alaska, polyD([[-141,73],[-141,69.6],[-141,60.3],[-137.5,59],[-135,57.5],[-131,54.5],[-128,50],[-185,50],[-185,73]].map(([a,b2])=>xyc(a,b2))), alaska);
  P(g.land, naD, 'none');
  P(g.land, ISL.map(L).join(' '), land);
  g.ussr=el(view,'g'); P(g.ussr, L(EUR)+' '+SIB.map(L).join(' '), ussr);
  Ld(view,`M ${xy(-172,74).join(' ')} q 5 -4 10 0 q 5 -4 10 0 M ${xy(-150,73.2).join(' ')} q 5 -4 10 0 M ${xy(160,74.5).join(' ')} q 5 -4 10 0 M ${xy(-176,62).join(' ')} q 5 -4 10 0`);   // хвилі
  // кордон: лінія 1867 р. — від полюса меридіаном 168°58′ з. д. між островами Діоміда, далі на південний захід
  g.border=el(view,'g');
  { const B=[[-168.97,90],[-168.97,80],[-168.97,72],[-168.97,68],[-168.97,65.75],[-169.6,65.1],[-171.9,64.05],[-174.5,62.9],[-177.5,61.6],[179,59.9],[174,57.6],[169,55.4],[167,54.4]];
    const bd=`M ${xy(...B[0]).join(' ')} L ${xy(...B[1]).join(' ')} L ${xy(...B[2]).join(' ')} L ${xy(...B[3]).join(' ')} L ${xy(...B[4]).join(' ')} `+Lo(B.slice(4)).replace(/^M [^C]+/,'');
    el(g.border,'path',{d:bd, fill:'none'},'stroke:var(--accent);stroke-width:calc(var(--lw) * 3.6);opacity:.22;stroke-linecap:round;stroke-linejoin:round');
    el(g.border,'path',{d:bd, fill:'none'},'stroke:var(--accent);stroke-width:calc(var(--lw) * 1.2);stroke-dasharray:8 5;stroke-linecap:round;stroke-linejoin:round'); }
  g.pole=el(view,'g'); { const [px,py]=xy(0,90); P(g.pole, circleD(px,py,3.4),'var(--white)','d'); Ld(g.pole,`M ${px-7} ${py} L ${px+7} ${py} M ${px} ${py-7} L ${px} ${py+7}`); }
  g.pt={eielson:xy(-147.1,64.67), fairbanks:xy(-147.7,64.84), galena:xy(-156.93,64.74), kotzebue:xy(-162.6,66.9), nome:xy(-165.4,64.5), barrow:xy(-156.8,71.3), barter:xy(-143.6,70.13),
    pole:xy(0,90), anadyr:xy(177.5,64.73), pevek:xy(170.3,69.7), chukotka:xy(-175.5,66.3), dezhnev:xy(-169.7,66.1), wrangel:xy(-179.5,71.25), bering:xy(-168.97,65.75)};
  P(g, rectD(-w/2,-h/2,w,h),'none','d');
  return g;
}

/* ---- МіГ-17 і F-102 (через aircraft) ---- */
// aircraft({type:'mig17', view:'side'|'top'}): радянський винищувач 1950-х (МіГ-17/19, у задумі шортса — migEarly): круглий повітрозабірник у самому носі, стрілоподібне крило з гребенями,
//   високий стрілоподібний кіль зі стабілізатором на третині висоти, краплеподібний темний ліхтар; сріблясто-сірий ironL, червоні зірки (marks 'su'), без номера; ≈ 380 завдовжки, розмах ≈ 324.
// aircraft({type:'f102', view:'side'|'top'}): Convair F-102 «Delta Dagger»: трикутне крило-«дельта» без горизонтального оперення, високий кіль, темний гострий обтічник радара, бічні
//   забірники за ліхтарем; сірий smoke2, знаки us; ≈ 440 завдовжки (більший за МіГ), розмах ≈ 244.
//   Відсік озброєння (side): g.bay — стулка, що відкидається донизу: T(j.pose, {bay: 1, duration: .25}, at); g.missile — ядерна ракета Falcon (GAR-11) у відсіку: висунути
//   під стулку T(j.missile, {y: j.missileDrop}, at) (сховати — {y: 0}); g.trefoil, g.halo (сяйво знака, opacity 0; glow:true — видно). bay:true — стулки відчинено й ракету висунуто одразу.
// Обидва: (0,0) як у решти aircraft (side — земля під серединою, gear:false — у польоті, висота та сама; top — центр), flame (форсаж), g.flame · g.gear · g.engines · g.canopy · g.marks.
function _jet19(g,b,o,c){
  const {type,view,gear,flame,s,lw,body,dk,cone,noz,mark,fl,wh}=c, f102=type==='f102';
  const sym=a=>polyD([...a, ...a.slice().reverse().map(([px,py])=>[px,-py])]), side=(a,k)=>polyD(a.map(([px,py])=>[px,k*py]));
  g.flame=c.hide(el(b,'g'),flame); g.gear=el(b,'g'); g.engines=el(b,'g'); g.canopy=el(b,'g'); g.marks=el(b,'g');
  const put=(...e)=>{ for(const q of e) b.appendChild(q); };
  g.bay=el(b,'g'); g.missile=el(b,'g'); g.trefoil=el(b,'g'); g.halo=el(b,'g'); g.missileDrop=0;
  if(view==='top'){
    if(f102){
      fl(-220,0,104,9);
      for(const k of [-1,1]){ P(b, side([[86,-26],[-160,-122],[-190,-122],[-196,-24]],k), body); Ld(b,`M -174 ${k*30} L -182 ${k*116} M -120 ${k*34} L -150 ${k*96}`); }
      put(g.engines); P(g.engines, rrectD(-222,-10,12,20,4),noz); Lm(g.engines,'M -215 -6 L -215 6');
      P(b, sym([[224,0],[206,-7],[180,-12],[140,-17],[108,-20],[100,-30],[60,-31],[0,-26],[-60,-24],[-140,-26],[-200,-22],[-214,-16],[-214,0]]), body);
      P(b, sym([[224,0],[206,-7],[192,-9.5],[192,0]]), cone);
      for(const k of [-1,1]) F(b, side([[104,-20],[100,-30],[95,-30],[99,-20]],k),'var(--glass)');
      Ld(b,'M 186 0 L -190 0 M 60 -30 L 60 30');
      P(b, rrectD(-206,-3,120,6,3),dk);
      put(g.canopy); P(g.canopy, ellD(148,0,26,9),'var(--glass)'); F(g.canopy,'M 152 -5.4 L 166 -3.4 L 168 -.8 L 152 -2.2 Z','var(--hXD)');
      put(g.marks); mark(-118,-72,12); mark(-118,72,12);
      _pose(g,'bay',()=>0,()=>{});
      return g;
    }
    fl(-190,0,104,8);
    for(const k of [-1,1]){ P(b, side([[-136,-12],[-180,-66],[-198,-66],[-182,-11]],k), body); }
    for(const k of [-1,1]){ P(b, side([[60,-23],[-74,-162],[-106,-162],[-40,-22]],k), body);
      Ld(b,`M 12 ${k*70} L -62 ${k*70} M -33 ${k*118} L -84 ${k*118} M -60 ${k*30} L -96 ${k*140}`); }
    put(g.engines); P(g.engines, rrectD(-194,-9,10,18,4),noz); Lm(g.engines,'M -188 -5 L -188 5');
    P(b, sym([[192,0],[190,-15],[178,-20],[140,-23],[60,-24],[-40,-22],[-120,-17],[-170,-13],[-186,-11],[-186,0]]), body);
    P(b, ellD(190,0,3.2,13.5),'var(--ironXD)','d'); F(b, ellD(190.6,0,1.6,10.5),'var(--ink)');
    Ld(b,'M 150 0 L -150 0 M 120 -23 L 120 23');
    P(b, rrectD(-186,-3,90,6,3),dk);
    put(g.canopy); P(g.canopy, ellD(80,0,26,9),'var(--glass)'); F(g.canopy,'M 84 -5.4 L 98 -3.4 L 100 -.8 L 84 -2.2 Z','var(--hXD)');
    put(g.marks); mark(-46,-106,12); mark(-46,106,12);
    _pose(g,'bay',()=>0,()=>{});
    return g;
  }
  if(f102){
    if(gear) F(b, ellD(0,0,214,6),'var(--landDk)');
    fl(-220,-74,112,10);
    // ракета Falcon у відсіку: за фюзеляжем, поки не висунута
    put(g.missile); const mw=el(g.missile,'g');
    P(mw,'M -30 -71 L 16 -71 Q 34 -71 40 -66 Q 34 -61 16 -61 L -30 -61 Z','var(--white)');
    P(mw,'M -26 -71 L -38 -81 L -40 -81 L -34 -71 Z','var(--ironL)'); P(mw,'M -26 -61 L -38 -51 L -40 -51 L -34 -61 Z','var(--ironL)');
    F(mw, rectD(6,-70.6,5,9.2),'var(--accent)'); P(mw,'M -30 -71 L 16 -71 Q 34 -71 40 -66 Q 34 -61 16 -61 L -30 -61 Z','none');
    g.missile.appendChild(g.halo); F(g.halo, circleD(-8,-66,11),'var(--sunHalo)'); if(!o.glow) g.halo.setAttribute('style','opacity:0');
    g.missile.appendChild(g.trefoil); _trefoil18(g.trefoil,-8,-66,4.4);
    g.missileDrop=32;
    put(g.gear); if(gear){ wh(166,9,-58); wh(-92,12,-56); }
    put(g.engines); P(g.engines, rrectD(-222,-85,12,22,4),noz); Lm(g.engines,'M -215 -81 L -215 -67');
    P(b,'M -88 -94 L -170 -170 L -190 -170 L -204 -90 Z',dk);
    const hull='M 224 -76 Q 206 -84 182 -88 L 150 -92 L 118 -94 L 60 -95 L -40 -95 Q -120 -94 -196 -90 L -214 -86 L -214 -64 L -150 -58 L -40 -57 L 60 -57 Q 150 -58 190 -66 Q 212 -71 224 -76 Z';
    P(b,hull,body);
    P(b,'M 224 -76 Q 210 -82.5 190 -86.6 L 190 -65.6 Q 210 -70.5 224 -76 Z',cone); Ld(b,'M 224 -76 L 248 -76');
    // відсік озброєння й стулки
    P(b, rectD(-50,-58.2,100,4.6),'var(--ironD)','d');
    g.bayAt='0 -57'; put(g.bay);
    P(g.bay, rectD(-50,-57,100,20),'var(--ironM)'); Ld(g.bay,'M -50 -50 L 50 -50 M -25 -57 L -25 -37 M 25 -57 L 25 -37'); Lm(g.bay,'M -44 -43 L 44 -43');
    let bv=0; const bayPut=()=>{ g.bay.setAttribute('transform',`matrix(1 0 0 ${+bv.toFixed(4)} 0 ${_f19(-57*(1-bv))})`); g.bay.setAttribute('style',bv>0?'':'opacity:0'); };
    _pose(g,'bay',()=>bv,v=>{ bv=Math.max(0,Math.min(1,+v||0)); bayPut(); }); g.pose.bay=o.bay?1:0;
    if(o.bay) g.missile.setAttribute('transform','translate(0 32)');
    put(g.canopy); P(g.canopy,'M 114 -94 Q 126 -111 148 -111 Q 168 -109 180 -89.6 Z','var(--glass)'); Lm(g.canopy,'M 146 -110 L 147 -94'); F(g.canopy,'M 122 -98 L 130 -106 L 137 -106 L 128 -96.6 Z','var(--hXD)');
    Ld(b,'M 186 -88 L 186 -66 M 30 -95 L 30 -57 M -100 -94 L -100 -58 M 50 -76 L -200 -76');
    P(b,'M 106 -88 L 94 -63 L 58 -63 L 58 -88 Z',body); P(b,'M 106 -88 L 94 -63 L 86 -63 L 98 -88 Z','var(--glass)');
    P(b,'M 72 -62 L -150 -43 L -200 -43 L -208 -60 Z',body); Ld(b,'M -126 -47 L -202 -55');
    P(b,'M -82 -94 L -166 -174 L -188 -174 L -206 -90 Z',body); Ld(b,'M -178 -168 L -194 -96');
    put(g.marks); mark(-28,-76,9);
    return g;
  }
  // mig17 side
  if(gear) F(b, ellD(0,0,186,5.5),'var(--landDk)');
  fl(-186,-70,108,8);
  P(b,'M -140 -117 L -180 -126 L -198 -127 L -182 -117 Z',dk);                                                         // дальній стабілізатор
  put(g.gear); if(gear){ wh(150,9,-46); wh(-26,11,-44); }
  put(g.engines); P(g.engines, rrectD(-190,-79,10,18,4),noz); Lm(g.engines,'M -184 -75 L -184 -64');
  P(b,'M 194 -87 Q 164 -98 120 -99 L 40 -100 Q -60 -99 -118 -90 L -178 -79 L -178 -61 Q -140 -52 -90 -45 Q -40 -40 10 -40 L 120 -42 Q 172 -44 194 -50 Z',body);
  F(b,'M 192.6 -51.4 Q 172 -45.6 120 -43.6 L 10 -41.6 Q -40 -41.6 -90 -46.6 Q -136 -53.4 -176.6 -62.4 L -176.6 -57 Q -120 -50 -60 -48 L 120 -50 Q 170 -51.4 192.6 -55 Z',dk);
  P(b,'M 194 -87 Q 164 -98 120 -99 L 40 -100 Q -60 -99 -118 -90 L -178 -79 L -178 -61 Q -140 -52 -90 -45 Q -40 -40 10 -40 L 120 -42 Q 172 -44 194 -50 Z','none');
  P(b, ellD(194,-68.5,5.4,18.6),'var(--ironXD)','d'); F(b, ellD(195.4,-68.5,3,15.4),'var(--ink)');
  put(g.canopy); P(g.canopy,'M 56 -99.4 Q 64 -121 88 -121 Q 108 -120 118 -99 Z','var(--glass)'); Lm(g.canopy,'M 102 -117 L 104 -100'); F(g.canopy,'M 66 -104 L 74 -114 L 82 -114.6 L 72 -103 Z','var(--hXD)');
  Ld(b,'M 132 -97 L 132 -42.6 M -70 -96 L -70 -44 M 40 -78 L -150 -72');
  F(b, ellD(154,-46,4,2)+' '+ellD(136,-44.6,4,2),'var(--ink)');
  P(b,'M -96 -96 L -158 -158 Q -162 -163 -169 -163 L -178 -163 L -184 -80 Z',body); Ld(b,'M -169 -157 L -176 -86');
  P(b,'M 50 -72 L -88 -47 L -134 -41 L -108 -51 L -62 -64 Z',body); Ld(b,'M -4 -63 L -8 -71 M -50 -55 L -53 -63');
  P(b,'M -136 -117 L -178 -107 L -200 -107 L -182 -117 Z',body);
  put(g.marks); mark(-148,-132,9);
  _pose(g,'bay',()=>0,()=>{});
  return g;
}

/* ---- радіоприймач 1960-х ---- */
// radioSet: настільний приймач — металевий ящик із ручкою згори, віконце шкали з рисками й червоною стрілкою настройки, дві ручки, кругла решітка гучномовця праворуч;
// (0,0) — низ посередині (стоїть на столі), ≈ 124 × 92 (з ручкою). Опції: tone — корпус (ironM), lit — шкала світиться (sun), tune = 0..1 — де стрілка, waves — хвилі з гучномовця видно, flip, rot.
// Частини: g.needle — стрілка: T(r.pose, {tune: .8, duration: 1.5}, at) — повзе шкалою (0 — лівий край, 1 — правий) · g.knobs — [ліва, права] ручки (крутити навколо r.knobAt[i])
// · g.dial — віконце шкали, g.glow — світло шкали (opacity) · g.waves — дуги звуку з гучномовця (opacity 0, доки не waves; g.waveArcs — кожна дуга окремо) · g.speaker, g.waveAt = [x,y] — центр гучномовця.
function radioSet(parent,x,y,s,o={}){
  const {tone='var(--ironM)', lit=true, tune=.35, waves=false, flip=false, rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  F(b, ellD(0,1,66,4),'var(--landDk)');
  limb(b,'M -36 -76 L -32 -88 Q -30 -92 -24 -92 L 24 -92 Q 30 -92 32 -88 L 36 -76','var(--ironXD)',4.4);
  for(const fx of [-54,42]) P(b, rrectD(fx,-5,12,5,2),'var(--ironXD)','d');
  P(b, rrectD(-62,-80,124,76,9),tone); Lm(b,'M -54 -74 L 40 -74');
  P(b, rrectD(-55,-72,110,62,6),'var(--ironD)','d');
  g.glow=el(b,'g',{},lit?'':'opacity:0'); el(g.glow,'path',{d:ellD(-14,-55,44,22), class:'n'},'fill:var(--flameLt);opacity:.3');
  g.dial=el(b,'g'); P(g.dial, rrectD(-48,-66,68,24,4), lit?'var(--sun)':'var(--hL)');
  { let d=''; for(let i=0;i<=12;i++){ const tx=_f19(-43+i*4.9); d+=`M ${tx} -64 L ${tx} ${i%3?-60:-57} `; } Ld(g.dial,d); }
  F(g.dial,[-38,-23,-8,7].map(tx=>rectD(tx,-51.5,6,2.4)).join(' '),'var(--ink)');
  g.needle=el(b,'g'); limb(g.needle,'M -43 -64.5 L -43 -44.5','var(--accent)',1.6);
  let tv=0; _pose(g,'tune',()=>tv,v=>{ tv=Math.max(0,Math.min(1,+v||0)); g.needle.setAttribute('transform',`translate(${_f19(tv*58.8)} 0)`); }); g.pose.tune=tune;
  g.knobs=[]; g.knobAt=[];
  for(const kx of [-36,-12]){ const q=el(b,'g'); g.knobs.push(q); g.knobAt.push(`${kx} -26`); P(q, circleD(kx,-26,8.4),'var(--ironXD)'); P(q, circleD(kx,-26,5),'var(--ironM)','d'); limb(q,`M ${kx} -30 L ${kx} -26`,'var(--white)',1); }
  g.speaker=el(b,'g'); P(g.speaker, circleD(34,-41,17),'var(--ironXD)');
  { let d=''; for(const yy of [-51,-46,-41,-36,-31]){ const hw=Math.sqrt(Math.max(0,13.5*13.5-(yy+41)*(yy+41))); d+=`M ${_f19(34-hw)} ${yy} L ${_f19(34+hw)} ${yy} `; } _Ls(g.speaker,d,'var(--ironM)',.7); }
  g.waveAt=[flip?-34:34,-41];
  g.waves=el(b,'g',{},waves?'':'opacity:0'); g.waveArcs=[];
  for(const [r1,a] of [[26,1],[36,.8],[46,.6]]){ const q=el(g.waves,'g'); g.waveArcs.push(q); limb(q,`M ${34+_f19(r1*.5)} ${_f19(-41-r1*.86)} A ${r1} ${r1} 0 0 1 ${34+_f19(r1*.5)} ${_f19(-41+r1*.86)}`,'var(--white)',1.6); }
  return g;
}

/* ---- зимові убори й лижі ---- */
// убори 1.9.0 (викликає hatFn): 'ushanka' — хутряна шапка з вухами (хутро smoke2 / hatTone, верх ironD, червона зірка); 'parka' — капюшон парки накинуто на голову:
// хутряне кільце навколо обличчя, з хутра видно лише очі (одяг parka вдягається сам). Одяг 'parka' з будь-яким іншим убором — та сама парка з відкинутим капюшоном (хутряний комір).
function _hat19(g,type,o){
  if(type==='ushanka'){ const fur=o.hatTone||'var(--smoke2)';
    for(const k of [-1,1]) P(g,`M ${k*15.5} -108 Q ${k*24} -107 ${k*23.5} -94 Q ${k*23} -83.5 ${k*15.5} -82.5 Q ${k*13.5} -95 ${k*15.5} -108 Z`,fur);
    P(g,'M -17 -107 Q -18.5 -129 0 -129.5 Q 18.5 -129 17 -107 Z', o.band||'var(--ironD)'); Ld(g,'M 0 -128.5 L 0 -118');
    P(g,'M -20 -103.5 Q -21.5 -120 0 -121 Q 21.5 -120 20 -103.5 Q 0 -109.5 -20 -103.5 Z',fur);
    Ld(g,'M -14 -116 L -12.5 -112.5 M -6 -118.6 L -5 -115 M 7 -118.4 L 6 -115 M 14.5 -115.6 L 13 -112');
    P(g, polyD(starPts(0,-112,4.6,2)),'var(--accent)','d'); return true; }
  if(type==='parka'){ const coat=o.coat||COAT.parka, fur=o.hatTone||'var(--hM)', f=_f19;
    el(g,'path',{d:'M -25 -84 Q -29 -131 0 -132 Q 29 -131 25 -84 Q 12 -78 0 -78 Q -12 -78 -25 -84 Z '+ellD(0,-98,11.6,8.2), 'fill-rule':'evenodd', fill:coat, class:'e'});
    let outer='M'; for(let i=0;i<=28;i++){ const t=i/28*Math.PI*2, r=i%2?17.4:19.6; outer+=` ${f(Math.cos(t)*r)} ${f(-98.5+Math.sin(t)*r*1.04)}${i===0?' L':''}`; }
    el(g,'path',{d:outer+' Z '+ellD(0,-98,11.6,8.2), 'fill-rule':'evenodd', fill:fur, class:'e'});
    Ld(g,'M -14 -108 L -11.5 -105 M 14 -108 L 11.5 -105 M -15 -88 L -12 -90.5 M 15 -88 L 12 -90.5 M 0 -115.5 L 0 -111.5'); return true; }
  return false;
}
function _fit19(g,fit,coat,o){
  if(fit==='parka'){ const fur='var(--hM)';
    Ld(g,'M 0 -74 L 0 -31 M -11 -60 L -6 -60 M 6 -60 L 11 -60');
    P(g, rrectD(-15,-50,10,9,2),coat,'d'); P(g, rrectD(5,-50,10,9,2),coat,'d');
    P(g,'M -18.4 -36 Q 0 -31.5 18.4 -36 L 19 -29 Q 0 -24.5 -19 -29 Z',fur);
    P(g,'M -17 -80 Q 0 -72 17 -80 Q 19 -87 13 -89 Q 0 -83.5 -13 -89 Q -19 -87 -17 -80 Z',fur); return true; }
  return false;
}
// skis: пара лиж із палицями збоку; (0,0) — середина лиж на верхній поверхні (сюди стає черевик), носки загнуті праворуч, ≈ 150 завдовжки (під фігурку s 1).
// Опції: poles = true — дві палиці поруч (g.poles), rot — поворот навколо (0,0) (−90 — лижі сторч, носками вгору), flip — носки ліворуч, tone — дерево (wood).
// Стати на лижі: skis(p, xФігурки, yФігурки, sФігурки, {poles: false}) — фігурку малювати після лиж. За спиною: skis(p, x + 6·s, y − 70·s, .8·s, {rot: -20}) перед фігуркою.
// Частини: g.skis, g.poles, g.near / g.far — кожна лижа.
function skis(parent,x,y,s,o={}){
  const {poles=true, rot=0, flip=false, tone='var(--wood)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  const ski=(q,dx,dy,t)=>{ P(q,`M ${-76+dx} ${dy} L ${56+dx} ${dy} Q ${72+dx} ${dy} ${80+dx} ${-11+dy} Q ${82+dx} ${-15+dy} ${78+dx} ${-14+dy} Q ${71+dx} ${-5+dy} ${56+dx} ${-5+dy} L ${-74+dx} ${-5+dy} Q ${-77.5+dx} ${-5+dy} ${-77.5+dx} ${-2.5+dy} Q ${-77.5+dx} ${dy} ${-76+dx} ${dy} Z`,t);
    F(q, rectD(-8+dx,-7.4+dy,16,2.6),'var(--ironXD)'); };
  g.poles=el(b,'g',{},poles?'':'opacity:0');
  for(const [dy,dx] of [[-14,-6],[-19,6]]){ limb(g.poles,`M ${-74+dx} ${dy+3.4} L ${64+dx} ${dy-3}`,'var(--ironM)',1.2); limb(g.poles, circleD(-62+dx,dy+2.8,4.6),'var(--ironD)',1);
    P(g.poles, rrectD(56+dx,dy-5.6,12,4.6,2.2),'var(--shoe)','d'); Ld(g.poles,`M ${64+dx} ${dy-1.6} Q ${70+dx} ${dy+6} ${62+dx} ${dy+5}`); }
  g.skis=el(b,'g'); g.far=el(g.skis,'g'); g.near=el(g.skis,'g');
  ski(g.far,7,-3.4,'var(--woodDk)'); ski(g.near,0,5,tone); _Ls(g.near,'M -66 2.5 L 54 2.5','var(--accent)',.9);
  return g;
}

/* ---- Білий дім (північний фасад) ---- */
// whiteHouse: фасад із портиком — 4 колони, трикутний фронтон, двері з напівкруглим вікном, ліхтар над дверима, сходи; два крила з двома рядами вікон, балюстрада на даху,
// прапор FLAG_US на щоглі над дахом. (0,0) — земля посередині, ≈ 872 × 330 (з прапором ≈ 400). Опції: lit — вікна світяться, flag = true, tone — стіни (white).
// Частини: g.windows — світло у вікнах (opacity; lit:true — видно), g.panes — кожне вікно окремо (запалювати по одному), g.lamp — світло ліхтаря (opacity), g.door,
// g.columns, g.flag — прапор (flagPole: g.flag.cloth), g.roofY = −290 — верх балюстради.
function whiteHouse(parent,x,y,s,o={}){
  const {lit=false, flag=true, tone='var(--white)', lw=LWc} = o, k=lw/s;
  const g=G(parent,x,y,s,{},lw);
  g.flag=null; if(flag) g.flag=flagPole(g,0,-262,.42,{stripes:FLAG_US, base:false, h:300, w:130, ch:80, lw:k});
  g.roofY=-290;
  P(g, rectD(-436,-290,872,6),'var(--hL)'); P(g, rectD(-430,-284,860,22),tone);
  { let d=''; for(let bx=-424; bx<=424; bx+=9) d+=`M ${bx} -282 L ${bx} -264 `; Ld(g,d); }
  P(g, rectD(-436,-264,872,12),'var(--hL)');
  P(g, rectD(-430,-252,860,232),tone);
  P(g, rectD(-436,-26,872,26),'var(--hL)'); Ld(g,'M -436 -13 L 436 -13');
  const panes=[];
  const win=(cx,y0,ww,hh,ped)=>{ P(g, rectD(cx-ww/2-4,y0-4,ww+8,hh+8),'var(--hL)','d'); P(g, rectD(cx-ww/2,y0,ww,hh),'var(--glass)');
    Lm(g,`M ${cx} ${y0+2} L ${cx} ${y0+hh-2} M ${cx-ww/2+2} ${_f19(y0+hh*.45)} L ${cx+ww/2-2} ${_f19(y0+hh*.45)}`);
    if(ped==='tri') P(g,`M ${cx-ww/2-8} ${y0-6} L ${cx} ${y0-22} L ${cx+ww/2+8} ${y0-6} Z`,'var(--hL)','d');
    else if(ped==='arc') P(g,`M ${cx-ww/2-8} ${y0-6} Q ${cx} ${y0-26} ${cx+ww/2+8} ${y0-6} Z`,'var(--hL)','d');
    else P(g, rectD(cx-ww/2-7,y0-10,ww+14,5),'var(--hL)','d');
    panes.push(rectD(cx-ww/2+2,y0+2,ww/2-3,_f19(hh*.45-3))+' '+rectD(cx+1,y0+2,ww/2-3,_f19(hh*.45-3))+' '+rectD(cx-ww/2+2,_f19(y0+hh*.45+1.5),ww/2-3,_f19(hh*.55-3.5))+' '+rectD(cx+1,_f19(y0+hh*.45+1.5),ww/2-3,_f19(hh*.55-3.5))); };
  for(const sd of [-1,1]) [178,252,326,400].forEach((wx,i)=>{ win(sd*wx,-232,30,38,'flat'); win(sd*wx,-176,34,78,i%2?'arc':'tri'); });
  // портик
  P(g, rectD(-150,-252,300,226),'var(--wall2)');
  for(const sd of [-1,1]) win(sd*78,-176,34,78,'tri');
  g.windows=el(g,'g',{},lit?'':'opacity:0'); g.panes=panes.map(d=>{ const pn=el(g.windows,'g'); F(pn,d,'var(--flameLt)'); return pn; });
  g.door=el(g,'g'); P(g.door, rectD(-26,-128,52,102),'var(--woodDk)'); Ld(g.door,'M 0 -128 L 0 -26 M -20 -116 L -6 -116 L -6 -80 L -20 -80 Z M 6 -116 L 20 -116 L 20 -80 L 6 -80 Z M -20 -70 L -6 -70 L -6 -36 L -20 -36 Z M 6 -70 L 20 -70 L 20 -36 L 6 -36 Z');
  P(g,'M -30 -130 A 30 30 0 0 1 30 -130 Z','var(--glass)'); Ld(g,'M 0 -130 L 0 -160 M 0 -130 L -21 -151 M 0 -130 L 21 -151'); P(g,'M -36 -130 A 36 36 0 0 1 36 -130','none','d');
  // ліхтар на ланцюгу
  Ld(g,'M 0 -246 L 0 -206'); P(g, rrectD(-11,-206,22,28,4),'var(--ironXD)'); F(g, rectD(-7,-202,14,20),'var(--flameLt)'); P(g,'M -13 -206 L 0 -214 L 13 -206 Z','var(--ironXD)','d');
  g.lamp=el(g,'g',{},lit?'':'opacity:0'); el(g.lamp,'path',{d:circleD(0,-192,38), class:'n'},'fill:var(--flameLt);opacity:.35');
  // сходи
  P(g,'M -176 0 L -156 -26 L 156 -26 L 176 0 Z','var(--hL)'); Ld(g,'M -168 -9 L 168 -9 M -162 -18 L 162 -18');
  // колони, антаблемент, фронтон
  g.columns=el(g,'g');
  for(const cx of [-114,-38,38,114]){ const q=el(g.columns,'g'); P(q, rectD(cx-15,-34,30,8),'var(--hL)','d'); P(q, rectD(cx-11,-236,22,202),tone);
    Ld(q,`M ${cx-4} -232 L ${cx-4} -38 M ${cx+4} -232 L ${cx+4} -38`); P(q, rectD(cx-16,-246,32,10),'var(--hL)','d'); Ld(q, circleD(cx-12,-240,3)+' '+circleD(cx+12,-240,3)); }
  P(g, rectD(-162,-266,324,20),tone); Ld(g,'M -162 -256 L 162 -256');
  P(g,'M -172 -266 L 0 -332 L 172 -266 Z',tone); Ld(g,'M -144 -272 L 0 -324 L 144 -272 Z'); P(g, ellD(0,-290,14,9),'var(--hL)','d');
  return g;
}

/* ---- Air Force Cross і складений прапор ---- */
// airForceCross: бронзовий хрест із орлом у вінку на стрічці (water з білими й червоними смужками біля країв), як medal: (0,0) — верх стрічки, ≈ 46 × 76; loop — довжина стрічки-петлі (0 — без);
// g.ribbon, g.cross, g.glint (opacity 0; glint:true — видно); гойдати весь предмет навколо (0,0). Лягти на прапор: airForceCross(p, xПрапора, yПрапора − 70·s, s).
function airForceCross(parent,x,y,s,o={}){
  const {rot=0, loop=0, glint=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), cy=53, f=_f19;
  g.ribbon=el(g,'g');
  if(loop){ for(const k of [-1,1]) P(g.ribbon,`M ${k*10} 2 L ${f(k*(loop*.42+3))} ${-loop} L ${f(k*(loop*.42-3))} ${-loop} L ${k*3} 2 Z`,'var(--water)'); }
  F(g.ribbon, rectD(-11,0,22,26),'var(--water)');
  F(g.ribbon, rectD(-9,0,2,26)+' '+rectD(7,0,2,26),'var(--paper)'); F(g.ribbon, rectD(-7,0,1.6,26)+' '+rectD(5.4,0,1.6,26),'var(--accent)');
  P(g.ribbon, rectD(-11,0,22,26),'none'); P(g.ribbon, rrectD(-12,-2,24,5,2),'var(--sun)','d');
  P(g, circleD(0,28.6,2.6),'none','d');
  g.cross=el(g,'g');
  const rot2=(pts,a)=>pts.map(([px,py])=>[f(px*Math.cos(a)-py*Math.sin(a)), f(cy+px*Math.sin(a)+py*Math.cos(a))]);
  for(let i=0;i<4;i++){ const a=i*Math.PI/2; P(g.cross, polyD(rot2([[-4.2,-6],[-10,-21],[-6,-23],[0,-20.6],[6,-23],[10,-21],[4.2,-6]],a)),'var(--sun)');
    const ln=rot2([[-2.6,-10],[0,-17],[2.6,-10]],a); Ld(g.cross,`M ${ln[0][0]} ${ln[0][1]} L ${ln[1][0]} ${ln[1][1]} L ${ln[2][0]} ${ln[2][1]}`); }
  P(g.cross, circleD(0,cy,10.4),'var(--sun)'); Ld(g.cross, circleD(0,cy,8.2));
  { let d=''; for(let i=0;i<12;i++){ const a=i/12*Math.PI*2; d+=`M ${f(Math.cos(a)*8.2)} ${f(cy+Math.sin(a)*8.2)} L ${f(Math.cos(a+.25)*9.6)} ${f(cy+Math.sin(a+.25)*9.6)} `; } Ld(g.cross,d); }
  F(g.cross,`M -6.2 ${cy-1.2} Q -3.4 ${cy-4} -1.2 ${cy-2} L 0 ${cy-5.2} L 1.2 ${cy-2} Q 3.4 ${cy-4} 6.2 ${cy-1.2} Q 3.4 ${cy-.4} 1.6 ${cy+1.4} L 2.6 ${cy+5} L 0 ${cy+3.8} L -2.6 ${cy+5} L -1.6 ${cy+1.4} Q -3.4 ${cy-.4} -6.2 ${cy-1.2} Z`,'var(--ink)');
  g.glint=el(g,'g',{},glint?'':'opacity:0'); P(g.glint, polyD(starPts(11,cy-12,8,2,4)),'var(--white)','d');
  return g;
}
// foldedFlag: трикутник складеного прапора США (синє поле glass, білі зірки), (0,0) — середина основи (лежить на столі чи мапі), ≈ 120 × 60; rot — поворот; g.stars.
function foldedFlag(parent,x,y,s,o={}){
  if(o.stripes && o.stripes!==FLAG_US) return _ffold119(parent,x,y,s,o);   // 1.19.0: будь-який FLAG_* (FLAG_SU_NAVY)
  const {rot=0, shadow=true, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  if(shadow) el(g,'path',{d:ellD(2,2,64,4.5), class:'n'},'fill:var(--line);opacity:.18');
  P(g,'M -60 0 L 0 -60 L 60 0 Z','var(--glass)');
  g.stars=el(g,'g'); { let d=''; for(let j=0;j<4;j++){ const yy=-9-j*12.5, hw=60+yy-11; for(let sx=-hw; sx<=hw+.1; sx+=Math.max(1,hw*2/Math.max(1,Math.round(hw/8)))) d+=polyD(starPts(_f19(sx),yy,3.4,1.4))+' '; } F(g.stars,d,'var(--white)'); }
  Ld(g,'M 22 0 L -19 -41'); Lm(g,'M -52 -4 L -6 -50');
  return g;
}

/* ---- шафа справ ---- */
// fileCabinet: металева шафа з шухлядами (вигляд спереду), (0,0) — підлога посередині, w (112) × ≈ drawers·dh + 26 (4 × 52 → ≈ 234). Опції: drawers = 4, labels — написи карток (['A–F', …]),
//   locked — номери шухляд на замку ([4] — нижня; замок padlock висить на вушках), open — відчинені з кадру 0 ([1]), plate — латунна табличка згори ('' — порожня, 'THE WAR FILES' — з написом),
//   tabs — язички тек у відчинених шухлядах (масив на кожну шухляду: [[], ['MIG-25','XB-70']]), tone — корпус (ironM), front — лице шухляд (ironL).
// Частини: g.drawers[i] — шухляда (згори вниз): висунути T(fc.drawers[0].pose, {open: 1, duration: .6}, at) — лице їде вниз і ближче, видно нутро з язичками тек;
//   у кожної: .front, .inside, .content (свої речі в шухляді: (0,0) — середина переднього краю нутра), .glow (тепле світло з шухляди, opacity 0) · g.cards[i] — картки,
//   g.cardAt[i] = [x,y] — центр картки (друкувати свій напис) · g.locks[i] — замок (padlock) або null · g.plate, g.plateAt.
function fileCabinet(parent,x,y,s,o={}){
  const {drawers=4, w=112, dh=52, labels=[], locked=[], open=[], plate=null, tabs=[], tone='var(--ironM)', front='var(--ironL)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), X=w/2, pl=plate!=null?24:0, top=-(drawers*dh+18+pl), f=_f19;
  F(g, ellD(0,1,X+10,4.5),'var(--landDk)');
  P(g, rectD(-X,top,w,-top),tone); Lm(g,`M ${-X+5} ${top+8} L ${-X+5} -10`);
  P(g, rectD(-X-3,top-6,w+6,8),tone);
  P(g, rectD(-X+4,-9,w-8,9),'var(--ironD)','d');
  g.plate=el(g,'g'); g.plateAt=null;
  if(plate!=null){ const py=top+8+pl/2-2; g.plateAt=[0,f(py)]; P(g.plate, rrectD(-X*.66,f(py-8),f(X*1.32),16,3),'var(--sun)'); F(g.plate, circleD(f(-X*.66+5),f(py),1.4)+' '+circleD(f(X*.66-5),f(py),1.4),'var(--hD)');
    if(plate) TX(g.plate,0,f(py+3.6),String(plate),+Math.min(10,X*1.1/(String(plate).length*.62)).toFixed(1),{font:'Golos Text',fill:'var(--ink)',weight:700}); }
  g.drawers=[]; g.cards=[]; g.cardAt=[]; g.locks=[];
  const dw=w-14, H=dh-7;
  for(let i=0;i<drawers;i++){
    const y0=top+8+pl+i*dh, cy=y0+H/2, D=f(H*.5);
    P(g, rectD(-dw/2,y0,dw,H),'var(--night4)');
    const dr=el(g,'g'); g.drawers.push(dr);
    dr.glow=el(dr,'g',{},'opacity:0'); el(dr.glow,'path',{d:ellD(0,y0-4,dw*.62,H*.7), class:'n'},'fill:var(--flameLt);opacity:.5');
    dr.inside=el(dr,'g',{},'opacity:0');
    const ins=el(dr.inside,'path',{d:'M 0 0', fill:'var(--night3)', class:'n'});
    const cid='kitClip'+(++_kitClipN), cp=el(el(g,'clipPath',{id:cid}),'path',{d:'M 0 0'});
    const tabG=el(el(dr.inside,'g',{'clip-path':`url(#${cid})`}),'g');
    const tl=(tabs[i]&&tabs[i].length)?tabs[i]:['','','',''];
    tl.forEach((t,j)=>{ const n=tl.length, tw=Math.min(40,(dw-16)/n), tx=f(-dw/2+8+(j+.5)*(dw-16)/n);
      const th=f(H*.42);
      P(tabG, rectD(f(tx-tw/2),f(-th*.55),f(tw-3),f(th*.55+4)),'var(--board)','d'); P(tabG, rectD(f(tx-tw/2+2),f(-th*.95),f(tw-7),f(th*.42)),'var(--boardLt)','d');
      if(t) TX(tabG,f(tx-2.5),f(-th*.62),String(t),+Math.min(th*.32,(tw-9)/(String(t).length*.6)).toFixed(1),{font:'Golos Text',fill:'var(--ink)',weight:700}); });
    dr.content=el(el(dr.inside,'g',{'clip-path':`url(#${cid})`}),'g');
    dr.front=el(dr,'g');
    P(dr.front, rectD(-dw/2,y0,dw,H),front); Lm(dr.front,`M ${-dw/2+4} ${y0+3} L ${dw/2-4} ${y0+3}`);
    const cyC=f(y0+H*.3); g.cardAt.push([0,cyC]);
    P(dr.front, rrectD(-21,f(cyC-8),42,16,2),'var(--ironD)','d'); const cd=el(dr.front,'g'); g.cards.push(cd); P(cd, rectD(-18,f(cyC-5.5),36,11),'var(--white)','d');
    if(labels[i]) TX(cd,0,f(cyC+3),String(labels[i]),+Math.min(8.5,30/(String(labels[i]).length*.62)).toFixed(1),{font:'Golos Text',fill:'var(--ink)',weight:700});
    const hy=f(y0+H*.62); P(dr.front, rrectD(-16,hy,32,7,3),'var(--ironXD)'); Lm(dr.front,`M -11 ${f(hy+2)} L 11 ${f(hy+2)}`);
    let lk=null; if(locked.includes(i+1)){ P(dr.front, rrectD(-3.4,f(hy+6),6.8,6,2),'var(--ironD)','d'); P(g, rrectD(-3.4,f(y0+H+1),6.8,5,2),'var(--ironD)','d'); lk=padlock(dr.front,0,f(hy+13),.5,{lw:lw/s}); }
    g.locks.push(lk);
    let ov=0; const put=()=>{ const sc=1+.14*ov, ty=f(D*ov+cy*(1-sc)), yf=f(y0*sc+ty);
      dr.front.setAttribute('transform',ov?`matrix(${+sc.toFixed(4)} 0 0 ${+sc.toFixed(4)} 0 ${ty})`:'');
      const pd=`M ${-dw/2} ${y0} L ${dw/2} ${y0} L ${f(dw/2*sc)} ${yf} L ${f(-dw/2*sc)} ${yf} Z`; ins.setAttribute('d',pd); cp.setAttribute('d',pd);
      tabG.setAttribute('transform',`translate(0 ${yf})`); dr.content.setAttribute('transform',`translate(0 ${yf})`);
      dr.inside.setAttribute('style',ov>0?'':'opacity:0'); };
    _pose(dr,'open',()=>ov,v=>{ ov=Math.max(0,Math.min(1,+v||0)); put(); }); dr.pose.open=open.includes(i+1)?1:0;
  }
  return g;
}

/* ---- ваги-коромисло ---- */
// balance: латунні ваги — стійка на підставці, коромисло з покажчиком, дві шальки на ланцюжках; (0,0) — підставка посередині (стоїть на столі), ≈ 270 × 166.
// Опції: tilt — нахил коромисла в градусах (додатний — права шалька нижче), tone — шальки й підставка (sun), dk — стійка й коромисло (hD).
// Частини: g.beam — коромисло; g.panL / g.panR — шальки (висять рівно за кінцями коромисла); g.trayL / g.trayR — групи на шальках ((0,0) — середина краю шальки: ставити вантаж,
// він їде з шалькою) · нахил: T(b.pose, {tilt: -12, duration: .6, ease: 'sine.inOut'}, at) — ліва нижче; {tilt: 0} — рівновага.
function balance(parent,x,y,s,o={}){
  const {tilt=0, tone='var(--sun)', dk='var(--hD)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), PY=-150, L=96, f=_f19;
  F(g, ellD(0,1,52,4),'var(--landDk)');
  P(g, rrectD(-44,-12,88,12,5),dk); P(g, rrectD(-28,-21,56,10,4),tone);
  P(g, rectD(-5,PY,10,PY*-1-21),dk); Lm(g,'M -2 -140 L -2 -26');
  P(g,'M -18 -104 Q 0 -110 18 -104 L 16 -98 Q 0 -103 -16 -98 Z',tone,'d'); Ld(g,'M -9 -106.5 L -8.5 -101 M 0 -107.6 L 0 -102 M 9 -106.5 L 8.5 -101');
  limb(g,`M 0 ${PY-6} L 0 ${PY-14}`,dk,2.4); P(g, circleD(0,PY-18,5),tone,'d');
  g.beam=el(g,'g'); limb(g.beam,`M 0 ${PY} L 0 ${PY+46}`,'var(--accent)',1.6);
  limb(g.beam,`M ${-L} ${PY} L ${L} ${PY}`,dk,5); P(g.beam, circleD(-L,PY,4.2),tone,'d'); P(g.beam, circleD(L,PY,4.2),tone,'d');
  P(g.beam, circleD(0,PY,6.4),tone); F(g.beam, circleD(0,PY,2.2),'var(--ink)');
  const pan=()=>{ const q=el(g,'g'); Ld(q,'M 0 0 L -30 62 M 0 0 L 30 62 M 0 0 L 0 62'); P(q,'M -38 62 Q 0 86 38 62 Z',tone); Lm(q,'M -24 67 Q 0 74 20 67'); P(q, circleD(0,0,2.8),dk,'d');
    q.tray=el(q,'g',{transform:'translate(0 62)'}); return q; };
  g.panL=pan(); g.panR=pan(); g.trayL=g.panL.tray; g.trayR=g.panR.tray;
  let tv=0; const put=()=>{ const a=tv*Math.PI/180, c=Math.cos(a), sn=Math.sin(a);
    g.beam.setAttribute('transform',tv?`rotate(${f(tv)} 0 ${PY})`:'');
    g.panL.setAttribute('transform',`translate(${f(-L*c)} ${f(PY-L*sn)})`); g.panR.setAttribute('transform',`translate(${f(L*c)} ${f(PY+L*sn)})`); };
  _pose(g,'tilt',()=>tv,v=>{ tv=Math.max(-30,Math.min(30,+v||0)); put(); }); g.pose.tilt=tilt;
  return g;
}

/* ---- убір окремим предметом ---- */
// hatProp: убір фігурки як річ — лежить на столі чи висить на гачку (безкозирки на гачках у казармі, кашкет Архипова на столі). type — будь-який убір фігурок
// ('beskozyrka' | 'peaked' | 'sailor' | 'ushanka' | 'cap' | 'pilot' | 'police' | 'fedora' | 'kepi' | 'marine' …), розмір — як на фігурці s 1 (безкозирка ≈ 40 × 16 + стрічки).
// view 'side' — збоку, (0,0) — низ убору посередині; 'top' — згори (стіл, вид згори), (0,0) — центр. hook:true — висить на стінному гачку: (0,0) — гачок на стіні, убір під ним (лише side).
// ribbons — стрічки безкозирки: 'down' (висять; типово на гачку) | 'table' (лежать праворуч; типово на столі). hatTone, band — як у фігурок; rot.
// Частини: g.hat, g.ribbons (гойдати: T(h.ribbons, {rotation: 6, svgOrigin: h.ribbonAt}, at)), g.hook.
function hatProp(parent,x,y,s,o={}){
  const {type='beskozyrka', view='side', hook=false, rot=0, lw=LWc} = o, rib=o.ribbons||(hook?'down':'table');
  const g=G(parent,x,y,s,{},lw,rot);
  g.hook=el(g,'g'); g.ribbons=el(g,'g'); g.hat=el(g,'g'); g.ribbonAt=null;
  const t=o.hatTone||'var(--white)';
  if(view==='top'){
    if(type==='beskozyrka'){ g.ribbonAt='0 -16';
      for(const dx of [-4,4]) P(g.ribbons,`M ${dx-2.2} -14 L ${dx*1.6-2.6} -44 L ${dx*1.6} -40.6 L ${dx*1.6+2.6} -44 L ${dx+2.2} -14 Z`,'var(--ink)');
      F(g.ribbons, rectD(-9.4,-41,3.2,2.6)+' '+rectD(4.4,-41,3.2,2.6),'var(--sun)');
      P(g.hat, circleD(0,0,20),t); Ld(g.hat, circleD(0,0,14.5));
      P(g.hat,'M -18.4 7.8 Q 0 27 18.4 7.8 Q 0 22.4 -18.4 7.8 Z','var(--ink)');
      P(g.hat, ellD(0,17.2,3.4,2.4),'var(--sun)','d'); F(g.hat, polyD(starPts(0,17.2,2.2,.9)),'var(--accent)'); return g; }
    if(type==='peaked'){ const tt=o.hatTone||'var(--fgA)';
      P(g.hat,'M -15 11 Q 0 32 15 11 Z','var(--shoe)'); P(g.hat, circleD(0,0,19.5),tt); Ld(g.hat, circleD(0,0,14));
      P(g.hat, circleD(0,15.4,3.4),'var(--hL)','d'); F(g.hat, circleD(0,15.4,1.4),'var(--accent)'); return g; }
    if(type==='ushanka'){ P(g.hat, circleD(0,0,20), o.hatTone||'var(--smoke2)'); P(g.hat, circleD(0,-1,13), o.band||'var(--ironD)'); Ld(g.hat,'M 0 -13 L 0 11');
      P(g.hat, polyD(starPts(0,15.6,3.6,1.6)),'var(--accent)','d'); return g; }
    if(type==='sailor'){ P(g.hat, circleD(0,0,18.5),t); Ld(g.hat, circleD(0,0,13)+' '+circleD(0,0,9)); return g; }
    P(g.hat, circleD(0,0,18.5), o.hatTone||'var(--hM)'); Ld(g.hat, circleD(0,0,13)); return g;
  }
  let hat=g.hat;
  if(hook){ P(g.hook, rrectD(-5,-7,10,14,3),'var(--ironD)','d'); limb(g.hook,'M 0 0 L 0 16 Q 0 21 4.4 20.6 Q 8 20 8 16','var(--ironM)',2.2);
    hat=el(g.hat,'g',{transform:'translate(0 32)'}); }
  if(type==='pith'){ _pith112(g,hat,o); return g; }   // 1.12.0: в'єтнамський пробковий шолом (buried, leaf)
  if(type==='beskozyrka'){
    const rb=el(hat,'g'); g.ribbons=rb;
    if(rib==='down'){ g.ribbonAt=hook?'14 30':'14 -2';
      for(const [x0,x1] of [[11.5,16.5],[16,21]]) P(rb,`M ${x0} -3 L ${x0+1} 24 L ${x0+3.2} 21.4 L ${x1+.6} 25 L ${x1} -3 Z`,'var(--ink)');
      F(rb, rectD(12.6,17,3,2.4)+' '+rectD(17.4,16,3,2.4),'var(--sun)'); }
    else if(rib==='table'){ g.ribbonAt='14 -2';
      for(const [y0,y1] of [[-3.4,-.2],[-1.6,1.4]]) P(rb,`M 13 ${y0} Q 24 ${y0+1} 40 ${y0+2.4} L 37.6 ${y1+1.4} L 41 ${y1+2.6} Q 24 ${y1+1.6} 13 ${y1} Z`,'var(--ink)');
      F(rb, rectD(33,-1.2,3,2.2),'var(--sun)'); }
    P(hat,'M -14.5 0 L -18.5 -11 Q 0 -15.5 18.5 -11 L 14.5 0 Z',t); P(hat, ellD(0,-11.6,19.6,3.6),t);
    P(hat,'M -15.4 -7.5 L 15.4 -7.5 L 14.6 .4 Q 0 2.6 -14.6 .4 Z','var(--ink)');
    F(hat,[-10,-6,-2,2,6,10].map(bx=>rectD(bx-1.3,-4.4,2.6,1.6)).join(' '),'var(--sun)');
    P(hat, ellD(0,-10.4,3.6,2.8),'var(--sun)','d'); F(hat, polyD(starPts(0,-10.4,2.4,1)),'var(--accent)');
    return g; }
  const OFF={peaked:103.6, sailor:108, ushanka:83, cap:102, pilot:88, police:104, fedora:106, kepi:104, soldier:104, marine:102, shako:103, top:108, bicorne:105, brim:105, pressure:77};
  const q=el(hat,'g',{transform:`translate(0 ${OFF[type]!=null?OFF[type]:105})`});
  hatFn(q, type, type==='brim'&&o.hatTone ? {...o, brimTone:o.hatTone} : o);
  return g;
}

/* ---- сигнальний ліхтар ---- */
// signalLamp: ручний сигнальний ліхтар із жалюзі (сигнальник на містку): корпус-циліндр, кругле скло спереду з горизонтальними планками жалюзі, пістолетне руків'я з гачком,
// прицільна трубка згори; скло дивиться праворуч; (0,0) — долоня на руків'ї, ≈ 84 × 72 (під фігурку s 1 — у руку s ≈ .45: signalLamp(fig.hand, 0, 0, .45, {lw: LWc / sФігурки})).
// Опції: open = 0..1 — жалюзі відкрито (світло), beam = true — промінь праворуч разом зі світлом, flip, rot, tone (ironD).
// Частини: g.slats — планки, g.light — світло скла, g.beam — промінь, g.beamAt — початок променя. Спалах: T(l.pose, {open: 1, duration: .06}, at), потім T(l.pose, {open: 0, duration: .06}, at + .3).
function signalLamp(parent,x,y,s,o={}){
  const {open=0, beam=true, flip=false, rot=0, tone='var(--ironD)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, f=_f19;
  g.beamAt='38 -30'; g.beam=el(b,'g'); el(g.beam,'path',{d:'M 38 -44 L 280 -86 L 280 26 L 38 -16 Z', class:'n'},'fill:var(--flameLt);opacity:.42');
  P(b,'M -9 -14 L -5 10 Q -4 15 2 15 L 5 15 Q 10 14 9 9 L 6 -14 Z','var(--ironXD)'); limb(b,'M 10 -12 Q 15 -6 11 -1','var(--ironXD)',1.6);
  P(b, rrectD(-26,-47,56,32,8),tone); Lm(b,'M -18 -42 L 18 -42');
  P(b, ellD(-25,-31,4.4,15),'var(--ironXD)','d');
  P(b, rrectD(-16,-57,28,8,3),'var(--ironXD)','d'); limb(b,'M -6 -49 L -6 -47 M 6 -49 L 6 -47','var(--ironXD)',1.6);
  P(b, circleD(38,-30,20),'var(--ironM)'); P(b, circleD(38,-30,15),'var(--glass)');
  g.light=el(b,'g'); F(g.light, circleD(38,-30,15),'var(--flameLt)'); F(g.light, circleD(38,-30,7),'var(--white)');
  const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'path',{d:circleD(38,-30,15)});
  const sh=el(b,'g',{'clip-path':`url(#${id})`}); g.slats=[];
  for(let i=0;i<4;i++){ const cy=f(-40.5+i*7), q=el(sh,'g'); g.slats.push(q); P(q, rectD(20,f(cy-3.6),36,7.2),'var(--ironXD)','d'); Lm(q,`M 26 ${f(cy-1.6)} L 50 ${f(cy-1.6)}`); q._cy=cy; }
  Ld(b, circleD(38,-30,15));
  let ov=0; const put=()=>{ const k=+(1-.86*ov).toFixed(3);
    g.slats.forEach(q=>q.setAttribute('transform',ov?`matrix(1 0 0 ${k} 0 ${f(q._cy*(1-k))})`:''));
    g.light.setAttribute('style',`opacity:${+ov.toFixed(3)}`); g.beam.setAttribute('style',`opacity:${beam?+ov.toFixed(3):0}`); };
  _pose(g,'open',()=>ov,v=>{ ov=Math.max(0,Math.min(1,+v||0)); put(); }); g.pose.open=open;
  return g;
}

/* ---- двері торпедного апарата ---- */
// torpedoTube: двері торпедного апарата в переборці, вигляд спереду (той самий малюнок, що в torpedoRoom, але крупно й окремо): (0,0) — центр отвору, отвір R 120 (Ø з фланцем ≈ 290),
// завіса ліворуч, колесо-замок у центрі дверей, праворуч — важіль пуску з червоною кулькою. Переборку навколо малює сцена. Опції: open — двері відчинено (scaleX .14 на завісі),
// handle = true — важіль, lever — його кут у градусах (0 — угорі; 70 — опущено), lw = 3.
// Частини: g.door (відчинити: T(tt.door, {scaleX: .14, svgOrigin: tt.hingeAt}, at); зачинити — {scaleX: 1}) · g.wheel — колесо-замок (крутити навколо svgOrigin '0 0' — у дверях)
//   · g.bore — група в отворі за дверима, обрізана по колу ((0,0) — центр): torpedo(tt.bore, 0, 0, k, {view:'front', nuclear: true, lw: LWc / s}), k = tt.boreR / 18 · .9
//   · g.handle — важіль (опустити: T(tt.handle, {rotation: 70, svgOrigin: tt.handleAt}, at)) · g.ball, g.ballGlow — червона кулька й її сяйво (opacity 0) · g.handleXY() → [x,y] кульки в координатах шару.
function torpedoTube(parent,x,y,s,o={}){
  const {open=false, handle=true, lever=0, lw=3} = o, R=120, f=_f19;
  const g=G(parent,x,y,s,{},lw);
  g.boreR=R; g.hingeAt=`${-R} 0`;
  P(g, circleD(0,0,f(R*1.2)),'var(--ironD)');
  { let d=''; for(let j=0;j<12;j++){ const a=j/12*Math.PI*2; d+=circleD(f(Math.cos(a)*R*1.1),f(Math.sin(a)*R*1.1),5.2)+' '; } P(g,d,'var(--ironL)','d'); }
  P(g, circleD(0,0,R),'var(--ink)'); _Ls(g, circleD(0,0,f(R*.8))+' '+circleD(0,0,f(R*.55)),'var(--night2)',.8);
  const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'path',{d:circleD(0,0,R-2)});
  g.bore=el(el(g,'g',{'clip-path':`url(#${id})`}),'g');
  for(const hy of [-.45,.45]) P(g, rrectD(f(-R*1.24),f(hy*R-13),f(R*.3),26,5),'var(--ironXD)','d');
  g.door=el(g,'g');
  P(g.door, circleD(0,0,f(R*.98)),'var(--ironL)'); Ld(g.door, circleD(0,0,f(R*.78)));
  { let d=''; for(let j=0;j<8;j++){ const a=j/8*Math.PI*2+Math.PI/8; d+=`M ${f(Math.cos(a)*R*.4)} ${f(Math.sin(a)*R*.4)} L ${f(Math.cos(a)*R*.76)} ${f(Math.sin(a)*R*.76)} `; } _Ls(g.door,d,'var(--ironM)',.9); }
  Lm(g.door,`M ${f(-R*.62)} ${f(-R*.5)} A ${f(R*.8)} ${f(R*.8)} 0 0 1 ${f(-R*.1)} ${f(-R*.79)}`);
  P(g.door, rrectD(f(-R*1.02),f(-R*.2),f(R*.3),f(R*.4),6),'var(--ironM)','d');
  g.wheel=_sbWheel(g.door,0,0,f(R*.34),'var(--ironD)');
  if(open) g.door.setAttribute('transform',`matrix(.14 0 0 1 ${f(-R*.86)} 0)`);
  g.handle=el(g,'g',{},handle?'':'opacity:0'); const hx=f(R*1.52), hy=f(R*.36); g.handleAt=`${hx} ${hy}`;
  P(g, rrectD(f(hx-16),f(hy-16),32,32,6),'var(--ironXD)','d');
  limb(g.handle,`M ${hx} ${hy} L ${f(hx+14)} ${f(hy-R*.92)}`,'var(--ironD)',8);
  const bg=el(g.handle,'g',{transform:`translate(${f(hx+14)} ${f(hy-R*.92)})`}); g.ball=bg;
  g.ballGlow=el(bg,'g',{},'opacity:0'); el(g.ballGlow,'path',{d:circleD(0,0,34), class:'n'},'fill:var(--accent);opacity:.3');
  P(bg, circleD(0,0,13),'var(--accent)'); F(bg, circleD(-4,-4,4),'var(--flameLt)');
  P(g, circleD(hx,hy,7),'var(--ironM)','d');
  if(lever) g.handle.setAttribute('transform',`rotate(${lever} ${hx} ${hy})`);
  g.handleXY=()=>{ const a=g.parentNode&&g.parentNode.getCTM&&g.parentNode.getCTM(), b=bg.getCTM(); if(!a||!b) return [0,0]; const m=a.inverse().multiply(b); return [+m.e.toFixed(2),+m.f.toFixed(2)]; };
  return g;
}

/* ---- сталева бочка ---- */
// steelDrum: велика сталева бочка стоячи (метафора «човен — бочка, яку б'ють кувалдою»): циліндр ironM із двома обручами-ребрами, кришка-еліпс із пробкою;
// (0,0) — підлога посередині, ≈ 152 × 216. Опції: window — прямокутний виріз-розріз у боці (видно нутро), tone (ironM).
// Частини: g.window — виріз (opacity 0, доки не window), g.content — група у вирізі, обрізана по ньому ((0,0) — низ вирізу посередині; фігурки s ≈ .7), g.dents — 4 вм'ятини
// (кожна opacity 0, показувати по одній), g.rings — кола «дзвону» (opacity 0; g.ringList — кожне коло, розходяться scale від svgOrigin g.ringAt), g.body, g.lid.
function steelDrum(parent,x,y,s,o={}){
  const {window:win=false, tone='var(--ironM)', lw=LWc} = o, X=75, TY=-200;
  const g=G(parent,x,y,s,{},lw);
  g.rings=el(g,'g',{},'opacity:0'); g.ringList=[]; g.ringAt='0 -100';
  for(const [rx,ry] of [[100,128],[124,156],[148,184]]){ const q=el(g.rings,'g'); g.ringList.push(q); limb(q, ellD(0,-100,rx,ry),'var(--hL)',2.4); }
  F(g, ellD(0,2,X+12,9),'var(--landDk)');
  g.body=el(g,'g');
  P(g.body,`M ${-X} ${TY} L ${-X} 0 A ${X} 13 0 0 0 ${X} 0 L ${X} ${TY} Z`,tone);
  F(g.body,`M ${-X+1.2} ${TY} L ${-X+1.2} 0 Q ${-X+6} 7 ${-X+18} 10 L ${-X+18} ${TY} Z`,'var(--ironD)');
  Lm(g.body,`M -40 ${TY+22} L -40 -16 M -32 ${TY+22} L -32 -60`);
  for(const hy of [-150,-50]){ P(g.body,`M ${-X-1.5} ${hy-5} A ${X+1.5} 13 0 0 0 ${X+1.5} ${hy-5} L ${X+1.5} ${hy+3} A ${X+1.5} 13 0 0 1 ${-X-1.5} ${hy+3} Z`,'var(--ironL)'); Ld(g.body,`M ${-X} ${hy-1} A ${X} 13 0 0 0 ${X} ${hy-1}`); }
  g.lid=el(g,'g'); P(g.lid, ellD(0,TY,X,15),'var(--ironL)'); Ld(g.lid, ellD(0,TY,X-9,11));
  P(g.lid, ellD(36,TY-1,9,3.6),'var(--ironD)','d'); P(g.lid, ellD(36,TY-2.4,5,1.8),'var(--ironM)','d'); P(g.lid, ellD(-38,TY,5,2.2),'var(--ironD)','d');
  g.window=el(g,'g',{},win?'':'opacity:0');
  P(g.window, rectD(-48,-142,96,84),'var(--ironL)'); P(g.window, rectD(-42,-136,84,74),'var(--night3)');
  F(g.window,'M -42 -62 L -42 -74 Q 0 -60 42 -74 L 42 -62 Z','var(--ironD)'); Lm(g.window,'M -36 -130 L -36 -78');
  const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'rect',{x:-42, y:-136, width:84, height:74});
  g.content=el(el(g.window,'g',{'clip-path':`url(#${id})`}),'g',{transform:'translate(0 -66)'});
  g.dents=[];
  for(const [dx,dy] of [[-44,-178],[40,-104],[-26,-30],[48,-176]]){ const q=el(g,'g',{},'opacity:0'); g.dents.push(q);
    F(q,`M ${dx-11} ${dy} Q ${dx} ${dy+9} ${dx+11} ${dy} Q ${dx} ${dy+3.5} ${dx-11} ${dy} Z`,'var(--ironXD)');
    Lm(q,`M ${dx-9} ${dy-3} Q ${dx} ${dy-8} ${dx+9} ${dy-3}`); Ld(q,`M ${dx-12} ${dy-.5} Q ${dx} ${dy-6} ${dx+12} ${dy-.5}`); }
  return g;
}

/* ---- кувалда ---- */
// sledgehammer: кувалда — довге дерев'яне руків'я з гумовим кінцем і важка прямокутна голова з фасками; (0,0) — кінець руків'я (крутити навколо нього), голова вгорі, ≈ 56 × 106.
// Опції: rot, flip, tone (голова ironD). У руку: sledgehammer(fig.hand, 0, 8, .7, {rot: …, lw: LWc / sФігурки}). Частини: g.head, g.handle.
function sledgehammer(parent,x,y,s,o={}){
  const {rot=0, flip=false, tone='var(--ironD)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  g.handle=el(b,'g'); limb(g.handle,'M 0 0 L 0 -88','var(--woodLt)',6); P(g.handle, rrectD(-4.4,-14,8.8,15,3.6),'var(--shoe)','d'); _Ls(g.handle,'M -1.4 -20 L -1.4 -82','var(--white)',.5);
  g.head=el(b,'g'); P(g.head, rrectD(-28,-102,6,18,2),'var(--ironM)','d'); P(g.head, rrectD(22,-102,6,18,2),'var(--ironM)','d');
  P(g.head, rrectD(-23,-106,46,26,3),tone); Lm(g.head,'M -17 -102 L 17 -102'); Ld(g.head,'M -23 -98 L 23 -98 M -23 -88 L 23 -88');
  P(g.head, rrectD(-3.6,-108,7.2,4,1.4),'var(--woodDk)','d');
  return g;
}

/* ---- балалайка ---- */
// balalaika: трикутний корпус woodLt із круглим резонаторним отвором, довгий гриф woodDk із ладами, голівка з трьома кілочками, три струни; (0,0) — низ корпусу посередині, ≈ 68 × 144
// (фігурці в руки — s ≈ .4). Опції: rot (нахил навколо (0,0)), tone. Частини: g.strings (тремтіти: T(b.strings, {x: 1, duration: .05, repeat: 5, yoyo: true}, at)), g.body, g.neck.
function balalaika(parent,x,y,s,o={}){
  const {rot=0, tone='var(--woodLt)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  g.neck=el(g,'g'); P(g.neck, rectD(-3.8,-122,7.6,72),'var(--woodDk)');
  Ld(g.neck,[-64,-72,-79,-86,-92,-98,-103,-108,-113].map(fy=>`M -3.8 ${fy} L 3.8 ${fy}`).join(' '));
  P(g.neck,'M -5.6 -121 L -7 -141 Q 0 -146 7 -141 L 5.6 -121 Z','var(--woodDk)');
  for(const [px,py] of [[-1,-127],[1,-132],[-1,-137]]){ limb(g.neck,`M ${px*5} ${py} L ${px*11} ${py}`,'var(--ironL)',1.6); P(g.neck, circleD(px*12.4,py,2.2),'var(--ironL)','d'); }
  P(g.neck, rectD(-4.6,-123,9.2,2.6),'var(--hL)','d');
  g.body=el(g,'g');
  P(g.body,'M -32 0 Q 0 4.5 32 0 Q 35.5 -3.5 32 -8.5 L 4.4 -57 Q 0 -61.5 -4.4 -57 L -32 -8.5 Q -35.5 -3.5 -32 0 Z',tone);
  Ld(g.body,'M -26 -4.4 Q 0 -1.2 26 -4.4 L 2.6 -48');
  P(g.body,'M 3.6 -12 L 18 -12 L 7 -30 Z','var(--wood)','d');
  P(g.body, circleD(0,-31,7.6),'var(--woodDk)','d'); P(g.body, circleD(0,-31,5.2),'var(--ink)');
  P(g.body, rectD(-7,-15,14,2.6),'var(--woodDk)','d'); P(g.body, rrectD(-4.4,-4,8.8,3.2,1),'var(--ironM)','d');
  g.strings=el(g,'g'); Ld(g.strings,'M -2 -2.6 L -2 -122 M 0 -2.6 L 0 -122 M 2 -2.6 L 2 -122');
  return g;
}

/* ---- авіаційний компас ---- */
// compass: магнітний компас приладової дошки, вигляд спереду: квадратний фланець ironD із чотирма гвинтами, біла картка з рисками й літерами N E S W (N — червона), стрілка з двох
// половин (accent — північ, ironL — південь) на осі; (0,0) — центр, ≈ 150 × 150 (картка r 54). Опції: heading — кут стрілки (0 — на N), card — поворот картки, rot.
// Частини: g.needle — стрілка (крутити: T(c.needle, {rotation: 1080, svgOrigin: '0 0', duration: .8}, at)), g.card — картка з літерами, g.glass — відблиск скла (opacity), g.body.
function compass(parent,x,y,s,o={}){
  const {heading=0, card=0, rot=0, lw=3} = o, f=_f19;
  const g=G(parent,x,y,s,{},lw,rot);
  g.body=el(g,'g'); P(g.body, rrectD(-75,-75,150,150,24),'var(--ironD)'); F(g.body,[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b2])=>circleD(a*60,b2*60,5)).join(' '),'var(--ironM)');
  Ld(g.body,[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b2])=>`M ${a*60-3} ${b2*60-3} L ${a*60+3} ${b2*60+3}`).join(' '));
  P(g.body, circleD(0,0,64),'var(--ironXD)');
  g.card=el(g,'g',card?{transform:`rotate(${card})`}:{});
  P(g.card, circleD(0,0,55),'var(--white)');
  { let d1='', d2=''; for(let i=0;i<36;i++){ const a=i*10*Math.PI/180, r0=i%3?48:42, ln=`M ${f(Math.sin(a)*r0)} ${f(-Math.cos(a)*r0)} L ${f(Math.sin(a)*53)} ${f(-Math.cos(a)*53)} `; if(i%3) d1+=ln; else d2+=ln; } Ld(g.card,d1); P(g.card,d2,'none'); }
  for(const [t,a] of [['N',0],['E',90],['S',180],['W',270]]){ const r0=31, rad=a*Math.PI/180;
    TX(el(g.card,'g',{transform:`translate(${f(Math.sin(rad)*r0)} ${f(-Math.cos(rad)*r0)})`}),0,6,t,17,{font:'Golos Text',fill:t==='N'?'var(--accent)':'var(--ink)'}); }
  g.needle=el(g,'g',heading?{transform:`rotate(${heading})`}:{});
  P(g.needle,'M 0 -47 L 7.4 0 L -7.4 0 Z','var(--accent)'); P(g.needle,'M 0 47 L 7.4 0 L -7.4 0 Z','var(--ironL)');
  P(g.needle, circleD(0,0,5),'var(--ink)'); F(g.needle, circleD(0,0,2),'var(--hM)');
  g.glass=el(g,'g'); Lm(g.glass,'M -44 -22 A 50 50 0 0 1 -18 -46'); el(g.glass,'path',{d:ellD(-30,-36,8,4), class:'n', transform:'rotate(-40 -30 -36)'},'fill:var(--white);opacity:.6');
  return g;
}

/* ---- поперечний переріз корпусу (subInterior section:true) і лава вздовж борту ---- */
// переріз: темна вода з бульбашками, товсте сталеве кільце корпусу з рядом заклепок, усередині — настил на нижній третині (під ним банки батареї), труби з вентилями вздовж вигину,
// прилад на трубі зі стрілкою, одна лампа на дроті вгорі по центру. (0,0) — лівий верхній кут тла w × h, кільце по центру (g.center, внутрішній радіус g.R).
function _subSection19(g,w,h,u,o){
  const {lit=true, red=0} = o, f=_f19, cx=f(w/2), cy=f(h*.5), R=f(Math.min(w,h)*.44), t=f(R*.08), Ri=f(R-t*.55);
  g.center=[cx,cy]; g.R=Ri;
  g.water=el(g,'g'); F(g.water, rectD(-10,-10,w+20,h+20),'var(--nWater)'); F(g.water, rectD(-10,f(h*.72),w+20,f(h*.28+10)),'var(--nWaterDk)');
  g.bubbles=el(g.water,'g');
  { const B=[[.08,.2,9],[.12,.32,6],[.06,.44,7],[.9,.16,8],[.86,.3,5],[.93,.4,7],[.16,.86,6],[.83,.82,8],[.1,.66,5],[.94,.62,6],[.5,.04,6],[.62,.96,5],[.36,.97,7]];
    let d=''; for(const [bx,by,br] of B) d+=circleD(f(w*bx),f(h*by),f(br*u*1.6))+' '; P(g.bubbles,d,'var(--white)','d'); }
  const ring=el(g,'g'); g.ribs=[ring];
  P(ring, circleD(cx,cy,f(R+t)),'var(--ironXD)');
  { let d=''; for(let i=0;i<40;i++){ const a=i/40*Math.PI*2; d+=circleD(f(cx+Math.cos(a)*(R+t*.5)),f(cy+Math.sin(a)*(R+t*.5)),f(4.2*u))+' '; } F(ring,d,'var(--ironM)'); }
  P(ring, circleD(cx,cy,R),'var(--ironD)');
  P(g, circleD(cx,cy,Ri),'var(--wall2)');
  const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'path',{d:circleD(cx,cy,Ri)});
  const inn=el(g,'g',{'clip-path':`url(#${id})`});
  F(inn, rectD(cx-Ri,f(cy+Ri*.02),Ri*2,Ri),'var(--hM)'); Ld(inn,`M ${cx-Ri} ${f(cy+Ri*.02)} L ${cx+Ri} ${f(cy+Ri*.02)}`);
  // труби вздовж вигину
  const arc=(r,a0,a1)=>`M ${f(cx+Math.cos(a0)*r)} ${f(cy+Math.sin(a0)*r)} A ${r} ${r} 0 0 1 ${f(cx+Math.cos(a1)*r)} ${f(cy+Math.sin(a1)*r)}`, A=v=>v*Math.PI/180;
  limb(inn, arc(f(Ri*.9),A(196),A(344)),'var(--ironL)',f(16*u)); limb(inn, arc(f(Ri*.8),A(204),A(336)),'var(--ironD)',f(11*u)); limb(inn, arc(f(Ri*.72),A(214),A(326)),'var(--accentDk)',f(8*u));
  g.wheels=[]; g.wheelAt=[];
  for(const a of [232,306]){ const wx=f(cx+Math.cos(A(a))*Ri*.9), wy=f(cy+Math.sin(A(a))*Ri*.9); g.wheels.push(_sbWheel(inn,wx,wy,f(30*u),'var(--accent)')); g.wheelAt.push(`${wx} ${wy}`); }
  g.gauges=[]; g.needles=[]; g.needleAt=[];
  { const a=A(270+18), gx=f(cx+Math.cos(a)*Ri*.8), gy=f(cy+Math.sin(a)*Ri*.8+34*u), gr=f(30*u), q=el(inn,'g'); g.gauges.push(q);
    limb(q,`M ${gx} ${f(gy-gr)} L ${gx} ${f(cy+Math.sin(a)*Ri*.8)}`,'var(--ironD)',f(6*u));
    P(q, circleD(gx,gy,gr),'var(--ironD)'); P(q, circleD(gx,gy,f(gr*.76)),'var(--white)','d');
    let d=''; for(let i=0;i<7;i++){ const tt=A(-225+i*45); d+=`M ${f(gx+Math.cos(tt)*gr*.56)} ${f(gy+Math.sin(tt)*gr*.56)} L ${f(gx+Math.cos(tt)*gr*.68)} ${f(gy+Math.sin(tt)*gr*.68)} `; } Ld(q,d);
    const nd=el(q,'g'); g.needles.push(nd); g.needleAt.push(`${gx} ${gy}`); limb(nd,`M ${gx} ${gy} L ${f(gx+Math.cos(A(-50))*gr*.6)} ${f(gy+Math.sin(A(-50))*gr*.6)}`,'var(--accent)',f(Math.max(1,gr*.1))); F(q, circleD(gx,gy,f(gr*.12)),'var(--ink)'); }
  // настил і батарея під ним
  const FY=f(cy+Ri*.36), hw=f(Math.sqrt(Ri*Ri-(Ri*.36)*(Ri*.36))); g.floorY=FY;
  F(inn, rectD(cx-Ri,FY,Ri*2,Ri),'var(--ironM)');
  { let d=''; const cw=f(34*u); for(let bx=cx-hw+20*u; bx<cx+hw-40*u; bx+=cw*1.3) for(const by of [FY+40*u,FY+92*u]) d+=rectD(f(bx),f(by),cw,f(40*u))+' '; P(inn,d,'var(--hM)','d'); }
  P(inn, rectD(f(cx-hw-10),f(FY-6*u),f(hw*2+20),f(16*u)),'var(--ironD)'); F(inn, rectD(f(cx-hw-10),f(FY-6*u),f(hw*2+20),f(5*u)),'var(--ironL)');
  { let d=''; for(let px=cx-hw+60*u; px<cx+hw; px+=120*u) d+=`M ${f(px)} ${f(FY-6*u)} L ${f(px)} ${f(FY+10*u)} `; Ld(inn,d); }
  P(g, circleD(cx,cy,Ri),'none');
  // лампа на дроті вгорі
  g.lamps=[]; g.lampAt=[]; g.glows=[];
  { const ay=f(cy-Ri), L1=_sbLamp(g,cx,ay,f(Ri*.22),f(26*u),lit); g.lamps.push(L1.q); g.glows.push(L1.glow); g.lampAt.push(`${cx} ${ay}`); }
  // привид обручів бочки
  g.hoops=el(g,'g',{},'opacity:0');
  limb(g.hoops, circleD(cx,cy,f(R+t+14*u))+' '+circleD(cx,cy,f(R-t*.2)),'var(--ironL)',f(9*u));
  { let d=''; for(let i=0;i<24;i++){ const a=i/24*Math.PI*2; d+=`M ${f(cx+Math.cos(a)*(R-t*.2))} ${f(cy+Math.sin(a)*(R-t*.2))} L ${f(cx+Math.cos(a)*(R+t+14*u))} ${f(cy+Math.sin(a)*(R+t+14*u))} `; } _Ls(g.hoops,d,'var(--ironL)',1.4); }
  g.door=el(g,'g'); g.doorAt=null; g.ladder=el(g,'g'); g.hatch=el(g,'g'); g.shaftTop=null;
  g.red=el(g,'g',{},`opacity:${red}`); F(g.red, rectD(-10,-10,w+20,h+20),'var(--accent)');
  return g;
}
// лава вздовж борту (subInterior bench:true): дошка на ніжках біля стіни ліворуч, (g.benchY — сидіння; фігурки сідають на неї)
function _sbBench19(g,w,h,u,FY){
  const f=_f19, x0=f(w*.03), x1=f(w*.36), by=f(FY-46*u); g.benchY=by; g.benchX=[x0,x1];
  const q=el(g,'g'); g.bench=q;
  for(const lx of [x0+24*u, (x0+x1)/2, x1-24*u]) P(q, rectD(f(lx-6*u),by,f(12*u),f(FY-by)),'var(--woodDk)','d');
  P(q, rrectD(x0,f(by-12*u),f(x1-x0),f(16*u),f(4*u)),'var(--woodLt)'); Lm(q,`M ${f(x0+10*u)} ${f(by-7*u)} L ${f(x1-10*u)} ${f(by-7*u)}`);
  return q;
}

/* ---- допоміжне для функцій 1.8.0 ---- */
// submarine (side): «рентгенівське вікно» в носовій частині — овал зі світлою рамкою, усередині три торпеди в апаратах, середня ядерна (g.xrayTorpedo; сяйво знака — g.xrayTorpedo.halo)
function _subXray19(g,b,o,k){
  g.xrayAt=[212,-1]; g.xray=el(b,'g',{},o.xray?'':'opacity:0');
  P(g.xray, ellD(212,-1,64,24),'var(--ironL)');
  const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'path',{d:ellD(212,-1,59.5,19.5)});
  const inn=el(g.xray,'g',{'clip-path':`url(#${id})`}); g.xrayIn=inn;
  F(inn, ellD(212,-1,61,21),'var(--night3)');
  for(const ty of [-13,11.6]) torpedo(inn,190,ty,.3,{lw:k*.7});
  g.xrayTorpedo=torpedo(inn,180,-.7,.3,{nuclear:true, lw:k*.7});
  Ld(g.xray, ellD(212,-1,59.5,19.5)); Lm(g.xray,'M 160 -13 Q 170 -19 188 -21');
}
// destroyer: місця для фігурок — g.bridge (крило містка) і g.deck (корма біля бомбоскидача); фігурки в масштабі 1 з lw: LWc / (s · d.bridgeK)
function _ddPlaces19(g,b,bx,by,dx,dy){
  const fl=b!==g, fx=v=>fl?-v:v; g.bridgeK=.2;
  g.bridgeAt=[fx(bx),by]; g.bridge=el(b,'g',{transform:`translate(${bx} ${by}) scale(.2)`});
  g.deckAt=[fx(dx),dy]; g.deck=el(b,'g',{transform:`translate(${dx} ${dy}) scale(.2)`});
  g.racks=g.rack;
}

/* ====================================================================================================
   kit 1.10.0, частина 1 (на іншому компʼютері 1.8.0; шортс про Operation Moolah, Корея 1953): МіГ-15; ще roundel mark:'kp' і aircraft type:'f86' — у своїх функціях вище.
   Нових кольорів і товщин немає; усе старе малюється піксель у піксель як у 1.7.0.
   ==================================================================================================== */

/* ---- МіГ-15 ---- */
// mig15: вигляд збоку, ніс праворуч, (0,0) — земля під серединою фюзеляжу; ≈ 330 завдовжки (менший за mig25 ≈ 420); сріблястий (smoke2 / ironL).
// Короткий бочкоподібний фюзеляж, круглий повітрозабірник у носі, стріловидне крило з гребенями, високий стріловидний кіль зі стабілізатором угорі.
// gear:false — у польоті (без шасі й тіні, фюзеляж на тій самій висоті); pilot — голова в шоломі під ліхтарем; canopyOpen — ліхтар уже зсунутий назад;
// marks: 'su' (червона зірка на кілі, типово) | 'kp' (кокарда ВПС КНДР на хвостовій частині фюзеляжу) | false; number — номер на носі ('2057'), текст не дзеркалиться.
// Групи: g.canopy — зсувна частина ліхтаря (T(m.canopy, {x: -46, duration: .6}, at) — відкрити; canopyOpen = x −46; козирок лишається) · g.pilot · g.gear
// · g.wingL (дальнє) g.wingR (ближнє) · g.tail (кіль зі стабілізатором) · g.engines (сопло) · g.flame (opacity 0, доки не flame) · g.marks · g.intake
function mig15(parent,x,y,s,o={}){
  const {view='side', flip=false, gear=true, pilot=true, canopyOpen=false, marks='su', number='', flame=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  const body='var(--smoke2)', dk='var(--ironL)', noz='var(--ironXD)';
  const hide=(q,on)=>{ if(!on) q.setAttribute('style','opacity:0'); return q; };
  if(gear) F(b, ellD(0,0,158,6),'var(--landDk)');
  g.flame=hide(el(b,'g'),flame);
  P(g.flame,'M -160 -75 Q -206 -78 -250 -64 Q -206 -50 -160 -53 Z','var(--flame)'); P(g.flame,'M -160 -70 Q -192 -71 -220 -64 Q -192 -57 -160 -58 Z','var(--flameLt)','d');
  g.wingL=el(b,'g'); P(g.wingL,'M 42 -66 L -46 -65 L -88 -62 L -64 -58.5 L 32 -60 Z',dk);                        // дальнє крило — за фюзеляжем
  P(b,'M -124 -134 L -168 -138 L -184 -134 L -166 -130.5 L -128 -130 Z',dk);                                     // дальній стабілізатор
  g.gear=el(b,'g');
  if(gear){
    P(g.gear, rectD(-12.5,-52,5,32),dk,'d'); P(g.gear, circleD(-10,-12,12),'var(--glass)'); P(g.gear, circleD(-10,-12,4.6),'var(--hM)','d');
    P(g.gear, rectD(110,-46,4,30),dk,'d'); P(g.gear, circleD(112,-9.5,9.5),'var(--glass)'); P(g.gear, circleD(112,-9.5,3.6),'var(--hM)','d');
  }
  g.engines=el(b,'g'); P(g.engines, rrectD(-166,-77,16,26,5),noz); Lm(g.engines,'M -160 -73 L -160 -55');
  g.pilot=el(b,'g');
  if(pilot){ P(g.pilot, circleD(86,-103,8.5),'var(--skin)'); P(g.pilot,'M 77.6 -102 Q 77 -112.5 87 -112.5 Q 94.6 -112 95 -105.5 L 89 -105 Q 86 -102 84 -96 Z','var(--hXD)','d');
    F(g.pilot, rrectD(89.5,-107,6,3.4,1.5),'var(--glass)'); }
  const hull='M 156 -82 Q 140 -95 104 -97 L 40 -99 Q -40 -97 -112 -84 L -154 -78 L -154 -52 L -112 -46 Q -40 -33 20 -32 L 96 -33 Q 142 -36 156 -42 Z';
  P(b,hull,body);
  g.intake=el(b,'g'); P(g.intake, ellD(158,-62,8,20),body); P(g.intake, ellD(160.5,-62,5,15.5),'var(--glass)'); Lm(g.intake,'M 157 -62 L 164 -62');   // круглий повітрозабірник
  P(b, rrectD(116,-41,30,4.4,2),dk,'d');                                                                          // ствол гармати під носом
  Ld(b,'M 28 -99 L 26 -33 M -96 -87 L -98 -44 M 100 -66 L 24 -66');
  Ld(b,'M -132 -78 L -148 -76 L -148 -56 L -132 -54.6');                                                         // гальмівний щиток
  P(b,'M 100 -113 Q 112 -111 122 -96.4 L 100 -97 Z','var(--glass)'); Lm(b,'M 106 -111 L 108 -98');               // нерухомий козирок
  g.canopy=el(b,'g',canopyOpen?{transform:'translate(-46 0)'}:{});
  P(g.canopy,'M 54 -98.4 Q 60 -112 80 -114 L 100 -113.4 L 100 -97.2 Z','var(--glass)'); Lm(g.canopy,'M 78 -113 L 78 -99');
  F(g.canopy,'M 62 -103 L 69 -110 L 76 -110 L 66 -100.5 Z','var(--hXD)');
  g.wingR=el(b,'g'); P(g.wingR,'M 46 -62 L -44 -59 L -92 -51 L -66 -47.5 L 36 -54 Z',body);                     // ближнє крило з гребенями
  P(g.wingR,'M 12 -60.5 L 8 -66 L -12 -65 L -16 -59.4 Z',dk,'d'); P(g.wingR,'M -30 -59.6 L -34 -64.6 L -50 -63 L -54 -57 Z',dk,'d'); Ld(g.wingR,'M -60 -54 L -74 -49');
  g.tail=el(b,'g');
  P(g.tail,'M -74 -90 L -138 -170 L -164 -172 L -160 -80 Z',body); Ld(g.tail,'M -152 -166 L -148 -82');            // високий стріловидний кіль
  P(g.tail,'M -118 -130 L -168 -132 L -192 -126 L -166 -122.5 L -122 -124 Z',body); Ld(g.tail,'M -160 -128 L -176 -124');   // стабілізатор угорі
  g.marks=el(b,'g');
  if(marks==='su') roundel(g.marks,-128,-102,1,{mark:'su',r:12,lw:lw/s});
  else if(marks==='kp') roundel(g.marks,-114,-65,1,{mark:'kp',r:12,lw:lw/s});
  if(number!=='' && number!=null){ const tg=el(g.marks,'g',{transform:`translate(122 0)${flip?' scale(-1 1)':''}`}); TX(tg,0,-57,String(number),16,{font:'Golos Text',fill:'var(--accent)'}); }
  return g;
}

/* ====================================================================================================
   kit 1.10.0, частина 2 (на іншому компʼютері 1.9.0; відео 06 про Project Pluto): ракети SLAM і «Буревісник» (через missile), реактор Tory, мапа світу, мапа Білого моря,
   FLAG_RU, ігрові hpBar і toggle, лом, денна пустеля. Нових кольорів і товщин немає; усе старе малюється піксель у піксель як у 1.8.0.
   ==================================================================================================== */

const FLAG_RU = ['var(--white)','var(--glass)','var(--accent)'];   // Росія: біла-синя-червона; «синє» — темне glass, як у FLAG_KP (емблеми немає)

/* ---- спільне: знак радіації, радіоактивний вихлоп, маленька воднева бомба ---- */
// знак радіації (як в atomicRound): центр (cx,cy), радіус r → d для F(…, 'var(--ink)')
function _trefoilD(cx,cy,r){ const f=v=>+v.toFixed(2); let d='';
  for(const a0 of [-30,-150,90]){ const a1=(a0-30)*Math.PI/180, a2=(a0+30)*Math.PI/180, r1=r*.3;
    d+=`M ${f(cx+Math.cos(a1)*r1)} ${f(cy+Math.sin(a1)*r1)} L ${f(cx+Math.cos(a1)*r)} ${f(cy+Math.sin(a1)*r)} A ${f(r)} ${f(r)} 0 0 1 ${f(cx+Math.cos(a2)*r)} ${f(cy+Math.sin(a2)*r)} L ${f(cx+Math.cos(a2)*r1)} ${f(cy+Math.sin(a2)*r1)} Z `; }
  return d+circleD(f(cx),f(cy),f(r*.2)); }
// радіоактивний вихлоп: цятки leafLt і значки радіації конусом ліворуч від (x0,y0) на len; свій сідований рандом (seed) — однаковий у будь-якій сцені; → масив цяток (груп)
function _radExhaust(q,x0,y0,len,spread,seed){ const R=_rng(seed), f=v=>+v.toFixed(1), out=[], n=Math.max(4,Math.round(len/16));
  for(let i=0;i<n;i++){ const t=(i+R()*.8)/n, px=x0-t*len, half=6+spread*t, py=y0+(R()*2-1)*half, c=el(q,'g'); out.push(c);
    if(i%6===3){ const r=f(9+5*t); P(c, circleD(f(px),f(py),r),'var(--leafLt)','d'); F(c,_trefoilD(px,py,r*.78),'var(--ink)'); }
    else P(c, circleD(f(px),f(py),f(2.6+R()*3.4+3*t)),'var(--leafLt)','d'); }
  return out; }
// маленька воднева бомба: центр (cx,cy), довжина L, ніс праворуч, хвостові керма ironD
function _hbomb(q,cx,cy,L){ const h=L*.27, f=v=>+v.toFixed(1), x0=cx-L/2, x1=cx+L/2;
  P(q,`M ${f(x0+L*.34)} ${f(cy)} L ${f(x0+L*.04)} ${f(cy-h)} L ${f(x0)} ${f(cy-h*.8)} L ${f(x0)} ${f(cy+h*.8)} L ${f(x0+L*.04)} ${f(cy+h)} Z`,'var(--ironD)');
  P(q,`M ${f(x0+L*.12)} ${f(cy-h*.3)} L ${f(x1-L*.3)} ${f(cy-h/2)} Q ${f(x1)} ${f(cy-h/2)} ${f(x1)} ${f(cy)} Q ${f(x1)} ${f(cy+h/2)} ${f(x1-L*.3)} ${f(cy+h/2)} L ${f(x0+L*.12)} ${f(cy+h*.3)} Z`,'var(--ironM)');
  Lm(q,`M ${f(x0+L*.3)} ${f(cy-h*.22)} L ${f(x1-L*.24)} ${f(cy-h*.26)}`); }

/* ---- крилаті ракети SLAM (Pluto) і «Буревісник» — через missile({type:'slam'|'burevestnik'}) ---- */
// Горизонтально, ніс праворуч, (0,0) — центр корпусу; view 'side' | 'top'; rot — нахил навколо (0,0) (rot −90 — носом угору), flip — дзеркало.
// slam ≈ 700 завдовжки, корпус 68 (ironL), підборідний забірник під носом, три канарди, хвостові керма, сопло. Опції: flame, exhaust, bay, bombs=3, boosters, cut.
// Частини: g.flame · g.exhaust (g.puffs — цятки окремо) · g.bay (проріз, стулки й бомби; opacity 0, доки не bay) · g.bombs — по одній: T(m.bombs[0], {y: 160, rotation: 12}, at)
// · g.boosters — [дальній/верхній, ближній/нижній] (opacity 0, доки не boosters; відпасти: T(m.boosters[1], {y: 90, rotation: -10, opacity: 0}, at)), g.boosterFlames
// · g.cut — розріз: реактор у потоці повітря (g.core, g.air) · g.canards · g.fins · g.intake · g.body.
// burevestnik ≈ 420, тонкий ironM, без знаків: розкладні крила g.wingL/g.wingR (side: дальнє/ближнє, top: верхнє/нижнє), g.pose.wings 0..1 — розкласти
// T(b.pose, {wings: 1, duration: .5}, at); забірник знизу (g.intake), X-хвіст (g.fins), g.booster — стартовий прискорювач (booster:true), g.boosterFlame, g.flame, g.exhaust.
function _cruise(parent,x,y,s,o){
  const {type, view='side', flip=false, rot=0, flame=false, exhaust=false, lw=LWc} = o, top=view==='top';
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  const hide=(q,on)=>{ if(!on) q.setAttribute('style','opacity:0'); return q; };
  if(type==='burevestnik') return _bure(g,b,o,top,hide);
  const {bay=false, bombs=3, boosters=false, cut=false} = o;
  const body='var(--ironL)', fin='var(--ironM)', noz='var(--ironXD)';
  g.flame=hide(el(b,'g'),flame);
  P(g.flame,'M -350 -20 Q -430 -24 -520 0 Q -430 24 -350 20 Z','var(--flame)'); P(g.flame,'M -350 -11 Q -405 -13 -460 0 Q -405 13 -350 11 Z','var(--flameLt)','d');
  g.exhaust=hide(el(b,'g'),exhaust); g.puffs=_radExhaust(g.exhaust,-372,0,340,58,7);
  g.boosters=[]; g.boosterFlames=[];
  const boost=cy=>{ const q=hide(el(b,'g'),boosters), fl=hide(el(q,'g'),flame); g.boosters.push(q); g.boosterFlames.push(fl);
    P(fl,`M -342 ${cy-9} Q -386 ${cy-11} -432 ${cy} Q -386 ${cy+11} -342 ${cy+9} Z`,'var(--flame)'); P(fl,`M -342 ${cy-5} Q -370 ${cy-6} -398 ${cy} Q -370 ${cy+6} -342 ${cy+5} Z`,'var(--flameLt)','d');
    P(q,`M -330 ${cy-10} L -344 ${cy-13} L -344 ${cy+13} L -330 ${cy+10} Z`,noz);
    P(q, rectD(-330,cy-15,190,30),'var(--white)'); P(q,`M -140 ${cy-15} Q -112 ${cy-13} -100 ${cy} Q -112 ${cy+13} -140 ${cy+15} Z`,'var(--ironD)');
    Ld(q,`M -306 ${cy-15} L -306 ${cy+15} M -180 ${cy-15} L -180 ${cy+15}`); return q; };
  const finTop='M -234 -33 L -284 -92 L -312 -92 L -306 -33 Z', finBot='M -234 33 L -284 92 L -312 92 L -306 33 Z';
  const canTop='M 232 -33 L 250 -62 L 266 -62 L 270 -31 Z', canBot='M 232 33 L 250 62 L 266 62 L 270 31 Z';
  g.fins=el(b,'g'); g.canards=el(b,'g'); g.intake=el(b,'g');
  if(top){ boost(-50); boost(50); P(g.fins,finTop,fin); P(g.fins,finBot,fin); P(g.canards,canTop,fin); P(g.canards,canBot,fin); }
  else {
    boost(-50);
    P(g.fins,finTop,fin); P(g.fins,'M -240 33 L -286 88 L -312 88 L -308 33 Z',fin); P(g.canards,canTop,fin);
    P(g.intake,'M 270 28 L 264 63 Q 222 66 192 57 Q 162 46 140 30 Z',body); Ld(g.intake,'M 250 36 L 246 62');
    P(g.intake, ellD(266,46,5,16),'var(--glass)','d');
  }
  g.body=el(b,'g'); const hull='M 352 0 Q 336 -32 236 -34 L -280 -34 L -328 -27 L -328 27 L -280 34 L 236 34 Q 336 32 352 0 Z';
  P(g.body,'M -328 -22 L -352 -27 L -352 27 L -328 22 Z',noz); Lm(g.body,'M -341 -17 L -341 17');
  P(g.body,hull,body); Ld(g.body,'M 172 -34 L 172 34 M -96 -34 L -96 34 M -232 -34 L -232 34'); Lm(g.body,'M -270 -25 L 222 -25');
  if(top){ F(g.body, rrectD(-308,-3,74,6,3),fin); F(g.body, rrectD(238,-3,30,6,3),fin); Ld(g.body,'M -308 -3 L -234 -3 M -308 3 L -234 3 M 238 -3 L 268 -3 M 238 3 L 268 3'); }
  // розріз: реактор у потоці повітря
  g.cut=hide(el(b,'g'),cut);
  P(g.cut,'M -270 -30 L -256 -22 L -266 -12 L -252 -2 L -264 8 L -250 18 L -262 30 L -60 30 L -72 20 L -60 8 L -74 -2 L -62 -14 L -74 -22 L -60 -30 Z','var(--ironXD)');
  g.core=el(g.cut,'g'); P(g.core, rrectD(-200,-22,82,44,6),'var(--ironM)');
  let hd=''; for(let i=0;i<6;i++) for(let j=0;j<4;j++) hd+=circleD(-191+i*13+(j%2)*5,-15+j*10,2.6)+' '; F(g.core,hd,'var(--ember)');
  g.air=el(g.cut,'g');
  for(const yy of [-12,0,12]){ _Ls(g.air,`M -66 ${yy} L -110 ${yy}`,'var(--white)',.9); F(g.air,`M -108 ${yy-4} L -116 ${yy} L -108 ${yy+4} Z`,'var(--white)');
    _Ls(g.air,`M -206 ${yy} L -246 ${yy}`,'var(--flame)',.9); F(g.air,`M -244 ${yy-4} L -254 ${yy} L -244 ${yy+4} Z`,'var(--flame)'); }
  // відсік бомб: side — проріз у череві й стулка; top — проріз згори, стулки розкрито в боки
  g.bay=hide(el(b,'g'),bay);
  if(top){ P(g.bay, rectD(-66,-52,192,14),fin,'d'); P(g.bay, rectD(-66,38,192,14),fin,'d'); P(g.bay, rectD(-70,-20,200,40),'var(--glass)','d'); }
  else { P(g.bay, rectD(-70,14,200,20),'var(--glass)','d'); P(g.bay,'M -70 34 L 130 34 L 124 46 L -64 46 Z',fin,'d'); }
  g.bombs=[]; { const n=Math.max(1,Math.round(bombs)), slot=188/n, L=Math.min(58,slot-8);
    for(let i=0;i<n;i++){ const q=el(g.bay,'g'); _hbomb(q,+(-64+slot*(i+.5)).toFixed(1),top?0:24,L); g.bombs.push(q); } }
  g.finNear=el(b,'g'); g.canardNear=el(b,'g');
  if(!top){ P(g.finNear,'M -238 2 L -306 2 L -330 22 L -292 22 Z',fin); P(g.canardNear,'M 222 4 L 266 4 L 258 22 L 238 22 Z',fin); boost(50); }
  return g;
}
function _bure(g,b,o,top,hide){
  const {flame=false, exhaust=false, booster=false, wings=1} = o;
  const body='var(--ironM)', dk='var(--ironD)', noz='var(--ironXD)';
  g.flame=hide(el(b,'g'),flame); P(g.flame,'M -206 -9 Q -252 -11 -300 0 Q -252 11 -206 9 Z','var(--flame)'); P(g.flame,'M -206 -5 Q -234 -6 -262 0 Q -234 6 -206 5 Z','var(--flameLt)','d');
  g.exhaust=hide(el(b,'g'),exhaust); g.puffs=_radExhaust(g.exhaust,-222,0,240,40,11);
  g.fins=el(b,'g'); P(g.fins,'M -150 -13 L -176 -36 L -192 -36 L -190 -12 Z',dk); P(g.fins,'M -150 13 L -176 36 L -192 36 L -190 12 Z',dk);
  g.wingL=el(b,'g'); g.wingR=el(b,'g'); g.intake=el(b,'g');
  if(!top){ P(g.intake,'M -36 13 L -46 28 L -150 28 Q -168 26 -176 13 Z',body); P(g.intake, ellD(-44,21,3,7),'var(--glass)','d'); }
  g.body=el(b,'g');
  P(g.body,'M -196 -9 L -208 -11 L -208 11 L -196 9 Z',noz);
  P(g.body,'M 214 0 Q 200 -15 150 -15 L -168 -15 L -196 -11 L -196 11 L -168 15 L 150 15 Q 200 15 214 0 Z',body);
  P(g.body,'M 214 0 Q 200 -15 162 -15 L 162 15 Q 200 15 214 0 Z','var(--ironL)');
  Ld(g.body,'M 120 -15 L 120 15 M -40 -15 L -40 15 M -150 -15 L -150 15'); Lm(g.body,'M -160 -9 L 150 -9');
  if(top){ b.appendChild(g.wingL); b.appendChild(g.wingR);
    P(g.wingL,'M 50 -12 L 14 -12 L -64 -110 L -44 -112 Z',dk); Lm(g.wingL,'M 40 -16 L -40 -104');
    P(g.wingR,'M 50 12 L 14 12 L -64 110 L -44 112 Z',dk); Lm(g.wingR,'M 40 16 L -40 104'); }
  else { b.appendChild(g.wingR); P(g.wingR,'M 50 2 L 12 4 L -62 22 L -44 25 L 42 10 Z',dk); }
  g.booster=hide(el(b,'g'),booster); g.boosterFlame=hide(el(g.booster,'g'),flame);
  P(g.boosterFlame,'M -344 -12 Q -394 -15 -446 0 Q -394 15 -344 12 Z','var(--flame)'); P(g.boosterFlame,'M -344 -7 Q -376 -8 -406 0 Q -376 8 -344 7 Z','var(--flameLt)','d');
  P(g.booster,'M -300 -18 L -322 -38 L -336 -38 L -332 -18 Z',dk); P(g.booster,'M -300 18 L -322 38 L -336 38 L -332 18 Z',dk);
  P(g.booster,'M -330 -12 L -344 -15 L -344 15 L -330 12 Z',noz);
  P(g.booster, rectD(-332,-18,136,36),'var(--white)'); Ld(g.booster,'M -304 -18 L -304 18 M -232 -18 L -232 18');
  let v=1; const put=()=>{ const k=+v.toFixed(4);
    if(top){ g.wingL.setAttribute('transform',`rotate(${+((1-k)*-45).toFixed(2)} 40 -12)`); g.wingR.setAttribute('transform',`rotate(${+((1-k)*45).toFixed(2)} 40 12)`); }
    else g.wingR.setAttribute('transform',`translate(32 4) scale(${k}) translate(-32 -4)`); };
  _pose(g,'wings',()=>v,n=>{ v=Math.max(0,Math.min(1,+n||0)); put(); }); g.pose.wings=wings;
  return g;
}

/* ---- реактор Tory (Project Pluto) ---- */
// reactor: барабан ironM лежить уздовж осі, сопло ліворуч, торець праворуч; (0,0) — земля під серединою, ≈ 430 × 160 (onCar — на сучасній залізничній платформі, ≈ 500 × 220).
// Опції: onCar, open (кришку знято — видно соти), glow (соти розжарені), flame (вогонь із сопла), exhaust (радіоактивні цятки), flip, tone.
// Частини: g.face — торець (g.tubes — отвори-трубочки по одному: «будувати» T(r.tubes[i], {opacity: 1}) після gsap.set(r.tubes, {opacity: 0}))
// · g.hatch — знімна кришка (opacity 0, якщо open; зняти: T(r.hatch, {x: 70, opacity: 0}, at)) · g.glow (ember; opacity 0, доки не glow) · g.plates — [ліва, права] опорні плити
// · g.flame · g.exhaust (g.puffs) · g.barrel — барабан із соплом і торцем (без плит і платформи) · g.car (onCar), g.wheels — 4 колеса, крутити навколо g.wheelXY[i] · g.axis = [0, cy] — вісь барабана.
function reactor(parent,x,y,s,o={}){
  const {onCar=false, open=false, glow=false, flame=false, exhaust=false, flip=false, tone='var(--ironM)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, f=v=>+v.toFixed(1);
  const hide=(q,on)=>{ if(!on) q.setAttribute('style','opacity:0'); return q; };
  const base=onCar?-58:0, cy=base-92, R=68; g.axis=[0,cy];
  F(b, ellD(0,0,onCar?250:200,6),'var(--landDk)');
  g.car=el(b,'g'); g.wheels=[]; g.wheelXY=[];
  if(onCar){
    for(const bx of [-150,150]) for(const dx of [-28,28]){ const wx=bx+dx, q=el(g.car,'g'); P(q, circleD(wx,-16,16),'var(--glass)'); P(q, circleD(wx,-16,6),'var(--hM)','d'); Ld(q,`M ${wx-10} -16 L ${wx-6} -16 M ${wx+6} -16 L ${wx+10} -16`); g.wheels.push(q); g.wheelXY.push([wx,-16]); }
    for(const bx of [-150,150]){ P(g.car, rrectD(bx-50,-40,100,16,4),'var(--ironXD)'); F(g.car, circleD(bx,-32,3),'var(--ironL)'); }
    P(g.car,'M -196 -44 L 196 -44 L 160 -30 L -160 -30 Z','var(--ironXD)');
    P(g.car, rrectD(-250,-54,22,10,3),'var(--ironD)','d'); P(g.car, rrectD(228,-54,22,10,3),'var(--ironD)','d');
    P(g.car, rrectD(-230,-58,460,16,4),'var(--ironD)'); Lm(g.car,'M -220 -53 L 220 -53'); Ld(g.car,'M -150 -42 L -150 -58 M 0 -42 L 0 -58 M 150 -42 L 150 -58');
  }
  g.plates=[-92,92].map(px=>{ const q=el(b,'g');
    P(q,`M ${px-36} ${base-6} L ${px-26} ${cy+R-24} L ${px+26} ${cy+R-24} L ${px+36} ${base-6} Z`,'var(--ironD)'); Ld(q,`M ${px} ${base-6} L ${px} ${cy+R}`);
    P(q, rrectD(px-46,base-8,92,8,2),'var(--ironXD)','d'); return q; });
  const q=g.barrel=el(b,'g');
  g.flame=hide(el(q,'g'),flame);
  P(g.flame,`M -212 ${cy-30} Q -300 ${cy-36} -400 ${cy} Q -300 ${cy+36} -212 ${cy+30} Z`,'var(--flame)'); P(g.flame,`M -212 ${cy-16} Q -270 ${cy-18} -330 ${cy} Q -270 ${cy+18} -212 ${cy+16} Z`,'var(--flameLt)','d');
  g.exhaust=hide(el(q,'g'),exhaust); g.puffs=_radExhaust(g.exhaust,-226,cy,300,70,5);
  P(q,`M -146 ${cy-48} L -192 ${cy-32} L -212 ${cy-38} L -212 ${cy+38} L -192 ${cy+32} L -146 ${cy+48} Z`,'var(--ironD)'); Lm(q,`M -184 ${cy-28} L -152 ${cy-40}`);
  P(q, ellD(-212,cy,9,38),'var(--ironXD)'); F(q, ellD(-213,cy,5,28),'var(--ink)');
  P(q, rrectD(-66,cy-R-22,76,26,4),'var(--ironD)'); Ld(q,`M -50 ${cy-R-22} L -50 ${cy-R+4} M -6 ${cy-R-14} L 2 ${cy-R-14}`);   // коробка приладів
  limb(q,`M 4 ${cy-R-14} Q 40 ${cy-R-40} 96 ${cy-R-6}`,'var(--ironXD)',4);                                                     // кабель
  P(q, rectD(-150,cy-R,300,R*2),tone); F(q, rectD(-150,cy+R*.45,300,R*.55),'var(--ironD)'); P(q, rectD(-150,cy-R,300,R*2),'none');
  for(const bx of [-104,-40,24,88]){ P(q, rectD(bx,cy-R,12,R*2),'var(--ironD)','d'); F(q,[cy-R+12,cy,cy+R-12].map(by=>circleD(bx+6,by,2.4)).join(' '),'var(--ironL)'); }
  Lm(q,`M -140 ${cy-R+9} L 140 ${cy-R+9}`);
  g.face=el(q,'g'); P(g.face, ellD(150,cy,30,R),'var(--ironD)'); P(g.face, ellD(152,cy,23,R-9),'var(--ironL)','d');
  g.tubes=[]; const Rf=R-13, ku=23/(R-9); let gd='';
  for(let j=-6;j<=6;j++){ const vv=j*9.1; for(let i=-6;i<=6;i++){ const u=i*10.5+(Math.abs(j)%2)*5.25; if(u*u+vv*vv>Rf*Rf) continue;
    const px=f(152+u*ku), py=f(cy+vv); g.tubes.push(F(g.face, ellD(px,py,1.8,3.7),'var(--glass)')); gd+=ellD(px,py,1.8,3.7)+' '; } }
  g.glow=hide(el(g.face,'g'),glow); F(g.glow, ellD(152,cy,23,R-9),'var(--flame)'); F(g.glow, ellD(152,cy,13,R-26),'var(--flameLt)'); F(g.glow,gd,'var(--ember)');
  P(g.face, ellD(152,cy,23,R-9),'none','d');
  g.hatch=hide(el(q,'g'),!open); P(g.hatch, ellD(156,cy,31,R+3),tone); P(g.hatch, ellD(159,cy,22,R-12),'var(--ironD)','d');
  F(g.hatch, Array.from({length:12},(_,k)=>{ const a=k/12*Math.PI*2; return circleD(f(157+Math.cos(a)*26.5),f(cy+Math.sin(a)*(R-3.5)),2.3); }).join(' '),'var(--ironXD)');
  P(g.hatch, rrectD(155,cy-20,10,40,4),'var(--ironL)','d');
  return g;
}

/* ---- мапа світу (як usaMap: точки з g.xy(lon, lat) або готові g.pt) ---- */
// worldMap: материки в проєкції Міллера, (0,0) — центр, ≈ 515 × 258 (широти від 84° пн. до 58° пд.; у mapSheet 560×316 — у m.content із s ≈ .9, compass:false).
// Опції: tone (суходіл, land), lon0 — середній меридіан (0; 150 — Тихий океан посередині), sea (колір Чорного й Каспійського морів, white), frame — тло моря й рамка.
// g.land, g.lakes, g.wake (острівець Вейк), g.xy(lon, lat) → [x,y]; g.pt: nevada, livermore, wake, moscow, arctic (Нова Земля), novaya, barents, nyonoksa, severodvinsk, washington.
// Маршрут на тих самих (x, y, s): const [a, b] = [wm.pt.nevada, wm.pt.wake]; mapRoute(m.content, 0, 0, .9, {d: `M ${a} Q ${(a[0]+b[0])/2} ${a[1]-60} ${b}`}).
const _WORLD={
  na:[[-166,68.9],[-163,70.3],[-156.8,71.3],[-152,70.8],[-145,70],[-141,69.6],[-135,69.4],[-128,70.2],[-122,69.6],[-115,68.6],[-108,68.2],[-100,67.8],[-96,68.5],[-94,69.8],[-89,68.8],[-85,69.6],[-82,68.4],[-81.5,66.5],[-86,66],[-88,64.2],[-92.5,62.5],[-94.2,60],[-93,58.8],[-90,57.2],[-86,55.8],[-82.3,55.1],[-82.2,52.8],[-80,51.3],[-79.2,54.2],[-77,56],[-77.8,58.6],[-77.5,60.8],[-78.2,62.3],[-75,62.3],[-71.5,61.2],[-69.5,59],[-67.5,58.4],[-65,60.2],[-64.4,58.8],[-61.5,56.2],[-60,55],[-57.5,54],[-55.8,52.3],[-57.2,51.3],[-60,50.2],[-64.5,50.2],[-67,49.3],[-70,47.2],[-65.2,48.9],[-64.3,48.1],[-65,47],[-61.5,45.7],[-60,46.2],[-60,45.5],[-63.5,44.6],[-66,43.8],[-67,44.8],[-69.5,43.8],[-70.6,42.7],[-70,41.7],[-71.5,41.4],[-74,40.6],[-74.1,39.6],[-75,38.9],[-75.9,37.3],[-76,36],[-75.5,35.3],[-77.5,34.4],[-79.2,33.2],[-81,31.8],[-81.4,30],[-80.5,28],[-80.05,26.5],[-80.4,25.2],[-81.1,25.3],[-81.8,26.3],[-82.7,27.8],[-82.8,29],[-84,30],[-85.4,29.7],[-86.5,30.4],[-89,30.3],[-89.4,29],[-90.5,29.1],[-92.5,29.6],[-94.5,29.5],[-96.5,28.3],[-97.4,26.8],[-97.6,24.5],[-97.8,22.3],[-97.2,20.5],[-96.2,19.2],[-94.6,18.2],[-92,18.6],[-90.6,19.8],[-90.4,21],[-88.5,21.5],[-87,21.5],[-87.5,19.5],[-88,18.2],[-88.3,16.3],[-86,15.9],[-83.5,15.2],[-83.5,12.8],[-83.7,11],[-82.2,9.2],[-79.6,9.6],[-77.4,8.7],[-77.9,7.3],[-79.5,7.5],[-80.4,7.4],[-81.6,8.1],[-83.6,8.5],[-85.7,10],[-85.7,11.2],[-87.5,12.9],[-89.8,13.5],[-91.5,14],[-93.5,15.6],[-95,16.1],[-96.5,15.7],[-98.5,16.3],[-101.5,17.5],[-103.6,18.4],[-105.5,20.3],[-105.3,21.8],[-105.7,22.9],[-106.6,23.7],[-108.5,25.4],[-109.4,26.6],[-110.6,27.8],[-112.2,29],[-113.2,31.2],[-114.8,31.8],[-114.5,30.5],[-113.2,28.9],[-112.4,27.3],[-110.6,24.3],[-109.5,23.1],[-110.2,23.6],[-112.2,24.8],[-112.3,26.3],[-114.2,28],[-114.3,28.8],[-115.7,30.3],[-116.5,31.7],[-117.1,32.5],[-117.9,33.6],[-118.5,34],[-120.6,34.5],[-121.9,36.3],[-122.5,37.7],[-123.7,39],[-124.3,40.4],[-124.1,42],[-124.5,42.9],[-124,46.2],[-124.7,48.4],[-123.2,48.3],[-124.5,49.8],[-127.5,50.8],[-128.2,52.2],[-130.2,54.3],[-131.5,55.6],[-133.5,57.2],[-135.5,58.4],[-137.5,58.7],[-139.8,59.8],[-142.5,60.1],[-146,60.8],[-148.5,60.6],[-150.5,61.3],[-151.8,60],[-151.6,59.2],[-154,58.5],[-156.5,57],[-158.5,56],[-161.5,55.2],[-164.5,54.5],[-162,55.8],[-159,57.2],[-157.5,58.5],[-160,58.6],[-162,59.8],[-164.7,60.6],[-165.4,61.6],[-166,62.5],[-164.5,63.2],[-161,64.4],[-161.7,64.8],[-166.2,64.6],[-168.1,65.6],[-164.5,66.5],[-163.7,67.1]],
  gl:[[-73,78.3],[-66,80.5],[-60,82],[-45,82.8],[-30,83.5],[-20,82.5],[-18,81],[-12,81.5],[-19,79.5],[-19,77],[-21,75],[-22,72.5],[-24.5,71],[-22,70],[-27,68.5],[-32,68],[-35,66.3],[-38,65.6],[-40.5,64.5],[-42,62.5],[-43,60],[-45.5,60.6],[-48,61.5],[-50.5,63.5],[-51.5,65],[-53.5,67],[-53,68.5],[-54.5,70],[-55,71.5],[-56,73],[-58,75.5],[-62,76.2],[-68,76.5],[-71,77.5]],
  sa:[[-77.4,8.7],[-76.2,9.4],[-75.5,10.6],[-74.2,11.3],[-72.2,11.9],[-71.2,11.4],[-71.8,10.6],[-71.3,9.3],[-70.2,11.6],[-68.5,10.8],[-66,10.6],[-64,10.6],[-61.9,10.7],[-61,9.6],[-59.8,8.4],[-58,6.8],[-55,5.9],[-52.5,5.2],[-51.1,3.6],[-50,1.7],[-49.8,-0.2],[-48.4,-1.2],[-45.4,-1.4],[-44.3,-2.6],[-42,-2.9],[-39.4,-3.4],[-37.2,-4.8],[-35.4,-5.5],[-34.9,-7.5],[-35.3,-9.4],[-37.1,-11.1],[-38.9,-13.3],[-39,-17.5],[-39.7,-19.6],[-40.9,-21.9],[-42,-22.9],[-44.6,-23.3],[-46.9,-24.3],[-48.5,-26],[-48.8,-28.5],[-50.3,-30.7],[-52.2,-32.5],[-53.4,-33.8],[-54.9,-34.9],[-56.3,-34.9],[-57.8,-34.4],[-58.5,-34.4],[-57.2,-35.7],[-57.6,-38.1],[-59.8,-38.8],[-62,-38.9],[-62.3,-40.6],[-65,-41],[-63.8,-42.1],[-64.9,-42.8],[-65.3,-44.6],[-67.3,-45.8],[-67.6,-46.8],[-65.9,-47.9],[-67.6,-49.2],[-68.9,-50.7],[-69.1,-52.2],[-68.4,-52.6],[-68.6,-54],[-66.4,-54.6],[-65.1,-55],[-67,-55.3],[-68.6,-55.5],[-70.5,-55.1],[-72.2,-54.5],[-74.5,-52.5],[-75.4,-50.3],[-75.5,-48.3],[-74.6,-46.8],[-74.2,-45],[-73.4,-43.8],[-73.8,-42.1],[-73.6,-39.3],[-73.3,-37.1],[-72.5,-35.4],[-71.6,-33.1],[-71.4,-30.3],[-71.4,-27.9],[-70.6,-25.4],[-70.4,-22.3],[-70.2,-19],[-71.4,-17.6],[-74.1,-16],[-76.1,-14],[-77.2,-12],[-78.6,-9.3],[-79.6,-7.3],[-81.2,-6.1],[-80.9,-4.6],[-80.3,-3.4],[-79.9,-2.2],[-80.9,-1.1],[-80.1,0.6],[-79.2,1.4],[-78.7,2.4],[-77.4,3.8],[-77.3,6.2],[-77.9,7.3]],
  eu:[[-9.5,38.8],[-8.9,41],[-8.9,42.3],[-9.3,43],[-8,43.7],[-5,43.5],[-1.8,43.4],[-1.3,44.5],[-1.2,46.2],[-2.2,47.1],[-4.5,47.9],[-4.7,48.5],[-3,48.8],[-1.6,48.6],[-1.4,49.7],[0.2,49.5],[1.6,50.9],[3.6,51.4],[4.2,52],[4.8,53],[6.9,53.45],[8.6,53.9],[8.6,55],[8.1,56.5],[8.6,57.1],[10.6,57.75],[10.3,56.6],[10.9,56.4],[9.8,55.5],[10.2,54.4],[11,54],[12.5,54.4],[14.2,53.95],[16.5,54.5],[18.6,54.7],[19.9,54.9],[21.1,55.25],[21,56.8],[21.6,57.4],[22.6,57.75],[23.3,57],[24.3,57.9],[23.5,58.6],[23.5,59.2],[24.6,59.45],[28,59.45],[30.2,59.9],[28.7,60.6],[25.5,60.25],[22.9,59.85],[21.4,60.75],[21.4,62.4],[21.6,63.1],[23.7,64.3],[25.4,65.4],[24.15,65.85],[22.2,65.6],[21.4,64.8],[20.3,63.8],[18.3,62.8],[17.3,61.7],[17.2,60.7],[18.9,59.9],[17.6,58.9],[16.6,57.9],[16.2,56.6],[14.7,56.15],[14.3,55.55],[12.9,55.6],[12.6,56.2],[11.9,57.7],[11.2,59],[10.6,59.3],[10.7,59.9],[9.8,59],[8,58.1],[6,58.3],[5.3,59.5],[5,61.2],[6,62.5],[8.5,63.5],[10,64.5],[12.5,66],[14.5,67.5],[16,68.6],[19,69.8],[22,70.4],[26,71],[28.5,70.9],[31,70.2],[33,69.4],[36,69.1],[39.8,68.15],[41.2,67.2],[40.3,66.4],[38.5,66.1],[36,66.3],[34.3,66.68],[32.4,67.15],[33.5,66.4],[34.7,65.85],[34.6,64.95],[34.8,64.5],[36.2,64.1],[38.05,63.92],[37.2,64.5],[37.1,65.15],[38.5,64.85],[39.8,64.56],[40.5,64.6],[40.3,65.3],[41.2,66.05],[42.8,66.5],[44.2,65.9],[44.1,67.2],[43.3,68.65],[45,67.75],[46.6,66.95],[48,67.6],[50.2,68.3],[53,68.6],[54.5,68.3],[57,68.6],[59.5,68.8],[61,69.6],[64.5,69.5],[67,68.9],[68.6,68.2],[69.5,69.1],[67.5,70.3],[67,71.5],[69,72.9],[72,72.8],[72.5,71.5],[72.8,70.4],[73.6,69.3],[73.4,68],[74.8,67.8],[75,68.9],[73.8,70.3],[74.5,71.2],[76.5,71.6],[79,72.3],[80.8,73.5],[86.8,73.8],[86,74.6],[89,75.5],[94,76],[99,76.4],[104.3,77.7],[106,77.3],[111,76.7],[113.5,75.8],[113,73.6],[118,73.6],[124,73.6],[128.5,72.8],[130,71],[135.5,71.6],[140,72.4],[146,72.3],[150.5,71.4],[156,70.9],[160,70],[164,69.7],[170,70],[176,69.6],[180,68.9],[184,67.4],[188,66.6],[190.3,66],[187.5,64.4],[183,64.8],[181,65.5],[179,64.6],[178.5,63],[176,62.6],[173,61.6],[170.5,60],[168,60.5],[164,59.8],[163.3,58.5],[163,57.6],[162,57.9],[162.5,56.5],[161.8,55.1],[160.2,54.3],[158.4,52.9],[156.7,51],[156.3,52.3],[155.5,55.3],[155.8,57],[157,57.8],[159,58.5],[161.9,60.4],[160,61],[158,61.8],[156,61.6],[154,59.5],[151,59.2],[148.5,59.4],[145.5,59.4],[143,59.2],[140.6,58.2],[138.2,56.4],[137.2,54.6],[139,54.1],[141.4,53.1],[140.6,51.2],[140.5,48.5],[138.5,47],[136.5,44.4],[134.5,43],[132.3,43.2],[130.7,42.3],[129.7,41],[129.4,39.7],[128.5,38.4],[129.4,36.5],[129.3,35.2],[128,34.9],[126.4,34.5],[126.5,35.8],[126.2,37.4],[125.4,37.8],[125,39.5],[124.3,39.9],[122.2,39.3],[121.3,39.6],[121.7,40.8],[121,41],[119.3,39.9],[118,39.2],[117.6,38.4],[118.6,37.3],[120,37.5],[122.5,37.3],[120.7,36.1],[119.4,35],[120.5,33.2],[121.9,31.7],[121.3,30.5],[121.9,29.6],[121.5,28.2],[120.3,26.8],[119.6,25.6],[118.5,24.6],[117,23.6],[114.5,22.4],[113.4,22.2],[112,21.7],[110.4,21.2],[110.3,20.2],[109.6,21.5],[108,21.6],[106.7,20.7],[105.7,19.1],[106.6,17.5],[108.3,15.6],[109.2,13.4],[109.2,11.6],[107.5,10.4],[106.5,9.4],[105,8.6],[104.8,9.8],[104.5,10.4],[103,10.6],[102.3,12.2],[100.9,12.7],[100.5,13.5],[99.9,12.6],[99.2,10.4],[99.9,9.2],[100.4,7.2],[101.3,6.9],[102.9,5.6],[103.4,4],[103.5,2.6],[104.2,1.4],[103.5,1.3],[101.3,2.8],[100.3,4.6],[99.6,6.4],[98.3,7.9],[98.6,9.9],[98.5,12.6],[97.7,15.4],[97.3,16.9],[96.3,16.4],[94.4,15.9],[94.2,17.9],[93.6,19.4],[92.4,20.7],[91.7,22.5],[90.5,22.4],[89,21.8],[87,21.5],[86.9,20.6],[85,19.4],[82.3,16.6],[80.3,15.5],[80.2,13.5],[79.8,11.4],[79.3,10.3],[78.2,8.9],[77.5,8.1],[76.6,8.9],[75.7,11.5],[74.8,12.9],[74.1,14.8],[73.4,16.4],[72.8,19],[72.8,21],[72.5,21.7],[72.7,22.4],[70.4,20.9],[69.2,22.3],[70.5,23],[68.7,23.3],[67.3,24.5],[66.6,25.4],[64.5,25.2],[61.6,25.2],[59.6,25.4],[57.3,25.8],[56.8,27.1],[56.4,27.2],[54.8,26.5],[53.5,26.8],[51.5,27.9],[50.3,29.3],[49.3,30.1],[48,29.9],[48.4,28.5],[49.6,27],[50.2,26.2],[50.6,25.2],[51.6,25.8],[51.6,24.5],[54,24.1],[55.5,25.4],[56.3,26.2],[56.4,24.9],[57.8,23.8],[59.8,22.5],[58.5,20.6],[57.8,19.1],[56.8,18.6],[55.3,17.3],[52.2,15.9],[49.6,14.7],[47.4,13.6],[45,12.8],[43.5,12.7],[42.7,14.8],[42.8,16.4],[41.8,17.8],[40.9,19.4],[39.2,21.4],[38.9,22.5],[37.9,24.3],[37.2,25.1],[35.7,27.4],[34.6,28.1],[34.9,29.5],[34.2,27.8],[33.6,28.6],[32.6,29.9],[32.3,31.2],[34.2,31.3],[34.6,32],[35,33.3],[35.5,34.5],[35.9,35.4],[36,36.6],[35.3,36.6],[34,36.2],[32.5,36.1],[30.6,36.7],[29.6,36.2],[28,36.8],[27.3,37.5],[26.4,38.3],[26.8,39],[26.2,39.5],[26.6,40.3],[26.2,40.7],[25.5,40.9],[24,40.7],[22.6,40.3],[22.8,39.4],[23.2,38.6],[24,38.2],[23.1,37.9],[23.1,36.5],[22.5,36.4],[21.7,36.8],[21.1,37.8],[21.6,38.3],[20.7,39.1],[20,39.7],[19.4,41.8],[18.5,42.5],[17,43.2],[15.9,43.6],[14.5,45.2],[13.6,45.7],[12.4,45.5],[12.2,44.5],[13.6,43.5],[14.2,42.4],[16.1,41.4],[17.9,40.6],[18.5,40.2],[17,39.6],[17.1,39],[16.6,38.4],[16.1,38],[15.7,38],[15.8,38.9],[15.6,40],[14.9,40.3],[14.3,40.8],[13.7,41.2],[12.2,41.8],[11.1,42.4],[10.5,43],[10.2,43.9],[8.8,44.4],[7.6,43.8],[6.2,43.1],[4.6,43.4],[3.1,43.1],[3.2,41.9],[2,41.2],[0.8,40.7],[-0.3,39.5],[0.2,38.7],[-0.7,37.6],[-1.6,37],[-2.1,36.7],[-4.4,36.7],[-5.4,36.1],[-6.3,36.6],[-7.4,37.2],[-8.9,37],[-8.8,38.4]],
  af:[[-5.9,35.8],[-5.3,35.9],[-4.4,35.2],[-2.2,35.1],[1,36.5],[3.2,36.8],[6.5,36.9],[8.6,36.9],[10.2,37.2],[11.1,36.8],[10.5,36.1],[11.1,35.2],[10.2,34.2],[10.4,33.6],[11.5,33.1],[13.2,32.9],[15.2,32.3],[16,31.3],[17.8,30.9],[19,30.3],[20,30.9],[20.1,32.2],[21.6,32.9],[23.2,32.6],[25.2,31.6],[27.4,31.4],[29,30.9],[30.9,31.5],[32.3,31.2],[32.6,29.9],[33.4,28.3],[34.1,26.9],[35,24.6],[35.6,23.1],[36.9,21.9],[37.2,20.3],[37.5,18.6],[38.6,17.9],[39.2,16],[40,15.2],[41.2,14.4],[42.3,13.2],[43.3,12.2],[43.5,11.3],[44.6,10.4],[46,10.7],[48.5,11.2],[51.2,11.8],[51,10.4],[50.6,9.2],[49.4,6.8],[48,4.6],[46.6,2.9],[44,1.1],[42.1,-0.6],[40.9,-2.2],[39.6,-4.4],[38.9,-6.5],[39.4,-8.2],[39.8,-10.1],[40.5,-11.6],[40.6,-14.2],[40.6,-15.6],[39.4,-16.8],[37.4,-17.9],[35.6,-20],[35.5,-22.1],[35.5,-24.1],[33,-25.5],[32.8,-26.8],[32.4,-28.7],[31.3,-29.4],[30,-31.3],[28.2,-32.7],[26.4,-33.7],[25.2,-33.8],[23.6,-33.9],[22.2,-34.1],[20,-34.8],[18.8,-34.2],[18.3,-33.5],[17.9,-31.7],[17,-29.3],[16.3,-28.5],[15.2,-26.9],[14.7,-25.4],[14.3,-22.6],[13.4,-20.9],[12.6,-19.1],[11.8,-17.3],[11.7,-15.8],[12.2,-14.4],[13.1,-12.4],[13.7,-11.3],[13.2,-9.4],[12.3,-6.9],[12.2,-5.8],[11.9,-5],[11.1,-3.9],[9.8,-2.5],[9.3,-0.9],[9.5,1],[9.8,3.1],[8.9,4.1],[8.5,4.5],[7,4.4],[5.9,4.3],[4.5,6.3],[2.7,6.3],[1.9,6.1],[0.9,5.9],[-1.6,5],[-2.9,5],[-4.6,5.2],[-7.5,4.4],[-9,4.9],[-10.8,6.3],[-11.6,7],[-13.1,8.2],[-13.3,9.5],[-14.6,10.7],[-15.2,11.2],[-16.6,12.3],[-16.8,13.5],[-17.5,14.7],[-16.9,16],[-16.3,17.2],[-16.1,18.6],[-16.4,19.6],[-16.9,21.2],[-16.3,22.6],[-15.1,24.5],[-14.4,26.2],[-13.1,27.6],[-11.4,28.4],[-10,29.3],[-9.6,30.4],[-9.8,31.5],[-8.5,33.3],[-6.9,34.1],[-6.2,35.3]],
  au:[[113.6,-22],[113.5,-24.5],[114.1,-26.5],[114.9,-29.2],[115.1,-31.6],[115.7,-33.6],[115,-34.3],[116.6,-35],[117.9,-35.1],[120,-33.9],[123.5,-33.9],[124.3,-32.9],[126.2,-32.3],[129,-31.6],[131.3,-31.5],[132.8,-32],[134.3,-32.8],[135.2,-34.5],[135.9,-34.9],[136.8,-33.6],[137.8,-32.6],[137.7,-34],[137.2,-35.3],[138.5,-35.5],[139.6,-36.5],[139.9,-37.4],[140.6,-38],[142.2,-38.4],[143.5,-38.8],[144.6,-38.2],[146.2,-39.1],[147.5,-38],[149.9,-37.5],[150.1,-36.2],[150.8,-34.8],[151.3,-33.6],[152.5,-32.3],[153.1,-30.4],[153.6,-28.6],[153.2,-26.5],[153.1,-25.3],[151.8,-24],[150.8,-22.6],[149.6,-22.3],[148.7,-20.6],[147.4,-19.4],[146.2,-18.7],[145.9,-17],[145.3,-15],[144.6,-14.3],[143.8,-14.1],[143.5,-12.5],[142.5,-10.7],[141.7,-12.9],[141.6,-15.4],[141.4,-16.9],[140.6,-17.6],[139.3,-17.4],[137.8,-16.4],[136.6,-15.7],[135.6,-15],[135.9,-13.7],[136.7,-12.3],[135.6,-12],[133.6,-11.7],[132.3,-11.2],[130.9,-12.4],[130.3,-13.4],[129.6,-14.9],[128.4,-14.9],[127.2,-14],[125.9,-14.3],[125,-15.1],[123.6,-16.2],[122.2,-17.2],[121.7,-18.6],[120.1,-19.9],[118.6,-20.3],[117.2,-20.7],[115.5,-21.5]],
  isl:[
    [[-61.8,66.6],[-64,65.4],[-65.5,62.9],[-68,62.4],[-71.5,63.5],[-74,64.7],[-77,65.4],[-73.5,66.8],[-73,68.3],[-77,69.5],[-80,70],[-88,70.3],[-89.5,71.8],[-84.5,73.5],[-80,73.6],[-76,72.6],[-72,71.6],[-68,70.6],[-66.8,69.4],[-63.5,67.6]],
    [[-80,76.3],[-75,77.7],[-73,78.7],[-66,80.3],[-62,82],[-70,82.8],[-82,82.8],[-91,81.3],[-90,79.5],[-86,77.8],[-89,76.6],[-84,76.3]],
    [[-80,74.6],[-88,74.4],[-92,75.2],[-90,76.6],[-81,76.4]], [[-118,71],[-117,72.8],[-112,73.2],[-105,73.6],[-101.5,72.3],[-101,70.2],[-105,68.9],[-112,68.6],[-117,69.6]],
    [[-125.5,71.6],[-125,74],[-120,74.5],[-115.6,73.3],[-119.5,71.6],[-123.5,71]], [[-117,75.3],[-106,76],[-100,76.3],[-98,75],[-108,74.6],[-114,74.6]],
    [[-98,72.3],[-95,74],[-91,73.7],[-90.5,72.5],[-94,71.8]], [[-86,64],[-80.5,63.6],[-81,65],[-84,65.8],[-87,65.2]],
    [[-84.9,21.9],[-84,22.7],[-82,23.1],[-80,23.1],[-77.7,21.9],[-75.7,21.1],[-74.2,20.2],[-75.6,19.9],[-77.7,19.9],[-78,20.7],[-80.5,21.8],[-82.7,21.6],[-83.8,22]],
    [[-74.4,18.4],[-73.2,19.9],[-71.3,19.9],[-69.7,19.3],[-68.4,18.6],[-69.9,18.2],[-71.4,17.6],[-72.8,18.2]],
    [[-22.7,63.9],[-24,64.9],[-22.3,65.3],[-24.3,65.6],[-23.5,66.2],[-21.7,66.2],[-20,66.1],[-18,66.2],[-16,66.5],[-14.6,66.3],[-14.6,65.4],[-13.6,65.1],[-14.9,64.3],[-16.9,63.8],[-18.7,63.4],[-21,63.8]],
    [[-5.7,50.1],[-3.4,50.6],[-1,50.7],[1.4,51.2],[1.7,52.7],[0.2,53.5],[-0.6,54.5],[-1.6,55.6],[-2.1,56.6],[-1.8,57.6],[-3.4,58.6],[-5,58.6],[-5.8,57.5],[-5.6,56.4],[-6.1,55.6],[-4.8,54.8],[-3.2,54.9],[-3.2,53.8],[-2.9,53.3],[-4.6,53.3],[-4.6,52.8],[-4.1,52.4],[-5.2,51.8],[-3.1,51.5],[-4.3,51.2],[-5.1,51]],
    [[-6,52.2],[-6,53.4],[-6.2,54],[-5.7,54.6],[-6.3,55.2],[-7.3,55.4],[-8.3,55.1],[-8.6,54.3],[-10,54.2],[-9.9,53.4],[-9.4,52.6],[-10.3,51.8],[-9.6,51.5],[-8,51.7],[-6.4,52.2]],
    [[12.4,37.8],[15.6,38.3],[15.1,36.7],[12.7,37.6]], [[8.4,40.9],[9.5,41.2],[9.7,40],[9.6,39.1],[8.5,38.9],[8.4,39.9]], [[8.6,41.7],[9.4,42.9],[9.6,42.2],[9.2,41.4]],
    [[11,78.6],[13,79.8],[16.5,80],[20,80.5],[27,80.1],[23,78.8],[21.5,78],[18.5,77.3],[16.5,76.6],[14.5,77.6]],
    [[51.6,71.4],[53,70.7],[55.5,70.6],[57.5,70.7],[56,71.6],[56.2,72.6],[57.5,73.6],[59,74.4],[61,75.2],[64,76],[68.5,76.9],[66,77],[62,76.6],[59,76],[57,75.4],[55.8,74.5],[54.5,73.5],[53.2,72.7],[52.2,72]],
    [[96,79.5],[99.5,80.7],[104.5,79.4],[102,78.5],[98,78.8]], [[136,75.5],[140,75.9],[143,75.5],[148,75.1],[146,74.2],[140,74],[136.5,74.7]],
    [[130,31.3],[129.7,33.1],[130.9,34],[131.8,34.7],[133,35.5],[134.7,35.6],[135.9,35.7],[136.8,37.2],[137.4,36.8],[138.6,37.9],[139.6,38.8],[140,40.2],[140.3,41.2],[141.5,41.4],[141.5,40.5],[142,39.4],[141.1,38.3],[140.9,36.9],[140.6,35.6],[139.8,35],[138.8,34.7],[137,34.6],[136.8,34.3],[135.8,33.5],[135.1,33.9],[134.6,33.4],[133.2,33.4],[132.4,32.9],[131.7,31.5],[131.1,31.3]],
    [[140,41.5],[140,42.6],[141.4,43.3],[141.7,44.6],[141.9,45.5],[143.1,44.6],[144.7,44],[145.6,43.3],[144.2,42.9],[143.3,42],[141.7,42.6],[140.9,41.7]],
    [[142,46],[142.8,46.6],[143.4,46.6],[142.9,47.8],[143.1,49.2],[144.6,48.9],[144.2,49.6],[143.4,51.6],[143.2,52.6],[143,54.2],[142.7,54.4],[142.3,53.5],[141.8,52],[142.2,50.5],[141.9,48.7],[142.1,47.2]],
    [[121.9,25.1],[121.4,23],[120.8,21.9],[120.1,23],[120.7,24.5]], [[108.7,19.2],[110.5,20.1],[111,19.6],[110.3,18.4],[109.2,18.3]],
    [[79.9,9.8],[80.6,9.4],[81.8,7.4],[81.6,6.4],[80.6,5.9],[80,6.4],[79.8,8]],
    [[120.6,18.5],[122.3,18.5],[122.2,17],[121.6,15.9],[122,14.2],[124.1,13],[123.3,13.2],[122.5,13.9],[120.6,13.9],[120.6,14.8],[119.8,15.8],[120.4,16.6]],
    [[122,7],[122.8,7.9],[123.9,8.1],[124.6,8.9],[125.6,9.8],[126.6,7.3],[126.2,6.3],[125.4,5.6],[124.2,6.2],[123.4,7.6]],
    [[109.6,1.9],[110.4,1.7],[111.2,2.6],[113,3.2],[114.2,4.6],[115.4,5.3],[116.7,6.9],[117.7,6.4],[119.2,5.4],[118.4,4.9],[118,4.1],[117.8,2],[118.9,1],[117.9,0.8],[117.5,-0.8],[116.5,-1.8],[116.6,-3.4],[116,-3.9],[114.5,-3.5],[113,-3.1],[111.8,-3.5],[110.2,-2.9],[110,-1.7],[109.1,-0.5],[109.1,0.5]],
    [[95.3,5.6],[97.5,5.2],[98.4,4.2],[99.7,3.2],[100.6,2.1],[101.5,1.7],[103.1,0.4],[103.8,-1],[104.9,-2.3],[106.1,-3.1],[105.8,-5.8],[104.6,-5.9],[103.9,-5],[102.6,-4.2],[101.4,-2.8],[100.2,-0.8],[99.3,0.2],[98.7,1.6],[97.7,2.5],[96.4,3.9]],
    [[105.2,-6.8],[106,-5.9],[108.3,-6.3],[110.4,-6.9],[111.7,-6.7],[112.6,-6.9],[114.4,-7.6],[114.4,-8.6],[112,-8.4],[110,-8.1],[108,-7.7],[106.4,-7.4]],
    [[119.4,-5.5],[119.6,-3.5],[118.9,-2.7],[119.8,-0.8],[120.3,0.5],[121,1.3],[123,0.9],[124.5,0.4],[125.2,1.6],[124.4,0.9],[123.3,0.4],[121.5,0.5],[120.6,-0.4],[121.6,-1],[123.4,-0.9],[122.5,-1.7],[121.3,-1.9],[122,-3],[122.8,-4.6],[122,-4.9],[121.3,-4.2],[120.9,-2.7],[120.3,-2.9],[120.4,-5.5]],
    [[131,-1.4],[132.3,-0.4],[134,-0.8],[134.2,-2.4],[135.5,-3.4],[137.5,-1.6],[138.8,-1.6],[141,-2.6],[144.5,-3.8],[145.8,-5.4],[147.5,-6.2],[147.7,-8],[148.8,-9.1],[150.6,-10.6],[149.3,-10.3],[147.4,-10.1],[146.1,-8.1],[144.4,-7.6],[143.3,-8.6],[143.2,-9.1],[141,-9.1],[139.4,-8.1],[138.1,-8.3],[137.8,-5.4],[135.8,-4.5],[134,-4],[132.8,-4.1],[132,-2.9],[133.4,-2.3],[131.8,-1.6]],
    [[144.7,-40.7],[146.6,-41.1],[148.3,-40.9],[148.2,-42.1],[147.5,-43.2],[146.1,-43.5],[145.2,-42.3]],
    [[172.7,-34.4],[174.3,-35.6],[175.2,-36.6],[176,-37.6],[177.5,-38],[178.5,-37.7],[177.9,-39.2],[176.9,-39.4],[176.2,-40.6],[175.2,-41.6],[174.7,-41.3],[175.1,-40.1],[174.4,-39.6],[173.8,-39.2],[174.6,-38.6],[174.5,-37.1],[173.5,-35.4]],
    [[172.7,-40.5],[173.9,-40.9],[174.3,-41.7],[173.4,-42.6],[172.7,-43.8],[171.3,-44.4],[170.6,-45.9],[169.3,-46.6],[166.6,-46.1],[166.9,-45.2],[168.4,-44],[170.6,-42.8],[171.6,-41.7]],
    [[49.3,-12],[50.2,-14.4],[50.5,-15.5],[49.8,-17],[49.4,-18.5],[48.5,-20.6],[47.6,-23.4],[47,-24.9],[45.4,-25.5],[44,-24.9],[43.6,-23.4],[43.3,-21.7],[44.3,-20.2],[44.4,-18.6],[44,-17],[44.4,-16.2],[45.6,-15.9],[47,-15.2],[47.8,-14],[48.9,-12.6]]],
  lakes:[
    [[27.9,42.6],[28.6,43.6],[28.8,44.6],[29.7,45.3],[30.7,46.5],[31.8,46.6],[33.6,46.1],[32.6,45.4],[33.5,44.5],[34.5,44.6],[35.5,45.1],[36.6,45.4],[37.5,44.8],[38.2,44.4],[39.7,43.5],[41.5,42.2],[41.6,41.6],[40.5,41],[39,41],[37,41.2],[35.5,41.7],[34,42],[33,41.9],[31.4,41.3],[29.2,41.2],[28,41.8]],
    [[46.9,44.8],[47.5,45.6],[49.1,46.4],[51.2,47.1],[53.1,46.8],[53.2,45.3],[51.3,44.5],[50.8,44.1],[51.4,43.1],[52.7,42.6],[52.9,41.2],[54.1,40.6],[53.6,39.5],[53.9,37.3],[51.5,36.8],[50.1,37.4],[49,38.4],[49.4,39.5],[49.7,40.3],[50.4,40.4],[49.5,40.9],[48.6,41.8],[47.7,42.9],[47.5,43.8]]]
};
function worldMap(parent,x,y,s,o={}){
  const {tone='var(--land)', lon0=0, sea='var(--white)', frame=false, lw=2.4} = o;
  const g=G(parent,x,y,s,{},lw), R=82, K=Math.PI/180, M=lat=>1.25*Math.log(Math.tan(Math.PI/4+.4*lat*K));
  const yT=-M(84)*R, yB=-M(-58)*R, yc=(yT+yB)/2, w=+(2*Math.PI*R).toFixed(1), h=+(yB-yT).toFixed(1);
  const raw=(lon,lat)=>[(lon-lon0)*K*R, -M(lat)*R-yc];
  const xy=(lon,lat)=>{ const [px,py]=raw(((lon-lon0+540)%360)-180+lon0,lat); return [+px.toFixed(1), +py.toFixed(1)]; }; g.xy=xy;
  const mx=w/2+14, my=h/2+14, cl=([px,py])=>[Math.max(-mx,Math.min(mx,px)), Math.max(-my,Math.min(my,py))];
  const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'rect',{x:-w/2, y:-h/2, width:w, height:h});
  const view=el(g,'g',{'clip-path':`url(#${id})`});
  if(frame) F(view, rectD(-w/2-4,-h/2-4,w+8,h+8), sea);
  const draw=(q,pts,fill)=>{ for(const k of [-360,0,360]){ const pp=pts.map(([a,b2])=>raw(a+k,b2)); if(!pp.some(([px])=>Math.abs(px)<w/2+2)) continue;
    P(q, _geoD(pp.map(cl)), fill); } };
  g.land=el(view,'g'); for(const pts of [_WORLD.na,_WORLD.gl,_WORLD.sa,_WORLD.eu,_WORLD.af,_WORLD.au,..._WORLD.isl]) draw(g.land,pts,tone);
  g.lakes=el(view,'g'); for(const pts of _WORLD.lakes) draw(g.lakes,pts,sea);
  g.pt={nevada:xy(-116.05,37.1), livermore:xy(-121.77,37.68), wake:xy(166.63,19.28), moscow:xy(37.62,55.75), arctic:xy(54.8,73.4), novaya:xy(54.8,73.4),
    barents:xy(40,72.5), nyonoksa:xy(39.22,64.65), severodvinsk:xy(39.83,64.56), washington:xy(-77.04,38.9)};
  g.wake=el(view,'g'); P(g.wake, circleD(g.pt.wake[0],g.pt.wake[1],1.8),tone,'d');
  if(frame) P(g, rectD(-w/2,-h/2,w,h),'none','d');
  return g;
}

/* ---- мапа Білого моря ---- */
// whiteSeaMap: Біле море, Кольський півострів і південь Баренцевого в рамці w × h (типово 480 × 256 — рівно в mapSheet 560×316 при s = 1), (0,0) — центр, усе за рамкою обрізано.
// Опції: sea (white), land (land), labels — підписи морів (WHITE SEA, BARENTS SEA), cities — точки й назви NYONOKSA, SEVERODVINSK, ARKHANGELSK.
// Групи: g.land (суходіл і острови) · g.sea · g.rivers · g.labels · g.cities (точки) · g.names (назви міст; g.name.nyonoksa … — кожна окремо);
// g.xy(lon, lat) → [x,y]; g.pt: nyonoksa, severodvinsk, arkhangelsk, onega, murmansk, kandalaksha, whiteSea, barents (точки підписів морів).
function whiteSeaMap(parent,x,y,s,o={}){
  const {w=480, h=256, sea='var(--white)', land='var(--land)', labels=true, cities=true, lw=2.4} = o;
  const g=G(parent,x,y,s,{},lw), lon0=39.3, lat0=66.7, kx=22, ky=44;
  const xy=(lon,lat)=>[+((lon-lon0)*kx).toFixed(1), +((lat0-lat)*ky).toFixed(1)]; g.xy=xy;
  const mx=w/2+14, my=h/2+14, xyc=(lon,lat)=>{ const [px,py]=xy(lon,lat); return [Math.max(-mx,Math.min(mx,px)), Math.max(-my,Math.min(my,py))]; };
  const L=pts=>_geoD(pts.map(([a,b2])=>xyc(a,b2))), Lo=pts=>_geoD(pts.map(([a,b2])=>xyc(a,b2)),false);
  const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'rect',{x:-w/2, y:-h/2, width:w, height:h});
  const view=el(g,'g',{'clip-path':`url(#${id})`});
  g.land=el(view,'g'); F(g.land, rectD(-w/2-4,-h/2-4,w+8,h+8), land);
  g.rivers=el(view,'g');
  for(const pts of [[[40.55,64.58],[40.8,64.35],[41.3,64.05],[41.9,63.75],[42.6,63.45]], [[38.05,63.95],[38.25,63.7],[38.55,63.45],[38.7,63.2]], [[44.2,65.92],[44.6,65.6],[45.2,65.3],[45.8,65.1]]])
    _Ls(g.rivers, Lo(pts), sea, 1.1);
  g.sea=el(view,'g');
  P(g.sea, L([[26,72],[53,72],[53,68.65],[51.5,68.45],[50.2,68.3],[49,67.75],[48,67.65],[47.3,67.3],[46.6,66.95],[45.8,67.3],[45.1,67.75],[44.4,68.25],[43.3,68.65],[43.5,68.3],[43.9,67.85],
    [44.15,67.3],[43.95,66.85],[44.25,66.4],[44.15,65.95],[43.5,66.12],[42.8,66.45],[42.1,66.42],[41.4,66.12],[40.8,65.85],[40.4,65.45],[40.5,65],[40.6,64.7],[40.1,64.57],[39.8,64.6],[39.2,64.68],
    [38.6,64.82],[37.9,64.97],[37.2,65.17],[36.75,64.95],[37,64.6],[37.6,64.25],[38.05,63.95],[37.3,63.85],[36.4,64],[35.6,64.25],[34.85,64.45],[34.65,64.75],[34.55,65],[34.4,65.4],[34.75,65.85],
    [34.3,66.15],[33.5,66.45],[32.9,66.75],[32.45,67.12],[33.3,66.95],[34.3,66.66],[35.4,66.42],[36.6,66.27],[37.7,66.12],[38.8,66.06],[39.6,66.18],[40.25,66.42],[40.9,66.8],[41.25,67.15],
    [41,67.6],[40.4,67.95],[39.75,68.15],[38.5,68.35],[37,68.75],[35.5,69.08],[34,69.25],[33.5,69.3],[33.2,69.05],[33,69],[33,69.25],[32.2,69.55],[31,69.75],[30,69.8],[28.5,70.1],[26,70.3]]), sea);
  g.islands=el(view,'g');
  for(const pts of [[[35.45,65.1],[35.8,65.2],[36.1,65.05],[35.85,64.95],[35.5,64.98]], [[42.4,66.72],[42.7,66.8],[42.75,66.68],[42.5,66.62]], [[48.2,69],[48.7,69.5],[49.6,69.45],[49.9,69.05],[49.3,68.75],[48.6,68.8]]])
    P(g.islands, L(pts), land);
  Ld(view,`M ${xy(35.6,69.55).join(' ')} q 5 -4 10 0 q 5 -4 10 0 M ${xy(47.2,68.6).join(' ')} q 5 -4 10 0`);   // хвилі
  g.pt={nyonoksa:xy(39.22,64.65), severodvinsk:xy(39.83,64.56), arkhangelsk:xy(40.54,64.54), onega:xy(38.1,63.9), murmansk:xy(33.08,68.97), kandalaksha:xy(32.4,67.15),
    whiteSea:xy(37.6,65.62), barents:xy(44.4,69.3)};
  g.labels=el(view,'g',{},labels?'':'opacity:0');
  for(const [k,t] of [['whiteSea','WHITE SEA'],['barents','BARENTS SEA']]) TX(g.labels, g.pt[k][0], g.pt[k][1]+5, t, 15, {font:'Golos Text', weight:700, fill:'var(--hXD)', ls:3});
  g.cities=el(view,'g',{},cities?'':'opacity:0'); g.names=el(view,'g',{},cities?'':'opacity:0'); g.name={};
  for(const [k,t,dx,dy,an] of [['nyonoksa','NYONOKSA',-14,-10,'middle'],['severodvinsk','SEVERODVINSK',0,20,'middle'],['arkhangelsk','ARKHANGELSK',7,5,'start']]){
    const [px,py]=g.pt[k]; P(g.cities, circleD(px,py,3.4),'var(--ink)','d'); F(g.cities, circleD(px-1,py-1,1),'var(--white)');
    g.name[k]=TX(g.names, px+dx, py+dy, t, 12, {font:'Golos Text', weight:700, fill:'var(--ink)', anchor:an, ls:.5}); }
  P(g, rectD(-w/2,-h/2,w,h),'none','d');
  return g;
}

/* ---- ігровий HUD: смуга здоровʼя / витривалості і перемикач ---- */
// плашка як у statPanel: біла з тінню glass і тонкою внутрішньою рамкою; (0,0) — центр, w × h
function _hudPlate(q,w,h=76){ F(q, rrectD(-w/2+12,-h/2+14,w,h,18),'var(--glass)'); P(q, rrectD(-w/2,-h/2,w,h,18),'var(--white)'); P(q, rrectD(-w/2+12,-h/2+12,w-24,h-24,10),'none','d'); }
// hpBar: плашка HUD — підпис ліворуч (Golos, hXD), смуга як у statPanel (accent, нижня смужка accentDk, поділки), inf — знак ∞ праворуч; (0,0) — центр плашки, висота 76.
// Опції: label='STAMINA', value 0..1, inf, w (довжина смуги, 360), tone / toneDk (заливка). g.pose.value — T(hp.pose, {value: .2, duration: 1}, at); g.fill, g.inf, g.label, g.plate; g.barX = [x0, x1] смуги.
function hpBar(parent,x,y,s,o={}){
  const {label='STAMINA', value=1, inf=false, w=360, tone='var(--accent)', toneDk='var(--accentDk)', lw=3} = o;
  const g=G(parent,x,y,s,{},lw), lbw=Math.max(80,Math.round(String(label).length*23.5)), iw=inf?84:0, Wd=28+lbw+20+w+iw+28, x0=-Wd/2, bx=x0+28+lbw+20;
  g.plate=el(g,'g'); _hudPlate(g.plate,Wd);
  g.label=TX(g, x0+28+lbw, 11, String(label), 30, {font:'Golos Text', fill:'var(--hXD)', ls:2, anchor:'end'});
  P(g, rrectD(bx,-20,w,40,9),'var(--hL)','d');
  g.fill=el(g,'g'); P(g.fill, rrectD(bx,-20,w,40,9),tone); F(g.fill, rectD(bx+6,9,w-12,6),toneDk);
  for(let tx=bx+40; tx<bx+w-4; tx+=40) Lm(g.fill,`M ${tx} -14 L ${tx} 14`);
  g.inf=el(g,'g');
  if(inf){ const cx=bx+w+20+32; limb(g.inf,`M ${cx} 0 C ${cx+8} -15 ${cx+27} -15 ${cx+27} 0 C ${cx+27} 15 ${cx+8} 15 ${cx} 0 C ${cx-8} -15 ${cx-27} -15 ${cx-27} 0 C ${cx-27} 15 ${cx-8} 15 ${cx} 0 Z`,tone,7); }
  g.barX=[bx,bx+w]; let v=0;
  _pose(g,'value',()=>v,n=>{ v=Math.max(0,Math.min(1,+n||0)); g.fill.setAttribute('transform',`translate(${bx} 0) scale(${+v.toFixed(4)} 1) translate(${-bx} 0)`); }); g.pose.value=value;
  return g;
}
// toggle: перемикач у тій самій плашці — підпис, повзунок (accent, коли ON), слово ON / OFF; (0,0) — центр, висота 76.
// Опції: label='FRIENDLY FIRE', on, onText='ON', offText='OFF'. g.pose.on 0..1 — T(sw.pose, {on: 1, duration: .25}, at): кнопка їде, доріжка червоніє, слово міняється на середині;
// g.knob, g.track (червона доріжка), g.text, g.label, g.plate.
function toggle(parent,x,y,s,o={}){
  const {label='FRIENDLY FIRE', on=false, onText='ON', offText='OFF', lw=3} = o;
  const g=G(parent,x,y,s,{},lw), lbw=Math.max(80,Math.round(String(label).length*23.5)), tw=Math.max(onText.length,offText.length)*26+6, Wd=28+lbw+24+96+18+tw+28, x0=-Wd/2, sx=x0+28+lbw+24;
  g.plate=el(g,'g'); _hudPlate(g.plate,Wd);
  g.label=TX(g, x0+28+lbw, 11, String(label), 30, {font:'Golos Text', fill:'var(--hXD)', ls:2, anchor:'end'});
  P(g, rrectD(sx,-23,96,46,23),'var(--hL)');
  g.track=el(g,'g'); P(g.track, rrectD(sx,-23,96,46,23),'var(--accent)'); Lm(g.track,`M ${sx+16} -12 L ${sx+38} -12`);
  g.knob=el(g,'g'); P(g.knob, circleD(sx+23,0,17),'var(--white)'); Ld(g.knob,`M ${sx+19} -6 L ${sx+19} 6 M ${sx+27} -6 L ${sx+27} 6`);
  g.text=TX(g, sx+96+18, 12, offText, 34, {font:'Podkova', fill:'var(--hXD)', anchor:'start'});
  let v=0;
  _pose(g,'on',()=>v,n=>{ v=Math.max(0,Math.min(1,+n||0)); g.knob.setAttribute('transform',`translate(${+(v*50).toFixed(2)} 0)`); g.track.setAttribute('style',`opacity:${+v.toFixed(3)}`);
    const st=v>=.5; g.text.textContent=st?onText:offText; g.text.style.fill=st?'var(--accent)':'var(--hXD)'; });
  g.pose.on=on?1:0;
  return g;
}

/* ---- лом (Flying Crowbar) ---- */
// crowbar: сталевий лом, (0,0) — середина прямої частини, лежить горизонтально; праворуч — загнутий гак із розщепленим кігтем, ліворуч — зубило; ≈ 260 × 60.
// rot — нахил навколо (0,0), flip — дзеркало, tone (ironD). g.bar — стрижень із гаком, g.claw — кіготь. У руку: crowbar(fig.hand, 0, 0, .3, {rot: -80, lw: LWc / sФігурки}).
function crowbar(parent,x,y,s,o={}){
  const {rot=0, flip=false, tone='var(--ironD)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  g.bar=el(b,'g');
  P(g.bar,'M -114 -4.5 L -134 -1.6 L -134 1.6 L -114 4.5 Z',tone);
  limb(g.bar,'M -116 0 L 100 0 Q 124 0 124 -21 Q 124 -40 106 -43',tone,9); Lm(g.bar,'M -108 -1.6 L 96 -1.6');
  g.claw=el(b,'g'); P(g.claw,'M 110 -48.5 L 86 -52 L 95 -44 L 86 -36 L 110 -38.5 Z',tone);
  return g;
}

/* ---- денна пустеля (пара до nightDesert) ---- */
// dayDesert: готове тло, (0,0) — лівий верхній кут, w × h; horizon — частка висоти до обрію; sun, mountains — гори на обрії (два пасма), clouds — скільки хмар (kit cloud).
// g.sky, g.sun, g.clouds, g.mountains — [далеке, ближче], g.dunes — дюни (три смуги, як у nightDesert).
function dayDesert(parent,x,y,s,o={}){
  const {w=1920, h=1080, horizon=.62, sun=true, mountains=true, clouds=0, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), hz=h*horizon, f1=v=>Math.round(v*10)/10;
  g.sky=el(g,'g'); F(g.sky, rectD(-60,-60,w+120,hz+100),'var(--sky)'); F(g.sky, rectD(-60,f1(hz*.55),w+120,f1(hz*.45+40)),'var(--dusk3)');
  g.sun=el(g,'g'); if(sun){ const sx=f1(w*.8), sy=f1(hz*.3); F(g.sun, circleD(sx,sy,84),'var(--sunHalo)'); P(g.sun, circleD(sx,sy,50),'var(--sun)'); Lm(g.sun,`M ${f1(sx-30)} ${f1(sy-18)} Q ${f1(sx-20)} ${f1(sy-34)} ${f1(sx-2)} ${f1(sy-38)}`); }
  g.clouds=[]; for(let i=0;i<clouds;i++) g.clouds.push(cloud(g, f1(rr(w*.08,w*.66)), f1(rr(hz*.14,hz*.42)), f1(rr(.9,1.4))));
  g.mountains=[];
  if(mountains) [[hz+8,60,140,'var(--wall2)',1],[hz+12,36,80,'var(--stone)',.7]].forEach(([y0,a,bb,tone,k])=>{
    const q=el(g,'g'), hs=[]; g.mountains.push(q); let det='';
    for(let c=-60+rr(0,200); c<w+60; c+=rr(280,480)*k){ const H=rr(a,bb), Rw=rr(170,320)*k; hs.push([c,H,Rw]); det+=`M ${f1(c)} ${f1(y0-H*.92)} Q ${f1(c+rr(-14,14))} ${f1(y0-H*.6)} ${f1(c+rr(-30,30))} ${f1(y0-H*.3)} `; }
    let d=`M -60 ${f1(y0+30)}`;
    for(let xx=-60; ; xx=Math.min(w+60,xx+rr(24,46))){ let hh=10; for(const [c,H,Rw] of hs){ const t=1-Math.abs(xx-c)/Rw; if(t>0) hh=Math.max(hh,H*t); }
      d+=` L ${f1(xx)} ${f1(y0-hh*.88-rr(0,hh*.12+3))}`; if(xx>=w+60) break; }
    P(q, d+` L ${w+60} ${f1(y0+30)} Z`, tone); Ld(q, det); });
  g.dunes=[];
  [[hz,34,320,'var(--land)'],[hz+(h-hz)*.3,80,380,'var(--landDk)'],[hz+(h-hz)*.62,110,460,'var(--mudL)']].forEach(([y0,amp,step0,tone],j)=>{
    const q=el(g,'g'), m=Math.max(2,Math.round((w+120)/step0)), step=(w+120)/m; g.dunes.push(q); let d=`M -60 ${h+60} L -60 ${f1(y0)}`, c='';
    for(let i=0, xx=-60; i<m; i++, xx=f1(-60+i*step)){ const top=f1(y0-amp*(.4+.6*rnd())), e=f1(y0-amp*.1*rnd()); d+=` Q ${f1(xx+step*.42)} ${top} ${f1(xx+step)} ${e}`;
      if(j>0) c+=`M ${f1(xx+step*.2)} ${f1(top+(y0-top)*.56)} Q ${f1(xx+step*.4)} ${f1(top+6)} ${f1(xx+step*.62)} ${f1(top+(y0-top)*.5)} `; }
    P(q,d+` L ${w+60} ${h+60} Z`,tone); if(c) el(q,'path',{d:c, fill:'none'},'stroke:var(--hL);stroke-width:calc(var(--lw) * .55);stroke-linecap:round;opacity:.6'); });
  return g;
}

/* ==== Kit 1.10.0, частина 3 (шортс short-07 Sergeant York): гармата M247, трибуна VIP, рамка прицілу. Нових кольорів і товщин немає. ==== */

// yorkGun: зенітна гармата M247 «Sergeant York» (DIVAD) збоку — гусениця з 6 котками, корпус і башта leafDk, здвоєні стволи ironD, пошуковий радар і тарілка супроводу.
// Ніс ЛІВОРУЧ (flip — праворуч, дзеркало); (0,0) — земля під серединою корпусу, корпус ≈ 780 (зі стволами на 0° ≈ 970) × 410 (s 1); у вертикалі на загальних планах s ≤ .8.
// elev — стартовий кут стволів, градуси (0 — рівно вздовж землі, + — угору); підйом: T(gun.barrels, {rotation: 30, svgOrigin: '-140 -270'}, at).
// bare — без стволів і радарів (g.barrels, g.search, g.dish існують, але opacity 0 — «збирання» на очах).
// Частини: g.body (усе, крім тіні: віддача/сплющення навколо '0 0'), g.track, g.hull, g.turret, g.hatch (кришка люка; g.hole — темний отвір під нею, opacity 0),
// g.lights (2 лампи на даху, opacity 0), g.barrels (обидва стволи разом зі спалахом), g.rodFar / g.rodNear (кожен ствол окремо — впасти з неба: y + rotation навколо '-140 -270'),
// g.flash (2 спалахи на дулах, у g.barrels — їдуть зі стволами; opacity 0), g.mask (маска стволів), g.search (пошуковий радар на щоглі: «крутиться» — у live()
// gsap.set(gun.search, {scaleX: Math.cos(g * 3), svgOrigin: '90 -390'})), g.dish (тарілка супроводу; g.dishLight — червоне «око», opacity 0), g.shadow.
// Точки: g.pivot = [-140,-270] (вісь стволів), g.dishXY = [-120,-350], g.searchXY = [90,-390]; g.muzzleXY() → [x,y] дула ближнього ствола за поточним кутом — у координатах шару гармати.
function yorkGun(parent,x,y,s,o={}){
  const {flip=false, elev=0, bare=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  g.shadow=F(b, ellD(0,0,420,16),'var(--landDk)');
  g.body=el(b,'g'); const q=g.body;
  g.track=el(q,'g'); P(g.track, rrectD(-370,-95,740,95,45),'var(--ironD)');
  [-280,-170,-60,50,160,270].forEach(wx=>{ P(g.track, circleD(wx,-45,32),'var(--ironM)'); P(g.track, circleD(wx,-45,10),'var(--ironL)','d'); });
  g.hull=el(q,'g'); P(g.hull, polyD([[-390,-95],[-330,-200],[330,-200],[380,-95]]),'var(--leafDk)');
  Ld(g.hull,'M -360 -130 L 350 -130 M -340 -165 L 340 -165');
  P(g.hull, rectD(260,-230,90,30),'var(--leaf)'); Ld(g.hull,'M 305 -230 L 305 -200');                                   // ящик ЗІП на кормі
  g.turret=el(q,'g'); P(g.turret, polyD([[-170,-200],[-130,-330],[170,-330],[190,-200]]),'var(--leafDk)');
  Ld(g.turret,'M -100 -250 L 150 -250');
  g.hole=F(g.turret, ellD(40,-335,40,10),'var(--ironXD)'); g.hole.setAttribute('style','opacity:0');
  g.hatch=el(g.turret,'g'); P(g.hatch, ellD(40,-335,40,10),'var(--leaf)');
  g.lights=el(g.turret,'g',{},'opacity:0'); F(g.lights, circleD(90,-342,6),'var(--accent)'); F(g.lights, circleD(124,-338,6),'var(--sun)');
  g.barrels=el(q,'g');
  g.rodFar=el(g.barrels,'g'); limb(g.rodFar,'M -140 -292 L -560 -292','var(--ironM)',16); P(g.rodFar, rectD(-575,-304,30,24),'var(--ironM)');
  g.rodNear=el(g.barrels,'g'); limb(g.rodNear,'M -140 -270 L -560 -270','var(--ironD)',16); P(g.rodNear, rectD(-575,-282,30,24),'var(--ironD)');
  Lm(g.rodNear,'M -540 -274 L -170 -274');
  g.flash=el(g.barrels,'g',{},'opacity:0');
  [[-592,-292],[-592,-270]].forEach(([fx,fy])=>{ P(g.flash, polyD(starPts(fx,fy,36,15,6)),'var(--sun)'); F(g.flash, polyD(starPts(fx,fy,18,8,6)),'var(--paper)'); });
  g.mask=el(q,'g'); P(g.mask, rectD(-170,-300,60,70),'var(--ironD)');
  g.search=el(q,'g'); limb(g.search,'M 90 -330 L 90 -390','var(--ironD)',6);
  P(g.search, rectD(-10,-410,200,40),'var(--ironM)'); Lm(g.search,'M 5 -398 L 175 -398');
  g.dish=el(q,'g'); P(g.dish, circleD(-120,-350,40),'var(--ironL)'); P(g.dish, circleD(-120,-350,24),'var(--ironD)','d');
  g.dishLight=el(g.dish,'g',{},'opacity:0'); P(g.dishLight, circleD(-120,-350,24),'var(--accent)','d');
  if(elev) gsap.set(g.barrels,{rotation:elev, svgOrigin:'-140 -270'});
  if(bare) [g.barrels,g.search,g.dish].forEach(e=>e.setAttribute('style','opacity:0'));
  g.pivot=[-140,-270]; g.dishXY=[-120,-350]; g.searchXY=[90,-390];
  g.muzzleXY=()=>{ const a=(+gsap.getProperty(g.barrels,'rotation')||0)*Math.PI/180, d=450, mx=-140-d*Math.cos(a), my=-270-d*Math.sin(a);
    return [+(x+(flip?-mx:mx)*s).toFixed(1), +(y+my*s).toFixed(1)]; };
  return g;
}

// vipStand: трибуна VIP — три дерев'яні яруси wood/woodDk, фестони paper/accent, поручень, тент awning на двох стовпах, прапорці FLAG_US, табличка VIP.
// (0,0) — земля під серединою, ширина 450, ≈ 372 заввишки з прапорцями (s 1). Фігурок у трибуні немає — сцена ставить їх сама в «ряди»:
//   g.rowBack — задній ряд (за середнім ярусом), g.rowFront — передній (за поручнем, фестонами й табличкою); g.seats = {back: [[-100,-180],[100,-180]], front: [[-150,-60],[-50,-60],[50,-60],[150,-60]]}.
//   Фігурка s 1.4 усередині трибуни: person(st.rowFront, ...st.seats.front[0], 1.4, 'peaked', false, false, LWc / (sТрибуни * 1.4), {outfit: 'uniform', coat: 'var(--ironD)', mood: 'calm'}).
// cups:true — два паперові стаканчики на поручні (g.cups — [лівий, правий]; кожен — окрема група, низ на g.cupXY[i]: перекинути rotation навколо цієї точки).
// text — напис на табличці (типово 'VIP'). g.sign — табличка, g.tiers — яруси [нижній, середній, верхній], g.rail — поручень із фестонами, g.roof — тент і прапорці, g.posts, g.shadow.
function vipStand(parent,x,y,s,o={}){
  const {cups=false, text='VIP', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  g.shadow=F(g, ellD(0,0,270,12),'var(--landDk)');
  g.posts=el(g,'g'); limb(g.posts,'M -215 -330 L -215 0','var(--ironD)',6); limb(g.posts,'M 215 -330 L 215 0','var(--ironD)',6);
  g.roof=el(g,'g'); awning(g.roof,-225,-330,450);
  flagTile(g.roof,-225,-372,.8,{stripes:FLAG_US}); flagTile(g.roof,185,-372,.8,{stripes:FLAG_US});
  g.tiers=[]; const tier=(ty,w,tone)=>{ const t=el(g,'g'); P(t, rectD(-w/2,ty,w,60),tone); g.tiers.unshift(t); return t; };
  tier(-180,370,'var(--wood)');
  g.rowBack=el(g,'g');
  tier(-120,410,'var(--woodDk)');
  tier(-60,450,'var(--wood)');
  g.rowFront=el(g,'g');
  g.rail=el(g,'g');
  for(let i=0;i<5;i++) P(g.rail, `M ${-225+i*90} -60 A 45 45 0 0 0 ${-135+i*90} -60 Z`, i%2?'var(--accent)':'var(--paper)');
  limb(g.rail,'M -215 -72 L 215 -72','var(--woodDk)',4);
  g.cupXY=[[-90,-72],[110,-72]]; g.cups=[];
  if(cups) g.cups=g.cupXY.map(([cx,cy])=>{ const c=el(g,'g'); P(c, rectD(cx-7,cy-20,14,20),'var(--paper)'); Ld(c,`M ${cx-7} ${cy-13} L ${cx+7} ${cy-13}`); return c; });
  g.seats={back:[[-100,-180],[100,-180]], front:[[-150,-60],[-50,-60],[50,-60],[150,-60]]};
  g.sign=el(g,'g'); P(g.sign, rrectD(-70,-50,140,56,8),'var(--paper)');
  TX(g.sign,0,-7,text,text.length>4?Math.round(44*4/text.length):44,{font:'Podkova', fill:'var(--ink)'});
  return g;
}

// targetBrackets: червона рамка прицілу — 4 кутики-«Г» без заливки (товщина lw = 10 px, плече arm = 44), колір accent; (x,y) — центр рамки, w × h — її розмір.
// g.corners — [лівий верхній, правий верхній, лівий нижній, правий нижній], кожен окремо (кут кутика — у (0,0) групи, група стоїть на куті рамки: твінити x/y).
// Стиснути на ціль: g.move(at, x, y, w, h, d=.3, ease='power2.inOut') → кінець (твіни ставить сама, по одному на кутик); одразу: g.place(x, y, w, h) (у SET);
// g.pos(x, y, w, h) → 4 точки кутів. color — лише токен палітри ('var(--accent)' типово). Рамку ставити в шар під камерою; у HUD — на hudLayer().
function targetBrackets(parent,x,y,w,h,o={}){
  const {color='var(--accent)', arm=44, lw=10} = o;
  const g=el(parent,'g');
  g.pos=(cx,cy,bw,bh)=>[[cx-bw/2,cy-bh/2],[cx+bw/2,cy-bh/2],[cx-bw/2,cy+bh/2],[cx+bw/2,cy+bh/2]];
  const p0=g.pos(x,y,w,h);
  g.corners=[[1,1],[-1,1],[1,-1],[-1,-1]].map(([sx,sy],i)=>{ const c=el(g,'g',{transform:`translate(${p0[i][0]} ${p0[i][1]})`});
    el(c,'path',{d:`M ${sx*arm} 0 L 0 0 L 0 ${sy*arm}`, fill:'none'},`stroke:${color};stroke-width:${lw}px;stroke-linecap:square;stroke-linejoin:miter`); return c; });
  g.place=(cx,cy,bw,bh)=>{ g.pos(cx,cy,bw,bh).forEach((p,i)=>gsap.set(g.corners[i],{x:p[0], y:p[1]})); return g; };
  g.move=(at,cx,cy,bw,bh,d=.3,ease='power2.inOut')=>{ g.pos(cx,cy,bw,bh).forEach((p,i)=>T(g.corners[i],{x:p[0], y:p[1], duration:d, ease, data:i?'leg':undefined},at)); return at+d; };
  return g;
}

/* ==== Kit 1.11.0 (відео 07 про U-2, 1960; рішення власника): срібний долар, вимикач заряду, трибуна, мольберт, мапа Євразії, газета, орден Червоного Прапора,
   Срібна зірка, ферменний міст Глінікке, пускова SA-2, тла «зала Верховної Ради» і «зала суду». Нових кольорів і товщин немає; старе не змінено. ==== */
const _f111=v=>Math.round(v*10)/10;
// відкидна кришка в площині кадру: масштаб по осі ('x' — завіса вертикальна в at, 'y' — горизонтальна в at) від 1 до −0,93; на півдорозі лице (front) ховається, видно зворот (back)
function _hinge111(q,front,back,axis,at,v){ const c=+Math.cos(Math.max(0,Math.min(1,+v||0))*Math.PI*.88).toFixed(4), t=_f111(at*(1-c));
  q.setAttribute('transform', axis==='x' ? `matrix(${c} 0 0 1 ${t} 0)` : `matrix(1 0 0 ${c} 0 ${t})`);
  front.setAttribute('style',c<0?'opacity:0':''); back.setAttribute('style',c<0?'':'opacity:0'); }
// напис, що не вміщається в maxW, стискається (textLength); міряється ще раз, коли шрифти довантажились
function _fit111(t,maxW){ const fit=()=>{ try{ t.removeAttribute('textLength'); t.removeAttribute('lengthAdjust'); const L=t.getComputedTextLength();
    if(L>maxW){ t.setAttribute('textLength',_f111(maxW)); t.setAttribute('lengthAdjust','spacingAndGlyphs'); } }catch(e){} };
  fit(); if(document.fonts && document.fonts.ready) document.fonts.ready.then(fit); return t; }

/* ---- срібний долар Пауерса ---- */
// silverDollar: порожнистий срібний долар — монета-медальйон із голкою; (0,0) — центр, Ø 80 (s 1; у руку s ≈ .2: silverDollar(fig.hand, 0, 0, .2, {lw: LWc / sФігурки})).
// Лице: рифлений край, профіль-рельєф, LIBERTY, рік (year = '1960'). Відкривається як медальйон: кришка g.lid на завісі ліворуч — T(c.pose, {open: 1, duration: .4}, at)
//   (0 — закрито, 1 — відкинуто; на півдорозі видно зворот кришки); під нею темна порожнина з голкою (open — стартове значення).
// g.needle — тонка голка з червоним кінчиком (лежить у порожнині навскіс): висунути T(c.pose, {needle: 1, duration: .3}, at) — виходить угору-праворуч на 40 (needle:true — висунута з кадру 0).
// g.body — корпус із порожниною, g.lid (g.lidOut — лице, g.lidIn — зворот), g.glint — зірочка блиску (opacity 0; glint:true — видно); rot — поворот навколо центру; tone — метал (ironL).
function silverDollar(parent,x,y,s,o={}){
  const {open=0, needle=false, rot=0, year='1960', glint=false, tone='var(--ironL)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), R=40, f=_f111;
  g.body=el(g,'g'); P(g.body, circleD(0,0,R),tone); F(g.body, circleD(0,0,R-6),'var(--ironXD)'); P(g.body, circleD(0,0,R-6),'none','d');
  Lm(g.body,'M -24 18 Q -31 6 -28 -8');
  g.needle=el(g,'g',{transform:'rotate(-31)'}); const nd=el(g.needle,'g');
  P(nd, rectD(-24,-1.6,46,3.2),'var(--white)','d'); P(nd,'M 22 -1.6 L 31 0 L 22 1.6 Z','var(--accent)','d'); P(nd, rrectD(-30,-3.6,8,7.2,2),'var(--sun)','d');
  let nv=0; _pose(g,'needle',()=>nv,v=>{ nv=Math.max(0,Math.min(1,+v||0)); nd.setAttribute('transform',`translate(${f(nv*40)} 0)`); });
  g.lid=el(g,'g');
  g.lidIn=el(g.lid,'g'); P(g.lidIn, circleD(0,0,R),'var(--ironM)'); Ld(g.lidIn, circleD(0,0,R-5)); Lm(g.lidIn,'M 14 -26 Q 26 -16 28 0');
  g.lidOut=el(g.lid,'g'); const q=g.lidOut;
  P(q, circleD(0,0,R),tone);
  { let d=''; for(let i=0;i<48;i++){ const a=i/48*Math.PI*2; d+=`M ${f(Math.cos(a)*(R-3.6))} ${f(Math.sin(a)*(R-3.6))} L ${f(Math.cos(a)*R)} ${f(Math.sin(a)*R)} `; } Ld(q,d); }
  Ld(q, circleD(0,0,R-5));
  const hd=el(q,'g',{transform:'translate(1 -1) scale(.86)'});
  P(hd,'M -6 -20 Q -14 -18 -15 -10 L -19 -5 L -15 -3 L -16 0 L -14 2 L -15 5 Q -13 9 -8 9 L -7 16 L 10 16 Q 8 8 12 2 Q 18 -6 14 -14 Q 8 -22 -6 -20 Z','var(--smoke2)','d');
  Ld(hd,'M -3 -15 Q 6 -14 10 -4 M 0 -9 Q 6 -7 8 0'); F(hd, circleD(-12,-8,1.1),'var(--ironD)');
  TX(q,0,-23,'LIBERTY',7.5,{font:'Golos Text', fill:'var(--ironXD)', ls:1, weight:700});
  TX(q,0,31,String(year),9.5,{font:'Podkova', fill:'var(--ironXD)'});
  { let d=''; for(const a of [2.75,3.05,3.35,.39,.09,-.21]) d+=polyD(starPts(f(Math.cos(a)*29),f(Math.sin(a)*29),2.2,.9))+' '; F(q,d,'var(--ironXD)'); }
  let ov=0; _pose(g,'open',()=>ov,v=>{ ov=Math.max(0,Math.min(1,+v||0)); _hinge111(g.lid,g.lidOut,g.lidIn,'x',-R,ov); });
  P(g, rrectD(-R-5,-7,9,14,3),'var(--ironM)','d');
  g.glint=el(g,'g',{},glint?'':'opacity:0'); P(g.glint, polyD(starPts(20,-24,9,2.2,4)),'var(--white)','d');
  g.pose.open=open; g.pose.needle=needle?1:0;
  return g;
}

/* ---- вимикач заряду самознищення ---- */
// destructSwitch: тумблер під відкидним червоним ковпачком на панелі кабіни (вигляд спереду); (0,0) — центр панелі, ≈ 170 × 150 (s 1).
// Панель ironD із гвинтами, тумблер у гнізді, табличка label ('DESTRUCT') унизу, (важіль униз — вимкнено), ковпачок accent на завісі вгорі, лампа праворуч із підписом lamp ('ARMED').
// Ковпачок: T(sw.pose, {guard: 1, duration: .25}, at) — відкидається вгору (на півдорозі видно зворот accentDk; guard:true — відкинуто з кадру 0).
// Важіль: T(sw.pose, {on: 1, duration: .06}, at) — клац униз → угору (on:true — увімкнено). Лампа: g.lamp — темне скло, g.light — світло (opacity 0; lit:true — горить;
//   за bible вона НЕ загоряється). Частини: g.panel, g.plate, g.guard (g.guardOut / g.guardIn), g.lever, g.leverAt = [-20,-14] — вісь важеля, g.lampAt = [48,-18].
function destructSwitch(parent,x,y,s,o={}){
  const {guard=false, on=false, lit=false, label='DESTRUCT', lamp='ARMED', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), f=_f111, SX=-20, SY=-14, LX=48, LY=-18, GT=-58;
  g.panel=el(g,'g'); P(g.panel, rrectD(-85,-75,170,150,10),'var(--ironD)'); Ld(g.panel, rrectD(-78,-68,156,136,7));
  for(const [px,py] of [[-71,-61],[71,-61],[-71,61],[71,61]]){ P(g.panel, circleD(px,py,4.5),'var(--ironL)','d'); Ld(g.panel,`M ${px-3} ${py-1.5} L ${px+3} ${py+1.5}`); }
  g.plate=el(g,'g'); P(g.plate, rrectD(-62,40,124,22,4),'var(--paper)','d');
  _fit111(TX(g.plate,0,56,String(label),+Math.min(15,114/(Math.max(1,String(label).length)*.7)).toFixed(1),{font:'Golos Text', fill:'var(--ink)', ls:1}),114);
  P(g, circleD(SX,SY,14),'var(--ironL)'); Ld(g, circleD(SX,SY,9.5)); F(g, circleD(SX,SY,4),'var(--ironXD)');
  g.lever=el(g,'g'); P(g.lever, rrectD(SX-3.5,SY-30,7,30,3),'var(--ironL)','d'); P(g.lever, circleD(SX,SY-31,6),'var(--white)','d');
  let lv=0; _pose(g,'on',()=>lv,v=>{ lv=Math.max(0,Math.min(1,+v||0)); const k=+(-Math.cos(lv*Math.PI)).toFixed(4); g.lever.setAttribute('transform',`matrix(1 0 0 ${k} 0 ${f(SY*(1-k))})`); });
  g.lamp=el(g,'g'); P(g.lamp, circleD(LX,LY,15),'var(--ironM)'); P(g.lamp, circleD(LX,LY,10.5),'var(--ironXD)','d'); Lm(g.lamp,`M ${LX-6} ${LY-5} Q ${LX-4} ${LY-8} ${LX} ${LY-8.5}`);
  g.light=el(g,'g',{},lit?'':'opacity:0'); el(g.light,'path',{d:circleD(LX,LY,24), class:'n'},'fill:var(--flameLt);opacity:.35');
  P(g.light, circleD(LX,LY,10.5),'var(--accent)','d'); F(g.light, circleD(LX-3,LY-3,3),'var(--white)');
  TX(g,LX,LY+32,String(lamp),9,{font:'Golos Text', fill:'var(--paper)', ls:1});
  P(g, rrectD(SX-31,GT-8,62,10,3),'var(--ironM)','d'); Ld(g,`M ${SX-12} ${GT-8} L ${SX-12} ${GT+2} M ${SX+12} ${GT-8} L ${SX+12} ${GT+2}`);
  g.guard=el(g,'g');
  g.guardIn=el(g.guard,'g'); P(g.guardIn, rrectD(SX-27,GT,54,88,9),'var(--accentDk)'); Ld(g.guardIn, rrectD(SX-20,GT+7,40,74,6));
  g.guardOut=el(g.guard,'g'); P(g.guardOut, rrectD(SX-27,GT,54,88,9),'var(--accent)'); Ld(g.guardOut, rrectD(SX-20,GT+7,40,74,6));
  Lm(g.guardOut,`M ${SX-15} ${GT+14} L ${SX-15} ${GT+68}`); F(g.guardOut, polyD([[SX-9,GT+44],[SX+9,GT+44],[SX,GT+58]]),'var(--paper)');
  let gv=0; _pose(g,'guard',()=>gv,v=>{ gv=Math.max(0,Math.min(1,+v||0)); _hinge111(g.guard,g.guardOut,g.guardIn,'y',GT,gv); });
  g.leverAt=[SX,SY]; g.lampAt=[LX,LY];
  g.pose.on=on?1:0; g.pose.guard=guard?1:0;
  return g;
}

/* ---- трибуна й мольберт (як у сцені 07 відео 07) ---- */
// lectern: дерев'яна трибуна доповідача, рівно як у сцені 07 відео 07: (0,0) — підлога посередині, корпус 220 × 110, стільниця 248 × 20, заввишки 126 (s 1 — поруч фігурка s ≈ 2.3,
//   як Хрущов у сцені 07; під фігурку sФ — s ≈ sФ / 2.3). emblem: 'su' (коло sun із червоною зіркою — типово), 'us' (коло glass із білою зіркою), null — без герба.
// plate — табличка з написом на передній стінці ('NASA', 'STATE DEPT.'; null — без; разом із гербом герб стає нижче й менший); tone — корпус (wood), top — стільниця (woodDk);
// mics — скільки мікрофонів pressMics поставити на стільницю (0 — жодного; як у сцені 07: s .9).
// Частини: g.body, g.top, g.emblem, g.plate (g.setPlate('STATE DEPT.') — інший напис), g.mics (pressMics або null), g.micAt = [0,-126] — середина стільниці:
//   свої мікрофони — pressMics(p, x, y - 126*s, .9*s). Фігурку ставити ДО трибуни на ту саму підлогу (трибуна закриває її нижче грудей): person(p, x, y, 2.3*s, …); lectern(p, x, y, s).
function lectern(parent,x,y,s,o={}){
  const {emblem='su', plate=null, tone='var(--wood)', top='var(--woodDk)', mics=0, lw=3} = o;
  const g=G(parent,x,y,s,{},lw);
  g.body=el(g,'g'); P(g.body, rectD(-110,-110,220,110),tone);
  g.top=el(g,'g'); P(g.top, rectD(-124,-126,248,20),top);
  Ld(g.body,'M -84 -98 L -84 -5 M 84 -98 L 84 -5');
  const hasPlate=plate!=null, ey=hasPlate?-38:-54, er=hasPlate?20:24, ek=er/24;
  g.emblem=el(g,'g');
  if(emblem==='su'){ P(g.emblem, circleD(0,ey,er),'var(--sun)'); F(g.emblem, polyD(starPts(0,ey,16*ek,6.5*ek,5)),'var(--accent)'); }
  else if(emblem==='us'){ P(g.emblem, circleD(0,ey,er),'var(--glass)'); Lm(g.emblem, circleD(0,ey,er-5)); F(g.emblem, polyD(starPts(0,ey,14*ek,5.6*ek,5)),'var(--white)'); }
  g.plate=el(g,'g'); let pt=null;
  const py=emblem?-84:-64, ph=emblem?26:34;
  if(hasPlate){ P(g.plate, rrectD(-72,py-ph/2,144,ph,5),'var(--paper)','d'); pt=TX(g.plate,0,_f111(py+ph*.3),'',ph*.7,{font:'Podkova', fill:'var(--ink)'}); }
  g.setPlate=t=>{ if(!pt) return g; t=String(t); pt.textContent=t; pt.style.fontSize=+Math.min(ph*.7,128/(Math.max(1,t.length)*.62)).toFixed(1)+'px'; _fit111(pt,128); return g; };
  if(hasPlate) g.setPlate(plate);
  g.micAt=[0,-126]; g.mics=mics>0 ? pressMics(g,0,-126,.9,{n:mics, lw:lw/s}) : null;
  return g;
}
// easelBoard: мольберт-дошка на трьох ногах, рівно як у сцені 07 відео 07 (у bible — easel; назву змінено, бо готова сцена 01 відео 03 має свою змінну easel):
//   (0,0) — підлога посередині, дошка w × h (440 × 320) низом на висоті 180, поличка woodDk під нею, ноги ironD; ≈ 460 × 500 (s 1 — поруч фігурка s ≈ 2.3). tone — дошка (paper), legs — ноги.
// g.board — дошка, (0,0) — її центр: малюй вміст у g.board (TX, photoPrint, ringMark …); g.boardY = −180 − h/2 — центр дошки в координатах мольберта; g.legs, g.ledge.
//   Хитнути весь мольберт: T(e, {rotation: 1.6, svgOrigin: `${x} ${y}`, duration: .12}, at) — svgOrigin у координатах шару, де стоїть мольберт.
function easelBoard(parent,x,y,s,o={}){
  const {w=440, h=320, tone='var(--paper)', legs='var(--ironD)', lw=3} = o;
  const g=G(parent,x,y,s,{},lw), f=_f111, lx=f(w*100/440), fx=f(w*165/440), by=-180-h;
  g.legs=el(g,'g'); limb(g.legs,`M ${-lx} -200 L ${-fx} 0`,legs,9); limb(g.legs,`M ${lx} -200 L ${fx} 0`,legs,9); limb(g.legs,`M 0 ${Math.max(-260,by+20)} L 0 0`,legs,9);
  g.boardY=f(by+h/2);
  g.board=el(g,'g',{transform:`translate(0 ${g.boardY})`}); P(g.board, rectD(f(-w/2),f(-h/2),w,h),tone);
  g.ledge=el(g,'g'); P(g.ledge, rectD(f(-w/2-10),-184,w+20,14),'var(--woodDk)','d');
  return g;
}

/* ---- мапа Європи й заходу Азії ---- */
// eurasiaMap: Європа й захід Азії (від Парижа й Норвегії до Уралу й Пакистану) у рамці w × h (480 × 256 — рівно в mapSheet 560×316 при s = 1; у mapSheet — compass:false), (0,0) — центр,
//   усе за рамкою обрізано. Рівнопроміжна конічна проєкція: паралелі — дуги, меридіани сходяться на північ (як на мапах СРСР). Контури — з worldMap (+ Кіпр, Крит, Азовське й Аральське
//   моря, Ладога, Онега, озеро Ван). Масштаб не залежить від w × h: більша рамка показує більше.
// Опції: sea (white), land (land), ussr (blush), turkey / pakistan / norway — тони країн-баз (sun; null — як суходіл), border=true — кордон СРСР червоним пунктиром (g.border; false — схований, opacity 0).
// Групи: g.land, g.ussr, g.turkey, g.pakistan, g.norway, g.lakes, g.border; g.xy(lon, lat) → [x,y];
//   g.pt: peshawar, bodo, sverdlovsk, degtyarsk, moscow, lakeVan, adana, perm, paris, berlin (+ kiev, ankara, kabul, tehran, oslo, helsinki, leningrad, murmansk).
// Маршрут — на тих самих (x, y, s), що й мапа, точки з g.pt без перерахунку: mapRoute(m.content, 0, 0, 1, {d: `M ${e.pt.peshawar} L ${e.pt.sverdlovsk} L ${e.pt.bodo}`, dashed: false}).
function eurasiaMap(parent,x,y,s,o={}){
  const {w=480, h=256, sea='var(--white)', land='var(--land)', ussr='var(--blush)', turkey='var(--sun)', pakistan='var(--sun)', norway='var(--sun)', border=true, lw=2.4} = o;
  const g=G(parent,x,y,s,{},lw), K=Math.PI/180, p1=40*K, p2=64*K, n=(Math.cos(p1)-Math.cos(p2))/(p2-p1), C0=Math.cos(p1)/n+p1, lon0=38, r0=C0-50*K, k=360, ox=-16.9, oy=18.2;
  const raw=(lon,lat)=>{ const r=C0-lat*K, t=n*(lon-lon0)*K; return [k*r*Math.sin(t)+ox, k*(r*Math.cos(t)-r0)+oy]; };
  const xy=(lon,lat)=>raw(lon,lat).map(v=>+v.toFixed(1)); g.xy=xy;
  const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'rect',{x:-w/2, y:-h/2, width:w, height:h});
  // усе, що за рамкою, притиснуто до рамки + 14 (як у europeMap): видима частина та сама, а getBBox мапи ≈ рамка
  const mx=w/2+14, my=h/2+14, xyc=(lon,lat)=>{ const [px,py]=raw(lon,lat); return [Math.max(-mx,Math.min(mx,px)), Math.max(-my,Math.min(my,py))]; };
  const L=pts=>_geoD(pts.map(([a,b])=>xyc(a,b))), Lo=pts=>_geoD(pts.map(([a,b])=>xyc(a,b)),false), poly=pts=>polyD(pts.map(([a,b])=>xyc(a,b)));
  const extra=[[[32.3,35.1],[32.9,35.4],[34.6,35.7],[34,35.05],[33.1,34.6],[32.4,34.75]], [[23.5,35.55],[24.5,35.4],[26.3,35.3],[25.8,35.0],[24.7,34.95],[23.5,35.25]]];
  const landD=[_WORLD.eu,_WORLD.af,..._WORLD.isl,...extra].map(L).join(' ');
  const cid='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id:cid}),'path',{d:landD});
  const view=el(g,'g',{'clip-path':`url(#${id})`});
  F(view, rectD(-w/2-4,-h/2-4,w+8,h+8), sea);
  g.land=el(view,'g'); P(g.land, landD, land);
  const ov=el(g.land,'g',{'clip-path':`url(#${cid})`});
  g.ussr=el(ov,'g'); F(g.ussr, poly([[30.9,69.8],[31,71],[34,73],[60,82],[100,82],[190,80],[190,40],[135,42],[130,42.5],[120,52],[100,50],[88,49],[80,45],[80,42],[75,40],
    [74.5,37.2],[71.5,37],[69,37.2],[67.3,37.2],[66,37.4],[64.5,36.2],[62.3,35.3],[61.2,36.6],[60,37.5],[57.5,38],[55,37.9],[53.9,37.3],[48.9,38.4],[48.2,38.9],[47.4,39.3],[46.5,38.9],
    [45.6,39.5],[44.8,39.7],[43.7,40.1],[43.6,40.7],[43.4,41.1],[42.6,41.5],[41.55,41.5],[29.7,45.3],[28.2,45.5],[28.1,46.5],[27.3,47.6],[26.6,48.3],[24.9,47.7],[22.9,47.9],[22.6,48.4],
    [22.2,49],[22.7,49.5],[23.6,50.5],[24.1,50.8],[23.6,51.5],[23.6,52.6],[23.9,53.2],[23.5,53.95],[22.8,54.36],[21,54.37],[19.62,54.45],[19,55],[20,56.5],[21.3,58.2],[21.8,59.1],[23,59.65],
    [25,59.75],[26.5,59.95],[27.8,60.1],[27.8,60.55],[28.6,61],[29.3,61.3],[30,61.7],[31,62.3],[31.5,62.85],[30.5,63.5],[29.7,64.8],[30.1,65.7],[29.1,66.9],[30,67.7],[28.5,68.4],[28.9,69.05]]), ussr);
  g.turkey=el(ov,'g'); if(turkey) F(g.turkey, poly([[26,40.6],[26.4,41],[26.6,41.7],[27.5,42],[28,42.1],[30,42.6],[35,42.6],[38,41.9],[41.55,41.5],[42.6,41.5],[43.4,41.1],[43.6,40.7],
    [43.7,40.1],[44.8,39.7],[44.3,38.4],[44.8,37.2],[42.4,37.1],[41,37.1],[38.5,36.8],[36.7,36.8],[36.6,36.2],[35.9,35.8],[34,36.1],[32,36],[30,36],[27.5,36.5],[26,38],[25.8,40]]), turkey);
  const pkB=[[61.6,25.2],[61.8,26.2],[63.2,26.6],[63.3,27.2],[62.8,27.3],[62.8,28.3],[61.9,28.6],[60.9,29.8],[62.5,29.4],[64.2,29.5],[66.3,29.9],[66.6,30.9],[67.8,31.3],[69.3,31.9],[69.5,33],
    [70.3,33.4],[70,34],[71.1,34.4],[71.5,35.3],[71.2,36],[72.5,36.8],[74.5,37],[75.4,36.9],[77.8,35.5],[76.5,34.6],[75,34],[74.6,32.8],[75.3,32.3],[74.6,31.1],[73.4,29.9],[72,28],[70.7,27.7],
    [69.6,27.2],[70.3,25.7],[71.1,24.5],[69,24.2],[68.2,23.7]];
  g.pakistan=el(ov,'g'); if(pakistan) F(g.pakistan, poly([...pkB,[67,23],[64,24.6],[61.6,24.6]]), pakistan);
  const noB=[[11.25,59.1],[11.6,59.6],[11.85,59.9],[12.5,60.3],[12.3,61],[12.8,61.4],[12.2,62],[12.1,62.6],[12.3,63.3],[14,64.5],[14.5,65.5],[15.5,66.2],[16.5,67.5],[18.2,68.5],[20,69],
    [21,69.2],[22.4,68.7],[23.7,68.7],[25,69.6],[26,69.9],[27,69.9],[28.9,69.05],[30.9,69.8]];
  g.norway=el(ov,'g'); if(norway) F(g.norway, poly([...noB,[31,72],[20,72],[10,69],[2,64],[3,57],[8,57.8]]), norway);
  const suA=[[30.9,69.8],[28.9,69.05],[28.5,68.4],[30,67.7],[29.1,66.9],[30.1,65.7],[29.7,64.8],[30.5,63.5],[31.5,62.85],[31,62.3],[30,61.7],[29.3,61.3],[28.6,61],[27.8,60.55]],
    suB=[[19.62,54.45],[21,54.37],[22.8,54.36],[23.5,53.95],[23.9,53.2],[23.6,52.6],[23.6,51.5],[24.1,50.8],[23.6,50.5],[22.7,49.5],[22.2,49],[22.6,48.4],[22.9,47.9],[24.9,47.7],[26.6,48.3],
      [27.3,47.6],[28.1,46.5],[28.2,45.5],[29.7,45.3]],
    suC=[[41.55,41.5],[42.6,41.5],[43.4,41.1],[43.6,40.7],[43.7,40.1],[44.8,39.7],[45.6,39.5],[46.5,38.9],[47.4,39.3],[48.2,38.9],[48.9,38.4]],
    suD=[[53.9,37.3],[55,37.9],[57.5,38],[60,37.5],[61.2,36.6],[62.3,35.3],[64.5,36.2],[66,37.4],[67.3,37.2],[69,37.2],[71.5,37],[74.5,37.2],[75,40],[80,42],[80,45]];
  for(const pts of [suA,suB,suC,suD,pkB,noB.slice(0,-1),[[24.15,65.85],[23.6,66.5],[23.6,67.5],[23,68.3],[20.5,69.05]],[[26,40.6],[26.4,41],[26.6,41.7],[27.5,42],[28,42.1]],
    [[44.8,39.7],[44.3,38.4],[44.8,37.2],[42.4,37.1],[41,37.1],[38.5,36.8],[36.7,36.8],[36.6,36.2],[35.9,35.8]]]) Ld(g.land, Lo(pts));
  P(g.land, landD, 'none');
  g.lakes=el(view,'g');
  for(const pts of [..._WORLD.lakes, [[35,45.4],[35.5,45.3],[36.6,45.5],[37.6,46.6],[39.2,47.2],[38.2,47.1],[37,46.9],[35.8,46.6],[35,46.1],[34.8,45.8]],
    [[58.3,45.4],[59.3,46.3],[60.5,46.5],[61.3,46],[61.8,45],[61,44.2],[59.9,43.5],[58.6,44]], [[30,60.3],[30.9,59.95],[32.5,60.1],[32.9,60.9],[32.3,61.6],[31.3,61.7],[30.5,61.3],[29.9,60.8]],
    [[34.4,61.2],[35.6,61.1],[36.4,61.8],[35.9,62.6],[35,62.9],[34.6,62.3]], [[42.3,38.7],[42.9,39.05],[43.5,38.9],[43.65,38.4],[42.9,38.25]]]) P(g.lakes, L(pts), sea);
  Ld(view,['M',...xy(14,35),'q 5 -4 10 0 q 5 -4 10 0 M',...xy(-12,52),'q 5 -4 10 0 q 5 -4 10 0 M',...xy(43,72),'q 5 -4 10 0 q 5 -4 10 0 M',...xy(5,42),'q 5 -4 10 0'].join(' '));
  g.border=el(view,'g',{},border?'':'opacity:0');
  for(const pts of [suA,suB,suC,suD]){ const bd=Lo(pts);
    el(g.border,'path',{d:bd, fill:'none'},'stroke:var(--accent);stroke-width:calc(var(--lw) * 3.6);opacity:.22;stroke-linecap:round;stroke-linejoin:round');
    el(g.border,'path',{d:bd, fill:'none'},'stroke:var(--accent);stroke-width:calc(var(--lw) * 1.2);stroke-dasharray:8 5;stroke-linecap:round;stroke-linejoin:round'); }
  g.pt={peshawar:xy(71.58,34.01), bodo:xy(14.4,67.28), sverdlovsk:xy(60.6,56.84), degtyarsk:xy(60.09,56.7), moscow:xy(37.62,55.75), lakeVan:xy(42.9,38.6), adana:xy(35.32,37),
    perm:xy(56.25,58), paris:xy(2.35,48.86), berlin:xy(13.4,52.52), kiev:xy(30.52,50.45), ankara:xy(32.85,39.93), kabul:xy(69.17,34.53), tehran:xy(51.39,35.69), oslo:xy(10.75,59.91),
    helsinki:xy(24.94,60.17), leningrad:xy(30.3,59.95), murmansk:xy(33.08,68.97)};
  P(g, rectD(-w/2,-h/2,w,h),'none','d');
  return g;
}

/* ---- газета ---- */
// newspaper: газетна шпальта, вигляд спереду; (0,0) — центр, w × h (300 × 400). title — назва (Podkova; 'PRAVDA', 'NEW YORK HERALD' …; titleFont — інший шрифт kit), date — рядок під назвою
//   ('MAY 6, 1960'; '' — без), headline — заголовок до 3 рядків (Podkova, сам зменшується), photo=true — місце під знімок (рамка hL): g.photo — група в його центрі, g.photoWH = [w,h]:
//   photoPrint(np.photo, 0, 0, 1, {w: np.photoWH[0], h: np.photoWH[1], border: 6}); далі колонки тексту рисками (g.columns). fold — згин навпіл (тінь по середині), rot, tone (white).
// Частини: g.sheet, g.title, g.date, g.headline (рядки; g.setHeadline('NEW TEXT') — інший заголовок того самого місця), g.photo, g.columns. Літери заголовка — TX, тож typeIn не працює; «друк» — opacity рядків.
function newspaper(parent,x,y,s,o={}){
  const {w=300, h=400, title='DAILY NEWS', titleFont='Podkova', date='', headline='SPY PLANE DOWN', photo=true, fold=false, rot=0, tone='var(--white)', lw=3} = o;
  const g=G(parent,x,y,s,{},lw,rot), f=_f111, X=w/2, Y=h/2, iw=w-28;
  g.sheet=el(g,'g'); P(g.sheet, rectD(-X,-Y,w,h),tone);
  const ts=+Math.min(48, iw/(Math.max(1,String(title).length)*.66)).toFixed(1);
  g.title=_fit111(TX(g,0,f(-Y+14+ts*.82),String(title),ts,{font:titleFont, fill:'var(--ink)'}),iw);
  let yy=-Y+22+ts; Ld(g,`M ${-X+14} ${f(yy)} L ${X-14} ${f(yy)} M ${-X+14} ${f(yy+4)} L ${X-14} ${f(yy+4)}`);
  g.date=el(g,'g');
  if(date){ TX(g.date,0,f(yy+17),String(date),11,{font:'Golos Text', fill:'var(--hXD)', ls:1, weight:700}); yy+=22; Ld(g,`M ${-X+14} ${f(yy+4)} L ${X-14} ${f(yy+4)}`); }
  yy+=12;
  g.headline=el(g,'g'); const hy0=yy, HH=iw*.36;
  g.setHeadline=t=>{ while(g.headline.firstChild) g.headline.removeChild(g.headline.firstChild);
    const words=String(t).split(/\s+/).filter(Boolean); let size=40, lines=[];
    for(;size>=12;size-=2){ const cpl=Math.max(1,Math.floor(iw/(size*.62))); lines=[]; let cur='';
      for(const wd of words){ const nx=cur?cur+' '+wd:wd; if(nx.length<=cpl||!cur) cur=nx; else { lines.push(cur); cur=wd; } } if(cur) lines.push(cur);
      if(lines.length<=3 && lines.length*size*1.05<=HH && lines.every(l=>l.length<=cpl)) break; }
    lines.forEach((l,i)=>_fit111(TX(g.headline,0,f(hy0+size*.82+i*size*1.05),l,size,{font:'Podkova', fill:'var(--ink)'}),iw));
    g.headH=lines.length*size*1.05; return g; };
  g.setHeadline(headline); yy=hy0+g.headH+10;
  const pw=iw, phh=f(Math.min(h*.32, (Y-14-yy)*.55));
  if(photo) P(g, rectD(-X+14,f(yy),pw,phh),'var(--hL)','d');
  g.photo=el(g,'g',{transform:`translate(0 ${f(yy+phh/2)})`}); g.photoWH=[pw,phh];
  if(photo) yy+=phh+12;
  g.columns=el(g,'g'); { const cw=(iw-16)/3; let d='';
    for(let c=0;c<3;c++){ const x0=-X+14+c*(cw+8); for(let r=0, ly=yy+4; ly<Y-12; r++, ly+=9){ const short=(r%7===6)?cw*.45:(r%3===2?cw*.82:cw); d+=`M ${f(x0)} ${f(ly)} L ${f(x0+short)} ${f(ly)} `; } }
    if(yy+4<Y-12) Ld(g.columns,d);
    for(let c=1;c<3;c++){ const xs=f(-X+14+c*(cw+8)-4); if(yy<Y-14) Ld(g.columns,`M ${xs} ${f(yy)} L ${xs} ${f(Y-10)}`); } }
  if(fold) el(g,'path',{d:rectD(-X,-2,w,4), class:'n'},'fill:var(--line);opacity:.12');
  P(g, rectD(-X,-Y,w,h),'none');
  return g;
}

/* ---- нагороди ---- */
// orderRedBanner: орден Червоного Прапора на п'ятикутній колодці (радянська стрічка: червона з білою смугою посередині й вузькими білими біля країв); знак — вінок sun,
//   червона зірка, червоний прапор угорі, біле коло з серпом і молотом; (0,0) — верх колодки, ≈ 52 × 92 (як medal: гойдати навколо (0,0); у руку s ≈ .7, lw: LWc / sФігурки).
// g.ribbon (колодка), g.badge (знак; g.banner — прапор, g.star — зірка), g.glint (opacity 0; glint:true — видно); rot — нахил.
function orderRedBanner(parent,x,y,s,o={}){
  const {rot=0, glint=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), f=_f111, cy=66;
  g.ribbon=el(g,'g'); const pent=polyD([[-15,0],[15,0],[15,24],[0,36],[-15,24]]);
  F(g.ribbon, pent,'var(--accent)');
  F(g.ribbon, polyD([[-2.6,0],[2.6,0],[2.6,33.9],[0,36],[-2.6,33.9]])+' '+polyD([[-12.6,0],[-10.6,0],[-10.6,27.5],[-12.6,25.9]])+' '+polyD([[10.6,0],[12.6,0],[12.6,25.9],[10.6,27.5]]),'var(--white)');
  P(g.ribbon, pent,'none'); P(g.ribbon, rrectD(-16,-2,32,5,2),'var(--sun)','d');
  P(g, circleD(0,38.6,2.6),'none','d');
  g.badge=el(g,'g'); const b=g.badge;
  for(const sd of [-1,1]){ for(let i=0;i<6;i++){ const a=(110-i*34)*Math.PI/180, a2=a-.42, r1=21, r2=26;
      leaf(b, f(sd*Math.cos(a)*r1), f(cy+Math.sin(a)*r1), f(sd*Math.cos(a2)*r2), f(cy+Math.sin(a2)*r2), 3.4, 'var(--sun)'); } }
  P(b,`M -7 ${cy+22} L 0 ${cy+18} L 7 ${cy+22} L 4 ${cy+27} L 0 ${cy+24} L -4 ${cy+27} Z`,'var(--accent)','d');
  limb(b,`M -14 ${cy-36} L -11 ${cy-6}`,'var(--sun)',2);
  g.star=el(b,'g'); { const sp=starPts(0,cy,19,8); P(g.star, polyD(sp),'var(--accent)'); let d=''; for(let i=0;i<10;i+=2) d+=`M 0 ${cy} L ${f(sp[i][0])} ${f(sp[i][1])} `; Ld(g.star,d); }
  g.banner=el(b,'g'); P(g.banner,`M -13 ${cy-35} Q -3 ${cy-39} 6 ${cy-34} Q 13 ${cy-31} 20 ${cy-35} L 17 ${cy-23} Q 11 ${cy-20} 5 ${cy-22} Q -4 ${cy-26} -12 ${cy-22} Z`,'var(--accent)');
  Lm(g.banner,`M -6 ${cy-31} Q 2 ${cy-33} 8 ${cy-29}`);
  P(b, circleD(0,cy,7.5),'var(--white)'); Ld(b, circleD(0,cy,5.6));
  _Ls(b,`M -3 ${cy+3} L 2.6 ${cy-2.6} M -3.2 ${cy-.6} A 3.4 3.4 0 1 0 1 ${cy-3.6} M 2.6 ${cy+3} L 1 ${cy+1.4}`,'var(--accent)',.55);
  g.glint=el(g,'g',{},glint?'':'opacity:0'); P(g.glint, polyD(starPts(15,cy-14,8,2,4)),'var(--white)','d');
  return g;
}
// silverStar: Срібна зірка США — позолочена зірка з лавровим вінком і срібною зірочкою посередині на прямокутній стрічці (сині water, білі смужки, червона посередині);
//   (0,0) — верх стрічки, ≈ 48 × 80 (як airForceCross; loop — довжина стрічки-петлі, 0 — без). g.ribbon, g.star, g.glint (opacity 0; glint:true — видно); rot — нахил.
function silverStar(parent,x,y,s,o={}){
  const {rot=0, loop=0, glint=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), f=_f111, cy=54;
  g.ribbon=el(g,'g');
  if(loop){ for(const k of [-1,1]) P(g.ribbon,`M ${k*10} 2 L ${f(k*(loop*.42+3))} ${-loop} L ${f(k*(loop*.42-3))} ${-loop} L ${k*3} 2 Z`,'var(--water)'); }
  F(g.ribbon, rectD(-12,0,24,26),'var(--water)');
  F(g.ribbon, rectD(-10.4,0,1.4,26)+' '+rectD(9,0,1.4,26)+' '+rectD(-4.4,0,1.6,26)+' '+rectD(2.8,0,1.6,26),'var(--white)');
  F(g.ribbon, rectD(-2.8,0,5.6,26),'var(--accent)');
  P(g.ribbon, rectD(-12,0,24,26),'none'); P(g.ribbon, rrectD(-13,-2,26,5,2),'var(--sun)','d');
  P(g, circleD(0,29,2.6),'none','d');
  g.star=el(g,'g'); const q=g.star, pts=starPts(0,cy,24,10);
  P(q, polyD(pts),'var(--sun)');
  { let d=''; for(let i=0;i<10;i+=2) d+=`M 0 ${cy} L ${f(pts[i][0])} ${f(pts[i][1])} `; Ld(q,d); }
  P(q, circleD(0,cy,8.6),'var(--sun)'); Ld(q, circleD(0,cy,7));
  { let d=''; for(let i=0;i<14;i++){ const a=i/14*Math.PI*2; d+=`M ${f(Math.cos(a)*7)} ${f(cy+Math.sin(a)*7)} L ${f(Math.cos(a+.3)*8.4)} ${f(cy+Math.sin(a+.3)*8.4)} `; } Ld(q,d); }
  P(q, polyD(starPts(0,cy,5.4,2.2)),'var(--white)','d');
  g.glint=el(g,'g',{},glint?'':'opacity:0'); P(g.glint, polyD(starPts(15,cy-16,8,2,4)),'var(--white)','d');
  return g;
}

/* ---- міст Глінікке ---- */
// trussBridge: сталевий консольно-ферменний міст (Глінікке, Берлін — Потсдам), збоку; (0,0) — проїжджа частина посередині (фігурки стоять на y = 0), ≈ 1120 × 360 (s 1):
//   ферма над палубою найвища над биками (±200, 210), донизу до середини (70) і до берегів (40), решітка зі стійок і розкосів; бики з каменю, вода з брижами, береги.
//   Посередині — білий шлагбаум (barrier=true) і біла лінія на палубі (g.line — межа обміну). tone — ферма (ironM; зелений міст — 'var(--leafDk)'), rail — поручень спереду.
// Шари: g.truss (дальня ферма) → g.deck → g.walk — група для фігурок ((0,0) — середина палуби; person(br.walk, -300, 0, 1, …, LWc / (sМосту * 1))) → g.rail (поручень спереду)
//   → g.barrier (стовпчик і стріла). Стріла: g.boom — підняти T(br.boom, {rotation: -75, svgOrigin: br.boomAt.join(' ')}, at); g.water — ряди брижів (зсувати по x), g.piers.
function trussBridge(parent,x,y,s,o={}){
  const {tone='var(--ironM)', barrier=true, rail=true, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), f=_f111;
  P(g,'M -560 150 L -560 -4 L -484 -4 Q -464 -2 -456 22 L -448 150 Z','var(--land)'); P(g,'M 560 150 L 560 -4 L 484 -4 Q 464 -2 456 22 L 448 150 Z','var(--land)');
  grass(g,-540,-4,1.5); grass(g,-505,-4,1.2); grass(g,528,-4,1.4); grass(g,500,-4,1.1);
  F(g, rectD(-456,44,912,106),'var(--water)');
  g.water=el(g,'g'); for(let r=0;r<4;r++){ const q=el(g.water,'g'); let d=''; for(let xx=-440+r*44; xx<420; xx+=118) d+=`M ${xx} ${60+r*22} q 20 -5 40 0 q -20 3 -40 0 Z `; F(q,d,'var(--waterLt)'); }
  g.piers=el(g,'g'); for(const px of [-200,200]){ P(g.piers, rectD(px-26,20,52,130),'var(--stone)'); Ld(g.piers,`M ${px-26} 52 L ${px+26} 52 M ${px-26} 84 L ${px+26} 84 M ${px-26} 116 L ${px+26} 116 M ${px} 20 L ${px} 52 M ${px-12} 52 L ${px-12} 84 M ${px+12} 84 L ${px+12} 116`);
    P(g.piers, rectD(px-32,14,64,10),'var(--smoke2)','d'); }
  const ht=xx=>{ const a=Math.abs(xx); return a<=200 ? 70+140*Math.pow(a/200,1.6) : 210-170*Math.pow((a-200)/270,1.3); };
  const xs=[-470,-404,-338,-272,-200,-133,-66,0,66,133,200,272,338,404,470];
  g.truss=el(g,'g'); const tr=g.truss, top=xs.map(xx=>[xx,-ht(xx)]);
  { let d=''; for(let i=0;i<xs.length-1;i++){ const a=xs[i], b=xs[i+1];
      d+=ht(b)>ht(a)?`M ${a} 4 L ${b} ${f(-ht(b))} `:`M ${a} ${f(-ht(a))} L ${b} 4 `; }
    el(tr,'path',{d, fill:'none'},'stroke:var(--line);stroke-width:calc(4px + var(--lw) * 2);stroke-linecap:round');
    el(tr,'path',{d, fill:'none'},`stroke:${tone};stroke-width:4px;stroke-linecap:round`); }
  for(const xx of xs) limb(tr,`M ${xx} 4 L ${xx} ${f(-ht(xx))}`,tone,5);
  limb(tr,_geoD(top,false),tone,9);
  for(const px of [-200,200]){ limb(tr,`M ${px} 4 L ${px} -226`,tone,11); P(tr, rectD(px-9,-236,18,12),'var(--ironD)','d'); }
  g.deck=el(g,'g'); P(g.deck, rectD(-484,0,968,24),'var(--smoke2)'); F(g.deck, rectD(-482.5,1.5,965,5),'var(--ironD)'); Ld(g.deck,'M -484 14 L 484 14');
  { let d=''; for(let xx=-440; xx<=440; xx+=80) d+=`M ${xx} 14 L ${xx} 24 `; Ld(g.deck,d); }
  g.line=el(g,'g'); if(barrier) F(g.line, rectD(-3,1.5,6,5),'var(--white)');
  g.walk=el(g,'g');
  g.rail=el(g,'g'); if(rail){ let d=''; for(let xx=-470; xx<=470; xx+=47) d+=`M ${xx} 0 L ${xx} -30 `; Ld(g.rail,d); limb(g.rail,'M -470 -30 L 470 -30',tone,3.5); }
  g.barrier=el(g,'g'); g.boomAt=[-18,-40]; g.boom=el(g.barrier,'g');
  if(barrier){ P(g.barrier, rectD(-26,-46,16,46),'var(--white)'); F(g.barrier, rectD(-24.5,-30,13,8)+' '+rectD(-24.5,-14,13,8),'var(--accent)'); P(g.barrier, rectD(-30,-4,24,6),'var(--ironD)','d');
    P(g.boom, rectD(-18,-45,150,10),'var(--white)'); F(g.boom, rectD(4,-43.5,16,7)+' '+rectD(44,-43.5,16,7)+' '+rectD(84,-43.5,16,7),'var(--accent)'); P(g.boom, rectD(-18,-45,150,10),'none');
    P(g.boom, circleD(-18,-40,5),'var(--ironD)','d'); }
  return g;
}

/* ---- пускова SA-2 ---- */
// sa2Launcher: пускова установка С-75 (SA-2) збоку: хрестова платформа з опорами, поворотна основа, механізм підйому, пускова балка-рейка з ракетою missile({type:'sam'}) носом угору-праворуч;
//   (0,0) — земля під серединою, ≈ 340 × 250 (s 1; ракета ≈ 232, як sam у kit, ніс виступає за балку). elev — кут балки в градусах (30; 0 — лежить), missile=true — ракета на рейці, flame — вогонь прискорювача,
//   tone — фарба (leafDk), flip — дзеркало (ніс ліворуч).
// Частини: g.base, g.rail (балка з ракетою; кут — g.pose.elev: T(l.pose, {elev: 55, duration: 1.5}, at)), g.missile — обгортка ракети (злетіти вздовж рейки: T(l.missile, {x: 1400,
//   duration: 1.2, ease: 'power2.in'}, at) — x іде вздовж балки), g.msl — сама ракета (g.msl.flame, g.msl.booster), g.pivot = [-20,-96] — вісь балки.
function sa2Launcher(parent,x,y,s,o={}){
  const {elev=30, missile:hasM=true, flame=false, flip=false, tone='var(--leafDk)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, PX=-20, PY=-96, f=_f111;
  F(b, ellD(0,0,175,9),'var(--landDk)');
  g.base=el(b,'g'); const q=g.base;
  for(const sd of [-1,1]){ limb(q,`M ${sd*120} -18 L ${sd*156} -6`,'var(--ironD)',7); P(q, rectD(sd*156-14,-8,28,8),'var(--ironM)','d'); }
  P(q, rectD(-130,-26,260,16),'var(--ironD)'); Ld(q,'M -100 -26 L -100 -10 M 100 -26 L 100 -10');
  P(q, rrectD(-72,-48,144,24,6),tone); Lm(q,'M -60 -40 L 60 -40');
  P(q, polyD([[-62,-48],[-44,-100],[6,-100],[40,-48]]),tone); Ld(q,'M -36 -58 L -22 -92 M 0 -92 L 22 -58');
  P(q, rrectD(10,-82,40,30,4),'var(--ironM)','d'); Ld(q,'M 18 -74 L 42 -74 M 18 -66 L 42 -66');
  const armO=el(b,'path',{fill:'none'},'stroke:var(--line);stroke-width:calc(5px + var(--lw) * 2);stroke-linecap:round'), armI=el(b,'path',{fill:'none'},'stroke:var(--ironL);stroke-width:5px;stroke-linecap:round');
  g.rail=el(b,'g'); const r=g.rail;
  P(r, rectD(PX-62,PY-14,214,13),tone); Ld(r,`M ${PX-56} ${PY-7.5} L ${PX+146} ${PY-7.5}`);
  { let d=''; for(let i=0;i<5;i++){ const x0=PX-50+i*40; d+=`M ${x0} ${PY-1} L ${x0+20} ${PY+9} L ${x0+40} ${PY-1} `; } Ld(r,d); }
  limb(r,`M ${PX-50} ${PY+9} L ${PX+150} ${PY+9}`,'var(--ironD)',3);
  g.missile=el(r,'g'); g.msl=hasM ? missile(g.missile, PX-56, PY-27, 1, {type:'sam', rot:90, flame, lw:lw/s}) : null;
  P(b, circleD(PX,PY,9),'var(--ironD)'); F(b, circleD(PX,PY,3),'var(--ironL)');
  let ev=0; _pose(g,'elev',()=>ev,v=>{ ev=+v||0; const a=-ev*Math.PI/180, ax=f(PX+70*Math.cos(a)-9*Math.sin(a)), ay=f(PY+70*Math.sin(a)+9*Math.cos(a)), d=`M 30 -56 L ${ax} ${ay}`;
    r.setAttribute('transform',`rotate(${Math.round(-ev*100)/100} ${PX} ${PY})`); armO.setAttribute('d',d); armI.setAttribute('d',d); });
  g.pivot=[PX,PY]; g.pose.elev=elev;
  return g;
}

/* ---- готові тла: зала Верховної Ради, зала суду ---- */
// hallSU: тло «зала Верховної Ради СРСР» (як situationRoom): (0,0) — лівий верхній кут, w × h (1920 × 1080). Стіна wall2 з пілястрами й карнизом, дерев'яні панелі внизу, герб угорі
//   посередині (коло sun із червоною зіркою, як у сцені 07, у вінку колосся sun зі стрічкою), червоні завіси з боків, два прапори FLAG_SU (flags=true; як у сцені 07 — x 200 і 1620 при w 1920),
//   підлога woodLt від g.floorY = h·0,833 (900 при 1080), ряди крісел депутатів унизу спинками до глядача (rows = 2; 0 — без).
// Частини: g.wall, g.emblem (g.emblemAt — центр, g.emblemR), g.drapes, g.flags (flagPole; .cloth — полотнище), g.rows — ряди крісел (g.rows[0] — дальній), g.rowsIn[i] — група ЗА рядом i
//   (фігурки депутатів: стоять у g.rowsIn[i], спинки ряду їх закривають; ряди й фігурки в них обрізано по краях тла), g.floorY, g.stageAt = [w/2, floorY] — де ставити lectern.
function hallSU(parent,x,y,s,o={}){
  const {w=1920, h=1080, emblem=true, flags=true, drapes=true, rows=2, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), f=_f111, FY=f(h*.833);
  g.wall=el(g,'g'); F(g.wall, rectD(0,0,w,h),'var(--wall2)');
  { const n=Math.max(4,Math.round(w/240)), step=w/n; let d='';
    for(let i=1;i<n;i++){ const px=f(i*step); F(g.wall, rectD(f(px-26),f(h*.07),52,f(FY-h*.07-110)),'var(--wall)'); d+=`M ${f(px-26)} ${f(h*.07)} L ${f(px-26)} ${f(FY-110)} M ${f(px+26)} ${f(h*.07)} L ${f(px+26)} ${f(FY-110)} `; }
    Ld(g.wall,d); }
  P(g.wall, rectD(-10,-10,w+20,f(h*.07+10)),'var(--hM)'); Ld(g.wall,`M -10 ${f(h*.05)} L ${w+10} ${f(h*.05)}`); P(g.wall, rectD(-10,f(h*.07),w+20,10),'var(--hL)','d');
  P(g.wall, rectD(-10,f(FY-110),w+20,110),'var(--wood)'); P(g.wall, rectD(-10,f(FY-118),w+20,10),'var(--woodDk)','d');
  { let d=''; for(let px=20; px<w; px+=160) d+=rectD(px,f(FY-96),132,82)+' '; Ld(g.wall,d); }
  P(g, rectD(-10,FY,w+20,f(h-FY+10)),'var(--woodLt)'); Ld(g,`M -10 ${f(FY+28)} L ${w+10} ${f(FY+28)}`);
  g.emblemAt=[f(w/2),f(h*.185)]; g.emblemR=80; g.emblem=el(g,'g'); const [ex,ey]=g.emblemAt;
  if(emblem){ for(const sd of [-1,1]){ for(let i=0;i<8;i++){ const a=(108-i*25)*Math.PI/180, a2=a-.42, r1=98, r2=106;
        leaf(g.emblem, f(ex+sd*Math.cos(a)*r1), f(ey+Math.sin(a)*r1), f(ex+sd*Math.cos(a2)*r2), f(ey+Math.sin(a2)*r2), 15, 'var(--sun)'); } }
    P(g.emblem,`M ${ex-70} ${ey+92} Q ${ex} ${ey+118} ${ex+70} ${ey+92} L ${ex+62} ${ey+116} Q ${ex} ${ey+138} ${ex-62} ${ey+116} Z`,'var(--accent)');
    P(g.emblem, circleD(ex,ey,80),'var(--sun)'); F(g.emblem, polyD(starPts(ex,ey,58,23,5)),'var(--accent)'); }
  g.drapes=el(g,'g');
  if(drapes) for(const sd of [0,1]){ const dw=w*.085, X=v=>f(sd?w-v:v);
    P(g.drapes,`M ${X(-10)} -10 L ${X(dw)} -10 L ${X(dw)} ${f(h*.12)} Q ${X(dw*.55)} ${f(h*.32)} ${X(dw*.5)} ${f(h*.47)} Q ${X(dw*.55)} ${f(h*.66)} ${X(dw*.8)} ${FY} L ${X(-10)} ${FY} Z`,'var(--accent)');
    { let d=''; for(let i=1;i<4;i++){ const a=dw*i/4; d+=`M ${X(a)} 0 L ${X(a)} ${f(h*.12)} Q ${X(a*.8)} ${f(h*.32)} ${X(dw*(.3+i*.05))} ${f(h*.47)} Q ${X(dw*(.25+i*.12))} ${f(h*.66)} ${X(a*.95)} ${FY} `; }
      el(g.drapes,'path',{d, fill:'none'},'stroke:var(--accentDk);stroke-width:calc(var(--lw) * 1.2);stroke-linecap:round'); }
    P(g.drapes, rrectD(f(sd?w-dw*.5-22:dw*.5-22),f(h*.47-9),44,18,7),'var(--sun)','d'); }
  g.flags=[]; if(flags) g.flags=[f(w*200/1920), f(w*1620/1920)].map(fx=>flagPole(g,fx,FY,1,{stripes:FLAG_SU, h:560, lw:lw/s}));
  g.floorY=FY; g.stageAt=[f(w/2),FY];
  g.rows=[]; g.rowsIn=[]; const rid='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id:rid}),'rect',{x:0, y:0, width:w, height:h}); const rv=el(g,'g',{'clip-path':`url(#${rid})`});
  for(let i=0;i<rows;i++){ const ry=f(h*(.9+i*.06)), bw=150, gap=42, off=i%2?0:(bw+gap)/2, n=Math.ceil(w/(bw+gap))+2;
    g.rowsIn.push(el(rv,'g')); const q=el(rv,'g'); g.rows.push(q);
    for(let j=-1;j<n;j++){ const bx=f(j*(bw+gap)-off); P(q, rrectD(bx,ry,bw,f(h-ry+20),18),'var(--woodDk)'); P(q, rrectD(f(bx+14),f(ry+14),bw-28,f(h-ry),10),'var(--mudLt)','d'); Lm(q,`M ${f(bx+26)} ${f(ry+26)} L ${f(bx+bw-26)} ${f(ry+26)}`); } }
  return g;
}
// courtroom: тло «зала суду» (суд над Пауерсом — Колонна зала Будинку Спілок, серпень 1960): (0,0) — лівий верхній кут, w × h (1920 × 1080). Світла стіна з білими колонами,
//   дві люстри (g.lamps — світло, opacity; lit=true — горять), герб над суддями (коло sun із зіркою), суддівський стіл на підвищенні з трьома високими кріслами посередині,
//   лава підсудного з поручнем ліворуч (dock=true), стіл доказів зі скляною вітриною праворуч (evidence=true), паркет від g.floorY = h·0,86.
// Фігурки (s ≈ 2.2 при h 1080): судді — у g.judges (група за столом; ноги в g.judgeAt[i], видно від грудей), підсудний — у g.dockIn (ноги в g.dockAt, бар'єр закриває нижче пояса).
// Речі на столі доказів — у g.evidence ((0,0) — середина стільниці під склом, g.evidenceAt — та сама точка в координатах тла; вітрина ≈ 300 × 90): silverDollar(cr.evidence, -60, -30, .6, {lw: LWc / s / .6}).
// Частини: g.wall, g.columns, g.lamps, g.emblem, g.bench, g.chairs, g.dock, g.table, g.glass (скло вітрини поверх речей), g.floorY.
function courtroom(parent,x,y,s,o={}){
  const {w=1920, h=1080, lit=true, dock=true, evidence=true, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), f=_f111, FY=f(h*.86);
  g.wall=el(g,'g'); F(g.wall, rectD(0,0,w,h),'var(--wall)');
  P(g.wall, rectD(-10,-10,w+20,f(h*.06+10)),'var(--hL)'); Ld(g.wall,`M -10 ${f(h*.045)} L ${w+10} ${f(h*.045)}`); P(g.wall, rectD(-10,f(h*.06),w+20,12),'var(--hM)','d');
  P(g.wall, rectD(-10,f(FY-70),w+20,70),'var(--hL)'); Ld(g.wall,`M -10 ${f(FY-58)} L ${w+10} ${f(FY-58)}`);
  P(g, rectD(-10,FY,w+20,f(h-FY+10)),'var(--wood)'); { let d=''; for(let px=60; px<=w; px+=90) d+=`M ${px} ${FY} L ${px-60} ${f(h+10)} `; Ld(g,d+`M -10 ${f(FY+40)} L ${w+10} ${f(FY+40)}`); }
  g.columns=el(g,'g');
  for(const cx of [w*.045,w*.25,w*.75,w*.955].map(f)){ const q=el(g.columns,'g'), ct=f(h*.06+12), cb=f(FY-70);
    P(q, rectD(cx-44,ct,88,22),'var(--hL)','d'); P(q, rectD(cx-34,ct+22,68,cb-ct-44),'var(--white)'); P(q, rectD(cx-44,cb-22,88,22),'var(--hL)','d');
    Ld(q,`M ${cx-16} ${ct+30} L ${cx-16} ${cb-30} M ${cx} ${ct+30} L ${cx} ${cb-30} M ${cx+16} ${ct+30} L ${cx+16} ${cb-30}`); Ld(q, circleD(cx-30,ct+11,5)+' '+circleD(cx+30,ct+11,5)); }
  g.lamps=[];
  for(const lx of [w*.375,w*.625].map(f)){ const ly=f(h*.2); Ld(g,`M ${lx} 0 L ${lx} ${f(ly-40)}`);
    const glow=el(g,'g',{},lit?'':'opacity:0'); el(glow,'path',{d:circleD(lx,ly,110), class:'n'},'fill:var(--flameLt);opacity:.25'); g.lamps.push(glow);
    P(g,`M ${lx-70} ${ly} Q ${lx} ${ly+44} ${lx+70} ${ly} Z`,'var(--sun)'); P(g, ellD(lx,ly,70,10),'var(--hM)','d'); P(g,`M ${lx-34} ${f(ly-40)} L ${lx+34} ${f(ly-40)} L ${lx+48} ${ly} L ${lx-48} ${ly} Z`,'var(--sun)','d');
    for(const dx of [-60,-30,0,30,60]){ P(g, rectD(lx+dx-4,ly-24,8,20),'var(--white)','d'); P(g,`M ${lx+dx} ${ly-38} Q ${lx+dx+5} ${ly-30} ${lx+dx} ${ly-25} Q ${lx+dx-5} ${ly-30} ${lx+dx} ${ly-38} Z`, lit?'var(--flameLt)':'var(--hL)','d'); } }
  g.emblem=el(g,'g'); { const ex=f(w/2), ey=f(h*.2); if(o.emblem===undefined || o.emblem===true || o.emblem==='su'){ P(g.emblem, circleD(ex,ey,58),'var(--sun)'); Ld(g.emblem, circleD(ex,ey,48)); F(g.emblem, polyD(starPts(ex,ey,40,16,5)),'var(--accent)'); } else _court119(g.emblem,ex,ey,o.emblem); }   // 1.19.0: emblem false | 'us'
  g.chairs=el(g,'g'); const bx0=f(w*.31), bx1=f(w*.69), bt=f(h*.5);
  g.judgeAt=[];
  for(const cx of [w*.4,w*.5,w*.6].map(f)){ const tall=cx===f(w*.5)?36:0; P(g.chairs, rrectD(cx-62,f(h*.3)-tall,124,f(bt-h*.3)+tall+20,24),'var(--woodDk)'); P(g.chairs, rrectD(cx-46,f(h*.3)-tall+16,92,f(bt-h*.3)+tall,16),'var(--accentDk)','d');
    g.judgeAt.push([cx,f(h*.6)]); }
  g.judges=el(g,'g');
  g.bench=el(g,'g'); P(g.bench, rectD(bx0-20,bt-18,bx1-bx0+40,22),'var(--woodDk)'); P(g.bench, rectD(bx0,bt+4,bx1-bx0,f(FY-bt-4)),'var(--wood)');
  { let d=''; const n=5, pw=(bx1-bx0-40)/n; for(let i=0;i<n;i++) d+=rectD(f(bx0+20+i*pw+8),f(bt+24),f(pw-16),f(FY-bt-60))+' '; Ld(g.bench,d); }
  P(g.bench, rectD(bx0-30,f(FY-14),bx1-bx0+60,14),'var(--woodDk)','d');
  g.dockIn=el(g,'g'); g.dock=el(g,'g'); g.dockAt=[f(w*.16),f(h*.85)];
  if(dock){ const d0=f(w*.05), d1=f(w*.27), dt=f(h*.74);
    P(g.dock, rectD(d0,dt,d1-d0,f(h-dt+10)),'var(--woodDk)'); Ld(g.dock, rectD(d0+16,dt+16,d1-d0-32,f(h-dt-30)));
    let d=''; for(let px=d0+18; px<d1-8; px+=34) d+=`M ${f(px)} ${f(dt-80)} L ${f(px)} ${dt} `; Ld(g.dock,d); limb(g.dock,`M ${d0} ${f(dt-82)} L ${d1} ${f(dt-82)}`,'var(--wood)',9);
    limb(g.dock,`M ${d0+6} ${f(dt-82)} L ${d0+6} ${dt}`,'var(--wood)',9); limb(g.dock,`M ${d1-6} ${f(dt-82)} L ${d1-6} ${dt}`,'var(--wood)',9); }
  g.table=el(g,'g'); g.evidence=el(g,'g'); g.glass=el(g,'g');
  const t0=f(w*.72), t1=f(w*.93), ty=f(h*.8), tc=f((t0+t1)/2); g.evidenceAt=[tc,f(ty-6)]; g.evidence.setAttribute('transform',`translate(${tc} ${f(ty-6)})`);
  if(evidence){ for(const lx of [t0+20,t1-20]) limb(g.table,`M ${lx} ${ty} L ${lx} ${f(h+10)}`,'var(--woodDk)',12);
    P(g.table, rectD(t0,ty,t1-t0,18),'var(--woodLt)'); Lm(g.table,`M ${t0+12} ${ty+6} L ${t1-12} ${ty+6}`);
    P(g.table, rectD(tc-150,ty-6,300,6),'var(--ironD)','d');
    P(g.glass, rectD(tc-150,ty-96,300,90),'none'); P(g.glass, rectD(tc-156,ty-102,312,8),'var(--ironD)','d');
    Lm(g.glass,`M ${tc-130} ${ty-20} L ${tc-90} ${ty-80} M ${tc-110} ${ty-16} L ${tc-84} ${ty-56} M ${tc+96} ${ty-30} L ${tc+126} ${ty-78}`); }
  g.floorY=FY;
  return g;
}

/* ==== Kit 1.12.0 (шортс short-10 «Ghost Tape #10», В'єтнам 1966; рішення власника): касета, магнітофонна дека, студійний пульт, студійний мікрофон, гучномовець для Huey,
   каплиця для блукаючих душ, бліде світло, пляма ліхтаря; helicopter({cabin}), hatProp({type:'pith'}), calendarPage({fit}). Нових кольорів і товщин немає; старе не змінено. ==== */
const _f112=v=>Math.round(v*10)/10;
const _HUEY112='M 150 -62 Q 150 -94 118 -110 L 70 -122 L 20 -126 L -40 -122 L -78 -112 L -90 -90 L -90 -52 Q -60 -38 -10 -36 L 90 -36 Q 148 -38 150 -62 Z';
// helicopter({type:'huey', cabin:true}): відчинений проріз дверей (темне нутро, сидіння, ремені), g.cabin — група в прорізі, обрізана по ньому ((0,0) — середина підлоги прорізу,
// без дзеркала навіть із flip; за дверима), g.cabinOut — те саме місце без обрізання, ПОВЕРХ дверей (те, що стирчить назовні), двері обрізані по корпусу
// (g.doorOpen — повний відкат дверей по x).
function _hueyCabin112(g,b,flip){
  const DX=20, DY=-44, tr=`translate(${DX} ${DY})${flip?' scale(-1 1)':''}`;
  P(b, rectD(-29,-103,98,58),'var(--ironXD)','d');
  F(b, rectD(-28.5,-78,97,13),'var(--ironD)'); Ld(b,'M -28 -78 L 68 -78 M -28 -65 L 68 -65');
  Ld(b,'M -4 -102 L -4 -78 M 24 -102 L 24 -78 M 52 -102 L 52 -78');
  const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'path',{d:rectD(-29,-103,98,58)});
  g.cabin=el(el(b,'g',{'clip-path':`url(#${id})`}),'g',{transform:tr});
  P(b, rectD(-30,-104,100,60),'none','d'); Lm(b,'M -26 -46 L 66 -46');
  g.cabinTr=tr;
  const id2='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id:id2}),'path',{d:_HUEY112}); g.doorClip=id2;
  g.doorAt=[flip?-DX:DX,-74]; g.doorOpen=-100;
}

/* ---- компакт-касета ---- */
// cassette: касета спереду; (0,0) — центр, ≈ 110 × 70 (s 1; у руку фігурки s ≈ .5: cassette(fig.hand, 0, 0, .5, {lw: LWc / sФігурки}); у бульбашку — s ≈ .7).
// Корпус ironD, паперова наклейка paper із червоною смужкою і написом label (Caveat, до 16 знаків; довший стискається), віконце з двома котушками.
// Частини: g.body, g.label, g.reels — [ліва, права] котушки: крутити T(c.reels[0], {rotation: 360, svgOrigin: c.reelAt[0], duration: 1, ease: 'none'}, at) (або в live()),
// g.reelAt — центри котушок ('x y'), rot — поворот навколо центру.
function cassette(parent,x,y,s,o={}){
  const {label='GHOST TAPE #10', rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  g.body=el(g,'g');
  P(g.body, rrectD(-55,-35,110,70,6),'var(--ironD)'); Lm(g.body,'M -48 -30 L -20 -30');
  F(g.body, circleD(-49,-29,2.2)+' '+circleD(49,-29,2.2)+' '+circleD(-49,29,2.2)+' '+circleD(49,29,2.2),'var(--ironL)');
  P(g.body,'M -32 35 L -27 21 L 27 21 L 32 35 Z','var(--ironM)','d');
  F(g.body, circleD(-17,28,2.6)+' '+circleD(17,28,2.6)+' '+rectD(-4,25,8,5),'var(--ironXD)');
  g.label=el(g,'g');
  P(g.label, rrectD(-46,-30,92,47,3),'var(--paper)','d'); F(g.label, rectD(-45,-29,90,4),'var(--accent)');
  _fit111(TX(g.label,0,-14,String(label),15,{font:'Caveat',weight:700,fill:'var(--ink)'}),84);
  P(g.label, rrectD(-28,-8,56,21,5),'var(--ironXD)','d');
  F(g.label, circleD(-15,2.5,8.6)+' '+circleD(15,2.5,6),'var(--mudXD)');
  g.reels=[]; g.reelAt=[];
  for(const rx of [-15,15]){ const q=el(g.label,'g'); g.reels.push(q); g.reelAt.push(`${rx} 2.5`);
    P(q, circleD(rx,2.5,4.4),'var(--white)','d'); F(q, circleD(rx,2.5,1.8),'var(--ironXD)');
    Ld(q,`M ${rx} -1.9 L ${rx} 0.7 M ${_f112(rx+3.8)} 4.7 L ${_f112(rx+1.6)} 3.4 M ${_f112(rx-3.8)} 4.7 L ${_f112(rx-1.6)} 3.4`); }
  return g;
}

/* ---- переносна магнітофонна дека ---- */
// tapeDeck: дека 1960-х під касету, вигляд спереду; (0,0) — низ посередині (стоїть на столі, пульті чи рамі дверей), ≈ 160 × 90 (s 1).
// Згори щілина: касету ставити в g.inSlot — групу ЗА передньою стінкою ((0,0) = g.slotAt, центр касети): cassette(d.inSlot, 0, 0, 1, {lw: LWc / sДеки}) — видно верхню половину;
// «виштовхнути» — T(касета, {y: -120, …}, at) усередині g.inSlot (касета виходить угору з-за стінки). Клавіші g.keys — [PLAY, REC]: натиснути T(d.keys[1], {y: 4, duration: .06}, at).
// g.lamp — червона лампа запису (opacity 0; lit:true — горить), g.body — передня стінка з клавішами й лампою, g.grille — гучномовець. flip — дзеркало (написи не дзеркаляться).
function tapeDeck(parent,x,y,s,o={}){
  const {flip=false, lit=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, X=v=>flip?-v:v;
  P(b, rrectD(-80,-90,160,24,6),'var(--ironL)');
  P(b, rrectD(-60,-87,120,9,3),'var(--ironXD)','d');
  g.slotAt=[0,-84]; g.inSlot=el(b,'g',{transform:`translate(0 -84)${flip?' scale(-1 1)':''}`});
  g.body=el(b,'g');
  P(g.body, rrectD(-80,-80,160,80,7),'var(--ironM)'); Lm(g.body,'M -70 -73 L 70 -73');
  for(const fx of [-66,50]) P(g.body, rrectD(fx,-2,16,5,2),'var(--ironXD)','d');
  g.grille=el(g.body,'g'); P(g.grille, circleD(-42,-38,25),'var(--ironD)');
  { let d=''; for(const yy of [-54,-46,-38,-30,-22]){ const hw=Math.sqrt(Math.max(0,20*20-(yy+38)*(yy+38))); d+=`M ${_f112(-42-hw)} ${yy} L ${_f112(-42+hw)} ${yy} `; } _Ls(g.grille,d,'var(--ironXD)',.9); }
  P(g.body, rrectD(4,-64,30,13,3),'var(--white)','d'); Ld(g.body,'M 14 -64 L 14 -51 M 24 -64 L 24 -51');
  P(g.body, circleD(58,-57,7),'var(--ironXD)'); P(g.body, circleD(58,-57,4.4),'var(--accentDk)','d');
  g.lamp=el(g.body,'g',{},lit?'':'opacity:0');
  el(g.lamp,'path',{d:circleD(58,-57,14), class:'n'},'fill:var(--accent);opacity:.35'); F(g.lamp, circleD(58,-57,4.4),'var(--accent)'); F(g.lamp, circleD(57,-58,1.8),'var(--flameLt)');
  F(g.body, rrectD(6,-33,64,24,3),'var(--ironXD)');
  g.keys=[];
  for(const [kx,tone] of [[9,'var(--hL)'],[40,'var(--accent)']]){ const q=el(g.body,'g'); g.keys.push(q);
    P(q, rrectD(kx,-31,27,16,3),tone); Lm(q,`M ${kx+5} -27 L ${kx+22} -27`); }
  TX(g, X(22.5), -37, 'PLAY', 9, {font:'Golos Text', weight:800, fill:'var(--white)', ls:1});
  TX(g, X(53.5), -37, 'REC', 9, {font:'Golos Text', weight:800, fill:'var(--white)', ls:1});
  return g;
}

/* ---- студійний пульт ---- */
// mixConsole: передня панель пульта звукозапису, вигляд спереду; (0,0) — середина верхнього краю, ≈ 840 × 270 (s 1).
// Дерев'яний бортик wood, панель ironD. Ліворуч ніша під деку: tapeDeck(p, x + c.deckAt[0]·s, y + c.deckAt[1]·s, 1.4·s) (g.deckS = 1.4 — ширина ніші під цей масштаб).
// Велика червона кнопка REC (g.rec; g.recAt = [-210,110] — центр для squash/svgOrigin), g.recLight — сяйво кнопки (opacity 0; lit:true — світиться).
// VU-прилад — gauge 0…10 із червоною зоною від 7: g.vu.needle, g.vu.deg(v) (T(c.vu.needle, {rotation: c.vu.deg(9), svgOrigin: '0 0'}, at)); під ним табличка vu ('SPOOK').
// Праворуч 4 вертикальні повзунки faders (підписи на паперових смужках, ≥ 27 px при s 1.7): g.faders[i] — ручка внизу, угору T(c.faders[0], {y: -c.travel, duration: .3}, at)
// (g.travel = 120), g.faderAt[i] — центр ручки внизу; g.knobs — ручки в ряд угорі (кожна окремо; крутити навколо g.knobAt[i]). g.body — усе нерухоме.
function mixConsole(parent,x,y,s,o={}){
  const {faders=['FUNERAL','ECHO','GIRL','GHOST'], vu='SPOOK', lit=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  g.body=el(g,'g');
  P(g.body, rrectD(-420,0,840,270,16),'var(--wood)'); Lm(g.body,'M -396 7 L 396 7');
  F(g.body, circleD(-410,262,2.4)+' '+circleD(410,262,2.4)+' '+circleD(-410,8,2.4)+' '+circleD(410,8,2.4),'var(--woodDk)');
  P(g.body, rrectD(-404,16,808,240,9),'var(--ironD)');
  P(g.body, rrectD(-414,8,228,40,6),'var(--ironXD)','d');
  g.deckAt=[-300,42]; g.deckS=1.4;
  P(g.body, rrectD(-30,24,428,224,7),'var(--ironM)','d');
  { let d=''; for(let i=0;i<5;i++){ const bx=-386+i*38; d+=rrectD(bx,206,26,18,3)+' '; } P(g.body,d,'var(--ironL)','d'); }
  F(g.body, rrectD(-384,210,22,4,2),'var(--accent)');
  g.knobs=[]; g.knobAt=[];
  const knob=(kx,ky,r)=>{ const q=el(g,'g'); g.knobs.push(q); g.knobAt.push(`${kx} ${ky}`); P(q, circleD(kx,ky,r),'var(--ironXD)'); P(q, circleD(kx,ky,r*.56),'var(--ironL)','d');
    _Ls(q,`M ${kx} ${_f112(ky-r*.9)} L ${kx} ${_f112(ky-r*.4)}`,'var(--white)',.9); };
  for(const kx of [-372,-322,-272]) knob(kx,96,11);
  const FX=[10,120,230,340].slice(0,Math.max(1,Math.min(4,faders.length)));
  for(const fx of FX){ knob(fx-18,44,8); knob(fx+18,44,8); }
  g.recAt=[-210,110];
  g.recLight=el(g,'g',{},lit?'':'opacity:0');
  el(g.recLight,'path',{d:circleD(-210,110,62), class:'n'},'fill:var(--flameLt);opacity:.18');
  el(g.recLight,'path',{d:circleD(-210,110,48), class:'n'},'fill:var(--accent);opacity:.4');
  P(g.body, circleD(-210,110,37),'var(--ironXD)');
  g.rec=el(g,'g'); P(g.rec, circleD(-210,110,29),'var(--accent)'); Lm(g.rec,'M -230 100 Q -224 88 -212 86');
  TX(g.rec,-210,117,'REC',19,{font:'Podkova', fill:'var(--white)', ls:1});
  g.vu=gauge(g,-100,104,1,{min:0, max:10, ticks:5, label:'VU', redFrom:7, r:50, lw:lw/s});
  P(g.body, rrectD(-148,182,96,26,3),'var(--paper)','d');
  _fit111(TX(g.body,-100,201,String(vu),16,{font:'Golos Text', weight:800, fill:'var(--ink)', ls:1}),86);
  g.faders=[]; g.faderAt=[]; g.travel=120;
  FX.forEach((fx,i)=>{
    P(g.body, rrectD(fx-4,64,8,138,4),'var(--ironXD)','d');
    { let d=''; for(let yy=70;yy<=194;yy+=15.5) d+=`M ${fx+16} ${_f112(yy)} L ${fx+24} ${_f112(yy)} `; Ld(g.body,d); }
    P(g.body, rrectD(fx-48,212,96,28,3),'var(--paper)','d');
    _fit111(TX(g.body,fx,232,String(faders[i]),16,{font:'Golos Text', weight:800, fill:'var(--ink)', ls:1}),88);
    const q=el(g,'g'); g.faders.push(q); g.faderAt.push([fx,190]);
    P(q, rrectD(fx-20,180,40,20,4),'var(--hL)'); _Ls(q,`M ${fx-16} 190 L ${fx+16} 190`,'var(--ironXD)',.9); Lm(q,`M ${fx-14} 184 L ${fx+6} 184`); });
  return g;
}

/* ---- студійний мікрофон ---- */
// studioMic: мікрофон 1960-х на стійці; (0,0) — підлога під стійкою, ≈ 50 × 270 (s 1; голівка на рівні обличчя фігурки sФ — при s ≈ .5·sФ на тій самій підлозі).
// g.head — голівка-капсула з решіткою на вилці (g.headAt = [0,-240] — центр голівки: звідти кільця звуку), g.stand — основа, штанга, кабель.
function studioMic(parent,x,y,s,o={}){
  const {lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  g.stand=el(g,'g');
  limb(g.stand,'M 2 -40 Q -6 -14 -30 -3','var(--ironXD)',1.6);
  P(g.stand, ellD(0,-5,25,7),'var(--ironD)'); Lm(g.stand,'M -16 -8 L -4 -10');
  limb(g.stand,'M 0 -10 L 0 -206','var(--ironL)',4);
  P(g.stand, rrectD(-5,-130,10,14,3),'var(--ironD)','d');
  limb(g.stand,'M -17 -236 L -17 -212 Q -17 -205 -10 -205 L 10 -205 Q 17 -205 17 -212 L 17 -236','var(--ironM)',2.6);
  g.headAt=[0,-240];
  g.head=el(g,'g');
  P(g.head, rrectD(-13,-270,26,58,13),'var(--smoke2)');
  P(g.head,'M -13 -246 L -13 -257 Q -13 -270 0 -270 Q 13 -270 13 -257 L 13 -246 Z','var(--ironM)','d');
  _Ls(g.head,'M -9 -262 L 9 -262 M -12 -256 L 12 -256 M -12 -250 L 12 -250 M -5 -268 L -5 -246 M 0 -269 L 0 -246 M 5 -268 L 5 -246','var(--ironXD)',.5);
  P(g.head, rectD(-13.5,-246,27,5),'var(--ironD)','d'); Lm(g.head,'M -8 -236 L -8 -220');
  for(const kx of [-17,17]) P(g.head, circleD(kx,-232,3.2),'var(--ironXD)','d');
  return g;
}

/* ---- гучномовець психвійни для Huey ---- */
// speakerPod: ящик-підсилювач ironD із 2 × 3 рупорами (задній ряд темніший), кронштейн; (0,0) — точка кріплення кронштейна, рупори праворуч, ≈ 90 × 70 (під helicopter s 1:
// speakerPod(h.cabinOut, -36, -10, .6, {flip: true, rot: -30, lw: LWc / sГелікоптера}) — біля переднього краю прорізу, рупорами вниз-ліворуч у Huey з flip). flip — дзеркало, rot — поворот навколо (0,0).
// g.horns — 6 рупорів (3 задні, 3 передні) · g.waves — дуги звуку від рупорів (opacity 0; g.waveArcs — кожна; g.waveAt — центр рупорів) · g.dent — прим'ятий перед (opacity 0)
// · g.sparks — іскри влучання (opacity 0) · g.box.
function speakerPod(parent,x,y,s,o={}){
  const {flip=false, rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  P(b, rrectD(-4,-11,8,22,2),'var(--ironD)','d'); limb(b,'M 2 0 L 16 0','var(--ironXD)',5);
  g.box=el(b,'g'); P(g.box, rrectD(14,-28,30,56,5),'var(--ironD)'); Lm(g.box,'M 20 -22 L 20 8');
  F(g.box, circleD(29,-20,2)+' '+circleD(29,20,2),'var(--ironL)');
  g.horns=[];
  const horn=(hx,hy,tone)=>{ const q=el(b,'g'); g.horns.push(q);
    P(q,`M ${hx} ${hy-5} L ${hx+34} ${hy-11} L ${hx+34} ${hy+11} L ${hx} ${hy+5} Z`,tone);
    P(q, ellD(hx+34,hy,4.4,11.5),'var(--ironXD)','d'); Lm(q,`M ${hx+4} ${hy-3} L ${hx+26} ${hy-7}`); };
  for(const hy of [-23,0,23]) horn(36,hy-6,'var(--ironD)');
  for(const hy of [-23,0,23]) horn(44,hy,'var(--ironM)');
  g.waveAt=[flip?-86:86,0];
  g.waves=el(b,'g',{},'opacity:0'); g.waveArcs=[];
  for(const r1 of [22,34,46]){ const q=el(g.waves,'g'); g.waveArcs.push(q);
    limb(q,`M ${_f112(86+r1*.5)} ${_f112(-r1*.86)} A ${r1} ${r1} 0 0 1 ${_f112(86+r1*.5)} ${_f112(r1*.86)}`,'var(--white)',1.6); }
  g.dent=el(b,'g',{},'opacity:0');
  P(g.dent,'M 70 -14 L 78 -9 L 74 -2 L 82 3 L 76 9 L 80 14 L 72 12 L 68 4 L 73 -1 L 67 -7 Z','var(--ironXD)','d');
  Ld(g.dent,'M 62 -6 L 70 -2 M 64 7 L 71 4 M 76 -16 L 79 -11');
  g.sparks=el(b,'g',{},'opacity:0');
  for(const [sx,sy,r] of [[90,-16,8],[98,6,6],[84,20,5]]){ P(g.sparks, polyD(starPts(sx,sy,r,r*.3,4)),'var(--flameLt)','d'); F(g.sparks, circleD(sx,sy,r*.22),'var(--white)'); }
  return g;
}

/* ---- каплиця для блукаючих душ ---- */
// spiritShrine: в'єтнамська придорожня каплиця (miếu) — будиночок на кам'яному стовпчику, червоний дах із загнутими кінцями, темна ніша без написів і зображень;
// на полиці перед ним — горщик пахощів із трьома паличками, чашечка, тарілочка з фруктами; (0,0) — земля під стовпчиком, ≈ 110 × 220 (s 1).
// g.tips — жар на кінчиках паличок (opacity; smoke:true — горить з кадру 0, інакше 0) · g.smoke — три тонкі хвилясті цівки диму ≈ 600 угору (opacity 0, доки не smoke):
//   gsap.set(sh.smoke, {opacity: 1, scaleY: 0, svgOrigin: sh.smokeAt}); T(sh.smoke, {scaleY: 1, duration: 1}, at) — svgOrigin лише раз, у set (повтор у твіні зсуває групу); g.wisps — кожна цівка
//   (хилити: T(sh.smoke, {skewX: -12}, at)); g.smokeAt — '0 -166' (кінчики паличок) · g.roof, g.house, g.offerings.
function spiritShrine(parent,x,y,s,o={}){
  const {smoke=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), f=_f112;
  P(g, rrectD(-17,-8,34,10,2),'var(--stone)');
  P(g, rectD(-7,-112,14,105),'var(--stone)'); Ld(g,'M -7 -80 L 7 -80 M -7 -46 L 7 -46'); Lm(g,'M -3 -106 L -3 -86');
  P(g, rrectD(-52,-120,104,10,3),'var(--wood)'); Lm(g,'M -46 -117 L 40 -117');
  P(g,'M -40 -110 L -10 -110 L -7 -100 L -37 -104 Z M 40 -110 L 10 -110 L 7 -100 L 37 -104 Z','var(--woodDk)','d');
  g.house=el(g,'g');
  P(g.house, rectD(-32,-176,64,56),'var(--wall2)');
  P(g.house, archD(-17,-166,34,46),'var(--glass)','d');
  P(g.house, rectD(-32,-176,7,56)+' '+rectD(25,-176,7,56),'var(--accentDk)','d');
  P(g.house, rectD(-36,-124,72,5),'var(--wall)','d');
  g.roof=el(g,'g');
  P(g.roof,'M -40 -176 Q -50 -176 -56 -188 Q -48 -182 -38 -184 L -24 -200 L 24 -200 L 38 -184 Q 48 -182 56 -188 Q 50 -176 40 -176 Z','var(--accent)');
  Ld(g.roof,'M -30 -178 L -16 -198 M -14 -178 L -6 -198 M 0 -178 L 0 -198 M 14 -178 L 6 -198 M 30 -178 L 16 -198');
  P(g.roof,'M -28 -200 Q -36 -200 -40 -212 Q -34 -206 -27 -207 L 27 -207 Q 34 -206 40 -212 Q 36 -200 28 -200 Z','var(--accentDk)');
  P(g.roof, circleD(0,-210,3.4),'var(--sun)','d');
  g.offerings=el(g,'g');
  P(g.offerings,'M -38 -130 L -36 -120 L -28 -120 L -26 -130 Z','var(--white)','d');
  P(g.offerings, ellD(34,-121,15,3),'var(--white)','d');
  P(g.offerings, circleD(28,-127,5.2),'var(--flame)'); P(g.offerings, circleD(39,-127,5.2),'var(--leafLt)'); P(g.offerings, circleD(33.5,-135,4.6),'var(--sun)');
  for(const [x0,x1,yt] of [[-4,-7,-163],[0,0,-166],[4,7,-163]]) limb(g.offerings,`M ${x0} -132 L ${x1} ${yt}`,'var(--accentDk)',1.4);
  P(g.offerings,'M -12 -120 L -14 -133 L 14 -133 L 12 -120 Z','var(--hM)'); P(g.offerings, ellD(0,-133,15,3),'var(--hD)','d');
  g.tips=el(g,'g',{},smoke?'':'opacity:0');
  for(const [tx,ty] of [[-7,-163],[0,-166],[7,-163]]){ el(g.tips,'path',{d:circleD(tx,ty,5), class:'n'},'fill:var(--flameLt);opacity:.45'); F(g.tips, circleD(tx,ty,2),'var(--ember)'); }
  g.smokeAt='0 -166';
  g.smoke=el(g,'g',{},smoke?'':'opacity:0'); g.wisps=[];
  [[-7,-163,7,-1],[0,-166,9,1],[7,-163,8,-1]].forEach(([x0,y0,amp,ph],k)=>{ const q=el(g.smoke,'g'); g.wisps.push(q);
    const pt=i=>{ const t=i/30, yy=y0-t*600, xx=x0+Math.sin(t*Math.PI*2*(4+k*.5)+ph)*amp*(.45+1.5*t)+t*(k-1)*30; return [f(xx),f(yy)]; };
    for(const [a,bnd,kw,op] of [[0,10,1.1,.75],[10,20,1.4,.45],[20,30,1.9,.2]]){ let [px,py]=pt(a), d=`M ${px} ${py}`;
      for(let i=a+1;i<bnd;i++){ const [cx,cy]=pt(i), [nx,ny]=pt(i+1); d+=` Q ${cx} ${cy} ${f((cx+nx)/2)} ${f((cy+ny)/2)}`; } [px,py]=pt(bnd); d+=` L ${px} ${py}`;
      el(q,'path',{d, fill:'none'},`stroke:var(--smoke2);stroke-width:calc(var(--lw) * ${kw});stroke-linecap:round;stroke-linejoin:round;opacity:${op}`); } });
  return g;
}

/* ---- бліде світло (блукаюча душа) ---- */
// wisp: м'яке кругле біле світло без обличчя, хвоста й «простирадла»: ядро + короткий круглий ореол; (0,0) — центр, ≈ 40 × 40 (s 1).
// g.core — ядро, g.halo — ореол (повільно мерехтіти opacity кожного окремо).
function wisp(parent,x,y,s,o={}){
  const {lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  g.halo=el(g,'g');
  for(let i=0;i<7;i++) el(g.halo,'path',{d:circleD(0,0,_f112(20-i*1.6)), class:'n'},'fill:var(--sunHalo);opacity:.085');
  g.core=el(g,'g');
  for(const [r,a] of [[9.5,.35],[8,.5]]) el(g.core,'path',{d:circleD(0,0,r), class:'n'},`fill:var(--paper);opacity:${a}`); F(g.core, circleD(0,0,6.2),'var(--white)');
  return g;
}

/* ---- пляма світла ліхтаря ---- */
// lightPool: пляма світла на землі без конуса — еліпс paper із м'яким краєм (8 кілець, у центрі opacity ≈ .3), класти поверх темної заслони; (0,0) — центр;
// rx — піврадіус по x (145), ry — по y (типово = rx, коло). g.rings — кільця (зовнішнє першим).
function lightPool(parent,x,y,s,o={}){
  const {rx=145, ry=rx, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw); g.rings=[];
  for(let i=0;i<8;i++){ const k=1-i*.06; g.rings.push(el(g,'path',{d:ellD(0,0,_f112(rx*k),_f112(ry*k)), class:'n'},'fill:var(--paper);opacity:.044')); }
  return g;
}

/* ---- в'єтнамський пробковий шолом (hatProp type 'pith') ---- */
// hatProp(p,x,y,s,{type:'pith', buried, leaf, hatTone, band}) — збоку, (0,0) — низ крис посередині, ≈ 60 × 40 (s 1, як на фігурці s 1); без емблеми; hatTone — mudLt, band — стрічка (mud).
// buried:true — нижня третина під горбиком землі з листям і корінням; leaf:true — сухий листок на крисах з кадру 0 (g.leaf — окремо, opacity 0 без leaf;
//   «упасти»: gsap.set(h.leaf, {opacity: 1, y: -200, rotation: -30, svgOrigin: h.leafAt}); T(h.leaf, {y: 0, rotation: 0, duration: 1.2, ease: 'sine.inOut'}, at) — svgOrigin лише в set).
// g.hat, g.mound (горбик; порожній без buried), g.leaf, g.leafAt = '20 -7'.
function _pith112(g,hat,o){
  const t=o.hatTone||'var(--mudLt)';
  P(hat,'M -30 3 Q -27 -4 -18 -8 L 18 -8 Q 27 -4 30 3 Q 25 5.5 18 2.6 Q 0 .6 -18 2.6 Q -25 5.5 -30 3 Z',t);
  P(hat,'M -18 -7 Q -20.5 -35 0 -36 Q 20.5 -35 18 -7 Z',t);
  P(hat,'M -18.6 -12 L 18.6 -12 L 18.2 -7.6 L -18.2 -7.6 Z', o.band||'var(--mud)','d');
  P(hat, ellD(0,-36.2,3.6,1.7),t,'d');
  Ld(hat,'M 0 -35 Q 1.6 -24 1 -12 M -10 -31 Q -12.6 -22 -12.4 -12 M 10 -31 Q 12.6 -22 12.4 -12');
  Lm(hat,'M -13 -25 Q -9 -31.5 -3 -32.5');
  g.mound=el(hat,'g');
  if(o.buried){
    limb(g.mound,'M -44 5 Q -34 -8 -16 -6','var(--woodDk)',1.4); limb(g.mound,'M 44 6 Q 36 -4 24 -4 Q 16 -4 10 -1','var(--woodDk)',1.2);
    P(g.mound,'M -42 6 Q -36 -3 -24 -4 Q -10 -6 2 -4 Q 18 -7 30 -3 Q 40 -1 44 6 Z','var(--soilDk)');
    leaf(g.mound,-32,-3,-14,-6,4,'var(--leafDk)'); leaf(g.mound,-4,-4,-20,0,3.6,'var(--mudD)'); leaf(g.mound,30,-3,12,-5,3.8,'var(--leafDk)'); leaf(g.mound,38,1,24,-1,3,'var(--mudD)');
    limb(g.mound,'M -22 3 Q -8 -2 8 0','var(--woodDk)',1.2); }
  g.leafAt='20 -7';
  g.leaf=el(hat,'g',{},o.leaf?'':'opacity:0');
  leaf(g.leaf,11,-9.5,29,-5,5,'var(--flame)'); Ld(g.leaf,'M 12.5 -9.2 L 27 -5.6');
}

/* ==== Kit 1.13.0 (шортс short-11 «Operation Rooster 53», 1969; дозвіл власника 25.11): радянська РЛС П-12 на колісному причепі; helicopter({type:'ch53'}).
   Нових кольорів і товщин немає; старе не змінено (helicopter без type:'ch53' іде старою гілкою байт у байт). ==== */
const _f113=v=>Math.round(v*100)/100;
// «ковбаска» як limb, але з d, який можна переписати: повертає функцію set(d)
function _limb113(parent,tone,wd){
  const a=el(parent,'path',{d:'M 0 0', fill:'none'},`stroke:var(--line);stroke-width:calc(${wd}px + var(--lw) * 2);stroke-linecap:round;stroke-linejoin:round`);
  const b=el(parent,'path',{d:'M 0 0', fill:'none'},`stroke:${tone};stroke-width:${wd}px;stroke-linecap:round;stroke-linejoin:round`);
  return d=>{ a.setAttribute('d',d); b.setAttribute('d',d); };
}

/* ---- РЛС П-12 на причепі ---- */
// p12Radar: радянська РЛС П-12 (1969) збоку: кабіна-фургон на чотириколісному причепі, опорна плита щогли з 4 болтами на даху, щогла з антеною (дві балки з прутами).
// (0,0) — земля під серединою причепа (колеса стоять на y 0), ≈ 650 × 770 (s 1: кабіна x −220…220, y −275…−65; антена x −270…270, y −790…−630).
// Опції: antenna (true) — щогла з антеною на даху (false — лише кабіна з плитою й болтами, як у 03); folded 0..1 — прути антени лягають; lay 0..1 — щогла з антеною
// перекидається назад і лягає пласко на дах; air 0..1 — причіп у повітрі (колеса провисають на ресорах на 10); shadow (true; при air — false) — тінь під колесами;
// spare — зайвий болт видно з кадру 0; label ('P-12') — трафарет.
// Частини: g.trailer (платформа, дишло, колеса) · g.wheels — 4 колеса (крутити навколо g.wheelAt[i]) · g.cabin (кабіна з плитою щогли, болтами й вушками; без щогли)
// · g.eyes = [[−195,−282],[195,−282]] — вушка під гаки · g.mastBase — плита · g.bolts — 4 болти плити (кожен окремо; центри g.boltAt[i] — 'x y' для svgOrigin)
// · g.spare — зайвий болт на даху під антеною (opacity 0; центр g.spareAt) · g.rig — щогла + антена (підіймати окремо: T(r.rig, {y: -900}, at)) · g.mast · g.antenna
// · g.elements — усі прути · g.shadow · g.label. Вміння в g.pose: folded, lay, air — T(r.pose, {folded: 1, duration: .4}, at), T(r.pose, {lay: 1, duration: .6}, at).
// g.rigAt() → [x,y] точки троса на антені (середина верхньої балки) за поточної pose; g.mastTop() → [x,y] верху щогли.
function p12Radar(parent,x,y,s,o={}){
  const {antenna=true, folded=0, lay=0, air=0, spare=false, label='P-12', lw=LWc} = o;
  const shadow='shadow' in o ? o.shadow : !air;
  const g=G(parent,x,y,s,{},lw), f=_f113;
  g.shadow=el(g,'g',{},shadow?'':'opacity:0'); F(g.shadow, ellD(0,7,240,14),'var(--landDk)');
  // причіп: дишло, колеса (за платформою), платформа
  g.trailer=el(g,'g');
  limb(g.trailer,'M -236 -52 L -314 -18','var(--ironD)',7);
  limb(g.trailer, circleD(-322,-14,8),'var(--ironD)',3.4);
  const wg=el(g.trailer,'g'); g.wheels=[]; g.wheelAt=[];
  for(const wx of [-150,-80,80,150]){ const q=el(wg,'g'); g.wheels.push(q); g.wheelAt.push(`${wx} -34`);
    P(q, circleD(wx,-34,34),'var(--ironXD)'); Lm(q,`M ${wx-25} -52 Q ${wx-31} -38 ${wx-27} -24`);
    P(q, circleD(wx,-34,15),'var(--ironL)','d');
    { let d=''; for(let i=0;i<5;i++){ const a=i/5*Math.PI*2-Math.PI/2; d+=circleD(f(wx+Math.cos(a)*9.5),f(-34+Math.sin(a)*9.5),1.9)+' '; } F(q,d,'var(--ironD)'); }
    F(q, circleD(wx,-34,4.4),'var(--ironD)'); }
  P(g.trailer, rectD(-240,-65,480,20),'var(--ironD)'); Lm(g.trailer,'M -230 -60 L 230 -60');
  F(g.trailer, circleD(-226,-52,2.2)+' '+circleD(-115,-52,2.2)+' '+circleD(0,-52,2.2)+' '+circleD(115,-52,2.2)+' '+circleD(226,-52,2.2),'var(--ironXD)');
  // кабіна-фургон
  g.cabin=el(g,'g');
  for(const ex of [-195,195]) limb(g.cabin, circleD(ex,-282,8),'var(--ironD)',4);
  P(g.cabin, rrectD(-220,-275,440,210,10),'var(--ironL)'); Lm(g.cabin,'M -206 -266 L 206 -266');
  Ld(g.cabin,'M -220 -88 L 220 -88 M -60 -275 L -60 -88 M 210 -250 L 210 -100');
  P(g.cabin, rrectD(-190,-230,80,160,4),'var(--ironM)','d'); Lm(g.cabin,'M -182 -222 L -182 -150');
  F(g.cabin, rectD(-194,-214,5,14)+' '+rectD(-194,-102,5,14),'var(--ironXD)');
  P(g.cabin, rrectD(-128,-160,8,20,3),'var(--ironXD)','d');
  P(g.cabin, rrectD(60,-240,100,50,6),'var(--glass)','d'); Lm(g.cabin,'M 72 -230 L 96 -230'); Ld(g.cabin,'M 110 -240 L 110 -190');
  for(const vy of [-176,-162,-148]) P(g.cabin, rrectD(168,vy,34,5,2),'var(--ironD)','d');
  g.label=TX(g.cabin,20,-110,String(label),44,{font:'Podkova',fill:'var(--ink)'});
  g.eyes=[[-195,-282],[195,-282]];
  // опорна плита щогли з болтами; зайвий болт — за плитою на даху
  const bolt=(q,bx,by)=>{ P(q, polyD([0,1,2,3,4,5].map(i=>[bx+Math.cos(i*Math.PI/3)*9, by+Math.sin(i*Math.PI/3)*9])),'var(--ironM)'); F(q, circleD(bx,by,3.6),'var(--ironD)'); Lm(q,`M ${bx-5} ${by-5} L ${bx+1} ${by-7.4}`); };
  g.spare=el(g.cabin,'g',{},spare?'':'opacity:0'); g.spareAt='110 -284'; bolt(g.spare,110,-284);
  g.mastBase=el(g.cabin,'g');
  P(g.mastBase, rectD(-62,-300,124,25),'var(--ironM)'); Lm(g.mastBase,'M -54 -296 L 54 -296');
  g.bolts=[]; g.boltAt=[];
  for(const bx of [-48,-18,18,48]){ const q=el(g.mastBase,'g'); g.bolts.push(q); g.boltAt.push(`${bx} -287`); bolt(q,bx,-287); }
  // щогла + антена: форми переписуються з pose, transform самих груп вільний для сцени
  g.rig=el(g,'g'); g.mast=el(g.rig,'g'); g.antenna=el(g.rig,'g');
  let fv=+folded||0, lv=+lay||0, av=+air||0, put=()=>{}, top=-610, yU=-760;
  if(antenna){
    const struts=[0,1,2,3].map(()=>_limb113(g.antenna,'var(--ironL)',3));
    const stands=P(g.antenna,'M 0 0','var(--ironL)');
    g.elements=el(g.antenna,'g');
    const rods=[0,1].map(()=>[0,1,2,3,4,5,6,7].map(()=>P(g.elements,'M 0 0','var(--ironL)')));
    const beams=[0,1].map(()=>P(g.antenna,'M 0 0','var(--ironL)'));
    const mast=P(g.mast,'M 0 0','var(--ironL)'), mastLm=Lm(g.mast,'M 0 0'), head=P(g.mast,'M 0 0','var(--ironM)');
    put=()=>{ const F1=Math.max(0,Math.min(1,fv)), L1=Math.max(0,Math.min(1,lv)), c=Math.cos(L1*Math.PI/2), dl=Math.max(4,60*(1-.9*F1)*Math.max(c,.08));
      top=-300-Math.max(14,310*c); const yL=-318-342*c; yU=yL-100*c-9*(1-c);
      mast.setAttribute('d',rectD(-8,f(top),16,f(-300-top))); mastLm.setAttribute('d',`M -3 ${f(top+12)} L -3 ${f(Math.max(top+12,-306))}`);
      head.setAttribute('d',rrectD(-15,f(top-9),30,11,4));
      struts[0](`M 0 ${f(top)} L -250 ${f(yL)}`); struts[1](`M 0 ${f(top)} L 250 ${f(yL)}`); struts[2](`M 0 ${f(top)} L -130 ${f(yU)}`); struts[3](`M 0 ${f(top)} L 130 ${f(yU)}`);
      stands.setAttribute('d',[-270,0,270].map(sx=>rectD(sx-3,f(yU),6,f(yL-yU))).join(' '));
      [yU,yL].forEach((by,k)=>{ beams[k].setAttribute('d',rrectD(-270,f(by-4),540,8,3));
        rods[k].forEach((rp,i)=>rp.setAttribute('d',rrectD(-241+68*i,f(by-dl/2),6,f(dl),3))); }); };
  } else g.elements=el(g.antenna,'g');
  const putAir=()=>wg.setAttribute('transform',`translate(0 ${f(10*Math.max(0,Math.min(1,av)))})`);
  _pose(g,'folded',()=>fv,v=>{ fv=+v||0; put(); });
  _pose(g,'lay',()=>lv,v=>{ lv=+v||0; put(); });
  _pose(g,'air',()=>av,v=>{ av=+v||0; putAir(); });
  put(); putAir();
  g.rigAt=()=>[0,f(yU-4)]; g.mastTop=()=>[0,f(top)];
  return g;
}

/* ---- важкий транспортний гелікоптер CH-53 (helicopter type 'ch53') ---- */
// helicopter(p,x,y,s,{type:'ch53', flip, gear=true, tone='var(--ironM)', marks=false, alarm=false, burst=false}) — CH-53 «Sea Stallion» збоку, ніс праворуч,
// (0,0) — земля під колесами (як у huey), ≈ 600 завдовжки з хвостом (≈ 1,5 × huey), гвинт ≈ 600, висота до втулки 222. Шестилопатевий гвинт, два двигуни на даху,
// спонсони з основними колесами, кормова рампа, хвостовий пілон із гвинтом. marks — кокарда на хвостовій балці ('il' | 'us' | …, як у roundel; false — без).
// Ті самі частини, що в huey/cobra: g.rotor (у live(): gsap.set(h.rotor, {scaleX: Math.cos(g * 46)})), g.disc, g.tailRotor, g.hub, g.gear, g.body. Нове:
// g.hook — гак підвісу під черевом; g.hookXY = [x,y] точки троса в координатах гелікоптера (з урахуванням flip); g.hookAt = [x,y] тієї ж точки в координатах parent на момент виклику
// (трос: від h.hookAt униз; якщо гелікоптер потім рухається — x + h.hookXY[0]·s, y + h.hookXY[1]·s від його нових x, y).
// g.hose — гідравлічний шланг під черевом біля гака з латунними муфтами: g.hoseLine — цілий; g.coupling — муфта, що рветься (центр g.burstAt — 'x y' для svgOrigin: тремтіти/випинатись);
// g.hoseEnds — [задній, передній] обірвані кінці (opacity 0; burst:true — видно; бити: rotation навколо g.hoseEndAt[i]); g.spray — віяло з 12 крапель ink (opacity 0; g.drops — кожна).
// g.cockpit — група у вікні кабіни, обрізана по склу, без дзеркала навіть із flip: (0,0) — середина низу бокового вікна, пілот від плечей — person(h.cockpit, 0, 38, .7, 'pilot', false, false, LWc / sГелікоптера, {…});
// g.cockpitAt = [x,y] тієї точки в координатах гелікоптера; g.alarm — червона лампа тривоги у вікні (opacity 0; alarm:true — горить).
function _ch53113(parent,x,y,s,o){
  const {flip=false, gear=true, tone='var(--ironM)', marks=false, alarm=false, burst=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, dk='var(--ironD)', X=v=>flip?-v:v, f=_f113;
  const hide=(q,on)=>{ if(!on) q.setAttribute('style','opacity:0'); return q; };
  if(gear) F(b, ellD(-20,0,250,7),'var(--landDk)');
  g.gear=hide(el(b,'g'),gear);
  g.body=el(b,'g');
  // хвостовий пілон зі стабілізатором і дальній двигун (за фюзеляжем)
  P(g.body,'M -290 -148 L -340 -276 L -316 -280 L -262 -150 Z',tone);
  Ld(g.body,'M -300 -170 L -328 -256');
  P(g.body,'M 6 -158 L 8 -186 Q 10 -196 22 -196 L 100 -194 Q 112 -193 112 -182 L 108 -160 Z',dk);
  // фюзеляж: ніс праворуч, рівне черево, рампа знизу ззаду, хвостова балка
  const FUS='M 196 -40 Q 236 -42 242 -80 Q 244 -112 216 -134 L 188 -152 L 40 -158 L -120 -158 L -318 -150 L -322 -126 L -196 -114 L -124 -44 L -100 -40 Z';
  P(g.body,FUS,tone);
  Lm(g.body,'M 160 -150 L -100 -152 M -130 -152 L -300 -145');
  Ld(g.body,'M 150 -152 L 150 -42 M -120 -158 L -120 -58 M -112 -46 L -184 -114 M -196 -114 L -196 -150');
  P(g.body, rectD(112,-132,28,84),'none','d'); P(g.body, rrectD(117,-126,18,16,4),'var(--glass)','d');
  { let d=''; for(const wx of [-88,-44,0,44]) d+=rrectD(wx,-130,18,16,4)+' '; P(g.body,d,'var(--glass)','d'); }
  // спонсон з основними колесами
  P(g.body,'M -36 -38 L -44 -64 Q -40 -80 -18 -80 L 66 -80 Q 84 -78 88 -60 L 86 -38 Z',tone,'d'); Lm(g.body,'M -30 -72 L 50 -72');
  g.marks=el(b,'g'); if(marks) roundel(g.marks,-210,-134,1,{mark:marks,r:11,lw:lw/s});
  // скло кабіни: бокове вікно (з пілотом), передній шибок, нижнє вікно
  const GL='M 146 -144 L 188 -150 L 214 -134 Q 234 -118 238 -100 L 238 -94 L 146 -94 Z';
  P(b,GL,'var(--glass)','d');
  P(b,'M 212 -88 L 236 -88 Q 236 -66 224 -56 L 212 -56 Z','var(--glass)','d');
  const cid='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id:cid}),'path',{d:GL});
  const cw=el(b,'g',{'clip-path':`url(#${cid})`});
  g.cockpit=el(cw,'g',{transform:`translate(168 -94)${flip?' scale(-1 1)':''}`}); g.cockpitAt=[X(168),-94];
  g.alarm=el(cw,'g',{},alarm?'':'opacity:0');
  el(g.alarm,'path',{d:circleD(152,-136,11), class:'n'},'fill:var(--accent);opacity:.4'); F(g.alarm, circleD(152,-136,3.6),'var(--accent)'); F(g.alarm, circleD(151,-137,1.4),'var(--flameLt)');
  P(b,GL,'none','d'); Ld(b,'M 190 -150 L 190 -94'); Lm(b,'M 200 -140 L 216 -126');
  // пілон гвинта й ближній двигун
  P(b,'M -46 -156 L -34 -194 L 62 -198 L 80 -156 Z',tone); Ld(b,'M -20 -192 L -26 -158');
  P(b,'M 14 -152 L 16 -178 Q 18 -188 30 -188 L 112 -186 Q 126 -185 126 -172 L 122 -154 Z',tone);
  P(b, ellD(124,-170,4.4,11),'var(--ironXD)','d'); P(b, rrectD(2,-182,16,24,4),dk,'d'); Lm(b,'M 34 -182 L 100 -181');
  // гак підвісу
  g.hook=el(b,'g');
  P(g.hook,'M -4 -41 L 16 -41 L 12 -33 L 0 -33 Z',dk,'d'); limb(g.hook,'M 6 -33 L 6 -27',dk,3);
  limb(g.hook,'M 6 -27 Q 4 -18 10 -17 Q 15 -17 15 -23','var(--ironL)',2.4);
  g.hookXY=[X(10),-17]; g.hookAt=[f(x+X(10)*s),f(y-17*s)];
  // гідравлічний шланг під черевом: фітинг (−80,−41) → муфти (латунь sun) → корпус гака (0,−36)
  g.hose=el(b,'g'); g.burstAt='-26 -32'; g.hoseEndAt=['-80 -41','0 -36'];
  g.hoseLine=el(g.hose,'g',{},burst?'opacity:0':'');
  limb(g.hoseLine,'M -80 -41 Q -60 -30 -38 -31 Q -14 -32 0 -36',dk,5);
  P(g.hoseLine, rrectD(-65,-38.5,10,9,2),'var(--sun)','d');
  g.coupling=el(g.hoseLine,'g'); P(g.coupling, rrectD(-31,-36.5,10,9,2),'var(--sun)','d'); Ld(g.coupling,'M -26 -36.5 L -26 -27.5');
  P(g.hose, rrectD(-86,-45,10,8,2),'var(--ironXD)','d');
  g.hoseEnds=[el(g.hose,'g',{},burst?'':'opacity:0'), el(g.hose,'g',{},burst?'':'opacity:0')];
  limb(g.hoseEnds[0],'M -80 -41 Q -60 -30 -44 -26 Q -36 -24 -33 -18',dk,5); P(g.hoseEnds[0], rrectD(-65,-38.5,10,9,2),'var(--sun)','d');
  P(g.hoseEnds[0], rrectD(-38,-21,9,8,2),'var(--sun)','d');
  limb(g.hoseEnds[1],'M 0 -36 Q -10 -32 -15 -25 Q -18 -20 -16 -14',dk,5); P(g.hoseEnds[1], rrectD(-21,-16,9,8,2),'var(--sun)','d');
  g.spray=el(g.hose,'g',{},'opacity:0'); g.drops=[];
  for(let i=0;i<12;i++){ const a=(100+i*9)*Math.PI/180, d=16+(i%3)*12+(i%2)*5, r=2+(i%3)*.8, cx=f(-26+Math.cos(a)*d), cy=f(-32+Math.sin(a)*d*.8);
    g.drops.push(F(g.spray, ellD(cx,cy,r,f(r*1.3)),'var(--ink)')); }
  // шасі: носова стійка, основна під спонсоном (дальнє колесо темніше)
  if(gear){ limb(g.gear,'M 178 -42 L 180 -14',dk,4.5); P(g.gear, circleD(180,-12,12),'var(--ironXD)'); F(g.gear, circleD(180,-12,4.4),'var(--ironL)');
    P(g.gear, circleD(46,-15,14),dk); limb(g.gear,'M 30 -40 L 30 -16',dk,5.5); P(g.gear, circleD(30,-15,15),'var(--ironXD)'); F(g.gear, circleD(30,-15,5),'var(--ironL)'); }
  // хвостовий гвинт (4 лопаті, крутиться навколо своєї осі)
  g.tailRotor=el(el(b,'g',{transform:'translate(-322 -248)'}),'g');
  P(g.tailRotor, rrectD(-3,-38,6,76,3),dk); P(g.tailRotor, rrectD(-38,-3,76,6,3),dk); F(g.tailRotor, circleD(0,0,4.4),'var(--ironL)');
  // головний гвинт: щогла, втулка, диск (прихований), 6 лопатей (збоку — довга пара й дві вкорочені пари)
  const hub=[10,-222];
  limb(b,`M 10 -196 L 10 ${hub[1]}`,dk,7);
  const rb=el(b,'g',{transform:`translate(${hub[0]} ${hub[1]})`});
  g.disc=el(rb,'g',{},'opacity:0'); el(g.disc,'path',{d:ellD(0,0,308,13),class:'n'},'fill:var(--smoke2);opacity:.55');
  g.rotor=el(rb,'g');
  P(g.rotor, rrectD(-150,-7.5,300,7,3.5),'var(--ironXD)');
  P(g.rotor, rrectD(-298,-3.5,596,7,3.5),dk); Lm(g.rotor,'M -270 -1 L -50 -1 M 50 -1 L 270 -1');
  P(g.rotor, rrectD(-150,1.5,300,7,3.5),dk);
  P(g.rotor, rrectD(-16,-9,32,13,4),'var(--ironD)'); F(g.rotor, circleD(0,-2.5,6),'var(--ironXD)');
  g.hub=hub;
  return g;
}

/* ==== Kit 1.14.0 (шортс short-14 «Mathias Rust», 1987; дозвіл власника 26.11): Cessna 172 і готове вертикальне тло «Червона площа» (1080×1920).
   Нових кольорів, товщин і шрифтів немає; старе не змінено (лише дописано в кінець файлу). ==== */
const _f114=v=>Math.round(v*100)/100;

/* ---- Cessna 172 ---- */
// cessna(p,x,y,s,{view:'side'|'front'|'top', flip, gear=true, shadow=gear, reg='D-ECJB', tone='var(--white)', flat=false}) — легкий високоплан Cessna 172 (Матіас Руст, 1987):
// біла (tone), червона смуга accent уздовж борту, червоний кок гвинта, крило на підкосах, триколісне шасі з обтічниками коліс, дволопатевий гвинт.
// side — ніс праворуч, (0,0) — земля під серединою, ≈ 360 завдовжки (кок 185 … кермо −178), висота до кіля 150, вісь гвинта на y −64; реєстрація reg на хвостовій частині борту (текст не дзеркалиться).
// front — (0,0) — земля під носовим колесом, розмах 400, вісь гвинта (0,−64); top — (0,0) центр, ніс праворуч, розмах 400, довжина ≈ 300 (мініатюра на мапі, тінь).
// gear:false — без шасі; shadow — тінь landDk на землі (типово = gear; у польоті з шасі — shadow:false); flat:true — лише силует кольору tone без контуру й деталей
// (тінь на шторі: {view:'top', flat:true, tone:'var(--ink)'} і opacity групи .3).
// Групи: g.prop — лопаті (side/top: у live() gsap.set(c.prop, {scaleY: Math.cos(g * 60), svgOrigin: '0 0'}); front: rotation навколо svgOrigin '0 0'), g.disc — розмитий диск (opacity 0;
// на ходу показати .35–.5 і сховати g.prop), g.cockpit — група в боковому вікні (front — у лобовому склі), обрізана по склу, без дзеркала навіть із flip: (0,0) — середина низу вікна,
// пілот від плечей — person(c.cockpit, 0, 32, .48, 'none', false, false, LWc / sCessna, {outfit:'flight', coat:'var(--accent)', hair:'var(--hM)', mood:'calm'});
// g.cockpitAt = [x,y] тієї точки в координатах літака; g.door — шов і ручка дверей; g.gear — шасі; g.wheels — колеса [ближнє основне, носове, дальнє основне]
// (крутити: T(c.wheels[i], {rotation: 360, svgOrigin: c.wheelAt[i]}, at)); g.shadow; g.body; g.reg — реєстрація; g.hub = [x,y] осі гвинта (з урахуванням flip).
function cessna(parent,x,y,s,o={}){
  const {view='side', flip=false, gear=true, reg='D-ECJB', tone='var(--white)', flat=false, lw=LWc} = o;
  const shadow='shadow' in o ? o.shadow : gear;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, f=_f114, X=v=>flip?-v:v;
  const body=tone, dk=flat?tone:'var(--hL)', iron='var(--ironD)', red='var(--accent)', glass='var(--glass)';
  const PP=(p,d,t,cls)=>flat?F(p,d,tone):P(p,d,t,cls), FF=(p,d,t)=>F(p,d,flat?tone:t), LD=(p,d)=>{ if(!flat) Ld(p,d); }, LM=(p,d)=>{ if(!flat) Lm(p,d); };
  const LIMB=(p,d,t,wd)=>{ if(flat) el(p,'path',{d, fill:'none'},`stroke:${tone};stroke-width:${wd}px;stroke-linecap:round`); else limb(p,d,t,wd); };
  g.view=view; g.shadow=el(b,'g',{},shadow?'':'opacity:0'); g.gear=el(b,'g',{},gear?'':'opacity:0');
  g.wheels=[]; g.wheelAt=[]; g.body=el(b,'g'); g.door=el(b,'g'); g.reg=el(b,'g');
  const wheel=(q,cx,cy,r)=>{ const w=el(q,'g'); PP(w, circleD(cx,cy,r),glass);
    let d=''; for(let i=0;i<6;i++){ const a=i*Math.PI/3; d+=`M ${f(cx+Math.cos(a)*r*.5)} ${f(cy+Math.sin(a)*r*.5)} L ${f(cx+Math.cos(a)*r*.82)} ${f(cy+Math.sin(a)*r*.82)} `; }
    LM(w,d); FF(w, circleD(cx,cy,f(r*.28)),'var(--hM)'); return [w,`${cx} ${cy}`]; };
  const cockpit=(GL,cx,cy)=>{ const cid='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id:cid}),'path',{d:GL});
    const cw=el(b,'g',{'clip-path':`url(#${cid})`}); g.cockpit=el(cw,'g',{transform:`translate(${cx} ${cy})${flip?' scale(-1 1)':''}`}); g.cockpitAt=[X(cx),cy]; };
  const propWrap=(px,py)=>{ const pw=el(b,'g',{transform:`translate(${px} ${py})`}); g.hub=[X(px),py]; g.disc=el(pw,'g',{},'opacity:0'); return pw; };
  const disc=d=>{ if(!flat) el(g.disc,'path',{d, class:'n'},'fill:var(--smoke2);opacity:.55'); };
  if(view==='top'){
    // крило зверху накриває кабіну (високоплан); спереду крила — лобове скло, позаду — заднє вікно
    g.cockpit=el(b,'g',{transform:'translate(52 0)'}); g.cockpitAt=[X(52),0];
    PP(g.body,'M -116 -6 L -126 -60 Q -136 -64 -146 -60 L -152 -6 L -152 6 L -146 60 Q -136 64 -126 60 L -116 6 Z',body);
    LD(g.body,'M -140 -56 L -142 56');
    const fus=[[150,0],[146,-8],[134,-15],[112,-18],[64,-21],[-10,-20],[-60,-13],[-140,-5],[-148,-4]], FD=polyD([...fus, ...fus.slice().reverse().map(([px,py])=>[px,-py])]);
    PP(g.body,FD,body);
    FF(g.body,'M 134 -15 L 112 -18 L 64 -21 L -10 -20 L -60 -13 L -140 -5 L -140 -3 L -60 -10 L -10 -17 L 64 -18 L 112 -15 Z',red);
    FF(g.body,'M 134 15 L 112 18 L 64 21 L -10 20 L -60 13 L -140 5 L -140 3 L -60 10 L -10 17 L 64 18 L 112 15 Z',red);
    if(!flat) P(g.body,FD,'none');
    PP(g.body,'M 64 -18 Q 72 0 64 18 L 42 19 L 42 -19 Z',glass,'d'); LM(g.body,'M 56 -12 L 60 -4');
    PP(g.body,'M -14 -18 L -36 -14 Q -40 0 -36 14 L -14 18 Z',glass,'d');
    PP(g.body,'M 42 -112 L 36 -200 L 10 -200 L -16 -112 L -16 112 L 10 200 L 36 200 L 42 112 Z',body);
    LD(g.body,'M -8 -24 L -8 -112 L 12 -194 M -8 24 L -8 112 L 12 194 M -16 -24 L -16 24');
    PP(g.body,'M -150 -2.6 L -112 -2.6 L -112 2.6 L -150 2.6 Z',dk);
    const pw=propWrap(140,0); disc(ellD(0,0,4,46));
    g.prop=el(pw,'g'); PP(g.prop, rrectD(-2.6,-44,5.2,88,2.6),iron); FF(g.prop, rrectD(-2.6,-44,5.2,7,2.6)+' '+rrectD(-2.6,37,5.2,7,2.6),red);
    PP(b,'M 138 -8 Q 150 -7 156 0 Q 150 7 138 8 Z',red);
    return g;
  }
  if(view==='front'){
    FF(g.shadow, ellD(0,0,170,6),'var(--landDk)');
    PP(g.body,'M -3 -108 L -2.4 -152 L 2.4 -152 L 3 -108 Z',body);
    PP(g.body, rrectD(-68,-88,136,6,3),body);
    const main=[];
    for(const k of [-1,1]){ LIMB(g.gear,`M ${k*14} -46 L ${k*58} -18`,iron,3.4);
      const q=el(g.gear,'g'); PP(q, rrectD(k*60-4.5,-12,9,12,4),glass); PP(q, rrectD(k*60-8,-28,16,22,7),body); main.push([q,`${k*60} -10`]); }
    LIMB(g.gear,'M 0 -44 L 0 -16',iron,3);
    const nq=el(g.gear,'g'); PP(nq, rrectD(-4,-10,8,10,3.5),glass); PP(nq, rrectD(-7,-26,14,20,6),body);
    g.wheels=[main[1][0], nq, main[0][0]]; g.wheelAt=[main[1][1], '0 -8', main[0][1]];
    PP(g.body,'M -24 -84 L -25 -104 L 25 -104 L 24 -84 Z',body);
    PP(g.body, rrectD(-27,-86,54,44,15),body);
    FF(g.body,'M -26.6 -66 L -26.6 -60 L -25 -60 L -25 -66 Z M 26.6 -66 L 26.6 -60 L 25 -60 L 25 -66 Z',red);
    for(const k of [-1,1]) PP(g.body, ellD(k*16,-55,5,3.6),glass,'d');
    const GL='M -20 -87 L -22 -102 L 22 -102 L 20 -87 Z';
    PP(b,GL,glass,'d'); cockpit(GL,0,-87); if(!flat) P(b,GL,'none','d'); LD(b,'M 0 -102 L 0 -87'); LM(b,'M -15 -99 L -12 -90');
    for(const k of [-1,1]) LIMB(b,`M ${k*22} -48 L ${k*108} -104`,body,3.4);
    PP(b,'M -200 -114 L -24 -110 L 24 -110 L 200 -114 L 200 -107 L 24 -102 L -24 -102 L -200 -107 Z',body);
    LD(b,'M -196 -110 L -120 -108 M 196 -110 L 120 -108');
    const pw=propWrap(0,-64); disc(circleD(0,0,48));
    g.prop=el(pw,'g'); const bl=el(g.prop,'g',{transform:'rotate(62)'});
    for(const k of [-1,1]){ PP(bl,`M -3.5 ${k*7} Q -6 ${k*28} -3 ${k*46} Q 0 ${k*49} 3 ${k*46} Q 6 ${k*28} 3.5 ${k*7} Z`,iron);
      FF(bl,`M -3.3 ${k*40} L -3 ${k*46} Q 0 ${k*49} 3 ${k*46} L 3.3 ${k*40} Z`,red); }
    PP(pw, circleD(0,0,9),red); LM(pw,'M -5 -4 Q -3 -6.5 0 -7');
    return g;
  }
  // side: шасі (дальнє колесо темніше), кіль, фюзеляж зі смугою, вікна, кабіна, двері, реєстрація, стабілізатор, крило з підкосом, гвинт і кок
  FF(g.shadow, ellD(10,0,150,5),'var(--landDk)');
  const pant=cx=>`M ${cx-26} -13 Q ${cx-26} -27 ${cx-4} -28 Q ${cx+18} -28 ${cx+24} -17 Q ${cx+20} -9 ${cx+8} -8 L ${cx-20} -8 Q ${cx-26} -9 ${cx-26} -13 Z`;
  LIMB(g.gear,'M -2 -43 L 0 -14',iron,3.4); const wFar=wheel(g.gear,-6,-11,11); PP(g.gear,pant(-6),dk);
  LIMB(g.gear,'M -8 -43 L -14 -14',iron,3.4); const wMain=wheel(g.gear,-14,-11,11); PP(g.gear,pant(-14),body);
  LIMB(g.gear,'M 128 -44 L 133 -12',iron,3); const wNose=wheel(g.gear,134,-9,9);
  PP(g.gear,'M 118 -10 Q 118 -22 134 -22 Q 148 -21 150 -12 Q 148 -6 140 -6 L 122 -6 Q 118 -7 118 -10 Z',body);
  g.wheels=[wMain[0],wNose[0],wFar[0]]; g.wheelAt=[wMain[1],wNose[1],wFar[1]];
  PP(g.body,'M -112 -90 L -148 -146 Q -160 -150 -168 -148 L -178 -84 L -164 -80 Z',body); LD(g.body,'M -164 -144 L -170 -86');
  const FUS='M 168 -78 Q 158 -84 140 -85 L 116 -86 L 84 -106 L -16 -106 L -50 -95 L -150 -88 L -162 -86 L -164 -77 L -150 -74 L -60 -50 Q -40 -43 -14 -42 L 120 -43 Q 158 -44 168 -50 Z';
  PP(g.body,FUS,body);
  FF(g.body,'M 168 -63 L -60 -66 L -162 -82 L -163 -79 L -60 -60 L 168 -57 Z',red);
  if(!flat) P(g.body,FUS,'none');
  LD(g.body,'M 116 -86 L 120 -43 M 154 -83 L 156 -46');
  PP(g.body,'M 118 -85 L 86 -106 L 80 -106 L 110 -84 Z',glass,'d');
  PP(g.body,'M 40 -103 L 2 -103 L -2 -77 L 40 -77 Z',glass,'d'); LM(g.body,'M 30 -99 L 24 -82');
  PP(g.body,'M -20 -104 L -46 -96 L -46 -89 L -20 -92 Z',glass,'d');
  const GL='M 100 -76 L 84 -103 L 46 -103 L 46 -75 Z';
  PP(b,GL,glass,'d'); cockpit(GL,74,-75); if(!flat) P(b,GL,'none','d'); LM(b,'M 86 -98 L 92 -86');
  LD(g.door,'M 108 -82 L 110 -46 L 44 -45 L 44 -105'); if(!flat) P(g.door, rrectD(50,-70,10,3.4,1.7),dk,'d');
  if(!flat && reg!=='' && reg!=null){ const rg=el(g.reg,'g',{transform:`translate(-74 -74)${flip?' scale(-1 1)':''}`}); TX(rg,0,0,String(reg),14,{font:'Golos Text',fill:'var(--ink)'}); }
  PP(b,'M -128 -82 Q -132 -87 -142 -87 L -186 -84 L -188 -80 L -140 -78 Z',body);
  PP(b,'M 90 -105 Q 88 -117 66 -118 L -2 -114 L -8 -108 L 80 -104 Z',body); LD(b,'M 30 -116 L 0 -113');
  LIMB(b,'M 4 -46 L 52 -105',body,3.4);
  const pw=propWrap(170,-64); disc(ellD(0,0,5,50));
  g.prop=el(pw,'g'); PP(g.prop, rrectD(-2.6,-48,5.2,96,2.6),iron); FF(g.prop, rrectD(-2.6,-48,5.2,7,2.6)+' '+rrectD(-2.6,41,5.2,7,2.6),red);
  PP(b,'M 168 -77 Q 182 -75 185 -64 Q 182 -53 168 -51 Z',red); LM(b,'M 172 -72 Q 178 -71 181 -67');
  return g;
}

/* ---- готове тло: Червона площа з Великого Москворецького мосту (вертикаль) ---- */
// redSquare(p,x,y,s,{w=1080, h=1920, deckY=1300, time=1, clouds=true}) — як situationRoom: (0,0) — лівий верхній кут, w × h. Небо sky з хмарами (g.clouds — статичні, без live()),
// кремлівська стіна з зубцями-«ластівками» (g.wall, y 950…1150, accentDk), Спаська вежа ліворуч від центру (g.tower, x 330; червона зірка g.star, центр g.starAt ≈ (330, 422);
// годинник g.clock, центр g.clockAt = [330, 760], g.clockR = 88 — темний циферблат, золоті позначки без цифр), невелика вежа на стіні (x 590), собор Василя Блаженного праворуч
// (g.cathedral, x 750…1010; цибулини g.domes — 8 груп кольорів палітри, g.domeAt[i] — верхівка), земля g.ground від g.groundY = 1150, далекий гранітний парапет мосту g.parapet
// (deckY−100…deckY−30), проїжджа частина g.deck (смуга deckY−30…deckY+34 з розміткою; люди, ліхтар і Cessna стоять на deckY), гранітний фасад мосту з аркою і ріка g.water нижче.
// Годинник: g.pose.time — години (1 = 1:00, 12.5 = 12:30), обидві стрілки разом: T(rs.pose, {time: 3, duration: 2}, at); або кожну окремо — g.hourHand / g.minHand
// (дивляться туди, куди поставив time; крутити навколо svgOrigin '0 0' — їхній нуль у центрі годинника). Жодного тексту й прапорів. w ширше 1080 — панорама: споруди стоять на тих самих
// частках ширини, по y усе на місці; h — лише довжина ріки донизу.
function redSquare(parent,x,y,s,o={}){
  const {w=1080, h=1920, deckY=1300, time=1, clouds=true, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), f=_f114, X=v=>f(v*w/1080), GY=1150, DY=deckY, RT=DY-30, RB=DY+34;
  const tent=(q,cx,yb,hw,yt,tone)=>{ P(q,`M ${f(cx-hw)} ${yb} L ${f(cx)} ${yt} L ${f(cx+hw)} ${yb} Z`,tone); };
  const spike=(q,cx,yt)=>{ limb(q,`M ${cx} ${yt} L ${cx} ${f(yt-12)}`,'var(--sun)',1.6); P(q, circleD(cx,f(yt-4),3.4),'var(--sun)','d'); };
  // небо, хмари
  g.sky=el(g,'g'); F(g.sky, rectD(-20,-20,w+40,DY+20),'var(--sky)');
  g.clouds=[]; if(clouds) for(const [cx,cy,cs] of [[140,250,1.3],[830,170,1.6],[640,500,1],[990,660,.9]]) g.clouds.push(cloud(g,X(cx),cy,cs));
  // невелика вежа на стіні (за собором)
  { const q=el(g,'g'), cx=X(590); P(q, rectD(f(cx-26),880,52,GY-880),'var(--accent)'); P(q, rectD(f(cx-31),872,62,12),'var(--hL)');
    tent(q,cx,874,30,782,'var(--leafDk)'); Ld(q,`M ${cx} 790 L ${cx} 872 M ${f(cx-14)} 830 L ${f(cx+14)} 830`); spike(q,cx,784);
    P(q, archD(f(cx-9),900,18,34),'var(--glass)','d'); }
  // стіна з «ластівками»
  g.wall=el(g,'g');
  { let d=''; for(let mx=-14; mx<w+20; mx+=40) d+=polyD([[mx,992],[mx,950],[mx+12,962],[mx+24,950],[mx+24,992]])+' '; P(g.wall,d,'var(--accentDk)'); }
  P(g.wall, rectD(-20,990,w+40,GY-990+10),'var(--accentDk)');
  { let d=''; for(let r=0;r<5;r++){ const yy=1018+r*28; for(let xx=(r%2?-10:24); xx<w; xx+=86) d+=`M ${xx} ${yy} L ${xx+34} ${yy} `; } Ld(g.wall,d); }
  // Спаська вежа
  g.tower=el(g,'g'); const T=g.tower, tx=X(330);
  P(T, rectD(f(tx-115),866,230,GY-866+8),'var(--accent)');
  Ld(T,`M ${f(tx-100)} 880 L ${f(tx-100)} ${GY} M ${f(tx+100)} 880 L ${f(tx+100)} ${GY} M ${f(tx-115)} 1010 L ${f(tx+115)} 1010`);
  P(T, archD(f(tx-46),1046,92,GY-1046+8),'var(--hL)'); P(T, archD(f(tx-34),1060,68,GY-1060+8),'var(--glass)');
  for(const k of [-1,1]){ P(T, archD(f(tx+k*72-13),918,26,48),'var(--hL)','d'); P(T, archD(f(tx+k*72-8),926,16,38),'var(--glass)','d'); }
  P(T, rectD(f(tx-121),856,242,14),'var(--hL)');
  P(T, rectD(f(tx-105),660,210,198),'var(--accent)');
  P(T, rrectD(f(tx-98),666,196,188,6),'var(--hL)');
  for(const k of [-1,1]){ const px=f(tx+k*105); P(T, rectD(f(px-10),610,20,46),'var(--hL)'); tent(T,px,612,12,574,'var(--leafDk)'); spike(T,px,576); }
  P(T, rectD(f(tx-113),650,226,12),'var(--hL)');
  P(T, rectD(f(tx-76),598,152,54),'var(--accent)');
  for(let i=0;i<3;i++) P(T, archD(f(tx-66+i*46),606,40,46),'var(--glass)','d');
  for(const k of [-1,1]){ const px=f(tx+k*76); P(T, rectD(f(px-7),560,14,32),'var(--hL)'); tent(T,px,562,9,536,'var(--leafDk)'); }
  P(T, rectD(f(tx-84),590,168,12),'var(--hL)');
  P(T, rectD(f(tx-50),548,100,44),'var(--accent)');
  for(const k of [-1,1]) P(T, archD(f(tx+k*24-7),556,14,26),'var(--glass)','d');
  P(T, rectD(f(tx-56),540,112,10),'var(--hL)');
  tent(T,tx,542,46,448,'var(--leafDk)'); Ld(T,`M ${f(tx-22)} 540 L ${tx} 452 L ${f(tx+22)} 540 M ${tx} 452 L ${tx} 540`);
  for(const k of [-1,1]) P(T,`M ${f(tx+k*18-6)} 524 L ${f(tx+k*18)} 510 L ${f(tx+k*18+6)} 524 Z`,'var(--hL)','d');
  limb(T,`M ${tx} 452 L ${tx} 440`,'var(--sun)',2.4);
  g.star=el(T,'g'); g.starAt=[tx,422];
  P(g.star, polyD(starPts(tx,422,27,11.5)),'var(--sun)'); F(g.star, polyD(starPts(tx,422,20,8.5)),'var(--accent)');
  // годинник: золоте кільце, темний циферблат, позначки без цифр, стрілки (g.pose.time)
  g.clockAt=[tx,760]; g.clockR=88;
  const ck=el(T,'g',{transform:`translate(${tx} 760)`}); g.clock=ck;
  P(ck, circleD(0,0,88),'var(--sun)'); P(ck, circleD(0,0,80),'var(--night3)','d');
  el(ck,'path',{d:circleD(0,0,58), fill:'none'},'stroke:var(--sun);stroke-width:calc(var(--lw) * .55)');
  { let d=''; for(let i=0;i<60;i++){ if(i%5===0) continue; const a=i*Math.PI/30; d+=`M ${f(Math.sin(a)*72)} ${f(-Math.cos(a)*72)} L ${f(Math.sin(a)*77)} ${f(-Math.cos(a)*77)} `; }
    el(ck,'path',{d, fill:'none'},'stroke:var(--sun);stroke-width:calc(var(--lw) * .55);stroke-linecap:round'); }
  { let d=''; for(let i=0;i<12;i++){ const a=i*Math.PI/6, big=i%3===0, r0=big?60:63, r1=77, hw=big?5.5:3.6, sn=Math.sin(a), cs=-Math.cos(a), nx=Math.cos(a), ny=Math.sin(a), rm=(r0+r1)/2;
      d+=polyD([[sn*r0,cs*r0],[sn*rm+nx*hw,cs*rm+ny*hw],[sn*r1,cs*r1],[sn*rm-nx*hw,cs*rm-ny*hw]])+' '; }
    F(ck,d,'var(--sun)'); }
  let tv=+time||0; const hw1=el(ck,'g'), mw1=el(ck,'g'); g.hourHand=el(hw1,'g'); g.minHand=el(mw1,'g');
  P(g.hourHand,'M -4 8 L -5 -28 L 0 -48 L 5 -28 L 4 8 Z','var(--sun)'); P(g.hourHand, circleD(0,-32,7),'var(--sun)'); F(g.hourHand, circleD(0,-32,2.6),'var(--night3)');
  P(g.minHand,'M -3 12 L -3.4 -58 L 0 -74 L 3.4 -58 L 3 12 Z','var(--sun)');
  P(ck, circleD(0,0,6.5),'var(--sun)'); F(ck, circleD(0,0,2.2),'var(--ink)');
  const putT=()=>{ hw1.setAttribute('transform',`rotate(${f((tv*30)%360)})`); mw1.setAttribute('transform',`rotate(${f((tv*360)%360)})`); };
  _pose(g,'time',()=>tv,v=>{ tv=+v||0; putT(); }); putT();
  // земля перед стіною
  g.groundY=GY; g.ground=el(g,'g'); P(g.ground, rectD(-20,GY,w+40,f(RT-GY+4)),'var(--land)'); Ld(g.ground,`M -20 ${GY+22} L ${w+20} ${GY+22}`);
  // собор Василя Блаженного
  g.cathedral=el(g,'g'); const Cq=g.cathedral, cx=X(880), CB=1176; g.domes=[]; g.domeAt=[];
  const onion=(dx,top,W,H,tone,stripe,drum)=>{ const ox=f(cx+dx), q=el(Cq,'g');
    P(Cq, rectD(f(ox-drum/2),top,drum,1074-top),'var(--hL)'); Ld(Cq,`M ${f(ox-drum/2)} ${f(top+12)} L ${f(ox+drum/2)} ${f(top+12)}`);
    for(const k of [-1,0,1]) if(drum>30||k===0) P(Cq, archD(f(ox+k*drum*.28-3.5),f(top+22),7,18),'var(--glass)','d');
    const dd=`M ${f(ox-W*.36)} ${top} C ${f(ox-W*.64)} ${f(top-H*.22)} ${f(ox-W*.56)} ${f(top-H*.64)} ${ox} ${f(top-H)} C ${f(ox+W*.56)} ${f(top-H*.64)} ${f(ox+W*.64)} ${f(top-H*.22)} ${f(ox+W*.36)} ${top} Z`;
    P(q,dd,tone); let sd=''; for(const j of [-2,-1,0,1,2]){ const bx=f(ox+j*W*.15); sd+=`M ${bx} ${f(top-1)} Q ${f(bx+W*.2)} ${f(top-H*.45)} ${f(ox+j*W*.03)} ${f(top-H*.92)} `; }
    el(q,'path',{d:sd, fill:'none'},`stroke:${stripe};stroke-width:calc(var(--lw) * 1.2);stroke-linecap:round`); P(q,dd,'none');
    P(q, rectD(f(ox-W*.38),f(top-3),f(W*.76),6),'var(--sun)','d'); spike(q,ox,f(top-H));
    g.domes.push(q); g.domeAt.push([ox,f(top-H-12)]); };
  // центральне шатро
  P(Cq, rectD(f(cx-34),850,68,230),'var(--accent)'); Ld(Cq,`M ${f(cx-34)} 940 L ${f(cx+34)} 940`);
  for(let i=0;i<3;i++) P(Cq, archD(f(cx-30+i*20),834,20,24),'var(--hL)','d');
  P(Cq,`M ${f(cx-30)} 846 L ${cx} 706 L ${f(cx+30)} 846 Z`,'var(--hL)');
  Ld(Cq,`M ${f(cx-15)} 846 L ${cx} 706 L ${f(cx+15)} 846 M ${f(cx-24)} 818 L ${f(cx+24)} 818 M ${f(cx-17)} 786 L ${f(cx+17)} 786 M ${f(cx-10)} 754 L ${f(cx+10)} 754`);
  onion(0,712,24,30,'var(--sun)','var(--flame)',10);
  onion(-90,900,58,72,'var(--accent)','var(--hL)',40); onion(94,910,54,66,'var(--sun)','var(--flame)',38);
  onion(-50,962,44,52,'var(--leafDk)','var(--hL)',30); onion(54,966,44,52,'var(--hL)','var(--accent)',30);
  onion(-120,1012,32,38,'var(--flame)','var(--accentDk)',24); onion(124,1016,32,38,'var(--ironL)','var(--hL)',24);
  onion(0,994,40,46,'var(--accent)','var(--sun)',30);
  P(Cq, rectD(f(cx-132),1070,264,CB-1070),'var(--accent)'); P(Cq, rectD(f(cx-138),1062,276,12),'var(--hL)');
  for(let i=0;i<8;i++) P(Cq, archD(f(cx-122+i*32),1090,20,CB-1090-8),'var(--glass)','d');
  // далекий парапет мосту
  g.parapet=el(g,'g'); P(g.parapet, rectD(-20,RT-62,w+40,62),'var(--stone)'); P(g.parapet, rectD(-24,RT-70,w+48,12),'var(--hL)');
  { let d=`M -20 ${RT-31} L ${w+20} ${RT-31} `; for(let xx=40; xx<w+20; xx+=96) d+=`M ${xx} ${RT-58} L ${xx} ${RT-31} M ${xx+48} ${RT-31} L ${xx+48} ${RT} `; Ld(g.parapet,d); }
  // ріка
  g.water=el(g,'g'); P(g.water, rectD(-20,RB+60,w+40,Math.max(40,h-RB-40)),'var(--water)');
  { let d=''; for(let r=0;r<10;r++){ const yy=RB+250+r*r*6+r*24; if(yy>h+10) break; for(let xx=(r*53)%120-40; xx<w+40; xx+=150+(r%3)*30){ const ww=30+r*5;
      d+=`M ${xx} ${yy} q ${f(ww/2)} ${f(-4-r*.6)} ${ww} 0 q ${f(-ww/2)} ${f(2.4+r*.3)} ${-ww} 0 Z `; } } if(d) F(g.water,d,'var(--waterLt)'); }
  F(g.water,`M -20 ${RB+230} Q ${f(w/2)} ${RB+60} ${w+20} ${RB+230} L ${w+20} ${RB+300} Q ${f(w/2)} ${RB+130} -20 ${RB+300} Z`,'var(--waterDk)');
  // проїжджа частина, бордюр, фасад мосту з аркою
  g.deckY=DY; g.deck=el(g,'g');
  P(g.deck,`M -20 ${RB+10} L ${w+20} ${RB+10} L ${w+20} ${RB+230} Q ${f(w/2)} ${RB+60} -20 ${RB+230} Z`,'var(--stone)');
  el(g.deck,'path',{d:`M -20 ${RB+244} Q ${f(w/2)} ${RB+74} ${w+20} ${RB+244}`, fill:'none'},'stroke:var(--ironM);stroke-width:calc(var(--lw) * 3);stroke-linecap:butt');
  { let d=`M -20 ${RB+44} L ${w+20} ${RB+44} `; for(let xx=60; xx<w; xx+=120) d+=`M ${xx} ${RB+10} L ${xx} ${RB+44} `; Ld(g.deck,d); }
  P(g.deck, rectD(-20,RT,w+40,RB-RT),'var(--ironL)'); Ld(g.deck,`M -20 ${RT+6} L ${w+20} ${RT+6}`);
  { let d=''; for(let xx=20; xx<w+20; xx+=110) d+=rectD(xx,DY,56,4)+' '; F(g.deck,d,'var(--hL)'); }
  P(g.deck, rectD(-20,RB,w+40,10),'var(--stone)');
  return g;
}

/* ====================================================================================================
   Kit 1.15.0 (відео 08 «Almaz: the Space Cannon»; дозвіл власника 26.11 — рівно шість предметів: almazStation, soyuz, orbitBg, rocket, tank, voskhodCapsule).
   Код лише дописано: жодна наявна функція не змінена. Нових кольорів, товщин і шрифтів немає.
   ==================================================================================================== */
const _f115=v=>Math.round(v*100)/100;
// сонячна панель (спільна для almazStation і soyuz): штанга від борту (x, yEdge) у бік dir (−1 угору, 1 донизу), полотно w × L із сіткою комірок
function _panel115(q,x,yEdge,dir,w,L,boom,cols=2){ const f=_f115, y0=yEdge+dir*boom, top=dir<0?y0-L:y0, rows=Math.max(2,Math.round(L/34));
  limb(q,`M ${x} ${yEdge} L ${x} ${f(y0+dir*4)}`,'var(--ironM)',4);
  P(q, rectD(f(x-w/2),f(top),w,L),'var(--hM)'); F(q, rectD(f(x-w/2+4),f(top+4),w-8,L-8),'var(--glass)');
  let d=''; for(let i=1;i<cols;i++) d+=`M ${f(x-w/2+w*i/cols)} ${f(top+6)} L ${f(x-w/2+w*i/cols)} ${f(top+L-6)} `;
  for(let j=1;j<rows;j++) d+=`M ${f(x-w/2+6)} ${f(top+L*j/rows)} L ${f(x+w/2-6)} ${f(top+L*j/rows)} `; Lm(q,d);
  Ld(q, rectD(f(x-w/2+4),f(top+4),w-8,L-8)); }

/* ---- станція Almaz / Salyut ---- */
// almazStation(p,x,y,s,{view:'side'|'top', cannon=true, panels=2, tag, cutaway, flame, tone='var(--hL)'}) — ніс праворуч, (0,0) — середина осі корпусу;
// ≈ 620 завдовжки (двигуни x −330 … стикувальний вузол 270; дуло гармати до 336), великий циліндр r 62, малий r 44.
function almazStation(parent,x,y,s,o={}){
  const {view='side', cannon=true, panels=2, tag=null, cutaway=false, flame=false, tone='var(--hL)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), f=_f115, top=view==='top';
  g.view=view; g.panels=[]; g.panelAt=[]; g.seats=[];
  // гармата під черевом малого циліндра (згори — під корпусом, видно лише дуло перед носом)
  g.cannon=el(g,'g',{},cannon?'':'opacity:0'); g.barrel=el(g.cannon,'g');
  const BY=top?0:53;
  P(g.barrel, rrectD(228,BY-4,96,8,3),'var(--ironD)'); P(g.barrel, rrectD(318,BY-7,18,14,3),'var(--ironXD)'); Lm(g.barrel,`M 236 ${BY-1.5} L 312 ${BY-1.5}`);
  if(!top){ P(g.cannon,'M 118 42 L 128 62 L 238 62 L 246 42 Z','var(--ironL)'); Ld(g.cannon,'M 150 44 L 150 61 M 214 44 L 214 61'); }
  g.muzzleXY=[336,BY]; g.flash=el(g.cannon,'g',{},'opacity:0');
  P(g.flash, polyD(starPts(362,BY,44,16,8)),'var(--flame)'); F(g.flash, polyD(starPts(358,BY,24,9,8)),'var(--flameLt)');
  // двигуни й полум'я (гальмівний імпульс / «проти віддачі»)
  g.thrusters=el(g,'g'); g.flame=el(g.thrusters,'g',{},flame?'':'opacity:0');
  for(const k of [-1,1]){ P(g.flame,`M -330 ${k*20-9} Q -392 ${k*24-12} -452 ${k*20} Q -392 ${k*20+12} -330 ${k*20+9} Z`,'var(--flame)');
    P(g.flame,`M -330 ${k*20-5} Q -366 ${k*20-6} -400 ${k*20} Q -366 ${k*20+6} -330 ${k*20+5} Z`,'var(--flameLt)','d'); }
  for(const k of [-1,1]) P(g.thrusters,`M -312 ${k*20-7} L -332 ${k*20-12} L -332 ${k*20+12} L -312 ${k*20+7} Z`,'var(--ironD)');
  P(g.thrusters, rrectD(-316,-38,30,76,6),'var(--ironM)'); Ld(g.thrusters,'M -302 -36 L -302 36');
  // корпус: юбка, великий циліндр, конус, малий циліндр, стикувальний вузол
  g.body=el(g,'g'); const B=g.body;
  const HULL='M -290 -40 L -270 -62 L 40 -62 L 100 -44 L 230 -44 L 230 44 L 100 44 L 40 62 L -270 62 L -290 40 Z';
  P(B,HULL,tone); F(B, top?'M -268 40 L 40 40 L 40 58 L -268 58 Z':'M -268 36 L 40 36 L 40 60 L -268 60 Z M 100 28 L 228 28 L 228 42 L 100 42 Z','var(--hM)');
  F(B,'M -266 -52 L 38 -52 L 38 -44 L -266 -44 Z M 102 -36 L 226 -36 L 226 -30 L 102 -30 Z','var(--white)');
  P(B,HULL,'none');
  Ld(B,'M -270 -62 L -270 62 M 40 -62 L 40 62 M 100 -44 L 100 44 M -200 -62 L -200 62 M -60 -62 L -60 62 M 165 -44 L 165 44');
  P(B, rectD(230,-26,32,52),'var(--ironL)'); P(B, rrectD(260,-31,10,62,3),'var(--ironM)'); Ld(B,'M 246 -26 L 246 26');
  g.dockXY=[270,0];
  if(top){ P(B, circleD(-130,0,13),'var(--hM)','d'); Ld(B,'M -139 -9 L -121 9'); P(B, rrectD(-24,-20,40,40,6),'var(--white)','d'); Ld(B,'M -24 0 L 16 0'); }
  else for(const px of [-236,-96]) P(B, circleD(px,-18,6),'var(--glass)','d');
  // вікно (g.window; g.windowGlow — вогник усередині, opacity 0)
  const WX=cutaway&&!top?-104:198, WY=cutaway&&!top?-14:(top?0:-8), WR=cutaway&&!top?14:11;
  // розріз великого циліндра: стіни, підлога, два порожні крісла, телескоп
  g.interior=el(g,'g');
  if(cutaway && !top){ const I=g.interior;
    P(I, rectD(-262,-54,296,108),'var(--wall)','d'); F(I, rectD(-261,30,294,23),'var(--wall2)'); Ld(I,'M -262 30 L 34 30');
    let d=''; for(let xx=-240; xx<30; xx+=40) d+=`M ${xx} -54 L ${xx} -48 `; Ld(I,d);
    P(I, rrectD(-196,-50,40,8,3),'var(--ironM)','d');
    P(I, rectD(-188,-42,24,72),'var(--ironL)'); Ld(I,'M -188 -18 L -164 -18 M -188 8 L -164 8'); P(I, rrectD(-192,26,32,10,3),'var(--glass)','d');
    P(I, rrectD(-164,-26,16,9,3),'var(--ironD)','d');
    P(I, rrectD(-232,-40,30,22,4),'var(--ironM)','d'); for(const bx of [-224,-210]) F(I, circleD(bx,-29,2.6),'var(--flameLt)');
    for(const sx of [-52,14]){ const q=el(I,'g');
      limb(q,`M ${sx} 52 L ${sx} 36`,'var(--ironM)',5); P(q, rrectD(sx-22,24,46,11,4),'var(--hD)');
      P(q, polyD([[sx-22,30],[sx-38,-14],[sx-26,-18],[sx-9,26]]),'var(--hD)'); P(q, rrectD(sx-45,-34,20,18,5),'var(--hXD)');
      g.seats.push(q); }
    el(I,'path',{d:'M -270 -62 L 40 -62 M -270 62 L 40 62', fill:'none'},'stroke:var(--line);stroke-width:var(--lw);stroke-linecap:round'); }
  g.window=el(g,'g'); P(g.window, circleD(WX,WY,WR+4),'var(--ironL)'); P(g.window, circleD(WX,WY,WR),'var(--glass)','d');
  g.windowGlow=el(g.window,'g',{},'opacity:0'); F(g.windowGlow, circleD(WX,WY,f(WR*.62)),'var(--flame)'); F(g.windowGlow, circleD(WX,WY,f(WR*.32)),'var(--flameLt)');
  Lm(g.window,`M ${f(WX-WR*.55)} ${f(WY-WR*.2)} Q ${f(WX-WR*.45)} ${f(WY-WR*.55)} ${f(WX-WR*.1)} ${f(WY-WR*.62)}`); g.windowAt=[WX,WY];
  // сонячні панелі: [верхня, нижня] на кожну пару; відриваються окремо (svgOrigin — g.panelAt[i])
  const PW=top?120:90, PL=top?230:180, pos=panels>=4?[-180,134]:panels>=2?[-120]:[];
  for(const px of pos){ const r=px>100?44:62;
    for(const dir of [-1,1]){ const q=el(g,'g'); _panel115(q,px,dir*r,dir,PW,PL,18,3); g.panels.push(q); g.panelAt.push(`${px} ${dir*r}`); } }
  if(panels===1 || panels===3){ g.panels.pop(); g.panelAt.pop(); }
  // бирка-маскування: tag — рядок (лице) або опції fileTag; g.tagAt — точка під блоком двигунів, де висить бирка
  g.tagAt=[-300,38];
  if(tag!=null && tag!==false){ const to=typeof tag==='object'?tag:{label:'', front:String(tag)};
    g.tag=fileTag(g,-294,94,1,{...to, lw:3/s}); }
  return g;
}

/* ---- корабель Союз 1970-х ---- */
// soyuz(p,x,y,s,{view:'side', panels=true, sep=0, helmets=false, chute=false}) — збоку, побутовий відсік праворуч, (0,0) — центр спускного апарата; ≈ 400 завдовжки
// (сопло x −214 … штир стикування 180), панелі ±210. g.pose.sep 0..1 — розділення: побутовий відсік відходить праворуч, приладовий — ліворуч, спускний лишається на місці.
function soyuz(parent,x,y,s,o={}){
  const {view='side', panels=true, sep=0, helmets=false, chute=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), f=_f115; g.view=view; g.panels=[]; g.panelAt=[];
  // приладовий відсік: циліндр із розтрубом, сопло, радіаторна смуга, панелі
  g.service=el(g,'g'); const S=g.service;
  P(S,'M -196 -12 L -216 -20 L -216 20 L -196 12 Z','var(--ironD)');
  const SM='M -54 -42 L -146 -42 L -166 -54 L -196 -54 L -196 54 L -166 54 L -146 42 L -54 42 Z';
  P(S,SM,'var(--leafLt)'); F(S,'M -142 -42 L -104 -42 L -104 42 L -142 42 Z','var(--white)'); F(S,'M -194 34 L -166 34 L -148 30 L -56 30 L -56 40 L -146 40 L -166 52 L -194 52 Z','var(--leaf)');
  P(S,SM,'none'); Ld(S,'M -142 -42 L -142 42 M -104 -42 L -104 42 M -166 -54 L -166 54');
  if(panels) for(const dir of [-1,1]){ const q=el(S,'g'); _panel115(q,-123,dir*42,dir,66,150,16,2); g.panels.push(q); g.panelAt.push(`-123 ${dir*42}`); }
  limb(S,'M -80 -42 L -88 -64','var(--ironM)',2);
  // спускний апарат («фара»): теплозахисний щит ліворуч, вершина з люком праворуч
  g.descent=el(g,'g'); const D=g.descent; g.descentAt=[0,0];
  g.chute=el(D,'g',{},chute?'':'opacity:0');
  { const q=el(g.chute,'g',{transform:'translate(46 0) rotate(90)'}), A=-340, xs=[-140,-84,-28,28,84,140], sk=xs.map(xx=>[xx, f(-206-10*(1-(xx/140)**2))]);
    limb(q, sk.map(([xx,yy])=>`M 0 0 L ${xx} ${yy}`).join(' '),'var(--hL)',1.4);
    const ctrl=([xx,yy])=>[f(xx*1.08), f(A+(yy-A)*.08)];
    for(let i=0;i<5;i++){ const a=sk[i], b=sk[i+1], ca=ctrl(a), cb=ctrl(b), mx=(a[0]+b[0])/2, my=Math.max(a[1],b[1])+14;
      P(q,`M 0 ${A} Q ${ca[0]} ${ca[1]} ${a[0]} ${a[1]} Q ${mx} ${my} ${b[0]} ${b[1]} Q ${cb[0]} ${cb[1]} 0 ${A} Z`, i%2?'var(--white)':'var(--flame)'); }
    P(q, ellD(0,A+3,10,3.6),'var(--hL)','d'); }
  const DM='M -50 -48 C -10 -46 24 -36 37 -24 Q 46 -12 46 0 Q 46 12 37 24 C 24 36 -10 46 -50 48 Q -60 0 -50 -48 Z';
  P(D,DM,'var(--hM)'); F(D,'M -50 -48 Q -60 0 -50 48 L -44 48 Q -53 0 -44 -48 Z','var(--hXD)'); F(D,'M -42 34 C -8 36 20 30 34 22 L 30 30 C 18 38 -10 46 -42 46 Z','var(--hD)');
  P(D,DM,'none'); Ld(D,'M -44 -48 Q -53 0 -44 48 M 24 -34 Q 32 0 24 34');
  g.hatch=el(D,'g'); P(g.hatch, rrectD(41,-15,7,30,3),'var(--ironM)'); g.hatchAt='44.5 -15';
  // клапан угорі: кришечка (g.valveCap, петля g.valveAt) і сірі цівки повітря (g.air, opacity 0)
  g.valve=el(D,'g'); P(g.valve, rectD(-5,-50,10,4),'var(--ironD)','d');
  g.air=el(g.valve,'g',{},'opacity:0');
  el(g.air,'path',{d:'M -2 -54 Q -8 -66 -2 -78 Q 4 -90 -2 -102 M 3 -54 Q 10 -64 6 -76 Q 2 -86 10 -96 M -6 -54 Q -16 -62 -14 -74', fill:'none'},'stroke:var(--smoke2);stroke-width:calc(var(--lw) * .55);stroke-linecap:round');
  g.valveCap=el(g.valve,'g'); P(g.valveCap, rrectD(-7,-55,14,5,2),'var(--ironM)','d'); g.valveAt='-7 -52';
  // ілюмінатор: g.windowIn — два шоломи (helmets:true або opacity 1), обрізані по склу
  g.window=el(D,'g'); P(g.window, circleD(-8,6,21),'var(--ironL)'); P(g.window, circleD(-8,6,17),'var(--glass)','d');
  { const cid='kitClip'+(++_kitClipN); el(el(D,'clipPath',{id:cid}),'path',{d:circleD(-8,6,17)});
    g.windowIn=el(el(g.window,'g',{'clip-path':`url(#${cid})`}),'g',{},helmets?'':'opacity:0');
    for(const hx of [-17,1]){ P(g.windowIn, rrectD(hx-8,15,16,8,3),'var(--hM)','d'); P(g.windowIn, circleD(hx,7,8.5),'var(--white)','d'); P(g.windowIn,`M ${hx-4} 2 Q ${hx+8} 1 ${hx+8} 8 Q ${hx+7} 14 ${hx-3} 13 Q ${hx-6} 8 ${hx-4} 2 Z`,'var(--glass)','d'); Lm(g.windowIn,`M ${hx} 4 L ${hx+5} 4`); } }
  Lm(g.window,'M -18 -2 Q -15 -8 -9 -9'); g.windowAt=[-8,6];
  // побутовий відсік: куля з шийкою, ілюмінатор, штир стикування
  g.orbital=el(g,'g'); const Ob=g.orbital;
  P(Ob, rectD(44,-20,12,40),'var(--hD)');
  P(Ob, ellD(100,0,50,44),'var(--leafLt)'); F(Ob,'M 62 28 Q 100 52 138 28 Q 132 40 100 44 Q 68 40 62 28 Z','var(--leaf)'); P(Ob, ellD(100,0,50,44),'none');
  Ld(Ob,'M 100 -44 Q 112 0 100 44'); P(Ob, circleD(116,-16,6),'var(--glass)','d');
  P(Ob,'M 150 -10 L 168 -4 L 168 4 L 150 10 Z','var(--ironL)'); limb(Ob,'M 166 0 L 178 0','var(--ironM)',3); limb(Ob,'M 82 -40 L 74 -62','var(--ironM)',2);
  g.dockXY=[180,0];
  let sv=+sep||0;
  const putS=()=>{ g.orbital.setAttribute('transform',`translate(${f(sv*90)} ${f(-sv*14)}) rotate(${f(sv*10)} 100 0)`);
    g.service.setAttribute('transform',`translate(${f(-sv*110)} ${f(sv*16)}) rotate(${f(-sv*8)} -125 0)`); };
  _pose(g,'sep',()=>sv,v=>{ sv=+v||0; putS(); }); putS();
  return g;
}

/* ---- готове тло: орбіта ---- */
// orbitBg(p,x,y,s,{w=1920, h=1080, earth:'curve'|'disc'|'none', night=false, ocean, stars=110, seed=7}) — як nightDesert: (0,0) — лівий верхній кут, w × h.
// Темне небо night4 зі зірками (g.stars; свій сідований рандом — однакові в усіх сценах), Земля: 'curve' — дуга знизу (верх дуги g.horizonY), 'disc' — уся куля в центрі (g.earthAt, g.earthR);
// тонкий шар атмосфери g.atmo; g.earth — уся Земля; g.surface — суша й хмари всередині кулі, повторюються з кроком g.period (повільний оберт у live():
// gsap.set(o.surface, {x: -((g * 14) % o.period)})); g.terminator — тінь ночі на правому боці (сховати/посилити — opacity); night:true — нічна Земля з вогниками міст;
// ocean:'pacific' — сам океан із хмарами, дуга вище (Земля займає більше кадру; для падіння станції).
function orbitBg(parent,x,y,s,o={}){
  const {w=1920, h=1080, earth='curve', night=false, ocean=null, stars=110, seed=7, lw=3} = o;
  const g=G(parent,x,y,s,{},lw), f=_f115, R=_rng(seed), pac=ocean==='pacific';
  g.sky=el(g,'g'); F(g.sky, rectD(-40,-40,w+80,h+80),'var(--night4)');
  g.stars=[]; for(let i=0;i<stars;i++){ const sx=f(R()*w), sy=f(R()*h), big=i%11===0, r0=f(1.1+R()*1.6);
    g.stars.push(big ? F(g.sky, polyD(starPts(sx,sy,8,2,4)),'var(--hL)') : F(g.sky, circleD(sx,sy,r0), i%4?'var(--hL)':'var(--sunHalo)')); }
  g.earth=el(g,'g'); if(earth==='none'){ g.surface=el(g.earth,'g'); g.period=w; g.atmo=el(g.earth,'g'); g.terminator=el(g.earth,'g'); return g; }
  const disc=earth==='disc', ER=disc?f(Math.min(w,h)*.36):f(w*1.15), HY=f(h*(pac?.42:.64)), cx=f(w/2), cy=disc?f(h/2):f(HY+ER);
  g.earthAt=[cx,cy]; g.earthR=ER; if(!disc) g.horizonY=HY;
  const SEA=night?'var(--nWater)':'var(--water)', LAND=night?'var(--night1)':'var(--leafDk)', LAND2=night?'var(--night2)':'var(--leaf)', CLOUD=night?'var(--night1)':'var(--white)';
  g.atmo=el(g.earth,'g'); F(g.atmo, circleD(cx,cy,ER+22),'var(--night2)'); F(g.atmo, circleD(cx,cy,ER+10), night?'var(--night1)':'var(--waterLt)');
  P(g.earth, circleD(cx,cy,ER), SEA);
  const cid='kitClip'+(++_kitClipN); el(el(g.earth,'clipPath',{id:cid}),'path',{d:circleD(cx,cy,ER-1)});
  const clip=el(g.earth,'g',{'clip-path':`url(#${cid})`});
  g.surface=el(clip,'g');
  const y0=disc?cy-ER:HY, y1=disc?cy+ER:h+20, x0=disc?cx-ER:0, PER=disc?f(ER*3.2):f(w*1.25); g.period=PER;
  const tileD=[], cloudD=[], liteD=[], landHi=[];
  const blobD=(bx,by,rx,ry,n)=>{ const pts=[]; for(let i=0;i<n;i++){ const a=i/n*Math.PI*2, k=.7+R()*.5; pts.push([f(bx+Math.cos(a)*rx*k), f(by+Math.sin(a)*ry*k)]); } return _geoD(pts); };
  const span=y1-y0;
  if(!pac){ const nl=disc?4:5; for(let i=0;i<nl;i++){ const bx=f((i+.2+R()*.5)*PER/nl), by=f(y0+span*(disc?.2+R()*.6:.12+R()*.5)), rx=f(PER/nl*(.28+R()*.16)), ry=f(span*(disc?.14+R()*.1:.08+R()*.08));
      tileD.push([bx,by,rx,ry,blobD(bx,by,rx,ry,9)]); landHi.push(blobD(f(bx-rx*.2),f(by-ry*.15),f(rx*.42),f(ry*.38),7));
      if(night) for(let j=0;j<9;j++) liteD.push(circleD(f(bx+(R()-.5)*rx*1.2),f(by+(R()-.5)*ry*1.1),f(2.6+R()*2.4))); } }
  const nc=pac?18:14; for(let i=0;i<nc;i++){ const bx=f(R()*PER), by=f(y0+span*(.05+R()*.8)), rx=f(PER*(.03+R()*.05)), ry=f(span*(pac?.025:.02)+R()*span*.02);
    cloudD.push(ellD(bx,by,rx,ry)+' '+ellD(f(bx+rx*.6),f(by-ry*.7),f(rx*.55),f(ry*.8))); }
  for(const off of [0,PER]){ const q=el(g.surface,'g',{transform:`translate(${f(x0+off-(disc?ER*.6:0))} 0)`});
    for(const [,,,,d] of tileD) P(q,d,LAND,'d'); if(landHi.length) F(q,landHi.join(' '),LAND2);
    if(liteD.length) F(q,liteD.join(' '),'var(--flameLt)');
    el(q,'path',{d:cloudD.join(' '), class:'n', fill:CLOUD},'opacity:.85'); }
  if(pac){ let d=''; for(let i=0;i<14;i++){ const gx=f(cx+(R()-.5)*ER*(disc?1.4:.9)), gy=f(y0+span*(.1+R()*.5)); d+=`M ${gx} ${gy} l ${f(14+R()*16)} 0 `; }
    el(clip,'path',{d, fill:'none'},'stroke:var(--waterLt);stroke-width:calc(var(--lw) * .55);stroke-linecap:round;opacity:.8'); }
  g.terminator=el(clip,'g',{},night?'opacity:0':'');
  { const tx=disc?f(cx+ER*.25):f(w*.72); F(g.terminator,`M ${tx} ${f(y0-30)} Q ${f(tx-ER*(disc?.25:.02))} ${f((y0+y1)/2)} ${tx} ${f(y1+30)} L ${f(cx+ER+40)} ${f(y1+30)} L ${f(cx+ER+40)} ${f(y0-30)} Z`,'var(--night4)');
    g.terminator.lastChild.setAttribute('style','opacity:.45'); }
  P(g.earth, circleD(cx,cy,ER),'none');
  return g;
}

/* ---- ракета-носій ---- */
// rocket(p,x,y,s,{type:'proton'|'soyuz', stages, flame, payload=true, seed=5}) — носом угору, (0,0) — низ сопел першого ступеня (як missile icbm).
// proton ≈ 560 заввишки (перший ступінь: центральний блок + бокові баки, другий, верхній третій, обтічник); soyuz ≈ 560 (чотири конічні бокові блоки, центральний, верхній, обтічник із САС).
// g.stages[i] — ступені знизу вгору (proton: [перший, другий], soyuz: [бокові блоки, центральний]); stages — скільки з них ще на місці (типово всі; відпалі не малюються видимими — opacity 0);
// g.upper — верхній ступінь; g.payload — обтічник; g.flames[i] — вогонь під g.stages[i] (останній — під g.upper); g.flame — вогонь найнижчого ступеня, що лишився (opacity 0, доки не flame);
// g.debris — уламки верхнього ступеня по одному (opacity 0; g.debrisDir[i] — куди летіти); g.burst — спалах вибуху (opacity 0); g.stageY[i] / g.upperY — низ ступеня по y.
function rocket(parent,x,y,s,o={}){
  const {type='proton', flame=false, payload=true, seed=5, lw=LWc} = o, sov=type==='soyuz';
  const g=G(parent,x,y,s,{},lw), f=_f115, R=_rng(seed); g.type=type;
  const nSt=2, keep=Math.max(0,Math.min(nSt, o.stages==null?nSt:+o.stages)), drop=nSt-keep;
  const W='var(--white)', IL='var(--ironL)', IM='var(--ironM)', ID='var(--ironD)';
  const flameAt=(q,yb,hw,len)=>{ P(q,`M ${-hw} ${yb} C ${f(-hw*1.25)} ${f(yb+len*.3)} ${f(-hw*.45)} ${f(yb+len*.72)} 0 ${f(yb+len)} C ${f(hw*.45)} ${f(yb+len*.72)} ${f(hw*1.25)} ${f(yb+len*.3)} ${hw} ${yb} Z`,'var(--flame)');
    P(q,`M ${f(-hw*.55)} ${yb} C ${f(-hw*.7)} ${f(yb+len*.22)} ${f(-hw*.25)} ${f(yb+len*.45)} 0 ${f(yb+len*.62)} C ${f(hw*.25)} ${f(yb+len*.45)} ${f(hw*.7)} ${f(yb+len*.22)} ${f(hw*.55)} ${yb} Z`,'var(--flameLt)','d'); };
  const bell=(q,cx,yt,yb,hw)=>P(q,`M ${f(cx-hw*.6)} ${yt} L ${f(cx-hw)} ${yb} L ${f(cx+hw)} ${yb} L ${f(cx+hw*.6)} ${yt} Z`,ID);
  g.flames=[]; const fl=el(g,'g'); g.stages=[];
  // шари малюються згори вниз: нижній ступінь накриває сопла верхнього
  g.payload=el(g,'g',{},payload?'':'opacity:0'); g.upper=el(g,'g');
  const st2=el(g,'g'), st1=el(g,'g'); g.stages=[st1,st2];
  if(!sov){
    g.stageY=[0,-236]; g.upperY=-350;
    P(g.payload,'M -32 -410 L -32 -500 Q -32 -530 0 -552 Q 32 -530 32 -500 L 32 -410 Z',W); Ld(g.payload,'M 0 -414 L 0 -546 M -32 -470 L 32 -470'); Lm(g.payload,'M -20 -500 Q -18 -524 -6 -538');
    bell(g.upper,0,-352,-338,14); P(g.upper, rectD(-28,-410,56,60),W); F(g.upper, rectD(-27,-362,54,10),IM); P(g.upper, rectD(-28,-410,56,60),'none'); Ld(g.upper,'M -28 -386 L 28 -386');
    for(const k of [-1,0,1]) bell(st2,k*16,-238,-222,9);
    P(st2, rectD(-28,-350,56,114),W); F(st2, rectD(-27,-250,54,13),IL); P(st2, rectD(-28,-350,56,114),'none'); Ld(st2,'M -28 -300 L 28 -300 M 14 -346 L 14 -252');
    for(const k of [-1,0,1]) bell(st1,k*52,-16,0,14);
    P(st1, rectD(-28,-236,56,222),W); Ld(st1,'M -28 -206 L 28 -206');
    const tank=cx=>{ P(st1,`M ${cx-20} -14 L ${cx-20} -176 Q ${cx-20} -198 ${cx} -198 Q ${cx+20} -198 ${cx+20} -176 L ${cx+20} -14 Z`,W);
      F(st1, rectD(cx-19,-40,38,10),IL); Ld(st1,`M ${cx-20} -40 L ${cx+20} -40 M ${cx-20} -30 L ${cx+20} -30 M ${cx-20} -150 L ${cx+20} -150`); };
    tank(-56); tank(56); tank(0); Lm(st1,'M -8 -170 L -8 -60');
    flameAt(el(fl,'g'),0,70,220); flameAt(el(fl,'g'),-222,26,140); flameAt(el(fl,'g'),-338,14,90);
  } else {
    g.stageY=[0,0]; g.upperY=-340;
    limb(g.payload,'M 0 -500 L 0 -552','var(--ironD)',3); P(g.payload,'M -6 -548 L 0 -566 L 6 -548 Z',ID,'d');
    P(g.payload,'M -24 -400 L -24 -462 L -10 -500 L 10 -500 L 24 -462 L 24 -400 Z',W); Ld(g.payload,'M -24 -462 L 24 -462 M 0 -404 L 0 -496');
    bell(g.upper,0,-342,-330,12); P(g.upper, rectD(-20,-400,40,58),'var(--hL)'); F(g.upper, rectD(-19,-352,38,9),IM); P(g.upper, rectD(-20,-400,40,58),'none');
    Ld(g.upper,'M -20 -342 L -12 -330 L 12 -342 L 20 -330 M -20 -330 L -12 -342 L 12 -330 L 20 -342');
    for(const k of [-1,1]) bell(st2,k*9,-14,0,8);
    P(st2,'M -20 -14 L -24 -120 L -22 -330 L 22 -330 L 24 -120 L 20 -14 Z','var(--hL)'); F(st2,'M -22 -330 L 22 -330 L 22 -318 L -22 -318 Z',IM);
    Ld(st2,'M -24 -230 L 24 -230 M 10 -320 L 12 -130'); Lm(st2,'M -12 -310 L -14 -150');
    const boost=(k)=>{ const ox=k*60; bell(st1,k*42,-14,0,9);
      P(st1,`M ${k*22} -214 Q ${f(k*36)} -170 ${ox} -96 L ${ox} -14 L ${k*24} -14 Z`,'var(--hL)');
      P(st1,`M ${ox} -40 L ${f(ox+k*16)} -14 L ${f(ox+k*16)} -4 L ${ox} -14 Z`,IM,'d'); Ld(st1,`M ${f(k*26)} -120 L ${f(k*58)} -110`); };
    boost(-1); boost(1);
    bell(st1,0,-14,0,10); P(st1,'M 0 -222 Q 18 -170 22 -96 L 22 -14 L -22 -14 L -22 -96 Q -18 -170 0 -222 Z','var(--white)'); Ld(st1,'M -22 -60 L 22 -60'); Lm(st1,'M -9 -170 Q -13 -120 -13 -70');
    flameAt(el(fl,'g'),0,68,220); flameAt(el(fl,'g'),0,22,160); flameAt(el(fl,'g'),-330,13,90);
  }
  g.flames=[...fl.childNodes];
  g.flames.forEach((q,i)=>q.setAttribute('style', flame && i===drop ? '' : 'opacity:0')); g.flame=g.flames[drop];
  g.stages.forEach((q,i)=>{ if(i<drop) q.setAttribute('style','opacity:0'); });
  // уламки й спалах верхнього ступеня
  const uy=sov?-370:-380; g.upperAt=[0,uy];
  g.burst=el(g,'g',{},'opacity:0'); P(g.burst, polyD(starPts(0,uy,66,26,10)),'var(--flame)'); F(g.burst, polyD(starPts(0,uy,38,15,10)),'var(--flameLt)');
  g.debris=[]; g.debrisDir=[];
  for(let i=0;i<9;i++){ const a=i/9*Math.PI*2+R()*.4, r0=8+R()*14, dx=f(Math.cos(a)*r0), dy=f(uy+Math.sin(a)*r0*1.6), n=4+Math.floor(R()*2), pts=[];
    for(let j=0;j<n;j++){ const b=j/n*Math.PI*2, rr2=6+R()*9; pts.push([dx+Math.cos(b)*rr2, dy+Math.sin(b)*rr2]); }
    const q=el(g,'g',{},'opacity:0'); P(q, polyD(pts), i%3===2?IL:'var(--white)'); if(i%2) Ld(q,`M ${f(pts[0][0])} ${f(pts[0][1])} L ${f(pts[2][0])} ${f(pts[2][1])}`);
    g.debris.push(q); g.debrisDir.push([f(Math.cos(a)*160), f(Math.sin(a)*160)]); }
  return g;
}

/* ---- танк 1960-х ---- */
// tank(p,x,y,s,{tone='var(--water)', flip, stripe=true}) — узагальнений середній танк 1960-х без знаків, збоку, ніс праворуч, (0,0) — земля під серединою; ≈ 300 корпус
// (як bus), гармата до x 223. tone типово той самий, що в bus («одна фарба»); stripe — біла смуга на борту, як у bus. g.hull · g.tracks · g.wheels (g.wheelAt) · g.turret
// (башта з гарматою) · g.barrel (підняти: T(t.barrel, {rotation: -8, svgOrigin: t.barrelAt}, at)) · g.muzzleXY — дуло.
function tank(parent,x,y,s,o={}){
  if(o.model==='m48' || o.model==='t55') return _tank123(parent,x,y,s,o);   // 1.23.0: M48 / T-55 (нижче); без model — як було
  const {tone='var(--water)', flip=false, stripe=true, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, X=v=>flip?-v:v;
  F(b, ellD(0,0,150,5),'var(--landDk)');
  g.tracks=el(b,'g'); P(g.tracks, rrectD(-142,-48,284,48,23),'var(--ironD)'); F(g.tracks, rrectD(-134,-42,268,36,17),'var(--ironXD)');
  { let d=''; for(let xx=-118; xx<=118; xx+=14) d+=`M ${xx} -2 L ${xx} 0 `; Lm(g.tracks,d); }
  g.wheels=[]; g.wheelAt=[];
  const wheel=(cx,cy,r)=>{ const q=el(g.tracks,'g'); P(q, circleD(cx,cy,r),'var(--ironL)'); P(q, circleD(cx,cy,r*.45),'var(--ironM)','d'); F(q, circleD(cx,cy,r*.16),'var(--ironXD)');
    Ld(q,`M ${cx-r*.72} ${cy} L ${cx-r*.5} ${cy} M ${cx+r*.5} ${cy} L ${cx+r*.72} ${cy}`); g.wheels.push(q); g.wheelAt.push(`${cx} ${cy}`); };
  for(const cx of [-96,-48,0,48,96]) wheel(cx,-22,20); wheel(-126,-28,12); wheel(127,-30,11);
  g.hull=el(b,'g');
  const HULL='M -154 -50 L -150 -84 L 96 -84 L 164 -58 L 156 -50 Z';
  P(g.hull,HULL,tone); if(stripe) F(g.hull,'M -151 -70 L 132 -70 L 146 -64 L -152 -64 Z','var(--white)'); P(g.hull,HULL,'none');
  P(g.hull, rectD(-156,-54,316,6),tone); Ld(g.hull,'M 96 -84 L 100 -54');
  P(g.hull, rrectD(-140,-98,52,14,3),tone,'d'); P(g.hull, rrectD(-80,-96,36,12,3),tone,'d'); limb(g.hull,'M -150 -74 L -160 -74','var(--ironD)',4);
  P(g.hull, rrectD(150,-60,10,6,2),'var(--hL)','d');
  g.turret=el(b,'g');
  g.barrel=el(g.turret,'g'); g.barrelAt='56 -110'; g.muzzleXY=[X(223),-110];
  P(g.barrel, rrectD(50,-115,166,10,4),tone); P(g.barrel, rrectD(134,-118,26,16,7),tone); P(g.barrel, rrectD(210,-117,13,14,3),'var(--ironD)');
  P(g.turret,'M -78 -84 Q -74 -132 -8 -136 Q 52 -134 66 -84 Z',tone); F(g.turret,'M -76 -96 Q -60 -90 60 -92 L 64 -86 L -77 -86 Z','var(--hD)');
  P(g.turret,'M -78 -84 Q -74 -132 -8 -136 Q 52 -134 66 -84 Z','none'); P(g.turret, circleD(58,-110,13),tone);
  P(g.turret, rrectD(-38,-146,30,12,5),tone); Ld(g.turret,'M -34 -146 L -12 -146'); P(g.turret, rrectD(4,-142,20,8,3),tone,'d');
  Lm(g.turret,'M -50 -116 Q -34 -128 -10 -130'); limb(g.turret,'M -52 -132 L -60 -170','var(--ironD)',1.6);
  return g;
}

/* ---- спускний апарат Восходу ---- */
// voskhodCapsule(p,x,y,s,{burnt=true, hatch='closed'|'open', snow=false}) — куля спускного апарата Восходу-2, (0,0) — земля під кулею, r 100 (центр g.ballAt = [0,−100]).
// burnt — обпалений лівий бік (кіптява, смуги); g.hatch — кришка люка (петля g.hatchAt; відчинити: T(c.hatch, {rotation: 115, svgOrigin: c.hatchAt}, at)), під нею g.hatchHole;
// g.windows — ілюмінатори; g.snow — замет довкола низу (snow:true; Леонов і Бєляєв стоять перед кулею).
function voskhodCapsule(parent,x,y,s,o={}){
  const {burnt=true, hatch='closed', snow=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), f=_f115, open=hatch==='open'||hatch===true||hatch===1; g.ballAt=[0,-100];
  F(g, ellD(0,0,96,6),'var(--landDk)');
  P(g, circleD(0,-100,100),'var(--hL)');
  F(g,'M 70 -171 A 100 100 0 0 1 -30 -5 Q 60 -40 70 -171 Z','var(--hM)');
  if(burnt){ F(g,'M -38 -192 A 100 100 0 0 0 -60 -20 Q -20 -60 -26 -110 Q -30 -160 -38 -192 Z','var(--ironD)');
    F(g,'M -60 -180 A 100 100 0 0 0 -88 -50 Q -64 -90 -62 -130 Q -60 -160 -60 -180 Z','var(--ironXD)');
    el(g,'path',{d:'M -22 -150 Q -6 -120 -12 -86 M -14 -60 Q 4 -50 16 -30 M -30 -40 Q -10 -24 0 -8 M -8 -176 Q 8 -160 6 -140', fill:'none'},'stroke:var(--ironD);stroke-width:calc(var(--lw) * 1.2);stroke-linecap:round');
    F(g, circleD(24,-150,4)+' '+circleD(-4,-36,5)+' '+circleD(36,-60,3),'var(--ironM)'); }
  el(g,'path',{d:'M -98 -120 Q 0 -96 98 -120', fill:'none'},'stroke:var(--line);stroke-width:calc(var(--lw) * .55);stroke-linecap:round');
  P(g, circleD(0,-100,100),'none');
  g.windows=el(g,'g'); for(const [wx,wy,wr] of [[-54,-128,11],[46,-44,9]]){ P(g.windows, circleD(wx,wy,wr+4),'var(--ironL)'); P(g.windows, circleD(wx,wy,wr),'var(--glass)','d'); Lm(g.windows,`M ${wx-wr*.5} ${wy-wr*.2} Q ${wx-wr*.4} ${wy-wr*.55} ${wx-wr*.05} ${wy-wr*.6}`); }
  g.hatchHole=el(g,'g'); P(g.hatchHole, circleD(26,-140,30),'var(--glass)'); F(g.hatchHole, ellD(30,-132,20,14),'var(--night4)');
  g.hatch=el(g,'g'); g.hatchAt='56 -140';
  P(g.hatch, circleD(26,-140,32),'var(--ironL)'); P(g.hatch, circleD(26,-140,22),'var(--ironL)','d'); P(g.hatch, rrectD(18,-144,16,8,3),'var(--ironM)','d');
  for(const a of [0,1,2,3,4,5]){ const ang=a*Math.PI/3; F(g.hatch, circleD(f(26+Math.cos(ang)*27),f(-140+Math.sin(ang)*27),2.2),'var(--ironD)'); }
  if(open) g.hatch.setAttribute('transform','rotate(115 56 -140)');
  limb(g,'M 60 -182 L 84 -226','var(--ironD)',2); limb(g,'M -70 -170 L -96 -208','var(--ironD)',2);
  g.snow=el(g,'g',{},snow?'':'opacity:0');
  P(g.snow,'M -170 2 Q -150 -30 -110 -26 Q -86 -46 -50 -30 Q -10 -44 30 -28 Q 70 -48 104 -26 Q 140 -36 170 2 Z','var(--white)');
  Ld(g.snow,'M -120 -14 Q -100 -22 -80 -16 M 40 -14 Q 64 -24 86 -14');
  return g;
}

/* ====================================================================================================
   Kit 1.16.0 (відео 09 «D-21: the drone that went to China»; рішення власника — bible 09, «Потрібно в kit», пункти 1–6 і 9:
   d21, aircraft m21, aircraft c130, hatchPod, chinaMap, sheep, ramjetCut).
   Код лише дописано: жодна наявна функція не змінена (у aircraft — тільки рядок-диспетчер для двох нових типів, як у 1.6.0 / 1.7.0 / 1.9.0).
   Нових кольорів, товщин і шрифтів немає.
   ==================================================================================================== */
const _f116=v=>Math.round(v*100)/100;
const _hide116=(q,on)=>{ if(!on) q.setAttribute('style','opacity:0'); return q; };
// полум'я з «ромбами» (як форсаж sr71): від x0 назад (ліворуч) на L, півтовщина h
function _plume116(q,x0,cy,h,L){ const f=_f116;
  P(q,`M ${x0} ${f(cy-h)} Q ${f(x0-L*.5)} ${f(cy-h-3)} ${f(x0-L)} ${cy} Q ${f(x0-L*.5)} ${f(cy+h+3)} ${x0} ${f(cy+h)} Z`,'var(--flame)');
  for(let i=0;i<3;i++){ const cx=x0-L*(.22+i*.22), w=L*.075*(1-i*.15), hh=h*.6*(1-i*.18); P(q, polyD([[cx-w,cy],[cx,cy-hh],[cx+w,cy],[cx,cy+hh]]),'var(--flameLt)','d'); } }

/* ---- дрон D-21 ---- */
// d21(p,x,y,s,{view:'side'|'top'|'front', flip, flame, booster, boosterFlame, wreck, burnt, hatchOut}) — чорний клин ink, ніс праворуч, (0,0) — середина осі;
// ≈ 300 завдовжки (сопло x −150 … конус 150) — 0,4 від sr71 на тому самому s; розмах ≈ 132 (top, front); кіль до y −52.
function d21(parent,x,y,s,o={}){
  const {view='side', flip=false, flame=false, booster=false, boosterFlame=false, wreck=false, hatchOut=false, lw=LWc} = o, burnt=wreck||!!o.burnt;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  const body=burnt?'var(--ironXD)':'var(--ink)', dk=burnt?'var(--ironD)':'var(--night3)', cone='var(--ironD)';
  const LX=(q,d)=>_Ls(q,d,burnt?'var(--ink)':'var(--ironXD)',.6), HI=(q,d)=>_Ls(q,d,burnt?'var(--ironM)':'var(--ironD)',.8);
  const soot=(q,d)=>F(q,d,'var(--ink)');
  g.view=view; g.parts=[]; const part=()=>{ const q=el(b,'g'); g.parts.push(q); return q; };
  g.flame=_hide116(el(b,'g'),flame&&!wreck);
  g.booster=_hide116(el(b,'g'),booster); g.boosterFlame=_hide116(el(g.booster,'g'),boosterFlame);
  if(view==='front'){
    g.hatchAt=[0,16];
    if(booster){ const B=g.booster; limb(B,'M -6 12 L -6 24 M 6 12 L 6 24','var(--ironM)',2);
      P(B,'M -3 44 L -4 82 L 4 82 L 3 44 Z','var(--hL)'); P(B, circleD(0,34,12),'var(--hL)'); P(B, circleD(0,34,6),'var(--ironD)','d'); }
    const W=part(); P(W,'M -14 0 L -64 4 Q -68 6 -64 8 L -12 7 Z M 14 0 L 64 4 Q 68 6 64 8 L 12 7 Z',body); HI(W,'M -20 2 L -60 4.6 M 20 2 L 60 4.6');
    const Fn=part(); if(!wreck){ P(Fn,'M -3 -12 L -2 -52 L 2 -52 L 3 -12 Z',body); HI(Fn,'M 0 -16 L 0 -48'); }
    else P(Fn,'M -3 -12 L -2 -20 L 0 -17 L 2 -22 L 3 -12 Z',body);
    g.hatch=el(b,'g'); P(g.hatch, ellD(0,15,9,5),'var(--ironL)'); if(hatchOut) g.hatch.setAttribute('style','opacity:0');
    g.hatchHole=_hide116(el(b,'g'),hatchOut); F(g.hatchHole, ellD(0,13,8,2.6),'var(--night4)');
    const C=part(); P(C, circleD(0,0,14),body); HI(C,'M -10 -9 Q 0 -14 10 -9');
    g.spike=el(C,'g');
    if(!wreck){ P(C, circleD(0,0,10.5),'var(--night4)','d'); C.appendChild(g.spike); P(g.spike, circleD(0,0,6),cone); F(g.spike,'M -4.6 -1.6 A 5 5 0 0 1 1.2 -5 A 6 6 0 0 0 -4.6 -1.6 Z','var(--ironL)'); }
    else P(C,'M -10 -4 L -6 -8 L -1 -6 L 4 -10 L 9 -5 L 7 1 L 10 6 L 3 9 L -4 7 L -9 9 Z','var(--night4)','d');
    if(burnt){ soot(C, circleD(-8,6,3.2)); soot(W, ellD(-46,6,8,1.6)+' '+ellD(38,6,10,1.6)); }
    return g;
  }
  if(view==='top'){
    g.hatchAt=[34,0];
    if(booster){ const B=g.booster; P(B,'M -184 -12 L 104 -12 Q 132 -10 140 0 Q 132 10 104 12 L -184 12 Z','var(--hL)'); F(B, rectD(-150,-11,12,22),'var(--ironM)');
      P(B,'M -184 -9 L -198 -7 L -198 7 L -184 9 Z','var(--ironD)');
      _plume116(g.boosterFlame,-198,0,12,210); }
    _plume116(g.flame,-150,0,9,130);
    const half=k=>polyD([[100,k*13],[60,k*18],[0,k*26],[-50,k*38],[-108,k*64],[-124,k*66],[-128,k*30],[-128,k*13]]);
    const wreckHalf=k=>polyD([[60,k*13],[56,k*18],[48,k*16],[40,k*22],[0,k*26],[-50,k*38],[-108,k*64],[-120,k*60],[-114,k*52],[-126,k*44],[-128,k*30],[-128,k*13]]);
    for(const k of [-1,1]){ const q=part(); P(q, wreck?wreckHalf(k):half(k), body); HI(q,`M ${wreck?40:54} ${k*20} L 0 ${k*28} L -50 ${k*40} L -104 ${k*62}`); LX(q,`M -40 ${k*16} L -112 ${k*50} M -60 ${k*14} L -60 ${k*42}`);
      if(burnt) soot(q, ellD(-70,k*36,14,6)+' '+ellD(-20,k*22,9,3.4)); }
    const tail=part(); P(tail,'M -128 -13 L -136 -10 L -150 -8 L -150 8 L -136 10 L -128 13 L -40 13 L -40 -13 Z',body);
    P(tail, rrectD(-152,-8,16,16,3),'var(--ironD)'); LX(tail,'M -140 -8 L -140 8'); F(tail, rectD(-128,-4,88,8),dk);
    const nose=part();
    if(!wreck){ P(nose,'M -40 -13 L 60 -13 L 118 -12 L 118 12 L 60 13 L -40 13 Z',body); P(nose, rrectD(115,-12,6,24,3),'var(--ironXD)','d'); }
    else P(nose,'M -40 -13 L 56 -13 L 62 -6 L 54 -1 L 66 4 L 58 13 L -40 13 Z',body);
    F(nose, rectD(-40,-4,wreck?92:156,8),dk);
    g.spike=el(nose,'g'); if(!wreck){ P(g.spike, polyD([[112,-8],[150,0],[112,8]]),cone); Lm(g.spike,'M 118 -4.6 L 144 -1'); }
    g.fin=el(b,'g'); if(!wreck) P(g.fin, rrectD(-134,-3,72,6,3),dk); else P(g.fin, rrectD(-118,-3,16,6,2),dk);
    if(burnt){ soot(nose, ellD(20,-6,16,4)+' '+ellD(-20,6,10,3)); soot(tail, ellD(-90,5,18,4)); }
    g.hatch=el(b,'g'); g.hatchHole=el(b,'g');
    return g;
  }
  // side
  g.hatchAt=[34,13];
  if(booster){ const B=g.booster;
    limb(B,'M 60 13 L 60 24 M -80 13 L -80 24','var(--ironM)',2.4);
    P(B,'M -120 46 L -158 82 L -176 82 L -172 46 Z','var(--hL)'); Ld(B,'M -150 52 L -166 78');
    P(B,'M -184 22 L 104 22 Q 136 26 150 34 Q 136 42 104 46 L -184 46 Z','var(--hL)'); F(B, rectD(-150,23,12,22),'var(--ironM)'); Lm(B,'M -170 27 L 96 27');
    P(B,'M -184 25 L -198 27 L -198 41 L -184 43 Z','var(--ironD)'); P(B, ellD(-198,34,2.6,7),'var(--ironXD)','d');
    Ld(B,'M -150 23 L -150 45 M -138 23 L -138 45 M 60 22 L 60 46'); g.boosterAt=[-24,34];
    _plume116(g.boosterFlame,-198,34,12,210); }
  _plume116(g.flame,-150,0,9,130);
  // капсула-«люк» під черевом (g.hatch; центр — g.hatchAt) і темна щілина після неї (g.hatchHole)
  g.hatch=el(b,'g'); P(g.hatch, rrectD(-2,4,72,18,8),'var(--ironL)'); F(g.hatch, rrectD(4,15,60,5,2.5),'var(--ironM)'); Ld(g.hatch,'M 10 19.5 L 58 19.5');
  if(hatchOut) g.hatch.setAttribute('style','opacity:0');
  const fin=part();
  if(!wreck){ P(fin,'M -62 -13 L -110 -52 L -132 -52 L -130 -13 Z',body); HI(fin,'M -70 -16 L -110 -49'); LX(fin,'M -118 -49 L -120 -16'); }
  else P(fin,'M -74 -13 L -82 -20 L -90 -16 L -100 -24 L -110 -18 L -124 -22 L -130 -13 Z',body);
  const tail=part(); P(tail,'M -136 -10 Q -128 -13 -110 -14 L -40 -14 L -40 14 L -110 14 Q -128 13 -136 10 Z',body);
  P(tail,'M -136 -10 L -150 -8 L -150 8 L -136 10 Z','var(--ironD)'); P(tail, ellD(-150,0,2.6,8),'var(--ironXD)','d');
  F(tail,'M -136 -1 L -40 -2 L -40 3 L -136 3 Z',dk); LX(tail,'M -100 -14 L -100 -2 M -100 3 L -100 14');
  const mid=part(); P(mid, rectD(-40,-14,100,28),body); F(mid,'M -40 -2 L 60 -2 L 60 3 L -40 3 Z',dk); LX(mid,'M 10 -14 L 10 -2');
  g.hatchHole=_hide116(el(mid,'g'),hatchOut); F(g.hatchHole, rrectD(2,10,64,4.6,2.3),'var(--night4)');
  const nose=part();
  if(!wreck){ P(nose,'M 60 -14 L 118 -12 L 118 12 L 60 14 Z',body); F(nose,'M 60 -2 L 116 -1 L 116 3 L 60 3 Z',dk); P(nose, ellD(118,0,3.4,12),'var(--ironXD)','d'); }
  else { P(nose,'M 60 -14 L 70 -14 L 76 -8 L 70 -3 L 80 2 L 72 8 L 76 14 L 60 14 Z',body); F(nose,'M 60 -2 L 70 -2.4 L 72 2 L 60 3 Z',dk); }
  Lm(nose, wreck?'M 60 -2.6 L 68 -2.6':'M 112 -2.4 L 60 -2.6'); Lm(mid,'M 60 -2.6 L -40 -2.4'); Lm(tail,'M -40 -2.4 L -132 -1.4');
  HI(nose, wreck?'M 62 -11 L 70 -11':'M 64 -11 L 114 -10'); HI(mid,'M -38 -11 L 60 -11'); HI(tail,'M -42 -11 L -110 -11 Q -124 -10.4 -132 -8');
  g.spike=el(nose,'g'); if(!wreck){ P(g.spike, polyD([[112,-9],[150,0],[112,9]]),cone); Lm(g.spike,'M 120 -5 L 144 -1.2'); }
  if(burnt){ soot(nose, ellD(wreck?68:96,4,wreck?6:14,6)); soot(mid, ellD(30,-6,18,5)+' '+ellD(-20,6,10,4)); soot(tail, ellD(-80,-4,20,6)); if(!wreck) soot(fin, ellD(-110,-24,8,5));
    _Ls(mid,'M -30 -8 Q -10 -10 4 -6 M 20 8 Q 36 6 52 9','var(--mudD)',.7); }
  return g;
}

/* ---- M-21 «мати» з D-21 на пілоні (через aircraft) ---- */
// aircraft({type:'m21', view:'side'|'top'|'front', drone=true, droneFlame, pilot=true}): та сама графіка й розміри, що sr71/a12 (≈ 760, чорний ink, без знаків),
// два ліхтарі тандемом (g.pilots = [передній, задній]), пілон на спині (g.pylon); drone:true — D-21 на пілоні: g.drone — обгортка без transform (відходить окремо:
// T(m.drone, {x: 60, y: -50, rotation: -4, svgOrigin: m.droneAt.join(' ')}, at)), g.d21 — сам дрон (усі його частини: g.d21.flame, g.d21.parts…), g.droneAt — центр осі дрона.
_JET.m21={body:'var(--ink)', dk:'var(--night3)', cone:'var(--ironD)', mk:false};
function _m21(g,b,o,c){
  const drone=o.drone!==false;
  _sr71(g,b,o,{...c, type:'sr71', mk:c.mk});
  const view=c.view, P0=g.parts[0];
  g.pylon=el(b,'g'); g.drone=el(b,'g');
  if(view==='top'){
    P(g.pylon, rrectD(-134,-5,92,10,4),'var(--night3)');
    g.droneAt=[-90,0];
  } else if(view==='front'){
    b.insertBefore(g.pylon,P0); b.insertBefore(g.drone,P0);
    P(g.pylon,'M -4 -96 L -3 -116 L 3 -116 L 4 -96 Z','var(--ink)');
    g.droneAt=[0,-128];
  } else {
    const near=g.parts[4]; b.insertBefore(g.pylon,near); b.insertBefore(g.drone,near);
    P(g.pylon,'M -132 -99 L -120 -115 L -56 -115 L -44 -99 Z','var(--ink)'); _Ls(g.pylon,'M -122 -111 L -58 -111','var(--ironD)',.8);
    g.droneAt=[-90,-129];
  }
  g.d21=null;
  if(drone) g.d21=d21(g.drone, g.droneAt[0], g.droneAt[1], 1, {view, flame:!!o.droneFlame, lw:c.lw/c.s});
  return g;
}

/* ---- JC-130 Hercules (через aircraft) ---- */
// aircraft({type:'c130', view:'side'|'top', gear=true, hook=false, marks='us', tone}): чотиримоторний транспортник 1960-х, сірий ironL, пряме високорозташоване крило,
// задерта корма з рампою, високий кіль; ≈ 700 завдовжки (ніс x 356 … хвіст −362), розмах ≈ 940 (top), кіль до y −300. (0,0) як у решти aircraft (side — земля під серединою,
// gear:false — у польоті, висота та сама; top — центр). g.props — гвинти (side 2, top 4; крутити як у patrolPlane: gsap.set(q, {scaleY: Math.cos(g * 50)})), g.discs — розмиті диски (opacity 0);
// hook:true — JC-130: g.poles — дві довгі жердини з-під рампи, g.hook — трос між кінцями жердин із гаками, g.hookAt — точка гака (туди чіпляється купол / капсула).
// Також g.body · g.gear · g.ramp · g.engines · g.canopy · g.marks.
_JET.c130={body:'var(--ironL)', dk:'var(--ironM)', cone:'var(--ironD)', mk:'us'};
function _c130(g,b,o,c){
  const {view,gear,s,lw,body,dk,mark}=c, hook=!!o.hook, k=lw/s;
  g.props=[]; g.discs=[];
  const prop=(cx,cy,len)=>{ const w=el(b,'g',{transform:`translate(${cx} ${cy})`}); const d=el(w,'g',{},'opacity:0'); g.discs.push(d);
    el(d,'path',{d:ellD(0,0,4,len), class:'n'},'fill:var(--smoke2);opacity:.6');
    const q=el(w,'g'); g.props.push(q); for(const a of [-1,1]) P(q, ellD(0,a*len*.52,3,len*.5),'var(--ironXD)'); P(q, ellD(2,0,6,7),'var(--ironD)','d'); return q; };
  g.marks=el(b,'g'); g.canopy=el(b,'g');
  if(view==='top'){
    const sym=a=>polyD([...a, ...a.slice().reverse().map(([px,py])=>[px,-py])]);
    g.poles=_hide116(el(b,'g'),hook); g.hook=_hide116(el(b,'g'),hook); g.hookAt=[-488,0];
    for(const kk of [-1,1]) limb(g.poles,`M -296 ${kk*24} L -470 ${kk*66}`,'var(--ironD)',3);
    _Ls(g.hook,'M -470 -66 Q -500 0 -470 66','var(--line)',.8);
    for(const yy of [-30,0,30]) Ld(g.hook,`M ${_f116(-484-(yy?-6:0))} ${yy} l -8 -3 m 8 3 l -8 3`);
    for(const kk of [-1,1]) P(b, polyD([[-262,kk*40],[-300,kk*176],[-336,kk*176],[-350,kk*28]]),body);
    for(const kk of [-1,1]){ P(b, polyD([[64,kk*48],[52,kk*470],[-14,kk*474],[-40,kk*48]]),body); Ld(b,`M 14 ${kk*60} L 14 ${kk*460} M -30 ${kk*120} L -12 ${kk*120} L -12 ${kk*320}`); }
    g.engines=el(b,'g');
    for(const ey of [-250,-130,130,250]){ P(g.engines, rrectD(26,ey-14,120,28,12),body); F(g.engines, rrectD(30,ey-4,110,8,4),dk); P(g.engines, rrectD(140,ey-11,10,22,4),'var(--ironD)','d'); }
    g.body=el(b,'g');
    P(g.body, sym([[356,0],[350,-26],[322,-44],[290,-50],[-200,-50],[-280,-40],[-340,-14],[-348,0]]),body);
    P(g.body, rrectD(-336,-4,140,8,4),dk); Ld(g.body,'M 290 0 L -200 0');
    P(g.canopy, sym([[340,0],[336,-14],[318,-24],[304,-24],[304,0]]),'var(--glass)'); Lm(g.canopy,'M 322 -18 L 322 18');
    for(const ey of [-250,-130,130,250]) prop(156,ey,48);
    if(c.mk) for(const kk of [-1,1]) mark(4,kk*330,16);
    g.gear=el(b,'g'); g.ramp=el(b,'g');
    return g;
  }
  // side
  if(gear) F(b, ellD(0,0,330,7),'var(--landDk)');
  g.poles=_hide116(el(b,'g'),hook); g.hook=_hide116(el(b,'g'),hook); g.hookAt=[-438,56];
  limb(g.poles,'M -216 -70 L -426 26','var(--ironM)',3); limb(g.poles,'M -222 -64 L -440 22','var(--ironD)',3);
  _Ls(g.hook,'M -440 22 Q -446 44 -438 56','var(--line)',.8);
  P(g.hook,'M -438 56 q -10 0 -10 10 q 0 7 6 7 M -438 56 q 10 0 10 10 q 0 7 -6 7','none','d');
  // дальній гвинт і гондола за фюзеляжем
  P(b, rrectD(54,-152,110,26,12),dk); prop(176,-142,48);
  P(b,'M -180 -142 L -262 -292 Q -270 -302 -288 -302 L -310 -300 L -322 -136 Z',body); Ld(b,'M -296 -292 L -306 -146'); _Ls(b,'M -194 -146 L -268 -286','var(--white)',.8);
  P(b,'M -262 -140 L -344 -144 L -364 -138 L -340 -131 L -266 -132 Z',dk);
  g.gear=_hide116(el(b,'g'),gear);
  for(const cx of [-6,46]){ P(g.gear, rectD(cx-2,-44,4,22),'var(--ironD)','d'); P(g.gear, circleD(cx,-13,13),'var(--glass)'); P(g.gear, circleD(cx,-13,5),'var(--hM)','d'); }
  P(g.gear, rectD(278,-44,4,30),'var(--ironD)','d'); P(g.gear, circleD(280,-11,11),'var(--glass)'); P(g.gear, circleD(280,-11,4.2),'var(--hM)','d');
  g.body=el(b,'g');
  const hull='M 290 -38 Q 332 -42 348 -72 Q 358 -98 344 -118 Q 326 -140 290 -142 L -250 -142 Q -300 -138 -340 -130 L -344 -122 Q -300 -112 -250 -98 L -90 -38 Z';
  P(g.body,hull,body); F(g.body,'M 288 -40 Q 330 -44 345 -70 L 346 -66 Q 334 -40 290 -38 L -90 -38 L -96 -40 Z',dk); P(g.body,hull,'none');
  g.ramp=el(g.body,'g'); P(g.ramp,'M -96 -42 L -250 -100 L -300 -112 L -282 -104 L -110 -40 Z',dk,'d'); Ld(g.ramp,'M -150 -62 L -154 -112');
  P(g.body,'M 344 -96 Q 360 -92 358 -76 Q 352 -64 342 -70 Q 348 -84 344 -96 Z','var(--ironD)','d');
  P(g.canopy,'M 298 -136 Q 318 -134 334 -120 L 314 -116 L 296 -120 Z','var(--glass)'); Lm(g.canopy,'M 314 -132 L 312 -118');
  F(g.body, [180,140,100,-20,-60].map(cx=>circleD(cx,-110,4.6)).join(' '),'var(--glass)');
  Ld(g.body,'M 232 -134 L 232 -60 M 260 -134 L 260 -60 M 232 -134 L 260 -134 M 260 -140 L -240 -140 M 120 -142 L 120 -38 M -40 -142 L -40 -60');
  P(g.body,'M -60 -40 Q -48 -68 -16 -70 L 70 -70 Q 98 -68 108 -40 Z',body); Ld(g.body,'M -30 -66 L 90 -66');
  P(g.body,'M 76 -146 Q 62 -158 30 -158 L -48 -154 L -50 -144 L 60 -142 Z',dk);
  g.engines=el(b,'g');
  P(g.engines,'M 166 -138 Q 168 -126 158 -122 L 60 -124 Q 40 -126 30 -134 Q 40 -150 60 -152 L 158 -154 Q 168 -150 166 -138 Z',body);
  F(g.engines, rrectD(70,-142,80,6,3),dk); Ld(g.engines,'M 110 -152 L 110 -124');
  prop(170,-138,48);
  if(c.mk){ mark(-120,-104,12); }
  return g;
}

/* ---- капсула-«люк» D-21 ---- */
// hatchPod(p,x,y,s,{open, xray, chute, wet, float, tones}) — округлий циліндр ironL збоку, (0,0) — центр капсули, ≈ 160 × 64 (з куполом ≈ 250 × 340, верх купола y −274).
// g.bob — капсула з вікном (гойдати на воді: T(hp.bob, {y: 6, rotation: 3, svgOrigin: '0 0', duration: 1.2, yoyo: true, repeat: 5}, at));
// g.window — вікно-розріз (еліпс 92 × 34, центр g.windowAt): темна порожнина з трьома гніздами (g.slots; центри g.slotAt[i]) і g.content — порожня група, обрізана по вікну:
// туди сцена ставить photoCamera / filmReel / chip (mid-координати не потрібні: photoCamera(hp.content, hp.slotAt[0][0], hp.slotAt[0][1], .3)).
// Вікно сховане (opacity 0), доки не open / xray; «рентген» з нуля: gsap.set(hp.window, {opacity: 1, scale: 0, svgOrigin: hp.windowAt}) і T(hp.window, {scale: 1}, at).
// g.lid — кришка вікна (петля g.lidAt; open:true — відчинена). g.chute — вантажний купол (той самий, що в parachute, без фігурки): g.canopy, g.lines; точка строп g.chuteAt;
// скласти купол: T(hp.canopy, {scaleY: .2, svgOrigin: hp.chuteAt}, at). wet:true — мокра (g.drips — краплі, падати по одній); float:true — на воді: g.water — смуга води спереду
// (не гойдається разом із g.bob). g.splash — сплеск (opacity 0). g.lugAt — вушко на верху капсули.
function hatchPod(parent,x,y,s,o={}){
  const {open=false, xray=false, chute=false, wet=false, float=false, tones=['var(--white)','var(--paper)'], lw=LWc} = o, f=_f116;
  const g=G(parent,x,y,s,{},lw); g.lugAt=[0,-38]; g.chuteAt='0 -44'; g.windowAt='0 2'; g.lidAt='-46 2';
  g.slotAt=[[-26,4],[0,4],[26,4]];
  // купол
  g.chute=_hide116(el(g,'g'),chute);
  { const wrap=el(g.chute,'g',{transform:'translate(0 -44)'}); g.lines=el(wrap,'g'); g.canopy=el(wrap,'g');
    const A=-230, xs=[-112,-67,-22,22,67,112], sk=xs.map(xx=>[xx, f(-130-8*(1-(xx/112)**2))]);
    Ld(g.lines, sk.map(([xx,yy])=>`M 0 0 L ${xx} ${yy}`).join(' '));
    const ctrl=([xx,yy])=>[f(xx*1.08), f(A+(yy-A)*.08)];
    for(let i=0;i<5;i++){ const a=sk[i], b2=sk[i+1], ca=ctrl(a), cb=ctrl(b2), mx=(a[0]+b2[0])/2, my=Math.max(a[1],b2[1])+12;
      P(g.canopy,`M 0 ${A} Q ${ca[0]} ${ca[1]} ${a[0]} ${a[1]} Q ${mx} ${my} ${b2[0]} ${b2[1]} Q ${cb[0]} ${cb[1]} 0 ${A} Z`, tones[i%tones.length]); }
    P(g.canopy, ellD(0,A+3,9,3.4),'var(--hL)','d'); }
  g.bob=el(g,'g');
  limb(g.bob,'M 0 -30 L 0 -40','var(--ironD)',2.6); P(g.bob, circleD(0,-41,4.6),'var(--ironM)','d');
  const SH='M -50 -32 L 50 -32 Q 80 -32 80 0 Q 80 32 50 32 L -50 32 Q -80 32 -80 0 Q -80 -32 -50 -32 Z';
  P(g.bob,SH,'var(--ironL)'); F(g.bob,'M -76 14 Q -66 30 -50 30 L 50 30 Q 66 30 76 14 L 70 12 Q 60 24 50 24 L -50 24 Q -60 24 -70 12 Z','var(--ironM)');
  Lm(g.bob,'M -56 -24 L 40 -24'); P(g.bob,SH,'none');
  Ld(g.bob,'M -60 -31 L -60 31 M 60 -31 L 60 31');
  F(g.bob, [[-70,-12],[-70,12],[70,-12],[70,12]].map(([bx,by])=>circleD(bx,by,2.2)).join(' '),'var(--ironD)');
  // вікно-розріз: порожнина, гнізда, вміст (обрізаний по вікну)
  g.window=_hide116(el(g.bob,'g'),open||xray);
  P(g.window, ellD(0,2,50,21),'var(--glass)'); F(g.window, ellD(0,2,46,17),'var(--night4)');
  g.slots=el(g.window,'g');
  for(const [sx,sy] of g.slotAt){ P(g.slots,`M ${sx-10} ${sy-8} L ${sx-10} ${sy+8} Q ${sx} ${sy+12} ${sx+10} ${sy+8} L ${sx+10} ${sy-8}`,'var(--night2)','d'); }
  { const cid='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id:cid}),'path',{d:ellD(0,2,46,17)}); g.content=el(el(g.window,'g',{'clip-path':`url(#${cid})`}),'g'); }
  P(g.window, ellD(0,2,46,17),'none','d');
  // кришка
  g.lid=el(g.bob,'g'); P(g.lid, ellD(0,2,48,19),'var(--ironM)'); P(g.lid, ellD(0,2,40,13),'var(--ironM)','d');
  F(g.lid, [-36,-12,12,36].map(bx=>circleD(bx,2,2)).join(' '),'var(--ironD)'); Lm(g.lid,'M -30 -10 Q -10 -14 12 -13');
  if(open) g.lid.setAttribute('transform','rotate(-115 -46 2)');
  if(xray && !open) g.lid.setAttribute('style','opacity:0');
  // мокра: краплі
  g.drips=_hide116(el(g,'g'),wet);
  g.drops=[[-62,40],[-24,42],[18,41],[56,40],[-44,52],[36,54]].map(([dx,dy],i)=>{ const q=el(g.drips,'g'); P(q,_drop(dx,dy,i<4?1.2:1),'var(--waterLt)','d'); return q; });
  if(wet) Lm(g.bob,'M -40 -18 Q -20 -22 0 -20 M 24 -21 L 44 -20');
  // на воді: смуга спереду
  g.water=_hide116(el(g,'g'),float);
  F(g.water,'M -130 12 Q -110 4 -90 12 Q -70 20 -50 12 Q -30 4 -10 12 Q 10 20 30 12 Q 50 4 70 12 Q 90 20 110 12 Q 120 8 130 10 L 130 60 L -130 60 Z','var(--water)'); P(g.water,'M -130 12 Q -110 4 -90 12 Q -70 20 -50 12 Q -30 4 -10 12 Q 10 20 30 12 Q 50 4 70 12 Q 90 20 110 12 Q 120 8 130 10','none');
  Lm(g.water,'M -100 26 Q -84 22 -68 26 M 20 28 Q 36 24 52 28 M -30 40 Q -16 36 -2 40');
  // сплеск
  g.splash=el(g,'g',{},'opacity:0');
  P(g.splash,'M -90 20 Q -100 -20 -76 -40 Q -78 -6 -62 14 Q -60 -30 -40 -54 Q -42 -12 -24 12 L 24 12 Q 42 -12 40 -54 Q 60 -30 62 14 Q 78 -6 76 -40 Q 100 -20 90 20 Z','var(--white)');
  F(g.splash, [[-108,-48,5],[-60,-74,4],[0,-64,5],[58,-78,4],[104,-52,5],[-30,-90,3],[30,-94,3]].map(([dx,dy,r])=>circleD(dx,dy,r)).join(' '),'var(--white)');
  P(g.splash, ellD(0,20,120,12),'none','d');
  return g;
}

/* ---- мапа Китаю ---- */
// chinaMap(p,x,y,s,{w=480, h=256, ussr=true, labels=false, sea, land, china, ussrTone}) — Китай із південним Сибіром, Монголією, Кореєю, Японією й узбережжям у рамці w × h
// (типово 480 × 256 — рівно в mapSheet 560×316 при s = 1), (0,0) — центр рамки (104° с. д., 36° пн. ш.), усе за рамкою обрізано (як caribbeanMap).
// Масштаб — min(w/68, h/37) пікселів на градус (ширша рамка показує більше, а не розтягує). Кольори: sea (white), land (land), china (sun), ussr (blush; ussr:false — як суходіл).
// Групи: g.land (суходіл довкола), g.ussr, g.china (з Хайнанем), g.labels (labels:true — CHINA, USSR, MONGOLIA, PACIFIC Golos Text; інакше порожня).
// g.xy(lon, lat) → [x,y]; g.pt: lopnur (полігон Лобнор), beijing, yunnan, siberia (південь Сибіру — Тува), hainan, pacific (океан на схід від Тайваню).
// Маршрут — на тих самих (x, y, s): mapRoute(m.content, 0, 0, 1, {d: `M ${c.pt.lopnur} Q … ${c.pt.pacific}`}).
function chinaMap(parent,x,y,s,o={}){
  const {w=480, h=256, ussr=true, labels=false, sea='var(--white)', land='var(--land)', china='var(--sun)', lw=2.4} = o, ussrTone=o.ussrTone||'var(--blush)';
  const g=G(parent,x,y,s,{},lw), K=_f116(Math.min(w/68,h/37)), lon0=104, lat0=36;
  const xy=(lon,lat)=>[_f116((lon-lon0)*K), _f116((lat0-lat)*K)]; g.xy=xy;
  const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'rect',{x:-w/2, y:-h/2, width:w, height:h});
  const mx=w/2+14, my=h/2+14, xyc=(lon,lat)=>{ const [px,py]=xy(lon,lat); return [Math.max(-mx,Math.min(mx,px)), Math.max(-my,Math.min(my,py))]; };
  const L=pts=>_geoD(pts.map(([a,b2])=>xyc(a,b2)));
  const CN=[[121.5,53.3],[125.5,53.0],[127.5,50.0],[130.5,48.9],[133.0,48.4],[134.7,48.3],[134.0,47.0],[133.1,45.1],[131.2,44.9],[131.0,43.5],[130.5,42.6],[129.5,42.4],[128.1,41.4],
    [126.6,41.7],[124.4,40.0],[122.2,40.4],[121.0,40.8],[119.5,39.9],[118.0,39.2],[117.7,38.4],[118.9,37.4],[120.7,37.8],[122.5,37.0],[120.3,35.9],[119.2,34.8],[120.5,33.0],
    [121.9,31.7],[121.6,30.8],[122.1,29.9],[121.4,28.3],[120.2,26.6],[119.5,25.4],[118.0,24.4],[116.5,23.0],[114.3,22.4],[113.5,22.2],[111.5,21.5],[110.3,21.0],[109.7,21.5],[108.5,21.6],
    [106.7,22.0],[105.8,22.9],[104.4,22.8],[103.0,22.5],[102.1,22.4],[101.6,21.2],[100.4,21.5],[99.3,22.1],[99.5,22.9],[98.7,24.1],[97.7,24.0],[97.6,25.0],[98.7,26.0],[98.7,27.5],
    [97.3,28.2],[96.0,29.4],[94.6,29.2],[92.5,27.8],[91.6,27.9],[89.9,28.3],[88.8,27.9],[88.1,27.9],[86.0,28.0],[84.2,28.8],[82.3,30.1],[81.1,30.2],[79.4,31.0],[78.8,32.5],[79.5,33.0],
    [78.3,34.4],[78.0,35.5],[76.0,35.9],[75.0,37.0],[74.5,38.5],[73.6,39.5],[73.9,40.5],[75.6,40.6],[76.9,41.0],[78.5,41.6],[80.2,42.1],[80.8,43.2],[80.1,44.8],[82.5,45.3],[83.0,47.2],
    [85.5,47.1],[85.8,48.4],[87.3,49.1],[88.0,48.6],[90.0,47.9],[91.0,46.6],[90.7,45.5],[93.5,45.0],[95.3,44.3],[96.4,42.7],[100.0,42.6],[101.8,42.5],[104.9,41.6],[107.0,42.0],
    [110.4,42.8],[111.9,43.7],[111.6,45.1],[113.6,44.7],[116.0,45.7],[117.4,46.6],[119.7,46.7],[118.4,47.9],[117.4,47.7],[115.6,47.9],[116.7,49.8],[117.8,49.5],[119.3,50.2],[120.1,51.7]];
  const HAINAN=[[108.6,19.2],[109.3,20.0],[110.4,20.1],[111.0,19.6],[110.5,18.7],[109.6,18.2],[108.7,18.5]];
  const ASIA=[[141,52],[140.4,48.4],[137.5,45.2],[135.2,43.4],[133.1,42.8],[131.9,43.1],[130.6,42.3],[129.7,41.0],[128.3,40.1],[127.5,39.5],[128.4,38.6],[129.4,36.0],[129.2,35.1],
    [128.0,34.9],[126.5,34.4],[126.4,35.5],[126.7,37.0],[126.0,37.7],[125.2,38.6],[125.0,39.6],[124.4,40.0],[122.2,40.4],[121.0,40.8],[119.5,39.9],[118.0,39.2],[117.7,38.4],[118.9,37.4],
    [120.7,37.8],[122.5,37.0],[120.3,35.9],[119.2,34.8],[120.5,33.0],[121.9,31.7],[121.6,30.8],[122.1,29.9],[121.4,28.3],[120.2,26.6],[119.5,25.4],[118.0,24.4],[116.5,23.0],[114.3,22.4],
    [113.5,22.2],[111.5,21.5],[110.3,21.0],[109.7,21.5],[108.5,21.6],[107.5,21.0],[106.6,20.3],[105.7,19.0],[106.5,17.5],[107.2,16.2],[108.8,15.0],[109.3,12],[98.6,12],[97.7,16.5],
    [96.2,16.8],[94.5,16.0],[94.3,18.5],[92.4,20.7],[91.8,22.4],[90.5,22.0],[88.6,21.6],[86.9,20.8],[85.2,19.5],[84,18.2],[82.3,17],[80.3,15.5],[80,12],[60,12],[60,62],[150,62],[150,52]];
  const USSR=[[60,36],[66,37.3],[70,37],[73.6,39.5],[73.9,40.5],[75.6,40.6],[76.9,41.0],[78.5,41.6],[80.2,42.1],[80.8,43.2],[80.1,44.8],[82.5,45.3],[83.0,47.2],[85.5,47.1],[85.8,48.4],
    [87.3,49.1],[89.7,49.9],[91.9,50.7],[94.3,50.5],[98.3,52.0],[99.9,51.7],[102.1,51.3],[102.3,50.4],[104.0,50.3],[106.7,50.3],[108.6,49.3],[110.7,49.1],[112.9,49.6],[114.4,50.2],[116.7,49.8],
    [117.8,49.5],[119.3,50.2],[120.1,51.7],[121.5,53.3],[125.5,53.0],[127.5,50.0],[130.5,48.9],[133.0,48.4],[134.7,48.3],[134.0,47.0],[133.1,45.1],[131.2,44.9],[131.0,43.5],[130.6,42.4],
    [131.9,43.1],[133.1,42.8],[135.2,43.4],[137.5,45.2],[140.4,48.4],[141,52],[150,52],[150,62],[50,62],[50,36]];
  const JAPAN=[[[130.9,34.0],[132.5,35.4],[135.2,35.7],[136.8,37.2],[138.5,37.9],[139.8,39.9],[140.0,41.3],[141.5,41.3],[141.9,39.0],[140.9,36.9],[140.8,35.7],[139.8,35.0],[138.8,34.6],
      [136.9,34.3],[135.1,33.8],[133,34.0],[131.0,33.9]], [[129.7,33.5],[131.0,33.9],[131.7,32.6],[131.0,31.3],[130.2,31.3],[129.8,32.7]], [[132.5,33.2],[134.7,34.2],[134.2,33.3],[133.0,32.8]],
    [[140.0,41.5],[139.9,42.6],[141.3,43.2],[141.6,45.4],[143,44.3],[145.5,43.3],[143.3,42],[141.2,42.3]]];
  const ISL=[[[121.0,25.1],[121.9,25.0],[121.5,23.5],[120.9,22.0],[120.2,22.8],[120.1,23.8]], [[120.6,18.5],[122.2,18.5],[122.4,16],[120.3,16]]];
  const view=el(g,'g',{'clip-path':`url(#${id})`});
  F(view, rectD(-w/2-4,-h/2-4,w+8,h+8), sea);
  g.land=el(view,'g'); P(g.land, L(ASIA)+' '+JAPAN.map(L).join(' ')+' '+ISL.map(L).join(' '), land);
  g.ussr=el(view,'g'); P(g.ussr, L(USSR), ussr?ussrTone:land);
  g.china=el(view,'g'); P(g.china, L(CN)+' '+L(HAINAN), china);
  Ld(view,`M ${xy(126,28).join(' ')} q 5 -4 10 0 q 5 -4 10 0 M ${xy(131,24).join(' ')} q 5 -4 10 0 M ${xy(114,18.6).join(' ')} q 5 -4 10 0 M ${xy(89,19).join(' ')} q 5 -4 10 0`);
  g.pt={lopnur:xy(89.5,40.8), beijing:xy(116.4,39.9), yunnan:xy(101.5,25.0), siberia:xy(95.0,51.8), hainan:xy(109.8,19.2), pacific:xy(128.5,22.5)};
  g.labels=el(view,'g');
  if(labels){ const lab=(lon,lat,t,sz)=>{ const [lx,ly]=xy(lon,lat); TX(g.labels,lx,ly,t,sz,{font:'Golos Text',weight:500,fill:'var(--hXD)',ls:2}); };
    lab(102,34,'CHINA',18); if(ussr) lab(84,54,'USSR',16); lab(103,46.4,'MONGOLIA',11); lab(129.6,26.2,'PACIFIC',12); }
  P(g, rectD(-w/2,-h/2,w,h),'none','d');
  return g;
}

/* ---- вівця ---- */
// sheep(p,x,y,s,{flip, walk, look=0, tone}) — вівця збоку, ніс праворуч, (0,0) — земля під серединою, ≈ 84 × 60 (під trooper s 1 — по коліно-пояс).
// Кудлате тіло tone (white) з одним контуром, темна морда й ноги hXD. walk:true — ноги ходять у libLive(g) (як ox: класи oxLegA / oxLegB).
// g.body · g.head (щипати траву: T(sh.head, {rotation: 30, svgOrigin: sh.headAt, duration: .6, yoyo: true, repeat: 3}, at)) · g.legs · g.eye. 2–3 у кадрі — різні flip і s .9–1.1.
function sheep(parent,x,y,s,o={}){
  const {flip=false, walk=false, look=0, tone='var(--white)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g; g.headAt='24 -36';
  F(b, ellD(0,0,36,4),'var(--landDk)');
  g.legs=el(b,'g');
  const leg=(lx,cls,tone2)=>{ const q=walk?el(g.legs,'g',{class:cls,'data-lx':lx}):el(g.legs,'g'); limb(q,`M ${lx} -22 L ${lx} -3`,tone2,4.4); P(q, rrectD(lx-3.6,-4.5,7.2,4.5,1.5),'var(--shoe)','d'); return q; };
  leg(-14,'oxLegB','var(--hD)'); leg(20,'oxLegA','var(--hD)'); leg(-22,'oxLegA','var(--hXD)'); leg(12,'oxLegB','var(--hXD)');
  g.body=el(b,'g');
  blob(g.body,[[-30,-36,7],[-20,-44,11],[-4,-48,12],[12,-46,11],[24,-38,9],[-24,-28,10],[-8,-26,12],[10,-27,11],[22,-30,8],[0,-36,16]],tone);
  Ld(g.body,'M -16 -38 q 3 -4 7 0 M 2 -42 q 3 -4 7 0 M -4 -30 q 3 -4 7 0 M 12 -34 q 3 -4 7 0');
  g.head=el(b,'g');
  P(g.head,'M 22 -42 Q 26 -54 36 -52 Q 46 -50 46 -38 Q 46 -28 40 -26 Q 32 -26 28 -32 Q 22 -36 22 -42 Z','var(--hXD)');
  P(g.head,'M 28 -48 Q 20 -50 16 -44 Q 22 -42 28 -44 Z','var(--hD)');
  blob(g.head,[[30,-52,5],[36,-54,4.5]],tone);
  g.eye=el(g.head,'g'); P(g.eye, circleD(37,-43,3),'var(--white)','d'); F(g.eye, circleD(37.6+look,-43,1.5),'var(--ink)');
  F(g.head, circleD(44,-32,1.2),'var(--ink)');
  blob(b,[[-34,-38,4.5]],tone);
  return g;
}

/* ---- ПВРД у розрізі ---- */
// ramjetCut(p,x,y,s,{flame=false, air=false, flip}) — прямоточний двигун D-21 у розрізі збоку, ВХІД ПРАВОРУЧ (як ніс d21; flip:true — вхід ліворуч), (0,0) — середина осі;
// ≈ 560 × 132 (обичайка x −272 … 262, конус до 300). Повітря входить, стискається конусом, у камері горить, виходить через сопло.
// g.casing — стінки в розрізі · g.spike — центральний конус · g.holders — стабілізатори полум'я · g.injectors — форсунки пального · g.flame — вогонь у камері й струмінь із сопла
// (opacity 0, доки не flame) · g.air — стрілки повітря (opacity 0, доки не air), g.arrows[i] — кожна окремо (зовнішні — g.arrows[0..3], у дифузорі — [4..7]).
// g.pt — точки для підписів і стрілок: inlet [300, 0], spike [150, 0], diffuser [60, 0], chamber [−80, 0], throat [−210, 0], nozzle [−272, 0], exhaust [−380, 0].
function ramjetCut(parent,x,y,s,o={}){
  const {flame=false, air=false, flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, X=v=>flip?-v:v;
  g.pt={inlet:[X(300),0], spike:[X(150),0], diffuser:[X(60),0], chamber:[X(-80),0], throat:[X(-210),0], nozzle:[X(-272),0], exhaust:[X(-380),0]};
  F(b,`M 262 -47 L 200 -50 L 120 -56 L -140 -56 L -210 -38 L -272 -46 L -272 46 L -210 38 L -140 56 L 120 56 L 200 50 L 262 47 Z`,'var(--night3)');
  g.flame=_hide116(el(b,'g'),flame);
  P(g.flame,'M -10 -40 Q -80 -52 -140 -50 L -206 -34 L -272 -42 Q -340 -40 -440 0 Q -340 40 -272 42 L -206 34 L -140 50 Q -80 52 -10 40 Q -26 0 -10 -40 Z','var(--flame)');
  P(g.flame,'M -16 -24 Q -80 -34 -150 -30 L -206 -20 L -272 -26 Q -320 -22 -380 0 Q -320 22 -272 26 L -206 20 L -150 30 Q -80 34 -16 24 Q -28 0 -16 -24 Z','var(--flameLt)','d');
  for(let i=0;i<3;i++){ const cx=-300-i*40, w=10-i*2, hh=18-i*4; P(g.flame, polyD([[cx-w,0],[cx,-hh],[cx+w,0],[cx,hh]]),'var(--flameCore)','d'); }
  g.spike=el(b,'g');
  limb(g.spike,'M 150 -24 L 160 -55 M 150 24 L 160 55','var(--ironM)',3);
  P(g.spike,'M 300 0 L 160 -26 Q 120 -24 80 0 Q 120 24 160 26 Z','var(--ironL)'); Lm(g.spike,'M 280 -4 L 170 -21'); Ld(g.spike,'M 160 -26 L 160 26');
  g.holders=el(b,'g');
  for(const hy of [-34,-12,12,34]) P(g.holders,`M -34 ${hy-8} L -16 ${hy} L -34 ${hy+8} L -30 ${hy} Z`,'var(--ironL)','d');
  g.injectors=el(b,'g');
  for(const iy of [-44,-22,0,22,44]){ P(g.injectors, rrectD(26,iy-3,14,6,3),'var(--ironM)','d'); }
  limb(g.injectors,'M 33 -44 L 33 44','var(--ironD)',1.6);
  g.casing=el(b,'g');
  for(const k of [-1,1]){
    P(g.casing,`M 266 ${k*47} L 250 ${k*66} L -276 ${k*66} L -276 ${k*46} L -210 ${k*38} L -140 ${k*56} L 120 ${k*56} L 200 ${k*50} Z`,'var(--ironL)');
    F(g.casing,`M 240 ${k*62} L -272 ${k*62} L -272 ${k*58} L 236 ${k*58} Z`,'var(--ironM)');
    let hd=''; for(let hx=-250; hx<=220; hx+=24) hd+=`M ${hx} ${k*66} L ${hx+12} ${k*(hx>-150&&hx<110?56:58)} `; Ld(g.casing,hd); }
  g.air=_hide116(el(b,'g'),air); g.arrows=[];
  const arrow=(x0,y0,x1,y1)=>{ const q=el(g.air,'g'); g.arrows.push(q); const a=Math.atan2(y1-y0,x1-x0), c=Math.cos(a), sn=Math.sin(a), f=_f116;
    limb(q,`M ${x0} ${y0} L ${f(x1-c*10)} ${f(y1-sn*10)}`,'var(--white)',3.4);
    P(q, polyD([[x1,y1],[x1-c*16-sn*9,y1-sn*16+c*9],[x1-c*16+sn*9,y1-sn*16-c*9]]),'var(--white)'); return q; };
  for(const ay of [-38,-14,14,38]) arrow(440,ay,330,ay*1.05);
  for(const ay of [-46,-34,34,46]) arrow(140,ay*.86,50,ay*.86);
  return g;
}

/* ====================================================================================================
   Kit 1.17.0 (шортс short-15 «F11F Tiger: the jet that shot itself down»; рішення власника — bible short-15, «Потрібно в kit», пункт 1: aircraft f11f).
   Код лише дописано: жодна наявна функція не змінена (у aircraft — тільки рядок-диспетчер, як у 1.6.0 / 1.7.0 / 1.9.0 / 1.16.0).
   Нових кольорів, товщин і шрифтів немає. Снаряд (cannonShell) не додано — сцени складають його з примітивів.
   ==================================================================================================== */
const _f117=v=>Math.round(v*100)/100;

/* ---- Grumman F11F-1 Tiger (через aircraft) ---- */
// aircraft({type:'f11f', view:'side'|'top'|'front', marks='us', number, gear=true, flame, crack, tone='var(--glass)', flip}) — ВМС США 1956: темно-синій glass, тонкий «пляшковий»
// фюзеляж (area rule), бічні забірники за ліхтарем, тонке стрілоподібне крило посередині, стрілоподібний кіль, низький цільноповоротний стабілізатор, одне сопло, краплеподібний ліхтар;
// білі літери NAVY і кокарда (marks 'us'; marks:false — без обох). ≈ 400 завдовжки (ніс x 206 … сопло −200; f86 ≈ 370 на тому самому s), розмах 330 (top, front), кіль до y −174.
// (0,0) як у решти aircraft: side — земля під серединою (вісь фюзеляжу y −78; gear:false — у польоті, висота та сама); top — центр; front — земля під носом.
// Частини: g.pilot — голова в шоломі в ліхтарі (side, top) · g.guns — чотири дула 20-мм гармат під забірниками, g.gunAt — [[x,y]×4] у координатах літака (з урахуванням flip)
// · g.flash — чотири дульні спалахи (opacity 0; кожен окремо — g.flashes[i]) · g.flame — форсаж (opacity 0, доки не flame; front — порожня)
// · g.intake — група за кромкою забірника, обрізана по отвору (side — ближній, top — нижній, front — правий на екрані; у side і top обріз пропускає і все попереду отвору
//   в його смузі, тож снаряд видно, доки він не пірне за кромку); вміст — у координатах літака, без дзеркала навіть із flip; g.intakeAt — центр отвору
// · g.smoke — група на зрізі сопла (дим малювати в ній; g.smokeAt — та точка) · g.canopy · g.gear · g.marks · g.body.
// front: g.cockpit — група в лобовому склі, обрізана по склу ((0,0) — середина низу скла, g.cockpitAt = [0, −98]; пілот від плечей person(t.cockpit, 0, 40, .7, 'pilot', …, LWc / s)),
// g.pilot = g.cockpit · g.windshield (= g.canopy) · g.crack — зіркоподібна тріщина на склі (opacity 0, доки не crack), g.crackAt — центр. У side і top g.cockpit, g.windshield, g.crack — порожні.
_JET.f11f={body:'var(--glass)', dk:'var(--night3)', cone:'var(--night4)', mk:'us'};
function _f11f(g,b,o,c){
  const {view,flip,gear,flame,mk,body,dk,cone,mark,wh}=c, f=_f117, X=v=>flip?-v:v;
  const LX=(p,d)=>_Ls(p,d,'var(--night4)',.6), HI=(p,d)=>_Ls(p,d,'var(--night1)',.8);
  const cnp='var(--smoke)', noz='var(--ironXD)', mouth='var(--night4)', number=o.number;
  g.view=view; g.gunAt=[]; g.flashes=[];
  const word=(p,cx,cy,t,size)=>{ const tg=el(p,'g',{transform:`translate(${cx} ${cy})${flip?' scale(-1 1)':''}`}); TX(tg,0,f(size*.36),String(t),size,{font:'Golos Text',fill:'var(--white)',ls:1}); return tg; };
  const clipIn=d=>{ const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'path',{d}); return el(el(b,'g',{'clip-path':`url(#${id})`}),'g',flip?{transform:'scale(-1 1)'}:{}); };
  const guns=pts=>{ g.gunAt=pts.map(([x,y])=>[X(x),y]); };
  const flashes=(dir,r)=>{ g.flash=el(b,'g',{},'opacity:0');
    for(const [gx,gy] of g.gunAt){ const x0=X(gx), q=el(g.flash,'g'); g.flashes.push(q);
      P(q, polyD(starPts(x0+dir*r*.8,gy,r,r*.38,8)),'var(--flame)'); F(q, polyD(starPts(x0+dir*r*.7,gy,r*.55,r*.22,8)),'var(--flameLt)'); } };
  const empty=()=>{ g.cockpit=el(b,'g'); g.windshield=el(b,'g'); g.crack=el(b,'g',{},'opacity:0'); g.crackAt=[0,0]; };

  if(view==='top'){
    g.flame=_hide116(el(b,'g'),flame); _plume116(g.flame,-194,0,11,150);
    g.smoke=el(b,'g',{transform:'translate(-200 0)'}); g.smokeAt=[X(-200),0];
    g.gear=el(b,'g'); g.body=el(b,'g');
    for(const k of [-1,1]){ P(g.body, polyD([[-128,k*17],[-172,k*66],[-194,k*66],[-178,k*15]]),body); LX(g.body,`M -170 ${k*22} L -186 ${k*60}`); }
    for(const k of [-1,1]){ P(g.body, polyD([[24,k*15],[-84,k*165],[-120,k*165],[-88,k*14]]),body);
      HI(g.body,`M 14 ${k*26} L -80 ${k*156}`); LX(g.body,`M -92 ${k*34} L -112 ${k*150}`); }
    P(g.body, rrectD(-200,-11,20,22,4),noz); Lm(g.body,'M -192 -7 L -192 7');
    g.guns=el(b,'g'); for(const y of [-21.5,-17,15,19.5]) P(g.guns, rrectD(92,y,15,2.5,1.2),mouth,'d');
    guns([[107,-20.2],[107,-15.8],[107,16.2],[107,20.7]]);
    const fus=[[206,0],[198,-4],[182,-9],[158,-13],[110,-15],[40,-16],[-10,-15],[-60,-14],[-100,-17],[-140,-18],[-170,-15],[-184,-12],[-184,0]];
    P(g.body, polyD([...fus, ...fus.slice().reverse().map(([px,py])=>[px,-py])]),body);
    P(g.body, polyD([[206,0],[192,-5],[192,5]]),cone);
    LX(g.body,'M 96 0 L -104 0 M 60 -15 L 60 15 M -60 -14 L -60 14 M -150 -17 L -150 17');
    for(const k of [-1,1]){ P(g.body, polyD([[96,k*14],[96,k*27],[60,k*28.5],[24,k*25],[-12,k*17],[-12,k*14]]),body); HI(g.body,`M 90 ${k*24} L 30 ${k*23}`);
      P(g.body, polyD([[96,k*14.5],[96,k*26.5],[90,k*26],[90,k*15]]),mouth,'d'); }
    g.intake=clipIn('M 90 15 L 90 26 L 96 26.5 L 520 26.5 L 520 14.5 L 96 14.5 Z'); g.intakeAt=[X(93),20.5];
    P(g.body, rrectD(-188,-3,80,6,3),dk);
    g.canopy=el(b,'g'); P(g.canopy, ellD(126,0,26,9.5),cnp);
    g.pilot=el(g.canopy,'g'); P(g.pilot, circleD(122,0,6.5),'var(--white)','d'); F(g.pilot,'M 124 -4.6 A 6.5 6.5 0 0 1 124 4.6 Q 127 0 124 -4.6 Z','var(--glass)');
    F(g.canopy,'M 132 -6 L 146 -4.4 L 148 -1.4 L 134 -2.8 Z','var(--hL)');
    g.marks=el(b,'g'); if(mk) for(const k of [-1,1]) mark(-68,k*100,12);
    flashes(1,9); empty();
    return g;
  }
  if(view==='front'){
    if(gear) F(b, ellD(0,0,150,6),'var(--landDk)');
    g.flame=el(b,'g'); g.smoke=el(b,'g',{transform:'translate(0 -78)'}); g.smokeAt=[0,-78];
    g.gear=el(b,'g');
    if(gear){ P(g.gear, rectD(-2,-56,4,36),dk,'d'); P(g.gear, rrectD(-4,-22,8,22,3.5),'var(--glass)');
      for(const k of [-1,1]){ P(g.gear, rectD(k*44-2,-60,4,36),dk,'d'); Ld(g.gear,`M ${k*44} -50 L ${k*22} -62`); P(g.gear, rrectD(k*44-5,-26,10,26,4),'var(--glass)'); } }
    g.body=el(b,'g');
    P(g.body,'M -72 -69 L -18 -71 L 18 -71 L 72 -69 L 72 -65.5 L 18 -65 L -18 -65 L -72 -65.5 Z',dk);
    P(g.body,'M -3.5 -100 L -2 -174 L 2 -174 L 3.5 -100 Z',body);
    for(const k of [-1,1]){ P(g.body,`M ${k*20} -83 L ${k*165} -80.5 L ${k*165} -77 L ${k*20} -73 Z`,body); HI(g.body,`M ${k*28} -81 L ${k*150} -79.5`); }
    P(g.body, circleD(0,-78,24),body); HI(g.body,'M -16 -95 Q 0 -102 16 -95'); LX(g.body,'M -22 -70 Q 0 -60 22 -70');
    for(const k of [-1,1]){ P(g.body, ellD(k*31,-84,11,14),body); HI(g.body,`M ${k*31-8} -93 Q ${k*31} -98 ${k*31+8} -93`);
      P(g.body, ellD(k*31,-84,7.5,10.5),mouth,'d'); }
    g.intake=clipIn(ellD(31,-84,7.5,10.5)); g.intakeAt=[X(31),-84];
    P(b, ellD(31,-84,7.5,10.5),'none','d');
    g.guns=el(b,'g'); for(const gx of [-35,-27,27,35]){ P(g.guns, circleD(gx,-61,2.8),mouth,'d'); }
    guns([[-35,-61],[-27,-61],[27,-61],[35,-61]]);
    P(b, circleD(0,-78,7),cone); F(b, circleD(-2,-80.5,1.8),'var(--night1)');
    const GL='M -18 -98 Q -19 -120 -10 -130 Q 0 -134 10 -130 Q 19 -120 18 -98 Z';
    g.windshield=g.canopy=el(b,'g'); P(g.windshield,GL,cnp);
    { const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'path',{d:GL});
      const cw=el(g.windshield,'g',{'clip-path':`url(#${id})`}); g.cockpit=el(cw,'g',{transform:`translate(0 -98)${flip?' scale(-1 1)':''}`}); g.cockpitAt=[0,-98];
      F(el(g.windshield,'g',{'clip-path':`url(#${id})`}),'M -15 -104 L -8 -126 L -3 -127 L -11 -103 Z','var(--hL)');
      g.crack=el(el(g.windshield,'g',{'clip-path':`url(#${id})`}),'g',{},o.crack?'':'opacity:0'); }
    g.pilot=g.cockpit;
    { const cx=5, cy=-117; g.crackAt=[X(cx),cy]; let d='';
      const A=[-84,-34,8,52,104,150,206,252], L=[15,13,17,12,16,12,15,13];
      A.forEach((a,i)=>{ const r=a*Math.PI/180, r2=r+(i%2?.22:-.22), x1=cx+Math.cos(r)*L[i]*.5, y1=cy+Math.sin(r)*L[i]*.5;
        d+=`M ${f(cx+Math.cos(r)*2.4)} ${f(cy+Math.sin(r)*2.4)} L ${f(x1)} ${f(y1)} L ${f(x1+Math.cos(r2)*L[i]*.6)} ${f(y1+Math.sin(r2)*L[i]*.6)} `; });
      const ring=[...Array(10)].map((_,i)=>{ const a=i*Math.PI/5, q=i%2?4.2:5.6; return [cx+Math.cos(a)*q, cy+Math.sin(a)*q]; });
      _Ls(g.crack,d,'var(--line)',.9); _Ls(g.crack,polyD(ring),'var(--line)',.8); _Ls(g.crack,d,'var(--white)',.45); _Ls(g.crack,polyD(ring),'var(--white)',.4); F(g.crack, circleD(cx,cy,1.6),'var(--white)'); }
    Ld(g.windshield,'M -13 -99 L -8 -128 M 13 -99 L 8 -128'); P(g.windshield,GL,'none');
    g.marks=el(b,'g');
    flashes(0,8);
    return g;
  }
  // side
  if(gear) F(b, ellD(0,0,192,6),'var(--landDk)');
  g.flame=_hide116(el(b,'g'),flame); _plume116(g.flame,-194,-78,12,150);
  g.smoke=el(b,'g',{transform:'translate(-200 -78)'}); g.smokeAt=[X(-200),-78];
  P(b,'M -140 -70 L -194 -74 L -212 -79 L -190 -80 L -146 -76 Z',dk);                                    // дальній стабілізатор
  g.gear=el(b,'g'); if(gear){ wh(-24,12,-56); wh(142,9,-58); }
  g.body=el(b,'g');
  P(g.body,'M -100 -100 L -150 -174 L -176 -174 L -186 -94 Z',body); HI(g.body,'M -110 -103 L -153 -168'); LX(g.body,'M -166 -171 L -174 -100');   // кіль
  P(g.body, rrectD(-200,-89,20,22,4),noz); Lm(g.body,'M -192 -85 L -192 -71');                            // сопло
  const hull='M 206 -80 Q 190 -91 166 -97 L 120 -101 L -40 -102 Q -120 -101 -172 -94 L -184 -90 L -184 -66 L -150 -60 Q -60 -52 40 -51 L 110 -53 Q 170 -61 206 -80 Z';
  P(g.body,hull,body);
  P(g.body,'M 206 -80 Q 198 -86 186 -89.6 L 188 -70.2 Q 198 -74 206 -80 Z',cone); Ld(g.body,'M 206 -80 L 224 -80.4');   // обтічник і ПВТ
  HI(g.body,'M 164 -95 L 120 -98.6 M 60 -99.6 L -150 -97');
  LX(g.body,'M 150 -97 L 150 -56 M -20 -101 L -22 -52 M -120 -100 L -122 -57 M -152 -96 L -153 -61');
  P(g.body,'M 96 -97 Q 60 -99 20 -95 Q -10 -89 -26 -80 Q -10 -70 20 -66 Q 60 -66 96 -68 Z',body); HI(g.body,'M 88 -94.6 Q 50 -96.4 10 -91');   // обтічник забірника
  P(g.body,'M 34 -78 L -64 -74 L -116 -66 L -88 -64 L 22 -71 Z',body); LX(g.body,'M -58 -73 L -82 -65.6');   // ближнє крило
  P(g.body,'M -136 -68 L -200 -62 L -218 -56 L -192 -55 L -142 -61 Z',body); LX(g.body,'M -186 -61 L -196 -55.6');   // ближній стабілізатор
  if(number!=='' && number!=null) word(g.body,-162,-138,number,18);
  g.guns=el(b,'g'); for(const y of [-66,-63,-60,-57]) P(g.guns, rrectD(96,y,13,2.3,1.1),mouth,'d');
  guns([[109,-64.85],[109,-61.85],[109,-58.85],[109,-55.85]]);
  const MX=96, MY=-82.5, RX=6, RY=14.5;
  P(b, ellD(MX,MY,RX,RY),mouth,'d');
  g.intake=clipIn(`M ${MX} ${MY-RY} A ${RX} ${RY} 0 0 0 ${MX} ${MY+RY} L 520 ${MY+RY} L 520 ${MY-RY} Z`); g.intakeAt=[X(MX),MY];
  P(b, ellD(MX,MY,RX,RY),'none','d'); HI(b,`M ${MX} ${MY-RY+2} A ${RX-1.5} ${RY-2} 0 0 1 ${MX} ${MY+RY-2}`);
  g.canopy=el(b,'g'); const CAN='M 94 -101 Q 104 -128 130 -128 Q 154 -127 166 -97 Z';
  P(g.canopy,CAN,cnp);
  g.pilot=el(g.canopy,'g'); P(g.pilot, rrectD(108,-124,9,26,3),'var(--ironXD)','d'); P(g.pilot, circleD(126,-111,8),'var(--white)','d'); F(g.pilot,'M 123.5 -114 L 133.3 -114 Q 134.4 -110.5 133.3 -107 L 123.5 -107 Q 122.6 -110.5 123.5 -114 Z','var(--glass)');
  Ld(g.canopy,'M 148 -123 L 154 -98'); F(g.canopy,'M 104 -112 L 112 -122 L 119 -123 L 108 -110 Z','var(--hL)');
  g.marks=el(b,'g'); if(mk){ mark(-44,-86,9); if(mk==='us') word(g.marks,-118,-84,'NAVY',14); else mark(-152,-140,9); }
  flashes(1,10); empty();
  return g;
}

/* ====================================================================================================
   Kit 1.18.0 (шортс short-16 «Blue Peacock: the chicken-heated nuke»; дозвіл власника 28.11 — рівно один предмет: chicken).
   Код лише дописано: жодна наявна функція не змінена. Нових кольорів, товщин і шрифтів немає.
   ==================================================================================================== */
const _f118=v=>Math.round(v*100)/100;

/* ---- курка ---- */
// chicken(p,x,y,s,{flip, sketch, look=0, tone='var(--white)', lw}) — курка-несучка збоку, ДЗЬОБ ПРАВОРУЧ (flip — ліворуч), (0,0) — земля між лапами, ≈ 102 × 108 (s 1).
// Кругле тіло tone, голова з гребінцем і борідкою accent, дзьоб і лапи sun / flame, складене крило, хвіст-віничок. sketch:true — креслення: ті самі обриси лініями paper
// (типово товщина 3, як --lw) на заливці night3, деталі теж paper, без тіні — «ескіз на темному аркуші». lw — товщина контуру (типово LWc, у sketch 3).
// Частини (усе в координатах курки без дзеркала; з flip рухи дзеркаляться самі):
//   g.body (центр g.bodyAt — надутися: scale навколо нього; у g.body сидять голова, крило, хвіст і віяло) · g.head — шия з головою (клювати: rotation +30…45 навколо g.neckAt)
//   · g.eye (кліп: scaleY .1 навколо g.eyeAt) · g.wing (змах: rotation +35 навколо плеча g.wingAt — кінчик угору) · g.tail · g.legs · g.comb (гребінець і борідка, у g.head)
//   · g.fan — «павиний» хвіст: 9 пер із «вічками» за спиною (opacity 0; розкрити — gsap.set(h.fan, {scale: 0, svgOrigin: h.fanAt}) у SET і ОДИН твін
//     T(h.fan, {scale: 1, opacity: 1, duration: .3}, at)), g.feathers[i] — кожне перо (крутити навколо g.fanAt).
//   g.pose.look −2…2 — зіниця вперед (+, до дзьоба) / назад (−); 0 — дивиться на глядача. g.setLook(v) — одразу.
function chicken(parent,x,y,s,o={}){
  const {flip=false, sketch=false, look=0, tone='var(--white)'} = o, lw=o.lw||(sketch?3:LWc), f=_f118;
  const g=G(parent,x,y,s,{},lw);
  if(sketch) g.setAttribute('style', g.getAttribute('style')+';--line:var(--paper)');
  const b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, K=c=>sketch?'var(--night3)':c;
  g.bodyAt='-2 -46'; g.neckAt='18 -64'; g.eyeAt='30 -91'; g.wingAt='10 -56'; g.fanAt='-26 -60';
  if(!sketch) F(b, ellD(2,0,30,3.6),'var(--landDk)');
  // лапи
  g.legs=el(b,'g');
  for(const lx of [-8,8]){ const q=el(g.legs,'g');
    limb(q,`M ${lx-2} -30 L ${lx+2} -16 L ${lx} -3`,K('var(--flame)'),3);
    limb(q,`M ${lx-8} 0 L ${lx} -3 L ${lx+11} 0 M ${lx} -3 L ${lx+4} 0.5`,K('var(--flame)'),1.6); }
  g.body=el(b,'g');
  // віяло «павич» — за всім
  g.fan=el(g.body,'g',{style:'opacity:0'}); g.feathers=[];
  for(let i=0;i<9;i++){
    const a=(-170+i*15)*Math.PI/180, L=i===0||i===8?54:(i===1||i===7?60:64), c=Math.cos(a), sn=Math.sin(a);
    const bx=-26, by=-60, tx=bx+c*L, ty=by+sn*L, mx=bx+c*L*.55, my=by+sn*L*.55, nx=-sn*6.5, ny=c*6.5, q=el(g.fan,'g'); g.feathers.push(q);
    P(q,`M ${bx} ${by} Q ${f(mx+nx)} ${f(my+ny)} ${f(tx-c*6)} ${f(ty-sn*6)} Q ${f(mx-nx)} ${f(my-ny)} ${bx} ${by} Z`,K('var(--leafLt)'),'d');
    P(q, ellD(f(tx),f(ty),7,7),K('var(--leaf)'),'d');
    P(q, circleD(f(tx),f(ty),3.6),K('var(--sun)'),'d');
    if(sketch) Ld(q, circleD(f(tx),f(ty),1)); else F(q, circleD(f(tx),f(ty),1.6),'var(--night3)'); }
  // хвіст-віничок
  g.tail=el(g.body,'g');
  P(g.tail,'M -22 -50 Q -44 -52 -52 -70 Q -58 -86 -51 -96 Q -45 -100 -42 -91 Q -41 -102 -32 -102 Q -25 -100 -27 -89 Q -22 -95 -16 -91 Q -11 -86 -14 -76 Q -15 -64 -12 -58 Z',K(tone));
  Ld(g.tail,'M -44 -66 Q -47 -77 -46 -88 M -34 -70 Q -33 -81 -32 -93');
  // шия з головою — за тулубом
  g.head=el(g.body,'g');
  P(g.head,'M 37 -91 L 48 -87 L 37 -83 Z',K('var(--sun)'));
  Ld(g.head,'M 38 -87 L 45 -87');
  g.comb=el(g.head,'g');
  blob(g.comb,[[19,-99,4.5],[25.5,-103,5],[32,-100,4.2]],K('var(--accent)'));
  blob(g.comb,[[37,-78,3.4],[35,-74,2.8]],K('var(--accent)'));
  P(g.head,'M 8 -58 Q 10 -78 14 -88 Q 18 -100 28 -99 Q 38 -98 38 -88 Q 38 -80 34 -75 Q 30 -67 32 -56 Z',K(tone));
  g.eye=el(g.head,'g'); P(g.eye, circleD(30,-91,3.4),sketch?'var(--night3)':'var(--white)','d');
  g.pupil=el(g.eye,'g'); F(g.pupil, circleD(30,-91,1.8),sketch?'var(--paper)':'var(--ink)');
  // тулуб
  P(g.body,'M -28 -62 Q -38 -38 -18 -27 Q 2 -18 20 -28 Q 34 -38 32 -56 Q 31 -66 24 -70 Q 12 -64 -2 -64 Q -16 -66 -28 -62 Z',K(tone));
  Ld(g.body,'M 20 -48 q 3 3 6 0 M 16 -38 q 3 3 6 0 M -24 -34 q 4 2 8 0');
  // крило
  g.wing=el(g.body,'g');
  P(g.wing,'M 12 -58 Q 16 -46 6 -38 Q -8 -32 -26 -40 Q -32 -46 -26 -52 Q -8 -62 12 -58 Z',K(sketch?tone:'var(--hL)'));
  Ld(g.wing,'M -20 -45 Q -8 -42 4 -46 M -16 -40 Q -6 -38 2 -41 M -22 -50 Q -8 -50 6 -52');
  let lk=0; _pose(g,'look',()=>lk,n=>{ lk=Math.max(-2,Math.min(2,+n||0)); g.pupil.setAttribute('transform',`translate(${f(lk*.8)} 0)`); });
  g.setLook=n=>{ g.pose.look=n; return g; };
  g.pose.look=look;
  return g;
}

/* ====================================================================================================
   kit 1.19.0 (відео 10 «Project Azorian»; дозвіл власника — bible 10, «Потрібно в kit», пункти 1–9): Hughes Glomar Explorer, клешня Clementine, submarine type 'golf2'
   (через рядок-диспетчер у submarine), тло глибини deepSea, лайнер «Титанік», баржа HMB-1, FLAG_SU_NAVY (+ рядок у _flagEmblemOf / _flagEmblem), burialBox,
   foldedFlag({stripes}) і courtroom({emblem}) (рядки-диспетчери), телевізор 1970-х tvSet. Нових кольорів, товщин і шрифтів немає; старе малюється піксель у піксель як у 1.18.0.
   ==================================================================================================== */
const _f119=v=>Math.round(v*100)/100;
const FLAG_SU_NAVY = ['var(--white)','var(--white)','var(--white)','var(--white)','var(--white)','var(--glass)'];   // ВМФ СРСР: біле поле, синя смуга внизу (1/6), червоні зірка й серп-молот
// емблема FLAG_SU_NAVY на полотнищі (виклик із _flagEmblem): червона зірка ближче до древка, праворуч від неї серп і молот — у верхній половині
function _flagEmblem119(c,q){
  const {k,x0,y0,dir,ch,w,yo} = q, f=_f119;
  const sx=x0+dir*w*.24, sy=y0+ch*.34+yo(x0+dir*w*.24); P(c, polyD(starPts(f(sx),f(sy),f(ch*.13),f(ch*.055))),'var(--accent)','d');
  const cx=x0+dir*w*.47, cy=y0+ch*.36+yo(cx), r=ch*.11;
  el(c,'path',{d:`M ${f(cx-r*.95)} ${f(cy+r*1.3)} L ${f(cx-r*.4)} ${f(cy+r*.75)} A ${f(r)} ${f(r)} 0 1 0 ${f(cx-r*.25)} ${f(cy-r*1.1)} M ${f(cx+r*.95)} ${f(cy+r*1.3)} L ${f(cx-r*.6)} ${f(cy-r*.35)} M ${f(cx-r)} ${f(cy-r*.25)} L ${f(cx-r*.35)} ${f(cy-r*.9)}`, fill:'none'},
    `stroke:var(--accent);stroke-width:calc(var(--lw) * ${f(Math.max(.6,Math.min(1.1,k*1.6)))});stroke-linecap:round;stroke-linejoin:round`);
}

/* ---- Hughes Glomar Explorer (1973) ---- */
// glomarExplorer(p,x,y,s,{view:'side', cutaway, doors, pipe, crates, flag, name, foam, legs, flip, tone}) — корабель-«гірник» ЦРУ збоку: ніс праворуч, (0,0) ≈ ватерлінія посередині,
// ≈ 914 завдовжки (корма x −452 … ніс 462), палуба y −70, кіль y 46, вишка-дерик до y −452. Див. KIT.md 1.19.0.
function glomarExplorer(parent,x,y,s,o={}){
  const {cutaway=false, doors='closed', pipe=0, crates=0, flag=FLAG_US, name=true, foam=true, legs=0, flip=false, tone='var(--white)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, f=_f119, k=lw/s;
  const IL='var(--ironL)', IM='var(--ironM)', ID='var(--ironD)', hide=(q,on)=>{ if(!on) q.setAttribute('style','opacity:0'); return q; };
  const KEEL=46, DECK=-70, SEC=88; g.view='side'; g.sec=SEC; g.ftPx=_f119(914/619); g.deckY=DECK; g.keelY=KEEL;
  // піна й слід (за корпусом)
  g.foam=hide(el(b,'g'),foam);
  P(g.foam,'M 452 -6 Q 486 -12 520 2 Q 490 10 452 6 Z','var(--white)','d');
  P(g.foam,'M -452 -4 Q -486 -12 -530 -4 Q -566 -12 -606 -2 L -604 5 Q -566 1 -528 6 Q -488 1 -452 5 Z','var(--white)','d');
  // труба (колона): позаду корпусу; у розрізі — у басейні
  g.pipe=el(b,'g'); const pBody=P(g.pipe,'M 0 0',IL), pJoint=P(g.pipe,'M 0 0',ID,'d'); g.pipeTip=el(b,'g');
  let pv=0; const putPipe=()=>{ const L=Math.max(0,pv)*SEC, y1=f(KEEL+L);
    pBody.setAttribute('d', rectD(-5,-112,10,f(y1+112)));
    let d=rectD(-8,-80,16,6)+' '; for(let i=0;i<=Math.floor(pv+1e-6);i++) d+=rectD(-8,f(KEEL+i*SEC-3),16,6)+' '; pJoint.setAttribute('d',d);
    g.pipeTip.setAttribute('transform',`translate(0 ${y1})`); };
  _pose(g,'pipe',()=>pv,v=>{ pv=Math.max(0,+v||0); putPipe(); }); g.pose.pipe=pipe;
  g.pipeTipY=()=>f(KEEL+pv*SEC);
  // docking legs (дві колони обабіч басейну): опускати T(e.legs, {y: 220}, at)
  g.legs=el(b,'g'); if(legs) g.legs.setAttribute('transform',`translate(0 ${legs})`);
  for(const lx of [-112,112]){ P(g.legs, rectD(lx-13,-330,26,KEEL+330),IL); let d=''; for(let yy=-318; yy<KEEL; yy+=26) d+=`M ${lx-13} ${yy} L ${lx+13} ${yy} M ${lx-13} ${yy} L ${lx+13} ${yy+26} `; Ld(g.legs,d);
    P(g.legs, rrectD(lx-17,-338,34,10,3),IM,'d'); }
  if(!cutaway){ b.appendChild(g.pipe); b.appendChild(g.legs); }
  // корпус
  const HULL='M -452 -76 L 396 -78 Q 430 -80 452 -92 L 464 -92 Q 452 -40 432 18 Q 420 46 390 46 L -422 46 Q -448 44 -452 18 Z';
  g.hull=el(b,'g'); P(g.hull,HULL,tone);
  { const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'path',{d:HULL}); const q=el(g.hull,'g',{'clip-path':`url(#${id})`});
    F(q, rectD(-470,2,960,60),IL); F(q, rectD(-470,-6,960,8),'var(--accent)'); }
  P(g.hull,HULL,'none'); Ld(g.hull,'M -446 -58 L 450 -60'); Lm(g.hull,'M -430 -30 L 300 -31');
  // корма: рубка з гелімайданчиком; дві труби
  P(b, rectD(-450,-122,104,48),tone); for(let i=0;i<5;i++) P(b, rrectD(-440+i*19,-110,10,9,2),'var(--glass)','d');
  for(const [fx,ft] of [[-326,ID],[-340,'var(--ironXD)']]){ P(b,`M ${fx-12} -76 L ${fx-10} -176 L ${fx+14} -176 L ${fx+16} -76 Z`,fx===-340?IM:tone); P(b, rectD(fx-11,-184,26,10),ft,'d'); }
  g.helipad=el(b,'g'); P(g.helipad, rectD(-462,-130,132,8),IL); Ld(g.helipad,'M -458 -130 L -458 -142 M -334 -130 L -334 -142 M -458 -138 L -334 -138');
  g.crates=[]; g.crateAt=[];
  for(const [cx,cy] of [[-452,-150],[-426,-150],[-400,-150],[-374,-150],[-439,-170],[-413,-170],[-387,-170],[-426,-190]]){
    const q=el(b,'g'); g.crates.push(q); g.crateAt.push([f(cx+12),cy+20]); P(q, rectD(cx,cy,24,20),g.crates.length%2?'var(--hM)':'var(--hL)'); Ld(q,`M ${cx} ${cy+5} L ${cx+24} ${cy+5} M ${cx+3} ${cy+5} L ${cx+21} ${cy+20}`);
    if(g.crates.length>crates) q.setAttribute('style','opacity:0'); }
  // стелаж труб і портальний кран над ним
  P(b, rectD(-292,-104,150,34),IM); Ld(b,'M -292 -96 L -142 -96 M -292 -87 L -142 -87 M -292 -78 L -142 -78'); { let d=''; for(let i=0;i<4;i++) d+=circleD(-286,-99.5+i*8.6,3)+' '; F(b,d,ID); }
  g.gantry=el(b,'g'); for(const gx of [-300,-136]) P(g.gantry,`M ${gx-8} -70 L ${gx-4} -160 L ${gx+4} -160 L ${gx+8} -70 Z`,IM);
  P(g.gantry, rectD(-312,-168,188,12),'var(--accent)'); Ld(g.gantry,'M -300 -162 L -136 -162'); P(g.gantry, rectD(-240,-156,18,10),ID,'d');
  // вишка-дерик на кардановій платформі
  g.derrick=el(b,'g');
  P(g.derrick, rectD(-76,-112,152,42),IL); Ld(g.derrick,'M -76 -100 L 76 -100'); for(const dx of [-60,-30,0,30,60]) Ld(g.derrick,`M ${dx} -100 L ${dx} -70`);
  { let d=''; const lv=[-112,-160,-210,-262,-316,-372,-430], xa=yy=>f(56-(yy+112)/318*40); for(let i=0;i<lv.length-1;i++){ const y0=lv[i], y1=lv[i+1];
      d+=`M ${-xa(y0)} ${y0} L ${xa(y1)} ${y1} M ${xa(y0)} ${y0} L ${-xa(y1)} ${y1} M ${-xa(y1)} ${y1} L ${xa(y1)} ${y1} `; } _Ls(g.derrick,d,ID,.7); }
  limb(g.derrick,'M -56 -112 L -16 -430','var(--ironM)',5); limb(g.derrick,'M 56 -112 L 16 -430','var(--ironM)',5);
  P(g.derrick, rectD(-26,-452,52,22),IM); P(g.derrick, rectD(-10,-462,20,10),ID,'d'); Ld(g.derrick,'M -16 -444 L 16 -444');
  // надбудова на носі
  P(b, rectD(250,-114,172,42),tone); P(b, rectD(270,-148,134,36),tone); P(b, rectD(296,-174,96,28),tone);
  for(let i=0;i<8;i++) P(b, rrectD(260+i*20,-104,11,10,2),'var(--glass)','d'); for(let i=0;i<6;i++) P(b, rrectD(280+i*20,-138,11,10,2),'var(--glass)','d');
  P(b, rectD(302,-168,84,11),'var(--glass)','d'); Lm(b,'M 324 -166 L 324 -159 M 344 -166 L 344 -159 M 364 -166 L 364 -159'); P(b, rectD(290,-178,108,6),IL,'d');
  P(b, rectD(343,-236,5,60),ID,'d'); Ld(b,'M 326 -222 L 366 -222'); P(b, rrectD(330,-210,30,6,3),IM,'d'); P(b, circleD(345.5,-238,4),IL,'d');
  P(b, rectD(160,-92,40,22),IL); P(b, rectD(206,-86,26,16),'var(--hM)');                                      // палубне обладнання
  g.flag=el(b,'g');
  if(flag){ P(g.flag, rectD(-449,-120,3,46),'var(--hXD)','d');
    flagTile(el(g.flag,'g',{transform:'translate(-466 -106) scale(-1 1)'}), -20, -12, 1, {stripes:flag, w:40, h:26, lw:lw/s}); }
  // напис на борту (окремою групою — «натягувати» в 04); не дзеркалиться
  g.nameAt=[f(flip?-300:300),-38]; g.name=el(b,'g',{transform:`translate(300 -38)${flip?' scale(-1 1)':''}`}, name?'':'opacity:0');
  TX(g.name,0,6,'HUGHES GLOMAR EXPLORER',15,{font:'Golos Text',fill:'var(--ink)',weight:700,ls:.5});
  // розріз: місячний басейн
  g.pool=el(b,'g'); g.poolIn=el(b,'g'); g.poolWater=el(g.pool,'g'); g.poolAt=[0,0]; g.doors=[];
  if(cutaway){
    F(g.pool, rectD(-150,DECK,300,KEEL-DECK),'var(--wall2)'); Ld(g.pool,`M -150 -34 L -125 -34 M 125 -34 L 150 -34 M -150 4 L -125 4 M 125 4 L 150 4`);
    F(g.pool, rectD(-125,DECK,250,KEEL-DECK),'var(--night3)'); F(g.pool, rectD(-125,DECK,250,10),'var(--night4)');
    g.pool.appendChild(g.poolWater); F(g.poolWater, rectD(-125,0,250,KEEL),'var(--water)'); Lm(g.poolWater,'M -110 4 L -60 4 M 20 6 L 90 6');
    P(g.pool, rectD(-150,DECK,300,KEEL-DECK),'none'); Ld(g.pool,'M -125 -70 L -125 46 M 125 -70 L 125 46');
    b.appendChild(g.pipe); b.appendChild(g.poolIn); b.appendChild(g.legs);
  }
  for(const sx of [-1,1]){ const q=el(b,'g'); g.doors.push(q); P(q, rectD(sx<0?-127:0,KEEL,127,7),ID,'d'); if(doors==='open') q.setAttribute('transform',`translate(${sx*134} 0)`); }
  g.doorL=g.doors[0]; g.doorR=g.doors[1];
  putPipe();
  return g;
}

/* ---- клешня Clementine (capture vehicle) ---- */
// captureVehicle(p,x,y,s,{open=1, fingers=5, crack=0, hold=false, flip}) — збоку: (0,0) — точка кріплення до труби (g.pipeAt), ≈ 620 × 460 (хребет x −300 … 300, y 120 … 170, пальці до y ≈ 430).
function captureVehicle(parent,x,y,s,o={}){
  const {open=1, fingers=5, crack=0, hold=false, flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, f=_f119, n=Math.max(1,Math.min(7,fingers|0));
  const IL='var(--ironL)', IM='var(--ironM)', ID='var(--ironD)', HY=124, fl=flip?-1:1;
  g.pipeAt=[0,0]; g.holdAt=[0,296]; g.fingers=[]; g.fingersFar=[]; g.pairs=[]; g.fingerAt=[]; g.near=[]; g.far=[];
  // breakout legs (опори на кінцях — відривати від мулу)
  g.legs=el(b,'g'); for(const lx of [-300,300]){ limb(g.legs,`M ${lx} 110 L ${lx} 334`,ID,9); P(g.legs, rrectD(lx-22,332,44,10,3),IM,'d'); }
  const fx=i=>n===1?0:f(-232+464*i/(n-1));
  const FING='M -11 0 L 11 0 L 13 60 Q 15 130 8 166 Q 4 186 24 194 L 44 198 Q 52 206 42 212 L 14 210 Q -16 202 -13 164 Q -11 130 -11 60 Z';
  for(let i=0;i<n;i++){ g.fingersFar.push(el(b,'g')); g.fingerAt.push(`${fx(i)} ${HY}`); }
  // дальні пальці (гак ліворуч) — за хребтом і вмістом
  g.fingersFar.forEach((q,i)=>{ const w=el(q,'g'), r=el(w,'g',{transform:`translate(${fx(i)} ${HY}) scale(-1 1)`}); P(r,FING,ID); Ld(r,'M -2 16 L 0 156'); g.far.push(w); });
  g.hold=el(b,'g');
  // хребет-ферма і «вуздечка» до труби
  limb(b,'M 0 24 L -214 72 M 0 24 L 214 72','var(--ironM)',8); limb(b,'M -110 50 L 110 50','var(--ironD)',4);
  P(b, rrectD(-18,-14,36,40,6),IM); P(b, rectD(-6,-44,12,32),IL,'d'); P(b, circleD(0,18,6),ID,'d');
  { let d=''; for(let xx=-290; xx<290; xx+=48) d+=`M ${xx} 84 L ${xx+48} 114 M ${xx+48} 84 L ${xx+48} 114 `; limb(b,d,'var(--ironD)',3); }
  P(b, rectD(-306,70,612,14),IM); P(b, rectD(-306,112,612,14),IM); P(b, rectD(-312,66,14,66),ID,'d'); P(b, rectD(298,66,14,66),ID,'d');
  Lm(b,'M -290 74 L 290 74');
  // ближні пальці (гак праворуч) з шарнірами; тріщина — на пальці 2
  for(let i=0;i<n;i++){ const q=el(b,'g'); g.fingers.push(q); g.pairs.push([q,g.fingersFar[i]]); }
  g.fingers.forEach((q,i)=>{ const w=el(q,'g'); g.near.push(w); const r=el(w,'g',{transform:`translate(${fx(i)} ${HY})`}); P(r,FING,IM); Lm(r,'M -4 12 L -4 150'); P(r, circleD(0,6,6),ID,'d');
    if(i===Math.min(1,n-1)){ g.crack=el(r,'g'); const c=_Ls(g.crack,'M 4 70 L -3 84 L 6 96 L -4 110 L 5 124 L -2 140','var(--ink)',.8); c.setAttribute('pathLength','1'); c.setAttribute('stroke-dasharray','1 1'); g.crackPath=c;
      g.crackAt=[f(fl*(fx(i)+1)),HY+105]; } });
  let cv=0, ck=0;
  // розкриті пальці відведені від борту човна (до глядача й від нього) — збоку вони коротшають (scaleY) і трохи розходяться
  const putC=()=>{ const a=f(8*(1-cv)), sy=f(.45+.55*cv);
    g.near.forEach((w,i)=>w.setAttribute('transform',`translate(${fx(i)} ${HY}) rotate(${-a}) scale(1 ${sy}) translate(${-fx(i)} ${-HY})`));
    g.far.forEach((w,i)=>w.setAttribute('transform',`translate(${fx(i)} ${HY}) rotate(${a}) scale(1 ${sy}) translate(${-fx(i)} ${-HY})`)); };
  const putK=()=>{ g.crackPath.setAttribute('stroke-dashoffset',f(1-ck)); g.crack.setAttribute('style',ck>0?'':'opacity:0'); };
  _pose(g,'close',()=>cv,v=>{ cv=Math.max(0,Math.min(1,+v||0)); putC(); }); g.pose.close=1-Math.max(0,Math.min(1,+open));
  _pose(g,'crack',()=>ck,v=>{ ck=Math.max(0,Math.min(1,+v||0)); putK(); }); g.pose.crack=crack;
  // уламок у клешні (за бажанням): 'sub' — увесь човен, 'bow' — ніс 38 футів (крупніше, ніж у масштабі), 'aft' — корма з рубкою
  if(hold){ const kk=hold==='bow'?2.8:.8, cx=hold==='bow'?-300:hold==='aft'?-20:0;
    g.wreck=submarine(g.hold, f(cx*kk), f(320-30*kk), kk, {type:'golf2', part:hold==='sub'||hold===true?null:hold, wreck:true, lw:lw/s}); }
  return g;
}

/* ---- підводний човен проєкту 629А «Golf II» (K-129) ---- */
// викликається з submarine({type:'golf2', part, wreck, xray, surfaced, star, number, tone, flip, periscope, snorkel, antenna}); ніс праворуч, (0,0) — середина корпусу на осі, ≈ 660 × 70 + рубка 136.
function _golf119(parent,x,y,s,o){
  const {surfaced=false, wreck=false, xray=false, part=null, flip=false, star=true, number='', lw=LWc} = o;
  const tone=o.tone||(wreck?'var(--ironD)':'var(--ironXD)'), up=k=>wreck?false:(o[k]!==false);
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, f=_f119, dk=wreck?'var(--ironXD)':'var(--ironD)';
  const hide=(q,on)=>{ if(!on) q.setAttribute('style','opacity:0'); return q; };
  g.type='golf2'; g.view='side'; g.part=part; g.mastDrop={periscope:80, snorkel:64, antenna:92}; g.props=[]; g.compartments=[]; g.cells=[];
  const JAG=[[262,-300],[262,-62],[271,-46],[259,-31],[269,-17],[256,-2],[267,12],[255,26],[265,40],[262,60],[262,300]];
  const body=el(b,'g');
  if(part==='bow'||part==='aft'){ const side=part==='bow'?600:-600, id='kitClip'+(++_kitClipN);
    el(el(b,'clipPath',{id}),'path',{d:polyD([...JAG,[side,300],[side,-300]])}); body.setAttribute('clip-path',`url(#${id})`); }
  g.partAt=part==='bow'?[f(flip?-302:302),0]:part==='aft'?[f(flip?10:-10),-30]:[0,-30];
  // щогли (позаду рубки)
  const mast=(name,draw)=>{ const q=el(body,'g'); draw(q); if(!up(name)) q.setAttribute('transform',`translate(0 ${g.mastDrop[name]})`); g[name]=q; };
  mast('snorkel',q=>{ P(q, rectD(170,-188,12,80),dk); P(q, rrectD(167,-198,18,12,3),'var(--ironM)'); });
  mast('periscope',q=>{ P(q, rectD(192.5,-206,5,98),'var(--ironM)'); P(q, rrectD(190,-214,10,13,3),dk); F(q, rrectD(196,-211,4,4,1),'var(--glass)'); });
  mast('antenna',q=>{ P(q, rectD(208.5,-220,3,112),dk); P(q, rrectD(201,-224,18,6,3),'var(--ironM)','d'); });
  const HULL='M -300 -12 Q -282 -26 -254 -32 L 268 -34 Q 310 -34 328 -22 Q 342 -10 338 4 Q 332 24 294 30 L -216 30 Q -266 28 -296 8 Q -306 0 -300 -12 Z';
  const span=(q,clip)=>{
    P(q, rectD(-322,-2.4,24,4.8),dk,'d');
    const pr=el(el(q,'g',{transform:'translate(-320 -1)'}),'g'); g.props.push(pr); P(pr, ellD(0,-11,3.6,11),'var(--ironL)'); P(pr, ellD(0,11,3.6,11),'var(--ironL)'); P(pr, circleD(0,0,4),dk,'d');
    P(q,'M -278 -16 L -300 -36 L -312 -36 L -308 -8 Z',tone); P(q,'M -278 12 L -300 32 L -312 32 L -308 4 Z',tone);
    P(q,HULL,tone); P(q,'M -262 -4 L -306 -7 L -308 -1 L -264 2 Z',dk);
    if(!clip) _Ls(q,'M -222 20 L 284 20','var(--ironD)',.7); };
  g.below=hide(el(body,'g'),!surfaced); span(g.below,false);
  { const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'rect',{x:-400, y:-400, width:800, height:400}); g.hull=el(body,'g',{'clip-path':`url(#${id})`}); span(g.hull,true); }
  _Ls(body,'M -252 -30 L 272 -31.6','var(--ironD)',1.1); _Ls(body,'M -270 -12 L 312 -12','var(--ironD)',.6);
  { let d=''; for(let xx=-230; xx<262; xx+=11) if(xx<4 || xx>246) d+=rrectD(xx,-25.5,6.5,3.4,1.2)+' '; F(body,d,'var(--ink)'); }
  P(body,'M 256 -21 L 294 -23 L 296 -17.5 L 258 -15.5 Z',dk);
  { let d=''; for(const [a,c] of [[-238,0],[250,276]]){ for(let xx=a; xx<=c; xx+=22) d+=`M ${xx} -33 L ${xx} -44 `; d+=`M ${a} -44 L ${c} -44 `; } if(!wreck) Ld(body,d); else Ld(body,'M -238 -33 L -238 -44 L -200 -44 M -150 -33 L -150 -41 M 250 -33 L 250 -44 L 270 -42'); }
  // довга рубка: ззаду — три ракетні шахти (кришки згори), спереду — місток
  g.sail=el(body,'g');
  P(g.sail,'M 10 -33 L 22 -126 Q 24 -136 36 -136 L 148 -136 L 154 -122 L 214 -122 Q 226 -122 228 -112 L 244 -33 Z',tone);
  _Ls(g.sail,'M 30 -128 L 146 -128 M 158 -115 L 222 -115','var(--ironD)',.7); _Ls(g.sail,'M 18 -84 L 236 -84','var(--ironD)',.5);
  g.hatches=[]; for(const hx of [54,90,126]){ const q=el(g.sail,'g'); g.hatches.push(q); P(q, rrectD(hx-14,-140,28,5,2),'var(--ironM)','d'); }
  for(let i=0;i<3;i++) P(g.sail, rrectD(196+i*7.5,-118,5,4,1.2),'var(--glass)','d');
  g.star=el(g.sail,'g',{},wreck?'opacity:.55':''); if(star){ P(g.star, circleD(90,-64,13),'var(--white)','d'); F(g.star, polyD(starPts(90,-64,11,4.6)),'var(--accent)'); }
  if(number!=='' && number!=null){ const tg=el(g.sail,'g',{transform:`translate(${star?170:110} -58)${flip?' scale(-1 1)':''}`}); TX(tg,0,0,String(number),String(number).length>3?15:19,{font:'Golos Text',fill:'var(--white)'}); }
  g.bridgeAt=[190,-108]; g.bridgeK=.45;
  { const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'rect',{x:152, y:-600, width:80, height:478}); g.bridge=el(el(body,'g',{'clip-path':`url(#${id})`}),'g',{transform:'translate(190 -122) scale(.45)'}); }
  // «рентген» рубки: три ракети в шахтах
  g.xrayAt=[90,-84]; g.xray=hide(el(body,'g'),xray); g.xrayMissiles=[];
  P(g.xray, rrectD(30,-132,120,96,10),'var(--ironL)');
  { const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'path',{d:rrectD(35,-127,110,86,7)}); const inn=el(g.xray,'g',{'clip-path':`url(#${id})`}); g.xrayIn=inn;
    F(inn, rectD(30,-132,120,96),'var(--night3)');
    for(const mx of [54,90,126]){ Ld(inn, rectD(mx-11,-136,22,110)); const q=el(inn,'g'); g.xrayMissiles.push(q);
      P(q,`M ${mx-7} -46 L ${mx-7} -108 Q ${mx-7} -124 ${mx} -132 Q ${mx+7} -124 ${mx+7} -108 L ${mx+7} -46 Z`,'var(--white)');
      F(q, rectD(mx-6.4,-100,12.8,5),'var(--accent)'); P(q,`M ${mx-7} -46 L ${mx-11} -38 L ${mx+11} -38 L ${mx+7} -46 Z`,'var(--ironM)','d'); Ld(q,`M ${mx} -96 L ${mx} -50`); } }
  Ld(g.xray, rrectD(35,-127,110,86,7)); g.missiles=g.xrayMissiles;
  // уламок: мул, вм'ятини, без бульбашок
  g.mud=el(body,'g');
  if(wreck){ el(g.mud,'path',{d:`M -250 22 Q -200 12 -150 20 Q -90 10 -30 22 Q 40 14 110 22 Q 180 12 250 22 Q 290 18 320 14 L 300 30 L -216 30 Q -250 28 -262 22 Z`, fill:'var(--mudD)', class:'n'},'opacity:.85');
    el(g.mud,'path',{d:ellD(-120,-6,28,7)+' '+ellD(60,-2,22,6)+' '+ellD(150,-30,26,4)+' '+ellD(70,-122,22,5), fill:'var(--mudD)', class:'n'},'opacity:.7');
    F(g.mud, ellD(-40,-4,9,6)+' '+ellD(206,-6,7,5)+' '+ellD(110,-60,6,8),'var(--ink)'); }
  g.foam=hide(el(body,'g'),surfaced&&!wreck);
  P(g.foam,'M 330 -5 Q 354 -9 378 3 Q 356 9 330 5 Z','var(--white)','d');
  { let d='M -304 -2.5'; for(let xx=-290; xx<=330; xx+=14) d+=` Q ${xx-7} -6 ${xx} -2.5`; d+=' L 330 3 L -304 3 Z'; F(g.foam,d,'var(--white)'); }
  g.bubbles=hide(el(body,'g'),!surfaced&&!wreck);
  for(const [bx,by,br] of [[-328,-16,4],[-342,-32,3],[-333,-48,5],[-350,-64,3.4],[-340,-82,4.4],[-356,-98,3]]) P(g.bubbles, circleD(bx,by,br),'var(--white)','d');
  g.lamp=el(body,'g',{},'opacity:0'); g.hatch=el(body,'g'); g.snow=el(body,'g'); g.battery=el(body,'g'); g.hatchAt='190 -122';
  // рваний край (тріщина корпусу) на місці розлому
  if(part==='bow'||part==='aft'){ const sg=part==='bow'?1:-1, id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'path',{d:HULL});
    const pts=JAG.slice(1,-1), band=[...pts, ...pts.slice().reverse().map(([px,py])=>[px+sg*12,py])];
    const cq=el(b,'g',{'clip-path':`url(#${id})`}); F(cq, polyD(band),'var(--ink)'); Ld(cq, 'M '+pts.map(p=>p.join(' ')).join(' L ')); }
  return g;
}

/* ---- готове тло: вертикальний розріз океану ---- */
// deepSea(p,x,y,s,{w=1920, h=3240, surface=true, seabed=true, scale=true, marks=[], depth=16500, scaleX=110, particles=90, seed=3}) — (0,0) — лівий верхній кут, w × h.
function deepSea(parent,x,y,s,o={}){
  const {w=1920, h=3240, surface=true, seabed=true, scale=true, marks=[], depth=16500, scaleX=110, size=24, particles=90, seed=3, lw=3} = o;
  const g0=G(parent,x,y,s,{},lw), f=_f119, R=_rng(seed), cid='kitClip'+(++_kitClipN); el(el(g0,'clipPath',{id:cid}),'rect',{x:0, y:0, width:w, height:h});
  const g=el(g0,'g',{'clip-path':`url(#${cid})`});
  const SY=surface?140:0, BY=seabed?f(h-170):h; g.surfaceY=SY; g.seabedY=BY; g.depth=depth;
  g.yAt=ft=>f(SY+(BY-SY)*Math.max(0,+ft||0)/depth); g.feetAt=yy=>Math.round((yy-SY)/(BY-SY)*depth);
  g.sky=el(g,'g'); if(surface){ F(g.sky, rectD(-40,-40,w+80,SY+40),'var(--sky)'); }
  g.water=el(g,'g'); const BANDS=['var(--water)','var(--waterDk)','var(--mudD)','var(--mudXD)','var(--nWaterLt)','var(--nWater)','var(--nWaterDk)','var(--night4)'];
  BANDS.forEach((t,i)=>{ const y0=f(SY+(BY-SY+60)*i/BANDS.length); let d=`M -40 ${f(y0+8)}`; for(let xx=0; xx<=w+80; xx+=160) d+=` Q ${xx-40} ${f(y0+(i%2?-6:6))} ${xx+40} ${f(y0+8)}`;
    d+=` L ${w+40} ${h+40} L -40 ${h+40} Z`; F(g.water, i?d:rectD(-40,SY,w+80,h-SY+40), t); });
  g.particles=el(g,'g'); { let d1='', d2=''; for(let i=0;i<particles;i++){ const px=f(R()*w), py=f(SY+40+R()*(BY-SY-60)), r=f(1.2+R()*2.2); (py<(SY+BY)/2?(d1+=circleD(px,py,r)+' '):(d2+=circleD(px,py,r)+' ')); }
    if(d1) el(g.particles,'path',{d:d1, fill:'var(--white)', class:'n'},'opacity:.35'); if(d2) el(g.particles,'path',{d:d2, fill:'var(--waterLt)', class:'n'},'opacity:.3'); }
  g.waves=el(g,'g'); if(surface){ let d=`M -40 ${SY}`; for(let xx=0; xx<=w+80; xx+=80) d+=` Q ${xx-40} ${SY-10} ${xx} ${SY}`; P(g.waves, d+` L ${w+40} ${SY+14} L -40 ${SY+14} Z`,'var(--water)');
    let e=''; for(let xx=30; xx<w; xx+=190) e+=`M ${xx} ${SY+6} q 14 -6 30 0 `; Lm(g.waves,e); }
  g.seabed=el(g,'g');
  if(seabed){ let d=`M -40 ${BY+10}`; for(let xx=0; xx<=w+80; xx+=120) d+=` Q ${xx-60} ${f(BY-14+R()*16)} ${xx} ${f(BY+R()*10)}`; d+=` L ${w+40} ${h+40} L -40 ${h+40} Z`;
    P(g.seabed,d,'var(--mud)'); F(g.seabed, rectD(-40,f(BY+70),w+80,f(h-BY)),'var(--mudXD)'); Ld(g.seabed,`M -40 ${f(BY+70)} L ${w+40} ${f(BY+70)}`);
    for(let i=0;i<Math.round(w/150);i++){ const rx=f(R()*w), ry=f(BY+18+R()*36), rw=f(10+R()*22); P(g.seabed,`M ${rx-rw} ${ry} Q ${rx-rw*.8} ${f(ry-rw*.8)} ${rx} ${f(ry-rw*.9)} Q ${f(rx+rw*.9)} ${f(ry-rw*.7)} ${f(rx+rw)} ${ry} Z`, i%3?'var(--ironD)':'var(--mudD)','d'); } }
  g.scale=el(g,'g',{},scale?'':'opacity:0');
  { const X=scaleX, step=depth>8000?1000:500; P(g.scale, rectD(X-4,SY,8,BY-SY),'var(--hL)','d'); let d='';
    for(let ft=0; ft<=depth+1; ft+=step){ const yy=g.yAt(ft), big=ft%(step*2)===0; d+=`M ${X+4} ${yy} L ${X+(big?28:16)} ${yy} `;
      if(big && (depth-ft>=step*.9 || depth%(step*2)===0)) TX(g.scale,X+34,f(yy+(ft?size*.35:size*1.1)),ft.toLocaleString('en-US')+' FT',size,{font:'Golos Text',fill:'var(--white)',anchor:'start',weight:600}); }
    if(depth%(step*2)){ const yy=g.yAt(depth); d+=`M ${X+4} ${yy} L ${X+28} ${yy} `; TX(g.scale,X+34,f(yy+size*.35),depth.toLocaleString('en-US')+' FT',size,{font:'Golos Text',fill:'var(--white)',anchor:'start',weight:600}); }
    _Ls(g.scale,d,'var(--hL)',.8);
    g.marks=[]; const MX=X+34+size*5.4; g.marksX=f(MX); for(const [ft,label] of marks){ const yy=g.yAt(ft), q=el(g.scale,'g'); g.marks.push(q); _Ls(q,`M ${X-14} ${yy} L ${X+30} ${yy} M ${f(MX)} ${yy} L ${f(MX+size*1.6)} ${yy}`,'var(--accent)',1);
      if(label) TX(q,f(MX+size*1.9),f(yy+size*.35),String(label),size,{font:'Golos Text',fill:'var(--sun)',anchor:'start',weight:700}); } }
  for(const k of ['sky','water','particles','waves','seabed','scale','marks','marksX','yAt','feetAt','surfaceY','seabedY','depth']) g0[k]=g[k];
  g0.inner=g;
  return g0;
}

/* ---- лайнер «Титанік» ---- */
// liner(p,x,y,s,{wreck=false, lights=false, flip}) — збоку, ніс праворуч, (0,0) — ватерлінія посередині, ≈ 700 × 250 (корпус x −350 … 352, труби до y −176);
// wreck:true — лише носова половина на дні, (0,0) — дно під серединою уламка.
function liner(parent,x,y,s,o={}){
  const {wreck=false, lights=false, flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, f=_f119;
  g.lights=el(b,'g',{},lights?'':'opacity:0'); g.beams=el(g.lights,'g'); g.frame=el(g.lights,'g');
  const body=el(b,'g'); g.body=body;
  const HUL='var(--ironXD)', SUP='var(--white)', FUN='var(--sun)';
  if(!wreck){
    for(const mx of [-250,262]){ P(body, rectD(mx-2.5,-190,5,140),'var(--hXD)','d'); }
    Ld(body,'M -250 -186 L 262 -186 M 262 -186 L 352 -52 M -250 -186 L -350 -54');
    g.funnels=[]; for(const fx of [-150,-60,30,120]){ const q=el(body,'g'); g.funnels.push(q); P(q,`M ${fx-16} -96 L ${fx-10} -176 L ${fx+16} -176 L ${fx+22} -96 Z`,FUN); P(q,`M ${fx-10.6} -168 L ${fx-10} -176 L ${fx+16} -176 L ${fx+16.6} -168 Z`,'var(--ink)'); }
    P(body, rectD(-240,-96,410,30),SUP); P(body, rectD(-200,-110,330,16),SUP); for(let i=0;i<20;i++) F(body, rectD(-232+i*20,-88,9,8),'var(--glass)');
    const H='M -350 -58 L 330 -62 L 352 -66 Q 344 -20 330 10 Q 324 22 300 22 L -320 22 Q -346 18 -350 -6 Z';
    P(body,H,HUL); { const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'path',{d:H}); const q=el(body,'g',{'clip-path':`url(#${id})`}); F(q, rectD(-360,-62,720,10),SUP); F(q, rectD(-360,2,720,24),'var(--accent)'); }
    P(body,H,'none'); { let d=''; for(let xx=-320; xx<320; xx+=16) d+=circleD(xx,-38,2)+' '; F(body,d,'var(--hL)'); } Ld(body,'M -350 -52 L 334 -56');
    g.beamAt=[[-160,-420],[160,-420]];
  } else {
    // носова половина на дні: тріснута корма ліворуч, мул спереду
    P(body,'M -40 -100 L -34 -128 L -26 -100 Z','var(--hXD)','d'); limb(body,'M 120 -118 L 300 -92','var(--hXD)',4);
    P(body, rectD(-20,-112,190,16),'var(--mudD)'); P(body,`M -30 -96 L 120 -96 L 120 -66 L -30 -66 Z`,'var(--mudD)');
    P(body,'M -10 -112 Q -4 -122 6 -122 L 26 -122 Q 34 -122 36 -112 Z','var(--ink)','d');
    const H='M -40 -64 L 320 -70 L 346 -76 Q 340 -30 326 2 Q 318 14 296 14 L -16 14 L -24 0 L -36 -10 L -28 -22 L -44 -34 L -32 -46 L -46 -56 Z';
    P(body,H,'var(--ironD)'); { const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'path',{d:H}); const q=el(body,'g',{'clip-path':`url(#${id})`});
      F(q, rectD(-60,-70,420,8),'var(--mudM)'); el(q,'path',{d:'M 40 -60 L 46 -20 M 90 -62 L 94 -26 M 180 -64 L 186 -18 M 250 -66 L 252 -30', fill:'none', class:'d'}); F(q, polyD([[-50,-70],[-16,-70],[-26,-40],[-6,-20],[-20,20],[-50,20]]),'var(--ink)'); }
    P(body,H,'none'); { let d=''; for(let xx=0; xx<320; xx+=16) d+=circleD(xx,-42,2)+' '; F(body,d,'var(--mudM)'); }
    P(body,'M -80 22 Q -40 6 20 10 Q 120 -2 220 6 Q 300 2 380 18 L 400 30 L -90 30 Z','var(--mud)'); Ld(body,'M -60 18 Q 40 8 140 10 M 220 12 Q 300 8 370 20');
    g.funnels=[]; g.beamAt=[[60,-400],[260,-400]];
  }
  // прожектори й рамка «музею»
  for(const [bx,by] of g.beamAt){ el(g.beams,'path',{d:`M ${bx-14} ${by} L ${bx+14} ${by} L ${bx+150} ${wreck?20:24} L ${bx-150} ${wreck?20:24} Z`, fill:'var(--flameLt)', class:'n'},'opacity:.28');
    P(g.beams, rrectD(bx-18,by-14,36,16,4),'var(--ironD)','d'); }
  { const [x0,x1,y0,y1]=wreck?[-110,410,-160,46]:[-380,384,-230,44]; P(g.frame, rectD(x0,y0,x1-x0,y1-y0),'none'); el(g.frame,'path',{d:rectD(x0,y0,x1-x0,y1-y0)+' '+rectD(x0+12,y0+12,x1-x0-24,y1-y0-24), fill:'var(--sun)', class:'e', 'fill-rule':'evenodd'});
    for(const [cx,cy] of [[x0,y0],[x1,y0],[x0,y1],[x1,y1]]) P(g.frame, circleD(cx,cy,9),'var(--hM)','d'); }
  return g;
}

/* ---- баржа HMB-1 ---- */
// hmbBarge(p,x,y,s,{roof:'closed'|'open', sunk=0, flip}) — довга низька коробка з дахом-ангаром збоку; (0,0) — ватерлінія посередині (на плаву), ≈ 620 × 190.
function hmbBarge(parent,x,y,s,o={}){
  const {roof='closed', sunk=0, flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, f=_f119, IM='var(--ironM)', ID='var(--ironD)';
  g.depthPx=230; g.body=el(b,'g');
  g.bubbles=el(b,'g'); const bin=el(g.bubbles,'g');
  for(const [bx,by,br] of [[-240,-40,6],[-200,-70,4],[-120,-50,7],[-60,-90,5],[10,-60,6],[70,-100,4.4],[130,-46,6.4],[190,-84,5],[250,-56,4.6],[-160,-120,4],[100,-140,5],[30,-130,3.6]]) P(bin, circleD(bx,by,br),'var(--white)','d');
  const B=g.body;
  P(B, rectD(-310,-60,620,48),'var(--ironXD)');                         // задня стінка (видно всередину, коли дах відсунуто)
  F(B, rectD(-300,-60,600,10),'var(--night3)');
  g.inside=el(B,'g');
  g.wall=el(B,'g'); P(g.wall,'M -310 -60 L 310 -60 L 304 40 Q 300 50 290 50 L -290 50 Q -300 50 -304 40 Z',ID);
  { let d=''; for(let xx=-270; xx<=270; xx+=54) d+=`M ${xx} -56 L ${xx} 46 `; Ld(g.wall,d+'M -306 -20 L 306 -20'); }
  TX(g.wall,-200,10,'HMB-1',26,{font:'Golos Text',fill:'var(--white)',weight:700});
  for(const sx of [-1,1]){ const q=el(B,'g'), x0=sx<0?-312:0; P(q, sx<0?'M -312 -60 L -312 -98 Q -308 -120 -282 -122 L 0 -122 L 0 -60 Z':'M 0 -60 L 0 -122 L 282 -122 Q 308 -120 312 -98 L 312 -60 Z',IM);
    Ld(q,`M ${x0+20} -62 L ${x0+20} -104 M ${x0+292} -62 L ${x0+292} -104`); { let d=''; for(let i=1;i<6;i++){ const xx=f(x0+i*52); d+=`M ${xx} -62 L ${xx} -112 `; } Ld(q,d); }
    if(sx<0) g.roofL=q; else g.roofR=q; }
  // дах — дві половини, що розсуваються по x
  { if(roof==='open'){ g.roofL.setAttribute('transform','translate(-300 0)'); g.roofR.setAttribute('transform','translate(300 0)'); } }
  let sv=0; const putS=()=>{ g.body.setAttribute('transform',`translate(0 ${f(sv*g.depthPx)})`); bin.setAttribute('transform',`translate(0 ${f(sv*g.depthPx-sv*60)})`); bin.setAttribute('style',sv>.001&&sv<.999?'':'opacity:0'); };
  _pose(g,'sunk',()=>sv,v=>{ sv=Math.max(0,Math.min(1,+v||0)); putS(); }); g.pose.sunk=sunk;
  return g;
}

/* ---- сталевий контейнер під прапором (поховання в морі) ---- */
// burialBox(p,x,y,s,{flag=FLAG_SU_NAVY, tilt=0, flip}) — збоку, (0,0) — дно посередині, 220 × 90; g.box — контейнер із прапором (нахил навколо правого нижнього кута g.tiltAt).
function burialBox(parent,x,y,s,o={}){
  const {flag=FLAG_SU_NAVY, tilt=0, flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, f=_f119, W=220, H=90;
  g.tiltAt=`${flip?-W/2:W/2} 0`; g.box=el(b,'g');
  const q=g.box; P(q, rectD(-W/2,-H,W,H),'var(--ironM)'); P(q, rectD(-W/2-4,-H-6,W+8,10),'var(--ironD)','d');
  { let d=''; for(let xx=-W/2+10; xx<=W/2-10; xx+=20) d+=circleD(xx,-H+12,2.2)+' '+circleD(xx,-8,2.2)+' '; F(q,d,'var(--ironD)'); }
  Ld(q,`M ${-W/2} -16 L ${W/2} -16 M ${-W/2+60} ${-H} L ${-W/2+60} 0 M ${W/2-60} ${-H} L ${W/2-60} 0`);
  for(const hx of [-W/2-2,W/2+2]){ const sx=hx<0?-1:1; limb(q,`M ${hx} -58 L ${hx+sx*12} -58 L ${hx+sx*12} -34 L ${hx} -34`,'var(--ironD)',3); }
  g.drape=el(q,'g');
  if(flag){ const n=flag.length; let hemD=`M ${-W/2-8} ${-H-8} L ${W/2+8} ${-H-8} L ${W/2+6} ${-H+48}`; for(let i=1;i<=5;i++){ const x1=f(W/2+6-(W+12)*i/5), xm=f(x1+(W+12)/10); hemD+=` Q ${xm} ${-H+(i%2?58:52)} ${x1} ${-H+48}`; }
    const id='kitClip'+(++_kitClipN); const shape=hemD+' Z';
    el(el(b,'clipPath',{id}),'path',{d:shape}); const c=el(g.drape,'g',{'clip-path':`url(#${id})`});
    for(let j=0;j<n;j++) F(c, rectD(-W/2-10,f(-H-8+56*j/n),W+20,f(56/n+.6)), flag[j]);
    const em=_flagEmblemOf(flag); if(em) _flagEmblem(c, em, {ex:0, ey:f(-H+18), k:56/90, x0:-W/2-6, y0:-H-8, dir:1, ch:56, w:W+12, yo:()=>0});
    P(g.drape, shape,'none'); Ld(g.drape,`M ${-W/2+40} ${-H-6} Q ${-W/2+44} ${-H+20} ${-W/2+38} ${-H+46} M ${W/2-50} ${-H-6} Q ${W/2-46} ${-H+22} ${W/2-52} ${-H+50}`); }
  let tv=0; const putT=()=>g.box.setAttribute('transform',tv?`rotate(${f(tv)} ${W/2} 0)`:'');
  _pose(g,'tilt',()=>tv,v=>{ tv=+v||0; putT(); }); g.pose.tilt=tilt;
  return g;
}
// foldedFlag({stripes}) — трикутник складеного прапора з будь-якого FLAG_* (виклик із foldedFlag): смуги паралельно основі, FLAG_SU_NAVY — синя смуга біля основи, зірка й серп-молот
function _ffold119(parent,x,y,s,o){
  const {rot=0, shadow=true, stripes, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), f=_f119, n=stripes.length;
  if(shadow) el(g,'path',{d:ellD(2,2,64,4.5), class:'n'},'fill:var(--line);opacity:.18');
  const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'path',{d:'M -60 0 L 0 -60 L 60 0 Z'}); const c=el(g,'g',{'clip-path':`url(#${id})`});
  for(let j=0;j<n;j++) F(c, rectD(-62,f(-60+60*j/n),124,f(60/n+.5)), stripes[j]);
  g.stars=el(g,'g');
  if(stripes===FLAG_SU_NAVY){ P(g.stars, polyD(starPts(-8,-30,9,3.8)),'var(--accent)','d');
    el(g.stars,'path',{d:'M 6 -16 L 9 -19 A 6 6 0 1 0 9.5 -30 M 16 -16 L 5 -27 M 4 -24 L 8 -28', fill:'none'},'stroke:var(--accent);stroke-width:calc(var(--lw) * .8);stroke-linecap:round;stroke-linejoin:round'); }
  P(g,'M -60 0 L 0 -60 L 60 0 Z','none'); Ld(g,'M 22 0 L -19 -41'); Lm(g,'M -52 -4 L -6 -50');
  return g;
}
// courtroom({emblem:false|'us'}) — герб над суддями (виклик із courtroom): false — без герба, 'us' — кругла печатка США (синє коло, кільце зірок, щит)
function _court119(q,ex,ey,emblem){
  if(emblem!=='us') return;
  const f=_f119; P(q, circleD(ex,ey,58),'var(--sun)'); P(q, circleD(ex,ey,47),'var(--glass)','d');
  { let d=''; for(let i=0;i<13;i++){ const a=i/13*Math.PI*2-Math.PI/2; d+=polyD(starPts(f(ex+Math.cos(a)*38),f(ey+Math.sin(a)*38),4.4,1.8))+' '; } F(q,d,'var(--white)'); }
  const sh=`M ${ex-22} ${ey-24} L ${ex+22} ${ey-24} L ${ex+22} ${ey} Q ${ex+22} ${ey+20} ${ex} ${ey+30} Q ${ex-22} ${ey+20} ${ex-22} ${ey} Z`;
  P(q, sh,'var(--white)'); const id='kitClip'+(++_kitClipN); el(el(q,'clipPath',{id}),'path',{d:sh}); const c=el(q,'g',{'clip-path':`url(#${id})`});
  for(let i=0;i<6;i++) F(c, rectD(f(ex-20+i*8),ey-12,4,44),'var(--accent)'); F(c, rectD(ex-24,ey-26,48,14),'var(--glass)'); P(q, sh,'none');
}

/* ---- телевізор 1970-х ---- */
// tvSet(p,x,y,s,{on=true, label='', flip}) — на ніжках, дерев'яний корпус, опуклий екран, ручки праворуч, антена-«вуса»; (0,0) — підлога посередині, ≈ 240 × 330 (з антеною).
function tvSet(parent,x,y,s,o={}){
  const {on=true, label='', flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, f=_f119;
  const SX=-30, SY=-150, SW=160, SH=116; g.screenAt=[flip?-SX:SX, SY]; g.screenW=SW; g.screenH=SH;
  g.glow=el(b,'g',{},on?'':'opacity:0'); el(g.glow,'path',{d:ellD(SX,SY,150,110), class:'n'},'fill:var(--flameLt);opacity:.28');
  for(const [x0,x1] of [[-80,-96],[80,96],[-40,-46],[40,46]]) limb(b,`M ${x0} -40 L ${x1} 0`,'var(--woodDk)',5);
  g.antenna=el(b,'g'); limb(g.antenna,'M 10 -226 L -40 -320 M 10 -226 L 64 -312','var(--ironL)',2.2); P(g.antenna, ellD(10,-226,22,9),'var(--ironD)');
  P(g.antenna, circleD(-40,-320,4),'var(--ironM)','d'); P(g.antenna, circleD(64,-312,4),'var(--ironM)','d');
  P(b, rrectD(-120,-226,240,190,18),'var(--wood)'); Lm(b,'M -104 -214 L 96 -214'); P(b, rectD(-110,-46,220,10),'var(--woodDk)','d');
  P(b, rrectD(SX-SW/2-10,SY-SH/2-10,SW+20,SH+20,22),'var(--ironXD)');
  const scr=rrectD(SX-SW/2,SY-SH/2,SW,SH,26); P(b, scr, on?'var(--waterLt)':'var(--glass)');
  { const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'path',{d:scr});
    const clip=el(b,'g',{'clip-path':`url(#${id})`}); g.content=el(clip,'g',{transform:`translate(${SX} ${SY})${flip?' scale(-1 1)':''}`}, on?'':'opacity:0');
    if(label){ F(g.content, rectD(-SW/2,SH/2-30,SW,24),'var(--accent)'); TX(g.content,0,SH/2-12,String(label),+Math.min(15,(SW-20)/(String(label).length*.62)).toFixed(1),{font:'Golos Text',fill:'var(--white)',weight:700}); }
    g.shine=el(clip,'g'); el(g.shine,'path',{d:`M ${SX-70} ${SY-40} Q ${SX-40} ${SY-58} ${SX} ${SY-54}`, fill:'none', class:'m'}); }
  P(b, scr,'none');
  g.knobs=el(b,'g'); for(const [ky,kr] of [[-186,13],[-150,13]]){ P(g.knobs, circleD(84,ky,kr),'var(--ironD)'); Ld(g.knobs,`M 84 ${ky} L 84 ${ky-kr+3}`); }
  g.knobAt=[[flip?-84:84,-186],[flip?-84:84,-150]];
  { let d=''; for(let yy=-124; yy<=-68; yy+=8) d+=`M 70 ${yy} L 98 ${yy} `; Ld(b,d); }
  return g;
}

/* ================= 1.20.0 — Тихоокеанська війна 1879: прапори, pacificMap, coin, writingDesk, seabird ================= */
const FLAG_CL = ['var(--white)','var(--accent)'];                 // Чилі: біла вгорі, червона внизу; кантон із білою зіркою (емблема сама)
const FLAG_PE = ['var(--accent)'];                                // Перу: три ВЕРТИКАЛЬНІ смуги — червоне поле, біла середина малюється емблемою
const FLAG_BO = ['var(--accent)','var(--sun)','var(--leaf)'];     // Болівія: червона, жовта, зелена
const _f120 = v=>Math.round(v*10)/10;
// смуга полотнища між xa і xb (за хвилею yo): верхній край на ya, нижній на yb
function _band120(xa,xb,ya,yb,yo){ const top=[], bot=[]; for(let i=0;i<=6;i++){ const xx=xa+(xb-xa)*i/6; top.push([xx, ya+yo(xx)]); bot.push([xx, yb+yo(xx)]); } return [top,bot]; }
function _flagEmblem120(c,emblem,q){
  const {x0,y0,dir,ch,w,yo} = q;
  if(emblem==='cl'){ const side=ch/2, xb=x0+dir*side, [top,bot]=_band120(x0,xb,y0,y0+ch/2,yo);
    P(c, polyD([...top,...bot.reverse()]),'var(--glass)','d');
    const sx=x0+dir*side/2, sy=y0+ch/4+yo(sx); F(c, polyD(starPts(_f120(sx),_f120(sy),_f120(side*.34),_f120(side*.14))),'var(--white)'); }
  else { const xa=x0+dir*w/3, xb=x0+dir*w*2/3, [top,bot]=_band120(xa,xb,y0,y0+ch,yo);
    F(c, polyD([...top,...[...bot].reverse()]),'var(--white)');
    const line=a=>'M '+a.map(p=>_f120(p[0])+' '+_f120(p[1])).join(' L ');
    P(c, line(top),'none'); P(c, line(bot),'none'); }
}

/* ---- монета ---- */
// coin(p,x,y,s,{label='10', sub='CENTAVOS', glint=false, rot}) — Ø 120, (0,0) — центр. Ім'я ставиться властивістю window (а не function-оголошенням),
// щоб готова сцена зі своєю `const coin` (відео 07, сцена 03) не ламалась.
globalThis.coin = function coin(parent,x,y,s,o={}){
  const {label='10', sub='CENTAVOS', glint=false, rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), f=_f120;
  P(g, circleD(0,0,60),'var(--sun)');
  { let d=''; for(let i=0;i<60;i++){ const a=i/60*Math.PI*2, c=Math.cos(a), q=Math.sin(a); d+=`M ${f(c*53)} ${f(q*53)} L ${f(c*59)} ${f(q*59)} `; } Ld(g,d); }
  g.face=el(g,'g'); P(g.face, circleD(0,0,52),'var(--sun)','d');
  { let d=''; for(let i=0;i<36;i++){ const a=i/36*Math.PI*2; d+=circleD(f(Math.cos(a)*46),f(Math.sin(a)*46),1.4)+' '; } F(g.face,d,'var(--hXD)'); }
  const n=String(label).length, m=String(sub).length;
  if(n) TX(g.face,0,m?9:18,String(label),+Math.min(52,104/Math.max(1,n)).toFixed(1),{font:'Podkova',fill:'var(--ink)'});
  if(m) TX(g.face,0,29,String(sub),+Math.min(12.5,90/(m*.84)).toFixed(1),{font:'Golos Text',fill:'var(--ink)',weight:800});
  F(g.face, polyD(starPts(0,-36,5.5,2.4)),'var(--ink)');
  g.glint=el(g,'g',{},glint?'':'opacity:0');
  el(g.glint,'path',{d:'M -47 -14 A 49 49 0 0 1 -14 -47', fill:'none', class:'m'});
  P(g.glint, polyD(starPts(-36,-36,20,4.5,4)),'var(--white)','d'); P(g.glint, polyD(starPts(42,26,9,2.4,4)),'var(--white)','d');
  return g;
};

/* ---- письмовий стіл XIX ст. ---- */
// writingDesk(p,x,y,s,{open=0, lock=true, tone}) — (0,0) підлога посередині, ≈ 424 × 220 (стільниця y −220). g.pose.open 0…1 — шухляда виїжджає вниз-уперед.
function writingDesk(parent,x,y,s,o={}){
  const {open=0, lock=true, tone='var(--wood)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), f=_f120, DROP=96, Y0=-192, Y1=-136;
  el(g,'path',{d:ellD(0,0,214,9), class:'n'},'fill:var(--line);opacity:.16');
  // ніжки: точені, звужені донизу
  for(const lx of [-188,188]){ P(g,`M ${lx-12} -130 L ${lx+12} -130 L ${lx+10} -104 L ${lx-10} -104 Z`,tone); P(g, ellD(lx,-100,12,6),'var(--woodDk)','d');
    P(g,`M ${lx-9} -95 L ${lx+9} -95 L ${lx+4.5} -12 L ${lx-4.5} -12 Z`,tone); P(g, ellD(lx,-12,7,4),'var(--woodDk)','d'); P(g, rrectD(lx-6,-9,12,9,3),'var(--sun)','d'); }
  // царга з прорізом під шухляду
  P(g, rectD(-202,-204,404,76),tone); Ld(g,'M -202 -134 L 202 -134');
  for(const sx of [-194,168]) Ld(g, rectD(sx,-194,26,54));
  P(g, rectD(-156,Y0,312,Y1-Y0),'var(--deskDk)','d');
  // стільниця
  P(g, rrectD(-212,-220,424,17,4),'var(--woodLt)'); Ld(g,'M -206 -209 L 206 -209'); Lm(g,'M -196 -216 L -40 -216 M 20 -216 L 70 -216');
  // нутро шухляди (росте з прорізу донизу)
  const tray=el(g,'g'), floor=P(tray,'M 0 0','var(--woodDk)'), inner=P(tray,'M 0 0','var(--hM)','d'), sides=Ld(tray,'M 0 0');
  const id='kitClip'+(++_kitClipN), cr=el(el(g,'clipPath',{id}),'rect',{x:-156, y:Y0, width:312, height:0});
  g.content=el(el(g,'g',{'clip-path':`url(#${id})`}),'g');
  g.drawer=el(g,'g');
  P(g.drawer, rectD(-160,Y0-1,320,Y1-Y0+2),tone); Ld(g.drawer, rectD(-150,Y0+7,300,Y1-Y0-14)); Lm(g.drawer,`M -144 ${Y0+12} L -40 ${Y0+12}`);
  for(const hx of [-96,96]){ for(const dx of [-17,17]) P(g.drawer, circleD(hx+dx,-168,4.5),'var(--sun)','d'); limb(g.drawer,`M ${hx-17} -168 Q ${hx-15} -153 ${hx} -153 Q ${hx+15} -153 ${hx+17} -168`,'var(--sun)',3); }
  g.lock=el(g.drawer,'g',{},lock?'':'opacity:0');
  P(g.lock, ellD(0,-164,10,15),'var(--sun)','d'); F(g.lock, circleD(0,-168,3.6),'var(--ink)'); F(g.lock,'M -1.8 -167 L 1.8 -167 L 3 -157 L -3 -157 Z','var(--ink)');
  g.lockAt=[0,-164];
  g.top=el(g,'g',{transform:'translate(0 -220)'});
  let ov=0; const put=()=>{ const d=f(ov*DROP), fy=f(Y0+d), wx=f(146+18*ov), back=f(Y0+Math.min(9,d));
    g.drawer.setAttribute('transform',`translate(0 ${d})`);
    tray.setAttribute('style',ov>.001?'':'opacity:0');
    floor.setAttribute('d',`M -146 ${Y0} L 146 ${Y0} L ${f(wx+6)} ${fy} L ${f(-wx-6)} ${fy} Z`);
    inner.setAttribute('d',`M -136 ${back} L 136 ${back} L ${f(wx-8)} ${fy} L ${f(8-wx)} ${fy} Z`);
    sides.setAttribute('d',`M -146 ${Y0} L -136 ${back} M 146 ${Y0} L 136 ${back}`);
    cr.setAttribute('height',d);
    g.content.setAttribute('transform',`translate(0 ${f(fy-47)})`); };
  _pose(g,'open',()=>ov,v=>{ ov=Math.max(0,Math.min(1,+v||0)); put(); }); g.pose.open=open; put();
  return g;
}

/* ---- морський птах (гуанай) ---- */
// seabird(p,x,y,s,{state:'fly'|'stand', flip}) — ≈ 70 завдовжки, дзьоб праворуч. stand: (0,0) — земля між лапами; fly: (0,0) — середина тулуба.
function seabird(parent,x,y,s,o={}){
  const {state='fly', flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, fly=state!=='stand', f=_f120;
  const BACK='var(--ironXD)';
  g.shoulder=fly?'2 -5':'3 -33';
  g.wingL=el(b,'g'); const wl=el(g.wingL,'g');
  g.body=el(b,'g');
  if(fly){
    P(wl,'M 6 -5 Q 6 -30 -12 -44 Q -10 -32 -17 -31 Q -11 -21 -14 -6 Z','var(--ironD)');
    P(g.body,'M -23 -3 L -39 -8 L -36 0 L -40 6 L -22 4 Z',BACK);
    P(g.body,'M -26 0 Q -12 -11 8 -8 Q 18 -8 23 -14 L 29 -7 Q 20 9 0 10 Q -18 9 -26 0 Z',BACK);
    F(g.body,'M -16 3 Q 2 1 14 -2 Q 22 -4 27 -7 Q 19 8 0 9 Q -10 9 -16 3 Z','var(--white)');
    limb(g.body,'M -19 7 L -28 10','var(--blush)',2.2);
  } else {
    for(const lx of [-5,6]){ limb(g.body,`M ${lx} -14 L ${lx+1} -2`,'var(--blush)',2.6); P(g.body,`M ${lx-4} 0 L ${lx+1} -4 L ${lx+9} 0 Z`,'var(--blush)','d'); }
    P(g.body,'M -16 -18 L -30 -5 L -22 -3 L -8 -12 Z',BACK);
    P(g.body,'M -18 -17 Q -16 -36 4 -42 Q 10 -48 11 -55 L 22 -52 Q 18 -42 19 -32 Q 18 -14 2 -11 Q -12 -10 -18 -17 Z',BACK);
    F(g.body,'M 19 -48 Q 15 -38 17 -31 Q 16 -15 2 -12 Q -4 -12 -8 -14 Q 8 -22 9 -34 Q 11 -44 19 -48 Z','var(--white)');
  }
  g.head=el(b,'g'); g.headAt=fly?'23 -9':'15 -50';
  const hd=el(g.head,'g',{transform:fly?'translate(27 -12)':'translate(17 -56)'});
  P(hd,'M 5 -3 L 20 0 Q 22 2 20 4 L 5 3 Z','var(--hM)','d');
  P(hd,'M -4 -6 Q -6 -12 -12 -12 Q -8 -8 -7 -3 Z',BACK,'d'); P(hd, circleD(0,0,7.6),BACK);
  F(hd, circleD(2.6,-1.4,3.4),'var(--accent)'); F(hd, circleD(3,-1.6,1.5),'var(--ink)');
  g.wingR=el(b,'g'); const wr=el(g.wingR,'g');
  if(fly){ P(wr,'M 10 -4 Q 14 -32 -2 -48 Q -1 -36 -10 -37 Q -4 -28 -15 -26 Q -8 -18 -12 -2 Q 0 2 10 -4 Z',BACK); Lm(wr,'M 3 -10 Q 5 -26 -1 -36'); }
  else { P(wr,'M 6 -37 Q -12 -34 -19 -18 L -30 -5 Q -9 -10 2 -18 Q 13 -28 6 -37 Z','var(--ironD)'); Ld(wr,'M -2 -28 Q -10 -22 -16 -16 M 2 -23 Q -6 -17 -14 -12'); }
  // g.pose.flap: 1 — крила вгорі (як намальовано), 0 — ребром (рівно), −1 — внизу; тільки в польоті
  let fv=1; const put=()=>{ if(!fly) return; const k=Math.abs(fv)<.08?(fv<0?-.08:.08):fv; for(const [w2,yy] of [[wl,-5],[wr,-4]]) w2.setAttribute('transform',`translate(0 ${yy}) scale(1 ${+k.toFixed(3)}) translate(0 ${-yy})`); };
  _pose(g,'flap',()=>fv,v=>{ fv=Math.max(-1,Math.min(1,+v||0)); put(); });
  return g;
}

/* ---- мапа тихоокеанського узбережжя, кордони 1879 ---- */
// pacificMap(p,x,y,s,{w=560, h=760, sea, peru, bolivia, chile, labels=false, view:'all'|'south'}) — (0,0) центр рамки, усе за рамкою обрізано.
// view типово: 'all' (від Ліми до півдня від Антофагасти), а в горизонтальній рамці (w > h·1.1) — 'south' (від Тітікаки до півдня від Антофагасти). Опис груп — KIT.md 1.20.0.
const _PAC120 = (()=>{
  const L=[-70.06,-21.43], K=[-70.52,-24], S1=[-70.87,-17.98], S9=[-70.37,-18.35], S2=[-70.27,-19.2], T=[-69.48,-17.5], C=[-68.95,-18.95], E=[-68.4,-21.25], F2=[-67.1,-22.8], G2=[-67.3,-24], N=[-68.75,-11];
  const coastN=[[-81,-3.5],[-81.2,-4.5],[-81.3,-5.8],[-80.9,-6.3],[-79.95,-6.8],[-79.5,-7.6],[-79,-8.1],[-78.6,-9.05],[-78.2,-10.05],[-77.75,-10.9],[-77.65,-11.3],[-77.2,-11.75],[-77.15,-12.05],[-77,-12.2],
    [-76.75,-12.5],[-76.5,-13.05],[-76.2,-13.45],[-76.25,-13.75],[-76.42,-13.9],[-76.3,-14.15],[-75.95,-14.65],[-75.5,-15.1],[-75.2,-15.35],[-74.5,-15.75],[-73.8,-16.2],[-73,-16.45],[-72.5,-16.7],[-72.1,-16.98],[-71.7,-17.15],[-71.35,-17.65]];
  const coastTacna=[S1,[-70.55,-18.22],S9], coastArica=[S9,[-70.32,-18.48],[-70.3,-18.85],S2], coastTar=[S2,[-70.22,-19.6],[-70.18,-19.95],[-70.15,-20.22],[-70.2,-20.75],[-70.12,-21],L];
  const coastLit=[L,[-70.1,-21.75],[-70.2,-22.1],[-70.28,-22.5],[-70.38,-22.85],[-70.45,-23.08],[-70.52,-23.04],[-70.6,-23.02],[-70.64,-23.25],[-70.6,-23.48],[-70.5,-23.52],[-70.42,-23.68],[-70.5,-23.85],K];
  const coastChile=[K,[-70.57,-24.5],[-70.5,-25],[-70.48,-25.4],[-70.65,-25.9],[-70.7,-26.35],[-70.85,-27.1],[-71.2,-28],[-71.5,-29],[-71.3,-29.9],[-71.7,-31],[-71.6,-33],[-72.3,-35],[-73,-38]];
  const sama=[S1,[-70.5,-17.75],[-70.15,-17.75],[-69.8,-17.4],T], l29=[S9,[-70.2,-18.15],[-69.95,-17.95],[-69.65,-17.7],T], cam=[S2,[-69.8,-19.15],[-69.35,-19],C];
  const eTA=[T,[-69.15,-17.75],[-69.05,-18.2],C], eTar=[C,[-68.75,-19.3],[-68.45,-19.45],[-68.6,-19.95],[-68.75,-20.5],[-68.55,-21],E];
  const loa=[E,[-68.75,-21.25],[-69.15,-21.4],[-69.55,-21.6],[-69.8,-21.45],L], eLit=[E,[-68,-21.6],[-67.75,-22],[-67.25,-22.55],F2];
  const pbN=[N,[-68.7,-12.5],[-69,-12.9],[-68.9,-13.7],[-69.15,-14.6],[-69.3,-15.2],[-69.4,-15.6],[-69.35,-15.9],[-69.1,-16.25],[-69.05,-16.55],[-69.35,-16.95],[-69.6,-17.25],T];
  const s24=[K,[-68.4,-24],G2], litSE=[G2,[-67,-23.3],F2];
  const rv=a=>[...a].reverse(), join=(...a)=>a.reduce((r,q)=>r.concat(r.length&&String(r[r.length-1])===String(q[0])?q.slice(1):q),[]);
  const peruCoast=join(coastN,[[-71.35,-17.65],S1],coastTacna,coastArica,coastTar);
  const chileEast=[[-68.3,-24.5],[-68.55,-25.2],[-68.4,-26.3],[-68.9,-27.5],[-69.8,-29],[-69.9,-31],[-70,-38]];
  return {
    coastLit, peruCoast, coastChile, sama, l29, cam, loa, s24, eLit, pbN, pb: join(pbN,eTA,eTar),
    peru: join(peruCoast, rv(loa), rv(eTar), rv(eTA), rv(pbN), [[-68.75,-8.5],[-72.2,-7],[-74,-6],[-73.2,-5],[-70,-4.2],[-75,-1]]),
    bolivia: join(rv(pbN), [[-68,-10.7],[-66.6,-10],[-65.4,-9.8],[-65.3,-11.5],[-63.5,-12.5],[-60.5,-13.8],[-60.2,-15.1],[-58.4,-16.3],[-57.8,-18],[-58.2,-19.8],[-61.8,-19.7],[-62.3,-20.6],[-62.7,-22],
      [-63.9,-22],[-64.4,-22.7],[-65.2,-22.1],[-66.3,-21.85],[-66.7,-22.3]], rv(eLit), rv(eTar), rv(eTA)),
    litoral: join(coastLit, s24, litSE, rv(eLit), loa),
    chile: join(coastChile, rv(chileEast), rv(s24)),
    tarapaca: join(coastTar, rv(loa), rv(eTar), rv(cam)),
    aricaZone: join(coastArica, cam, rv(eTA), rv(l29)),
    tacnaZone: join(coastTacna, l29, rv(sama)),
    rest: join([[-68,-5],[-40,6],[-40,-40],[-70,-40]], rv(chileEast), [G2], litSE.slice(1), rv(eLit), rv(eTar), rv(eTA), rv(pbN)),
    lake: [[-70,-15.35],[-69.65,-15.25],[-69.35,-15.45],[-69,-15.75],[-68.75,-16.15],[-68.85,-16.5],[-69.1,-16.4],[-69.3,-16.2],[-69.55,-16.05],[-69.85,-15.85],[-70.02,-15.65]],
  };
})();
function pacificMap(parent,x,y,s,o={}){
  const {w=560, h=760, sea='var(--waterLt)', peru='var(--sun)', bolivia='var(--leaf)', chile='var(--blush)', labels=false, lw=LWc} = o;
  const view = o.view || (w > h*1.1 ? 'south' : 'all'), south = view==='south', M=_PAC120, f=_f120;
  const g=G(parent,x,y,s,{},lw);
  const lon0 = south ? -69.8 : -72.2, lat0 = south ? -20.6 : -18.6, ky = h/(south?9.6:15.6), kx = ky*.95;
  const xy=(lon,lat)=>[f((lon-lon0)*kx), f((lat0-lat)*ky)]; g.xy=xy;
  const D=pts=>polyD(pts.map(([a,b])=>xy(a,b))), line=pts=>'M '+pts.map(([a,b])=>xy(a,b).join(' ')).join(' L ');
  const clip=d=>{ const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'path',{d}); return id; };
  const v=el(g,'g',{'clip-path':`url(#${clip(rectD(-w/2,-h/2,w,h))})`});
  F(v, rectD(-w/2-4,-h/2-4,w+8,h+8), sea);
  const coastAll=M.peruCoast.concat(M.coastLit, M.coastChile);
  const coastAt=lat=>{ for(let i=1;i<coastAll.length;i++){ const [a0,b0]=coastAll[i-1], [a1,b1]=coastAll[i]; if(lat<=b0 && lat>=b1 && b0!==b1) return a0+(a1-a0)*(b0-lat)/(b0-b1); } return -70.4; };
  // хвилі на океані
  g.waves=el(v,'g');
  { let d=''; const st=south?1:1.6, top=lat0+(h/2)/ky, bottom=lat0-(h/2)/ky;
    for(let i=0, lat=top-.6; lat>bottom+.2; lat-=st, i++) for(let lon=coastAt(lat)-1.2-(i%2)*.9; xy(lon,lat)[0]>-w/2+12; lon-=2.6){
      const [px,py]=xy(lon,lat); d+=`M ${f(px-9)} ${py} q 4.5 -4 9 0 q 4.5 -4 9 0 `; }
    Ld(g.waves,d||'M 0 0'); }
  g.land=el(v,'g'); P(g.land, D(M.rest),'var(--hL)','d');
  g.peru=el(v,'g'); P(g.peru, D(M.peru), peru, 'd');
  const zones={}, tints={};
  for(const n of ['tarapaca','aricaZone','tacnaZone']){ g[n]=el(g.peru,'g'); zones[n]=D(M[n]); F(g[n], zones[n], peru); tints[n]=el(g[n],'g'); }
  P(g.peru, line(M.peruCoast),'none');
  g.bolivia=el(v,'g'); P(g.bolivia, D(M.bolivia), bolivia, 'd');
  g.chile=el(v,'g'); P(g.chile, D(M.chile), chile, 'd'); P(g.chile, line(M.coastChile),'none');
  g.lake=el(v,'g'); P(g.lake, D(M.lake), sea, 'd');
  // крапки Атаками: свій сідований ряд, щоб не зсувати rnd() сцени
  const fs=f(Math.min(w,h)*(south?.05:.046)), chileAt=south?[-69.35,-24.75]:[-69.4,-25.3];
  let seed=11; const rn=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const dOut=[], dLit=[];
  for(let i=0;i<300;i++){ const lat=-18.4-rn()*8.2, lon=coastAt(lat)+.16+Math.pow(rn(),1.25)*1.75, rad=f(1+rn()*.8), [px,py]=xy(lon,lat);
    if((lat>-21.75 && lat<-21.15) || (lat<-23.9 && lat>-24.1)) continue;
    if(labels){ const [cx,cy]=xy(...chileAt); if(Math.abs(px-cx)<fs*2.3 && py>cy-fs*1.1 && py<cy+fs*.4) continue; }   // під підписом CHILE крапок нема
    (lat<-21.6 && lat>-23.9 ? dLit : dOut).push(circleD(px,py,rad)); }
  g.desert=el(v,'g'); F(g.desert, dOut.join(' '),'var(--hXD)');
  g.litoral=el(v,'g'); zones.litoral=D(M.litoral);
  P(g.litoral, zones.litoral, bolivia,'d'); tints.litoral=el(g.litoral,'g');
  g.litoralDots=el(g.litoral,'g'); F(g.litoralDots, dLit.join(' '),'var(--hXD)');
  P(g.litoral, line(M.coastLit),'none');
  g.litoralAt=xy(-69,-22.8).join(' ');
  // кордони 1879: червоний пунктир шматками з півночі на південь (g.borderSegs) — щоб «промальовувались» по черзі
  g.border=el(v,'g'); g.borderSegs=[];
  const dash=k=>`fill:none;stroke:var(--accent);stroke-width:calc(var(--lw) * ${k});stroke-dasharray:8 5;stroke-linecap:round;stroke-linejoin:round`;
  const n0=M.pbN.length-1;
  for(const pts of [M.pbN.slice(0,7), M.pbN.slice(6), M.pb.slice(n0, n0+6), M.pb.slice(n0+5), M.loa, M.s24])
    g.borderSegs.push(el(g.border,'path',{d:line(pts)},dash(1.4)));
  g.ring=el(v,'g',{},'opacity:0'); el(g.ring,'path',{d:D(M.bolivia)},dash(1.8));   // пунктир довкола Болівії без моря
  g.lineD={loa:line(M.loa), s24:line(M.s24), camarones:line(M.cam), sama:line(M.sama), line1929:line(M.l29), litoralEast:line(M.eLit), peruBolivia:line(M.pb)};
  g.d=zones;
  // шар-двійник для перефарбування: g.tint(name, tone) → група з opacity 0; t.pose.fill 0…1 — заливка знизу (з півдня) вгору
  const box=name=>{ const pts=M[name].map(([a,b])=>xy(a,b)), xs=pts.map(p=>p[0]), ys=pts.map(p=>p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const need=name=>{ if(!tints[name]) throw new Error('pacificMap: немає частини '+name+' (litoral, tarapaca, tacnaZone, aricaZone)'); };
  const made={};
  g.tint=(name,tone='var(--blush)')=>{ need(name);
    const key=name+'|'+tone; if(made[key]) return made[key];
    const t=el(tints[name],'g',{},'opacity:0'), [x0,y0,x1,y1]=box(name), top=y0-2, H2=y1-y0+4;
    const id='kitClip'+(++_kitClipN), cr=el(el(t,'clipPath',{id}),'rect',{x:f(x0-2), y:f(top), width:f(x1-x0+4), height:f(H2)});
    P(el(t,'g',{'clip-path':`url(#${id})`}), zones[name], tone, 'd');
    let fv=1; _pose(t,'fill',()=>fv,v2=>{ fv=Math.max(0,Math.min(1,+v2||0)); cr.setAttribute('y',f(top+H2*(1-fv))); cr.setAttribute('height',f(H2*fv)); });
    return (made[key]=t); };
  // коса штриховка: g.hatch(name, tone) → група, g.lines — риски по черзі зліва направо, усі opacity 0
  g.hatch=(name,tone='var(--accent)')=>{ need(name);
    const q=el(tints[name],'g'), [x0,y0,x1,y1]=box(name), H2=y1-y0, c=el(q,'g',{'clip-path':`url(#${clip(zones[name])})`});
    q.lines=[]; for(let xx=x0-H2+4; xx<x1; xx+=7) q.lines.push(el(c,'path',{d:`M ${f(xx)} ${f(y1)} L ${f(xx+H2)} ${f(y0)}`},`fill:none;stroke:${tone};stroke-width:calc(var(--lw) * 1.2);opacity:0`));
    return q; };
  g.labels=el(v,'g',{},labels?'':'opacity:0'); g.label={};
  for(const [n,t,lon,lat] of (south ? [['peru','PERU',-71,-16.7],['bolivia','BOLIVIA',-66.1,-19.2],['chile','CHILE',...chileAt]] : [['peru','PERU',-73.5,-13.3],['bolivia','BOLIVIA',-67.7,-17.9],['chile','CHILE',...chileAt]])){
    const [px,py]=xy(lon,lat); g.label[n]=el(g.labels,'g'); TX(g.label[n],px,py,t,fs,{ls:2}); }
  g.pt={lima:xy(-77.04,-12.05), chorrillos:xy(-76.98,-12.24), tacna:xy(-70.25,-18.01), arica:xy(-70.31,-18.48), iquique:xy(-70.14,-20.22), pisagua:xy(-70.2,-19.6), angamos:xy(-70.6,-23.02),
    mejillones:xy(-70.45,-23.09), antofagasta:xy(-70.4,-23.65), calama:xy(-68.93,-22.45), lapaz:xy(-68.15,-16.5), titicaca:xy(-69.4,-15.8)};
  P(g, rectD(-w/2,-h/2,w,h),'none','d');
  return g;
}

/* ---- кораблі 1879 року і патрульний катер ---- */
// warship(p,x,y,s,{type:'huascar'|'ironclad'|'corvette'|'schooner'|'transport'|'launch', flag=null|FLAG_*, flip, smoke=true, foam=true}) — збоку, ніс праворуч,
// (0,0) — ватерлінія посередині (днище до y +18 — воду поверх малює сцена). Опис груп — KIT.md 1.20.0.
function warship(parent,x,y,s,o={}){
  const {type='huascar', flag=null, flip=false, smoke=true, foam=true, lw=LWc} = o, f=_f120;
  const SPEC={   // корма x0, ніс x1 · палуба · труба [x, верх, півширина] · пробоїни · флагшток [x, низ, верх] · місток [x, y]
    huascar:  {x0:-262, x1:262, deck:-40, fun:[-84,-172,17], holes:[[128,-18],[-34,-20],[-84,-104]], staff:[-250,-52,-106], br:[-16,-96]},
    ironclad: {x0:-322, x1:322, deck:-66, fun:[-18,-206,21], holes:[[-190,-36],[36,-86],[206,-36]],  staff:[-312,-70,-130], br:[46,-138]},
    corvette: {x0:-240, x1:240, deck:-48, fun:[44,-132,12],  holes:[[-130,-24],[16,-22],[140,-26]],   staff:[-232,-60,-112], br:[-170,-60]},
    schooner: {x0:-150, x1:150, deck:-30, fun:null,          holes:[[-80,-13],[18,-12],[86,-15]],     staff:[-142,-36,-82],  br:[-110,-34]},
    transport:{x0:-260, x1:262, deck:-46, fun:[-6,-168,20],  holes:[[-170,-24],[10,-22],[164,-24]],   staff:[-250,-46,-104], br:[52,-104]},
    launch:   {x0:-110, x1:112, deck:-24, fun:null,          holes:[[-66,-10],[4,-9],[66,-12]],       staff:[-102,-24,-62],  br:[6,-56]},
  };
  const T0=SPEC[type]; if(!T0) throw new Error('warship: невідомий type '+type);
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, mir=v=>flip?-v:v, deck=T0.deck;
  g.smoke=el(b,'g',{},smoke&&T0.fun?'':'opacity:0');
  if(T0.fun){ const [fx,fy]=T0.fun; const c=[[fx-2,fy-10,13],[fx-20,fy-22,17],[fx-48,fy-32,21],[fx-82,fy-38,25],[fx-120,fy-40,23],[fx-152,fy-38,16]];
    blob(g.smoke,c,'var(--smoke2)'); for(const [cx,cy,r] of c.slice(2,5)) F(g.smoke, circleD(cx+4,cy+5,r*.42),'var(--smoke)'); }
  g.masts=el(b,'g'); g.funnel=el(b,'g'); g.flag=el(b,'g'); g.bridge=el(b,'g'); g.turret=el(b,'g'); g.gun=el(g.turret,'g'); g.hull=el(b,'g');
  g.turretAt='0 0'; g.muzzleAt=[0,0];
  const MAST='var(--hD)', SAIL='var(--white)';
  const mast=(mx,top,yards=[],from=deck)=>{ P(g.masts, rectD(mx-3,top,6,from-top+6), MAST,'d'); P(g.masts, circleD(mx,top-3,4),'var(--hL)','d');
    for(const [yy,hw,furl] of yards){ if(furl) P(g.masts, rrectD(mx-hw+5,yy+1,hw*2-10,11,5), SAIL,'d'); limb(g.masts,`M ${mx-hw} ${yy} L ${mx+hw} ${yy}`,'var(--hXD)',3); } };
  const rail=(a,z,yy)=>{ let d=`M ${a} ${yy-11} L ${z} ${yy-11} `; for(let xx=a; xx<=z+1; xx+=(z-a)/Math.max(1,Math.round((z-a)/16))) d+=`M ${f(xx)} ${yy} L ${f(xx)} ${yy-11} `; Ld(g.hull,d); };
  const boat=(q,bx,by,w2)=>{ Ld(q,`M ${bx-w2*.32} ${by+12} L ${bx-w2*.32} ${by-4} M ${bx+w2*.32} ${by+12} L ${bx+w2*.32} ${by-4}`); P(q,`M ${bx-w2/2} ${by-6} L ${bx+w2/2} ${by-6} Q ${bx+w2*.36} ${by+8} ${bx} ${by+8} Q ${bx-w2*.36} ${by+8} ${bx-w2/2} ${by-6} Z`, SAIL,'d'); };
  const funnel=(tone,cap='var(--ink)',band=null)=>{ const [fx,fy,hw]=T0.fun, q=g.funnel;
    P(q,`M ${fx-hw} ${deck+4} L ${fx-hw-2} ${fy} L ${fx+hw-2} ${fy} L ${fx+hw} ${deck+4} Z`, tone);
    if(band) F(q, rectD(fx-hw-.5,fy+30,hw*2-1,14), band);
    P(q, rectD(fx-hw-4,fy-4,hw*2+4,18), cap,'d'); Lm(q,`M ${fx-hw+6} ${fy+48} L ${fx-hw+7} ${deck-8}`); };
  // корпус: заливка, смуги всередині контуру, контур поверх
  const hull=(d,tone,draw)=>{ P(g.hull,d,tone); const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'path',{d}); const q=el(g.hull,'g',{'clip-path':`url(#${id})`});
    if(draw) draw(q); P(g.hull,d,'none'); };
  const red=q=>F(q, rectD(T0.x0-10,2,T0.x1-T0.x0+20,24),'var(--accent)');
  if(type==='huascar'){
    // одна щогла позаду, труба, місток, одна кругла башта з гарматою, низький борт, таранний ніс
    mast(-158,-274,[[-232,46,false],[-176,30,false]]); P(g.masts, rrectD(-176,-198,36,14,3),'var(--ironD)','d');
    Ld(g.masts,'M -158 -268 L 236 -56 M -158 -268 L -254 -54 M -158 -190 L -206 -52 M -158 -190 L -114 -42');
    funnel('var(--sun)');
    P(g.funnel,'M -56 -40 L -56 -66 Q -56 -76 -46 -76 L -40 -76 L -40 -68 L -46 -68 L -46 -40 Z','var(--sun)','d');   // вентилятор
    boat(g.bridge,-214,-72,54);
    for(const px of [-42,-6,22]) P(g.bridge, rectD(px-3,-96,6,58),'var(--ironD)','d');
    P(g.bridge, rectD(-58,-100,92,8), SAIL,'d'); { let d='M -58 -116 L 34 -116 '; for(let xx=-58; xx<=34; xx+=15.3) d+=`M ${f(xx)} -100 L ${f(xx)} -116 `; Ld(g.bridge,d); }
    P(g.bridge, rrectD(-50,-68,28,30,6),'var(--ironM)','d'); F(g.bridge, rectD(-45,-60,18,4),'var(--ink)');   // бойова рубка
    // гармата (у башті: разом із нею й повертається)
    P(g.gun,'M 104 -70 L 172 -68 L 172 -60 L 104 -56 Z','var(--ironXD)'); P(g.gun, rectD(166,-70,9,12),'var(--ironXD)','d');
    P(g.turret,'M 32 -40 L 32 -78 Q 32 -86 74 -86 Q 116 -86 116 -78 L 116 -40 Z','var(--ironM)');
    P(g.turret, ellD(74,-80,42,7),'var(--ironL)','d'); P(g.turret, rrectD(62,-94,24,10,4),'var(--ironD)','d');
    F(g.turret, rectD(40,-72,9,30),'var(--ironL)'); { let d=''; for(let xx=40; xx<=110; xx+=10) d+=circleD(xx,-48,1.8)+' '; F(g.turret,d,'var(--ironXD)'); }
    P(g.turret, rrectD(90,-72,22,18,5),'var(--ironXD)','d'); g.turret.appendChild(g.gun);
    g.turretAt='74 -63'; g.muzzleAt=[mir(176),-64];
    const H='M -258 -54 L -168 -54 L -168 -40 L 178 -40 L 178 -55 L 242 -55 L 237 -14 L 264 6 L 244 18 L -228 18 Q -252 14 -256 0 L -264 -30 Z';
    hull(H,'var(--ironXD)',q=>{ red(q); F(q, rectD(-270,-34,540,5), SAIL); });
    Lm(g.hull,'M -240 -10 L 224 -10'); rail(-252,-170,-54); rail(-166,-62,-40); rail(122,176,-40);
    { for(const px of [-226,-204,-182]) P(g.hull, circleD(px,-42,4),'var(--sun)','d'); }
    P(g.hull, circleD(214,-38,5),'var(--ironM)','d'); Ld(g.hull,'M 214 -34 L 214 -18 M 205 -24 Q 214 -12 223 -24');   // якір
  } else if(type==='ironclad'){
    // вищий борт, каземат із портами, дві щогли
    for(const mx of [-188,166]) mast(mx,-312,[[-268,52,true],[-206,66,true]]);
    Ld(g.masts,'M -188 -306 L 166 -306 M 166 -306 L 316 -74 M -188 -306 L -314 -72 M -188 -200 L -250 -68 M 166 -200 L 232 -68');
    funnel('var(--ironM)');
    P(g.bridge, rectD(2,-140,90,9), SAIL,'d'); for(const px of [12,82]) P(g.bridge, rectD(px-3,-132,6,30),'var(--ironD)','d');
    { let d='M 2 -155 L 92 -155 '; for(let xx=2; xx<=92; xx+=15) d+=`M ${xx} -140 L ${xx} -155 `; Ld(g.bridge,d); }
    boat(g.bridge,-120,-86,62);
    P(g.bridge,'M -96 -62 L -74 -106 L 102 -106 L 124 -62 Z','var(--ironM)'); P(g.bridge, rectD(-80,-111,188,8),'var(--ironD)','d'); F(g.bridge,'M -88 -66 L -69 -102 L -54 -102 L -73 -66 Z','var(--ironL)');
    for(const px of [-38,6,50,94]){ P(g.bridge, rrectD(px-13,-96,26,22,4),'var(--ironXD)','d'); P(g.bridge, circleD(px,-85,6),'var(--ironD)','d'); F(g.bridge, circleD(px,-85,2.6),'var(--ink)'); }
    const H='M -320 -72 L -240 -68 L 220 -66 L 314 -76 L 300 -16 L 324 6 L 302 18 L -290 18 Q -314 14 -318 -2 Z';
    hull(H,'var(--ironD)',q=>{ red(q); F(q, rectD(-330,-58,670,6),'var(--ironXD)'); F(q, rectD(-330,-12,670,14),'var(--ironXD)'); });
    for(const px of [-262,-220,-150,-108,140,182,250]) P(g.hull, circleD(px,-36,5),'var(--sun)','d');
    Lm(g.hull,'M -296 -10 L 286 -10'); rail(-314,-100,-69); rail(128,300,-67);
  } else if(type==='corvette'){
    // деревʼяна, три щогли з реями, невисока труба
    for(const [mx,top,hw] of [[-138,-268,54],[-22,-296,62],[108,-276,56]]) mast(mx,top,[[top+30,hw*.62,true],[top+86,hw*.82,true],[top+154,hw,true]]);
    Ld(g.masts,'M -138 -262 L -22 -290 L 108 -270 L 308 -88 M -138 -262 L -236 -62 M -22 -150 L -80 -50 M 108 -150 L 168 -50');
    limb(g.masts,'M 214 -52 L 310 -90','var(--woodDk)',5);
    funnel('var(--ironXD)','var(--ink)');
    boat(g.bridge,-80,-62,52);
    const H='M -238 -62 L -170 -60 Q -40 -40 120 -48 Q 196 -52 244 -62 Q 228 -30 214 -4 Q 204 16 186 18 L -196 18 Q -222 12 -228 -6 L -236 -30 Z';
    hull(H,'var(--woodDk)',q=>{ red(q); F(q,'M -250 -42 Q -40 -22 250 -42 L 250 -26 Q -40 -6 -250 -26 Z', SAIL);
      for(let xx=-190; xx<=180; xx+=37){ const yy=f(-20.5-Math.pow(xx/250,2)*10); P(q, rectD(xx-6,yy-9,12,11),'var(--ink)','d'); } });
    Ld(g.hull,'M -224 -8 Q -40 6 220 -10'); rail(-232,-174,-61);
  } else if(type==='schooner'){
    // дві щогли з косими вітрилами, бушприт
    limb(g.masts,'M 126 -32 L 204 -58','var(--woodDk)',4);
    for(const [mx,top] of [[-48,-212],[52,-200]]){ P(g.masts,`M ${mx-4} ${top+46} L ${mx-66} ${top+30} L ${mx-82} -48 L ${mx-4} -54 Z`, SAIL);
      Ld(g.masts,`M ${mx-30} ${top+39} L ${mx-38} -51`); limb(g.masts,`M ${mx} -54 L ${mx-86} -46 M ${mx} ${top+46} L ${mx-68} ${top+30}`,'var(--hXD)',3); mast(mx,top); }
    P(g.masts,'M 58 -182 L 194 -56 L 62 -50 Z', SAIL);
    Ld(g.masts,'M 52 -200 L 204 -58 M -48 -212 L 52 -200 M -48 -212 L -144 -38');
    const H='M -146 -38 L -104 -34 Q 20 -24 150 -36 Q 136 -8 116 14 Q 108 18 96 18 L -112 18 Q -132 12 -138 -4 Z';
    hull(H,'var(--wood)',q=>{ red(q); F(q,'M -160 -24 Q 0 -13 160 -24 L 160 -18 Q 0 -7 -160 -18 Z','var(--woodDk)'); });
    Ld(g.hull,'M -136 -6 Q 0 3 132 -8'); rail(-142,-108,-36);
  } else if(type==='transport'){
    // пасажирський пароплав без гармат: біла надбудова з вікнами, труба зі смугою, дві легкі щогли
    mast(-184,-212,[[-170,26,false]]); mast(176,-204,[[-164,26,false]]);
    limb(g.masts,'M -184 -66 L -118 -104 M 176 -66 L 112 -102','var(--hXD)',3);
    Ld(g.masts,'M -184 -206 L 176 -198 M -184 -206 L -252 -48 M 176 -198 L 258 -54');
    funnel('var(--ironXD)','var(--ink)','var(--accent)');
    P(g.bridge, rectD(-122,-80,230,36), SAIL); P(g.bridge, rectD(-128,-84,242,6),'var(--hD)','d');
    for(let xx=-112; xx<=90; xx+=22) P(g.bridge, rrectD(xx,-72,12,15,3),'var(--glass)','d');
    P(g.bridge, rectD(30,-104,52,22), SAIL); P(g.bridge, rectD(24,-109,64,6),'var(--hD)','d'); for(let xx=36; xx<=70; xx+=15) P(g.bridge, rectD(xx,-100,10,10),'var(--glass)','d');
    boat(g.bridge,-94,-98,46); boat(g.bridge,-44,-98,46);
    const H='M -256 -46 L 196 -46 L 214 -54 L 262 -54 Q 250 -22 242 0 Q 236 18 216 18 L -232 18 Q -252 12 -256 -8 Z';
    hull(H,'var(--ironXD)',q=>{ red(q); F(q, rectD(-270,-36,540,4), SAIL); });
    for(let xx=-220; xx<=210; xx+=26) P(g.hull, circleD(xx,-18,4),'var(--hL)','d');
    rail(-252,-128,-46); rail(112,196,-46);
  } else {
    // малий патрульний катер 1960-х
    mast(-8,-112,[[-98,16,false]],-54); limb(g.masts,'M -22 -112 L 8 -112','var(--ironD)',4); Ld(g.masts,'M -8 -106 L 70 -26 M -8 -106 L -98 -26');
    P(g.bridge,'M -38 -24 L -36 -58 L 24 -58 L 40 -24 Z', SAIL); P(g.bridge, rectD(-42,-63,72,7),'var(--ironM)','d');
    for(const [a,w2] of [[-30,14],[-10,14],[10,15]]) P(g.bridge, rectD(a,-52,w2,13),'var(--glass)','d');
    P(g.bridge, rrectD(-72,-36,26,12,3),'var(--ironM)','d'); P(g.bridge, rectD(52,-32,14,8),'var(--ironD)','d'); limb(g.bridge,'M 60 -34 L 84 -38','var(--ironXD)',3);
    const H='M -108 -24 L 62 -24 L 116 -34 Q 104 -8 90 10 L -102 10 Z';
    hull(H,'var(--ironL)',q=>{ F(q, rectD(-120,0,250,16),'var(--accent)'); F(q, rectD(-120,-6,250,6),'var(--ironD)'); });
    for(const xx of [-74,-44,40]) P(g.hull, circleD(xx,-15,3.2),'var(--glass)','d');
    rail(-106,-76,-24); rail(68,104,-27);
  }
  // прапор на кормі летить за корму (дзеркало всередині тримає крижі біля древка в обох напрямках)
  if(flag){ const [px,lo,hi]=T0.staff, fw=type==='launch'||type==='schooner'?36:54, fh=f(fw*2/3);
    limb(g.flag,`M ${px} ${lo} L ${px} ${hi}`,'var(--hXD)',3);
    flagTile(el(g.flag,'g',{transform:`translate(${px} ${hi}) scale(-1 1)`}), 0, 0, 1, {stripes:flag, w:fw, h:fh, lw:lw/s}); }
  g.holes=T0.holes.map(([hx,hy],i)=>{ const q=el(b,'g',{},'opacity:0'), r=type==='launch'||type==='schooner'?9:14;
    P(q, polyD(starPts(hx,hy,r,r*.62,7,i*.7)),'var(--ink)'); F(q, circleD(hx+1,hy+1,r*.34),'var(--night4)');
    Ld(q,`M ${hx+r} ${hy-r*.4} l ${r*.7} ${-r*.3} M ${hx-r} ${hy+r*.3} l ${-r*.7} ${r*.25} M ${hx-r*.3} ${hy-r} l ${-r*.2} ${-r*.6}`); return q; });
  // піна: бурун біля носа й слід за кормою
  g.foam=el(b,'g',{},foam?'':'opacity:0');
  { const a=T0.x0, z=T0.x1, k=type==='launch'||type==='schooner'?.7:1;
    F(g.foam,`M ${z-46*k} ${16} Q ${z-12*k} ${f(-6*k)} ${z+18*k} ${f(7)} Q ${z+34*k} ${f(4)} ${z+50*k} ${16} Q ${z+20*k} ${24} ${z-46*k} ${20} Z`, SAIL);
    F(g.foam,`M ${a+34*k} ${14} Q ${a+6*k} ${2} ${a-16*k} ${13} Q ${a-36*k} ${6} ${a-58*k} ${16} Q ${a-80*k} ${12} ${a-100*k} ${19} Q ${a-40*k} ${25} ${a+34*k} ${21} Z`, SAIL);
    let d=''; for(let xx=a+60; xx<z-80; xx+=74) d+=`M ${xx} 21 q 11 -6 22 0 q 11 6 22 0 `; Lm(g.foam,d); }
  g.deckY=deck; g.bridgeAt=[mir(T0.br[0]),T0.br[1]];
  return g;
}

/* ---- камʼяний памʼятник: цивільний із рушницею ---- */
// statue(p,x,y,s,{plaque='ABAROA', tone='var(--stone)'}) — (0,0) земля під серединою, ≈ 200 × 420. g.figure (на постаменті), g.plinth, g.plaque.
function statue(parent,x,y,s,o={}){
  const {plaque='ABAROA', tone='var(--stone)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  el(g,'path',{d:ellD(0,0,116,9), class:'n'},'fill:var(--line);opacity:.16');
  const q=g.plinth=el(g,'g');
  P(q, rectD(-100,-22,200,22), tone); P(q, rectD(-84,-40,168,18), tone); P(q, rectD(-70,-54,140,14), tone);
  P(q,'M -64 -54 L -60 -188 L 60 -188 L 64 -54 Z', tone); Ld(q,'M -52 -64 L -49 -178 L 49 -178 L 52 -64 Z');
  P(q, rectD(-74,-202,148,14), tone); P(q, rectD(-82,-214,164,12), tone); P(q, rectD(-66,-224,132,10), tone);
  Lm(q,'M -92 -17 L -30 -17 M -76 -209 L -18 -209'); Ld(q,'M 34 -12 l 12 3 l 9 -4 M -36 -76 l 6 10 l -3 9');
  // лавровий вінок під табличкою — різьба
  { let d=''; for(const sx of [-1,1]) for(let i=0;i<5;i++){ const a=(18+i*17)*Math.PI/180, px=sx*Math.sin(a)*26, py=-96+Math.cos(a)*14; d+=`M ${_f120(px)} ${_f120(py)} q ${sx*7} -2 ${sx*7} -9 q ${-sx*7} 1 ${-sx*7} 9 `; } Ld(q,d); }
  g.plaque=el(g,'g');
  if(plaque){ P(g.plaque, rrectD(-48,-150,96,34,4),'var(--hL)'); Ld(g.plaque, rectD(-43,-145,86,24));
    TX(g.plaque,0,-126,String(plaque),+Math.min(20,80/(String(plaque).length*.66)).toFixed(1),{font:'Podkova',fill:'var(--ink)',ls:1}); }
  const fg=g.figure=el(el(g,'g',{transform:'translate(0 -224)'}),'g');
  const boot=(bx)=>P(fg,`M ${bx-11} -14 L ${bx+8} -14 Q ${bx+24} -9 ${bx+24} 0 L ${bx-12} 0 Z`, tone);
  // задня нога (відштовхується) і дальня рука
  limb(fg,'M -10 -78 L -22 -46 L -36 -10', tone, 17); boot(-38);
  limb(fg,'M -20 -128 L -38 -104 L -22 -86', tone, 13);
  // передня нога — крок уперед
  limb(fg,'M 10 -76 L 32 -48 L 32 -10', tone, 18); boot(32);
  // сюртук
  P(fg,'M -22 -140 Q 2 -148 24 -140 L 22 -102 L 34 -60 L 8 -56 L 0 -72 L -10 -58 L -36 -64 L -22 -102 Z', tone);
  Ld(fg,'M -2 -142 L 6 -120 L 4 -96 M 14 -142 L 6 -120 M -22 -94 L 22 -94 M -20 -86 L -26 -66 M 18 -86 L 24 -66');
  for(const by of [-114,-104]) Ld(fg, circleD(11,by,2));
  // рушниця навскоси через груди: приклад унизу ліворуч, дуло вгору праворуч
  P(fg,'M -50 -58 L -42 -74 L -14 -92 L -9 -84 L -30 -66 L -38 -52 Z', tone);
  limb(fg,'M -14 -89 L 44 -134', tone, 7); limb(fg,'M 40 -131 L 68 -153', tone, 3); Ld(fg,'M -8 -86 Q -2 -80 4 -90 M 22 -116 L 26 -110 M 58 -146 L 55 -152');
  P(fg, circleD(-20,-86,7), tone,'d');
  // ближня рука тримає ложе
  limb(fg,'M 18 -132 L 38 -104 L 24 -112', tone, 13); P(fg, circleD(22,-114,7), tone,'d');
  // голова: спокійне обличчя, вуса, капелюх із крисами
  P(fg, rectD(-6,-150,14,12), tone,'d');
  P(fg, circleD(3,-166,21), tone);
  Ld(fg,'M -15 -172 Q -18 -156 -9 -150 M -2 -170 q 4 -3 8 0 M 12 -170 q 4 -3 8 0');
  F(fg, circleD(2,-165,2),'var(--line)'); F(fg, circleD(15,-165,2),'var(--line)');
  Ld(fg,'M 10 -163 L 13 -158 L 9 -157 M 1 -152 Q 6 -157 10 -154 Q 15 -157 20 -152 M 7 -149 L 14 -149');
  P(fg,'M -15 -180 Q -14 -201 3 -201 Q 21 -201 21 -180 Z', tone); Ld(fg,'M -13 -186 Q 3 -183 19 -186');
  P(fg,'M -32 -180 Q -28 -186 3 -183 Q 34 -186 39 -180 Q 30 -174 3 -177 Q -24 -174 -32 -180 Z', tone);
  return g;
}

/* ====================================================================================================
   Kit 1.21.0 (відео 12 «Operation Chavín de Huántar», Ліма 1996–97; дозвіл власника 30.11 — bible 12, «Потрібно в kit», пункти 1–12).
   Усе нове — окремі функції нижче. У старі функції додано тільки рядки-диспетчери: hatFn ('miner' → _hat121), _outfit ('jersey', 'vest' → _fit121).
   Без нових уборів і одягу все малюється як у 1.20.0. Нових кольорів, товщин і шрифтів немає; власний рандом — лише сідований _rng.
   ==================================================================================================== */
const _f121 = v=>Math.round(v*10)/10;
COAT.miner='var(--mudLt)'; PANTS.miner='var(--mudLt)'; OUTFIT.miner='overalls';   // шахтар: робочий комбінезон, жовта каска з ліхтариком

// «трубки» з контуром, що ростуть (як limb, але кожна довжина окремо): спершу всі контури, потім усі заливки — перетини без швів.
// ds — масив d; повертає [{a, b, set(v 0…1), len()}]. Довжина — через pathLength 1000.
function _tube121(parent,ds,tone,wd){
  const og=el(parent,'g'), ig=el(parent,'g');
  return ds.map(d=>{
    const a=el(og,'path',{d, fill:'none', pathLength:1000}, `stroke:var(--line);stroke-width:calc(${wd}px + var(--lw) * 2);stroke-linecap:round;stroke-linejoin:round`);
    const b=el(ig,'path',{d, fill:'none', pathLength:1000}, `stroke:${tone};stroke-width:${wd}px;stroke-linecap:round;stroke-linejoin:round`);
    const t={a,b,v:0};
    t.set=v=>{ v=Math.max(0,Math.min(1,+v||0)); t.v=v; const da=`${_f121(v*1000)} 3000`;
      for(const q of [a,b]){ q.setAttribute('stroke-dasharray',da); q.style.opacity=v>0?'':'0'; } };
    t.tip=()=>{ try{ const L=b.getTotalLength(), p=b.getPointAtLength(L*t.v); return [_f121(p.x),_f121(p.y)]; }catch(e){ return [0,0]; } };
    return t; });
}

/* ---- каска шахтаря (hatFn type 'miner') ---- */
// жовта каска sun із ребром і крисами, ліхтарик спереду; промінь праворуч (o.beam:false — схований, o.beamDir:'left' — ліворуч).
// Фігурка отримує fig.beam (промінь, opacity) і fig.lamp (скло ліхтарика).
function _hat121(g,type,o){
  if(type!=='miner') return false;
  const owner = (g.getAttribute && g.getAttribute('class')==='pBody' && g.parentNode) ? g.parentNode : g;
  const dir = o.beamDir==='left' ? -1 : 1;
  const beam=el(g,'g',{}, o.beam===false?'opacity:0':'');
  el(beam,'path',{d:`M ${dir*4} -118 L ${dir*170} -152 L ${dir*170} -72 L ${dir*4} -110 Z`, class:'n'},'fill:var(--flameLt);opacity:.42');
  const t=o.hatTone||'var(--sun)';
  P(g,'M -18 -104 Q -19 -127 0 -128 Q 19 -127 18 -104 Z',t);
  Ld(g,'M 0 -127.5 L 0 -119 M -9 -125 Q -11 -116 -11 -106 M 9 -125 Q 11 -116 11 -106');
  P(g,'M -24 -102 Q -24 -107 -17 -106 L 17 -106 Q 24 -107 24 -102 Q 0 -98 -24 -102 Z',t);
  P(g, rrectD(-6.5,-121,13,11,3),'var(--ironD)','d');
  const lamp=el(g,'g'); P(lamp, circleD(0,-115.5,4.2),'var(--flameLt)','d'); F(lamp, circleD(-1.2,-116.6,1.4),'var(--white)');
  owner.beam=beam; owner.lamp=lamp;
  return true;
}
// одяг 1.21.0 (викликає _outfit): 'jersey' — футболка клубу без емблем {tone, stripe, number}; 'vest' — бронежилет поверх костюма {vestTone}
function _fit121(g,fit,coat,o){
  if(fit==='jersey'){ const t=o.tone||coat, st=o.stripe||'var(--white)';
    if(o.tone) P(g,'M -15 -77 Q -20 -52 -18 -30 Q 0 -26 18 -30 Q 20 -52 15 -77 Q 0 -83 -15 -77 Z',t);
    F(g,'M -17.6 -66 Q 0 -62.5 17.6 -66 L 17.9 -59 Q 0 -55.5 -17.9 -59 Z',st);
    P(g,'M -15 -77 Q -20 -52 -18 -30 Q 0 -26 18 -30 Q 20 -52 15 -77 Q 0 -83 -15 -77 Z','none');
    Ld(g,'M -7.6 -79.4 Q 0 -71.5 7.6 -79.4');
    if(o.number!=null && String(o.number)!=='') TX(g,0,-36.5,String(o.number),String(o.number).length>1?14:16,{font:'Golos Text', fill:st, weight:800});
    return true; }
  if(fit==='vest'){ _outfit(g,'suit',coat,o); const vt=o.vestTone||'var(--ironXD)';
    P(g,'M -14.6 -75.4 L -6.4 -76.6 L 0 -67 L 6.4 -76.6 L 14.6 -75.4 Q 18.6 -54 17.4 -34.6 Q 0 -30.6 -17.4 -34.6 Q -18.6 -54 -14.6 -75.4 Z',vt);
    P(g, rrectD(-11,-62,22,13,2),vt,'d'); _Ls(g,'M -8 -55.5 L 8 -55.5','var(--ironM)',.55);
    for(const sx of [-1,1]) P(g, rrectD(sx>0?10.5:-17.5,-49,7,9,1.5),'var(--ironD)','d');
    Lm(g,'M -13 -71 L -11 -44'); return true; }
  return false;
}

/* ---- мʼяч зі згорнутої штори ---- */
// curtainBall(p,x,y,s,{rot=0, tone='var(--sun)', stripe='var(--accent)', tape='var(--paper)'}) — Ø ≈ 30, (0,0) — центр; тканина sun з червоною смугою, 3 смуги скотчу.
// g.ball — усе, що крутиться (T(b.ball, {rotation: 360, svgOrigin: '0 0'}, at); рух по x/y — самою групою g), g.tape — скотч, g.shadow — тінь під мʼячем (y 17; opacity).
function curtainBall(parent,x,y,s,o={}){
  const {rot=0, tone='var(--sun)', stripe='var(--accent)', tape='var(--paper)', shadow=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  g.shadow=el(g,'g',{},shadow?'':'opacity:0'); F(g.shadow, ellD(0,17,13,2.6),'var(--landDk)');
  g.ball=el(g,'g',rot?{transform:`rotate(${rot})`}:{});
  const R=[15,14.2,15.4,14.6,15.2,14,15.3,14.5,15.1,14.4], d=_geoD(R.map((r,i)=>{ const a=i/R.length*Math.PI*2; return [Math.cos(a)*r, Math.sin(a)*r]; }));
  P(g.ball,d,tone);
  F(g.ball,'M -13.6 -5 Q -2 -9 13.8 -2.6 L 14.6 2.2 Q -1 -3.6 -14.4 .4 Z',stripe);
  Ld(g.ball,'M -10 6 Q -2 10 8 9 M -6 -12 Q 2 -8 10 -10 M -3 2 Q 3 4 9 3');
  g.tape=el(g.ball,'g');
  P(g.tape,'M -4.6 -14.4 Q -7 0 -4 14.6 L .4 14.9 Q -2.4 0 -.2 -14.9 Z',tape,'d');
  P(g.tape,'M -14.8 7.2 Q 0 11 14.4 6 L 13.2 10.2 Q 0 14.6 -13 10.6 Z',tape,'d');
  P(g.tape,'M 6.6 -13.4 Q 11.6 -4 13.4 7 L 10.4 9.6 Q 8.4 -2.2 3.4 -14 Z',tape,'d');
  P(g.ball,d,'none');
  return g;
}

/* ---- резиденція в розрізі («лялькова хата») ---- */
// residenceCut(p,x,y,s,{tone, dig=0, time=3+23/60, hole=false, soil=true, garden=true, furniture, curtains}) — двоповерховий особняк без передньої стіни.
// (0,0) — рівень землі (підлога зали) у точці x 0; межі ≈ x −780 … 700, y −700 (комин) … 360 (низ ґрунту) — увесь розріз у кадрі 1920 × 1080 при s ≈ 1.
// Опис груп і поз — KIT.md 1.21.0.
function residenceCut(parent,x,y,s,o={}){
  const wood=o.tone==='wood', {dig=0, time=3+23/60, hole=false, soil=true, garden=true, lw=LWc} = o;
  const furn = o.furniture!=null ? !!o.furniture : !wood, curt = o.curtains!=null ? !!o.curtains : !wood;
  const g=G(parent,x,y,s,{},lw), f=_f121, R=_rng(1211);
  const IN = wood ? ['var(--woodLt)','var(--woodLt)','var(--woodLt)','var(--woodLt)','var(--woodLt)'] : ['var(--hL)','var(--wall)','var(--wall2)','var(--wall)','var(--wall2)'];
  const CUT = wood ? 'var(--woodDk)' : 'var(--hM)', SLAB = wood ? 'var(--woodDk)' : 'var(--stone)';
  g.box=[-780,-700,1480,1060];
  // ґрунт і тунелі
  g.soil=el(g,'g',{},soil?'':'opacity:0');
  P(g.soil, rectD(-780,0,1480,360),'var(--soil)'); F(g.soil, rectD(-778,292,1476,66),'var(--soilDk)'); Ld(g.soil,'M -780 292 Q -400 284 0 294 Q 380 302 700 290');
  { let d1='', d2=''; for(let i=0;i<46;i++){ const px=-760+R()*1440, py=36+R()*300, rx=3+R()*6, ry=2+R()*3; (i%3?(d1+=ellD(f(px),f(py),f(rx),f(ry))+' '):(d2+=ellD(f(px),f(py),f(rx),f(ry))+' ')); }
    P(g.soil,d1,'var(--stone)','d'); P(g.soil,d2,'var(--soilDk)','d'); }
  g.tunnels=el(g.soil,'g');
  g.shaftAt=[-722,0]; g.trunkY=230; g.tunnelW=56; g.tunnelAt={kitchen:[-540,46], hall:[-40,46], tent:[470,46]};
  const tp=xe=>`M -722 18 L -722 196 Q -722 230 -688 230 L ${xe-34} 230 Q ${xe} 230 ${xe} 196 L ${xe} 46`;
  const TB=_tube121(g.tunnels,[tp(-540),tp(-40),tp(470)],'var(--mudXD)',56), names=['kitchen','hall','tent'];
  g.tunnel={kitchen:TB[0], hall:TB[1], tent:TB[2]};
  g.tipXY=n=>g.tunnel[n]?g.tunnel[n].tip():[0,0];
  const dg=typeof dig==='object'&&dig ? dig : {kitchen:+dig||0, hall:+dig||0, tent:+dig||0};
  names.forEach((n,i)=>{ const key='dig'+n[0].toUpperCase()+n.slice(1); _pose(g,key,()=>TB[i].v,v=>TB[i].set(v)); TB[i].set(dg[n]||0); });
  _pose(g,'dig',()=>Math.max(TB[0].v,TB[1].v,TB[2].v),v=>TB.forEach(t=>t.set(v)));
  // поверхня: вулиця ліворуч, фундамент, газон
  P(g, rectD(-780,-10,120,10),'var(--landDk)','d');
  P(g, rectD(-668,0,876,26),SLAB,'d'); Ld(g,[-600,-500,-400,-300,-200,-100,0,100].map(bx=>`M ${bx} 0 L ${bx} 26`).join(' ')+' M -668 13 L 208 13');
  g.house=el(g,'g');
  const H=g.house;
  // інтерʼєр: задні стіни
  F(H, rectD(-640,-250,210,250),IN[0]); F(H, rectD(-430,-250,610,250),IN[1]);
  F(H, rectD(-640,-500,200,230),IN[2]); F(H, rectD(-440,-500,160,230),IN[1]); F(H, rectD(-280,-500,250,230),IN[3]); F(H, rectD(-30,-500,210,230),IN[4]);
  if(wood){ let d=''; for(let px=-620; px<180; px+=26) d+=`M ${px} -500 L ${px} -270 M ${px} -250 L ${px} 0 `; Ld(H,d); }
  // підлоги
  P(H, rectD(-640,-14,210,14), wood?'var(--wood)':'var(--hM)','d'); if(!wood) Ld(H,[-620,-600,-580,-560,-540,-520,-500,-480,-460,-440].map(bx=>`M ${bx} -14 L ${bx-6} 0`).join(' '));
  P(H, rectD(-430,-16,610,16), wood?'var(--wood)':'var(--woodLt)','d');
  { let d=''; for(let px=-424; px<176; px+=18) d+=`M ${px} -16 L ${px+9} 0 `; Ld(H,d); }
  for(const [x0,w0] of [[-640,200],[-440,160],[-280,250],[-30,210]]) P(H, rectD(x0,-286,w0,16), wood?'var(--wood)':'var(--woodLt)','d');
  // вікна (задня стіна) і штори
  g.windows=el(H,'g'); g.curtains=el(H,'g',{},curt?'':'opacity:0');
  const win=(cx,y0,w0,h0)=>{ P(g.windows, rectD(cx-w0/2-5,y0-5,w0+10,h0+10), wood?'var(--woodDk)':'var(--white)');
    P(g.windows, rectD(cx-w0/2,y0,w0,h0),'var(--waterLt)','d'); Ld(g.windows,`M ${cx} ${y0} L ${cx} ${y0+h0} M ${cx-w0/2} ${f(y0+h0*.45)} L ${cx+w0/2} ${f(y0+h0*.45)}`);
    Lm(g.windows,`M ${f(cx-w0/2+8)} ${y0+10} L ${f(cx-w0/2+8)} ${y0+30}`);
    for(const k of [-1,1]){ const xa=cx+k*(w0/2+6), xb=cx+k*(w0/2-14);
      P(g.curtains,`M ${xa} ${y0-8} L ${xb} ${y0-8} Q ${f(xb+k*4)} ${f(y0+h0*.5)} ${f(xb-k*6)} ${y0+h0+12} L ${xa} ${y0+h0+12} Z`,'var(--sun)');
      F(g.curtains,`M ${f((xa+xb)/2-3)} ${y0-7} L ${f((xa+xb)/2+3)} ${y0-7} L ${f((xa+xb)/2+3-k*3)} ${y0+h0+11} L ${f((xa+xb)/2-3-k*3)} ${y0+h0+11} Z`,'var(--accent)');
      P(g.curtains,`M ${xa} ${y0-8} L ${xb} ${y0-8} Q ${f(xb+k*4)} ${f(y0+h0*.5)} ${f(xb-k*6)} ${y0+h0+12} L ${xa} ${y0+h0+12} Z`,'none'); }
    limb(g.curtains,`M ${cx-w0/2-14} ${y0-10} L ${cx+w0/2+14} ${y0-10}`,'var(--woodDk)',3); };
  win(-205,-214,74,124); win(80,-214,74,124); win(-472,-232,52,78);
  win(-540,-466,64,110); win(-155,-466,64,110); win(75,-466,64,110);
  // меблі
  g.furniture=el(H,'g',{},furn?'':'opacity:0'); const Fu=g.furniture;
  P(Fu, rectD(-632,-90,128,76),'var(--woodDk)'); Ld(Fu,'M -590 -84 L -590 -20 M -548 -84 L -548 -20'); F(Fu, circleD(-596,-52,2.4)+' '+circleD(-584,-52,2.4)+' '+circleD(-554,-52,2.4),'var(--sun)');
  P(Fu, rrectD(-638,-98,140,9,2),'var(--hM)','d');
  P(Fu, rectD(-500,-96,60,82),'var(--ironL)'); P(Fu, rrectD(-492,-74,44,40,3),'var(--glass)','d'); Lm(Fu,'M -486 -68 L -470 -68'); P(Fu, rectD(-502,-100,64,6),'var(--ironM)','d');
  P(Fu,'M -486 -100 L -484 -120 L -456 -120 L -454 -100 Z','var(--ironD)'); limb(Fu,'M -490 -116 L -496 -118 M -450 -116 L -444 -118','var(--ironD)',2.2);
  Ld(Fu,'M -476 -126 Q -480 -134 -474 -142 M -464 -126 Q -460 -134 -466 -144');
  P(Fu, rectD(-628,-196,116,7),'var(--woodDk)','d');
  P(Fu, rrectD(-620,-222,16,26,3),'var(--sun)','d'); P(Fu, rrectD(-598,-216,14,20,3),'var(--accent)','d'); P(Fu, rrectD(-578,-226,18,30,3),'var(--waterLt)','d'); P(Fu, rrectD(-554,-214,14,18,3),'var(--hM)','d');
  for(const [hx,r0] of [[-610,12],[-578,10]]){ Ld(Fu,`M ${hx} -170 L ${hx} -160`); P(Fu, circleD(hx,-160+r0,r0),'var(--ironD)','d'); }
  // сходи (з зали ліворуч угору на 2-й поверх)
  g.stairs=el(H,'g');
  { const n=10, dx=-17, dy=-27; let d='M -262 0'; for(let i=0;i<n;i++){ d+=` L ${-262+i*dx} ${(i+1)*dy} L ${-262+(i+1)*dx} ${(i+1)*dy}`; } d+=' L -432 -250 L -300 0 Z';
    P(g.stairs,d, wood?'var(--wood)':'var(--woodDk)');
    limb(g.stairs,'M -276 -88 L -384 -262','var(--woodDk)',4);
    for(const t of [.15,.5,.85]){ const sx=-276+(-384+276)*t, sy=-88+(-262+88)*t; Ld(g.stairs,`M ${f(sx)} ${f(sy)} L ${f(sx)} ${f(sy+64)}`); } }
  // поруччя на сходовому майданчику 2-го поверху
  limb(H,'M -428 -330 L -300 -330','var(--woodDk)',4); Ld(H,[-412,-390,-368,-346,-324].map(bx=>`M ${bx} -330 L ${bx} -286`).join(' '));
  // годинник у залі
  g.clock=el(H,'g',{},wood?'opacity:0':''); { const cx=-55, cy=-172, Rr=24; g.clockAt=[cx,cy];
    P(g.clock, circleD(cx,cy,Rr+5),'var(--woodDk)'); P(g.clock, circleD(cx,cy,Rr),'var(--white)','d');
    let d=''; for(let i=0;i<12;i++){ const a=i/12*Math.PI*2, k1=i%3?.8:.68; d+=`M ${f(cx+Math.cos(a)*Rr*k1)} ${f(cy+Math.sin(a)*Rr*k1)} L ${f(cx+Math.cos(a)*Rr*.92)} ${f(cy+Math.sin(a)*Rr*.92)} `; } Ld(g.clock,d);
    g.hourHand=el(g.clock,'g'); P(g.hourHand,`M ${cx} ${cy} L ${cx} ${f(cy-Rr*.5)}`,'none');
    g.minHand=el(g.clock,'g'); P(g.minHand,`M ${cx} ${cy} L ${cx} ${f(cy-Rr*.8)}`,'none','d'); P(g.minHand,`M ${cx} ${cy} L ${cx} ${f(cy-Rr*.8)}`,'none');
    F(g.clock, circleD(cx,cy,2.8),'var(--line)');
    let tv=0; _pose(g,'time',()=>tv,v=>{ tv=+v||0; const h=((tv%12)+12)%12, m=((tv%1)+1)%1;
      g.hourHand.setAttribute('transform',`rotate(${f(h*30)} ${cx} ${cy})`); g.minHand.setAttribute('transform',`rotate(${f(m*360)} ${cx} ${cy})`); }); g.pose.time=time; }
  // матраци нагорі
  for(const [mx,mw] of [[-600,90],[-500,46],[-260,110],[-130,90],[-10,100],[100,60]]){ P(Fu, rrectD(mx,-298,mw,14,5),'var(--white)','d'); P(Fu, rrectD(mx+4,-306,26,9,4),'var(--paper)','d'); }
  P(Fu, rectD(-60,-336,36,6),'var(--woodDk)','d'); limb(Fu,'M -58 -330 L -58 -286 M -26 -330 L -26 -286 M -26 -330 L -26 -372','var(--woodDk)',3);
  // групи для фігурок (стоять перед задньою стіною)
  g.kitchen=el(H,'g'); g.hall=el(H,'g'); g.upstairs=el(H,'g'); g.rooms=[0,1,2].map(()=>el(g.upstairs,'g'));
  g.spots={kitchen:[[-575,-5],[-470,-5]], hall:[[-190,-6],[-100,-6],[-10,-6],[80,-6],[150,-6]], rooms:[[-540,-276],[-160,-276],[80,-276]], garden:[[290,-4],[380,-4],[600,-4]]};
  // дірка в підлозі зали
  g.holeAt=[-40,-6]; g.hole=el(H,'g',{},hole?'':'opacity:0');
  P(g.hole,'M -88 -16 L -70 -12 L -64 -18 L -44 -13 L -30 -18 L -14 -12 L 2 -17 L 10 -10 L 4 6 L -6 24 L -26 30 L -52 28 L -72 22 L -82 6 Z','var(--mudXD)');
  P(g.hole,'M -98 -22 L -86 -30 L -80 -20 Z M 8 -24 L 20 -28 L 18 -18 Z M -70 -30 L -60 -36 L -56 -26 Z','var(--stone)','d');
  // перекриття, стіни, перегородки (розріз)
  P(H, rectD(-660,-270,230,20),SLAB); P(H, rectD(-300,-270,500,20),SLAB); P(H, rectD(-660,-518,860,18),SLAB);
  P(H, rectD(-660,-518,20,518),CUT); P(H, rectD(180,-518,20,518),CUT);
  P(H, rectD(-430,-250,12,78),CUT);
  P(H, rectD(-440,-500,10,80),CUT); P(H, rectD(-290,-500,10,80),CUT); P(H, rectD(-40,-500,10,80),CUT);
  if(!wood) Ld(H,'M -650 -470 L -650 -440 M 190 -470 L 190 -440 M -650 -200 L -650 -170 M 190 -200 L 190 -170');
  // дах і комин
  g.roof=el(H,'g');
  P(g.roof, rectD(30,-694,40,90), wood?'var(--wood)':'var(--wall2)'); P(g.roof, rectD(24,-702,52,10),wood?'var(--woodDk)':'var(--roofDk)','d');
  P(g.roof,'M -700 -518 L -572 -640 L 112 -640 L 240 -518 Z', wood?'var(--woodDk)':'var(--roof)');
  Ld(g.roof,'M -668 -548 L 208 -548 M -637 -578 L 177 -578 M -605 -608 L 145 -608');
  if(!wood){ let d=''; for(const [yy,x0,x1,off] of [[-533,-684,224,0],[-563,-652,192,14],[-593,-620,160,0],[-623,-588,128,14]]) for(let px=x0+off; px<x1; px+=28) d+=`M ${px} ${yy-14} L ${px} ${yy+14} `; Ld(g.roof,d); }
  else { let d=''; for(let px=-640; px<200; px+=40) d+=`M ${px} -640 L ${f(px+(px<-230?-40:40))} -518 `; Ld(g.roof,d); }
  F(g.roof, rectD(-700,-524,940,6),wood?'var(--wood)':'var(--roofDk)'); P(g.roof,'M -700 -518 L -572 -640 L 112 -640 L 240 -518 Z','none');
  // сад праворуч
  g.gardenAll=el(g,'g',{},garden?'':'opacity:0'); const Gd=g.gardenAll;
  P(Gd, rectD(200,-10,480,10),'var(--leaf)','d'); Ld(Gd,'M 230 -10 L 226 -18 M 262 -10 L 266 -19 M 330 -10 L 326 -17 M 410 -10 L 414 -18 M 520 -10 L 516 -18 M 600 -10 L 604 -19');
  P(Gd, rectD(660,-230,22,230),'var(--stone)'); P(Gd, rectD(654,-240,34,12),'var(--wall2)','d'); Ld(Gd,'M 660 -180 L 682 -180 M 660 -120 L 682 -120 M 660 -60 L 682 -60 M 671 -230 L 671 -180 M 671 -120 L 671 -60');
  g.shrubs=el(Gd,'g',{},wood?'opacity:0':'');
  blob(g.shrubs,[[228,-30,22],[256,-44,26],[284,-28,20]],'var(--leaf)',rectR(206,-12,98,12)); F(g.shrubs, circleD(250,-52,9),'var(--leafLt)');
  blob(g.shrubs,[[620,-34,24],[640,-52,22]],'var(--leafDk)',rectR(596,-12,66,12)); F(g.shrubs, circleD(632,-58,8),'var(--leaf)');
  g.tent=el(Gd,'g',{},wood?'opacity:0':''); { const T0=g.tent;
    F(T0, ellD(470,-6,120,8),'var(--landDk)');
    limb(T0,'M 372 -132 L 372 -8 M 568 -132 L 568 -8','var(--white)',5);
    P(T0,'M 352 -128 L 470 -206 L 588 -128 Z','var(--white)');
    for(let i=0;i<6;i+=2){ const xa=352+i*236/6, xb=352+(i+1)*236/6; F(T0,`M 470 -206 L ${f(xa)} -128 L ${f(xb)} -128 Z`,'var(--accent)'); }
    P(T0,'M 352 -128 L 470 -206 L 588 -128 Z','none');
    let d='M 352 -128'; for(let i=0;i<8;i++){ const xa=352+i*29.5; d+=` Q ${f(xa+14.75)} -108 ${f(xa+29.5)} -128`; } P(T0,d+' Z','var(--white)','d');
    limb(T0,'M 470 -206 L 470 -222','var(--woodDk)',2.2); P(T0,'M 471 -222 L 488 -217 L 471 -212 Z','var(--accent)','d');
    P(T0, rectD(430,-60,80,8),'var(--white)','d'); limb(T0,'M 436 -52 L 436 -8 M 504 -52 L 504 -8','var(--woodDk)',2.2); }
  g.garden=el(Gd,'g');
  return g;
}

/* ---- швидка допомога 1990-х ---- */
// ambulance(p,x,y,s,{flip, light=false, label='AMBULANCE', door=0, doors=0, tone='var(--white)'}) — фургон збоку, ніс праворуч, (0,0) — земля під серединою, ≈ 290 × 140 (bus ≈ 300).
// g.light — сяйво мигалок (opacity; блимати) · g.wheels · g.door + pose.door 0…1 — бічні розсувні двері їдуть назад, відкриваючи темний салон; g.inside — група в салоні
// (клип прорізу; (0,0) — підлога салону посередині прорізу, g.insideAt) · g.doors + pose.doors 0…1 — задні двері відчиняються назад (панель за кормою).
function ambulance(parent,x,y,s,o={}){
  const {flip=false, light=false, label='AMBULANCE', door=0, doors=0, tone='var(--white)', lw=LWc} = o, f=_f121;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, X=v=>flip?-v:v;
  F(b, ellD(0,0,148,5),'var(--landDk)');
  g.doors=el(b,'g');
  P(g.doors, rectD(-188,-122,46,100),tone); P(g.doors, rrectD(-180,-112,30,26,3),'var(--glass)','d'); F(g.doors, rectD(-187,-54,44,8),'var(--accent)'); P(g.doors, rectD(-188,-122,46,100),'none');
  const BOX='M -142 -18 L -142 -122 Q -142 -128 -136 -128 L 46 -128 Q 52 -128 52 -122 L 52 -18 Z', CAB='M 50 -18 L 50 -104 L 88 -104 Q 98 -104 104 -94 L 118 -64 L 138 -58 Q 146 -56 146 -46 L 146 -18 Z';
  P(b,CAB,tone); P(b,BOX,tone);
  F(b,'M -141 -52 L 51 -52 L 51 -42 L -141 -42 Z M 51 -52 L 145 -52 L 145 -42 L 51 -42 Z','var(--accent)');
  P(b,CAB,'none'); P(b,BOX,'none');
  P(b,'M 90 -98 L 99 -98 Q 102 -98 104 -93 L 115 -66 L 90 -66 Z','var(--glass)','d'); P(b, rrectD(58,-98,26,30,3),'var(--glass)','d'); Lm(b,'M 94 -92 L 100 -78');
  Ld(b,'M 86 -64 L 86 -20 M 70 -60 L 78 -60');
  P(b, rrectD(140,-34,10,9,2),'var(--hL)','d'); P(b, rrectD(138,-58,8,9,2),'var(--flameLt)','d'); P(b, rrectD(-147,-40,8,12,2),'var(--accent)','d');
  P(b,'M -80 -116 L -68 -116 L -68 -104 L -56 -104 L -56 -92 L -68 -92 L -68 -80 L -80 -80 L -80 -92 L -92 -92 L -92 -104 L -80 -104 Z','var(--accent)','d');
  // бічні розсувні двері й салон
  const DX=-6, DW=52; g.insideAt=[DX+DW/2,-24];
  F(b, rectD(DX,-120,DW,98),'var(--ironXD)');
  { const id='kitClip'+(++_kitClipN); el(el(b,'clipPath',{id}),'path',{d:rectD(DX,-120,DW,98)}); g.inside=el(el(b,'g',{'clip-path':`url(#${id})`}),'g',{transform:`translate(${DX+DW/2} -24)`}); }
  g.door=el(b,'g');
  P(g.door, rectD(DX,-120,DW,98),tone); P(g.door, rrectD(DX+8,-112,DW-16,24,3),'var(--glass)','d'); F(g.door, rectD(DX+1,-52,DW-2,10),'var(--accent)');
  P(g.door, rectD(DX,-120,DW,98),'none'); P(g.door, rrectD(DX+6,-74,12,4,2),'var(--ironM)','d');
  g.lightBar=el(b,'g'); P(g.lightBar, rrectD(14,-140,34,12,3),'var(--accent)'); P(g.lightBar, rrectD(-136,-138,22,10,3),'var(--accent)');
  g.light=el(b,'g',{},light?'':'opacity:0');
  for(const [lx,ly,r] of [[31,-134,26],[-125,-133,20]]){ el(g.light,'path',{d:circleD(lx,ly,r), class:'n'},'fill:var(--flameLt);opacity:.45'); F(g.light, circleD(lx,ly,r*.34),'var(--white)'); }
  g.wheels=[-90,100].map(wx=>{ F(b, `M ${wx-26} -18 A 26 26 0 0 1 ${wx+26} -18 Z`,'var(--ironXD)'); const q=el(b,'g'); P(q, circleD(wx,-17,17),'var(--glass)'); P(q, circleD(wx,-17,7),'var(--hL)','d'); P(q, circleD(wx,-17,2.4),'var(--ironM)','d'); return q; });
  if(label){ const n=String(label).length; TX(g, X(-74), -60, String(label), +Math.min(17,122/(n*.66)).toFixed(1), {font:'Golos Text', fill:'var(--accent)', weight:800, ls:1}); }
  let dv=0, rv=0;
  _pose(g,'door',()=>dv,v=>{ dv=Math.max(0,Math.min(1,+v||0)); g.door.setAttribute('transform',`translate(${f(-dv*(DW+4))} 0)`); });
  _pose(g,'doors',()=>rv,v=>{ rv=Math.max(0,Math.min(1,+v||0)); g.doors.setAttribute('transform',`translate(-142 0) scale(${f(Math.max(rv,.001)*100)/100} 1) translate(142 0)`); g.doors.style.opacity=rv>0?'':'0'; });
  g.pose.door=door; g.pose.doors=doors;
  return g;
}

/* ---- акустична гітара з «рентгеном» ---- */
// guitar(p,x,y,s,{xray=false, rot=0, tone='var(--woodLt)'}) — (0,0) — низ корпусу посередині, ≈ 90 × 256 (голівка до y −254); фігурці в руки — s ≈ .45.
// g.xray — «рентгенівське вікно» в нижній деці (opacity 0 без xray; центр g.xrayAt), у ньому g.radio — рація з антеною (g.antenna, g.led) · g.strings · g.body · g.neck.
function guitar(parent,x,y,s,o={}){
  const {xray=false, rot=0, tone='var(--woodLt)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  g.neck=el(g,'g');
  P(g.neck, rectD(-6,-226,12,108),'var(--woodDk)'); Ld(g.neck,[-212,-198,-185,-173,-162,-152,-143,-135].map(fy=>`M -6 ${fy} L 6 ${fy}`).join(' '));
  F(g.neck, circleD(0,-180,1.6)+' '+circleD(0,-157,1.6),'var(--white)');
  P(g.neck,'M -8 -226 L -11 -254 Q 0 -258 11 -254 L 8 -226 Z','var(--woodDk)');
  for(const [px,py] of [[-1,-232],[-1,-240],[-1,-248],[1,-232],[1,-240],[1,-248]]){ limb(g.neck,`M ${px*9} ${py} L ${px*15} ${py}`,'var(--ironL)',1.6); P(g.neck, circleD(px*16.5,py,2.4),'var(--ironL)','d'); }
  P(g.neck, rectD(-7,-228,14,3),'var(--hL)','d');
  g.body=el(g,'g');
  const BD='M 0 0 C 44 0 50 -32 40 -54 C 33 -68 24 -70 27 -86 C 33 -106 24 -132 0 -132 C -24 -132 -33 -106 -27 -86 C -24 -70 -33 -68 -40 -54 C -50 -32 -44 0 0 0 Z';
  P(g.body,BD,tone); el(g.body,'path',{d:'M 0 -6 C 38 -6 43 -32 34 -52 C 28 -64 19 -68 21 -86 C 26 -102 20 -124 0 -125', fill:'none', class:'m'});
  P(g.body, circleD(0,-88,13),'var(--woodDk)','d'); P(g.body, circleD(0,-88,10),'var(--ink)');
  P(g.body,'M -10 -112 L -14 -126 L 14 -126 L 10 -112 Z','var(--woodDk)','d');
  P(g.body, rrectD(-17,-28,34,8,3),'var(--woodDk)','d'); F(g.body,[-10,-6,-2,2,6,10].map(px=>circleD(px,-24,1.1)).join(' '),'var(--hL)');
  g.strings=el(g,'g'); Ld(g.strings,[-5,-3,-1,1,3,5].map(sx=>`M ${sx*.8} -24 L ${sx*.8} -226`).join(' '));
  g.xrayAt=[0,-46]; g.xray=el(g,'g',{},xray?'':'opacity:0');
  P(g.xray, rrectD(-34,-72,68,52,9),'var(--ironL)');
  { const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'path',{d:rrectD(-30,-68,60,44,7)}); const inn=el(g.xray,'g',{'clip-path':`url(#${id})`});
    F(inn, rectD(-34,-72,68,52),'var(--night3)'); Lm(inn,'M -30 -46 L 30 -46 M -15 -68 L -15 -24 M 15 -68 L 15 -24');
    g.radio=el(inn,'g');
    P(g.radio, rrectD(-21,-44,32,17,3),'var(--white)'); Ld(g.radio,'M -16 -39 L -5 -39 M -16 -35.5 L -5 -35.5 M -16 -32 L -5 -32'); F(g.radio, rrectD(0,-40,7,8,1),'var(--ironD)');
    g.antenna=el(g.radio,'g'); limb(g.antenna,'M 7 -44 L 20 -62','var(--white)',1.8); F(g.antenna, circleD(20,-62,2.2),'var(--white)');
    g.led=el(g.radio,'g'); F(g.led, circleD(4,-30.5,1.8),'var(--accent)'); }
  Ld(g.xray, rrectD(-30,-68,60,44,7));
  return g;
}

/* ---- книжка-схованка ---- */
// book(p,x,y,s,{open=false, hollow=true, title='', tone='var(--accent)'}) — (0,0) — низ посередині. Закрита: обкладинка спереду 110 × 150 (зі стосом сторінок праворуч і внизу);
// розкрита: розворот 230 × 150 (вигляд згори-спереду); hollow — у правій сторінці вирізано схованку. g.inside — група в схованці ((0,0) — її центр, g.insideAt), g.cover, g.pages.
globalThis.book = function book(parent,x,y,s,o={}){   // властивість window, як coin: готові сцени 08 (відео 04) і 10 (відео 10) мають свою const book
  const {open=false, hollow=true, title='', tone='var(--accent)', lw=LWc} = o, f=_f121;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(0,2,open?122:64,5),'var(--landDk)');
  if(!open){ g.pages=el(g,'g'); g.cover=el(g,'g');
    P(g.pages,'M -55 -150 L 55 -150 L 62 -144 L 62 -2 L 55 0 L -55 0 Z','var(--white)'); Ld(g.pages,'M 57 -146 L 57 -3 M 59.5 -144 L 59.5 -3');
    P(g.cover, rrectD(-58,-154,114,152,4),tone); Ld(g.cover,'M -46 -153 L -46 -3');
    P(g.cover, rectD(-34,-130,76,40),'var(--white)','d'); Ld(g.cover,'M -26 -60 L 34 -60 M -26 -50 L 22 -50');
    if(title){ const n=String(title).length; TX(g.cover,4,-103,String(title),+Math.min(20,66/(n*.6)).toFixed(1),{font:'Podkova', fill:'var(--ink)'}); }
    g.insideAt=[0,-76]; g.inside=el(g,'g',{transform:'translate(0 -76)'},'opacity:0');
    return g;
  }
  g.cover=el(g,'g'); g.pages=el(g,'g');
  P(g.cover,'M -118 -2 L -114 -150 L 114 -150 L 118 -2 Z',tone);
  P(g.pages,'M -112 -6 L -109 -144 Q -56 -152 0 -144 L 0 -6 Q -56 -12 -112 -6 Z','var(--white)');
  P(g.pages,'M 112 -6 L 109 -144 Q 56 -152 0 -144 L 0 -6 Q 56 -12 112 -6 Z','var(--white)');
  Ld(g.pages,'M 0 -144 L 0 -6'); Lm(g.pages,'M -6 -140 L -6 -10');
  { let d=''; for(let i=0;i<9;i++){ const yy=-128+i*13; d+=`M -98 ${yy} L ${-14-(i%3)*10} ${yy} `; if(!hollow||i<1||i>7) d+=`M 14 ${yy} L ${98-(i%2)*14} ${yy} `; } Ld(g.pages,d); }
  g.insideAt=[56,-72];
  if(hollow){ P(g.pages, rrectD(22,-122,68,96,4),'var(--mudXD)','d'); F(g.pages,'M 24 -120 L 88 -120 L 82 -112 L 30 -112 Z','var(--hM)'); Ld(g.pages,'M 22 -122 L 30 -112 M 90 -122 L 82 -112'); }
  g.inside=el(g,'g',{transform:'translate(56 -72)'});
  return g;
};

/* ---- бутиль для кулера ---- */
// waterBottle(p,x,y,s,{level=.75}) — 19-літрова бутиль стоячи, (0,0) — низ посередині, ≈ 96 × 168; level — рівень води 0…1. g.water, g.inside — група у воді
// ((0,0) — g.insideAt, нижня третина бутлі; предмет за склом), g.cap.
function waterBottle(parent,x,y,s,o={}){
  const {level=.75, lw=LWc} = o, f=_f121;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(0,2,50,5),'var(--landDk)');
  const BT='M -40 -4 Q -48 -4 -48 -14 L -48 -112 Q -48 -132 -24 -138 L -14 -144 L -14 -156 L 14 -156 L 14 -144 L 24 -138 Q 48 -132 48 -112 L 48 -14 Q 48 -4 40 -4 Z';
  P(g,BT,'var(--waterLt)');
  const wy=f(-6-128*Math.max(0,Math.min(1,level)));
  { const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'path',{d:BT}); const w=el(g,'g',{'clip-path':`url(#${id})`}); g.water=w;
    F(w, rectD(-50,wy,100,200),'var(--water)'); Ld(w,`M -50 ${wy} Q -24 ${wy-4} 0 ${wy} Q 24 ${wy+4} 50 ${wy}`);
    g.insideAt=[0,-40]; g.inside=el(w,'g',{transform:'translate(0 -40)'}); }
  Ld(g,'M -48 -40 Q 0 -32 48 -40 M -48 -48 Q 0 -40 48 -48 M -48 -90 Q 0 -82 48 -90 M -48 -98 Q 0 -90 48 -98');
  Lm(g,'M -38 -118 L -38 -60 M -38 -30 L -38 -18');
  g.cap=el(g,'g'); P(g.cap, rrectD(-17,-166,34,14,3),'var(--glass)'); Lm(g.cap,'M -12 -161 L 6 -161');
  P(g,BT,'none');
  return g;
}

/* ---- настільна гра ---- */
// boardGame(p,x,y,s,{open=true, lift=0, title='GAME', tone='var(--accent)'}) — коробка в три чверті, (0,0) — низ передньої стінки посередині, ≈ 260 × 120.
// open — дошка з клітинками й фішками (g.board, g.pieces); інакше кришка з написом (g.lid). pose.lift 0…1 — дошка (або кришка) піднімається на 80, під нею тайник:
// g.inside — група в тайнику ((0,0) — центр дна, g.insideAt).
function boardGame(parent,x,y,s,o={}){
  const {open=true, lift=0, title='GAME', tone='var(--accent)', lw=LWc} = o, f=_f121;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(10,2,140,6),'var(--landDk)');
  const TOP='M -120 -40 L -84 -104 L 156 -104 L 120 -40 Z';
  P(g,TOP,'var(--ironXD)'); F(g,'M -112 -44 L -82 -98 L 148 -98 L 118 -44 Z','var(--mudXD)');
  g.insideAt=[18,-72]; g.inside=el(g,'g',{transform:'translate(18 -72)'});
  P(g,'M 120 -40 L 156 -104 L 156 -64 L 120 0 Z',tone); P(g, rectD(-120,-40,240,40),tone);
  g.board=el(g,'g');
  if(open){ P(g.board,TOP,'var(--hL)');
    let d='';
    const pt=(u,v)=>[f(-120+u*240+v*36), f(-40-v*64)];
    for(let i=0;i<8;i++) for(let j=0;j<4;j++) if((i+j)%2===0){ const p1=pt(i/8,j/4), p2=pt((i+1)/8,j/4), p3=pt((i+1)/8,(j+1)/4), p4=pt(i/8,(j+1)/4); d+=`M ${p1[0]} ${p1[1]} L ${p2[0]} ${p2[1]} L ${p3[0]} ${p3[1]} L ${p4[0]} ${p4[1]} Z `; }
    F(g.board,d,'var(--hD)'); P(g.board,TOP,'none');
    g.pieces=[]; for(const [u,v,t] of [[.18,.3,'var(--accent)'],[.32,.7,'var(--accent)'],[.6,.4,'var(--ink)'],[.78,.75,'var(--ink)'],[.47,.15,'var(--white)']]){
      const [px,py]=pt(u,v), q=el(g.board,'g'); g.pieces.push(q);
      F(q, ellD(px,py+2,9,3),'var(--landDk)'); P(q,`M ${px-7} ${py} L ${px-3} ${py-14} L ${px+3} ${py-14} L ${px+7} ${py} Z`,t); P(q, circleD(px,py-17,5),t); } }
  else { g.lid=g.board; P(g.board,'M -124 -38 L -86 -108 L 160 -108 L 124 -38 Z',tone); P(g.board, rectD(-124,-38,248,10),tone,'d');
    const n=String(title).length; if(n) TX(g.board,18,-64,String(title),+Math.min(28,150/(n*.62)).toFixed(1),{font:'Podkova', fill:'var(--white)'}); g.pieces=[]; }
  if(open) g.lid=null;
  Ld(g,'M -120 -30 L 120 -30'); const n=String(title).length;
  if(n && open) TX(g,0,-11,String(title),+Math.min(22,190/(n*.62)).toFixed(1),{font:'Podkova', fill:'var(--white)'});
  let lv=0; _pose(g,'lift',()=>lv,v=>{ lv=Math.max(0,Math.min(1,+v||0)); g.board.setAttribute('transform',`translate(0 ${f(-80*lv)})`); }); g.pose.lift=lift;
  return g;
}

/* ---- мікрофон-«жучок» ---- */
// bugMic(p,x,y,s,{wire=true, rot=0}) — голівка з сірникову голівку: (0,0) — центр голівки (r 6), корпус донизу, дротик хвилькою ≈ 70; g.head, g.wire, g.led (opacity).
function bugMic(parent,x,y,s,o={}){
  const {wire=true, rot=0, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot);
  g.wire=el(g,'g',{},wire?'':'opacity:0'); limb(g.wire,'M 0 18 Q 10 30 0 40 Q -12 52 2 62 Q 12 70 6 78','var(--ironXD)',1.2);
  P(g, rrectD(-3.4,4,6.8,15,2),'var(--ironXD)'); P(g, rectD(-4.4,3,8.8,4),'var(--ironD)','d');
  g.head=el(g,'g'); P(g.head, circleD(0,0,6),'var(--ironL)'); Ld(g.head,'M -4 -2.6 L 4 -2.6 M -5.2 .6 L 5.2 .6 M -4 3.6 L 4 3.6');
  g.led=el(g,'g'); F(g.led, circleD(0,12,1.4),'var(--accent)');
  return g;
}

/* ---- концертна колонка-стек ---- */
// speakerStack(p,x,y,s,{waves=false, flip}) — 2 × 2 басові кабінети + рупорний зверху на кейсі з колесами, (0,0) — земля посередині, ≈ 176 × 310; хвилі праворуч.
// g.cones — 4 динаміки (центри g.coneAt[i]); pose.boom 0…1 — «вибухають» динаміки (у live(): sp.pose.boom = Math.abs(Math.sin(g * 30))) · g.waves (opacity 0 без waves), g.waveArcs, g.waveAt.
function speakerStack(parent,x,y,s,o={}){
  const {waves=false, flip=false, lw=LWc} = o, f=_f121;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  F(b, ellD(0,0,96,5),'var(--landDk)');
  P(b, rrectD(-86,-28,172,20,3),'var(--ironD)'); for(const wx of [-70,70]) P(b, circleD(wx,-6,6),'var(--ironXD)','d');
  g.cones=[]; g.coneAt=[];
  for(const [cx0,cy0] of [[-44,-84],[44,-84],[-44,-196],[44,-196]]){
    P(b, rrectD(cx0-42,cy0-56,84,112,4),'var(--ironXD)'); F(b, circleD(cx0-32,cy0-46,2.4)+' '+circleD(cx0+32,cy0-46,2.4)+' '+circleD(cx0-32,cy0+46,2.4)+' '+circleD(cx0+32,cy0+46,2.4),'var(--ironM)');
    P(b, circleD(cx0,cy0+8,31),'var(--ironM)','d');
    const q=el(b,'g'); g.cones.push(q); g.coneAt.push(`${cx0} ${cy0+8}`);
    P(q, circleD(cx0,cy0+8,26),'var(--ironD)'); Ld(q, circleD(cx0,cy0+8,18)); P(q, circleD(cx0,cy0+8,8),'var(--ironL)','d'); Lm(q,`M ${cx0-14} ${cy0-6} Q ${cx0-8} ${cy0-12} ${cx0} ${cy0-13}`);
    P(b, rrectD(cx0-10,cy0-48,20,10,3),'var(--ironD)','d'); }
  P(b, rrectD(-88,-308,176,52,4),'var(--ironXD)');
  for(const hx of [-44,44]){ P(b,`M ${hx-30} -298 L ${hx+30} -298 L ${hx+12} -270 L ${hx-12} -270 Z`,'var(--ironD)','d'); F(b, rectD(hx-8,-282,16,8),'var(--ironXD)'); }
  g.waveAt=[flip?-100:100,-150];
  g.waves=el(b,'g',{},waves?'':'opacity:0'); g.waveArcs=[];
  for(const r1 of [40,70,100]){ const q=el(g.waves,'g'); g.waveArcs.push(q);
    limb(q,`M ${f(90+r1*.5)} ${f(-150-r1*.86)} A ${r1} ${r1} 0 0 1 ${f(90+r1*.5)} ${f(-150+r1*.86)}`,'var(--white)',1.6); }
  let bv=0; _pose(g,'boom',()=>bv,v=>{ bv=Math.max(0,Math.min(1,+v||0)); const k=f(100+bv*8)/100;
    g.cones.forEach((q,i)=>{ const [cx,cy]=g.coneAt[i].split(' ').map(Number); q.setAttribute('transform',`translate(${cx} ${cy}) scale(${k}) translate(${-cx} ${-cy})`); }); });
  return g;
}

/* ---- колісний бронетранспортер 1990-х ---- */
// apc(p,x,y,s,{tone='var(--leafDk)', flip, hatch=false}) — без знаків, збоку, ніс праворуч, (0,0) — земля під серединою, ≈ 360 × 150 (як tank); 4 колеса.
// g.hull · g.wheels (g.wheelAt — центри, крутити навколо них) · g.turret (башточка з кулеметом) · g.barrel (навколо g.barrelAt) · g.hatch (кришка люка; hatch:true — відчинена).
function apc(parent,x,y,s,o={}){
  const {tone='var(--leafDk)', flip=false, hatch=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  F(b, ellD(0,0,170,5),'var(--landDk)');
  g.wheels=[]; g.wheelAt=[];
  for(const wx of [-118,-44,44,118]){ const q=el(b,'g'); g.wheels.push(q); g.wheelAt.push(`${wx} -27`);
    P(q, circleD(wx,-27,27),'var(--glass)'); P(q, circleD(wx,-27,12),'var(--ironM)','d'); F(q, circleD(wx,-27,3),'var(--ironXD)');
    Ld(q,`M ${wx-20} -27 L ${wx-14} -27 M ${wx+14} -27 L ${wx+20} -27 M ${wx} -47 L ${wx} -41 M ${wx} -13 L ${wx} -7`); }
  g.hull=el(b,'g');
  const HULL='M -178 -48 L -182 -92 L -160 -114 L 112 -114 L 180 -82 L 172 -48 Q 160 -38 144 -40 L -156 -40 Q -172 -40 -178 -48 Z';
  P(g.hull,HULL,tone);
  for(const wx of [-118,-44,44,118]) F(g.hull,`M ${wx-34} -40 Q ${wx-32} -66 ${wx} -66 Q ${wx+32} -66 ${wx+34} -40 Z`,'var(--ironXD)');
  P(g.hull,HULL,'none'); for(const wx of [-118,-44,44,118]) Ld(g.hull,`M ${wx-34} -41 Q ${wx-32} -66 ${wx} -66 Q ${wx+32} -66 ${wx+34} -41`);
  Ld(g.hull,'M -180 -76 L 176 -76 M 112 -114 L 108 -76');
  P(g.hull, rectD(-24,-108,46,30),tone,'d'); Ld(g.hull,'M -1 -108 L -1 -78'); P(g.hull, rrectD(14,-98,5,10,2),'var(--ironD)','d');
  for(const vx of [-140,-100,60,96]) P(g.hull, rrectD(vx,-108,18,8,2),'var(--glass)','d');
  P(g.hull, rrectD(148,-90,14,8,2),'var(--hL)','d'); limb(g.hull,'M -176 -102 L -192 -112','var(--ironD)',3);
  P(g.hull, rectD(-150,-122,70,8),'var(--ironD)','d'); Ld(g.hull,'M -136 -122 L -136 -114 M -96 -122 L -96 -114');
  g.turret=el(b,'g'); g.barrelAt='34 -136';
  g.barrel=el(g.turret,'g'); P(g.barrel, rrectD(30,-140,104,7,3),'var(--ironD)'); P(g.barrel, rrectD(124,-142,14,11,2),'var(--ironXD)','d');
  P(g.turret,'M -52 -114 L -46 -146 Q -10 -154 30 -146 L 40 -114 Z',tone); Ld(g.turret,'M -48 -130 L 36 -130');
  g.hatch=el(b,'g'); g.hatchAt='-40 -148';
  P(g.hatch, rrectD(-40,-154,36,8,3),tone,'d');
  if(hatch) g.hatch.setAttribute('transform','rotate(-100 -40 -148)');
  return g;
}

/* ---- храм Чавін у розрізі ---- */
// chavinTemple(p,x,y,s,{galleries=1, cut=true, under=true}) — камʼяна платформа-храм (дві тераси, святилище згори, чорно-білий портал), підземні галереї в розрізі;
// (0,0) — земля посередині, ≈ 740 × 470 (x −370 … 370, y −320 … 150; під землею — смуга ґрунту до y 150, under:false — без неї).
// pose.galleries 0…1 — галереї «промальовуються» від входу (g.galleries, g.galleryLines); g.heads — камʼяні голови-шипи на стіні, g.head — велика (центр g.headAt) · g.portal.
function chavinTemple(parent,x,y,s,o={}){
  const {galleries=1, cut=true, under=true, lw=LWc} = o, f=_f121;
  const g=G(parent,x,y,s,{},lw);
  if(under){ P(g, rectD(-370,0,740,150),'var(--soil)'); Ld(g,'M -370 104 Q 0 96 370 108'); }
  const course=(x0,x1,y0,y1,step=20)=>{ let d=''; for(let yy=y1-step,k=0; yy>y0+2; yy-=step,k++){ d+=`M ${x0} ${yy} L ${x1} ${yy} `; for(let xx=x0+(k%2?22:44); xx<x1-6; xx+=44) d+=`M ${xx} ${yy} L ${xx} ${yy+step} `; } return d; };
  P(g, rectD(-350,-130,700,130),'var(--stone)'); Ld(g, course(-350,350,-130,0));
  P(g, rectD(-270,-250,540,120),'var(--stone)'); Ld(g, course(-270,270,-250,-130));
  F(g, rectD(-354,-134,708,8),'var(--hM)'); P(g, rectD(-354,-134,708,8),'none','d'); F(g, rectD(-274,-254,548,8),'var(--hM)'); P(g, rectD(-274,-254,548,8),'none','d');
  P(g, rectD(-90,-316,180,62),'var(--wall2)'); P(g, rectD(-100,-322,200,10),'var(--hM)','d'); P(g, rectD(-18,-300,36,46),'var(--night3)','d');
  // галереї (розріз): від порталу вглиб і вниз
  g.galleries=el(g,'g',{},cut?'':'opacity:0');
  if(!under){ const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'path',{d:rectD(-370,-330,740,330)}); g.galleries.setAttribute('clip-path',`url(#${id})`); }
  const GD=['M 0 -20 L 0 60 L -250 60 L -250 -60 L -150 -60','M 0 60 L 220 60 L 220 -60 L 120 -60 L 120 -180','M -250 0 L -310 0','M 220 0 L 300 0 L 300 100','M -80 60 L -80 110 L 60 110'];
  g.galleryLines=_tube121(g.galleries,GD,'var(--night3)',22);
  let gv=0; _pose(g,'galleries',()=>gv,v=>{ gv=Math.max(0,Math.min(1,+v||0)); g.galleryLines.forEach((t,i)=>t.set(Math.max(0,Math.min(1,gv*1.6-i*.15)))); }); g.pose.galleries=galleries;
  // чорно-білий портал
  g.portal=el(g,'g');
  P(g.portal, rectD(-40,-108,80,108),'var(--night3)');
  P(g.portal, rectD(-52,-108,16,108),'var(--ink)'); P(g.portal, rectD(36,-108,16,108),'var(--white)'); Ld(g.portal,'M -52 -60 L -36 -60 M 36 -60 L 52 -60');
  P(g.portal, rectD(-64,-124,128,18),'var(--hM)'); Ld(g.portal,'M -50 -115 L -30 -115 M -10 -115 L 10 -115 M 30 -115 L 50 -115');
  // голови-шипи
  const head=(q,hx,hy,k)=>{ P(q, rectD(hx-6*k,hy-4*k,12*k,10*k),'var(--hM)','d');
    P(q,`M ${hx-16*k} ${hy} Q ${hx-17*k} ${hy-22*k} ${hx} ${hy-24*k} Q ${hx+17*k} ${hy-22*k} ${hx+16*k} ${hy} Q ${hx+14*k} ${hy+18*k} ${hx} ${hy+20*k} Q ${hx-14*k} ${hy+18*k} ${hx-16*k} ${hy} Z`,'var(--stone)');
    for(const sx of [-1,1]){ P(q, circleD(f(hx+sx*7*k),f(hy-6*k),f(4.6*k)),'var(--white)','d'); F(q, circleD(f(hx+sx*7*k),f(hy-6*k),f(2.2*k)),'var(--ink)'); }
    Ld(q,`M ${f(hx-9*k)} ${f(hy+8*k)} Q ${hx} ${f(hy+12*k)} ${f(hx+9*k)} ${f(hy+8*k)} M ${f(hx-3*k)} ${f(hy-2*k)} L ${f(hx-4*k)} ${f(hy+3*k)} L ${f(hx+4*k)} ${f(hy+3*k)} L ${f(hx+3*k)} ${f(hy-2*k)}`);
    P(q,`M ${f(hx-6*k)} ${f(hy+9*k)} L ${f(hx-4.6*k)} ${f(hy+15*k)} L ${f(hx-3.2*k)} ${f(hy+9.6*k)} Z M ${f(hx+6*k)} ${f(hy+9*k)} L ${f(hx+4.6*k)} ${f(hy+15*k)} L ${f(hx+3.2*k)} ${f(hy+9.6*k)} Z`,'var(--white)','d'); };
  g.heads=[]; for(const [hx,k] of [[-210,1],[-130,1],[110,1]]){ const q=el(g,'g'); g.heads.push(q); head(q,hx,-196,k); }
  g.head=el(g,'g'); g.heads.push(g.head); g.headAt=[200,-192]; head(g.head,200,-192,1.8);
  return g;
}

/* ---- факс 2000 року ---- */
// faxMachine(p,x,y,s,{text='I RESIGN', paper=0, sub=true}) — офісний факс спереду-збоку, (0,0) — стіл під серединою, ≈ 250 × 110 (з аркушем угорі — до y −250).
// pose.paper 0…1 — аркуш виїжджає вгору зі щілини (видно 0…170): T(fx.pose, {paper: 1, duration: 2}, at). g.paper (аркуш, клип по щілині), g.text — напис,
// g.led — індикатор прийому (opacity), g.handset, g.tray (вхідні аркуші ззаду).
function faxMachine(parent,x,y,s,o={}){
  const {text='I RESIGN', paper=0, sub=true, lw=LWc} = o, f=_f121;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(0,2,128,6),'var(--landDk)');
  g.tray=el(g,'g'); P(g.tray,'M 20 -74 L 40 -140 L 110 -136 L 96 -70 Z','var(--white)'); Ld(g.tray,'M 42 -128 L 98 -125 M 44 -120 L 92 -117');
  const SL=-78, PH=170;
  { const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'path',{d:rectD(-90,SL-400,140,400)}); const cw=el(g,'g',{'clip-path':`url(#${id})`});
    g.paper=el(cw,'g'); P(g.paper, rectD(-70,-PH,100,PH),'var(--white)');
    const n=String(text).length; g.text=TX(g.paper,-20,-PH+28,String(text),+Math.min(17,84/(Math.max(1,n)*.6)).toFixed(1),{font:'Golos Text', fill:'var(--ink)', weight:800});
    if(sub) Ld(g.paper,`M -58 ${-PH+46} L 18 ${-PH+46} M -58 ${-PH+58} L 10 ${-PH+58} M -58 ${-PH+70} L 16 ${-PH+70} M -58 ${-PH+92} Q -48 ${-PH+82} -40 ${-PH+94} Q -32 ${-PH+102} -24 ${-PH+88}`); }
  P(g,'M -122 0 L -122 -52 Q -120 -68 -102 -72 L 70 -84 Q 104 -86 116 -62 L 124 0 Z','var(--hL)');
  P(g,'M -108 -70 L 70 -82 Q 98 -84 108 -64 L -110 -52 Z','var(--ironL)','d');
  P(g, rrectD(-80,SL-3,110,7,3),'var(--ironXD)','d');
  P(g, rrectD(30,-62,52,14,3),'var(--waterLt)','d'); Ld(g,'M 36 -55 L 60 -55');
  { let d=''; for(let r=0;r<3;r++) for(let c=0;c<4;c++) d+=rrectD(-40+c*16,-48+r*12,12,8,2)+' '; P(g,d,'var(--white)','d'); }
  g.led=el(g,'g'); P(g.led, circleD(96,-40,4),'var(--accent)','d');
  P(g, rectD(-122,-22,246,22),'var(--hM)','d'); P(g, rrectD(-30,-16,90,8,3),'var(--ironXD)','d');
  g.handset=el(g,'g'); P(g.handset,'M -120 -58 Q -128 -66 -118 -72 L -78 -76 Q -66 -76 -70 -66 L -76 -62 L -104 -60 Z','var(--ironD)'); Lm(g.handset,'M -112 -68 L -86 -71');
  limb(g,'M -122 -50 Q -136 -44 -128 -36 Q -120 -30 -132 -24 Q -142 -16 -132 -10','var(--ironD)',1.6);
  let pv=0; _pose(g,'paper',()=>pv,v=>{ pv=Math.max(0,Math.min(1,+v||0)); g.paper.setAttribute('transform',`translate(0 ${f(SL+PH*(1-pv))})`); }); g.pose.paper=paper;
  return g;
}

/* ======================================================================================================
   Kit 1.22.0 — відео 13 «Kinmen: odd days» (Кіньмень, 1958–79). Нових кольорів, товщин і шрифтів немає; старе не змінено — код лише дописано.
   ====================================================================================================== */

/* ---- артснаряд 1950-х ---- */
// artilleryShell(p,x,y,s,{rot, flip, tone:'steel'|'rust', leaflet=false, casing=false}) — снаряд збоку, ніс праворуч, (0,0) — центр дна, ≈ 160 × 44.
// Корпус ironM (rust — mud з плямами mudD), мідний поясок mudLt, оживальний ніс, підривник ironD. leaflet — агітаційний: шов посередині, верхня половина — g.top
// (відкинути: T(sh.top, {rotation: -40, svgOrigin: '0 0'}, at); вісь g.topAt = [0,0] — задній край шва), усередині g.scroll — згорнутий сувій paper.
// casing — порожня гільза без носа (відкритий торець). Групи: g.body, g.band, g.nose, g.fuze, g.top, g.scroll.
function artilleryShell(parent,x,y,s,o={}){
  const {rot=0, flip=false, tone='steel', leaflet=false, casing=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  const rust=tone==='rust', body=rust?'var(--mud)':'var(--ironM)', R=22, L=92;
  const SP=[[34,-12,6,3.4],[58,9,8,4],[76,-7,4.5,3],[44,15,4,2.4],[84,12,5,2.6],[7,-9,3.5,2.6],[66,-16,5,2.2],[30,8,3,2]];
  const spots=(q,half)=>{ if(rust) for(const [sx,sy,rx,ry] of SP) if(half==='all' || (sy<0)===(half==='top')) F(q, ellD(sx,sy,rx,ry),'var(--mudD)'); };
  const halfEll=(rx,ry,top)=>`M ${L-rx} 0 A ${rx} ${ry} 0 0 ${top?1:0} ${L+rx} 0 Z`;
  const cap=(q,top)=>{ if(!casing) return; P(q, halfEll(6,R,top), body); F(q, halfEll(3.6,R-3.5,top),'var(--ironXD)'); };
  g.scroll=el(b,'g');
  if(leaflet){
    P(g.scroll, rrectD(8,-13,80,26,5),'var(--paper)'); P(g.scroll, ellD(12,0,4.5,13),'var(--paper)','d');
    Ld(g.scroll,'M 12 -6 Q 15 0 12 6 M 12 -2 Q 13.5 0 12 2'); Ld(g.scroll,'M 46 -13 L 46 13 M 50 -13 L 50 13');
  }
  g.body=el(b,'g');
  if(leaflet){ P(g.body,`M 0 0 L ${L} 0 L ${L} ${R} L 2 ${R} L 0 ${R-2} Z`, body); spots(g.body,'bot'); Ld(g.body,`M 4 3 L ${L-2} 3`); cap(g.body,false); }
  else { P(g.body,`M 0 ${-R+2} L 2 ${-R} L ${L} ${-R} L ${L} ${R} L 2 ${R} L 0 ${R-2} Z`, body); spots(g.body,'all'); Lm(g.body,`M 30 ${-R+6} L ${L-4} ${-R+6}`);
    if(casing){ cap(g.body,true); cap(g.body,false); } }
  Ld(g.body,`M 4 ${leaflet?0:-R+2} L 4 ${R-2}`);
  g.band=el(b,'g');
  if(leaflet){ P(g.band, rectD(12,0,12,R+1),'var(--mudLt)'); Ld(g.band,`M 16 0 L 16 ${R+1} M 20 0 L 20 ${R+1}`); }
  else { P(g.band, rectD(12,-R-1,12,2*R+2),'var(--mudLt)'); Ld(g.band,`M 16 ${-R-1} L 16 ${R+1} M 20 ${-R-1} L 20 ${R+1}`); }
  g.nose=el(b,'g'); g.fuze=el(b,'g');
  if(!casing){
    P(g.nose,`M ${L} ${-R} Q ${L+38} ${-R+2} 146 -7 L 146 7 Q ${L+38} ${R-2} ${L} ${R} Z`, body);
    if(rust){ F(g.nose, ellD(112,-8,5,3),'var(--mudD)'); F(g.nose, ellD(124,8,4,2.4),'var(--mudD)'); }
    Lm(g.nose,`M ${L+6} ${-R+6} Q 120 -15 136 -9`); Ld(g.nose,`M ${L+4} ${-R+1} L ${L+4} ${R-1}`);
    P(g.fuze,'M 146 -7.5 L 153 -6 Q 160 -3.5 160 0 Q 160 3.5 153 6 L 146 7.5 Z','var(--ironD)'); Ld(g.fuze,'M 150 -6.8 L 150 6.8'); Lm(g.fuze,'M 152 -3.6 L 156 -2.4');
  }
  g.topAt=[0,0];
  g.top=el(b,'g');
  if(leaflet){
    P(g.top,`M 0 0 L 0 ${-R+2} L 2 ${-R} L ${L} ${-R} L ${L} 0 Z`, body); spots(g.top,'top'); Lm(g.top,`M 30 ${-R+6} L ${L-4} ${-R+6}`);
    Ld(g.top,`M 4 -3 L ${L-2} -3 M 4 ${-R+2} L 4 0`); cap(g.top,true);
    P(g.top, rectD(12,-R-1,12,R+1),'var(--mudLt)'); Ld(g.top,`M 16 ${-R-1} L 16 0 M 20 ${-R-1} L 20 0`);
  }
  return g;
}

/* ---- китайський ніж-сікач ---- */
// cleaver(p,x,y,s,{rot, flip}) — прямокутне лезо ≈ 120 × 56 ironL з риской уздовж леза, руків'я wood 50 × 14 з двома заклепками; (0,0) — кінець руків'я (крутити навколо нього),
// лезо праворуч, обух угорі; ≈ 172 × 56 (y −14 … 42). У руку фігурці: cleaver(fig.hand, 0, 0, .4, {rot, lw: LWc / sФігурки}). Групи: g.blade, g.handle.
function cleaver(parent,x,y,s,o={}){
  const {rot=0, flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  g.blade=el(b,'g');
  P(g.blade,'M 52 -14 L 168 -14 Q 172 -14 172 -10 L 172 37 Q 171 42 165 42 L 57 42 Q 52 42 52 37 Z','var(--ironL)');
  Ld(g.blade,'M 52 30 L 172 30'); Lm(g.blade,'M 60 35.5 L 164 35.5'); Lm(g.blade,'M 60 -9 L 120 -9');
  g.handle=el(b,'g');
  P(g.handle, rrectD(0,-7,50,14,6),'var(--wood)'); Lm(g.handle,'M 7 -3 L 40 -3');
  P(g.handle, circleD(16,0,2.4),'var(--ironL)','d'); P(g.handle, circleD(34,0,2.4),'var(--ironL)','d');
  P(g.handle, rrectD(46,-8.5,8,17,2),'var(--ironD)','d');
  return g;
}

/* ---- ковадло на пні ---- */
// anvil(p,x,y,s) — ковадло ironD з рогом ліворуч на дерев'яному пні; (0,0) — середина низу пня, ≈ 172 × 118 (ріг до x −112, п'ята до 60; робоча поверхня y −118).
// g.top — група на робочій поверхні ((0,0) — її середина, g.topAt = [0,−118]): предмет ставити низом на y 0 · g.stump · g.anvil.
function anvil(parent,x,y,s,o={}){
  const {lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(0,0,62,6),'var(--landDk)');
  g.stump=el(g,'g');
  P(g.stump,'M -50 0 L -45 -70 L 45 -70 L 50 0 Z','var(--wood)'); Ld(g.stump,'M -30 -6 L -27 -58 M 8 -4 L 10 -60 M 32 -10 L 30 -50');
  P(g.stump, ellD(0,-70,45,7),'var(--woodLt)','d'); Ld(g.stump, ellD(0,-70,26,4));
  g.anvil=el(g,'g');
  P(g.anvil,'M -40 -68 L -32 -84 L 32 -84 L 40 -68 Z','var(--ironD)');
  P(g.anvil,'M -20 -84 L -15 -100 L 15 -100 L 20 -84 Z','var(--ironD)');
  P(g.anvil,'M -48 -118 L 60 -118 L 60 -100 L 30 -98 L -28 -98 Q -46 -98 -60 -104 Q -86 -110 -112 -114 Q -86 -118 -48 -118 Z','var(--ironD)');
  Lm(g.anvil,'M -44 -114 L 54 -114'); Ld(g.anvil,'M 40 -118 L 40 -112 L 46 -112 L 46 -118');
  g.topAt=[0,-118]; g.top=el(g,'g',{transform:'translate(0 -118)'});
  return g;
}

/* ---- горно ---- */
// forge(p,x,y,s,{smoke=true}) — цегляне горно: короб stone 180 × 112 з кам'яним бортиком, жар і вогонь угорі (як campfire), зольник-арка спереду; (0,0) — земля посередині,
// ≈ 192 × 215 (вогонь до y −215, дим до y −316). Групи: g.flame (полум'я над жаром, (0,0) групи — y −116; гойдати/гасити), g.smoke (smoke:false — порожня), g.coals, g.box.
function forge(parent,x,y,s,o={}){
  const {smoke=true, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw);
  F(g, ellD(0,0,104,7),'var(--landDk)');
  g.smoke=el(g,'g'); if(smoke) blob(g.smoke,[[10,-200,14],[22,-226,18],[6,-258,22],[26,-290,26]],'var(--smoke2)');
  g.flame=el(g,'g',{transform:'translate(0 -116)'});
  P(g.flame,'M -43 -7 Q -50 -50 -22 -76 Q -22 -50 -7 -43 Q -4 -83 14 -97 Q 11 -58 29 -47 Q 40 -65 36 -79 Q 61 -47 43 -7 Z','var(--hL)');
  P(g.flame,'M -22 -7 Q -25 -32 -9 -49 Q 0 -31 7 -27 Q 11 -45 22 -52 Q 31 -27 20 -7 Z','var(--white)','d');
  g.box=el(g,'g');
  P(g.box, rectD(-90,-112,180,112),'var(--stone)');
  { let d=''; for(let yy=-92,k=0; yy<0; yy+=20,k++){ d+=`M -90 ${yy} L 90 ${yy} `; for(let xx=-90+(k%2?18:36); xx<88; xx+=36) d+=`M ${xx} ${yy} L ${xx} ${yy+20} `; } Ld(g.box,d); }
  P(g.box, archD(-30,-70,60,70),'var(--night3)'); F(g.box,'M -24 0 Q -12 -14 0 -10 Q 12 -16 24 0 Z','var(--ember)');
  g.coals=el(g,'g');
  P(g.coals,'M -70 -112 Q -56 -128 -38 -122 Q -20 -132 0 -124 Q 20 -132 40 -123 Q 58 -128 70 -112 Z','var(--ember)','d');
  F(g.coals, ellD(-30,-118,7,3),'var(--flameLt)'); F(g.coals, ellD(18,-119,8,3),'var(--flameLt)');
  P(g.box, rectD(-96,-118,192,12),'var(--hM)','d'); Ld(g.box,'M -48 -118 L -48 -106 M 0 -118 L 0 -106 M 48 -118 L 48 -106');
  return g;
}

/* ---- ракета AIM-9 Sidewinder ---- */
// aim9(p,x,y,s,{rot, flip}) — ракета «повітря–повітря» збоку: тонка труба ironL 150 × 10 (разом зі склом головки), скляна головка glass, 4 малі трикутні рулі біля носа,
// крила з «роллеронами» (коліщатами) біля хвоста; ніс праворуч, (0,0) — центр, ≈ 154 × 44. Під крило літака — s ≈ .5. Групи: g.seeker, g.fins (верхні й нижні рулі та крила, за трубою),
// g.finsNear (ближні, на трубі), g.rollerons, g.body, g.flame (вихлоп за соплом, opacity 0 — показати при пуску; сопло g.nozzleAt = [−79,0]).
function aim9(parent,x,y,s,o={}){
  const {rot=0, flip=false, lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw,rot), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  g.nozzleAt=[-79,0];
  g.flame=el(b,'g',{},'opacity:0');
  P(g.flame,'M -79 -4 Q -104 -6 -128 0 Q -104 6 -79 4 Z','var(--flame)'); P(g.flame,'M -79 -2.4 Q -96 -3 -110 0 Q -96 3 -79 2.4 Z','var(--flameLt)','d');
  g.fins=el(b,'g'); g.rollerons=el(b,'g');
  for(const sg of [-1,1]){
    P(g.fins,`M -72 ${5*sg} L -66 ${21*sg} L -52 ${21*sg} L -40 ${5*sg} Z`,'var(--ironL)');
    P(g.fins,`M 42 ${5*sg} L 48 ${15*sg} L 56 ${5*sg} Z`,'var(--ironL)');
    P(g.rollerons, circleD(-66,21*sg,3.6),'var(--ironD)','d'); Lm(g.rollerons,`M -68 ${21*sg} L -64 ${21*sg}`);
  }
  g.body=el(b,'g');
  P(g.body, rectD(-79,-4,4,8),'var(--ironD)','d');
  P(g.body, rectD(-75,-5,138,10),'var(--ironL)');
  P(g.body, rectD(20,-5,6,10),'var(--sun)','d'); P(g.body, rectD(-12,-5,5,10),'var(--mudLt)','d');
  Ld(g.body,'M 36 -5 L 36 5 M -30 -5 L -30 5'); Lm(g.body,'M -70 -2.4 L 18 -2.4 M 28 -2.4 L 60 -2.4');
  g.finsNear=el(b,'g');
  P(g.finsNear, rectD(-72,-1.4,32,2.8),'var(--ironM)','d'); P(g.finsNear, rectD(42,-1.2,14,2.4),'var(--ironM)','d');
  g.seeker=el(b,'g');
  P(g.seeker,'M 63 -5 Q 75 -5 75 0 Q 75 5 63 5 Z','var(--glass)'); Lm(g.seeker,'M 66 -2.6 Q 70 -2.6 71.5 -1');
  return g;
}

/* ======================================================================================================
   Kit 1.23.0 — відео 14 «Checkpoint Charlie» (Берлін, 1961). Нових кольорів, товщин і шрифтів немає; старе не змінено — код лише дописано
   (у tank — тільки рядок-диспетчер для model, як в aircraft у 1.6.0 / 1.16.0: без model старий танк малюється тим самим кодом).
   ====================================================================================================== */
const _f123=v=>Math.round(v*100)/100;
// колючий дріт: горизонтальна нитка y від x0 до x1 з «їжачками» через step
function _barb123(q,x0,x1,y,step=16){ const f=_f123; let d=`M ${x0} ${y} L ${x1} ${y} `;
  for(let xx=x0+step/2; xx<x1; xx+=step) d+=`M ${f(xx-3)} ${f(y-3.4)} L ${f(xx+3)} ${f(y+3.4)} M ${f(xx+3)} ${f(y-3.4)} L ${f(xx-3)} ${f(y+3.4)} `;
  Ld(q,d); }
// рядки тексту, що вміщуються в maxCh символів (жадібно по словах)
function _wrap123(text,maxCh){ const out=[]; let cur='';
  for(const w of String(text).split(/\s+/).filter(Boolean)){ if(cur && (cur+' '+w).length>maxCh){ out.push(cur); cur=w; } else cur=cur?cur+' '+w:w; }
  if(cur) out.push(cur); return out.length?out:['']; }

/* ---- Берлінський мур 1961–62 ---- */
// berlinWall(p,x,y,w=1200,{strip=false, s=1}) — ранній мур із бетонних блоків, вигляд спереду; (0,0) — земля посередині, w — довжина (x −w/2 … w/2) у пікселях мура до масштабу s.
// Блоки 5 рядів по 40 (верх y −200 ≈ 2 фігурки з головою), зверху Y-кронштейни з трьома нитками колючого дроту (до y −252).
// strip — «смуга смерті» перед муром: розрівняний пісок y 0 … 86 і ліхтарі на вигнутих стовпах (до y −330).
// Групи: g.wall (блоки), g.brackets, g.wire, g.strip (порожня без strip), g.lamps, g.glow (світло ліхтарів, opacity 0); g.topY = −200, g.wireY = [−222, −238, −252].
function berlinWall(parent,x,y,w=1200,o={}){
  const {strip=false, s=1, lw=LWc} = o, f=_f123;
  const g=G(parent,x,y,s,{},lw), X=w/2, BH=40, ROWS=5, TOP=-BH*ROWS;
  g.topY=TOP; g.wireY=[-222,-238,-252];
  g.strip=el(g,'g');
  if(strip){
    P(g.strip, rectD(-X-40,0,w+80,86),'var(--land)');
    let d=''; for(let r=0;r<4;r++){ const yy=14+r*20; for(let xx=-X-30+(r%2)*22; xx<X+30; xx+=44) d+=`M ${f(xx)} ${yy} L ${f(xx+24)} ${yy} `; } Ld(g.strip,d);
    F(g.strip, rectD(-X-40,0,w+80,5),'var(--landDk)');
  }
  F(g, rectD(-X-6,-2,w+12,5),'var(--landDk)');
  g.wall=el(g,'g');
  P(g.wall, rectD(-X,TOP,w,-TOP),'var(--stone)');
  { const BW=80; let dk='', ln='';
    for(let r=0;r<ROWS;r++){ const y0=-BH*(r+1), off=(r%2)*BW/2;
      if(r) ln+=`M ${-X} ${y0+BH} L ${X} ${y0+BH} `;
      let i=0; for(let xx=-X-off; xx<X; xx+=BW, i++){
        const a=Math.max(-X,xx), b=Math.min(X,xx+BW);
        if(xx>-X) ln+=`M ${f(xx)} ${y0} L ${f(xx)} ${y0+BH} `;
        if((i*7+r*3)%5===0 && b-a>12) dk+=rectD(f(a+1.5),y0+1.5,f(b-a-3),BH-3)+' ';
      } }
    if(dk) F(g.wall,dk,'var(--smoke2)');
    Ld(g.wall,ln);
    let sm=''; for(let xx=-X+50; xx<X-30; xx+=230) sm+=`M ${f(xx)} ${-BH*2+3} q 10 4 22 1 M ${f(xx+110)} ${-BH*4+3} q 8 3 18 0 `; Lm(g.wall,sm);
  }
  P(g.wall, rectD(-X-4,TOP-8,w+8,9),'var(--smoke2)');
  g.brackets=el(g,'g'); g.wire=el(g,'g');
  const n=Math.max(2,Math.round(w/120)), step=w/n;
  for(let i=0;i<=n;i++){ const bx=f(-X+i*step+(i===0?10:i===n?-10:0));
    limb(g.brackets,`M ${bx} ${TOP-6} L ${bx} -222 M ${f(bx-16)} -254 L ${bx} -222 L ${f(bx+16)} -254`,'var(--ironD)',2.4); }
  for(const wy of g.wireY) _barb123(g.wire,-X,X,wy);
  g.lamps=el(g,'g'); g.glow=el(g,'g',{},'opacity:0');
  if(strip){
    const m=Math.max(1,Math.round(w/420)), ls=w/m;
    for(let i=0;i<m;i++){ const lx=f(-X+ls*(i+.5)), by=58;
      F(g.glow,`M ${f(lx+44)} -310 L ${f(lx-10)} ${by+20} L ${f(lx+110)} ${by+20} Z`,'var(--sunHalo)');
      F(g.lamps, ellD(lx,by+2,14,4),'var(--landDk)');
      P(g.lamps,`M ${f(lx-6)} ${by} L ${f(lx-4)} -300 L ${f(lx+4)} -300 L ${f(lx+6)} ${by} Z`,'var(--smoke2)');
      Ld(g.lamps,`M ${lx} ${by-20} L ${lx} -280`);
      limb(g.lamps,`M ${lx} -300 Q ${lx} -330 ${f(lx+24)} -330 L ${f(lx+40)} -326`,'var(--smoke2)',4);
      P(g.lamps,`M ${f(lx+30)} -330 L ${f(lx+58)} -330 Q ${f(lx+58)} -318 ${f(lx+44)} -316 Q ${f(lx+30)} -318 ${f(lx+30)} -330 Z`,'var(--ironD)');
      P(g.lamps, ellD(f(lx+44),-317,10,3),'var(--hL)','d');
    }
  }
  return g;
}

/* ---- будка Checkpoint Charlie ---- */
// checkpointBooth(p,x,y,s,{label='CHECKPOINT', sign, flag=true}) — маленька американська будка 1961 р.: дерев'яна, біла, вікна на три боки, пласкі дах, табличка над дахом,
// мішки з піском навколо низу, флагшток зі стягом США ліворуч. (0,0) — земля посередині будки; будка x −62 … 62, дах y −160, табличка до y −204, прапор до y −290.
// sign — текст окремого знака на двох стовпчиках праворуч (x 112 … 292, низ дошки y −96). Групи: g.booth, g.windows, g.inside (у вікнах, обрізано по склу), g.sandbags, g.label (табличка), g.labelText,
// g.flag (flagPole; g.flag.cloth), g.sign (порожня без sign), g.signText — рядки знака.
function checkpointBooth(parent,x,y,s,o={}){
  const {label='CHECKPOINT', sign=null, flag=true, lw=LWc} = o, f=_f123;
  const g=G(parent,x,y,s,{},lw), k=lw/s;
  F(g, ellD(0,1,120,6),'var(--landDk)');
  g.flag=flag ? flagPole(g,-104,0,1,{stripes:FLAG_US, h:290, w:96, ch:58, amp:5, base:false, lw:k}) : el(g,'g');
  g.booth=el(g,'g');
  P(g.booth, rectD(-58,-150,116,150),'var(--white)');
  { let d=''; for(let yy=-138; yy<0; yy+=12) d+=`M -58 ${yy} L 58 ${yy} `; Ld(g.booth,d); }
  F(g.booth, rectD(-56.5,-128,113,58),'var(--hL)');
  g.windows=el(g.booth,'g');
  for(const wx of [-50,-14,22]){ P(g.windows, rectD(wx,-124,28,48),'var(--glass)','d'); F(g.windows,`M ${wx+5} ${-118} L ${wx+15} ${-118} L ${wx+5} ${-98} Z`,'var(--ironD)'); }
  { const id='kitClip'+(++_kitClipN); el(el(g.booth,'clipPath',{id}),'path',{d:rectD(-50,-124,100,48)}); g.inside=el(el(g.booth,'g',{'clip-path':`url(#${id})`}),'g'); }
  Ld(g.windows,'M -50 -124 L -22 -124 L -22 -76 L -50 -76 Z M -14 -124 L 14 -124 L 14 -76 L -14 -76 Z M 22 -124 L 50 -124 L 50 -76 L 22 -76 Z');
  Lm(g.windows,'M -45 -120 L -40 -120 M -9 -120 L -4 -120 M 27 -120 L 32 -120');
  P(g.booth, rectD(-22,-124,8,48),'var(--white)','d'); P(g.booth, rectD(14,-124,8,48),'var(--white)','d');
  P(g.booth, rectD(-62,-76,124,6),'var(--hM)','d');
  P(g.booth,'M -70 -150 L 70 -150 L 66 -162 L -66 -162 Z','var(--roofDk)');
  Lm(g.booth,'M -60 -156 L 60 -156');
  g.label=el(g,'g');
  { const t=String(label), lw2=Math.max(96, t.length*12+30), sz=+Math.min(18, (lw2-22)/(Math.max(1,t.length)*.66)).toFixed(1);
    for(const px of [-30,30]) P(g.label, rectD(px-2.5,-178,5,18),'var(--ironD)','d');
    P(g.label, rrectD(-lw2/2,-206,lw2,30,4),'var(--white)'); Ld(g.label, rrectD(-lw2/2+4,-202,lw2-8,22,2));
    g.labelText=TX(g.label,0,-185,t,sz,{font:'Podkova', fill:'var(--ink)'}); }
  g.sandbags=el(g,'g');
  sandbags(g.sandbags,-76,0,1,{n:6, lw:k});
  sandbags(g.sandbags,-118,4,.9,{n:2, lw:k}); sandbags(g.sandbags,92,4,.9,{n:2, lw:k});
  g.sign=el(g,'g'); g.signText=[];
  if(sign){
    const lines=_wrap123(String(sign).toUpperCase(),15), sx=202, BW=180, lh=19, BHh=lines.length*lh+22, by=-96-BHh;
    const maxL=Math.max(...lines.map(l=>l.length)), sz=+Math.min(16, (BW-24)/(Math.max(1,maxL)*.64)).toFixed(1);
    F(g.sign, ellD(sx,1,94,5),'var(--landDk)');
    for(const px of [sx-60,sx+60]){ P(g.sign, rectD(px-4,by+8,8,-by-8),'var(--hD)'); Ld(g.sign,`M ${px} -10 L ${px} ${by+30}`); }
    P(g.sign, rectD(sx-BW/2,by,BW,BHh),'var(--white)'); Ld(g.sign, rectD(sx-BW/2+5,by+5,BW-10,BHh-10));
    lines.forEach((l,i)=>g.signText.push(TX(g.sign,sx,f(by+11+lh*(i+.5)+sz*.36),l,sz,{font:'Golos Text', fill:'var(--ink)'})));
  }
  return g;
}

/* ---- шлагбаум ---- */
// boomGate(p,x,y,s,{flip, len=300}) — смугаста стріла на стійці з противагою; (0,0) — земля під стійкою, стріла праворуч до x len (flip — ліворуч), лежить на рогатці.
// g.boom — стріла з противагою; шарнір g.boomAt = '0 −80': підняти T(b.boom, {rotation: -80, svgOrigin: b.boomAt}, at) (з flip — та сама команда). g.post, g.rest — рогатка.
function boomGate(parent,x,y,s,o={}){
  const {flip=false, len=300, lw=LWc} = o, f=_f123;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g;
  F(b, ellD(0,1,26,4.5),'var(--landDk)'); F(b, ellD(len-10,1,16,3.5),'var(--landDk)');
  g.rest=el(b,'g');
  P(g.rest, rectD(len-14,-66,8,66),'var(--hD)'); limb(g.rest,`M ${len-22} -82 L ${len-10} -66 L ${len+2} -82`,'var(--hD)',4);
  g.post=el(b,'g');
  P(g.post, rectD(-16,-12,32,12),'var(--smoke2)','d');
  P(g.post, rectD(-10,-96,20,86),'var(--white)'); F(g.post, rectD(-8.5,-62,17,14),'var(--accent)'); F(g.post, rectD(-8.5,-30,17,14),'var(--accent)'); P(g.post, rectD(-10,-96,20,86),'none');
  g.boomAt='0 -80';
  g.boom=el(b,'g');
  P(g.boom, rectD(-70,-94,36,26),'var(--ironD)'); Lm(g.boom,'M -66 -88 L -40 -88');
  const B0=-36, BL=len+8;
  P(g.boom, rectD(B0,-86,BL,12),'var(--white)');
  { let d=''; for(let xx=B0+22,i=0; xx<B0+BL-4; xx+=44,i++) d+=rectD(f(xx),-84.8,f(Math.min(22,B0+BL-1.2-xx)),9.6)+' '; F(g.boom,d,'var(--accent)'); }
  P(g.boom, rectD(B0,-86,BL,12),'none');
  P(g.boom, circleD(0,-80,6),'var(--ironL)','d'); F(g.boom, circleD(0,-80,2),'var(--ironXD)');
  return g;
}

/* ---- посвідчення / паспорт ---- */
// idCard(p,x,y,s,{label='DIPLOMAT', open=true, tone='var(--glass)'}) — (0,0) — центр. Розкрита книжечка 252 × 164: ліворуч порожнє фото (g.photo — група, (0,0) — центр фото g.photoAt)
// і риски тексту, праворуч напис label, рядки й підпис. Закрита — обкладинка 124 × 164 кольору tone з гербом-кругом і написом label. Групи: g.cover, g.pages, g.photo, g.lines, g.label (текст).
function idCard(parent,x,y,s,o={}){
  const {label='DIPLOMAT', open=true, tone='var(--glass)', lw=LWc} = o;
  const g=G(parent,x,y,s,{},lw), t=String(label);
  g.cover=el(g,'g'); g.pages=el(g,'g'); g.photo=el(g,'g'); g.lines=el(g,'g');
  if(!open){
    P(g.cover, rrectD(-62,-82,124,164,7),tone); Ld(g.cover,'M -52 -82 L -52 82');
    Ld(g.cover, rrectD(-44,-72,98,144,4));
    P(g.cover, circleD(5,-6,22),'var(--hL)','d'); F(g.cover, polyD(starPts(5,-6,14,6)),tone);
    const sz=+Math.min(16, 88/(Math.max(1,t.length)*.66)).toFixed(1);
    g.label=TX(g.cover,5,-44,t,sz,{font:'Podkova', fill:'var(--hL)'});
    TX(g.cover,5,46,'PASSPORT',+Math.min(12,sz).toFixed(1),{font:'Golos Text', fill:'var(--hL)'});
    g.photoAt=[0,0];
    return g;
  }
  P(g.cover, rrectD(-126,-82,252,164,7),tone);
  P(g.pages, rectD(-120,-76,118,152),'var(--white)'); P(g.pages, rectD(2,-76,118,152),'var(--white)');
  Ld(g.pages,'M 0 -76 L 0 76');
  g.photoAt=[-84,-30];
  P(g.pages, rectD(-108,-62,48,64),'var(--hL)','d'); Ld(g.pages,'M -104 -58 L -64 -58 L -64 -2 L -104 -2 Z');
  g.photo.setAttribute('transform','translate(-84 -30)');
  Ld(g.lines,'M -50 -56 L -14 -56 M -50 -42 L -20 -42 M -50 -28 L -16 -28 M -50 -14 L -26 -14 M -108 18 L -14 18 M -108 32 L -24 32 M -108 46 L -18 46 M -108 60 L -40 60');
  const sz=+Math.min(15, 96/(Math.max(1,t.length)*.66)).toFixed(1);
  g.label=TX(g.pages,61,-50,t,sz,{font:'Podkova', fill:'var(--accent)'});
  Ld(g.lines,'M 16 -30 L 106 -30 M 16 -16 L 96 -16 M 16 -2 L 104 -2 M 16 12 L 84 12 M 16 26 L 100 26');
  Ld(g.lines,'M 22 58 Q 30 44 38 56 Q 44 64 50 50 Q 56 40 62 54 L 78 52');
  return g;
}

/* ---- билет із відривним корінцем ---- */
// ticket(p,x,y,s,{text='THEATER', rot=0, tone='var(--sun)'}) — (0,0) — центр, 220 × 70 (x −110 … 110); корінець праворуч за перфорацією x 60.
// g.stub — корінець (відірвати: T(t.stub, {x: 34, y: 18, rotation: 18, svgOrigin: '60 0'}, at); перфорація g.stubAt = [60,0]) · g.body · g.text.
function ticket(parent,x,y,s,o={}){
  const {text='THEATER', rot=0, tone='var(--sun)', lw=LWc} = o, f=_f123;
  const g=G(parent,x,y,s,{},lw,rot), t=String(text);
  g.stubAt=[60,0];
  g.body=el(g,'g');
  P(g.body,'M -110 -35 L 54 -35 A 6 6 0 0 0 60 -29 L 60 29 A 6 6 0 0 0 54 35 L -110 35 Z',tone);
  Ld(g.body,'M -102 -27 L 48 -27 L 48 27 L -102 27 Z');
  const sz=+Math.min(28, 136/(Math.max(1,t.length)*.66)).toFixed(1);
  g.text=TX(g.body,-27,f(sz*.3-2),t,sz,{font:'Podkova', fill:'var(--ink)'});
  TX(g.body,-27,21,'ADMIT ONE',9,{font:'Golos Text', fill:'var(--accent)', ls:1.5});
  F(g.body, polyD(starPts(-90,-15,4.6,2)),'var(--accent)'); F(g.body, polyD(starPts(36,-15,4.6,2)),'var(--accent)');
  { let d=''; for(let yy=-23; yy<=23; yy+=6.6) d+=circleD(60,f(yy),1.5)+' '; F(g.body,d,'var(--hXD)'); }
  g.stub=el(g,'g');
  P(g.stub,'M 60 -29 A 6 6 0 0 0 66 -35 L 110 -35 L 110 35 L 66 35 A 6 6 0 0 0 60 29 Z',tone);
  Ld(g.stub,'M 68 -27 L 102 -27 L 102 27 L 68 27 Z');
  const r=el(g.stub,'g',{transform:'translate(89 0) rotate(-90)'});
  TX(r,0,-2,'No 0417',11,{font:'Golos Text', fill:'var(--ink)'}); TX(r,0,10,'ADMIT ONE',7,{font:'Golos Text', fill:'var(--accent)', ls:1});
  return g;
}

/* ---- мапа поділеного Берліна ---- */
// berlinMap(p,x,y,s,{labels=true, us, uk, fr, su}) — контур Берліна з чотирма секторами, центр (Мітте) збільшено «лупою», щоб точки біля муру не злипались.
// (0,0) — центр рамки контуру, 400 × ≈ 358 (x −200 … 200, y −179 … 179). g.sectors.us / .uk / .fr / .su — заливки (path; гасити opacity); g.labels — підписи секторів;
// g.border — лінія Схід/Захід як mapRoute dashed:false (pathLength 1): малювати path.setAttribute('stroke-dashoffset', 1) у SET і
// T(m.border, {attr: {'stroke-dashoffset': 0}, duration: 1.5}, at). g.pt: checkpointCharlie, friedrichstrasse (станція, Схід), zimmerstrasse, brandenburgGate — [x,y] у тих самих
// координатах (mapPin / mapRoute ставити на ті самі x, y, s). g.xy(lon, lat) → [x,y].
function berlinMap(parent,x,y,s,o={}){
  const {labels=true, us='var(--sun)', uk='var(--leafLt)', fr='var(--waterLt)', su='var(--blush)', lw=2.4} = o, f=_f123;
  const g=G(parent,x,y,s,{},lw);
  const C0=[13.3904,52.5075], KX=540, KY=880, A=3, RM=280;
  const raw=(lon,lat)=>{ const dx=(lon-C0[0])*KX, dy=(C0[1]-lat)*KY, r=Math.hypot(dx,dy); if(r<1e-6) return [0,0]; const k=(1+A)/(1+A*r/RM); return [dx*k,dy*k]; };
  const O=[[13.37,52.67],[13.42,52.668],[13.47,52.66],[13.52,52.63],[13.57,52.61],[13.60,52.59],[13.66,52.55],[13.69,52.50],[13.73,52.47],[13.76,52.44],[13.75,52.40],[13.74,52.37],[13.69,52.345],
    [13.64,52.34],[13.60,52.36],[13.56,52.38],[13.50,52.385],[13.42,52.38],[13.38,52.39],[13.34,52.40],[13.28,52.405],[13.22,52.41],[13.16,52.40],[13.10,52.42],[13.12,52.47],[13.11,52.50],
    [13.13,52.53],[13.11,52.58],[13.15,52.595],[13.19,52.60],[13.23,52.62],[13.25,52.64],[13.29,52.66],[13.33,52.665]];
  const iS=16, iUU=24, iFU=30;   // кінець кордону на півдні, стик UK/US і FR/UK на контурі
  const B=[[13.37,52.67],[13.375,52.62],[13.36,52.58],[13.385,52.545],[13.39,52.535],[13.38,52.523],[13.3777,52.5163],[13.376,52.509],[13.3904,52.5075],[13.3985,52.5071],
    [13.42,52.505],[13.445,52.502],[13.46,52.49],[13.48,52.47],[13.50,52.44],[13.51,52.41],[13.50,52.385]];
  const iFUb=4, iUUb=7;
  const FU=[[13.33,52.535],[13.28,52.545],[13.24,52.57]], UU=[[13.35,52.50],[13.30,52.49],[13.22,52.475],[13.16,52.47]];
  // зсув до центру рамки
  let mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9; for(const [a,b] of O){ const [px,py]=raw(a,b); mnx=Math.min(mnx,px); mxx=Math.max(mxx,px); mny=Math.min(mny,py); mxy=Math.max(mxy,py); }
  const ox=(mnx+mxx)/2, oy=(mny+mxy)/2, K=400/(mxx-mnx);   // ширина контуру рівно 400
  const xy=(lon,lat)=>{ const [px,py]=raw(lon,lat); return [f((px-ox)*K), f((py-oy)*K)]; };
  g.xy=xy;
  const poly=pts=>'M '+pts.map(([a,b])=>xy(a,b).join(' ')).join(' L ')+' Z';
  const rev=a=>a.slice().reverse();
  const FRp=[...B.slice(0,iFUb+1), ...FU, ...O.slice(iFU)];
  const UKp=[...B.slice(iFUb,iUUb+1), ...UU, ...O.slice(iUU,iFU+1), ...rev(FU)];
  const USp=[...B.slice(iUUb), ...O.slice(iS+1,iUU+1), ...rev(UU)];
  const SUp=[...O.slice(0,iS+1), ...rev(B.slice(1,B.length-1))];
  F(g, poly(O),'var(--landDk)');
  g.sectors={ su:P(g, poly(SUp), su), fr:P(g, poly(FRp), fr), uk:P(g, poly(UKp), uk), us:P(g, poly(USp), us) };
  g.labels=el(g,'g',{},labels?'':'opacity:0');
  for(const [t,lon,lat] of [['FRENCH',13.30,52.59],['BRITISH',13.255,52.512],['AMERICAN',13.30,52.445],['SOVIET',13.56,52.50]]){ const [px,py]=xy(lon,lat); TX(g.labels,px,f(py+5),t,13,{font:'Golos Text', fill:'var(--ink)', ls:1}); }
  P(g, poly(O),'none');
  g.border=el(g,'path',{d:'M '+B.map(([a,b])=>xy(a,b).join(' ')).join(' L '), fill:'none', pathLength:'1', 'stroke-dasharray':'1'},'stroke:var(--accent);stroke-width:calc(var(--lw) * 2.33);stroke-linecap:round;stroke-linejoin:round');
  g.pt={checkpointCharlie:xy(13.3904,52.5075), friedrichstrasse:xy(13.3878,52.5202), zimmerstrasse:xy(13.3985,52.5071), brandenburgGate:xy(13.3777,52.5163)};
  return g;
}

/* ---- танки M48 і T-55 (tank({model})) ---- */
// Викликається з tank(), коли задано model:'m48' | 't55'. Ніс праворуч, (0,0) — земля під серединою, корпус ≈ 320 (як старий tank).
// Спільне: g.hull · g.tracks · g.wheels (g.wheelAt) · g.turret · g.barrel (g.barrelAt) · g.muzzleXY.
// m48: широка лита башта-«черепаха», 5 котків + 4 опорні ролики (g.rollers), біла зірка на борту (g.star; star:false — без), blade:true → g.blade (ніж; g.bladeAt).
// t55: низька куляста башта з ежектором на гарматі, 5 великих котків без роликів; номер на башті й зірка на борту (g.marks; number:'312'),
//      marks:false → свіжі темні плями фарби на їх місці (g.paintPatches).
function _tank123(parent,x,y,s,o={}){
  const t55=o.model==='t55';
  const {tone=t55?'var(--fgA)':'var(--leafDk)', flip=false, star=true, blade=false, marks=true, number='312', lw=LWc} = o, f=_f123;
  const g=G(parent,x,y,s,{},lw), b=flip?el(g,'g',{transform:'scale(-1 1)'}):g, X=v=>flip?-v:v;
  g.model=t55?'t55':'m48';
  F(b, ellD(0,0,156,5),'var(--landDk)');
  g.wheels=[]; g.wheelAt=[];
  const wheel=(q,cx,cy,r,spider)=>{ const w=el(q,'g'); P(w, circleD(cx,cy,r),'var(--ironL)'); P(w, circleD(cx,cy,r*.5),'var(--ironM)','d'); F(w, circleD(cx,cy,r*.17),'var(--ironXD)');
    if(spider){ let d=''; for(let i=0;i<6;i++){ const a=i*Math.PI/3+.3; d+=circleD(f(cx+Math.cos(a)*r*.72),f(cy+Math.sin(a)*r*.72),f(r*.09))+' '; } F(w,d,'var(--ironD)'); }
    else Ld(w,`M ${f(cx-r*.74)} ${cy} L ${f(cx-r*.52)} ${cy} M ${f(cx+r*.52)} ${cy} L ${f(cx+r*.74)} ${cy}`);
    g.wheels.push(w); g.wheelAt.push(`${cx} ${cy}`); return w; };
  g.tracks=el(b,'g');
  if(!t55){
    P(g.tracks,'M -138 -52 L 132 -52 Q 156 -46 152 -28 Q 146 -2 124 0 L -124 0 Q -150 -4 -154 -30 Q -156 -48 -138 -52 Z','var(--ironD)');
    F(g.tracks,'M -132 -45 L 128 -45 Q 146 -40 142 -26 Q 138 -8 120 -6 L -120 -6 Q -142 -10 -144 -28 Q -146 -42 -132 -45 Z','var(--ironXD)');
    { let d=''; for(let xx=-116; xx<=116; xx+=12) d+=`M ${xx} -2 L ${xx} 0 M ${xx} -52 L ${xx} -50 `; Lm(g.tracks,d); }
    g.rollers=el(g.tracks,'g'); for(const cx of [-78,-26,26,78]){ P(g.rollers, circleD(cx,-44,5.5),'var(--ironL)','d'); F(g.rollers, circleD(cx,-44,1.8),'var(--ironXD)'); }
    for(const cx of [-100,-50,0,50,100]) wheel(g.tracks,cx,-21,19,false);
    wheel(g.tracks,-136,-32,13,false); wheel(g.tracks,136,-30,12,false);
  } else {
    P(g.tracks,'M -140 -52 L 136 -52 Q 160 -48 158 -28 Q 152 -2 130 0 L -128 0 Q -156 -4 -160 -30 Q -160 -48 -140 -52 Z','var(--ironD)');
    F(g.tracks,'M -134 -46 L 132 -46 Q 150 -42 148 -26 Q 144 -8 126 -6 L -124 -6 Q -148 -10 -150 -28 Q -150 -42 -134 -46 Z','var(--ironXD)');
    { let d=''; for(let xx=-120; xx<=120; xx+=12) d+=`M ${xx} -2 L ${xx} 0 M ${xx} -52 L ${xx} -50 `; Lm(g.tracks,d); }
    g.rollers=el(g.tracks,'g');
    for(const cx of [-108,-50,0,50,102]) wheel(g.tracks,cx,-25,24,true);
    wheel(g.tracks,-145,-30,12,false); wheel(g.tracks,145,-30,11,false);
  }
  g.hull=el(b,'g'); g.star=el(b,'g'); g.paintPatches=el(b,'g');
  if(!t55){
    const HULL='M -158 -52 L -154 -88 L 70 -88 Q 128 -86 160 -66 Q 170 -58 160 -52 Z';
    P(g.hull,HULL,tone); F(g.hull,'M -154 -80 L 92 -80 Q 130 -76 152 -64 L -156 -64 Z','var(--hD)'); P(g.hull,HULL,'none');
    P(g.hull, rectD(-162,-58,326,6),tone); Ld(g.hull,'M 70 -88 Q 72 -70 78 -58');
    P(g.hull, rrectD(-150,-100,56,12,3),tone,'d'); Ld(g.hull,'M -138 -100 L -138 -88 M -122 -100 L -122 -88 M -106 -100 L -106 -88');
    P(g.hull, rrectD(150,-74,12,10,3),'var(--hL)','d'); limb(g.hull,'M 144 -76 L 162 -78','var(--ironD)',2);
    limb(g.hull,'M -154 -72 L -166 -74','var(--ironD)',4);
    if(star){ P(g.star, circleD(20,-70,14),'var(--white)','d'); F(g.star, polyD(starPts(20,-70,11,4.4)),tone); P(g.star, polyD(starPts(20,-70,7.5,3)),'var(--white)','d'); }
  } else {
    const HULL='M -160 -52 L -156 -82 L 96 -82 L 166 -60 L 160 -52 Z';
    P(g.hull,HULL,tone); P(g.hull, rectD(-164,-58,328,6),tone); Ld(g.hull,'M 96 -82 L 100 -58');
    for(const yy of [-104,-80]){ P(g.hull, rrectD(-176,yy,30,22,8),tone,'d'); Ld(g.hull,`M -170 ${yy+4} L -170 ${yy+18} M -152 ${yy+4} L -152 ${yy+18}`); }
    P(g.hull, rrectD(-140,-94,40,12,3),tone,'d'); P(g.hull, rrectD(-92,-92,34,10,3),tone,'d');
    P(g.hull, rrectD(110,-76,30,10,3),tone,'d'); Lm(g.hull,'M -150 -76 L 88 -76');
    if(!marks){ P(g.paintPatches,'M 38 -78 L 64 -79 L 67 -70 L 65 -58.5 L 40 -58 L 37 -66 Z','var(--mudXD)','d'); Lm(g.paintPatches,'M 42 -74 L 60 -75 M 44 -64 L 58 -64.5'); }
  }
  g.turret=el(b,'g');
  g.barrel=el(g.turret,'g');
  if(!t55){
    g.barrelAt='66 -110'; g.muzzleXY=[X(234),-110];
    P(g.barrel, rrectD(60,-115,166,10,4),tone); P(g.barrel, rrectD(222,-121,12,22,3),'var(--ironD)'); Ld(g.barrel,'M 228 -121 L 228 -99');
    const TUR='M -112 -90 Q -122 -112 -96 -124 Q -46 -144 20 -140 Q 72 -134 84 -104 L 78 -90 Z';
    P(g.turret,TUR,tone); F(g.turret,'M -114 -100 Q -40 -92 82 -98 L 80 -92 L -112 -92 Z','var(--hD)'); P(g.turret,TUR,'none');
    P(g.turret, rrectD(64,-122,26,24,9),tone);
    P(g.turret, rrectD(-138,-118,26,22,3),'var(--ironD)','d'); Ld(g.turret,'M -132 -118 L -132 -96 M -124 -118 L -124 -96 M -138 -107 L -112 -107');
    P(g.turret, rrectD(-40,-156,42,18,6),tone); P(g.turret, rrectD(-30,-162,22,8,3),tone,'d'); limb(g.turret,'M 0 -150 L 22 -152','var(--ironD)',2.4);
    Lm(g.turret,'M -96 -120 Q -50 -136 6 -136'); limb(g.turret,'M -80 -138 L -92 -176','var(--ironD)',1.6);
    if(blade){
      g.blade=el(b,'g'); g.bladeAt='112 -30';
      limb(g.blade,'M 112 -30 L 182 -22','var(--ironD)',6); P(g.blade, circleD(112,-30,5),'var(--ironL)','d');
      P(g.blade,'M 178 0 L 196 0 Q 188 -40 204 -80 L 188 -82 Q 172 -42 178 0 Z',tone);
      P(g.blade, rectD(176,-4,22,6),'var(--ironD)','d'); Ld(g.blade,'M 182 -20 L 196 -20 M 180 -44 L 194 -44 M 184 -66 L 198 -66');
    } else g.blade=null;
  } else {
    g.barrelAt='58 -100'; g.muzzleXY=[X(240),-100];
    P(g.barrel, rrectD(52,-104.5,188,9,4),tone); P(g.barrel, rrectD(148,-108,30,16,7),tone); Ld(g.barrel,'M 154 -108 L 154 -92 M 172 -108 L 172 -92');
    const TUR='M -86 -82 C -86 -114 -44 -126 -6 -126 C 34 -126 66 -112 70 -82 Z';
    P(g.turret,TUR,tone); F(g.turret,'M -84 -92 Q -10 -86 69 -90 L 70 -84 L -86 -84 Z','var(--hD)'); P(g.turret,TUR,'none');
    P(g.turret, rrectD(54,-110,18,20,6),tone);
    P(g.turret, rrectD(40,-124,24,12,4),'var(--ironD)','d'); P(g.turret, circleD(66,-118,5),'var(--hL)','d');
    P(g.turret,'M -46 -122 Q -46 -136 -32 -136 Q -18 -136 -18 -122 Z',tone); P(g.turret, rrectD(-6,-130,22,8,3),tone,'d');
    Lm(g.turret,'M -66 -108 Q -40 -122 -8 -122'); limb(g.turret,'M -60 -116 L -70 -150','var(--ironD)',1.6);
    if(!marks) { P(g.paintPatches,'M -42 -112 L 14 -114 L 17 -104 L 15 -88 L -40 -86.5 L -44 -98 Z','var(--mudXD)','d'); Lm(g.paintPatches,'M -36 -107 L 8 -108.5 M -36 -94 L 6 -95'); }
    g.blade=null;
  }
  // мітки t55 — поверх башти, у недзеркальній групі (номер читається і з flip); плями — на тих самих місцях
  g.marks=el(g,'g');
  if(t55){ b.appendChild(g.paintPatches);
    if(marks){ P(g.marks, polyD(starPts(X(52),-68,10,4)),'var(--accent)','d'); TX(g.marks,X(-14),-95,String(number),17,{font:'Podkova', fill:'var(--white)'}); } }
  return g;
}

/* ====================================================================================================
   Kit 1.24.0 (відео 15 «Storm-333», Кабул 1979; дозвіл власника — bible 15, «Потрібно в kit», пункти 1–2): палац Тадж-Бек на пагорбі,
   бенкетний стіл із супом, окрема миска супу. Усе нове — окремі функції в кінці файлу; наявні не змінювались.
   Нових кольорів, товщин і шрифтів немає — лише var(--токени), LWc / .e .d .m, limb і _Ls.
   ==================================================================================================== */
const _f124=v=>Math.round(v*100)/100;
// палітри освітлення палацу (лише токени kit)
const _PAL124={
  day:  {body:'var(--wall)',   shade:'var(--wall2)', trim:'var(--white)', cornice:'var(--hL)',   win:'var(--glass)', col:'var(--white)', plinth:'var(--stone)',
         hill:'var(--hill2)',  hillDk:'var(--landDk)', rock:'var(--stone)', scrub:'var(--leafDk)', road:'var(--hL)', stake:'var(--woodDk)', mine:'var(--accent)',   mineTx:'var(--white)'},
  dusk: {body:'var(--wall2)',  shade:'var(--hM)',    trim:'var(--dusk3)', cornice:'var(--dusk1)', win:'var(--glass)', col:'var(--dusk2)', plinth:'var(--hD)',
         hill:'var(--soil)',   hillDk:'var(--soilDk)', rock:'var(--mudM)',  scrub:'var(--mudD)',   road:'var(--hM)', stake:'var(--mudXD)',  mine:'var(--accent)',   mineTx:'var(--white)'},
  night:{body:'var(--night1)', shade:'var(--night2)', trim:'var(--ironM)', cornice:'var(--ironD)', win:'var(--night4)', col:'var(--ironM)', plinth:'var(--night2)',
         hill:'var(--night2)', hillDk:'var(--night3)', rock:'var(--night1)', scrub:'var(--night3)', road:'var(--ironD)', stake:'var(--night4)', mine:'var(--accentDk)', mineTx:'var(--hL)'},
};

/* ---- палац Тадж-Бек (Кабул) ---- */
// tajbegPalace(p,x,y,s,{light:'day'|'dusk'|'night', hill=true, road=hill, mines=hill, lit}) — масивна триповерхова будівля з кутовими вежами-виступами, центральним ризалітом
// і ганком зі сходами. hill: (0,0) — земля під серединою пагорба (≈ 1560 × 724, палац стоїть на плато y −380); без пагорба (0,0) — земля під серединою палацу (≈ 720 × 344).
// lit — які вікна світяться: true / false / 0…1 (opacity усіх) / [номери]; типово day — жодне, dusk і night — усі.
// Групи: g.hill, g.road (серпантин; g.roadPts — точки поворотів знизу вгору), g.mines (таблички; g.mine[i] — кожна окремо), g.body, g.porch, g.windows[i] (світло вікна i, opacity),
// g.windowAt[i] = [x,y] центр вікна; g.palace — увесь палац; g.porchAt — поріг дверей, g.stairsAt — низ сходів, g.baseY — плато, g.topY — верх веж.
function tajbegPalace(parent,x,y,s,o={}){
  const {light='day', hill=true, lw=LWc} = o, f=_f124, C=_PAL124[light]||_PAL124.day;
  const road=o.road===undefined?hill:(hill&&o.road), mines=o.mines===undefined?hill:(hill&&o.mines);
  const g=G(parent,x,y,s,{},lw), HH=hill?380:0;
  g.hill=el(g,'g'); g.road=el(g,'g'); g.mines=el(g,'g'); g.mine=[]; g.roadPts=[];
  if(hill){
    const HILL='M -780 0 C -620 -30 -540 -230 -440 -350 Q -420 -378 -390 -380 L 390 -380 Q 420 -378 440 -350 C 540 -230 620 -30 780 0 Z';
    P(g.hill, HILL, C.hill);
    F(g.hill,'M 390 -380 Q 420 -378 440 -350 C 540 -230 620 -30 780 0 L 330 0 C 470 -120 400 -280 390 -380 Z', C.hillDk);
    F(g.hill,'M -390 -380 Q -420 -378 -440 -350 C -470 -310 -490 -280 -505 -260 C -420 -300 -400 -340 -390 -380 Z', C.hillDk);
    P(g.hill, HILL, 'none');
    Ld(g.hill,'M -610 -60 Q -520 -90 -430 -76 M -500 -200 Q -440 -226 -380 -214 M 200 -20 Q 300 -36 380 -24 M 460 -190 Q 510 -214 540 -200 M -150 -330 Q -60 -346 30 -336 M -40 -160 Q 40 -176 110 -168');
    const rock=(rx,ry,k)=>P(g.hill,`M ${f(rx-14*k)} ${ry} L ${f(rx-9*k)} ${f(ry-10*k)} L ${f(rx+4*k)} ${f(ry-13*k)} L ${f(rx+15*k)} ${f(ry-4*k)} L ${f(rx+13*k)} ${ry} Z`, C.rock,'d');
    for(const [rx,ry,k] of [[-660,-6,1.4],[-380,-150,1],[-60,-268,.9],[340,-90,1.2],[620,-10,1.5],[180,-250,.8],[-250,-20,1]]) rock(rx,ry,k);
    for(const [bx,by,k] of [[-560,-118,1],[-210,-170,.8],[470,-246,.9],[60,-110,.8],[-450,-270,.7],[250,-330,.7]])
      blob(g.hill,[[bx-8*k,by-4*k,7*k],[bx,by-8*k,9*k],[bx+8*k,by-4*k,6.5*k]],C.scrub);
    // серпантин: прямі відрізки зі скругленими віражами
    const RP=[[600,0],[-470,-70],[420,-150],[-370,-235],[300,-305],[40,-380]]; g.roadPts=RP.map(p=>[...p]);
    if(road){
      let d=`M ${RP[0][0]} ${RP[0][1]} `;
      for(let i=1;i<RP.length-1;i++){ const [ax,ay]=RP[i-1], [cx,cy]=RP[i], [bx,by]=RP[i+1], la=Math.hypot(ax-cx,ay-cy), lb=Math.hypot(bx-cx,by-cy), r=36;
        d+=`L ${f(cx+(ax-cx)*r/la)} ${f(cy+(ay-cy)*r/la)} Q ${f(cx+(cx>0?22:-22))} ${cy} ${f(cx+(bx-cx)*r/lb)} ${f(cy+(by-cy)*r/lb)} `; }
      d+=`L ${RP[RP.length-1][0]} ${RP[RP.length-1][1]}`;
      limb(g.road,d,C.road,14);
      _Ls(g.road,d,C.hillDk,.5).setAttribute('stroke-dasharray','6 14');
    }
    if(mines){
      const MP=[[-600,-26,-6],[0,-60,5],[530,-50,-4],[-150,-122,7],[120,-200,-5],[-260,-300,4]];
      for(const [mx,my,t] of MP){ const q=el(g.mines,'g'); g.mine.push(q);
        limb(q,`M ${mx} ${my} L ${mx} ${my-24}`,C.stake,3);
        const pl=el(q,'g',{transform:`rotate(${t} ${mx} ${my-30})`});
        P(pl, rectD(mx-23,my-42,46,19), C.mine);
        TX(pl, mx, my-28, 'MINES', 11, {fill:C.mineTx}); }
    }
  }
  // палац: (0,0) групи — земля під серединою, плато пагорба
  const pg=g.palace=el(g,'g',{transform:`translate(0 ${-HH})`});
  g.body=el(pg,'g'); const b=g.body;
  const winD=(cx,y0,w,h,arch)=>arch?archD(f(cx-w/2),y0,w,h):rectD(f(cx-w/2),y0,w,h);
  const WINS=[];   // [cx, y0, w, h, arch]
  const ROWS=[[-258,56,true],[-172,48,false],[-94,50,false]];
  // цоколь
  P(b, rectD(-362,-26,724,26), C.plinth); Ld(b,'M -362 -13 L 362 -13');
  // головний корпус між вежами
  P(b, rectD(-260,-272,520,246), C.body);
  F(b, rectD(-258.5,-270,517,10), C.shade);
  for(const yy of [-108,-188]) P(b, rectD(-262,yy,524,6), C.cornice,'d');
  P(b, rectD(-268,-282,536,11), C.cornice); P(b, rectD(-262,-298,524,16), C.body);
  { let d=''; for(let xx=-254; xx<258; xx+=14) d+=`M ${xx} -295 L ${xx} -285 `; Ld(b,d); }
  for(const sd of [-1,1]) for(const cx of [130,174,218]) for(const [y0,h,a] of ROWS) WINS.push([sd*cx,y0,26,h,a]);
  // кутові вежі-виступи
  for(const sd of [-1,1]){ const tx=sd<0?-352:252;
    P(b, rectD(tx,-318,100,292), C.body);
    F(b, rectD(tx+86,-316.5,12.5,289), C.shade);
    for(const yy of [-108,-188]) P(b, rectD(tx-2,yy,104,6), C.cornice,'d');
    P(b, rectD(tx-8,-330,116,12), C.cornice); P(b, rectD(tx-2,-348,104,18), C.body);
    { let d=''; for(let xx=tx+8; xx<tx+98; xx+=14) d+=`M ${xx} -345 L ${xx} -333 `; Ld(b,d); }
    P(b, rectD(tx,-318,100,292), 'none');
    for(const [y0,h,a] of ROWS) WINS.push([tx+50,y0,32,h,a]); }
  // центральний ризаліт
  P(b, rectD(-92,-308,184,282), C.body);
  F(b, rectD(78,-306.5,12.5,279), C.shade);
  for(const yy of [-188]) P(b, rectD(-94,yy,188,6), C.cornice,'d');
  P(b, rectD(-100,-320,200,12), C.cornice); P(b, rectD(-94,-336,188,16), C.body); P(b, rectD(-60,-350,120,14), C.cornice,'d');
  { let d=''; for(let xx=-86; xx<90; xx+=14) d+=`M ${xx} -333 L ${xx} -323 `; Ld(b,d); }
  P(b, rectD(-92,-308,184,282), 'none');
  for(const cx of [-50,0,50]){ WINS.push([cx,-258,28,56,true]); WINS.push([cx,-172,28,36,false]); }
  // вікна: рама, темне скло (лишається), світло — окремою групою кожне
  WINS.sort((p,q)=>p[1]-q[1]||p[0]-q[0]);
  for(const [cx,y0,w,h,a] of WINS){ P(b, winD(cx,y0-3,w+6,h+6,a), C.trim,'d'); P(b, winD(cx,y0,w,h,a), C.win,'d');
    Ld(b,`M ${cx} ${y0+(a?w/2:4)} L ${cx} ${y0+h} M ${f(cx-w/2)} ${f(y0+h*.42)} L ${f(cx+w/2)} ${f(y0+h*.42)}`);
    P(b, rectD(f(cx-w/2-5),y0+h+1,w+10,5), C.cornice,'d'); }
  const on=(i)=>{ const L=o.lit===undefined?light!=='day':o.lit; return Array.isArray(L)?(L.includes(i)?1:0):(typeof L==='number'?L:(L?1:0)); };
  g.windows=[]; g.windowAt=[];
  const wl=el(pg,'g');
  WINS.forEach(([cx,y0,w,h,a],i)=>{ const q=el(wl,'g',{},`opacity:${on(i)}`); g.windows.push(q); g.windowAt.push([cx,f(y0+h/2-HH)]);
    el(q,'path',{d:winD(cx,y0-6,w+12,h+10,a), class:'n'},'fill:var(--sunHalo);opacity:.45');
    P(q, winD(cx,y0,w,h,a), 'var(--sun)','d');
    Ld(q,`M ${cx} ${y0+(a?w/2:4)} L ${cx} ${y0+h} M ${f(cx-w/2)} ${f(y0+h*.42)} L ${f(cx+w/2)} ${f(y0+h*.42)}`); });
  // ганок: двері, колони, навіс-балкон, сходи
  g.porch=el(pg,'g'); const po=g.porch;
  P(po, archD(-26,-104,52,78), C.trim,'d'); P(po, archD(-22,-100,44,74), C.win,'d'); Ld(po,'M 0 -78 L 0 -26');
  P(po,'M -66 -26 L 66 -26 L 92 0 L -92 0 Z', C.plinth);
  { let d=''; for(let i=1;i<4;i++){ const yy=f(-26+i*6.5), hw=f(66+26*i/4); d+=`M ${-hw} ${yy} L ${hw} ${yy} `; } Ld(po,d); }
  for(const cx of [-74,-44,44,74]){ P(po, rectD(cx-7,-104,14,78), C.col); P(po, rectD(cx-10,-108,20,6), C.cornice,'d'); P(po, rectD(cx-10,-32,20,6), C.cornice,'d'); Ld(po,`M ${cx} -100 L ${cx} -34`); }
  P(po, rectD(-90,-120,180,12), C.cornice);
  P(po, rectD(-86,-134,172,14), 'none'); { let d=''; for(let xx=-78; xx<84; xx+=12) d+=`M ${xx} -132 L ${xx} -122 `; Ld(po,d); } P(po, rectD(-90,-139,180,5), C.cornice,'d');
  g.porchAt=[0,-HH-26]; g.stairsAt=[0,-HH]; g.baseY=-HH; g.topY=-HH-350;
  return g;
}

/* ---- миска супу ---- */
// soupBowl(p,x,y,s,{view:'side'|'top', tint=0, steam=true, bubbles=false, plate=true}) — біла миска з червоною смужкою на тарілці.
// side: (0,0) — стіл під серединою, ≈ 148 × 62 (пара до y −172); top: (0,0) — центр, тарілка r 74.
// pose.tint 0…1 — суп зеленіє (g.green поверх g.soup); pose.puff — фаза пари (у live(): gsap.set(b.pose, {puff: g * .6})); pose.boil — фаза булькання (g.bubbles, opacity).
// g.tip — миска з супом і парою (перекинути навколо g.tipAt), g.spill — калюжа (opacity 0), g.steam (g.wisps — два струмені), g.plate, g.bowl.
function soupBowl(parent,x,y,s,o={}){
  const {view='side', tint=0, steam=true, bubbles=false, plate=true, lw=LWc} = o, f=_f124, top=view==='top';
  const g=G(parent,x,y,s,{},lw);
  g.spill=el(g,'g',{},'opacity:0'); g.plate=el(g,'g'); g.tip=el(g,'g');
  g.bowl=el(g.tip,'g'); g.soup=el(g.tip,'g'); g.green=el(g.tip,'g'); g.bubbles=el(g.tip,'g',{},bubbles?'':'opacity:0'); g.steam=el(g.tip,'g',{},steam?'':'opacity:0');
  g.bubble=[]; g.wisps=[];
  let BUB, WIS;
  if(!top){
    P(g.spill,'M 50 -1 Q 70 -10 110 -8 Q 160 -9 172 -2 Q 176 4 150 6 Q 100 9 56 5 Q 42 2 50 -1 Z','var(--flame)'); Lm(g.spill,'M 80 -3 L 120 -3');
    if(plate){ P(g.plate, ellD(0,-4,74,11), 'var(--white)'); Ld(g.plate, ellD(0,-6,50,6)); }
    P(g.bowl, ellD(0,-7,26,5), 'var(--white)');
    const BODY='M -58 -52 Q -56 -10 -22 -6 L 22 -6 Q 56 -10 58 -52 Z';
    P(g.bowl, BODY, 'var(--white)'); F(g.bowl,'M -57 -43 Q 0 -31 57 -43 L 56.4 -37 Q 0 -25 -56.4 -37 Z','var(--accent)'); P(g.bowl, BODY, 'none');
    Lm(g.bowl,'M -46 -30 Q -40 -16 -26 -12');
    P(g.bowl, ellD(0,-52,58,11), 'var(--white)');
    F(g.soup, ellD(0,-51,51,8), 'var(--flame)'); F(g.soup, ellD(-16,-53,16,3), 'var(--sun)');
    for(const [cx,cy] of [[14,-49],[30,-52],[-28,-49]]) F(g.soup, ellD(cx,cy,4,1.8), 'var(--ember)');
    F(g.green, ellD(0,-51,51,8), 'var(--leaf)'); for(const [cx,cy,r] of [[-20,-50,6],[18,-52,5],[34,-49,3.5]]) F(g.green, ellD(cx,cy,r,r*.4), 'var(--leafDk)');
    Ld(g.tip, ellD(0,-51,51,8));
    BUB=[[-24,-51,6],[8,-49,7],[30,-53,4.5]];
    WIS=[[-16,-64],[18,-64]];
    g.tipAt='26 -7';
  } else {
    P(g.spill,'M 56 -18 Q 96 -40 136 -22 Q 168 -4 140 22 Q 110 44 74 26 Q 52 10 56 -18 Z','var(--flame)'); Lm(g.spill,'M 92 -12 Q 112 -16 126 -4');
    if(plate){ P(g.plate, circleD(0,0,74), 'var(--white)'); Ld(g.plate, circleD(0,0,64)); }
    P(g.bowl, circleD(0,0,58), 'var(--white)'); _Ls(g.bowl, circleD(0,0,54.5), 'var(--accent)', 1.2);
    F(g.soup, circleD(0,0,48), 'var(--flame)'); F(g.soup, ellD(-16,-18,16,8), 'var(--sun)');
    for(const [cx,cy] of [[18,10],[-8,22],[26,-14],[-26,6]]) F(g.soup, circleD(cx,cy,4), 'var(--ember)');
    F(g.green, circleD(0,0,48), 'var(--leaf)'); for(const [cx,cy,r] of [[-14,12,9],[20,-8,7],[6,26,5]]) F(g.green, circleD(cx,cy,r), 'var(--leafDk)');
    Ld(g.tip, circleD(0,0,48));
    BUB=[[-20,-6,6],[14,14,7],[22,-22,4.5]];
    WIS=[[-14,-10],[16,4]];
    g.tipAt='58 0';
  }
  for(const [bx,by,r] of BUB){ const q=el(g.bubbles,'g'); g.bubble.push(q); q.dataset.at=`${bx} ${by}`;
    P(q, top?circleD(bx,by,r):`M ${bx-r} ${by} A ${r} ${r} 0 0 1 ${bx+r} ${by} Z`, 'var(--hL)','d'); F(q, circleD(f(bx-r*.35),f(by-r*.4),f(r*.28)), 'var(--white)'); }
  for(const [wx,wy] of WIS){ const q=el(g.steam,'g'); g.wisps.push(q);
    const d=top?`M ${wx} ${wy} q 10 -8 2 -17 q -8 -9 4 -19`
               :`M ${wx} ${wy} C ${wx-16} ${wy-22} ${wx+16} ${wy-40} ${wx} ${wy-60} S ${wx-14} ${wy-92} ${wx+4} ${wy-108}`;
    limb(q, d, 'var(--white)', top?4:6); }
  let tv=0, pv=.25, bv=.5;
  _pose(g,'tint',()=>tv,v=>{ tv=Math.max(0,Math.min(1,+v||0)); g.green.setAttribute('opacity',f(tv)); });
  _pose(g,'puff',()=>pv,v=>{ pv=+v||0; g.wisps.forEach((q,i)=>{ const ph=((pv+i*.5)%1+1)%1;
    q.setAttribute('transform',`translate(${f(Math.sin((pv+i)*6.283)*3)} ${f(top?6-ph*12:12-ph*24)})`); q.setAttribute('opacity',f(Math.pow(Math.sin(Math.PI*ph),.7))); }); });
  _pose(g,'boil',()=>bv,v=>{ bv=+v||0; g.bubble.forEach((q,i)=>{ const ph=((bv+i*.37)%1+1)%1, k=ph<.85?.3+ph*.85:0;
    q.setAttribute('transform',`translate(${q.dataset.at.split(' ').map(Number).map(c=>f(c*(1-k))).join(' ')}) scale(${f(k)})`); }); });
  g.pose.tint=tint===true?1:tint; g.pose.puff=.25; g.pose.boil=.5;
  return g;
}

/* ---- бенкетний стіл ---- */
// diningTable(p,x,y,s,{view:'side'|'top', n=6, chairs=true, steam=true, tint=0}) — довгий стіл під білою скатертиною до підлоги, n місць із мисками супу (soupBowl) і стільцями.
// side: (0,0) — підлога посередині, стільниця y −48 (під фігурку s 1), довжина n · 80; стільці за столом (видно спинки). Фігурку за стіл: person(dt.seats[i], 0, 0, 1, …) — g.seats[i]
//   стоїть у g.seatAt[i] (на 18 нижче підлоги, щоб над столом були груди й голова), між стільцем і столом; нижче краю скатертини (y −12) фігурки обрізано.
// top: (0,0) — центр, ширина 150, довжина ceil(n/2) · 90 + 40; місця по обидва боки (перші ceil(n/2) — верхній ряд), стільці частково під столом.
// Групи: g.chairs[i] (opacity / зсув — «порожні стільці»), g.seats[i], g.bowls[i] (soupBowl: .steam, .tip/.tipAt, .spill, .pose.tint/puff/boil), g.steam[i] = g.bowls[i].steam,
//   g.bowlAt[i] = [x,y] низ миски, g.cloth, g.table; g.topY — стільниця (side).
function diningTable(parent,x,y,s,o={}){
  const {view='side', n=6, chairs=true, steam=true, tint=0, lw=LWc} = o, f=_f124, k=lw/s, top=view==='top';
  const g=G(parent,x,y,s,{},lw);
  g.chairs=[]; g.seats=[]; g.seatAt=[]; g.bowls=[]; g.steam=[]; g.bowlAt=[];
  if(!top){
    const SP=80, L=n*SP, X=L/2, TY=-48; g.topY=TY;
    el(g,'path',{d:ellD(0,0,X+26,7), class:'n'},'fill:var(--line);opacity:.16');
    const xs=[]; for(let i=0;i<n;i++) xs.push(-X+SP*(i+.5));
    for(const cx of xs){ const q=el(g,'g'); g.chairs.push(q);
      if(chairs){ P(q, rrectD(cx-18,-98,36,54,9), 'var(--woodDk)'); P(q, rrectD(cx-12,-91,24,34,6), 'var(--accentDk)','d'); Lm(q,`M ${cx-7} -86 L ${cx+7} -86`);
        P(q, circleD(cx-18,-96,4), 'var(--wood)','d'); P(q, circleD(cx+18,-96,4), 'var(--wood)','d'); } }
    { const id='kitClip'+(++_kitClipN); el(el(g,'clipPath',{id}),'path',{d:rectD(-X-60,-600,L+120,588)}); const sl=el(g,'g',{'clip-path':`url(#${id})`});
      for(const cx of xs){ g.seats.push(el(sl,'g',{transform:`translate(${cx} 18)`})); g.seatAt.push([cx,18]); } }
    g.table=el(g,'g'); g.cloth=el(g.table,'g');
    for(const lx of [-X+6,X-6]) P(g.table, rectD(lx-6,-12,12,12), 'var(--woodDk)','d');
    let hem=''; const m=Math.max(2,Math.round((L+28)/40)), st=(L+28)/m;
    for(let i=0;i<m;i++){ const a=X+14-st*i; hem+=`Q ${f(a-st/2)} -5 ${f(a-st)} -11 `; }
    P(g.cloth,`M ${-X-12} ${TY} L ${X+12} ${TY} L ${X+14} -11 ${hem}Z`, 'var(--white)');
    // складки: тінь hL і лінії від стільниці до краю
    { let d='', sh=''; for(let i=0;i<=m;i++){ const a=f(-X-14+st*i); if(i>0&&i<m){ d+=`M ${a} ${TY+8} Q ${f(a-2)} -30 ${a} -12 `; sh+=rectD(f(a-1),TY+6,6,f(-17-TY-6))+' '; } }
      if(sh) F(g.cloth, sh, 'var(--hL)'); Ld(g.cloth, d); }
    P(g.cloth, rectD(-X-14,TY-4,L+28,6), 'var(--white)','d');
    xs.forEach((cx,i)=>{ const bw=soupBowl(g, cx, TY-2, .2, {view:'side', steam, tint, lw:k}); g.bowls.push(bw); g.steam.push(bw.steam); g.bowlAt.push([cx,TY-2]); });
  } else {
    const per=Math.ceil(n/2), SP=90, L=per*SP+40, X=L/2, Y=75; g.topY=null;
    const places=[]; for(let i=0;i<n;i++){ const sd=i<per?-1:1, j=i<per?i:i-per; places.push([f(-X+20+SP*(j+.5)),sd]); }
    for(const [cx,sd] of places){ const q=el(g,'g'); g.chairs.push(q);
      if(chairs){ const sy=sd<0?-Y-36:Y-4, by=sd<0?-Y-50:Y+36;
        P(q, rrectD(cx-24,sy,48,40,8), 'var(--woodDk)'); P(q, rrectD(cx-17,sy+6,34,28,5), 'var(--accentDk)','d');
        P(q, rrectD(cx-28,by,56,14,6), 'var(--woodDk)'); Lm(q,`M ${cx-18} ${by+5} L ${cx+18} ${by+5}`); }
      g.seats.push(el(g,'g',{transform:`translate(${cx} ${sd*(Y+20)})`})); g.seatAt.push([cx,sd*(Y+20)]); }
    g.table=el(g,'g'); g.cloth=el(g.table,'g');
    el(g.cloth,'path',{d:rrectD(-X-10,-Y-6,L+28,2*Y+28,8), class:'n'},'fill:var(--line);opacity:.16');
    P(g.cloth, rrectD(-X-14,-Y-14,L+28,2*Y+28,8), 'var(--white)');
    Ld(g.cloth, rectD(-X,-Y,L,2*Y));
    Ld(g.cloth,`M ${-X} ${-Y} L ${-X-12} ${-Y-12} M ${X} ${-Y} L ${X+12} ${-Y-12} M ${-X} ${Y} L ${-X-12} ${Y+12} M ${X} ${Y} L ${X+12} ${Y+12}`);
    F(g.cloth, rectD(-X+16,-12,L-32,24), 'var(--hL)'); Ld(g.cloth, rectD(-X+16,-12,L-32,24));
    for(const [cx,sd] of places){ const by=f(sd*(Y-32)); const bw=soupBowl(g, cx, by, .24, {view:'top', steam, tint, lw:k}); g.bowls.push(bw); g.steam.push(bw.steam); g.bowlAt.push([cx,by]); }
  }
  return g;
}
window._fnDraw = new Set([..._fnNames()].filter(k => !window._fnE.has(k) && !(window._fnDraw && window._fnDraw.has(k))));
