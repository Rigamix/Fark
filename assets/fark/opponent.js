// Live rival actions. Rendering and redraws are tied to the current roll ticket.
// The mechanics and the visible targets are shared with the audit in rivals.js.
const FarkOpponent=(()=>{
'use strict';
function set(d,v,opt={},defer=false){
  if(opt.copy){
    d._originalMat??=d.mat;
    FarkPlay.material(d,opt.copy);
  }else if(!opt.number)FarkPlay.clearCopy(d);
  d.val=v;
  if(!defer&&d.el)reDrawDieFace(d,{tableReroll:true,imprint:!!(opt.copy||opt.number),fromRest:true});
}
function take(c){
  const i=G.oF.indexOf(c);
  if(i<0||c.broken||!(c.charges>0)||!_turns.accepts('o')||_cardBlocked('o'))return false;
  c.charges--;
  return true;
}
function cue(c){
  famRenderRow();_familyCue('o',c.id,G.oF.indexOf(c));
}
function wagerText(){
  const v=G._oWagerFace;
  return v===6?'6 · They bust!':FarkRules.wagerWin(v,G._oWagerTier)?v+' · Their bank doubles this turn.':v+' · Their turn continues.';
}
function remove(d,id,source){
  if(id==='break'){
    if(!FarkRivals.fracture(G.oppDice,d,G._oBrokenLanes??=[]))return false;
  }else{
    if(!d||!G.oppDice.includes(d)||_oRemoveOppDieAt(d.lane)===null)return false;
    G.oppDice.splice(G.oppDice.indexOf(d),1);
    d._shattered=true;
  }
  if(d.el){
    const wrap=d.el.closest('.die-wrap')||d.el;
    const delay=id==='break'&&source?FarkMarks.breakStrike(source,d):0;
    if(id==='sacrifice')FarkMarks.action('o',id,[d]);
    const split=()=>{
      if(!d.el?.isConnected)return;
      _splitDie(d.el,d.mat,id);
      d.el.classList.add('die-shatter');
    };
    if(!delay)split();
    _cues.play({delay,duration:380,valid:_tableValid(),start:()=>{if(delay)split()},cleanup:()=>wrap.remove()});
  }
  return true;
}
function clearSpent(){
  G._oCastEnch=[];G._oQsUsed=[];G._oWardArmed=G._oWardBoost=false;
  G._oWagerFace=0;G._oDeathDouble=false;G._oSacPot=0;
}
function move(free,keep,snares,done){
  if(_stillWaters('o'))return false;
  const flag=G.oF.find(c=>c.id==='vanguard_f'&&!c.broken);
  const plan=FarkRivals.slide(_oppAllDice(),free,keep,{
    vanguard:flag?famDef(flag.id).p[flag.tier-1]:0,snares,
    sleight:_lmDueList('_sleight')[0]?.lane
  });
  if(!plan)return false;
  const {order,slots,from,to}=plan;
  const home=new Map(slots.map(d=>[d,window.D3X?._dieOfChip(d.el)]));
  const xs=slots.map(d=>home.get(d)?.phys?.x);
  const places=slots.map(d=>d.el?.getBoundingClientRect().left);
  FarkRivals.applySlide(plan,G.matchOppDice,G._oEnchArr,G._oCultArr,G._tradeSwaps);
  G.oppDice.sort((a,b)=>a.lane-b.lane);
  const ms=_quietMotion()?0:320;
  for(const [i,d] of order.entries()){
    if(d===slots[i])continue;
    const wrap=d.el?.closest('.die-wrap');
    if(wrap)wrap.dataset.seat=d.lane;
    const body=home.get(d);
    const j=slots.indexOf(d);
    let dx=places[j]-places[i];
    if(body?.phys&&Number.isFinite(xs[i])){
      dx=(xs[j]-xs[i])*(body.w0||60);
      body.phys.x=xs[i];body.hx=body.hy=undefined;
    }
    if(ms&&Number.isFinite(dx))FarkPlay.bump(d,[{o:0,dx},{o:.42,dy:j===from?-22:4,dx:dx*.59,sc:j===from?1.08:1},{o:1,t:ms}]);
  }
  if(window.D3X?.mount)D3X._measureHomes();
  _dsDirty();_snapDiceOnly(true);FarkPlay.paint();
  FarkMarks.play('stride',slots[from].el,{follow:()=>slots[from].el,duration:450,info:{direction:Math.sign(to-from)}});
  _turnLater(_activeTurn(G),done,ms,false);
  return true;
}
function play({free,keep,score,bank,roll,context,capped,hidden=[],done}){
  if(!keep.length||!_turns.accepts('o'))return false;
  const loose=free.filter(FarkRivals.loose);
  const quick=loose.find(d=>!keep.includes(d)&&d.ench?.t==='quicksilver'&&!G._oQsUsed.includes(d.ench));
  if(quick&&G.oPts+bank+score<G.target){
    G._oQsUsed.push(quick.ench);
    FarkMarks.play('mercury',quick.el,{actor:'o',duration:880});
    set(quick,_rollD(quick));
    setStatusMsg('QUICKSILVER · FREE REROLL','gold');
    _afterRowSettle('#oppDiceRow',150,()=>done({id:'quicksilver'}));
    return true;
  }
  if(_cardBlocked('o'))return false;
  const plan=FarkRivals.choose({cards:G.oF,patron:_playingStyle(),free,keep,score,bank,roll,capped,hidden,
    gap:G.pPts-G.oPts,need:G.target-G.oPts,size:G.matchOppDice.length,
    doubled:G._oDeathDouble,turnsLeft:G.turnCap-G.oTurns,first:!G._oppHeld?.length,held:G._oppHeld,
    icon:_dieIsIcon,trail:FarkRules.trail});
  if(!plan||!take(plan.card))return false;
  if(plan.card.id==='transmute'||plan.card.id==='counterfeit'){
    cue(plan.card);
    const clash=plan.card.id==='transmute';
    const delay=clash?FarkPlay.impact(plan.dice[0],plan.dice[1],true):
      FarkMarks.action('o','counterfeit',[plan.dice[1],plan.dice[0]])?325:0;
    _turnLater(_activeTurn(G),()=>{
      if(!resolve(plan,free,bank,context,done))done({id:'pass'});
    },delay,false);
    return true;
  }
  // Encore and Powder Keg can immediately reroll a blocked die.
  // Let the catch read once before lighting the next throw.
  if(hidden.length&&(plan.card.id==='powder_keg'||plan.card.id==='encore')){
    const lead=FarkMarks.trapTime();
    if(lead>0){
      _turnLater(_activeTurn(G),()=>{
        if(!resolve(plan,free,bank,context,done))done({id:'pass'});
      },lead,false);
      return true;
    }
  }
  return resolve(plan,free,bank,context,done);
}
function resolve(plan,free,bank,context,done){
  const {card:c,dice}=plan;
  const chain=(c.id==='domino'||c.id==='newtons_cradle')&&!_quietMotion();
  if(c.id==='powder_keg'){
    G.oppDice=[...G._oppHeld||[],...G.oppDice].sort((a,b)=>a.lane-b.lane);
    G._oppHeld=[];G._oFirstRollKept=0;G._oTurnRollScored=0;
    for(const d of G.oppDice){
      d.kept=d.cast=false;d.el?.classList.remove('kept-still','committed','selected','oppkeep');
      if(d.el&&window.D3X)D3X._keptLook(D3X._dieOfChip(d.el),false);
    }
    _dsDirty();
  }
  const legal=row=>_legalKeeps(row,'o',bank,G.oCards,row,{...context});
  // A fresh throw releases the previous mark on take-off, even when
  // the card rerolls the whole row before the score is reconsidered.
  if(c.id==='powder_keg'||c.id==='encore')clearFog(dice,true);
  const outcome=FarkRivals.execute(plan,{
    roll:_rollD,other:d=>rollFaceExclude(d._originalMat||d.mat,d.val,d),draw:()=>_matchRandom('effects'),face:_diceRandom,
    collision:FarkRules.collision,write:(d,v,opts)=>set(d,v,opts,chain),scores:d=>_dieIsIcon(d)||legal(free).some(k=>k.sel.includes(d)),
    evaluate:(trio,faces)=>{
      const trial=free.map(d=>{
        const i=trio.indexOf(d);
        return i<0?d:{...d,mat:d._originalMat||d.mat,val:faces[i]};
      });
      return (legal(trial)[0]?.pts??-1)>(legal(free)[0]?.pts??-1);
    },
    remove:d=>remove(d,'sacrifice')
  });
  if(!outcome){c.charges++;return false;}
  if(outcome.throw){
    FarkMarks.action('o',c.id,outcome.changed);
    SFX.roll(dice.length,true);
  }
  if(outcome.face){
    G._oWagerFace=outcome.face;G._oWagerTier=c.tier;
    if(FarkRules.wagerWin(outcome.face,c.tier))G._oDeathDouble=true;
    FarkPlay.bonus('o',outcome.face,c.tier);
  }
  if(c.id==='counterfeit'||c.id==='powder_keg')outcome.add=famDef(c.id).p[c.tier-1];
  if(c.id==='sacrifice'){
    outcome.add=famDef(c.id).p[c.tier-1];
    G._oSacPot+=outcome.add;
  }
  if(c.id==='juggler')G._oTookThree=outcome.taken;
  if(c.id!=='transmute'&&c.id!=='counterfeit')cue(c);
  if(chain){
    const scope=_activeTurn(G),hits=outcome.changed;
    const reveal=i=>{
      const die=hits[i];
      if(die?.el){
        reDrawDieFace(die,{tableReroll:true,fromRest:true});
        FarkMarks.action('o',c.id,[die],{next:hits[i+1],dir:plan.dir,interval:100,step:i});
      }
      const next=hits[i+1];
      if(!next)return _afterRowSettle('#oppDiceRow',155,()=>done(outcome));
      _turnLater(scope,()=>reveal(i+1),100,false);
    };
    reveal(0);
    return true;
  }
  if(c.id==='transmute')FarkMarks.action('o',c.id,[outcome.source,outcome.changed[0]]);
  else if(c.id==='juggler')FarkMarks.action('o',c.id,dice,{stay:!outcome.taken});
  else if(['steady_hand','magnet','lucky_dip'].includes(c.id))FarkMarks.action('o',c.id,outcome.changed);
  _afterRowSettle('#oppDiceRow',outcome.face?720:200,()=>done(outcome));
  return true;
}
// Only these two hand cards can buy a redo after a miss. One attempt apiece,
// Last Chance first. Fool's Gold risks a separate debit if the redo fails.
function save(free,ticket,bank,done,hidden=[]){
  if(_cardBlocked('o')||!_turns.accepts('o'))return false;
  const dice=free.filter(FarkRivals.loose);
  if(!dice.length)return false;
  const find=id=>G.oF?.find(c=>c.id===id&&!c.broken&&c.charges>0);
  const last=!ticket.lastChance&&ticket.lastDie&&dice.length===1&&find('last_chance');
  const risk=!ticket.foolsGold&&(dice.length>=2||bank<=300||G.oPts<G.pPts||G.oTurns+1>=G.turnCap);
  const c=last||risk&&find('fools_gold_f');
  if(!c||!take(c))return false;
  if(last)ticket.lastChance=true;
  else{
    ticket.foolsGold=true;
    dice.push(...hidden);
    dice.sort((a,b)=>a.lane-b.lane);
  }
  cue(c);
  _savedThrow('o',c.id,dice,()=>{
    if(!last)clearFog(hidden,true);
    FarkMarks.action('o',c.id,dice);
    for(const d of dice)set(d,_rollD(d));
    _afterRowSettle('#oppDiceRow',165,()=>done(c));
  });
  return true;
}
function align(){
  const row=document.getElementById('playerDiceRow');
  if(!row)return;
  const gaps=!!G._pCuts?.length;
  if(gaps){
    row.dataset.lanes=G.matchDice.length;
    row.style.setProperty('--seats',row.dataset.lanes);
  }else delete row.dataset.lanes;
  for(const d of G.pool){
    const wrap=d.el?.closest('.die-wrap');
    if(!wrap)continue;
    if(gaps)wrap.dataset.seat=d.lane;else delete wrap.dataset.seat;
  }
}
function mask(el,on){
  el?.classList.toggle('fp-fogged',on);
  const model=el&&window.D3X?._dieOfChip?.(el);
  if(model){model._fogDim=on;D3X._settleDim(model);}
}
function dim(d,on){
  if(d.el)delete d.el._mistDrop;
  d._fogged=on;mask(d.el,on);
}
// Hide only the art during flight. The final roll still decides eligibility
// after shatters, cuts and returning Preserves, just as it does on a restore.
function mistTargets(row,marks){
  if(!marks?.length)return [];
  const lanes=row.filter(d=>!d.kept&&!d.committed&&!d._shattered&&!d._preserved).map(d=>d.lane);
  return FarkRolls.cuts(lanes,marks);
}
// Choose a place on the wood when the trap is shown. Only the visible
// scatter uses this spot. No saved state, reroll draw or face is involved.
const homes=new WeakMap();
function fogHome(mark){
  let point=homes.get(mark);
  if(!point){
    point={x:(Math.random()-.5)*.22,z:(Math.random()-.5)*1.12};
    homes.set(mark,point);
  }
  return point;
}
// Stage the near rim at first contact. Unlike Fog a noose never
// changes the visibility or eligibility of a face.
function approach(row,marks,snares){
  for(const d of row)if(d.el){
    const rope=snares?.find(m=>m.lane===d.lane);
    if(rope&&!d.kept&&!d.committed&&!d._preserved&&!d._shattered)
      d.el._snareDrop={home:fogHome(rope),landed:false};
    else delete d.el._snareDrop;
  }
  const lanes=mistTargets(row,marks);
  if(!lanes.length&&!snares?.length)return;
  for(const d of row)if(d.el&&lanes.includes(d.lane)){
    const mark=marks.find(m=>m.lane===d.lane);
    d.el._mistDrop={landed:false,depth:0,home:fogHome(mark)};mask(d.el,true);
  }
  FarkPlay.paint();
}
function enter(el,fraction){
  const rope=el?._snareDrop;
  if(rope&&!rope.landed&&fraction>=1){
    rope.landed=true;FarkPlay.paint();
  }
  const drop=el?._mistDrop;
  if(!drop||drop.landed)return;
  const u=Math.max(0,Math.min(1,(fraction-.36)/.56));
  drop.depth=u*u*(3-2*u);
  if(!drop.heard&&u>=.26&&typeof SFX!=='undefined'){
    drop.heard=true;SFX.mist?.(!!el.closest?.('#oppDiceRow'));
  }
  if(drop.node)drop.node.style.opacity=drop.depth;
  if(fraction>=1){
    drop.landed=true;
    FarkPlay.paint();
  }
}
function settleMist(row,marks){
  const lanes=mistTargets(row,marks);
  for(const d of row)if(d.el?._mistDrop&&!lanes.includes(d.lane)){
    delete d.el._mistDrop;mask(d.el,false);
  }
  return lanes;
}
// There is a short wind-up before a reused die actually moves. Release
// the rule immediately, but keep its old ink hidden until the new flight.
function lift(el){
  if(!el?._mistLift)return;
  delete el._mistLift;mask(el,false);
}
function clearFog(pool=G.pool,reroll=false){
  let changed=false;
  for(const d of pool)if(d._fogged){
    changed=true;
    if(reroll&&d.el?._d3&&!d._frozen){
      d._fogged=false;d.el._mistLift=true;
    }else dim(d,false);
    if(d.el&&G.pool?.includes(d)&&!d.committed&&!d._shattered)d.el.onclick=()=>toggleDie(d);
  }
  if(changed)FarkPlay.paint();
}
function fog(restore=false){
  if(!restore&&!G._pMist?.length)return;
  const hits=restore?G.pool.filter(d=>d._fogged).map(d=>d.lane):settleMist(G.pool,G._pMist);
  G._pMist=[];
  for(const lane of hits){
    const d=G.pool.find(d=>d.lane===lane);
    if(!d)continue;
    dim(d,true);d.sel=false;d.el.onclick=null;
    if(!restore)FarkMarks.catchLane('mist',d.el);
  }
  FarkPlay.paint();
}
return {set,move,play,save,clearSpent,wagerText,remove,align,dim,fogHome,approach,enter,settleMist,lift,fog,clearFog};
})();
