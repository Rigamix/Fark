// Speech and stakes sit in table coordinates. The paper grows from the
// speaker's side. Nothing in this file advances a turn or draws a game seed.
const FarkSpeech = (() => {
'use strict';
const clamp = (x,lo,hi) => Math.max(lo,Math.min(hi,x));
const px = x => x+'px';
let serial = 0;

function seedOf(line) {
  let h = 2166136261;
  for (let i=0;i<line.length;i++) h = Math.imul(h ^ line.charCodeAt(i),16777619);
  return h>>>0;
}

// Draw in the same units as a 16px line. The folds, nib, texture and
// stroke then scale together, even in a tiny rotated portrait frame.
function outline(w,h,tip,seed,side) {
  let n = seed;
  const rand = () => ((n = (Math.imul(n,1664525)+1013904223)>>>0) / 4294967296);
  const r = Math.min(w*.22,h*.44,15+rand()*3);
  const x = w-1.7, y = h-1.7, a = 1.7;
  // On a one-line reward the side tail must have its own straight edge.
  // Let the two left corners yield to it instead of retracing the stroke.
  const nib = Math.min(6.5,h*.17);
  const corner = side ? Math.min(r,h*.5-nib-a-.75) : r;
  let d = 'M '+corner+' '+a;
  if (!side) {
    const [tx,ty] = tip;
    const foot = clamp(tx+9,r+8,x-r-9);
    // A single closed outline keeps the join ink-free. Aim at the portrait,
    // leaving the tail clear of both the opening quote and the paper's folds.
    d += ' L '+(foot-8)+' '+a+' Q '+(foot-6)+' -2 '+tx+' '+ty+
      ' Q '+(foot+4)+' 0 '+(foot+10)+' '+a;
  }
  function fold(mid,edge,depth,dir) {
    return ' L '+(mid-dir*4)+' '+edge+' l '+(dir*3.8)+' '+depth+' L '+(mid+dir*3)+' '+edge;
  }
  if (w>146) d += fold(w*(.62+.18*rand()),a,1.8+1.5*rand(),1);
  d += ' L '+(x-r)+' '+a+' Q '+(x-3)+' 1 '+x+' '+r;
  if (h>56) d += ' L '+x+' '+(h*.5-4)+' l -2.4 4 2.4 4';
  d += ' L '+(x-.9)+' '+(y-r)+' Q '+(x-2)+' '+y+' '+(x-r-1)+' '+y;
  if (w>100) d += fold(w*(.24+.34*rand()),y,-2-1.4*rand(),-1);
  d += ' L '+(corner-1)+' '+(y-.5)+' Q 3 '+(y-1)+' '+a+' '+(y-corner);
  if (side) d += ' L '+a+' '+(h*.5+nib)+' Q -2 '+(h*.5+3)+' '+tip.join(' ')+' L '+a+' '+(h*.5-nib);
  d += ' L 2.6 '+(corner-1)+' Q 5 2 '+corner+' '+a+' Z';
  return d.replace(/\d+\.\d+/g,v=>(+v).toFixed(2));
}

function paint(paper,seed,font,tip,side=false) {
  const width = paper.offsetWidth, height = paper.offsetHeight;
  if (!width || !height) return;
  const key = [width,height,seed,font,tip.x,tip.y].join('/');
  if (paper._ink === key) return;
  paper._ink = key;
  paper.style.setProperty('--tip-x',px(tip.x));
  paper.style.setProperty('--tip-y',px(tip.y));
  const scale = font/16;
  const w = width/scale, h = height/scale;
  const [tx,ty]=[tip.x/scale,tip.y/scale];
  const left = Math.min(0,tx)-4, top = Math.min(0,ty)-4;
  const sw = w-left+4, sh = h-top+4;
  const path = outline(w,h,[tx,ty],seed,side);
  const id = 'say'+(++serial);
  const svg = '<svg class="dlg-bubble" aria-hidden="true" viewBox="'+[left,top,sw,sh].join(' ')+
    '" width="'+sw*scale+'" height="'+sh*scale+'" style="left:'+px(left*scale)+';top:'+px(top*scale)+'">'+
    '<defs><pattern id="p'+id+'" patternUnits="userSpaceOnUse" width="500" height="155">'+
      '<rect width="500" height="155" fill="#ead9b4"/>'+
      '<image href="Art/Assets/optimized/parchment_texture_opt.webp" width="500" height="155"/></pattern>'+
    '<linearGradient id="l'+id+'" x1=".29" y1=".05" x2=".71" y2=".95">'+
      '<stop stop-color="#d9bd90" stop-opacity=".48"/><stop offset=".24" stop-color="#d9bd90" stop-opacity="0"/>'+
      '<stop offset=".55" stop-color="#4a2f18" stop-opacity="0"/><stop offset="1" stop-color="#4a2f18" stop-opacity=".22"/></linearGradient>'+
    '<filter id="g'+id+'" x="-25%" y="-30%" width="150%" height="160%">'+
      '<feTurbulence type="fractalNoise" baseFrequency=".18" numOctaves="2" seed="'+(seed%9999)+'" result="paper"/>'+
      '<feGaussianBlur in="paper" stdDeviation=".9" result="paper"/>'+
      '<feDisplacementMap in="SourceGraphic" in2="paper" scale="2.5" xChannelSelector="R" yChannelSelector="G"/></filter></defs>'+
    '<g style="isolation:isolate" filter="url(#g'+id+')"><path d="'+path+'" fill="url(#p'+id+')" stroke="#281608" stroke-width="1.6" stroke-linejoin="round"/>'+
    '<path d="'+path+'" fill="url(#l'+id+')" style="mix-blend-mode:overlay"/></g></svg>';
  paper.querySelector('.dlg-bubble')?.remove();
  paper.insertAdjacentHTML('afterbegin',svg);
}

function create(parent,id,textId) {
  const paper = document.createElement('div'), text = document.createElement('div');
  paper.id = id;
  paper.className = 'patron-paper';
  paper.setAttribute('role','status');
  paper.setAttribute('aria-atomic','true');
  text.className = 'patron-line';
  if (textId) text.id = textId;
  paper.append(text);
  parent.append(paper);
  return {paper,text};
}

// Keep the text as text. This leaves the font's kerning, word breaks and
// emphasis intact and gives the browser just one line to announce.
function write(s,copy,{quoted=true,stakes=false}={}) {
  const line = _noOrphan(quoted?'“'+copy+'”':copy);
  if (line === s.line) return;
  s.line = line;
  s.seed = seedOf(line);
  s.key = null;
  const fragment = document.createDocumentFragment();
  const pattern = stakes ? /(\+?\b\d(?:,?\d)+\b(?:\s+(?:gold|points?)\b)?)/gi : /(\*[^*]+\*)/g;
  for (const [i,part] of line.split(pattern).entries()) {
    if (i%2===0) fragment.append(part);
    else {
      const span = document.createElement(stakes?'strong':'em');
      span.textContent = stakes?part:part.slice(1,-1);
      fragment.append(span);
    }
  }
  s.text.replaceChildren(fragment);
}

// Keep the same speaker position through a lead change and a table shake.
// Measure the fanned cards themselves, including their rotated corners.
function table(host) {
  const frame = host.getBoundingClientRect(), w = host.clientWidth, h = host.clientHeight;
  if (!w || !frame.width || !frame.height) return null;
  const sx = w/frame.width, sy = h/frame.height;
  const local = r => r?.width && {
    left:(r.left-frame.left)*sx, right:(r.right-frame.left)*sx,
    top:(r.top-frame.top)*sy, bottom:(r.bottom-frame.top)*sy
  };
  const rect = el => local(el?.getBoundingClientRect());
  const bar = host.querySelector('#raceWrap'), rail = rect(bar);
  const reserve = parseFloat(getComputedStyle(bar).getPropertyValue('--lead-s'))||1;
  const score = rail.bottom+(rail.bottom-rail.top)*Math.max(0,reserve-1)*.66;
  const badge = rect(host.querySelector('#tellBadge'));
  const flag = bar.querySelector('.rbFlagL');
  const speaker = flag ? flag.offsetLeft + flag.offsetWidth*.96 : w*.15;
  const cards = Array.from(host.querySelectorAll('#famRowO .fcv,#oppCards .mcard'),rect).filter(Boolean);
  const hand = Math.max(score,...cards.map(c=>c.bottom));
  const right = Math.max(w*.5,...cards.map(c=>c.right));
  const row = rect(host.querySelector('#throwLine'));
  const dice = [];
  if (G?.phase==='choosing') {
    for (const d of G.pool) {
      const bounds = local(_effectBounds(d.el));
      if (bounds) dice.push({...bounds,lane:d.lane,committed:d.committed});
    }
  }
  // Allow for a high resting die before the first throw. Only use the
  // settled silhouette when it is safe to measure. Never follow a toss.
  let floor = Math.min((row?.top??h*.46)-w*.07,...dice.map(d=>d.top));
  const actions = host.querySelectorAll('.fp-pin.wing,.fp-pin.preview'), occupied = new Set();
  let wings = Infinity;
  for (const el of actions) {
    if (!el.offsetHeight) continue;
    occupied.add(+el.dataset.lane);
    const center = parseFloat(el.style.top);
    const half = el.offsetHeight*.5;
    if (el.classList.contains('wing')) {
      const style = getComputedStyle(el);
      const inset = parseFloat(style.getPropertyValue('--wing-ink'))||0;
      wings = Math.min(wings,center-half+inset*2*half);
      floor = Math.min(floor,center+half-parseFloat(style.lineHeight)-1);
    } else {
      const label = getComputedStyle(el,'::after');
      const rise = (parseFloat(label.bottom)||0)+(parseFloat(label.height)||0);
      floor = Math.min(floor,center+half-rise);
    }
  }
  if (wings>hand+w*.2) floor = Math.min(wings,floor);
  const turn = rect(host.querySelector('#turnNum'))?.bottom || score;
  const nearFlag = w-bar.querySelector('.rbFlagR').offsetWidth*reserve;
  return {w,h,speaker,score,hand,badge,cards,right,dice,floor,occupied,wings,turn,nearFlag};
}

// The stake belongs to the right of the speech. On a shallow table an
// empty space beside the rival's fan can give the words an entire line.
function seat(t,item,raised) {
  const {w,hand,floor,badge,score,right,speaker} = t;
  const margin = w*.033, gap = w*.019;
  const beside = badge && badge.right<w*.24 && floor-badge.bottom<w*.195;
  const left = beside ? badge.right+gap : margin;
  const tx = Math.max(speaker,left+w*.007);
  const cover = t.cards.filter(c=>c.left<tx+w*.078 && c.right>tx);
  const head = Math.max(score,beside?0:badge?.bottom||0,...cover.map(c=>c.bottom));
  const room = floor-Math.max(hand,head);
  const tip = clamp(room*.13,w*.026,w*.048);
  const pad = clamp(room*.075,w*.008,w*.032);
  const top = Math.ceil(Math.max(hand+pad,head+tip+pad*.62));
  const y = Math.max(head+pad*.55,top-w*.065);
  let max = w-left-margin, prize = null;
  if (item) {
    const {ratio,knot} = item;
    const under = raised && top-score < w*.11 && t.nearFlag-right>w*.13;
    const start = raised ? (under?t.turn:score) : hand;
    const end = raised ? top : floor;
    const wall = under?t.nearFlag:w;
    const size = Math.min(w*.142,(end-start-gap)/(ratio+.18),raised?(wall-right-2*gap)/1.48:Infinity);
    if (size < w*(raised?.042:.066)) return null;
    const x = raised ? (wall+right)/2-size*.085 : w-margin-size*.81;
    const mid = raised ? (start+end)/2 : start+Math.min((end-start)*.5,w*.16);
    const rise = knot*size*ratio;
    const rim = gap*.5+size*.085;
    prize = {size,x,y:mid+rise-size*ratio*.5, rise, height:size*ratio, start:start+rim, end:end-rim};
    if (!raised) max = x-size*.66-left-gap;
  }
  // Route the tail up through the gap beside the rule on short tables.
  return {left,top,max:Math.floor(max),height:Math.floor(floor-pad*.77-top),
    tip:{x:tx-left,y:y-top},prize,raised,clearance:top-hand,wings:t.wings};
}

function grip(t,item) {
  return seat(t,item,false)?.prize || seat(t,item,true)?.prize ||
    {x:t.w*.875,y:(t.hand+t.floor)/2,size:t.w*.078};
}

function measure(s,slot,font,leading,padX,padY) {
  const {paper,text} = s;
  const style = paper.style;
  style.width = px(slot.max);
  style.fontSize = px(font);
  style.lineHeight = leading;
  style.padding = px(padY+font*.07)+' '+px(padX)+' '+px(Math.max(2.2,padY-font*.07));
  const height = paper.offsetHeight;
  const lines = Math.round(text.offsetHeight/(leading*font));
  return {...slot,height,lines,font,fits:height<=slot.height&&lines<=3&&text.scrollWidth<=text.clientWidth+1};
}

// Measure at the permitted width, then remove unused space from the
// balanced lines. The range is measured in the same scale as its paper,
// even during an entrance animation.
function finish(s,plan) {
  const {paper,text} = s;
  const range = document.createRange();
  range.selectNodeContents(text);
  const used = range.getBoundingClientRect().width;
  const width = text.getBoundingClientRect().width;
  const excess = width>0 ? Math.floor(text.clientWidth*(1-used/width))-2 : 0;
  let tight = clamp(plan.max-excess,Math.min(plan.max,plan.font*5.2),plan.max);
  paper.style.width = px(tight);
  if (paper.offsetHeight>plan.height || text.scrollWidth>text.clientWidth+1) {
    tight = plan.max;
    paper.style.width = px(tight);
  }
  paper.style.left = px(plan.left);
  paper.style.top = px(plan.top);
  if (plan.prize&&!plan.raised) {
    const p = plan.prize;
    p.x = Math.min(p.x,plan.left+tight+p.size*.92);
    p.y = clamp(plan.top+(plan.height-p.height)*.5,p.start,p.end-p.height)+p.rise;
  }
  plan.right = plan.left+paper.offsetWidth;
  plan.bottom = plan.top+paper.offsetHeight;
  // Reroll is always readable and keeps its full hit area. Only omit
  // the ornamental wings if they would actually print over this line.
  const p = plan.prize;
  const bottom = Math.max(plan.bottom,p?p.y-p.rise+p.height+p.size*.09:0);
  paper.classList.toggle('tight-wings',bottom+1>plan.wings);
  paint(paper,s.seed,plan.font,plan.tip);
  s.plan = plan;
  return plan;
}

function fit(s,t,item) {
  const {w,h,hand,badge,right,floor} = t;
  // Selection, hover and glint updates often ask again for the same box.
  const key = [w,h,t.speaker,t.score,t.turn,hand,badge?.bottom,badge?.right,right,
    t.cards[0]?.left,Math.floor(floor),t.wings,item?.ratio,item?.knot].join('/');
  if (key===s.key) return s.plan;
  s.key = key;
  const regular = seat(t,item,false);
  const high = item && seat(t,item,true);
  const slots = [regular,high].filter(Boolean);
  if (!slots.length) slots.push(seat(t,null,false));
  const base = Math.min(21,Math.max(7.5,w*.041));
  // Use available width first, then trade the blank rim for room, then
  // reduce the type. Small remarks keep their natural width.
  s.paper.style.letterSpacing = '';
  let plan;
  for (const [factor,leading,horiz,vert] of [
    [1,1.19,1.02,.77], [1,1.15,.92,.58], [.95,1.13,.86,.48], [.90,1.11,.8,.41],
    [.86,1.09,.72,.37], [.86,1.04,.72,.30]
  ]) {
    const font = Math.round(base*factor*4)/4;
    for (const slot of slots) {
      plan = measure(s,slot,font,leading,font*horiz,font*vert);
      if (!plan.fits) continue;
      if (plan.lines>1 && factor===1) {
        const next = measure(s,slot,font*.96,leading,font*.92,font*vert);
        if (next.fits && next.lines<plan.lines) return finish(s,next);
        plan = measure(s,slot,font,leading,font*horiz,font*vert);
      }
      return finish(s,plan);
    }
  }
  // At the tiniest landscape scale the longest tavern story can run
  // to a fourth line. Tighten its tracking before shrinking any glyphs.
  if (plan.lines>3) {
    s.paper.style.letterSpacing = '-.035em';
    const font = plan.font;
    plan = measure(s,slots.at(-1),font,1.1,font*.69,font*.4);
  }
  return finish(s,plan);
}

// Watch the objects which define this line, never the animated SVG.
// A new greeting, a loaded font or a rebuilt rule may arrive after layout.
function watch(host,refresh,targets) {
  let frame = 0, stopped = false;
  function queue() {
    if (stopped || frame) return;
    frame = requestAnimationFrame(()=>{
      frame = 0;
      if (!stopped && host.isConnected) refresh();
    });
  }
  const observer = typeof ResizeObserver==='undefined'?null:new ResizeObserver(queue);
  function attach() {
    if (!observer) return;
    observer.disconnect();
    observer.observe(host);
    if (targets) for (const el of host.querySelectorAll(targets)) observer.observe(el);
  }
  // A resize can reposition an existing action one frame after its die.
  // Watch those controls, including replacements, without watching ink.
  const pins = {childList:true,subtree:true,attributeFilter:['style','class']};
  const structure = targets && new MutationObserver(records=>{
    for (const record of records) {
      if (record.target.matches('.fp-rail,.fp-pin.wing,.fp-pin.preview')) {
        queue();
        continue;
      }
      for (const el of [...record.addedNodes,...record.removedNodes]) {
        if (el.matches?.('.fp-rail')) {
          if (el.isConnected) structure.observe(el,pins);
        }
        else if (el.matches?.(targets)) attach();
        else continue;
        queue();
      }
    }
  });
  attach();
  if (structure) {
    structure.observe(host,{childList:true});
    const rail = host.querySelector('.fp-rail');
    if (rail) structure.observe(rail,pins);
  }
  window.addEventListener('resize',queue);
  document.fonts?.addEventListener('loadingdone',queue);
  document.fonts?.ready.then(queue);
  return ()=>{
    stopped = true;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    if (structure) structure.disconnect();
    window.removeEventListener('resize',queue);
    document.fonts?.removeEventListener('loadingdone',queue);
  };
}
function observe(s,host,refresh) {
  return watch(host,()=>{
    s.key = null;
    refresh();
    _placeTurnText();
  },'#raceWrap,#famRowO,#tellBadge,#throwLine');
}

// Let the line grow from its tip. A high card behind a short tail
// limits how far the paper may travel, even on the first frame.
function reveal(s,delay=0) {
  s.enter?.cancel();
  if (!s.plan || !s.paper.animate || _quietMotion()) return;
  const {clearance,tip} = s.plan;
  const start = clamp(1-(clearance-2)/Math.max(1,-tip.y),.76,1);
  s.enter = s.paper.animate([
    {opacity:0,transform:'scale('+start+')'},
    {opacity:1,transform:'scale(1.012)',offset:.7},
    {opacity:1,transform:'none'}
  ],{duration:255,delay,fill:'backwards',easing:'ease-out'});
}

let current;
function say(box,copy,quoted) {
  const host = box.parentElement;
  const s = current ||= create(box,'dlgScroll','dlgText');
  write(s,copy,{quoted});
  s.key = null;
  function refresh() {
    const t = table(host);
    if (t) fit(s,t);
  }
  refresh();
  reveal(s);
  _placeTurnText();
  return observe(s,host,refresh);
}

function aside(paper,text) {
  const seed = seedOf(text.textContent);
  function draw() {
    const font = parseFloat(getComputedStyle(text).fontSize);
    paint(paper,seed,font,{x:-font*.92,y:paper.offsetHeight*.54},true);
  }
  draw();
  return watch(paper,draw);
}
return Object.freeze({create,write,table,fit,grip,observe,reveal,say,aside});
})();
