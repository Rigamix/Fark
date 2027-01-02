'use strict';
// Reproducible strategy model, deliberately separate from presentation and saves.
// See docs/RUN_AUDIT.md for scope and limitations.
const X=require('./run-rules.cjs')(),{FarkRules:R,FarkBank:B,FarkTurns:T,FarkRescues:Z,FarkRolls:L,FarkRegulars:P,FarkRivals:V}=X;
const defs=Object.fromEntries(X.FAM_CARDS.map(c=>[c.id,c]));
const tells=Object.fromEntries(X.RUNGS.map(r=>[r.tell.id,r.tell]));
const api={card:X.getCard,npc:X.getNpcCard,cap:X._useCap,regular:[],name:id=>id,rule:X._ruleActive,
  power:c=>defs[c.id]?.p?.[c.tier-1]||0,floor:tells.last_call.minBank};
const stream=key=>{const tape=X._newRandomStream(X._seedText(key));return ()=>X._randomFloat(tape)};
const rand=()=>X.Math.random(),sample=a=>a[Math.floor(rand()*a.length)];
const subsets=new Map(),scoreCache=new Map(),expCache=new Map();
function score(row){
  const key=(X._stillWaters()?'!':'')+row.map(d=>(d.mat==='bone'?'':d.mat)+d.val).join(',');
  let h=scoreCache.get(key);
  if(h===undefined){
    const r=X.score.resolveSelection(row.map(d=>d.val),[],0,{},row.map(d=>d.mat),row.map(()=>null));
    h=r.valid&&r.total>0?{pts:r.total,hand:r.hand,singles:r.singleAwards}:null;
    if(scoreCache.size>=100000)scoreCache.clear();
    scoreCache.set(key,h);
  }
  return h;
}
function keeps(row,free,list,roll,owner,growth){
  // Keep all marked numbers when legal. Both seats score the whole selection.
  let out=[],n=free.length,idx=subsets.get(n);
  if(!idx){idx=[...R.selections(Array.from({length:n},(_,i)=>i))];subsets.set(n,idx)}
  const recipes=list.filter(c=>!c.broken&&R.recipes[c.id]);
  const counts=Array(7).fill(0);for(const d of free)counts[d.val]++;
  for(const ids of idx){
    const sel=ids.map(i=>free[i]),r=score(sel);
    if(!r)continue;
    const h=r.hand;
    let add=0,mul=1;
    for(const c of recipes){
      // The same physical lane remains leftmost after a keep.
      const hitFirst=sel.includes(row[0]);
      const jadePattern=h.patterns.some(p=>['kind','straight'].includes(p.type)&&p.indices.some(i=>sel[i].mat.startsWith('jade')));
      const grown=c.id!=='cultivate'?0:R.jadeGrowth?R.jadeGrowth(sel.filter(d=>d.mat.startsWith('jade')),h.wildIndices.map(i=>sel[i]),growth).total:sel.reduce((a,d)=>a+(growth[d.lane]||0),0);
      const a=R.plan(R.recipes[c.id],{source:c.id,mine:true,tier:c.tier,parameters:defs[c.id],
        facts:{grown:!!grown,growth:grown,jadePattern,rollCount:roll,hitFirst}});
      add+=a.add;mul*=a.multiply;
    }
    if(row.some(d=>d.mat==='vagabond'||d.mat==='finnicks_palm'||d.mat==='whispers_fang'))
      for(const hit of R.relics(row,sel,X._dieEffect))add+=hit.op.amount;
    let pts=Math.round(r.pts*mul)+add;
    const ss=X._starstonePay(sel);
    out.push({sel,pts,raw:r.pts,mul,add,ss,hand:h,left:n-sel.length,isTriple:h.isTriple,isStraight:h.isStraight,runLen:h.runLen,
      splitsGroup:counts.some((v,i)=>v>=3&&sel.filter(d=>d.val===i).length<v)});
  }
  const marks=free.filter(X._dieIsIcon);
  if(marks.length){
    for(const c of out)c.icons=c.sel.filter(d=>marks.includes(d));
    const all=out.filter(k=>k.icons.length===marks.length);
    if(all.length)out=all;
  }
  return out.sort((a,b)=>b.pts-a.pts);
}
// Use the live NPC's 300 samples and independent forecast stream. Cache
// across matches as well as within a turn. The sampled table includes the
// opponent's exact card order, seal and tell in its random seed.
function forecast(mats,g){
  const key=JSON.stringify([mats,g.oCards,g._sealRule,g._handicap,g._tell?.id]);
  if(!expCache.has(key))expCache.set(key,X._npcEvTable(mats));
  return expCache.get(key);
}
function inc(obj,k,n=1){obj[k]=(obj[k]||0)+n}
const card=(list,id)=>list.find(c=>!c.broken&&c.id===id);
const deal=(deck,die)=>({mat:die,lane:deck});
// Experiments use visible faces and scores only. In particular, never read
// the next roll or the outcome of a flip to decide whether to spend a use.
function steadyTarget(free,keep,mode){
  if(!mode)return keep.pts<500&&free.find(d=>!keep.sel.includes(d));
  const rest=free.filter(d=>!keep.sel.includes(d));
  const loose=rest.filter(d=>!rest.some(other=>other!==d&&other.val===d.val));
  const pair=loose.length<rest.length;
  if(!loose.length||(!pair&&rest.length>2))return null;
  return loose.find(d=>d.mat==='silver')||loose[0];
}
// Select one victim once. Sampling inside a filter could keep every
// die or remove several, even the entire scoring selection.
function palmTarget(free,draw){
  const safe=free.filter(d=>scorePossible(free.filter(v=>v!==d)));
  return safe.length?safe[Math.floor(draw()*safe.length)]:null;
}
function betNow(g,points,answer,mode){
  if(!mode)return points>=450||answer;
  if(mode==='never')return false;
  const after=g.pPts+points;
  if(answer)return after<=g.oPts;
  return after+points>=g.target||after<g.oPts&&points>=450;
}
function match(s,rung,seal,pol,key,stat){
  X.Math.random=stream(key+'/setup');
  const boss=rung._bar?rung._barSeat===-1:rung.id>=0,houseRule=X._houseRule?.(s);
  // launchBossMatch deals specials once per boss. Retry the actual hand
  // while giving each attempt its own fresh dice and charge counters.
  const specials=s.run.bossSpecials??={};
  const oCards=boss&&!rung._bar?(specials[rung.key]??=X.generateOppCards(rung,0)).slice():[];
  const g={rung,houseRule,_random:{seed:X._seedText(key)},pPts:0,oPts:0,turnNum:0,oppTurnCount:0,pTurns:0,oTurns:0,_isBoss:boss,
    turnCap:rung._bar?rung.turns:houseRule?X._houseTurns(houseRule,boss):boss?X.TURN_CAP_BOSS:X.TURN_CAP_PATRON,
    target:rung.target+(X.famOwnTier('high_table')?500:0),_sealRule:seal,_tell:boss?rung.tell:null,_tellState:{lastNpcBank:0},
    matchDice:s.run.dice.slice(),matchOppDice:rung.dice.slice(),_enchArr:s.run.dieEnch.slice(),_oEnchArr:V.deck(rung,rung.dice,m=>X.getDie(m)?.bornEnch),pCards:s.run.cards.filter(Boolean),oCards,
    pF:X._famInit(),oF:X._famInitOpp(rung),npcCardState:{usedOnce:{},playerOnce:{}},growth:{p:[],o:[]}};
  g._cultArr=g.growth.p;g._oCultArr=g.growth.o;
  X._recordMatch?.(g);X.set(s,g);
  pol.probe?.observeMatch?.(g,s.run,boss?X._bossKey(rung):P.identity(g),stat.toll||0);
  g.special=g.oCards.map(id=>({id,name:id,cap:X._useCap(id),...X.getNpcCard(id).effect}));
  for(const e of g.special)if(e.type==='start_bonus')g.oPts+=e.amount;
  const tamper=card(g.pF,'tamper');
  if(tamper&&pol.act&&g.oF.length)g.oF.slice().sort((a,b)=>worth(b,s)-worth(a,s))[0].broken=true;
  const trophy=X.getCard(g.pCards[0]);
  let charges=trophy?.id==='alchemists_chisel'&&s.run._chiselUsed?0:trophy?.maxUses||0;
  function turn(side){
    const p=side==='p',other=p?'o':'p',mine=side+'Pts',theirs=other+'Pts';
    g._oppTurnActive=!p;
    const t=p?++g.turnNum:++g.oppTurnCount;
    const id=key+'/'+side+t,die=stream(id+'/dice'),fx=stream(id+'/fx'),ai=stream(id+'/ai');
    const book=g.npcCardState;
    book[p?'playerTurnCount':'oppTurnCount']=t;
    const list=g[side+'F'],has=id=>card(list,id);
    const blocked=Z.blocked(g[other+'Cards'],t,X.getNpcCard);
    const play=id=>{const c=has(id);return !blocked&&(!p||pol.act)&&c?.charges>0?c:null};
    const rule=id=>X._ruleActive(id,side);
    const canUse=id=>p&&pol.act&&!blocked&&charges>0&&trophy?.id===id;
    const spend=()=>{charges--;inc(stat,'used.'+trophy.id)};
    if(p){
      g._wardArmed=false;g._castEnch=[];g._qsUsed=[];g._deathMultiplier=0;
      if(g._loanRemaining>0){g._loanRemaining--;g.pPts=Math.max(0,g.pPts-200)}
      if(canUse('loan')&&(g.target-g.pPts<=2500||t>=g.turnCap-2||g.oPts>=g.target*.7)){
        spend();g.pPts+=1500;g._loanRemaining=5;
      }
    }
    if(!p){g._oSleight=0;g._oSacPot=0;g._oWardArmed=false;g._oCastEnch=[];g._oQsUsed=[];g._oDeathMultiplier=0}
    const mats=p?g.matchDice:g.matchOppDice;
    const rd=d=>{const f=X._rollTable(d._originalMat||d.mat,d);return f[Math.floor(die()*f.length)]};
    const counter=who=>{const c=card(g[who+'F'],'retort'),k=who==='p'?'oPts':'pPts';if(c)g[k]=Math.max(0,g[k]-api.power(c))};
    const redraw=d=>{const f=X._rollTable(d._originalMat||d.mat,d).filter(v=>v!==d.val);return f.length?f[Math.floor(die()*f.length)]:rd(d)};
    const usedCard=id=>inc(stat,(p?'used.':'rival.')+id);
    const marks=p?g._enchArr:g._oEnchArr;
    let blockedSeats=[],sac=0;
    const reset=()=>mats.map((m,i)=>({...deal(i,m),owner:side,ench:X._dealtEnchant(i,side)})).filter(d=>!blockedSeats.includes(d.lane));
    function remove(d,fog=[],snares=[]){
      if(mats.length<=1)return false;
      d.gone=true;
      const l=d.lane;
      mats.splice(l,1);marks.splice(l,1);g.growth[side].splice(l,1);
      if(p)V.drop(g,l);
      else{
        const map={};
        for(const m of X._lmLive())if(m.lane!==l){
          if(m.lane>l)m.lane--;
          map[m.lane]=m;
        }
        g._laneMark=map;
      }
      for(const item of g._tradeSwaps||[]){
        const slot=p?'lane':'oLane';
        if(item[slot]===l){if(p)item.seatGone=true;item[slot]=-1;}
        else if(item[slot]>l)item[slot]--;
      }
      for(let j=fog.length-1;j>=0;j--){
        if(fog[j]===l)fog.splice(j,1);else if(fog[j]>l)fog[j]--;
      }
      for(let j=snares.length-1;j>=0;j--){
        if(snares[j].lane===l)snares.splice(j,1);else if(snares[j].lane>l)snares[j].lane--;
      }
      blockedSeats=blockedSeats.filter(x=>x!==l).map(x=>x>l?x-1:x);
      for(const other of row)if(other.lane>l)other.lane--;
      return true;
    }
    function write(d,v,opt={}){
      if(opt.copy){d._originalMat??=d.mat;d.mat=opt.copy}
      else if(!opt.number&&d._originalMat){d.mat=d._originalMat;delete d._originalMat}
      d.val=v;d.ench=X._dealtEnchant(d.lane,side);
    }
    let pinch=false;
    const reprisal=play('reprisal'),stake=R.reprisalStake(g[mine]);
    if(reprisal&&stake&&g[theirs]-g[mine]>=1000&&(g[mine]+stake>=g[theirs]||t>=g.turnCap-1)){
      reprisal.charges--;usedCard(reprisal.id);
      g[mine]+=fx()<.5?stake:-stake;
      if(g[mine]>=g.target)return;
    }
    if(!p){
      const flip=play('double_or_nothing');
      if(flip&&g.pPts-g.oPts>=1000){usedCard(flip.id);flip.state.armed=true;flip.charges--}
      for(const name of ['tar_pit','sleight']){
        const c=play(name),kind=name==='tar_pit'?'tar':'sleight';
        if(c&&g.pPts-g.oPts>=(kind==='tar'?0:800)&&V.arm(g,kind,V.target(g,kind))){c.charges--;usedCard(c.id)}
      }
      if(play('ill_omen')&&!g._oIllOmen&&g.pPts>0&&(g._pLastRolls>=3||g._pTurnBanked<500||g.pPts>=g.target*.65)){
        const c=play('ill_omen');g._oIllOmen={tier:c.tier};c.charges--;usedCard(c.id);
      }
    }
    if(p){
      inc(stat,'turns');
      const omen=play('ill_omen');
      if(omen&&!g._famIllOmen&&g.oPts>0){
        g._famIllOmen={tier:omen.tier,mode:pol.omen==='bust'?'bust':'under'};omen.charges--;
      }
      for(const e of g.special){
        const used=book.usedOnce[e.id]||0;
        if(e.mechanic==='reduce_first_roll'&&fx()<e.chance&&mats.length>5)pinch=true;
        if(used>=e.cap)continue;
        if(e.mechanic==='challenge'&&t>=3&&g.pPts>=e.threshold&&fx()<.4){
          Object.assign(book,{challengeActive:true,challengeThreshold:e.threshold,challengePenalty:e.penalty});book.usedOnce[e.id]=1;
        }
        if(['swap_die','steal_die'].includes(e.mechanic)&&t>=2&&fx()<.5){
          const change=R.dieTransfer(e.mode,mats,g.matchOppDice,X.dieRank);
          if(!change)continue;
          const {slots,replace,receive}=change,mat=mats[slots[0]];
          if(replace!=null)for(const i of slots)mats[i]=replace;
          else mats.splice(slots[0],1);
          if(replace!=null)for(const i of slots)g._enchArr[i]=null;
          else g._enchArr.splice(slots[0],1);
          if(receive!=null)g.matchOppDice[receive]=mat;
          book.usedOnce[e.id]=1;counter('p');
        }
      }
    }
    const saved=g[side+'Saved'];g[side+'Saved']=null;
    if(p){
      V.receive(g,L.cuts,mats.length);
      blockedSeats=g._pCuts.slice();
      if(g._pStuck.some(m=>m.kind==='tar'))counter('p');
      for(const name of ['tar_pit','sleight']){
        const c=play(name),kind=name==='tar_pit'?'_tar':'_sleight';
        if(!c||X._lmLive(kind).length)continue;
        const open=g.matchOppDice.map((mat,lane)=>({mat,lane})).filter(m=>!X._lmOccupied(m.lane)&&g.oSaved?.lane!==m.lane);
        const index=(open.find(m=>m.mat!=='bone')||open[0])?.lane;
        if(index!=null&&(kind!=='_tar'||open.length>=2)&&X._lmArm(kind,index,1)){c.charges--;usedCard(c.id)}
      }
    }else{
      const available=mats.map((_,i)=>i).filter(i=>saved?.lane!==i);
      const tar=X._lmDueList('_tar');
      blockedSeats=L.cuts(available,[...X._lmDueList('_snuff'),...tar]);
      if(tar.some(m=>blockedSeats.includes(m.lane)))counter('o');
      X._lmSpend('_snuff');X._lmSpend('_tar');
    }
    if(p)g._famPreserve=null;else g._ovDie=null;
    let row=reset(),free=row.slice(),base=0,kept=[],roll=0,first=0,hot=0,peek=null,burn=false;
    if(pinch&&free.length>5){free.pop();row=free.slice();counter('p')}
    if(saved){
      const d=free.find(d=>d.lane===saved.lane&&d.mat===saved.mat);
      if(d){d.val=saved.val;d.saved=true;base+=saved.bonus||0}
    }
    // The rival reads newly kept dice before those held from earlier
    // throws. A hot sweep clears this view but preserves the score ledger.
    let honey,held=kept.flatMap(k=>k.dice);
    const onTable=()=>kept.at(-1).dice.concat(held);
    function preserve(){
      const c=play('preserve');
      if(!c||t>=g.turnCap)return;
      const keptHere=p?row.filter(d=>kept.some(k=>k.dice.includes(d))):onTable();
      const d=keptHere.find(d=>d.val===1)||keptHere.find(d=>d.val===5);
      if(d){c.charges--;usedCard('preserve');g[side+'Saved']={...d,bonus:api.power(c)};if(p)g._famPreserve=g.pSaved;else g._ovDie=g.oSaved}
    }
    const cook=has('slow_cook');if(cook)cook.state.acc=0;
    const input=(a=base,ks=kept)=>({actor:side,base:a,rolls:roll,keeps:ks,first,free:free.length});
    const credit=()=>{
      const v=B.plan(g,input(),api,fx);
      if(g.bestBank&&v.status==='banked')g.bestBank[side]=v.patch[side+'Pts'];
      Object.assign(g,v.patch);
      for(const ch of v.changes)Object.assign(ch.card.state,ch.state);
      const amt=v.status==='banked'?v.total:0;
      g._endDeferred=amt&&sac&&g[mine]-sac<g.target&&g[mine]>=g.target;
      if(p){
        g._lastBankAmount=g._pTurnBanked=amt;g._featMaxBank=Math.max(amt,g._featMaxBank||0);
        if(amt>=1500)inc(stat,'big');if(amt>=3000)inc(stat,'jackpot');
        if(amt>=6000)inc(stat,'sixK');if(amt>=12000)inc(stat,'twelveK');stat.peak=Math.max(stat.peak||0,amt);
        if(v.status==='refused')inc(stat,'refused');
        if(amt&&hot)inc(stat,'hotSaved');
        inc(stat,'paid',amt);
      }else{g._oLastBank=amt;if(amt)g._tellState.lastNpcBank=amt}
    };
    let excludeHeld=false,stitch=false;
    for(let guard=0;guard<90;guard++){
      roll++;
      if(p)g._pLastRolls=roll;
      if(p){
        inc(stat,'rolls');
        if(rule('first_strike')){const fee=R.rollToll(s.run.gold,tells.first_strike.perRoll);s.run.gold-=fee;inc(stat,'toll',fee)}
        g._tellState.bonus=100*(roll-1);
      }
      if(cook&&roll>=2)cook.state.acc+=api.power(cook);
      if(!p&&rule('pickpocket')&&fx()<tells.pickpocket.chance&&free.length>1)free.pop();
      let broken=0;
      for(const d of free){
        if(d.saved||d._frozen){d.saved=false;continue}
        write(d,peek?.get(d)??(excludeHeld?redraw(d):rd(d)));const e=X._dieEffect(d);
        if(e?.mechanic==='shatter_bonus'&&fx()<e.chance&&mats.length>1){
          d.gone=true;base+=e.amount;broken+=e.amount;if(p)inc(stat,'shatters');
          remove(d);
        }
      }
      excludeHeld=false;
      if(broken){free=free.filter(d=>!d.gone);row=row.filter(d=>!d.gone)}
      if(honey&&free.length){free[0].val=honey;honey=null}
      peek=null;
      const fog=L.cuts(free.filter(d=>roll>1||d.lane!==saved?.lane).map(d=>d.lane),p?g._pMist:X._lmDueList('_fog'));
      const snares=p?g._pSnares:X._lmDueList('_snare').map(m=>({...m}));
      if(p)g._pMist=g._pSnares=[];
      if(!p){X._lmSpend('_fog');X._lmSpend('_snare')}
      const price=()=>{
        const seen=fog.length?free.filter(d=>!fog.includes(d.lane)):free;
        const choices=keeps(row,seen,list,roll,side,g.growth[side]);
        for(const k of choices){
          if(fog.length)k.left+=fog.length;
          if(snares.length&&k.raw)k.pts=L.snare(k.raw,k.scoring||k.sel,snares).points*k.mul+k.add;
        }
        return snares.length?choices.sort((a,b)=>b.pts-a.pts):choices;
      };
      if(p&&rule('pickpocket')&&fx()<tells.pickpocket.chance&&free.length>1){
        const victim=palmTarget(free,fx);
        if(victim){free=free.filter(v=>v!==victim);row=row.filter(v=>v!==victim)}
      }
      if(p&&t>=2&&kept.length)for(const e of g.special){
        if(e.mechanic!=='reroll_all_kept'||book.usedOnce[e.id])continue;
        book.usedOnce[e.id]=1;
        for(const k of kept)if(k.dice){
          base-=k.pts;
          for(const d of k.dice)d.val=rd(d);
          const r=X.score.best(k.dice.map(d=>d.val),[],0,{},k.dice.map(d=>d.mat),k.dice.map(()=>null));
          const used=k.dice.filter((d,i)=>r.used[i]);
          k.pts=r.total;k.ss=X._starstonePay(used);k.vals=used.map(d=>d.val);base+=k.pts;
        }
        counter('p');
      }
      let options=price();
      const visible=()=>free.filter(d=>!fog.includes(d.lane));
      const qs=p?g._qsUsed:g._oQsUsed;
      while(options.length&&(!p||pol.act)&&marks.some(e=>e?.t==='quicksilver'&&!qs.includes(e))){
        const d=visible().find(d=>V.loose(d)&&!options[0].sel.includes(d)&&d.ench?.t==='quicksilver'&&!qs.includes(d.ench));
        if(d&&g[mine]+base+options[0].pts<g.target){
          qs.push(d.ench);inc(stat,(p?'cast.':'rivalCast.')+'quicksilver');
          write(d,rd(d));options=price();
        }else break;
      }
      let wagerBust=false;
      const sideDraw=stream(id+'/side/'+roll),orientations=new WeakMap();
      function tip(d,dir){
        const previous=orientations.get(d);
        const left=previous?.top===d.val?previous.left:R.sideFace(d.val,Math.floor(sideDraw()*4));
        const up=dir===1?left:7-left;
        orientations.set(d,{top:up,left:dir===1?7-d.val:d.val});
        return up;
      }
      function countThrow(){
        roll++;if(p){g._pLastRolls=roll;inc(stat,'rolls')}
        if(cook&&roll>=2)cook.state.acc+=api.power(cook);
      }
      // A player can follow up a card before committing the keep. Compare this with the rival’s faster single-play pacing.
      for(let action=0;action<(p?pol.actions??1:1)&&options.length&&!blocked&&(!p||pol.act)&&list.some(c=>c.charges>0&&V.changes.has(c.id));action++){
        const current=options[0],limit=rule('drill_order')&&roll>=tells.drill_order.maxRolls;
        const plan=V.choose({cards:list,patron:p||rung._bar?null:boss?X._bossKey(rung):P.identity(g),free:visible(),hidden:free.filter(d=>fog.includes(d.lane)),keep:current.sel,score:current.pts,bank:base,roll,capped:limit,
          gap:g[theirs]-g[mine],need:g.target-g[mine],size:mats.length,first:!kept.length,held:row.filter(d=>d.committed),turnsLeft:g.turnCap-t+1,
          doubled:p?g._deathMultiplier:g._oDeathMultiplier,icon:X._dieIsIcon,trail:R.trail});
        if(plan&&p&&pol.target&&plan.card.id==='steady_hand'){
          const aimed=steadyTarget(visible(),current,true);
          if(aimed&&V.loose(aimed))plan.dice=[aimed];
        }
        if(!plan)break;
        const out=V.execute(plan,{roll:rd,other:redraw,draw:fx,face:die,collision:R.collision,write,tip,remove:d=>remove(d,fog,snares),
          evaluate:(dice,faces)=>{
            const trio=visible().map(d=>{
              const i=dice.indexOf(d);return i<0?d:{...d,mat:d._originalMat||d.mat,val:faces[i]};
            });
            return (keeps(trio,trio,list,roll,side,g.growth[side])[0]?.pts??-1)>current.pts;
          }});
        if(!out)break;
        {
          plan.card.charges--;usedCard(out.id);
          if(out.id==='counterfeit'||out.id==='powder_keg'&&X.famDef(out.id).p)base+=api.power(plan.card);
          if(out.id==='sacrifice'){
            sac=api.power(plan.card);base+=sac;if(!p)g._oSacPot=sac;
            row=row.filter(d=>!d.gone);free=free.filter(d=>!d.gone);
          }
          if(p&&out.id==='transmute')inc(stat,'transmuted');
          if(p&&out.id==='steady_hand')inc(stat,'rerolls');
          if(out.throw){
            if(out.id==='powder_keg'){
              base=Math.max(0,base-kept.reduce((sum,k)=>sum+k.pts,0));
              held=[];kept=[];first=0;
              free=row.slice();
              for(const d of row)d.committed=d.cast=false;
            }
            snares.length=fog.length=0;countThrow();
          }
          if(out.multiplier)g[p?'_deathMultiplier':'_oDeathMultiplier']=out.multiplier;
          wagerBust=out.multiplier===0;
          options=wagerBust?[]:price();
        }
      }
      const trap=p?g._oSleight-1:X._lmDueList('_sleight')[0]?.lane;
      if(options.length&&(!p||pol.act)&&!rule('still_waters')){
        const slide=V.slide(row,visible(),options[0].sel,{
          vanguard:has('vanguard_f')?api.power(has('vanguard_f')):0,snares,sleight:trap});
        if(slide){
          V.applySlide(slide,mats,marks,g.growth[side],g._tradeSwaps,p?'lane':'oLane');
          const bySeat=(a,b)=>a.lane-b.lane;
          free.sort(bySeat);row.sort(bySeat);options=price();inc(stat,p?'slides':'oppSlides');
        }
      }
      if(Number.isInteger(trap)&&trap>=0){
        const marked=options[0]?.sel.find(d=>d.lane===trap);
        if(marked){
          write(marked,redraw(marked));counter(side);inc(stat,'sleights');options=price();
          if(p)g._oSleight=0;else X._lmSpend('_sleight');
        }
      }
      if(p&&t>=2&&options.length)for(const e of g.special){
        if(e.mechanic!=='swap_best_to_3'||(book.usedOnce[e.id]||0)>=e.cap)continue;
        const victims=free.filter(d=>[1,5].includes(d.val)&&!d._frozen).sort((a,b)=>a.val-b.val).slice(0,e.swapN);
        if(victims.length){for(const d of victims)d.val=e.swapTo||3;inc(book.usedOnce,e.id);counter('p');options=price()}
      }
      if(!options.length&&!broken&&!wagerBust){
        const last=free.length===1&&V.loose(free[0])&&play('last_chance');
        if(last){last.charges--;usedCard(last.id);write(free[0],rd(free[0]));options=price()}
        const loose=visible().filter(V.loose);
        const fg=!options.length&&loose.length&&play('fools_gold_f');
        if(fg&&!burn&&(p||loose.length>=2||base<=300||g.oPts<g.pPts||t>=g.turnCap)){
          fg.charges--;usedCard(fg.id);burn=true;countThrow();
          snares.length=fog.length=0;
          for(const d of free.filter(V.loose))write(d,rd(d));
          options=price();if(options.length)burn=false;
        }
      }
      const cap=rule('drill_order')&&roll>=tells.drill_order.maxRolls,need=rule('mending')&&roll<tells.mending.minRolls;
      if(!options.length){
        if(broken){credit();return}
        const rescue=phase=>Z.choose(g,{actor:side,amount:base,turn:t,capped:cap,phase,brinksmen:0,secondWind:stitch,special:p?[]:g.special});
        const a=!wagerBust&&rescue('dead');
        if(a){Z.apply(g,a);base=a.points;if(a.bankOnly){credit();return}continue}
        const b=rescue('bust');
        if(b){
          Z.apply(g,b);
          if(b.kind==='roll'){
            const rescue=[0,1,2].map(i=>deal(i,mats[i]||'bone'));
            g[mine]+=X.score.best(rescue.map(rd),[],0,{},rescue.map(d=>d.mat),[null,null,null]).total;
          }else g[mine]+=b.points;
        }
        if(p)X._lmBustDisarm();
        else{g._againstPlayer=g._againstPlayer?.filter(m=>m.turn!==t);g._oSleight=0}
        Z.expireBet(g,side);
        const consequence=Z.consequences(g,side,base,api);Object.assign(g,consequence.patch);
        counter(side);
        if(burn)g[mine]=Math.max(0,g[mine]-base);
        if(!rule('still_waters')&&kept.some(k=>k.dice.some(d=>d.mat==='whispers_fang')))g[mine]=Math.max(0,g[mine]-200);
        if(!b)g[mine]-=Z.brassLoss(g[mine],mats,X.getDie);
        if(p){inc(stat,'bust');inc(stat,'lost',base);if(base>=1000)inc(stat,'lostThousand');if(hot)inc(stat,'hotLost')}
        else{g._oLastBank=0;inc(stat,'oppBust')}
        return true;
      }
      const value=k=>k.pts+k.ss;
      if(p){
        // Each trophy has its own timing. These strategies only use visible
        // faces, e.g. Flask cannot redraw any die in a possible scoring set.
        if(canUse('grogs_flask')){
          const used=new Set(options.flatMap(k=>k.sel));
          const blanks=visible().filter(d=>!used.has(d)).slice(0,2);
          if(blanks.length){spend();for(const d of blanks)d.val=redraw(d);options=price()}
        }
        if(canUse('alchemists_chisel')){
          const order=priorities(pol,s.run);
          const left=visible().find(d=>!options[0].sel.includes(d)&&visible().some(o=>o.lane>d.lane&&order.indexOf(o.mat)-order.indexOf(d.mat)>=3));
          if(left){
            const right=visible().filter(d=>d.lane>left.lane).sort((a,b)=>order.indexOf(b.mat)-order.indexOf(a.mat))[0];
            spend();s.run._chiselUsed=true;
            left.mat=mats[left.lane]=right.mat;options=price();
          }
        }
        if(canUse('double_down')&&!cap&&kept.some(k=>k.pts>0)&&g.pPts+base+value(options[0])<g.target){
          spend();for(const k of kept){base+=k.pts;k.pts*=2}
          row=reset();free=row.slice();continue;
        }
        if(canUse('gamblers_eye')&&!cap&&free.length>=3&&options[0].sel.length<free.length){
          spend();for(const d of options[0].sel)d._frozen=true;
          excludeHeld=true;continue;
        }
      }
      let k,decision;
      const replay=L.repeatable(ai);
      function consider(total,left,candidate){
        const ks=candidate?[...kept,{ss:candidate.ss,dice:candidate.sel}]:kept;
        const view=L.outlook(g,input(total,ks),api,B.plan);
        const bank=L.decide(view,{capped:cap,mending:need,sweep:(candidate?.left??left)===0},stake=>{
          if(g.bestBank&&t>=g.turnCap&&stake<=g.pPts&&g.oPts<=g.pPts)return false;
          const name=rung._bar?null:boss?X._bossKey(rung):P.identity(g),sel=(candidate||k).sel;
          const habit=name&&!view.held?X._habitChoice(name,{pot:stake,roll,left,target:g.target,
            ...X.FarkHabits.readKeep(sel,held),doubled:g._oDeathMultiplier,
            turn:t,lastOwn:g._oLastBank||0,dare:name==='grog'?replay()():0,pair:new Set(sel.map(d=>d.val)).size<sel.length,
            final:t>=g.turnCap,urgent:g.pPts>=g.target*.85&&g.oPts<g.pPts,gap:g.oPts-g.pPts,
            lastPlayer:g._pTurnBanked||0,lastBust:t>1&&g._oLastBank===0,
            ones:(candidate||k).sel.filter(d=>d.val===1).length,triple:(candidate||k).isTriple,straight:(candidate||k).isStraight}):null;
          return habit?.bank??X.oppShouldBank(rung,stake,left,g.oPts,g.pPts,g.target,replay(),visible().filter(d=>!(candidate||k).sel.includes(d)));
        });if(!candidate)decision={...view,bank,capped:cap,mending:need};return bank;
      }
      if(p){
        k=options.sort((a,b)=>value(b)-value(a))[0];
        pol.probe?.observeKeep?.(g,roll,visible(),stat.toll||0,free.length);
      }else{
        k=X._npcDecide(visible(),options[0].pts,base,{candidates:options,rung,patron:rung._bar?null:boss?X._bossKey(rung):P.identity(g),hotHand:mats.length,
          evTable:forecast(mats,g),bankFn:consider}).pick;
      }
      if(has('cultivate')&&k.hand.wildIndices.length){
        const dice=k.sel.filter(d=>d.mat.startsWith('jade')),wild=k.hand.wildIndices.map(i=>k.sel[i]);
        const effect=R.jadeGrowth?.(dice,wild,g.growth[side])||{lanes:wild.map(d=>d.lane),step:150};
        for(const lane of effect.lanes)inc(g.growth[side],lane,effect.step);
      }
      const scored=k.sel;
      // Receipt uses the rolled material, even if Trade changes the lane.
      const receipt={pts:k.pts,ss:k.ss,dice:k.icons?.some(d=>d.ench.t==='trade')?scored.map(d=>({...d})):scored,vals:scored.map(d=>d.val)};
      if(k.icons?.length){
        const open=()=>visible().filter(d=>!k.sel.includes(d)&&!d.gone);
        const crack=d=>{
          if(!d||d.gone||row.length<=1||!V.fracture(row,d,blockedSeats))return false;
          d.gone=true;
          return true;
        };
        if(!p)g.oppDice=open();
        let bonus=0;
        for(const icon of k.icons){
          inc(stat,(p?'cast.':'rivalCast.')+icon.ench.t);
          bonus+=X._iconFire(icon,side,d=>{
            if(!crack(d))return false;
            g.oppDice=open();return true;
          });
          icon.cast=true;
        }
        if(p)for(const {src} of g._breakPending||[]){
          const victim=V.victim(open(),src);
          if(victim&&crack(victim))bonus+=R.breakPoints;
        }
        g._breakPending=[];
        if(bonus){
          base+=bonus;free=free.filter(d=>!d.gone);row=row.filter(d=>!d.gone);
          k.left=free.filter(d=>!k.sel.includes(d)).length;
        }
      }
      kept.push(receipt);base+=k.pts;if(roll===1)first=scored.length;
      if(!p){
        let stop=consider(base,k.left);
        if(play('stargazer')&&(L.readStars?L.readStars(decision,k.left,t>=g.turnCap):!stop&&k.left&&!need)){
          const next=free.filter(d=>!k.sel.includes(d));play('stargazer').charges--;usedCard('stargazer');
          peek=new Map(next.map(d=>[d,rd(d)]));
          stop=!scorePossible(next.map(d=>({...d,val:peek.get(d)})));
        }
        if(stop){preserve();credit();return}
        if(k.left&&!(L.readStars&&peek)&&play('honeytrap')){
          const vals=onTable().map(d=>d.val);
          honey=vals.find((v,i)=>vals.lastIndexOf(v)>i);
          if(honey){play('honeytrap').charges--;usedCard('honeytrap')}
        }
        if(k.left)held.push(...k.sel);else held=[];
      }else{
        const q=B.plan(g,input(),api,()=>1);
        const safe=q.status==='banked'&&(!(g.bestBank||q.omen?.hit)||q.net>0),points=q.net;
        const win=g.pPts+points-sac>=g.target;
        const answer=g._finalAnswerUsed||t>=g.turnCap&&g.oTurns>=g.turnCap;
        let stop=win||cap&&k.left>0||answer&&g.pPts+points>g.oPts||
          (!answer&&(points>=pol.threshold||k.left>0&&k.left<=pol.left)&&(!pol.push||k.left||points>=2000));
        const choice=!need&&safe&&!win&&!cap&&!answer;
        const offer=!k.left?'sweep':k.left===1?'one':k.left===2?'two':'many';
        if(choice&&pol.alwaysHot&&!k.left)stop=false;
        if(choice&&pol.readTable){
          const target=g.oPts>=g.pPts+points&&t>=g.turnCap-1;
          if(k.left===0)stop=false;
          else if(k.left<=2){
            const dice=free.filter(d=>!k.sel.includes(d));
            const rescue=k.left===1&&!!play('last_chance');
            const odds=shortOdds(dice,rescue);
            const limit=(g._wardArmed?350:0)+(target?300:0)+(rescue?250:0)+Math.max(0,odds-.45)*1450;
            if(stop&&points<=limit)stop=false;
            else if(!stop&&!target&&points>=Math.max(450,limit))stop=true;
          }
        }
        // A pilot who knows there is partial insurance can press an
        // extra throw. Never risk a winning bank or lose a final answer.
        if(pol.trustWard&&g._wardArmed&&!win&&!cap&&!answer&&k.left!==1&&points<1400)stop=false;
        if(!need&&safe&&!win&&!cap&&!answer&&(!stop||k.left<=2)&&play('stargazer')&&k.left>0&&k.left<=4){
          play('stargazer').charges--;
          const next=free.filter(d=>!k.sel.includes(d));
          peek=new Map(next.map(d=>[d,rd(d)]));
          stop=!scorePossible(next.map(d=>({...d,val:peek.get(d)})));
        }
        if(choice){
          pol.probe?.observeBank?.(g,points,k.left,!!stop);
          inc(stat,'option.'+offer);if(!stop)inc(stat,'roll.'+offer);
          if(!k.left&&points>=2000){inc(stat,'largeSweep');if(!stop)inc(stat,'largePush')}
        }
        if(!need&&(stop&&safe||cap&&k.left)){
          const flip=play('double_or_nothing');
          if(flip&&!win&&safe&&betNow(g,points,answer,pol.bet)){inc(stat,'bets');flip.state.armed=true;flip.charges--}
          preserve();
          credit();return;
        }
        if(k.left&&play('honeytrap')){
          const vals=row.filter(d=>d.committed||k.sel.includes(d)).map(d=>d.val);
          honey=vals.find((v,i)=>vals.lastIndexOf(v)>i);
          if(honey)play('honeytrap').charges--;
        }
        if(canUse('second_wind')&&base>=250&&k.left>0&&k.left<=3){spend();stitch=true}
        if(canUse('frozen_die')&&k.left>=3){
          const pool=visible().filter(d=>!k.sel.includes(d)&&!d._frozen);
          const pair=pool.filter(d=>pool.some(o=>o!==d&&o.val===d.val));
          if(pair.length>=2&&charges>=2){
            for(const d of pair.filter(d=>d.val===pair[0].val).slice(0,2)){spend();d._frozen=true}
          }
        }
      }
      for(const d of k.sel)d.committed=true;
      free=free.filter(d=>!k.sel.includes(d));
      if(!free.length){
        row=reset();free=row.slice();hot++;base+=X._hotReward();
        if(p){g._featHotDiceCount=(g._featHotDiceCount||0)+1;if(k.sel.length===6)inc(stat,'clean');inc(stat,'hot');if(hot===2)inc(stat,'doubleHot')}else inc(stat,'oppHot');
      }
    }
    throw Error('Unfinished turn '+key+' '+side);
  }
  let side='p';
  for(let step=0;step<140;step++){
    if(side==='p'){
      g._pTurnBanked=0;
      g._featMaxDeficit=Math.max(g._featMaxDeficit||0,g.oPts-g.pPts);
    }
    g._endDeferred=false;
    const busted=turn(side)===true;
    const omen=B.omen(g,side,0,api,g[side+'Pts'],busted);
    if(omen){
      const other=side==='p'?'o':'p';
      g[omen.key]=null;
      g[side+'Pts']+=omen.hit?-omen.amount:omen.amount;
      if(omen.hit&&omen.amount){
        g[other+'Pts']+=omen.amount;
        const reply=card(g[side+'F'],'retort');
        if(reply)g[other+'Pts']=Math.max(0,g[other+'Pts']-api.power(reply));
      }
    }
    if(side==='p'){g.pTurns++;g._oSleight=0}else{g.oTurns++;X._lmSpend('_sleight')}
    if(!g._endDeferred&&(g.pPts>=g.target||g.oPts>=g.target)){g.win=g.pPts>=g.target;return g}
    if(side==='p'){
      if(g._fExtraTurn){g._fExtraTurn=false;continue}
      if(g._finalAnswerUsed&&g.pTurns>=g.turnCap&&g.oTurns>=g.turnCap&&g.pPts!==g.oPts){g.win=g.pPts>g.oPts;g.cap=true;return g}
      side='o';
    }else{
      const result=T.handback(g,g.turnCap);Object.assign(g,result.changes);
      if(result.next==='end'){g.win=result.win;g.cap=true;return g}
      side=result.next==='opponent'?'o':'p';
    }
  }
  throw Error('Unfinished match '+key);
}
// One or two remaining dice cannot form a triple. Use public face weights only.
const singleOdds=new Map();
function shortOdds(dice,rescue){
  let miss=1;
  for(const d of dice){
    const mat=d._originalMat||d.mat,faces=X._rollTable(mat,d),key=mat+':'+faces.join('')+(X._stillWaters()?'!':'');
    if(!singleOdds.has(key))singleOdds.set(key,faces.filter(val=>!scorePossible([{val,mat}])).length/faces.length);
    miss*=singleOdds.get(key);
  }
  return 1-(rescue&&dice.length===1?miss*miss:miss);
}
function scorePossible(ds){return X.score.best(ds.map(d=>d.val),[],0,{},ds.map(d=>d.mat),ds.map(()=>null)).total>0}

const prefs={pickpocket:9,falling_star:8,retort:8,transmute:6,
  newtons_cradle:6,magnet:5,lucky_dip:7,domino:5,juggler:6,counterfeit:7,dead_mans_wager:4,tar_pit:6,
  honeytrap:5,sleight:5,ill_omen:6,sacrifice:5,last_chance:5,reprisal:7,short_fuse:5,steady_hand:5,slow_cook:7,
  stargazer:5,preserve:4,encore:5,tamper:7,vanguard_f:8,double_or_nothing:6,fools_gold_f:6,powder_keg:5};
function worth(c,s){
  if(['cultivate','bloom'].includes(c.id)&&s.run.dice.some(m=>m.startsWith('jade')))return 7+c.tier;
  return prefs[c.id]?prefs[c.id]+1.3*c.tier:0;
}
// The classic preference order makes before/after comparisons reproducible.
const order=process.env.FARK_SHOP_ORDER==='classic'?['bone','vagabond','flint','obsidian','iron','amber','silver','lead','jade','starstone']:['bone','vagabond','obsidian','iron','flint','silver','lead','amber','jade','starstone'];
// Move one material to the front of the shopper's preferences everywhere,
// including trades. No forced stock, discounts or replacement of dice in play.
function priorities(pol,run){
  if(pol.mix&&run.dice.filter(m=>m===pol.prefer).length>=2)return [...order.filter(m=>m!=='jade'&&m!==pol.prefer),pol.prefer,'jade'];
  return pol.prefer?[...order.filter(m=>m!==pol.prefer),pol.prefer]:order;
}
// A committed player can still change their mind if they sell the die
// their build depended on. Keep the fixed rankings as an explicit control.
function cardWeight(c,s,pol){
  if(pol.pivot&&c.id==='vanguard_f'&&!s.run.dice.some(m=>m==='vagabond'||m==='finnicks_palm'))return 6+1.3*c.tier;
  return pol.varied&&prefs[c.id]?6+1.3*c.tier:worth(c,s);
}
function draft(s,g,st,pol){
  const order=priorities(pol,s.run);
  const r=s.run,choices=X.famOffer(false,g.oF,g.rung._visit?.rematchCard,g._sealRule&&g.rung._cursePrize),rank=c=>cardWeight(c,s,pol)+(pol.favorites?.includes(c.id)?4:0)+((pol.loyal||pol.keepCard)&&c.id===X.FARK_STARTERS[r.starter]?.card?5:0);
  inc(st,'offers');
  for(const c of choices)if(c.epic)inc(st,'offered.'+c.id);
  // Measure the visible choices independently of the bot's fixed card rankings.
  const supported=new Set([...R.partners(r.dice),...R.markPartners(r.dieEnch)]);
  if(choices.some(c=>c.upgrade||supported.has(c.id)))inc(st,'gearOffer');
  if(choices.filter(c=>X.famDef(c.id).fam!=='tavern'&&c.id!=='for_keeps').length<2)inc(st,'thin');
  const prior=s.auditHistory||[];
  if(choices.some(c=>!c.lesson&&!c.curse&&prior.flat().includes(c.id)))inc(st,'repeated');
  s.auditHistory=[choices.map(c=>c.id),...prior.slice(0,1)];
  if(choices.some(c=>c.curse))inc(st,'cursePrize');
  const upgrade=choices.some(c=>c.upgrade);
  if(upgrade)inc(st,'upgradeOffer');
  const capped=r.fcards.length===(X._handLimit?.(r)??3)&&r.fcards.every(c=>c.tier>=X.famMaxTier(X.famDef(c.id)));
  if(capped)inc(st,'capped');
  if(r.fcards.length===(X._handLimit?.(r)??3)){
    inc(st,'fullRows');
    const peak=Math.max(...r.fcards.map(c=>c.tier));
    const manual=c=>X.famDef(c.id).kind==='active'&&!['last_chance','fools_gold_f'].includes(c.id);
    const wantManual=r.fcards.filter(manual).length<2;
    const fresh=choices.filter(c=>!c.upgrade&&X.famMaxTier(X.famDef(c.id))>1&&!r.fcards.some(o=>o.id===c.id));
    if(!fresh.length)inc(st,'noAlternative');
    if(fresh.some(c=>c.tier>=peak&&manual(c)===wantManual&&X.famRecipeStatus(c.id,r).status!=='inventory'))inc(st,'otherStyle');
    if(fresh.some(c=>c.tier>=peak))inc(st,'levelAlternative');
    if(fresh.some(c=>c.tier===3))inc(st,'maxAlternative');
    if(fresh.some(c=>c.tier===3&&supported.has(c.id)))inc(st,'maxPartner');
  }
  if(r.fcards.length===(X._handLimit?.(r)??3)&&!capped){
    inc(st,'roomToUpgrade');
    if(upgrade)inc(st,'upgradeInFullHand');
  }
  if(choices.some(c=>c.upgrade&&c.lesson))inc(st,'patronUpgrade');
  if(new Set(choices.map(c=>X.famDef(c.id).fam)).size>=2)inc(st,'variety');
  if(choices.some(c=>['cultivate','bloom'].includes(c.id))&&!r.dice.some(m=>m.startsWith('jade')))inc(st,'missing');
  let pick=choices.filter(rank);
  if(!pol.first)pick.sort((a,b)=>rank(b)-rank(a));
  const c=pick[0],weak=r.fcards.reduce((i,v,j)=>rank(v)<rank(r.fcards[i])?j:i,0);
  const full=c&&!c.upgrade&&r.fcards.length===(X._handLimit?.(r)??3);
  // Test the cost of changing course without accepting a lower rank.
  // An experiment uses the same offer and consumes no gameplay random draw.
  const swap=full&&pol.explore&&r.tier>=4&&c.tier>=r.fcards[weak].tier&&rank(c)+pol.explore>=rank(r.fcards[weak]);
  const skip=!c||full&&!swap&&rank(c)<=rank(r.fcards[weak]);
  const keep=pol.retain?r.dice.indexOf(r.starter):-1;
  const swaps=!g._isBoss&&!pol.noPrize&&R.prizeSwaps?.(r,g.rung)?.filter(p=>p.slot!==keep);
  let prize=swaps?swaps[0]:!g._isBoss&&!pol.noPrize&&R.prizeDie?.(r,g.rung);
  if(swaps?.length){
    if(new Set(swaps.map(p=>p.mat)).size>1)inc(st,'materialChoice');
    if(new Set(swaps.map(p=>p.slot)).size>1)inc(st,'slotChoice');
    if(pol.chooseDie){
      const rankDie=p=>order.indexOf(p.mat)-order.indexOf(p.out)+(p.mark?3:0);
      prize=swaps.reduce((a,b)=>rankDie(b)>rankDie(a)?b:a);
      if(prize.mat!==swaps[0].mat)inc(st,'changedMaterial');
    }
  }
  if(choices.some(c=>c.matchTier))inc(st,'matched');
  if(choices.filter(c=>c.matchTier).length>1)inc(st,'moreMatched');
  if(prize){
    inc(st,'offeredDie');
    if(prize.mark)inc(st,'offeredMarkedDie');
    if((skip||r.coins===1||prize.mark||pol.prefer===prize.mat||['starstone','jade'].includes(prize.mat))&&
       (pol.noShop&&!pol.keepValue||order.indexOf(prize.mat)+(prize.mark?3:0)>order.indexOf(prize.out))){
      s.passStreak=0;inc(st,'wonDie');inc(st,'gift.'+prize.mat);
      if(r.coins===1)inc(st,'lastDie');
      if(!R.takePrize(r,g.rung,prize))throw Error('claim');
      if(prize.mark)inc(st,'wonMarkedDie');
      P.discardDie(r,prize.out);P.claim(s,g,prize.mat);return;
    }
  }
  s.passStreak=skip?(s.passStreak||0)+1:0;
  if(skip){
    if(s.passStreak>=3)inc(st,'longPass');
    if(!capped)inc(st,'uncappedPass');
    if(upgrade)inc(st,'passedUpgrade');
    const extra=X._famDeclineGold();r.gold+=extra;inc(st,'skip');inc(st,'extra',extra);return;
  }
  inc(st,c.upgrade?'upgraded':full?'replaced':'filled');
  if(c.matchTier)inc(st,'matchedPick');
  if(c.curse)inc(st,'tookCurse');
  if(c.lesson)inc(st,'tookLesson');
  const result=X.famApplyPick(c,full?weak:undefined);
  if(!result.ok)throw Error(result.reason);
  if(c.lesson)P.learn(s,g,c.id);
}
function shop(r,st,pol){
  if(pol.noShop)return;
  const shelf=X._shopOfferMats();
  if(!shelf.some(m=>X._dicePrice(m)<=r.gold))inc(st,'pricedOut');
  inc(st,'visits');
  const order=priorities(pol,r);
  // Pay the actual price, including any premium for marked stock.
  const protect=pol.retain||pol.loyal||pol.keepDie?r.dice.indexOf(r.starter):-1;
  const heldValue=i=>pol.planTrade&&r.dieEnch[i]?.t==='trade'?order.length:order.indexOf(r.dice[i]);
  const low=r.dice.reduce((i,m,j)=>j!==protect&&(i===protect||heldValue(j)<heldValue(i))?j:i,0);
  const choose=stock=>order.slice(Math.max(2,heldValue(low)+1)).reverse().find(m=>(m!=='starstone'||r.dice.filter(v=>v===m).length<(pol.limit??6))&&stock.includes(m)&&X._dicePrice(m)<=r.gold);
  let buy=choose(shelf);
  const ticket=r._shopRoll?.special;
  if(ticket&&shelf.includes(ticket.mat)){
    const slot=r.dice.findIndex((m,i)=>m===ticket.mat&&!r.dieEnch[i]);
    if(ticket.keeper)inc(st,'keeperLook');
    if(slot>=0&&X._shopStampPrice){
      const q=X._shopQuote(ticket.mat);
      inc(st,'canStamp');
      if(pol.deals&&r.gold>=q.stamp){
        const result=X._shopBuyDie(q,slot);
        if(!result.ok||result.price!==q.stamp)throw Error('stamp');
        inc(st,'stamped');inc(st,'stampSpend',result.price);inc(st,'spent',result.price);
        if(ticket.keeper)inc(st,'keeperSale');
        return;
      }
    }
  }
  // A shopper can see the one promised die and its price. No peeking at the others.
  const preview=!buy&&pol.preview?X._nextCounter(r._shopRoll):null;
  const willing=pol.preview?preview&&r.gold>=R.restockCost+preview.price&&
    order.indexOf(preview.mat)>=Math.max(2,order.indexOf(r.dice[low])+1):r.gold>=R.restockCost+750;
  if(!buy&&pol.restock&&willing&&X._shopReserve().length&&X._shopRestock(r._shopRoll,preview)){
    inc(st,'restocks');inc(st,'spent',R.restockCost);buy=choose(X._shopOfferMats());
    if(buy)inc(st,'found');
  }
  if(pol.enchants&&r.dieEnch.filter(Boolean).length<(pol.markLimit??6)){
    // Buy only on a die the player wants to keep, instead of wasting a mark
    // on the next replacement slot. The stamped face is drawn by the game.
    for(const k of pol.enchants){
      if((!pol.repeatMarks||k==='ward')&&r.dieEnch.some(e=>e?.t===k))continue;
      const offer=X._enchantOffer(k);
      if(offer.reason)continue;
      const sending=pol.planTrade&&k==='trade';
      const ids=r.dice.map((m,i)=>i).filter(i=>offer.eligible[i]&&!r.dieEnch[i]&&
        (sending?order.indexOf(r.dice[i])<5:r.houseRule==='bone'||order.indexOf(r.dice[i])>=5||pol.stampStarter&&r.dice[i]===r.starter)&&(!buy||i!==low));
      const slot=ids.sort((i,j)=>(sending?-1:1)*(order.indexOf(r.dice[j])-order.indexOf(r.dice[i])))[0];
      if(slot==null)continue;
      if(buy&&r.gold<X._dicePrice(buy)+X._enchDef(k).price&&r.tier<3)break;
      const before=r.gold;
      X._gbEnchantApply(k,slot,offer.face,null,true);
      if(r.dieEnch[slot]?.t!==k)throw Error('Failed to equip '+k);
      inc(st,'mark.'+k);inc(st,'markSpend',before-r.gold);inc(st,'spent',before-r.gold);
      return;
    }
  }
  if(!buy)return;
  const q=X._shopQuote(buy);
  if(q.mark)inc(st,'boughtMarkedDie');
  if(q.roll.special?.keeper&&q.mat===q.roll.special.mat)inc(st,'keeperSale');
  const sale=X._shopBuyDie(q,low);
  if(!sale.ok)throw Error('purchase');
  inc(st,'spent',sale.price);inc(st,'bought');inc(st,buy);
}
// Simulate the same swaps available on the pre-match tray. Rank visible
// materials only. Never inspect the next roll, secret loadouts or RNG.
function planLanes(r,pat,pol){
  const order=priorities(pol,r);
  const targets=pat.dice.map((m,i)=>i).sort((a,b)=>order.indexOf(pat.dice[b])-order.indexOf(pat.dice[a]));
  const fixed=new Set();
  for(const kind of ['trade','snuff','fog','snare']){
    if(!(kind==='trade'?pol.planTrade:pol.aimMarks))continue;
    while(targets.length){
      const from=r.dieEnch.findIndex((e,i)=>!fixed.has(i)&&e?.t===kind);
      if(from<0)break;
      const to=targets.shift();
      for(const row of [r.dice,r.dieEnch])[row[from],row[to]]=[row[to],row[from]];
      fixed.add(to);
    }
  }
}
function start(i,chosen){
  X.Math.random=stream('start/'+i);
  const s={run:X._freshRun()};X.set(s,null);s.run.markSeed=X._seedText('marks/'+i);
  const starter=chosen||sample(Object.keys(X.FARK_STARTERS));
  if(starter!=='bone'){
    s.run.starter=starter;
    s.run.diceStock=X._initDiceStock(starter);
    s.run.dice[starter==='vagabond'?0:5]=starter;
    s.run.fcards=[{id:X.FARK_STARTERS[starter].card,tier:1}];
  }else s.run.fcards=[];
  s.run.dieEnch=Array(6).fill(null);
  return s;
}
function campaign(i,pol,result){
  const s=start(i,pol.starter),r=s.run,starter=r.starter;
  if(pol.varied){
    // An independent stream assigns a different preference to each run. This
    // keeps the comparison from assuming everyone hunts for the same passive.
    const style=stream('style/'+i);
    const draft=Object.keys(prefs).filter(id=>X.famDef(id).fam!=='tavern');
    const choice=draft.map(id=>[style(),id]).sort((a,b)=>a[0]-b[0]);
    pol={...pol,favorites:choice.slice(0,3).map(o=>o[1])};
  }
  if(pol.house){
    s.totalWins=1;r.houseRule=pol.house;
    if(X._houseRule(s).id!==pol.house)throw Error('Unknown house rule');
  }
  if(pol.house==='bone'){
    r.starter='bone';r.dice.fill('bone');r.diceStock=X._initDiceStock('bone');
    if(starter==='jade'){
      const keys=Object.keys(X.FARK_STARTERS);
      const deal=R.opening(keys.filter(m=>m!=='jade'),null,null,stream('run/'+i+'/bone'));
      const substitute=R.bonePartner?.(keys,['jade',...deal.slice(0,2)])||'amber';
      r.fcards=[{id:X.FARK_STARTERS[substitute].card,tier:1}];
    }
  }
  if(pol.house)X._openingExtras(r,starter,stream('run/'+i+'/extras'));
  if(pol.rare)r.rareDeal=X._rareDeal(stream('run/'+i+'/rare'));
  if(r.rareDeal)inc(result,'eligible');
  r.bossHands=X._dealBossHands?.({},stream('run/'+i+'/hands'));
  const group=result.starters[starter]??={};
  inc(group,'runs');
  let count=0,last=false;
  for(let ti=0;ti<X.RUNGS.length;ti++){
    const st=result.nights[ti],boss=X._bossFor?.(X.TIERS[ti],r)??X.RUNGS[ti],root='run/'+i+'/'+ti,need=X.TIERS[ti].pointsNeeded;
    inc(st,'enter');st.purses.push(r.gold);
    let a=0,b=0;
    X.Math.random=stream(root+'/room');
    X._ensureNight();
    if(r.night.roster.some(p=>p._visit?.rematchCard))inc(st,'returning');
    // Sample the full deal before a seat is spent, excluding bonus upgrades.
    const prizes=r.night.roster.map(p=>X._patronTrick(p.fcards,p._visit?.rematchCard)?.id).filter(Boolean);
    const types=new Set(prizes);
    inc(st,'prizeSeats',prizes.length);inc(st,'distinctPrizes',types.size);
    if(types.size<prizes.length)inc(st,'duplicateRooms');
    if(types.size===r.night.roster.length)inc(st,'fullChoice');
    if(types.size<=2)inc(st,'thinRooms');
    while(r.coins>0){
      count++;
      const n=r.night,gate=r.points>=need;
      const key=root+(gate?'/boss/'+b++:'/seat/'+a++);
      X.Math.random=stream(key+'/shop');
      if(gate&&b===1&&pol.probe?.shop){
        const random=X.Math.random;
        pol.probe.shop(s,ti,pol,key);
        X.set(s,null);X.Math.random=random;
      }
      if(count>1||pol.house==='bone')shop(r,st,pol);
      if(r.coins===1&&!last){last=true;inc(result,'lastHeart')}
      let idx=n.seatsPlayed.findIndex((v,j)=>!v&&j!==n.handicapSeat);
      if(idx<0||pol.curse&&!n.seatsPlayed[n.handicapSeat]&&r.points===0)idx=n.handicapSeat;
      if(!gate&&pol.scout){
        const other=n.roster.findIndex((p,j)=>!n.seatsPlayed[j]&&j!==n.handicapSeat&&
          X._patronTrick(p.fcards,p._visit?.rematchCard)?.upgrade);
        if(other>=0)idx=other;
      }
      if(!gate&&pol.seek){
        // Only visible prizes, unplayed seats and actual quoted prices. Do
        // not inspect a concealed hand or treat a rematch as a free upgrade.
        const pref=priorities(pol,r);
        const value=(p,j)=>{
          const loot=R.prizeSwaps(r,p,false);
          const gain=Math.max(0,...loot.map(d=>pref.indexOf(d.mat)-pref.indexOf(d.out)+(d.mark?3:0)-(d.loss?3:0)));
          const c=X._seatPrize(p,false),best=c?.upgrade?4+c.tier:c?Math.min(3,c.tier):0;
          return Math.max(best,gain)-X._seatStake(p,j,false)/Math.max(160,r.gold);
        };
        const seats=n.roster.map((p,j)=>n.seatsPlayed[j]||j===n.handicapSeat?-Infinity:value(p,j));
        if(Math.max(...seats)>-Infinity)idx=seats.indexOf(Math.max(...seats));
      }
      if(!gate&&pol.seat){
        const options=n.roster.map((p,j)=>({j,buy:n.seatsPlayed[j]||j===n.handicapSeat?null:X._seatStake(p,j,false)}))
          .filter(o=>o.buy!==null).sort((a,b)=>(a.buy-b.buy)*pol.seat);
        if(options.length)idx=options[0].j;
      }
      const pat=gate?boss:n.roster[idx],seal=!gate&&idx===n.handicapSeat?n.sealTell:null;
      if(seal&&X._seatUpgrade){
        const stake=X._seatUpgrade(pat,true);
        if(stake?.curse)pat._cursePrize=stake;
      }
      if(pol.planTrade||pol.aimMarks)planLanes(r,pat,pol);
      const buy=gate?0:X._seatStake(pat,idx,false);
      let paidKind;
      if(!gate){
        inc(st,'stakes',buy);if(!buy)inc(st,'noBuyIn');
        const card=X._seatPrize(pat,!!seal),choices=R.prizeSwaps(r,pat,false);
        const key=choices.some(d=>d.mark||d.mat==='starstone'||d.mat==='jade')?'special':
          card?.tier>=3?'master':choices.length?'die':card?.tier===2?'upgrade':'basic';
        paidKind=key;inc(st,key+'.seen');inc(st,key+'.paid',buy);
        if(key==='master'){
          const kind=card.upgrade?'improvement':'lateral';
          inc(st,kind+'.seen');inc(st,kind+'.paid',buy);
          if(!P.paid(pat)&&buy===r.gold)inc(st,kind+'.capped');
        }
        if(P.paid(pat))inc(st,key+'.hosted');
        else if(pat._visit?.budgetSeat)inc(st,key+'.budget');
        else if(buy===r.gold)inc(st,key+'.capped');
        else{inc(st,key+'.rated');inc(st,key+'.price',buy);}
      }
      if(!gate){
        if(pat._visit?.round)inc(st,'house');
        r.gold-=buy;P.sit(s,pat);n.seatsPlayed[idx]=true}
      // Replay from an independent copy, with the same turn and dice streams.
      // Restore the original state before the campaign plays its real match.
      if(gate&&b===1&&typeof pol.probe==='function'){
        pol.probe(s,ti,pol,key);
        X.set(s,null);
      }
      const g=match(s,pat,seal,pol,key,st);
      if(r.gold<0)inc(st,'inDebt');
      if(g._featMaxDeficit>=1000){inc(st,'behind');if(g.win)inc(st,'cameBack')}
      if(g.win&&g._featMaxBank>=3000)inc(st,'luckyWin');
      if(Math.abs(g.pPts-g.oPts)<=250)inc(st,'close');
      inc(st,'matches');if(g.cap)inc(st,'cap');
      X.Math.random=stream(key+'/after');
      if(gate){
        inc(st,'boss');
        if(r.bossHands&&b===1){
          const hand=r.bossHands[X._bossKey(boss)];
          inc(st,'attempt.'+hand);inc(st,'won.'+hand,+g.win);
        }
        if(b===1){
          const paired=r.fcards.find(c=>c.id===X.FARK_STARTERS[starter].card);
          for(const mat of new Set(r.dice))inc(st,'hold.'+mat);
          for(const c of r.fcards)inc(st,'card.'+c.id);
          inc(st,'keptDie',+r.dice.includes(starter));
          inc(st,'keptCard',+!!paired);
          inc(st,'raised',+(paired?.tier>1));
          if(paired)inc(st,'bundleTier'+paired.tier);
        }
        const stars=r.dice.filter(m=>m==='starstone').length;
        inc(st,'stars'+stars);inc(st,'starWins'+stars,+g.win);
        inc(st,'player',g.pPts);inc(st,'npc',g.oPts);if(b===1){inc(st,'first');if(g.win)inc(st,'firstWin')}
        if(!g.win){
          r.coins--;if(r.coins>0)X._bossLossReset();continue;
        }
        inc(st,'clear');
        X._bossPurse?.(r);r._lastWinGold=boss.gold;r.gold+=boss.gold;
        // The live game settles the night before opening the boss's reward.
        r.tier++;r.points=0;r.coins=Math.min(3,r.coins+1);
        // Earlier builds still offered a purse and draft after the final match.
        if(ti<X.RUNGS.length-1||!R.markPair){
          const reward=X.TROPHIES.find(c=>c.npc===X._bossKey(boss));
          if(pol.trophies&&reward&&(!pol.trophyList||pol.trophyList.includes(reward.id))){
            r.cards[0]=reward.id;inc(st,'took.'+reward.id);
          }else if(!pol.noPurse)r.gold+=R.spoilsGold?.(ti)??(500+60*ti);
          draft(s,g,st,pol);
        }
        break;
      }
      if(!g.win)inc(st,'stakesLost',buy);
      inc(st,'patron');if(seal)inc(st,'seal');
      if(ti===0&&a===1){inc(group,'open',+g.win);inc(st,'open',+g.win)}
      P.finish(s,g,{seatIdx:idx,win:g.win},buy,X.NIGHT_BUYINS[ti]);
      if(g._roundGuest)inc(st,'housePaid');
      if(pat._visit?.treat)inc(st,'housePlayed');
      if(g.win){
        inc(st,'wins');if(seal)inc(st,'sealWin');
        r.points+=seal?2:1;
        r._lastWinGold=R.purse(ti,pat.persona,!!seal,false,!!X.famOwnTier('high_table'),buy)+P.bonus(pat);
        const claimed=()=>(st.tookLesson||0)+(st.wonDie||0)+(st.tookCurse||0);
        const before=claimed();inc(st,paidKind+'.wins');inc(st,paidKind+'.wonStake',buy);
        r.gold+=r._lastWinGold;draft(s,g,st,pol);
        if(claimed()>before)inc(st,paidKind+'.taken');
      }else if(seal)r.points=Math.max(0,r.points-1);
      const lives=r.coins;X._checkNightFail();
      if(r.coins<lives)inc(st,'failedRoom');
    }
    if(!r.coins)break;
  }
  inc(group,'clear',+(r.tier===X.RUNGS.length));
  if(last&&r.tier===X.RUNGS.length)inc(result,'lastClear');
  result.lengths.push(count);
}
const general=['quicksilver','ward','snuff','fog','snare'];
const policies={
  varied:{varied:true,actions:2,enchants:general},variedPush:{varied:true,actions:2,enchants:general,push:true,threshold:800,left:1},
  variedGuard:{varied:true,actions:2,enchants:general,threshold:300,left:3},
  variedTrophies:{varied:true,actions:2,enchants:general,trophies:true,chooseDie:true},
  pressMarked:{house:'enchanted',push:true,threshold:800,left:1},pressEnchants:{enchants:general,push:true,threshold:800,left:1},
  markedStart:{house:'enchanted'},enchanted:{enchants:general},trophies:{trophies:true},
  builder:{actions:2,prefer:'amber',favorites:['transmute','bloom','steady_hand'],enchants:general,trophies:true,
    trophyList:['grogs_flask','gamblers_eye','frozen_die','double_down'],chooseDie:true,scout:true},
  dash:{prefer:'starstone',favorites:['falling_star','short_fuse','slow_cook'],enchants:['quicksilver','ward','snuff'],
    trophies:true,trophyList:['grogs_flask','second_wind','double_down'],push:true,threshold:800,left:1,chooseDie:true},
  guard:{prefer:'silver',favorites:['retort','pickpocket','vanguard_f'],enchants:['fog','snare','snuff','ward'],
    trophies:true,trophyList:['grogs_flask','loan'],threshold:350,left:3,chooseDie:true},
  pairBuilder:{prefer:'amber',mix:true,markLimit:2,favorites:['transmute','bloom','steady_hand'],enchants:general,trophies:true,
    trophyList:['grogs_flask','gamblers_eye','frozen_die','double_down'],chooseDie:true,scout:true},
  aim:{target:true},wager:{bet:'selective'},fold:{bet:'never'},readTable:{target:true,bet:'selective',push:true},
  pushSaver:{threshold:800,left:1,push:true,noShop:true,keepValue:true},pushNoStars:{threshold:800,left:1,push:true,limit:0},
  pushRestock:{threshold:800,left:1,push:true,restock:true},
  bargain:{threshold:800,left:1,push:true,seat:1},premium:{threshold:800,left:1,push:true,seat:-1},
  pressLater:{threshold:800,left:1},sweeps:{push:true},
  pushAll:{threshold:800,left:1,push:true,alwaysHot:true},
  adaptive:{threshold:800,left:1,push:true,readTable:true},
  adaptiveMarks:{threshold:800,left:1,push:true,readTable:true,enchants:general},
  riskLast:{threshold:1150,left:0,push:true},
  riskMarks:{threshold:1150,left:0,push:true,enchants:general},
  dryPush:{house:'bone',enchants:['quicksilver','ward'],push:true,threshold:800,left:1},
  dryPlain:{house:'bone',push:true,threshold:800,left:1},
  dryShop:{house:'bone',enchants:['quicksilver','ward']},
  bone:{house:'bone'},collector:{house:'collector'},rareOffers:{rare:true},
  generous:{house:'generous'},closing:{house:'closing'},vulture:{house:'vulture'},high:{house:'high'},deep:{house:'deep'},spend:{house:'spend'},
  flexible:{explore:1},roaming:{explore:2},keepDie:{keepDie:true},keepCard:{keepCard:true},
  ...Object.fromEntries(Object.keys(X.FARK_STARTERS).map(prefer=>['buy-'+prefer,{prefer}])),
  steady:{},chooseDie:{chooseDie:true},scout:{scout:true},loyal:{loyal:true},cautious:{threshold:300,left:3},push:{threshold:800,left:1,push:true},curse:{curse:true},
  noShop:{noShop:true},restock:{restock:true},noPrize:{noPrize:true},bare:{noShop:true,noPrize:true},noPurse:{noPurse:true},first:{first:true},passive:{act:false},single:{limit:1},noStars:{limit:0}};
// Reuse the same player's spending and banking preferences across House Rules.
for(const id of ['classic','generous','closing','vulture','high','deep','bone','spend','collector','enchanted']){
  policies['house-'+id]={...policies.push,house:id};
  policies['marked-'+id]={...policies.pressEnchants,house:id};
}
// Hold the shopping list fixed when comparing how far each build pushes.
policies.pairPress={...policies.pairBuilder,threshold:800,left:1,push:true};
policies.guardPress={...policies.guard,threshold:800,left:1,push:true};
policies.pivot={...policies.push,pivot:true};
policies.pivotKeep={...policies.push,pivot:true,keepDie:true};
policies.pivotPair={...policies.pairPress,pivot:true};
policies.pivotMarks={...policies.pressEnchants,pivot:true};
policies.pivotGuard={...policies.guardPress,pivot:true};
policies.stamp={...policies.push,deals:true};
policies.seek={...policies.push,seek:true,chooseDie:true};
policies.stampMarks={...policies.pressEnchants,deals:true};
policies.seekMarks={...policies.stampMarks,seek:true,chooseDie:true};
policies.deepVaried={...policies.variedPush,house:'deep'};
policies.deepGuard={...policies.guardPress,house:'deep'};
policies.deepAmber={...policies.pairPress,house:'deep'};
policies.dashSafe={...policies.dash,threshold:350,left:3,push:false};
function run(n,name,offset=0,starter,probe){
  if(starter&&!Object.hasOwn(X.FARK_STARTERS,starter))throw Error(starter);
  if(!Object.hasOwn(policies,name))throw Error(name);
  const pol={threshold:500,left:2,act:true,starter,probe,...policies[name]};
  const result={name,n,offset,starters:{},lengths:[],nights:X.RUNGS.map(r=>({name:r.name,purses:[]}))};
  for(let i=offset;i<n+offset;i++)campaign(i,pol,result);
  return result;
}
if(require.main===module){
  const [name='steady',n='10',dest,offset='0',starter]=process.argv.slice(2);
  const res=run(+n,name,+offset,starter);
  if(dest)require('node:fs').writeFileSync(dest,JSON.stringify(res));
  console.log(name,n,res.nights.map(r=>[r.enter||0,r.wins||0,r.clear||0]));
}
module.exports={X,match,run,start,stream,planLanes,steadyTarget,betNow,palmTarget,policies};
