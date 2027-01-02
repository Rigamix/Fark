// One invitation per match at most. A patron stakes their own purse. Only
// the existing Roll, Bank and card controls can accept or decline an offer.
const FarkDares=(()=>{
'use strict';
const guests={
  round:'Grog Roan Tam Rilla Vess Ollis',
  forge:'Dunstan Krox Fenn Tuck',
  mark:'Finnick',
  ferry:'Mudge Odo Rask',
  purse:'Nell Squib Remny',
  shot:'Thorne Pell Eira Sil Nebb',
  refund:'Corvus',
  favour:'Whisper',
  volley:'Brutus',
  duel:'Ferrand Nix',
  race:'Regis Poll',
  clean:'Mabel Osgood Twill'
};
const patrons=new Map(Object.entries(guests).flatMap(([id,names])=>names.split(' ').map(name=>[name,id])));
const sleeves=Object.freeze(Object.fromEntries([...patrons.keys()].map(name=>[name,'assets/fark/dares/'+name.toLowerCase()+'.webp'])));
const assignment=who=>patrons.get(who)||null;
const opening=id=>id==='duel'||id==='race'||id==='clean';
const chance=id=>opening(id) ? .25 : .50;
const gold=n=>Math.max(25,25*Math.round(n/25));
function price(id,tier,risk,left,tolls=0){
  const seat=[150,175,200,250,300,325,375,400][tier]||150;
  const base=seat*(risk>=2500?1.5:risk>=1500?1.25:risk<750 ? .5 : 1);
  switch(id){
    case 'duel':case 'race':case 'clean':return gold(seat*.8);
    case 'mark':return Math.min(650,Math.max(450,gold(base*2.5)));
    case 'favour':return 0;
    // A five can save this turn, but only a one wins the sharp shot.
    case 'shot':return 2*gold(base*1.5);
    case 'volley':return gold(Math.max(seat*1.5,base*2));
    case 'forge':return gold(base*1.25);
    case 'refund':return gold(Math.max(250,base,3*tolls));
    case 'ferry':return gold(base/2)*3;
    case 'purse':return gold(base*(left===1?3:left===2?2:1.5));
    default:return gold(base*(left===1?1.5:left===2?1:.75));
  }
}
const fmt=n=>n.toLocaleString('en-US');
// The line is the entire bet. Never price a one-die dare and then pay
// that purse for a five-die throw. The named count is fixed until Roll.
const calls={
  Grog:'Another round!',Roan:'One for the road!',Tam:'Seconds?',Rilla:'Sweeten it?',Vess:'Cut it fine!',Ollis:'Feeling brave?',
  Mudge:'One crossing.',Odo:'One cast.',Rask:'One more mile.',
  Thorne:'Last shot.',Pell:'Last arrow.',Sil:'Steady now.',Eira:'One stroke.',Nebb:'Feeling lucky?',
  Nell:'Call my bluff.',Squib:'No peeking!',Remny:'What’s in here?',
  Dunstan:'Back in the fire!',Krox:'Strip it back!',Tuck:'Fresh batch?',Fenn:'Hear them rattle!'
};
function line(d){
  const {id,who}=d, amount=fmt(d.amount);
  const points=d.unit==='points', prize=points?amount+' extra points to bank':amount+' gold';
  const goal=d.goal&&fmt(d.goal),call=calls[who]||'';
  const dice=['','one die','two dice','three dice','four dice','five dice'][d.count];
  const roll='Roll '+dice+'. ';
  switch(id){
    case 'round':
      return call+' '+roll+'Any score wins '+prize+'. Bust, no pay.';
    case 'forge':
      return call+' Reroll these three '+d.face+'s. Any score wins '+prize+'. Bust, no pay.';
    case 'mark':
      return 'Roll the '+d.rune+' mark again on that die for '+prize+'. Miss, no pay.';
    case 'ferry':
      if(d.stage==='return'){
        const a=fmt(d.first);
        return 'Bank for '+(points?'+'+a+' points':a+' gold')+' or roll '+dice+'. Score for '+
          (points?'+':'')+amount+'. Bust, lose it all.';
      }
      return call+' '+roll+'Score for '+fmt(d.first)+(points?' extra points to bank':' gold')+'. Bust, no pay.';
    case 'purse':
      return call+' '+roll+'Score for '+fmt(d.low)+' or '+prize+'. Bust, no pay.';
    case 'shot':
      return call+' One die. Roll a 1 for '+prize+'. Miss, no pay.';
    case 'refund':
      return roll+'Score for '+prize+(points?'.':', tolls included.')+' Bust, no pay.';
    case 'favour':
      return roll+'Score to restore one use of '+d.cardName+'. Bust, it stays spent.';
    case 'volley':
      return 'Last volley! Roll three alike for '+prize+'. Miss, no pay.';
    case 'duel':
      return (who==='Ferrand'?'En garde! ':'')+'One turn each. Bank more than me for '+prize+'. Ties are mine.';
    case 'race':
      return (who==='Regis'?'Hear ye! ':'')+'First to bank '+goal+' or more in one turn wins '+prize+'.';
    case 'clean':
      return 'Bank at least '+goal+' this turn for '+prize+'. Play a card and the bet’s off.';
  }
}
// Do not promise a purse the house is about to take away.
function prizeInPoints(g){
  return S.run.tier===7||g._isBoss&&S.run.houseRule==='spend';
}
// Dress the table for the patron, before the invitation is drawn. A clear
// spot must not give away a coming dare or change when the bet is settled.
function patron(g){
  if(!g||g._practice||g._isGauntlet||g.rung?._bar||Ferrand.active)return null;
  const boss=g._isBoss?_bossKey(g.rung):'';
  const who=boss?boss[0].toUpperCase()+boss.slice(1):FarkRegulars.identity(g);
  return assignment(who)?who:null;
}
function plan(g){
  const who=patron(g);
  if(!who||!S.run||!g._random)return null;
  const id=assignment(who);
  if(opening(id)&&prizeInPoints(g))return null;
  // Neither the invitation nor Nell's blind purse advances a match stream.
  const stream=_newRandomStream(_seedText(g._random.seed+':dare:'+who));
  if(_randomFloat(stream)>=chance(id))return null;
  return {id,who,stage:'waiting',seed:Math.floor(_randomFloat(stream)*4294967296)};
}
function deal(g,rd){
  FarkDareMotion.cleanup();
  g._dare=rd?.dare?{...rd.dare}:null;
  if(!rd&&conditions(g,true)&&S.run){
    if(S.run._dareRest)delete S.run._dareRest;
    else g._dare=plan(g);
  }
  if(g._dare&&g._dare.stage!=='done')FarkDareMotion.warm(g._dare.who);
}
function conditions(g,d){
  return d&&!g._practice&&!g._isGauntlet&&!g.rung?._bar&&!g._endMatchFired&&!Ferrand.active;
}
function view(g,d){
  const lanes=g.pool.filter(die=>die._dareTarget&&!die.committed).map(die=>die.lane);
  return {...d,copy:line(d),lanes,lane:d.id==='mark'?lanes[0]:undefined};
}
function speak(g,d,immediate=false){
  if(S.run)S.run._dareRest=true;
  window.DLG?.hide();
  FarkDareMotion.show(view(g,d),immediate);
  if(immediate)preview(g,g.pool.filter(x=>x.sel&&!x.committed),!!g._canRollNow);
}
function restore(g){
  const d=g?._dare;
  if(!conditions(g,d))return;
  if(d.stage==='opening'&&(g.pTurns||g.phase==='opp'||g.phase==='yielding'||d.id==='duel'&&d.pBank!=null))
    FarkDareMotion.hold(view(g,d));
  else if(['offer','return','opening'].includes(d.stage))speak(g,d,true);
}
function start(g,immediate=false){
  const d=g._dare;
  if(!conditions(g,d)||!opening(d.id))return;
  if(d.stage==='waiting'){
    if(g.pTurns||g.oTurns)return;
    const tier=S.run.tier||0;
    Object.assign(d,{stage:'opening',amount:price(d.id,tier,0,0),unit:'gold',goal:tier<3?1000:d.id==='race'||tier>=5?1500:1250});
    speak(g,d,immediate);
  }else if(d.stage==='opening')restore(g);
}

// At the last table there may be no more shop. These prizes join the
// current bank after multipliers. They disappear if that turn later busts.
function points(id,risk,left){
  const base=risk>=2500?1000:risk>=1500?800:risk<750?350:600;
  if(id==='shot')return 2*(base+200);
  if(id==='mark'||id==='volley')return base*2;
  if(id==='ferry')return base*3;
  if(id==='forge')return Math.max(600,base);
  const n=left===1?base+200:left===2?base:base/2;
  return id==='purse'?n*2:n;
}
function finish(g,d,outcome,n=d.amount){
  if(d.stage==='done')return;
  if(d.stage==='return'&&d.unit==='points')g._dareBonus=0;
  if(outcome==='won'){
    if(d.unit==='charge'){
      const c=g.pF?.find(c=>c.id===d.cardId&&!c.broken&&c.charges===0);
      if(!c)outcome='pass';
      else{c.charges=1;d.resultCopy='One more use';famRenderRow();}
    }else if(d.unit==='points'){
      g._dareBonus=n;
      d.resultCopy='+'+fmt(n)+' to bank';
    }else{
      S.run.gold+=n;
      const label=document.getElementById('goldAmt');
      if(label)label.textContent=S.run.gold.toLocaleString();
    }
  }
  d.stage='done';d.outcome=outcome;
  d.paid=outcome==='won'?(d.unit==='charge'?1:n):0;
  FarkDareMotion.resolve(outcome,{...view(g,d),amount:n});
  for(const die of g.pool)delete die._dareTarget;
  delete d.lane;
}
function safeToOffer(g){
  return !(_mendGate().short||_drillCap().capped||_activeTurn(g)?.forcedBank||
    g._rollLocked||g._wardArmed||g._bustImmuneTurn||g._famPeekVals?.length||
    g.pool.some(x=>!x.committed&&x._fogged));
}
// Price the best bank visible on the table, before the player taps any
// dice. Quoting a prospective keep must never select dice or draw a flip.
function stake(g,live){
  if(!safeToOffer(g)||live.length<2||live.some(x=>x._frozen||x._preserved))return null;
  const choices=_legalKeeps(live,'p'),best=choices[0];
  if(!best||choices.some(k=>!k.left))return null;
  if(g._oSleight>0&&best.sel.some(x=>x.lane===g._oSleight-1))return null;
  // Break can refill the row. Zero Hour can end the turn before a toss.
  if(best.sel.some(x=>_dieIsIcon(x)&&(x.ench.t==='break'||_ruleActive('zero_hour','p'))))return null;
  const raw=g.kept.reduce((acc,k)=>acc+k.pts,0)+(g._turnBonusPot||0)+
    _applyCommitBonuses(best.sel,best.pts,effectiveCards(),best.resolved,true,'p');
  if(!raw)return null;
  const input=_bankInput('p',raw,g.turnRollCount,_splitIcons(best.sel));
  input.free=best.left;
  const q=FarkBank.quote(g,input,_bankAPI());
  if(q.wouldWin||q.refused||q.held||q.blocked)return null;
  return {risk:q.bankTotal||raw,left:best.left,choices};
}
function invite(g,d,live){
  const id=d.id;
  if(opening(id)||id==='volley'&&g.turnRollCount!==2)return;
  const held=stake(g,live);
  if(!held)return;
  const {risk,left,choices}=held;
  const free=live.filter(x=>!x._frozen&&!x._preserved);
  let target=[];
  if(id==='mark'){
    const die=free.find(die=>_dieIsIcon(die)&&choices.some(k=>!k.sel.includes(die)));
    if(!die)return;
    target=[die];
    Object.assign(d,{rune:_enchDef(die.ench.t).name,ench:die.ench.t,face:die.ench.face,lane:die.lane});
  }else if(id==='forge'){
    if(risk<350)return;
    for(const die of free){
      const set=free.filter(x=>x.val===die.val&&!_dieIsIcon(x));
      if(set.length===3&&choices.some(k=>set.every(x=>k.sel.includes(x)))&&
          choices.some(k=>!k.sel.some(x=>set.includes(x)))){
        d.face=die.val;target=set;break;
      }
    }
    if(!target.length)return;
  }else if(id==='volley'){
    if(risk<300||!choices.some(k=>free.filter(x=>!k.sel.includes(x)).length>=4))return;
  }else{
    if(left>3||risk<(id==='shot'?400:500))return;
    if(id==='shot'&&left!==1||id==='ferry'&&left<2)return;
    if(id==='refund'&&!g._tellState?.totalRollCost)return;
    if(id==='favour'){
      if(left>2)return;
      const card=g.pF?.find(c=>c&&!c.broken&&c.charges===0&&famDef(c.id)?.kind==='active'&&
        !famDef(c.id).epic&&famDef(c.id).fam!=='tavern'&&CFX[c.id]?.use&&
        !['last_chance','fools_gold_f','trophy'].includes(c.id));
      if(!card)return;
      d.cardId=card.id;d.cardName=famDef(card.id).name;
    }
    d.count=left;
  }
  const tier=S.run.tier||0;
  d.unit=id==='favour'?'charge':prizeInPoints(g)?'points':'gold';
  d.amount=d.unit==='points'?points(id,risk,left):price(id,tier,risk,left,g._tellState?.totalRollCost);
  if(id==='ferry')d.first=d.amount/3;
  if(id==='purse')d.low=d.unit==='points'?100:25;
  for(const die of target)die._dareTarget=true;
  d.stage='offer';
  speak(g,d);
}
// Use the same test for the purse glint and the actual press. Changing
// a selection may change the light but never the bet, price or dice.
function takes(g,d,selected){
  const reroll=g.pool.filter(x=>!x.committed&&!x._shattered&&!x._frozen&&!selected.includes(x));
  if(!reroll.length||d.count&&reroll.length!==d.count)return false;
  if(d.id==='volley')return reroll.length>=3;
  if(d.id==='mark')return reroll.some(x=>x._dareTarget&&x.ench?.t===d.ench&&x.ench.face===d.face);
  if(d.id==='forge')return reroll.filter(x=>x._dareTarget).length===3;
  return true;
}
function preview(g,selected,legal){
  const d=g._dare;
  if(d?.stage!=='offer'&&d?.stage!=='return')return;
  const armed=selected.length?legal&&takes(g,d,selected):null;
  FarkDareMotion.preview(armed);
}
function press(g,selected){
  const d=g._dare;
  if(!conditions(g,d))return;
  if(d.stage==='opening')return FarkDareMotion.hold(view(g,d));
  if(!['offer','return'].includes(d.stage))return;
  if(!takes(g,d,selected)){
    finish(g,d,d.stage==='return'?'lost':'pass');return;
  }
  if(d.stage==='return'){
    d.second=true;
    g._dareBonus=0;
  }
  d.stage='rolling';
  FarkDareMotion.hold(view(g,d));
}
// Read the actual face on the same physical die. A new die in the same
// lane, a plain scoring pip, or a subsequent card cannot pass Finnick's test.
function beforePalm(g){
  const d=g._dare;
  if(d?.stage!=='rolling')return;
  const row=g.pool.filter(x=>!x.committed&&!x._shattered&&!x._fogged&&!x._preserved);
  if(d.id==='mark')d.hit=row.some(x=>x._dareTarget&&x.ench?.t===d.ench&&x.val===d.face&&_iconLive(x));
  if(d.id==='shot')d.hit=row.length===1&&row[0].val===1;
  if(d.id==='volley')d.hit=row.some(x=>row.filter(y=>x.val===y.val).length>=3);
}
function miss(g,free){
  const d=g._dare;
  if(d?.stage!=='rolling')return;
  if(d.id==='mark'&&d.hit===undefined)beforePalm(g);
  finish(g,d,d.id==='mark'&&d.hit?'won':'lost');
}
function landed(g,live,scored=true){
  const d=g._dare;
  if(!conditions(g,d))return;
  if(d.stage==='waiting'){
    if(scored)invite(g,d,live);
    return;
  }
  if(d.stage!=='rolling')return;
  if(!scored)return miss(g,live);
  if(['shot','volley','mark'].includes(d.id)&&!d.hit)return finish(g,d,'lost');
  if(d.id==='ferry'&&!d.second){
    // If the first fare alone gets the player over the line, let them win.
    if(d.unit==='points')g._dareBonus=d.first;
    const next=stake(g,live);
    if(!next)return finish(g,d,'won',d.first);
    if(next.left===1)d.amount=d.first*4;
    d.count=next.left;
    d.stage='return';
    speak(g,d);
    return;
  }
  finish(g,d,'won',d.id==='purse'&&d.seed%2===0?d.low:d.amount);
}
function bank(g,actor,amount){
  const d=g._dare;
  if(!conditions(g,d))return;
  const p=actor==='p';
  if(d.stage==='opening'){
    if(d.id==='race'){
      if(amount>=d.goal)finish(g,d,p?'won':'lost');
      else FarkDareMotion.hold(view(g,d));
    }else if(d.id==='duel'){
      const k=p?'pBank':'oBank';
      if(d[k]==null)d[k]=amount;
      // A winning opening bank ends the match without a right of reply.
      if(p&&d.oBank==null&&g.pPts-(g._sacPot||0)>=g.target)d.oBank=0;
      if(d.pBank!=null&&d.oBank!=null)
        finish(g,d,d.pBank>d.oBank?'won':d.pBank===d.oBank?'tie':'lost');
      else FarkDareMotion.hold(view(g,d));
    }else if(p)finish(g,d,amount>=d.goal?'won':'lost');
  }else if(p&&d.stage==='return')finish(g,d,amount>0?'won':'lost',d.first);
  else if(p&&d.stage==='offer')finish(g,d,'pass');
}
function endTurn(g){
  const d=g._dare;
  if(d?.stage==='rolling')miss(g);
  else if(d?.stage==='opening'||d?.stage==='return'||d?.stage==='offer')bank(g,'p',0);
  g._dareBonus=0;
}
function played(g){
  const d=g?._dare;
  if(d?.stage==='opening'&&d.id==='clean')finish(g,d,'pass');
}
function greeting(g){
  return g?._dare?.stage==='waiting'&&opening(g._dare.id);
}
return {assignment,patron,sleeves,chance,price,points,line,plan,deal,start,restore,preview,press,beforePalm,miss,landed,bank,endTurn,played,greeting};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=FarkDares;
if(typeof window!=='undefined')window.FarkDares=FarkDares;
