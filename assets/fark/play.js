// One choice owns the table at a time. Only the last deliberate input spends
// the card. All random draws are part of the match, never part of painting.
const FarkPlay=(()=>{
'use strict';
const aimed=new Set(['steady_hand','transmute','magnet','newtons_cradle','lucky_dip','juggler','counterfeit']);
const trapType={sleight:'_sleight',tar_pit:'_tar'};
const rollable=()=>G.pool.filter(_freeForCard);
const distinct=(a,b)=>a!==b&&a.val!==b.val;
function targets(id){
  const free=rollable();
  if(id==='transmute')return free.filter(d=>free.some(o=>distinct(d,o)));
  if(id==='counterfeit')return free.filter(d=>free.some(o=>distinct(d,o)||o.mat!==d.mat&&G.pF?.some(c=>c.id===id&&c.tier>=2)));
  return free;
}
function lanes(){
  return (G.matchOppDice||[]).map((mat,lane)=>({mat,lane,val:_d3MatFace(mat),
    blocked:_lmOccupied(lane)||G._ovDie?.lane===lane}));
}
function reason(c){
  const id=c.id;
  if(trapType[id]){
    if(!['choosing','idle'].includes(G.phase))return 'WAIT FOR YOUR TURN';
    if(_lmLive(trapType[id]).length)return 'ALREADY SET';
    const seats=lanes();
    if(!seats.some(x=>!x.blocked))return 'NO OPEN LANE';
    if(id==='tar_pit'){
      const cuts=_lmLive().filter(m=>m.t==='_tar'||m.t==='_snuff');
      if(seats.filter(x=>x.lane!==G._ovDie?.lane&&!cuts.some(m=>m.lane===x.lane)).length<2)return 'NO OPEN LANE';
    }
    return '';
  }
  if(id==='ill_omen'){
    if(!['choosing','idle'].includes(G.phase))return 'WAIT FOR YOUR TURN';
    if(G._famIllOmen)return 'BET PLACED';
    return G.oPts>0?'':'WAIT FOR YOUR RIVAL TO SCORE';
  }
  if(id==='reprisal'){
    if(!['choosing','idle'].includes(G.phase))return 'WAIT FOR YOUR TURN';
    if(G.bestBank)return 'UNAVAILABLE IN HIGH ROLLER';
    if(c.state?.reprisalTurn===G.turnNum)return 'ONE BET PER TURN';
    return FarkRules.reprisalStake(G.pPts)?'':'BANK POINTS FIRST';
  }
  if(G.phase!=='choosing')return 'ROLL FIRST';
  if(id==='dead_mans_wager')return G._deathMultiplier?'ALREADY ACTIVE':'';
  const n=targets(id).length;
  if(id==='transmute'&&!n)return 'NEED TWO DIFFERENT NUMBERS';
  if(id==='juggler'&&n<3)return 'NEED THREE LOOSE DICE';
  if(['counterfeit','lucky_dip'].includes(id)&&n<2)return 'NEED TWO LOOSE DICE';
  return n?'':'NO LOOSE DICE';
}
function install(fx){
  for(const id of [...aimed,'domino','reprisal','dead_mans_wager',...Object.keys(trapType)]){
    fx[id]={reason,canUse(c,actor){
      if(actor==='o')return !!trapType[id]&&FarkRivals.target(G,id==='sleight'?'sleight':'tar')>=0;
      return !!G&&!reason(c);
    },use(c,actor,d){
      if(actor==='o'){
        if(!trapType[id])return false;
        const kind=id==='sleight'?'sleight':'tar';
        const lane=FarkRivals.target(G,kind);
        if(!FarkRivals.arm(G,kind,lane))return false;
        plant(c.id,actor,lane);return true;
      }
      if(trapType[id])trap(c);
      else if(id==='domino')domino(c);
      else if(id==='reprisal')reprisal(c);
      else if(id==='dead_mans_wager')wager(c);
      else if(id==='transmute'||targets(id).includes(d)){
        if(id==='steady_hand')toss(c,[d]);
        else if(id==='magnet')toss(c,rollable().filter(o=>o.val===d.val),{focus:d});
        else pick(c,d);
      }
      return false;
    }};
  }
}
function pay(c,owner){
  const i=G.pF.indexOf(c);
  if(i<0||!_famCanPlay(i,owner)||!_turns.accepts('p')||reason(c))return false;
  c.charges--;
  globalThis.FarkDares?.played(G);
  famRenderRow();_familyCue('p',c.id,i);
  return true;
}
function lock(){
  G.phase='rolling';setBtns(false,false);
  _renderSelTags([],0,true);
}
function edit(d,v,spin=true){
  d.sel=false;d.el?.classList.remove('selected','sel');
  _setDieVal(d,v,{tableReroll:true,fromRest:true,imprint:!spin});
}
function settle(done){
  const scope=_activeTurn(G);
  _afterRowSettle('#playerDiceRow',85,()=>{
    if(!_turnCurrent(scope,false)||scope.busting||scope.settled)return;
    const free=G.pool.filter(d=>!d.committed&&!d._shattered);
    if(!anyScoring(null,effectiveCards(),null,free)&&!_anchorRescues(effectiveCards()))return _resolveDeadRoll(free);
    G.phase='choosing';refreshSelUI();famRenderRow();done?.();
    _saveSettledHand();
  });
}
function bump(d,keys){
  if(_quietMotion()||!d?.el)return;
  const body=window.D3X?._dieOfChip(d.el);
  if(body)return D3X.nudge(body,keys);
  d.el.animate?.(keys.map(k=>({transform:'translate('+(k.dx||0)+'px,'+(k.dy||0)+'px) scale('+(k.sc||1)+') rotate('+(k.rt||0)+'deg)',offset:k.o})),{duration:keys.at(-1).t});
}
function center(el){
  const r=_effectBounds(el);
  return r&&{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};
}
// Two dice can be far apart. Move up out of the line of play before
// converging, make contact at the midpoint and return to each original lane.
function impact(a,b,rival=false){
  if(_quietMotion()||window.FKFX?.on===false)return 0;
  const left=a.lane<b.lane?a:b,right=left===a?b:a;
  const A=window.D3X?._dieOfChip(left.el),B=window.D3X?._dieOfChip(right.el);
  const span=right.lane-left.lane,travel=span>1;
  const hit=travel?296:208,time=hit*2+28,point=hit/time;
  const keys=[{o:0},{o:.13,dx:travel?-.045:-.38,e:'ease-in'},
    {o:point,dx:1,sc:1.045},{o:point+.06,dx:1,sc:1.025},
    {o:.94,dx:0},{o:.965,dx:0,sc:.96},{o:1,t:time}];
  if(A?.phys&&B?.phys&&!A.roll&&!B.roll){
    // A cube's reach along table X depends on its actual yaw.
    function reach(d){
      const q=d.phys.q;
      return .5*(Math.abs(1-2*(q.y*q.y+q.z*q.z))+Math.abs(2*(q.x*q.z+q.y*q.w)));
    }
    const x=(A.phys.x+B.phys.x)*.5,z=(A.phys.z+B.phys.z)*.5;
    for(const [d,s] of [[A,-1],[B,1]]){
      D3X.nudge(d,keys);
      d.nudge.arc={x:x+s*reach(d)*1.045-d.phys.x,z:z-d.phys.z+(rival?.21:-.21),
        y:travel?1.66+.09*span:.65};
    }
  }else{
    const l=center(left.el),r=center(right.el);
    if(l&&r)for(const [die,p,q] of [[left,l,r],[right,r,l]]){
      const dx=Math.sign(q.x-p.x)*Math.max(0,Math.abs(q.x-p.x)-(p.w+q.w)*.48)/2;
      bump(die,keys.map(k=>({...k,dx:(k.dx||0)*dx,dy:Math.max(0,k.dx||0)*((q.y-p.y)/2-(travel?50:16))})));
    }
  }
  // Let both render paths present contact before sampling the new face.
  return hit+14;
}
function collide(c,a,b){
  if(!distinct(a,b)||!pay(c))return;
  const hit=FarkRules.collision(a,b,()=>_matchRandom('effects'));
  const {receiver:d,from,val}=hit;
  lock();
  const delay=impact(a,b);
  _turnLater(_activeTurn(G),()=>{
    Haptic.tap();
    FarkMarks.action('p','transmute',[hit.source,d]);
    const orig=_transLabel(d,from);
    edit(d,val,false);
    _cardRead('p',c.id,orig+' → '+_transLabel(d,val));
    settle(()=>FarkTable.transmute(G,d,from,c.charges));
  },delay,false);
}
function toss(c,dice,opts={}){
  if(!dice.length||!pay(c))return;
  lock();
  // Reserve the whole draw once. A pause or a slower frame cannot
  // change which die gets which draw.
  const relay=c.id==='newtons_cradle';
  const faces=dice.map(d=>c.id==='steady_hand'?rollFaceExclude(d._originalMat||d.mat,d.val,d):_rollD(d));
  if(!relay)FarkMarks.action('p',c.id,dice,opts);
  function reveal(i){
    const d=dice[i],next=dice[i+1];
    if(relay)FarkMarks.action('p',c.id,[d],{next,dir:opts.dir,step:i});
    edit(d,faces[i]);
    if(!next)return settle();
    if(relay&&!_quietMotion())_turnLater(_activeTurn(G),()=>reveal(i+1),100,false);
    else reveal(i+1);
  }
  reveal(0);
}
function domino(c){
  const p=panel('Domino Effect','Turn every loose die onto its side.',['Cancel']);
  p.box.classList.add('fp-domino');
  const sides=button('');sides.className='fp-domino-row';
  sides.setAttribute('aria-label',c.tier>=3?'Swipe left or right to tip the dice':'Tip dice right');
  p.body.append(sides);
  for(const d of rollable().sort((a,b)=>a.lane-b.lane))face(sides,d);
  if(c.tier>=3)p.actions.append(button('Tip left',()=>tip(-1)));
  p.actions.append(button('Tip right',()=>tip(1)));
  gesture(sides,x=>tip(c.tier>=3&&x<-12?-1:1));
  function tip(dir){
    if(!p.valid()||p.token.committed||!pay(c,p.token))return;
    p.token.committed=true;
    const dice=rollable().sort((a,b)=>dir*(a.lane-b.lane));
    const poses=dice.map(d=>FarkTable.readTopple(d,dir));
    G._dominoDraw={dir,poses};
    _saveSettledHand('card-draw');
    p.close(()=>applyDomino(dice,dir,poses));
  }
}
function applyDomino(dice,dir,poses,restoring=false){
  lock();
  FarkTable.topple(dice,poses,dir,'p',()=>{
    // Store the new faces even if the changed row turned into a bust.
    _saveSettledHand('domino-settled');
    delete G._dominoDraw;
    settle();
  },restoring);
}
function resumeDomino(){
  const {dir,poses,applied}=G._dominoDraw||{},dice=rollable();
  if(Math.abs(dir)!==1||!Array.isArray(poses)||!poses.length||
     !poses.every(p=>dice.some(d=>d.lane===p?.lane)&&Number.isInteger(p.face)&&p.face>=1&&p.face<=6)){
    delete G._dominoDraw;return false;
  }
  if(applied){
    delete G._dominoDraw;
    lock();settle();return true;
  }
  applyDomino(dice,dir,poses,true);return true;
}
function material(d,mat,exchange=false){
  const el=d.el,prev=d.mat;
  d.mat=mat;
  if(!el)return;
  el._trueMat=mat;
  el.classList.replace('dtype-'+prev,'dtype-'+mat);
  const dress=()=>{
    if(el._d3){el._d3.mat=el._d3.matKey=mat;D3._paint(el._d3);}
    if(window.D3X?.ready){
      const m=D3X._dieOfChip(el);
      if(m)D3X._changeSkin(m,mat);
    }
  };
  // Resolve the trade immediately, then let the incoming painted die
  // cover the colour change, including when another symbol goes first.
  if(exchange&&el.isConnected&&window.FKFX?.on&&!_quietMotion()){
    const owner=G;
    _cues.play({duration:1400,valid:()=>owner===G&&el.isConnected&&d.el===el&&el._trueMat===mat,
      paint(){if(FarkMarks.reached('swap',el,.67))return false;},
      cleanup(why){if(why!=='stale'&&el.isConnected&&owner===G&&el._trueMat===mat)dress();}
    });
  }else dress();
}
function clearCopy(d){
  if(!d._originalMat)return;
  const old=d._originalMat;delete d._originalMat;
  material(d,old);
}
function copy(c,d,other){
  if(!pay(c))return;
  lock();
  const travel=FarkMarks.action('p',c.id,[other,d]);
  _turnLater(_activeTurn(G),()=>{
    if(c.tier>=2){d._originalMat??=d.mat;material(d,other.mat);}
    edit(d,other.val,false);
    G._turnBonusPot=(G._turnBonusPot||0)+famDef(c.id).p[c.tier-1];
    settle();
  },travel?325:0,false);
}
function button(label,fn){
  const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;
}
function panel(title,help,back,accept){
  const scope=_activeTurn(G),token={scope};
  _gbModalOpen('<div class="fk-faces fp-choice" role="dialog" aria-modal="true"><div class="fk-prompt"></div><div class="fp-body"></div><div class="fp-help"></div><div class="fk-actions"></div></div>');
  const modal=document.getElementById('gbModalHost'),box=modal.querySelector('.fp-choice'),body=box.querySelector('.fp-body');
  window._transDie=token;
  box.querySelector('.fk-prompt').textContent=title;
  const helpEl=box.querySelector('.fp-help');helpEl.textContent=help;
  const actions=box.querySelector('.fk-actions'),clean=[];
  const valid=()=>window._transDie===token&&_turnCurrent(scope,false);
  function close(fn){
    if(!valid())return;
    _gbModalClose(true);fn?.();
  }
  const escape=e=>{if(e.key==='Escape'&&back){e.preventDefault();e.stopPropagation();if(!token.committed)close(back[1]);}};
  document.addEventListener('keydown',escape,true);
  modal._disposePicker=()=>{
    if(window._transDie===token)window._transDie=null;
    for(const dispose of clean)dispose();
    document.removeEventListener('keydown',escape,true);
  };
  if(back)actions.append(button(back[0],()=>{if(!token.committed)close(back[1]);}));
  if(accept)actions.append(button(accept[0],()=>close(accept[1])));
  return {box,body,helpEl,actions,close,valid,clean,token};
}
function face(parent,d){
  const span=document.createElement('span');span.className='fp-face';
  span.setAttribute('aria-label',d.mat+' '+d.val);
  parent.append(span);
  try{
    const img=new Image();
    const {mat,ench,val}=d;
    const draw=()=>{
      const print=ench&&window.FarkSigns?.faces(ench);
      img.src=FarkBone.cssFaces(mat,getDie(mat)?.faces,D3X.PIP,D3X.MATCOL[mat],print,ench?.face||0)[val-1];
    };
    draw();
    if(ench)window.FarkSigns?.whenReady([ench],()=>{if(img.isConnected)draw()});
    img.alt='';span.append(img);
  }catch{span.innerHTML=_bsMiniDie(d.val,d.mat);}
  return span;
}
function gesture(el,fn,move){
  let p;
  el.style.touchAction='none';
  el.onpointerdown=e=>{
    if(p||e.button!==0)return;
    if(e.isPrimary===false)return;
    p={id:e.pointerId,x:e.clientX,y:e.clientY};
    el.setPointerCapture(e.pointerId);
  };
  el.onpointermove=e=>{if(p?.id===e.pointerId)move?.(e,e.clientX-p.x,e.clientY-p.y);};
  el.onpointercancel=el.onlostpointercapture=()=>{p=null;move?.(null,0,0);};
  el.onpointerup=e=>{
    if(p?.id!==e.pointerId)return;
    const {x,y}=p;p=null;e.preventDefault();
    // A touch also synthesizes a click. Keep it on the control that owns
    // the touch, even if committing removes the control above a live die.
    if(e.pointerType==='touch'){
      const swallow=event=>{
        if(Math.hypot(event.clientX-e.clientX,event.clientY-e.clientY)>12)return;
        event.preventDefault();event.stopImmediatePropagation();clear();
      };
      const clear=()=>window.removeEventListener('click',swallow,true);
      window.addEventListener('click',swallow,true);
      setTimeout(clear,340);
    }
    fn(e.clientX-x,e.clientY-y,e);
  };
  el.onclick=e=>{if(!e.detail)fn(0,0,e);};
}
// The card owns these picks. Never borrow the scoring tap handlers or change
// die.sel to preview an effect. Only the resolver can change a face or a hold.
function pick(c,first,slot=G.pF.indexOf(c)){
  const name=c.id,scope=_activeTurn(G),free=_cardTargets(name);
  const card=_liveCard('p',name,typeof slot==='string'?undefined:slot);
  const aim=free?.length&&FarkAim.measure(name,G.pool,free,_effectBounds,card);
  if(!aim||!free.some(d=>aim.byDie(d))||first&&(!free.includes(first)||!aim.byDie(first)))return;
  const trophy=typeof slot==='string',picked=first?[first]:[];
  const pair=name==='transmute',cradle=name==='newtons_cradle',eye=name==='gamblers_eye';
  const stone=name==='alchemists_chisel',multi=pair||stone||cradle||['lucky_dip','counterfeit','juggler'].includes(name);
  const n=name==='juggler'?3:2;
  const ctl=new AbortController(),signal=ctl.signal;
  const btns=[],tray=document.createElement('div');
  tray.className='fp-guides';tray.dataset.card=name;
  const ink=document.createElementNS('http://www.w3.org/2000/svg','svg');
  ink.setAttribute('aria-hidden','true');ink.classList.add('fp-ink');
  const controls=document.getElementById('controls'),roll=document.getElementById('btnRoll');
  const bar=document.createElement('div');bar.className='fp-pair-bar';
  bar.innerHTML='<div role="status"><strong></strong><span></span></div>';
  const title=bar.querySelector('strong'),body=bar.querySelector('span');
  const close=button('',cancel);
  close.setAttribute('aria-label','Cancel '+(famDef(name)?.name||c.name));
  const rr=roll.getBoundingClientRect(),rc=controls.getBoundingClientRect();
  bar.style.top=(rr.top+rr.height*.5-rc.top)+'px';
  let fire,cleanup;
  const choice=_dieChoice={card:c,dispose(){
    ctl.abort();cleanup?.();aim.clear();tray.remove();bar.remove();card?.classList.remove('fp-active');
  }};
  function cancel(){if(_dieChoice===choice)_cancelDieChoice();}
  if(eye){
    fire=button('',()=>{
      if(!live()||!picked.length||picked.length>=free.length)return;
      const hold=picked.slice();
      cancel();activateCard(name,hold);
    });
    fire.className='fp-fire';bar.append(fire);
  }
  bar.append(close);controls.append(bar);document.body.append(tray);
  card?.classList.add('fp-active');
  _paintQuick();Haptic.tap();_cardPress('p',name,trophy?undefined:slot,true);
  function caption(a,b){
    body.textContent='';
    if(eye){
      fire.disabled=!picked.length||picked.length>=free.length;
      fire.textContent='Reroll '+(free.length-picked.length);
      title.textContent=picked.length>=free.length?'Leave one to roll':'Tap dice to hold';
    }else if(pair){
      title.textContent=b?'Release to match':a?'Tap a different number':'Tap two different numbers';
      body.textContent=b?'Both dice show '+a.val+' or '+b.val+' · 50/50':
        a?'Each number has a 50% chance.':'Both dice will match. It’s a 50/50 chance.';
    }else if(stone){
      title.textContent=a?'Pick a different material':'Pick two materials';
      body.textContent='The left die copies the right.';
    }else if(a&&multi){
      title.textContent=cradle?'Flick left or right':name==='counterfeit'?'Pick a die to copy':
        name==='juggler'&&picked.length===1?'Pick two more dice':'Pick one more die';
    }else title.textContent=_aimPrompts[name];
  }
  function live(){
    return _dieChoice===choice&&_turnCurrent(scope,false)&&_playerCanAct('die')&&
      _playSource(slot)===c&&_famCanPlay(slot)&&!_whyPlay(slot);
  }
  function use(d){
    if(!live()||!_cardTargets(name)?.includes(d))return;
    if(eye){
      if(picked.includes(d))picked.splice(picked.indexOf(d),1);else picked.push(d);
      Haptic.tap();show();return;
    }
    if(!multi){
      aim.release(d);cancel();
      if(trophy)activateCard(name,d);else famUse(slot,'p',d);
      return;
    }
    if(!first){
      first=d;picked.push(d);Haptic.tap();
      if(cradle)addArrows(aim.byDie(d));
      show();return;
    }
    if(picked.includes(d)){
      if(d===first)cancel();
      else{picked.splice(picked.indexOf(d),1);show();}
      return;
    }
    if(!accepts(d))return;
    if(cradle)return send(d.lane<first.lane?-1:1);
    picked.push(d);
    if(picked.length<n){Haptic.tap();show();return;}
    aim.release(d);cancel();
    if(!picked.every(o=>_cardTargets(name).includes(o)))return;
    if(stone)return activateCard(name,picked);
    if(pair)collide(c,first,d);
    if(name==='counterfeit')copy(c,first,d);
    if(name==='lucky_dip')dip(c,picked);
    if(name==='juggler')juggle(c,picked);
  }
  function accepts(d){
    if(!first||eye)return true;
    if(cradle)return pathFrom(Math.sign(d.lane-first.lane)).includes(d);
    if(pair)return distinct(first,d);
    if(stone)return first.mat!==d.mat;
    if(name==='counterfeit')return distinct(first,d)||c.tier>=2&&d.mat!==first.mat;
    return true;
  }
  function pathFrom(dir){
    return first&&dir?FarkRules.trail(G.pool,first,dir):[];
  }
  function send(dir){
    if(!live())return;
    const path=pathFrom(dir);
    cancel();toss(c,path,{dir});
  }
  function addArrows(r){
    for(const dir of [-1,1]){
      const path=pathFrom(dir);
      if(path.length<2&&pathFrom(-dir).length>1)continue;
      const a=button(dir===-1?'‹':'›',()=>send(dir));a.className='fp-arrow';
      a.style.left=Math.max(22,Math.min(innerWidth-22,r.x+dir*28))+'px';
      a.style.top=(r.y-r.height*.65-25)+'px';a.setAttribute('aria-label',dir<0?'Flick left':'Flick right');tray.append(a);
    }
  }
  function show(){
    caption(first);
    aim.guides(ink,picked,accepts);
    for(const {b,d} of btns){
      b.dataset.picked=picked.includes(d)?'yes':'no';
      b.disabled=!picked.includes(d)&&!accepts(d);
      b.setAttribute('aria-pressed',picked.includes(d));
    }
  }
  for(const d of free){
    const r=aim.byDie(d);if(!r)continue;
    const b=button('');b.className='fp-seat';
    b.dataset.lane=d.lane;
    b.setAttribute('aria-label','Die '+(d.lane+1)+', '+_transLabel(d,d.val)+(d.sel?', selected for scoring':''));
    b.style.cssText='left:'+r.x+'px;top:'+r.y+'px;width:'+Math.max(42,r.width)+'px;height:'+Math.max(44,r.height)+'px';
    btns.push({b,d});tray.append(b);
    function hover(e){
      const entry=e&&aim.at(e.clientX,e.clientY);
      return entry?.legal&&btns.find(x=>!x.b.disabled&&x.d===entry.die)?.d;
    }
    let marked;
    function preview(to){
      if(marked===to||_dieChoice!==choice)return;
      marked=to;
      if(!to){show();return;}
      if(pair){
        const source=first||d;
        const other=distinct(source,to)?to:null;
        caption(source,other);
        aim.guides(ink,[source],x=>distinct(source,x),other);
      }else if(cradle&&first&&d===first&&to!==d){
        aim.guides(ink,pathFrom(Math.sign(to.lane-d.lane)),accepts);
      }else aim.guides(ink,picked,accepts,to);
    }
    gesture(b,(x,y,e)=>{
      marked=null;
      if(Math.hypot(x,y)<10)return use(d);
      if(cradle&&d===first&&Math.abs(x)>16)return send(Math.sign(x));
      const to=hover(e);
      if(pair&&live()){
        const source=first||d;
        if(to&&distinct(source,to)&&(!first||first===d||to===d)){
          if(!first){first=d;picked.push(d);}
          use(to);
        }
      }else if(to&&d===first&&to!==first)use(to);
      if(_dieChoice===choice)show();
    },(e,x,y)=>{
      if(_dieChoice!==choice)return;
      if(!e){marked=null;show();return;}
      if(pair&&Math.hypot(x,y)<10)return;
      const to=hover(e);
      preview(!pair||!first||first===d||to===d?to:null);
    });
    b.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)preview(d);});
    b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!e.buttons)preview(d);};
    b.onpointerleave=e=>{if(!e.buttons)preview(null);};
    b.onfocus=()=>{if(b.matches(':focus-visible'))preview(d);};
    b.onblur=()=>preview(null);
  }
  if(cradle&&first)addArrows(aim.byDie(first));
  tray.append(ink);show();
  if(name==='sacrifice')cleanup=pull(btns,slot,c);
  window.addEventListener('resize',cancel,{signal});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')cancel();},{signal});
}
function dip(c,picked,saved=null){
  const p=panel('Lucky Dip','',['Cancel']);
  p.box.classList.add('fp-dip');
  const stage=document.createElement('div');stage.className='fp-dip-stage';p.body.append(stage);
  const dice=document.createElement('div');dice.className='fp-dip-dice';dice.inert=true;stage.append(dice);
  const cup=button('');cup.className='fp-cup';cup.setAttribute('aria-label','Shake cup');
  const art=new Image();art.alt='';art.src='Art/Assets/Match/Commoner/Props/optimized/mug_empty_opt.webp';
  cup.append(art);stage.append(cup);
  p.helpEl.setAttribute('role','status');
  p.actions.append(button('Shake cup',shake));
  gesture(cup,shake);
  if(saved)shake();
  function shake(){
    if(!p.valid()||p.token.committed||(!saved&&!pay(c,p.token)))return;
    p.token.committed=true;
    const result=saved||FarkRules.luckyDip(c.tier,picked[0],picked[1],()=>_matchRandom('effects'),_rollD);
    if(!saved){
      G._luckyDipDraw=result.map(([die,value])=>[die.lane,value]);
      _saveSettledHand('card-draw');
    }
    lock();
    cup.disabled=true;p.actions.inert=true;p.box.classList.add('shaking');
    const ordered=result.slice().sort((a,b)=>a[0].lane-b[0].lane);
    for(const [die,value] of ordered){
      const shown=face(dice,{...die,val:value});
      shown.classList.toggle('guaranteed',die===result[0][0]);
    }
    const quiet=saved||_quietMotion();
    _turnLater(p.token.scope,()=>{
      if(!p.valid())return;
      p.box.classList.add('revealed');dice.inert=false;
      p.helpEl.textContent=ordered.map(([die,value])=>'Die '+(die.lane+1)+': '+value).join(' · ');
      _turnLater(p.token.scope,()=>p.close(()=>{
        delete G._luckyDipDraw;
        FarkMarks.action('p',c.id,result.map(([die])=>die));
        for(const [die,value] of result)edit(die,value,!saved);
        settle();
      }),quiet?430:680,false);
    },quiet?0:420,false);
  }
}
function resumeDip(){
  const saved=G._luckyDipDraw,c=G.pF.find(card=>card.id==='lucky_dip');
  const result=Array.isArray(saved)&&saved.filter(Array.isArray).map(([lane,value])=>[G.pool.find(d=>d.lane===lane),value]);
  if(!c||result?.length!==2||result[0][0]===result[1][0]||
     !result.every(([die,v])=>die&&!die.committed&&!die._shattered&&Number.isInteger(v)&&v>=1&&v<=6)){
    delete G._luckyDipDraw;return false;
  }
  dip(c,null,result);return true;
}
function omen(c){
  const terms=FarkBank.omenTerms(famDef(c.id).p[c.tier-1]);
  const p=panel('Ill Omen','A wrong call gives your rival '+terms.risk+' points.',['Cancel']);
  const bets=document.createElement('div');bets.className='fp-omen-bets';p.body.append(bets);
  for(const [mode,label] of [['under','Under 500'],['bust','They Bust']]){
    const b=button('',()=>p.close(()=>{
      if(!pay(c))return;
      G._famIllOmen={tier:c.tier,mode};
      _cardRead('p',c.id,mode==='bust'?'They Bust':'Under 500');
      paint();
      if(G.phase==='idle'&&S?.pendingMatch?.boundary?.next==='ready')saveMatchState();
      else _saveSettledHand();
    }));
    b.dataset.bet=mode;
    const title=document.createElement('strong');title.textContent=label;
    const win=document.createElement('span');win.textContent='Steal up to '+terms[mode].toLocaleString();
    b.append(title,win);bets.append(b);
  }
}
function juggle(c,picked){
  if(!pay(c))return;
  const draw=picked.map(d=>_rollD(d));
  // Save the spend and the advanced roll stream before showing either outcome.
  _saveSettledHand('epic');
  const p=panel('The Juggler','Keep the whole row you prefer.',['Keep old',()=>{
    FarkMarks.action('p',c.id,picked,{stay:true});
  }],['Take new',()=>{
    lock();FarkMarks.action('p',c.id,picked);picked.forEach((d,i)=>edit(d,draw[i]));settle();
  }]);
  for(const fresh of [false,true]){
    const line=document.createElement('div');line.className=fresh?'fp-trio fresh':'fp-trio';line.textContent=fresh?'New':'Old';
    picked.forEach((d,i)=>face(line,{...d,mat:fresh?(d._originalMat||d.mat):d.mat,val:fresh?draw[i]:d.val}));
    p.body.append(line);
  }
}
// Only a fresh placement casts from the card. A refill, resize, or
// restored game just paints the settled marker where it belongs.
const cast=new WeakMap();
function plant(id,actor,lane){
  const list=cast.get(G)||[];
  list.push({id,actor,lane,start:_cues.now()});
  cast.set(G,list);
  paint();
}
function trap(c){
  const tar=c.id==='tar_pit',seats=lanes();
  const p=panel(famDef(c.id).name,tar?'Block a rival die next turn. Bank to set the trap.':'Pick a rival die. It rerolls when they try to score it. Bank to set the trap.',['Cancel']);
  const row=document.createElement('div');row.className='fp-traps';p.body.append(row);
  for(const d of seats){
    const b=button('',()=>p.close(()=>{
      if(lanes()[d.lane]?.blocked!==false||!pay(c))return;
      _lmArm(trapType[c.id],d.lane,1);
      plant(c.id,'p',d.lane);
      _cardRead('p',c.id,(getDie(d.mat)?.name||d.mat)+' · Lane '+(d.lane+1)+(tar?' sits out next turn.':' rerolls if scored.'));
      paint();_saveSettledHand();
    }));
    b.disabled=d.blocked;b.dataset.lane=d.lane;
    b.setAttribute('aria-label','Lane '+(d.lane+1)+' · '+d.mat+(d.blocked?' taken':''));
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=144;canvas.dataset.slot=d.lane;
    b.append(canvas);
    const tag=document.createElement('small');tag.textContent=d.blocked?'Taken':_dieShortName(d.mat);b.append(tag);
    row.append(b);
  }
  _paintMenuDice(row,seats,G._oEnchArr||[]);
  const drop=button('');drop.className='fp-glob';drop.dataset.kind=c.id;
  drop.setAttribute('aria-label','Drag onto a die or tap a die');p.body.append(drop);
  function follow(e,x,y){
    drop.style.translate=e?x+'px '+y+'px':'';
    drop.style.pointerEvents='none'; // Pick the lane underneath.
    const target=e&&document.elementFromPoint(e.clientX,e.clientY)?.closest('.fp-traps button:enabled');
    drop.style.pointerEvents='';
    for(const b of row.children)b.classList.toggle('over',target===b);
    return target;
  }
  gesture(drop,(x,y,e)=>{const dest=follow(e,x,y);follow(null);dest?.click();},follow);
}
// The preview, the animated cube and its flat fallback use the same face set.
// A missing illustration falls back to BUST, never to a pip or the Break mark.
// Lift just the pigments from the illustrated sheet. The continuous
// bone ground, including all the worn edges, belongs to the die model.
const wagerArt=typeof Image==='function'?new Image():null;
if(wagerArt)wagerArt.src='assets/fark/signs/wager-bone.webp';
let wagerInks;
function wagerPrint(tier){
  const faces=FarkRules.wagerFaces(tier),loaded=wagerArt?.naturalWidth>0;
  function stamp(n,side=false){
    const cv=document.createElement('canvas');cv.width=cv.height=192;
    const x=cv.getContext('2d',{willReadFrequently:true});
    if(side){x.translate(192,0);x.rotate(Math.PI/2);}
    if(loaded){
      const w=wagerArt.naturalWidth/2,h=wagerArt.naturalHeight/2;
      const x0=n===3?w:0,y0=n?0:h;
      x.drawImage(wagerArt,x0+.085*w,y0+.085*h,.84*w,.84*h,6,6,180,180);
      // Key the original paper out along the green channel. Preserve
      // dry brush skips and anti-aliased ink, with no light sticker edge.
      const pixels=x.getImageData(0,0,192,192),p=pixels.data;
      for(let i=0;i<p.length;i+=4){
        const density=Math.max(0,Math.min(1,(156-p[i+1])/100));
        p[i]=Math.min(n?91:171,p[i]);p[i+1]=Math.min(53,p[i+1]);p[i+2]=Math.min(38,p[i+2]);
        p[i+3]*=density*density*(3-2*density);
      }
      x.putImageData(pixels,0,0);
    }else{
      x.fillStyle=n?'#361b10':'#91251b';x.textAlign='center';x.textBaseline='middle';
      x.font='124px "JMH Beda", Georgia, serif';x.fillText(n?'×'+n:'Bust',96,96,175);
    }
    return cv;
  }
  const signs=wagerInks||{0:stamp(0),2:stamp(2),3:stamp(3),side:stamp(0,true)};
  if(loaded)wagerInks=signs;
  const straight=[null,...faces.map(n=>signs[n])];
  // The left side of the preview uses the second UV island, whose up
  // axis runs across the die. Rotate only this print, not the CSS fallback.
  const byValue=straight.slice();byValue[2]=signs.side;
  return {carvedBone:true,src:'wager-'+faces.join('')+(loaded?'':'-text'),byValue,quarterTurn:2,straight};
}
function wagerDie(tier,player){
  const el=player?button(''):document.createElement('div');
  el.className='fp-wager-die';el.dataset.owner=player?'p':'o';
  const slot=document.createElement('div'),shadow=document.createElement('i');
  el.append(shadow,slot);
  if(player){
    player.body.append(el);
    el.setAttribute('aria-label','Roll Dead Man’s Hand');
  }else{
    const root=document.getElementById('screen-match'),r=root.getBoundingClientRect();
    const line=document.getElementById('throwLine').getBoundingClientRect();
    const mid=(line.top+line.bottom)*.5-r.top;
    const edge=document.getElementById('famRowP')?.getBoundingClientRect();
    const gap=(edge?.top||r.bottom)-r.top-mid;
    el.style.top=(mid+Math.min(r.width*.32,Math.max(r.width*.22,gap*.55)))/r.height*100+'%';
    root.append(el);
  }
  let model,print,flat,last,closed=false;
  const faces=FarkRules.wagerFaces(tier);
  function fallback(v){
    if(!flat){
      model?.dispose();model=null;
      flat=document.createElement('span');flat.className='fp-face';
      slot.replaceChildren(flat);
    }
    if(last===v)return;
    last=v;
    try{
      const urls=FarkBone.cssFaces('bone',[1,2,3,4,5,6],D3X.PIP,D3X.MATCOL.bone,{...print,byValue:print.straight});
      if(!print||!urls?.[v-1])throw new Error('No canvas');
      const img=new Image();img.src=urls[v-1];img.alt='';
      flat.replaceChildren(img);
    }catch{flat.textContent=faces[v-1]?'×'+faces[v-1]:'Bust';}
  }
  try{
    print=wagerPrint(tier);
    model=FarkTable.turnModel({mat:'bone',val:3},slot,null,false,print);
    model?.land(3);
  }catch{model?.dispose();model=null;}
  if(!model){
    const art=new Image();art.className='fp-wager-art';art.alt='';
    art.onerror=()=>{if(!closed&&slot.contains(art))fallback(3);};
    art.src='assets/fark/signs/wager-die.webp';slot.replaceChildren(art);
  }
  function turn(u,side,v){
    if(model&&window.D3X?.ready&&!D3X.fail){
      try{model.tumble(u,side,v);return;}catch{}
    }
    fallback(u===1?v:1+Math.floor(u*6));
  }
  function dispose(){
    if(closed)return;
    closed=true;model?.dispose();el.remove();
  }
  if(player)player.clean.push(dispose);
  return {el,slot,shadow,turn,dispose};
}
function bonus(actor,v,tier=1,player=null,resuming=false){
  const far=actor==='o',die=player?.die||wagerDie(tier);
  const {el,slot,shadow}=die,multiplier=FarkRules.wagerFaces(tier)[v-1];
  const quiet=resuming||_quietMotion(),hit=quiet?0:470,rest=quiet?0:650,fade=quiet?0:160;
  const duration=rest+1510+fade,valid=_tableValid();
  const result=multiplier===3?'Triple':multiplier===2?'Double':'Bust!';
  el.classList.add('fp-result');el.dataset.phase='rolling';
  let touched=false,landed=false;
  const stop=_cues.play({duration,valid,paint(t){
    if(!landed){
      const f=quiet?1:Math.min(1,t/hit);
      const k=quiet?1:Math.min(1,Math.max(0,(t-hit)/(rest-hit)));
      const bounce=4*k*(1-k),height=4*f*(1-f)*10+3.8*bounce;
      const u=t>=rest?1:.932*(1-(1-f)**1.28)+.068*(1-(1-k)**2);
      slot.style.transform='translateY('+(-height)+'%) rotate('+((far?-1:1)*(8*Math.sin(f*Math.PI)-3*bounce))+'deg) scale('+(1+height*.009)+')';
      shadow.style.opacity=1-height*.036;
      shadow.style.transform='scale('+(1-height*.018)+')';
      die.turn(u,far?-1:1,v);
    }
    if(!touched&&t>=hit){
      touched=true;
      el.dataset.outcome=multiplier?'win':'bust';
      if(!resuming){
        SFX.land(0,1,far,true,{},11,1);
        FarkMarks.action(actor,'dead_mans_wager',[],{target:el,multiplier});
      }
    }
    if(!landed&&t>=rest){
      landed=true;
      el.dataset.phase='settled';el.dataset.result=multiplier;
      el.setAttribute('aria-label',result);
      if(player){
        const note=player.helpEl;
        note.dataset.outcome=el.dataset.outcome;
        const headline=document.createElement('strong');headline.textContent=result;
        note.replaceChildren(headline);
      }else{
        _cardRead('o','dead_mans_wager',multiplier?'They bank '+result.toLowerCase()+' this turn.':'A skull! They bust.');
      }
    }
    if(fade&&duration-t<fade)(player?.box||el).style.opacity=(duration-t)/fade;
  },cleanup(){if(far)die.dispose();}});
  if(player)player.clean.push(stop);
  return duration;
}
function wager(c,savedFace=0){
  const p=panel('Dead Man’s Hand','',['Cancel']);
  p.box.classList.add('fp-wager');
  p.helpEl.setAttribute('role','status');
  const tier=c.tier||1;
  p.die=wagerDie(tier,p);
  p.actions.append(button('Roll die',roll));
  gesture(p.die.el,roll);
  if(savedFace)roll();
  function roll(){
    if(!p.valid()||p.token.committed||(!savedFace&&!pay(c,p.token)))return;
    p.token.committed=true;
    const face=savedFace||1+Math.floor(_diceRandom()*6);
    if(!savedFace){
      G._wagerFace=face;
      _saveSettledHand('card-draw');
    }
    lock();
    p.die.el.disabled=true;p.actions.inert=true;
    p.box.classList.add('cast');
    p.helpEl.replaceChildren();
    const duration=bonus('p',face,tier,p,!!savedFace);
    _turnLater(p.token.scope,()=>p.close(()=>{
      delete G._wagerFace;
      const multiplier=FarkRules.wagerFaces(tier)[face-1];
      if(!multiplier)return doBust();
      G._deathMultiplier=multiplier;
      // No table die was rolled, targeted or deselected by this card.
      G.phase='choosing';refreshSelUI();famRenderRow();_saveSettledHand();
    }),duration,false);
  }
}
function resumeWager(){
  const c=G.pF.find(card=>card.id==='dead_mans_wager');
  if(!c||!Number.isInteger(G._wagerFace)||G._wagerFace<1||G._wagerFace>6){
    delete G._wagerFace;return false;
  }
  wager(c,G._wagerFace);return true;
}
function pull(btns,slot,c){
  const ctl=new AbortController(),signal=ctl.signal,card=_liveCard('p',c.id,slot);
  if(card)card.classList.add('fp-hungry');
  let start;
  for(const {b,d} of btns){
    b.addEventListener('pointerdown',e=>{
      if(e.button===0)start={d,x:e.clientX,y:e.clientY,id:e.pointerId};
    },{signal});
  }
  const move=e=>{
    if(!start||start.id!==e.pointerId)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(dy<10&&!start.drag)return;
    if(!start.drag){
      start.drag=document.createElement('i');start.drag.className='fp-pull';face(start.drag,start.d);
      document.body.append(start.drag);
    }
    start.drag.style.left=e.clientX+'px';start.drag.style.top=e.clientY+'px';
  };
  document.addEventListener('pointermove',move,{signal});
  document.addEventListener('pointerup',e=>{
    if(!start||e.pointerId!==start.id)return;
    const {drag,d}=start;start=null;
    if(!drag)return;
    drag.remove();
    const at=center(card);_cancelDieChoice();
    if(at&&Math.abs(e.clientX-at.x)<at.w*.68&&Math.abs(e.clientY-at.y)<at.h*.65)famUse(slot,'p',d);
  },{signal});
  document.addEventListener('pointercancel',()=>{start?.drag?.remove();start=null;},{signal});
  return ()=>{start?.drag?.remove();ctl.abort();card?.classList.remove('fp-hungry');};
}
const coinFront='Art/Assets/Icons/optimized/coin_opt.webp';
function coinArt(){
  const img=new Image();img.alt='';img.src=coinFront;return img;
}
function offerGold(amount,onAccept,onDecline){
  const risk=Math.min(G.pPts,Math.max(0,amount));
  const offer='You busted. Reroll to save the turn.';
  const warning=risk?' Bust again and lose '+risk.toLocaleString()+' from your bank.':' Your bank is safe.';
  const p=panel('Fool’s Gold',offer+warning,['End turn',onDecline]);
  p.box.classList.add('fp-gold');
  const gold=button('');gold.className='fp-coin';gold.setAttribute('aria-label','Stake and reroll');
  gold.append(coinArt());p.body.append(gold);
  function stake(){
    if(!p.valid()||p.token.committed)return;
    p.token.committed=true;
    p.close(onAccept);
  }
  p.actions.append(button('Reroll',stake));
  gesture(gold,stake,(e,x,y)=>{gold.style.translate=e?Math.max(-20,Math.min(20,x/3))+'px '+Math.max(-44,Math.min(10,y/2))+'px':'';});
}
function goldStake(lost=false){
  if(_quietMotion())return;
  const root=document.getElementById('screen-match'),line=document.getElementById('throwLine');
  const wood=root.getBoundingClientRect(),row=line.getBoundingClientRect();
  if(!row.width||!wood.height)return;
  const img=coinArt();img.className='fp-staked-coin'+(lost?' lost':'');
  img.style.top=(row.top-wood.top+row.height*.14)+'px';
  root.append(img);
  _cueAnimation(img,460,()=>img.remove());
}
function reprisal(c){
  const stake=FarkRules.reprisalStake(G.pPts);
  const p=panel('Reprisal','Double your stake or lose it.',['Cancel']);
  const b=button('');b.className='fp-coin';b.setAttribute('aria-label','Bet '+stake.toLocaleString()+' points');
  b.append(coinArt());p.body.append(b);
  p.actions.append(button('Bet '+stake.toLocaleString(),commit));
  gesture(b,commit);
  function commit(){
    if(!p.valid()||p.token.committed||!pay(c,p.token))return;
    p.token.committed=true;
    p.close(()=>flipReprisal(c,'p'));
  }
}
function rivalReprisal(done){
  const c=G.oF?.find(card=>card.id==='reprisal'&&!card.broken&&card.charges>0);
  if(!c||G.bestBank||_cardBlocked('o')||!FarkRules.reprisalStake(G.oPts)||G.pPts-G.oPts<1000)return false;
  if(G.oPts+FarkRules.reprisalStake(G.oPts)<G.pPts&&G.oTurns+2<G.turnCap)return false;
  c.charges--;
  _familyCue('o',c.id,G.oF.indexOf(c));
  famRenderRow();
  flipReprisal(c,'o',done);
  return true;
}
function flipReprisal(c,actor,done){
  const scope=_activeTurn(G),p=actor==='p',stake=FarkRules.reprisalStake(G[actor+'Pts']);
  const won=_matchRandom('effects')<.5;
  c.state.reprisalTurn=G.turnNum;
  _applyFamilyScore(_planScoreChange(G,{kind:won?'gain':'loss',amount:stake,actor,from:actor,to:actor,source:c.id,reason:'coin'}));
  const win=G[actor+'Pts']>=G.target;
  if(p){
    if(win)_saveTurnBoundary('won');
    else if(G.phase==='idle')saveMatchState();
    else _saveSettledHand();
    G._rollLocked=true;setBtns(false,false);
  }
  _presentFlips(G,[{owner:actor,won,stake,total:won?stake:-stake,reprisal:true}],()=>{},null,undefined,()=>{
    if(!_turnCurrent(scope,false))return;
    if(win){_finishAfter(p,0);return;}
    if(!p){done();return;}
    G._rollLocked=false;
    if(G.phase==='idle')setBtns(true,false);else refreshSelUI();
    famRenderRow();
  });
}
function coin(){
  const p=panel('Double or Nothing','Flick or tap the coin to bank.',['Back']);
  const b=button('');b.className='fp-coin';b.setAttribute('aria-label','Flip coin');
  b.append(coinArt());p.body.append(b);
  gesture(b,()=>p.close(()=>handleBank(true)),(e,x,y)=>{b.style.translate=e?'0 '+Math.max(-52,Math.min(20,y/2))+'px':'';});
}
// The rival marks a numbered seat, not a physical die. A Vagabond swap can
// move a good die out of danger. Revalidate the whole keep after the surprise.
function spring(selection){
  if(!Number.isInteger(G._oSleight)||!G._oSleight)return false;
  const d=selection.find(x=>x.lane===G._oSleight-1);
  if(!d)return false;
  G._oSleight=0;lock();FarkMarks.action('o','sleight',[d]);paint();edit(d,rollFaceExclude(d._originalMat||d.mat,d.val,d));
  famFire('cardHit',{actor:'p',src:'sleight'});
  FarkMarks.card('o','sleight',undefined,undefined,true);_cardRead('o','sleight','Your die in lane '+(d.lane+1)+' changed face.');
  settle();return true;
}
function rival(free,used,again){
  const mark=_lmDueList('_sleight')[0],d=mark&&free.find((x,i)=>used[i]&&x.lane===mark.lane);
  if(!d)return false;
  _lmHit(mark.lane);_lmSpend('_sleight');
  FarkMarks.action('p','sleight',[d]);paint();
  FarkOpponent.set(d,rollFaceExclude(d._originalMat||d.mat,d.val,d));
  famFire('cardHit',{actor:'o',src:'sleight'});
  FarkRegulars.used(G,'p','sleight');FarkMarks.card('p','sleight',undefined,undefined,true);
  _cardRead('p','sleight','Lane '+(d.lane+1)+' sprung. Their die changes face.');
  _afterRowSettle('#oppDiceRow',80,again);return true;
}
// One finger holds the gaze. Reopening a paid forecast does not draw again.
let flash;
function gaze(show){
  document.body.classList.toggle('fp-gaze',!!show);
  if(show)_famRefloatGhosts();
}
function peekAgain(i){
  if(G?.pF?.[i]?.id!=='stargazer'||!G._famPeekVals||G.phase!=='choosing')return false;
  gaze(true);clearTimeout(flash);flash=setTimeout(()=>gaze(false),1800);return true;
}
function hold(i,el,e){
  if(G?.pF?.[i]?.id!=='stargazer'||G.phase!=='choosing'||e.button>0||e.touches?.length>1)return false;
  const paid=!!G._famPeekVals,scope=_activeTurn(G),t=e.touches?.[0]||e;
  if(!paid&&(!_famCanPlay(i)||_whyPlay(i)))return false;
  let active=false;
  const ctrl=new AbortController(),signal=ctrl.signal;
  const timer=setTimeout(()=>{
    if(!_turnCurrent(scope,false)||_famDrag?.live||!el.isConnected)return;
    if(!paid){_famDrag?.cancel();famUse(i,'p');}
    if(!G._famPeekVals)return;
    clearTimeout(flash);active=true;el._ignoreClickUntil=performance.now()+1200;
    gaze(true);
  },270);
  function end(){
    clearTimeout(timer);ctrl.abort();
    if(active){gaze(false);el._ignoreClickUntil=performance.now()+500;}
  }
  for(const type of ['mouseup','touchend','touchcancel','blur','pagehide'])window.addEventListener(type,end,{signal});
  for(const type of ['mousemove','touchmove'])window.addEventListener(type,event=>{
    if(active)return;
    const v=event.touches?.[0]||event;
    if(Math.hypot(v.clientX-t.clientX,v.clientY-t.clientY)>9)end();
  },{signal,passive:true});
  return paid;
}
function linkPair(v,actor='p'){
  const dice=actor==='p'?G.pool.filter(d=>(d.sel||d.committed)&&!d._frozen):_tableDice('o');
  const pair=dice.filter(d=>d.val===v&&d.el?.isConnected);
  if(pair.length>1)FarkMarks.action(actor,'honeytrap',pair.slice(0,2));
}
// The regular deal, a card throw and a rival's deal resolve at different
// points in the animation. Taste the broth only after the actual landing.
function landed(actor,dice,honey,forecasts){
  const free=dice.filter(d=>!d.committed&&!d.kept&&!d._frozen&&!d._fogged&&!d._shattered&&d.el?.isConnected);
  const p=actor==='p';
  const pot=(p?G.pF:G.oF)?.find(card=>!card.broken&&card.id==='slow_cook');
  if((p?G.turnRollCount:G._oRollNum)>=2&&pot){
    FarkMarks.card(actor,'slow_cook',undefined,undefined,true);
    if(free.length)FarkMarks.action(actor,'slow_cook',free);
    else SFX.cardFire('slow_cook',!p,true);
    if(p)FarkScoreInk.accent(_liveCard('p','slow_cook',G.pF.indexOf(pot))?.querySelector('.fcv-simmer'),
      'slow_cook',famDef('slow_cook').p[pot.tier-1],true);
  }
  if(honey&&free.includes(honey))FarkMarks.action(actor,'honeytrap',[honey],{land:true});
  if(forecasts?.length){
    const matched=free.filter(d=>d!==honey&&forecasts.some(k=>k.lane===d.lane&&k.val===d.val));
    if(matched.length)FarkMarks.action(actor,'stargazer',matched,{land:true});
  }
}
function landedAfterThrow(actor,dice,honey,forecasts){
  if(!honey&&!forecasts?.length&&!((actor==='p'?G.pF:G.oF)?.some(c=>!c.broken&&c.id==='slow_cook')))return;
  const turn=_activeTurn(G),ticket=turn?.roll,valid=_tableValid();
  const row=actor==='p'?'#playerDiceRow':'#oppDiceRow';
  _cues.play({duration:2400,valid:()=>valid()&&turn?.roll===ticket,paint(ms){
    if(ms<64||!_rowSettled(row))return;
    landed(actor,dice,honey,forecasts);return false;
  }});
}
const planted=new WeakSet();
let frame;
// On the wood there's a soft bank behind the dice. Its nearer wisps
// pass in front as the die descends. Neither layer follows the bounce.
function fogBank(screen,node,drop,box,nearby,rect){
  let back=node._bank;
  if(!back){
    back=node._bank=document.createElement('i');
    back.setAttribute('aria-hidden','true');
    back.dataset.lane=node.dataset.lane;
    back.style.setProperty('--drift',node.style.getPropertyValue('--drift'));
    screen.appendChild(back);
  }
  back.className='fp-vapour'+(node.classList.contains('no-motion')?' no-motion':'');
  back.style.left=node.style.left;back.style.top=node.style.top;
  if(drop)drop.node=node;
  const inFront=box?(drop?.depth??1):0;
  node.style.opacity=inFront;
  // Feather only the edge facing a nearby die. A close pair never
  // squeezes the artwork into a narrow stripe.
  const half=rect.width*.108;
  let left=half,right=half;
  if(box)for(const other of nearby){
    if(!other||Math.abs(other.y-box.y)>half+.38*other.h)continue;
    const delta=other.x-box.x,room=Math.max(half*.49,Math.abs(delta)-other.w*.42);
    if(delta<0)left=Math.min(left,room);else right=Math.min(right,room);
  }
  node.style.setProperty('--cut-l',(half-left).toFixed(1)+'px');
  node.style.setProperty('--cut-r',(half-right).toFixed(1)+'px');
}
// A Snare lies on the wood. Only the near arc passes above the die,
// at contact. Keep both arcs independent of its airborne scale and yaw.
function snareLoop(screen,rail,node,rect,box,d,grounded){
  if(!node._loops)node._loops=[screen,rail].map((parent,i)=>{
    const a=document.createElement('i');
    a.className='fp-noose'+(i?' near':'');
    a.setAttribute('aria-hidden','true');a.dataset.lane=node.dataset.lane;
    parent.appendChild(a);
    return a;
  });
  if(node._target!==d?.el){
    if(node._target?._snarePin===node)delete node._target._snarePin;
    node._target=d?.el;
    if(node._target)node._target._snarePin=node;
  }
  const tight=grounded&&d?.sel;
  const x=box.x-rect.left,y=box.y-rect.top;
  for(const a of node._loops){
    a.style.left=x+'px';a.style.top=y+'px';
    a.classList.toggle('over',!!grounded);
    a.classList.toggle('taut',!!tight);
    a.classList.toggle('no-motion',_quietMotion());
  }
  node.style.top=y-rect.width*.101+'px';
  node.style.removeProperty('--wing-offset');
  node.classList.toggle('taut',!!tight);
}
// Preserve the actual loop size in local die coordinates during the
// handoff to the bank animation, including a half-finished selection.
function takeSnare(el){
  const pin=el?._snarePin;
  if(!pin?._loops)return;
  const r=pin._loops[1].getBoundingClientRect(),b=center(el);
  if(!r.width||!b?.w)return;
  pin._caught=true;
  const k=48/b.w;
  return {x:(r.left+r.width/2-b.x)*k,y:(r.top+r.height/2-b.y)*k,w:r.width*k,h:r.height*k};
}
function clearPin(node){
  if(node._loops){
    if(node._target?._snarePin===node){
      delete node._target._snarePin;delete node._target._snareDrop;
    }
    const [back,front]=node._loops,remove=()=>{back.remove();front.remove()};
    node.remove();
    if(node._caught||_quietMotion()){remove();return;}
    // No penalty when the die is left behind. Entire loop on the wood
    // before any other die passes over it.
    front.remove();
    _cues.play({duration:280,valid:_tableValid(),paint(ms){
      const t=ms/280;
      back.style.opacity=1-t*t*(3-2*t);
      back.style.transform='translateY('+(12*t)+'%) scale('+(1+.12*t)+','+(1-.31*t)+')';
    },cleanup:remove});
    return;
  }
  const back=node._bank;
  if(!back||_quietMotion()){
    if(!_quietMotion()&&node.classList.contains('_tar')&&node.classList.contains('vacant')){
      delete node.dataset.key;
      _cues.play({duration:260,valid:_tableValid(),paint(ms){
        const f=ms/260;node.style.opacity=1-f*f;node.style.scale=(1-f*.57)+' '+(1-f*.85);
      },cleanup:()=>node.remove()});return;
    }
    back?.remove();node.remove();return;
  }
  delete node.dataset.key;
  node.className='fog-lift';
  node.setAttribute('aria-hidden','true');
  const duration=360,opacity=Number(node.style.opacity);
  _cues.play({duration,valid:_tableValid(),paint(ms){
    const t=ms/duration,a=1-t*t*(3-2*t);
    node.style.opacity=opacity*a;
    back.style.opacity=.94*a;
    node.style.transform=back.style.transform='translateY('+(-12*t)+'%)';
  },cleanup:()=>{back.remove();node.remove()}});
}
function paint(){
  if(frame)return;
  frame=requestAnimationFrame(()=>{
    frame=0;
    if(!G||G._endMatchFired||_currentScreen!=='match'){
      document.querySelector('.fp-rail')?.replaceChildren();
      document.querySelectorAll('.fp-vapour,.fp-noose').forEach(n=>n.remove());return;
    }
    const screen=document.getElementById('screen-match'),row=document.getElementById('throwLine');
    if(!row)return;
    const turn=G.phase==='choosing',live=turn||G.phase==='idle',roll=G.turnRollCount||0;
    for(const [actor,target,armed] of [['p','.tokO',G._famIllOmen],['o','.tokP',G._oIllOmen]]){
      const host=screen.querySelector(target);if(!host)continue;
      const old=host.querySelector('.fp-omen');
      if(!armed)old?.remove();
      else {
        const token=old||document.createElement('i');token.className='fp-omen';
        token.title='Ill Omen · '+(armed.mode==='bust'?'They Bust':'Under 500');
        token.dataset.bet=armed.mode==='bust'?'bust':'under';
        if(!old)host.append(token);
        if(typeof armed==='object'&&!planted.has(armed)){
          planted.add(armed);FarkMarks.action(actor,'ill_omen',[],{target:token});
        }
      }
    }
    // Printed card cues are part of the card and disappear on a row rebuild.
    for(const [id,level] of [['slow_cook',Math.min(4,roll)],['short_fuse',Math.min(3,roll)],
        ['falling_star',Math.min(1,(G.turnPts||0)/(famDef('falling_star').p[(famInst('falling_star')?.tier||1)-1]))]]){
      const card=_liveCard('p',id);
      if(!card||card.classList.contains('broken'))continue;
      let sign=card.querySelector('.fp-level');
      if(!live||!level||_quietMotion()){sign?.remove();continue;}
      if(!sign){sign=document.createElement('i');sign.className='fp-level '+id;card.append(sign);}
      sign.style.setProperty('--progress',id==='falling_star'?level:Math.min(1,level/3));
      sign.classList.toggle('hot',level>=3);
    }
    let rail=screen.querySelector('.fp-rail');
    if(!rail){rail=document.createElement('div');rail.className='fp-rail';screen.append(rail);}
    const pins=[],last=new Map();
    for(const node of rail.children)if(node.dataset.key)last.set(node.dataset.key,node);
    const rect=screen.getBoundingClientRect(),r=row.getBoundingClientRect();
    if(!rect.width||!r.width)return;
    const rivalRow=G.phase==='opp'?document.getElementById('oppDiceRow')?.getBoundingClientRect():null;
    const line=rivalRow?.width?rivalRow:r;
    const pin=(lane,type,label,n=G.matchOppDice.length,el=null,box=null)=>{
      const target=box||(el&&center(el));
      const x=(target?.x??(line.left+line.width*(lane+.5)/n))-rect.left;
      const y=(box?.y??(target?target.y-target.h*.68-11:line.top-Math.min(46,r.width*.11)-11))-rect.top;
      const mist=type.startsWith('_fog')&&!type.includes('preview');
      const key=lane+' '+(mist?(type.includes('hostile')?'_fog hostile':'_fog'):type);
      const node=last.get(key)||document.createElement(type==='wing'?'button':'i');
      const name='fp-pin '+type+(_quietMotion()?' no-motion':'');
      if(node.className!==name)node.className=name;
      if(!node.dataset.key){
        node.dataset.key=key;node.dataset.lane=lane;
        if(mist)node.appendChild(document.createElement('b'));
        if(type.includes('_fog')||type.includes('_snuff'))node.style.setProperty('--drift',(-lane*.71)+'s');
      }
      last.delete(key);
      node.title=label;node.setAttribute('aria-label',label);
      node.style.left=x+'px';node.style.top=y+'px';
      pins.push(node);
      return node;
    };
    const covered=d=>d._fogged||d.el?._mistDrop;
    const local=G.phase!=='opp',dice=(local?G.pool:G.oppDice)||[];
    // Stage the trap before a row exists, using the same lane spacing
    // and the same local point the throw will use. The CSS fallback
    // always returns to its wrapper.
    const patch=(lane,n,home)=>{
      const w=rect.width*.13,pitch=rect.width*.168;
      const cx=r.left+r.width/2,cy=r.top+r.height/2,slot=(lane-(n-1)/2)*pitch;
      const model=window.D3X;
      if(model&&model.MSCALE){
        const size=w*model.MSCALE;
        const inv=size*2*Math.tan(model.FOV_MATCH*Math.PI/360)/rect.height;
        const x=home.fixedX??model._landingX(slot/size,home.x,home.z,inv);
        const place=model._mistPoint?.(cx-rect.left,cy-rect.top,size,
          {x,y:model.PHYS.tall*.5,z:home.z});
        if(place)return place;
      }
      return {x:cx+slot,y:cy,w,h:w};
    };
    const n=local?G.matchDice.length:G.matchOppDice.length;
    const spot=(d,onWood=false)=>{
      const el=d.el;if(!el)return null;
      const home=window.D3X?._mistHome?.(el,onWood);
      if(home)return home;
      const drop=el._mistDrop||el._snareDrop;
      if(drop&&!drop.landed&&window.D3X&&!D3X.fail)return drop.home?patch(d.lane,n,drop.home):center(el);
      // CSS dice return to the wrapper, whose scale stays fixed.
      const css=el._d3;
      if(!window.D3X?._byChip?.(el)?.phys&&(drop||css?.phase==='roll')){
        const r=el.parentElement?.getBoundingClientRect();
        if(r?.width)return {x:r.left+r.width*.5+(css?.to?.x||0),
          y:r.top+r.height*.5+(css?.to?.y||0),w:r.width,h:r.height};
      }
      return center(el);
    };
    if(dice.some(covered)){
      const nearby=dice.filter(d=>!covered(d)).map(d=>spot(d));
      for(const d of dice){
        if(!covered(d)||!d.el)continue;
        const drop=d.el._mistDrop,box=spot(d);if(!box)continue;
        const state=!drop?' veiled':drop.landed?' gathering':' incoming';
        const node=pin(d.lane,'_fog'+(local?' hostile':'')+state,
          'Fog · unavailable this roll',n,d.el,box);
        fogBank(screen,node,drop,box,nearby,rect);
      }
    }
    const waitForFog=(marks,hostile)=>{
      for(const mark of marks){
        const {lane}=mark;
        const d=local===hostile&&dice.find(d=>d.lane===lane);
        if(d&&covered(d))continue;
        if(hostile&&d&&G.phase==='rolling')continue;
        const n=hostile?G.matchDice.length:G.matchOppDice.length;
        const node=pin(lane,'_fog'+(hostile?' hostile':''),'Fog · lane '+(lane+1),n);
        if(hostile||(!local&&!d)){
          const target=patch(lane,n,FarkOpponent.fogHome(mark));
          node.style.left=target.x-rect.left+'px';node.style.top=target.y-rect.top+'px';
        }
        fogBank(screen,node,null,null,[],rect);
      }
    };
    const marks=_lmLive();
    // Pin to the future seat until a die is dealt. Then use its resting
    // position, so the sleight doesn't chase a die through the air.
    function trapPin(lane,tar,hostile,waiting){
      const d=dice.find(d=>d.lane===lane&&!d.kept&&!d.committed);
      const num=(hostile?G.matchDice:G.matchOppDice).length;
      const point=d&&spot(d,true)||patch(lane,num,{x:0,z:0});
      // Both pending and sprung traps use the wood above their lane.
      // A staggered resting row can stray far from the nominal centre.
      const box={x:point.x,y:point.y-Math.max(rect.width*(waiting?.132:.119),(point.h||0)*.5+rect.width*.059)};
      const kind=(tar?'_tar':'_sleight')+(hostile?' hostile':'');
      pin(lane,kind,(tar?'Tar Pit':'Sleight')+' · lane '+(lane+1),num,null,box);
    }
    waitForFog(marks.filter(m=>m.t==='_fog'),false);
    if(local)waitForFog(G._pMist||[],true);
    if(live||!local||G.phase==='rolling'){
      // Empty lanes are registered to the same row even before a single die
      // exists. An empty candle must not jump as the row is measured.
      const vacant=(lane,kind)=>{
        const label=(kind==='tar'?'Tar Pit':'Snuff')+' · lane '+(lane+1);
        pin(lane,'_'+kind+(local?' hostile':'')+' vacant',label,n,null,patch(lane,n,{x:0,z:0}));
      };
      if(local)for(const m of G._pStuck||[])vacant(m.lane,m.kind);
      else for(const lane of G._oSnuffLanes||[])vacant(lane,lane===G._tarSeat?'tar':'snuff');
      const snared=local?(G._pSnares||[]):marks.filter(m=>m.t==='_snare');
      for(const m of snared){
        const {lane}=m;
        const d=dice.find(d=>d.lane===lane&&!d.committed&&!d.kept&&!d._shattered);
        const box=d&&spot(d,true)||patch(lane,n,FarkOpponent.fogHome(m));
        const node=pin(lane,'_snare set'+(local?' hostile':''),'Snare · lane '+(lane+1)+
          (m.x2?' · quarter score':' · half score'),n,null,box);
        node.dataset.mat=m.x2?'¼':'½';
        const ready=!!d?.el&&(d.el._snareDrop?.landed??(!local||turn));
        snareLoop(screen,rail,node,rect,box,d,ready);
      }
      for(const m of marks){
        if(m.t==='_fog'||(!local&&m.t==='_snare'))continue;
        if(m.t==='_sleight'||m.t==='_tar'){
          if(local||m.t==='_sleight')trapPin(m.lane,m.t==='_tar',false,local);
          continue;
        }
        if((!live&&local)||(!local&&m.t==='_snuff'&&G._oSnuffLanes?.includes(m.lane)))continue;
        pin(m.lane,m.t,'Lane '+(m.lane+1)+' '+m.t.slice(1));
      }
      if(Number.isInteger(G._oSleight)&&G._oSleight>0)trapPin(G._oSleight-1,false,true,!local);
      if(!local)for(const m of G._againstPlayer||[])if(m.kind==='tar'&&m.turn===G.oppTurnCount)trapPin(m.lane,true,true,true);
      if(turn)for(const d of G.pool){
        if(!d.el||!_freeForCard(d))continue;
        if(d.ench?.t==='quicksilver'&&_quickTarget(d.lane)===d&&!_dieChoice&&!G._rollLocked){
          const lane=d.lane;
          pin(lane,'wing','Reroll die '+(lane+1)+' for free',G.matchDice.length,d.el);
          const wing=pins.at(-1),box=center(d.el);
          wing.type='button';
          wing.textContent='Reroll';
          wing.onclick=ev=>{
            ev.stopPropagation();
            if(G.pool.includes(d)&&d.lane===lane&&!_dieChoice)famQuicksilver(lane);
          };
          if(box){
            const half=Math.max(21,rect.width*.066);
            wing.style.left=Math.min(rect.width-half,Math.max(half,box.x-rect.left))+'px';
            wing.style.top=box.y-box.h*.5-rect.top-half-rect.width*(rect.height<rect.width*1.75?.012:.025)+'px';
          }
        }
        if(_lmOccupied(d.lane)||G._oSleight===d.lane+1||G._pSnares?.some(m=>m.lane===d.lane))continue;
        if(d.sel&&_dieIsIcon(d)&&(_LM_OCCUPYING[d.ench.t]||d.ench.t==='trade')&&G.matchOppDice[d.lane]){
          const name=_dieShortName(G.matchOppDice[d.lane]);
          const label=_enchDef(d.ench.t).name+" targets your rival’s "+name+" die";
          const marker=pin(d.lane,'_'+d.ench.t+' preview aim-away',label,G.matchOppDice.length,d.el);
          marker.dataset.mat=name;
          marker.classList.toggle('long',name.length>6);
          continue;
        }
        if(!d.sel&&d===G.pool[0]&&famInst('vanguard_f')&&!famInst('vanguard_f').broken)pin(0,'flag','Vanguard',6,d.el);
        else if(!d.sel&&G._cultArr?.[d.lane]&&_isJadeMaterial(d.mat)){
          pin(d.lane,'seed preview','Cultivate +'+G._cultArr[d.lane],6,d.el);
          pins.at(-1).dataset.mat='+'+G._cultArr[d.lane];
        }
      }
    }
    // The actual rolled centre can differ from the lane centre. Keep its
    // action directly over the die. Move any passive tell clear of the tap.
    for(const wing of pins.filter(n=>n.classList.contains('wing'))){
      const y=parseFloat(wing.style.top),x=parseFloat(wing.style.left);
      const gap=Math.max(39,rect.width*.115);
      for(const other of pins){
        if(other===wing||other.matches('.wing,.vacant,.veiled'))continue;
        const top=parseFloat(other.style.top);
        if(Math.abs(parseFloat(other.style.left)-x)>=gap||Math.abs(top-y)>=gap)continue;
        if(other._loops)other.style.setProperty('--wing-offset',(y-gap-top)+'px');
        else other.style.top=(y-gap)+'px';
      }
    }
    for(const node of last.values())clearPin(node);
    for(const node of pins)if(!node.parentNode)rail.appendChild(node);
    if(turn&&screen.querySelector('#statusBot:not(:empty),#cardNotice:not([hidden])'))_placeTurnText();
    const pending=cast.get(G);
    if(pending){
      cast.delete(G);
      for(const {id,lane,actor,start} of pending){
        const target=pins.find(n=>+n.dataset.lane===lane&&n.classList.contains(trapType[id])&&
          n.classList.contains('hostile')===(actor==='o'));
        if(!target||_cues.now()-start>310)continue;
        if(!FarkMarks.action(actor,id==='sleight'?'plant_sleight':id,[],{target}))continue;
        target.style.opacity='0';
        _cues.play({duration:354,valid:_tableValid(),paint(ms){target.style.opacity=Math.max(0,(ms-235)/119);},
          cleanup(){target.style.opacity='';}});
      }
    }
  });
}
// The match layout already calls paint after resizing and measuring the
// rows. A standalone listener here can run before the game script loads.
return {install,targets,aimed,bonus,resumeWager,resumeDip,resumeDomino,omen,paint,takeSnare,peekAgain,hold,offerGold,goldStake,coin,rivalReprisal,rival,spring,linkPair,landed,landedAfterThrow,bump,impact,pick,material,clearCopy};
})();
