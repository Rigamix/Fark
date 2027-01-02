// A dare is spoken over the table. The offer, the money left on the wood,
// and the hand taking it back are all pictures of the same game decision.
const FarkDareMotion = (() => {
'use strict';

const props = 'Art/Assets/Match/Commoner/Props/optimized/';
const icons = 'Art/Assets/Icons/optimized/';
const gold = icons + 'coin_opt.webp';
const purse = props + 'pouch_opt.webp';
const blind = props + 'pouch03_opt.webp';
const seal = icons + 'parchment_opt.webp';
const sleeve = who => FarkDares.sleeves[who] || FarkDares.sleeves.Grog;
const mystery = who => ['Nell','Squib','Remny'].includes(who);
let active;

function warm(who) {
  for (const src of [sleeve(who), mystery(who) ? blind : purse, gold, seal]) {
    const img = new Image();
    img.src = src;
    img.decode?.().catch(() => {});
  }
}
function node(parent, tag, name, src) {
  const el = document.createElement(tag);
  if (name.startsWith('#')) el.id = name.slice(1);
  else el.className = name;
  if (tag === 'img') {
    el.alt = '';
    el.draggable = false;
    el.src = src;
    el.onerror = () => { el.hidden = true; };
  }
  parent.append(el);
  return el;
}
function cleanup() {
  const s = active;
  if (!s) return;
  active = null;
  clearTimeout(s.expiry);
  s.stop?.();
  s.stage.remove();
  if (s.host.classList.contains('active')) _placeTurnText();
}
function mount(host, view) {
  const stage = node(host, 'div', '#dareStage');
  const bag = node(stage, 'div', '#darePurse');
  const arm = node(stage, 'div', '#dareArm');
  node(arm, 'img', '', sleeve(view.who));
  const speech = FarkSpeech.create(stage,'dareSpeech');
  speech.text.classList.add('dare-line');
  const s = {host,stage,bag,arm,bubble:speech.paper,speech,view,pins:[]};
  active = s;
  s.stop = FarkSpeech.observe(speech,host,layout);
  return s;
}
function prizeCard(s) {
  return [...s.host.querySelectorAll('#famRowP .fcv')].find(el => el.dataset.cid === s.view.cardId);
}
function dress(s) {
  const v = s.view;
  const unit = s.stage.dataset.unit = v.unit || (v.cardId ? 'charge' : 'gold');
  const card = unit === 'charge' && prizeCard(s)?.querySelector('.fcvIn img')?.src;
  const art = card || (unit === 'points' ? seal : v.id === 'purse' ? blind : purse);
  // The second crossing raises the stake without whisking the first one
  // off the table. On a reload both piles should already be there.
  const raised = !!(s.raised || v.stage === 'return' || v.second);
  if (s.art === art && s.raised === raised) return;
  s.raised = raised;
  s.art = art;
  s.bag.replaceChildren();
  s.knot = card ? .22 : art === seal ? .36 : art === blind ? .32 : .395;
  // Height / width of each print, known before the image is decoded.
  s.ratio = card ? 1.41 : art === seal ? .96 : art === blind ? 1.47 : 1.26;
  s.bag.style.setProperty('--knot', s.knot * 100 + '%');
  node(s.bag, 'img', 'dare-bag', art).style.aspectRatio = 'auto 1 / ' + s.ratio;
  if (art === purse) {
    node(s.bag, 'img', 'dare-change', gold);
    node(s.bag, 'img', 'dare-change', gold);
  }
  if (raised) {
    if (unit === 'points') node(s.bag,'img','dare-extra slip',seal);
    else for (let i=0;i<3;i++) node(s.bag,'img','dare-extra',gold);
  }
  node(s.bag, 'i', 'dare-glint');
}
function say(s, copy) {
  s.bubble.hidden = !copy;
  if (copy) FarkSpeech.write(s.speech,copy,{quoted:s.view.who!=='Golgoth',stakes:true});
}
function mark(s) {
  const v = s.view;
  // Vagabond can slide the physical die after the line was spoken.
  // Reuse its pin, but always take the lane from the live die.
  const lanes = s.mode !== 'offer' ? [] : G?._dare?.id === v.id
    ? G.pool.filter(d => d._dareTarget && !d.committed).map(d => d.lane)
    : v.lanes || (v.lane == null ? [] : [v.lane]);
  while (s.pins.length > lanes.length) s.pins.pop().el.remove();
  lanes.forEach((lane,i) => {
    const pin = s.pins[i] ||= {el:node(s.stage,'i','dare-pin')};
    pin.lane = lane;
    pin.el.dataset.lane = lane;
  });
}

// The paper and the purse share the same measured patch of table. Keep
// the last grip during a toss so the hand can return to where it let go.
function layout() {
  const s = active;
  if (!s?.stage.isConnected) return;
  const t = FarkSpeech.table(s.host);
  if (!t) return;
  const {w,h,floor,hand} = t;
  const {stage} = s;
  const shape = w+'/'+h;
  const plan = s.mode === 'offer' ? FarkSpeech.fit(s.speech,t,s) : null;
  if (plan || s.shape !== shape) {
    s.shape = shape;
    s.w = w;
    const grip = plan?.prize || FarkSpeech.grip(t,s);
    s.space = grip.size;
    s.x = grip.x;
    s.y = grip.y;
    s.angle = -8;
    stage.style.setProperty('--grip-x', s.x + 'px');
    stage.style.setProperty('--grip-y', s.y + 'px');
    stage.style.setProperty('--purse-width', s.space + 'px');
    stage.style.setProperty('--paw-width', Math.max(w*.214,s.y*.306) + 'px');
    stage.style.setProperty('--reach-angle', s.angle + 'deg');
  }
  s.bag.hidden = s.mode === 'result' && s.quiet;
  mark(s);
  for (const pin of s.pins) {
    const box = t.dice.find(d=>!d.committed && d.lane===pin.lane);
    pin.el.hidden = !box;
    if (!box) continue;
    const center = (box.left+box.right)/2;
    const bottom = Math.max(hand, t.badge?.bottom||0,
      center-w*.03<plan.right ? plan.bottom : 0,
      Math.abs(center-s.x)<s.space*.8 ? s.y+s.space*s.ratio*(1-s.knot) : 0);
    const edge = t.occupied.has(pin.lane) || box.top-bottom<w*.09;
    pin.el.classList.toggle('edge',edge);
    pin.el.style.left = center+'px';
    pin.el.style.top = (edge ? box.bottom : box.top-.01*w)+'px';
  }
  if (s.label) {
    const pad = s.label.offsetWidth/2 + .04*w;
    s.label.style.left = Math.min(w-pad, Math.max(s.x,pad)) + 'px';
    s.label.style.top = Math.round(hand+Math.min(w*.16,(floor-hand)/2))+'px';
  }
}

// The sleeve is a rigid print. The knot and the paw follow exactly the
// same path until their release frame. Only the purse swings on the way in.
function move(el, frames, duration, delay = 0) {
  el.animate(frames, {duration, delay, fill:el.id === 'dareArm' ? 'none' : 'both', easing:'linear'});
}
function settle(s) {
  for (const el of [s.arm,s.bag,s.bubble,...s.bag.querySelectorAll('.dare-change,.dare-extra')]) {
    el.getAnimations?.().forEach(a => a.cancel());
  }
}
const pose = (x,y,a=0,size=1) => 'translate('+x+'px,'+y+'px) rotate('+a+'deg) scale('+size+')';
function reach(s, take = false, raise = false) {
  const {arm,bag,w} = s;
  const dy = -(s.y + w * .185), dx = -dy * Math.tan(s.angle * Math.PI / 180);
  const grip = (t, tilt=0, size=1) => pose(t*dx, t*dy, tilt, size);
  const slide = 'cubic-bezier(.24,.03,.22,1)';
  const pull = 'cubic-bezier(.62,0,.57,1)';
  const duration = take ? 545 : 810;
  move(arm, [
    {offset:0,   transform:grip(1), opacity:1, easing:slide},
    {offset:.35, transform:grip(-.018,-2), opacity:1, easing:'ease-out'},
    {offset:.44, transform:grip(0,1), opacity:1, easing:'ease-out'},
    {offset:.57, transform:grip(.005,0,1.04), opacity:1, easing:pull},
    {offset:1,   transform:grip(1,2), opacity:1}
  ],duration);
  if (take) {
    move(bag, [
      {offset:0,   transform:grip(0,-9)},
      {offset:.35, transform:grip(0,-9)},
      {offset:.44, transform:grip(0,-15,.95)},
      {offset:.57, transform:grip(.005,-12), easing:pull},
      {offset:1,   transform:grip(1,10)}
    ],duration);
  } else if (raise) {
    [...bag.querySelectorAll('.dare-extra')].forEach((coin,i) => move(coin,[
      {transform:'translate(48%,-130%) scale(.7)',opacity:0},
      {transform:'translate(-25%,-35%) rotate(45deg)',opacity:1,offset:.4},
      {transform:'none',opacity:1}
    ],260,260+55*i));
  } else {
    move(bag, [
      {offset:0,   transform:grip(1,-19), easing:slide},
      {offset:.35, transform:grip(-.018,-2), easing:'ease-out'},
      {offset:.44, transform:grip(0,-12), easing:'ease-out'},
      {offset:.57, transform:grip(.005,-7), easing:'ease-out'},
      {offset:.72, transform:grip(0,-10)},
      {offset:1,   transform:grip(0,-9)}
    ],duration);
    [...bag.querySelectorAll('.dare-change')].forEach((coin,i) => move(coin, [
      {transform:'translate(-135%,-65%) scale(.4)',opacity:0},
      {transform:'translate(-48%,-15%) rotate(88deg)',opacity:1,offset:.4},
      {transform:'rotate(131deg)',opacity:1}
    ],285,310+55*i));
  }
}

// A card charge returns to its actual slot. Gold leaves the board on the
// player's side. Unbanked points join the current turn's tally.
function spill(s) {
  const {stage,w,x,y,host} = s;
  const charge = stage.dataset.unit === 'charge';
  const points = stage.dataset.unit === 'points';
  const target = charge ? prizeCard(s) : points ? host.querySelector('#keptTotal') : null;
  const dest = target?.getBoundingClientRect();
  const bounds = host.getBoundingClientRect();
  const scale = host.clientWidth / bounds.width;
  const dx = (dest?.width ? dest.left + dest.width/2 - bounds.left : bounds.width*.91) * scale - x;
  const dy = (dest?.height ? dest.top + dest.height/2 - bounds.top : bounds.height*.82) * scale - y;
  move(s.bag,[
    {transform:pose(0,0,-9), opacity:1},
    {transform:pose(0,-w*.032,12,1.16), opacity:1, offset:.34},
    {transform:pose(w*.014,0,28,.92), opacity:1, offset:.55},
    {transform:pose(0,w*.03,37,.4), opacity:0}
  ],315);
  for (let i=0;i<7;i++) {
    const theta = i * 2.4;
    const el = node(stage,'i','dare-spark');
    const r = (.07 + (i%3)*.03)*w;
    move(el,[
      {transform:'scale(0)',opacity:0},
      {transform:pose(Math.sin(theta)*r*.7, Math.cos(theta)*r*.7,35),opacity:1,offset:.32},
      {transform:pose(Math.sin(theta)*r, Math.cos(theta)*r,125,.23),opacity:0}
    ],335+i*12,120);
  }
  const count = charge || points ? 1 : 7;
  for (let i=0;i<count;i++) {
    const el = node(stage,'i',count === 1 ? 'dare-fly card' : 'dare-fly');
    const img = node(el,'img','',count === 1 ? s.art : gold);
    const frames = [];
    const arc = w*(points ? .13 : .22 + .045*(i%4));
    const sway = w * (.028*(i%4) + .022) * (i%2 ? 1 : -1);
    for (let k=0;k<=15;k++) {
      const t = k/15, bend = 4*t*(1-t);
      frames.push({
        transform:pose(dx*t + sway*bend,dy*t - arc*bend,count === 1 ? (t-1)*18 : 360*t,.78+.32*bend),
        opacity:Math.min(1,t*9, (1-t)*6)
      });
    }
    move(el,frames,charge ? 640 : 530,130+i*38);
    if (count > 1) move(img,[{transform:'rotateY(0deg)'},{transform:'rotateY(540deg)'}],525,130+i*38);
  }
}
function set(view,mode) {
  const host = document.getElementById('screen-match');
  if (!host || !view) return null;
  if (active && (active.host !== host || active.stage.dataset.result ||
      active.view.id !== view.id || active.view.who !== view.who)) cleanup();
  const s = active || mount(host,view);
  s.view = {...view};
  s.mode = s.stage.dataset.mode = mode;
  delete s.stage.dataset.bet;
  s.quiet = _quietMotion() || !s.arm.animate;
  s.stage.classList.toggle('quiet',s.quiet);
  dress(s);
  say(s,mode === 'offer' && view.copy);
  layout();
  _placeTurnText();
  return s;
}
function show(view,immediate=false) {
  const last = active;
  const before = last?.view;
  if (last?.mode === 'offer' && before.id === view.id && before.who === view.who &&
      before.copy === view.copy && before.stage === view.stage && before.cardId === view.cardId &&
      before.lane === view.lane && String(before.lanes) === String(view.lanes)) return layout();
  const s = set(view,'offer');
  s?.stage.classList.toggle('still',immediate);
  if (!s?.w || s.quiet || immediate) return;
  if (s !== last || before.stage !== view.stage) {
    settle(s);
    reach(s,false,s === last && view.stage === 'return');
  }
  if (!s.bubble.hidden) FarkSpeech.reveal(s.speech,85);
  _patronCue('push');
}
function hold(view) {
  if (active?.mode === 'result') return;
  if (active?.mode === 'hold' && active.view.id === view.id) return;
  set(view,'hold');
}
function preview(armed) {
  if (active?.mode !== 'offer') return;
  const {dataset} = active.stage;
  if (armed == null) delete dataset.bet;
  else dataset.bet = armed ? 'ready' : active.view.stage === 'return' ? 'first' : 'pass';
}
function hide(immediate=false) {
  if (!active) return;
  if (immediate || active.quiet) return cleanup();
  if (active.mode !== 'result') resolve('pass',active.view);
}
function resolve(outcome,view) {
  if (active?.mode === 'result' || (!active && outcome !== 'won')) return;
  const s = set(view || active?.view,'result');
  if (!s) return;
  settle(s);
  s.stage.dataset.result = outcome;
  const won = outcome === 'won';
  const unit = s.stage.dataset.unit;
  const receipt = s.view.resultCopy || (won ?
    (unit === 'charge' ? '+1 use' : '+' + s.view.amount.toLocaleString() + ' ' + unit) : outcome === 'tie' ? 'Tie' : '');
  if (receipt) {
    s.label = node(s.stage,'div','#darePrize');
    s.label.setAttribute('role','status');
    s.label.textContent = receipt;
    layout();
    _placeTurnText();
  }
  if (!s.quiet && s.w) {
    if (won) spill(s);
    else reach(s,true);
    if (s.label) move(s.label,[
      {transform:'translateY(48%) scale(.85)',opacity:0},
      {transform:'translateY(0) scale(1.12)',opacity:1,offset:.16},
      {transform:'translateY(0)',opacity:1,offset:.26},
      {transform:'translateY(-10%)',opacity:1,offset:.78},
      {transform:'translateY(-42%)',opacity:0}
    ],1190,145);
  }
  s.expiry = setTimeout(() => { if (active === s) cleanup(); },receipt ? 1370 : s.quiet ? 0 : 555);
}
function isShowing() { return active?.mode === 'offer'; }

return Object.freeze({warm,show,hold,hide,preview,resolve,cleanup,layout,isShowing});
})();
if (typeof window !== 'undefined') window.FarkDareMotion = FarkDareMotion;
