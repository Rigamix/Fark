'use strict';
// Reproducible strategy model, deliberately separate from presentation and saves.
// See docs/RUN_AUDIT.md for scope and limitations.
const X=require('./run-rules.cjs')(),{FarkRules:R,FarkBank:B,FarkTurns:T,FarkRescues:Z,FarkRolls:L,FarkRegulars:P}=X;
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
  // A live symbol can be kept, but cannot join a combination or add pips.
  // This player commits available marks together. No future face is sampled.
  if(owner==='p'&&free.some(d=>d.ench&&X._dieIsIcon(d))){
    const {icons,rest}=X._splitIcons(free);
    const choices=keeps(row,rest,list,roll,owner,growth);
    if(!choices.length)choices.push({sel:[],left:rest.length,pts:0,ss:0,hand:{wildIndices:[]}});
    for(const k of choices){k.icons=icons;k.scoring=k.sel;k.sel=k.sel.concat(icons)}
    return choices;
  }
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
      // Live G.oppDice is rebuilt each throw. G.pool retains committed player dice.
      const hitFirst=sel.includes(owner==='o'?free[0]:row[0]);
      const jadePattern=h.patterns.some(p=>['kind','straight'].includes(p.type)&&p.indices.some(i=>sel[i].mat.startsWith('jade')));
      const grown=sel.reduce((a,d)=>a+(growth[d.lane]||0),0);
      const a=R.plan(R.recipes[c.id],{source:c.id,mine:true,tier:c.tier,parameters:defs[c.id],
        facts:{grown:!!grown,growth:grown,jadePattern,rollCount:roll,hitFirst}});
      add+=a.add;mul*=a.multiply;
    }
    let pts=Math.round(r.pts*mul)+add;
    const ss=X._starstonePay(sel);
    out.push({sel,pts,ss,hand:h,left:n-sel.length,isTriple:h.isTriple,isStraight:h.isStraight,runLen:h.runLen,
      splitsGroup:counts.some((v,i)=>v>=3&&sel.filter(d=>d.val===i).length<v)});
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
  const boss=rung.id>=0,houseRule=X._houseRule?.(s);
  // launchBossMatch deals specials once per boss. Retry the actual hand
  // while giving each attempt its own fresh dice and charge counters.
  const specials=s.run.bossSpecials??={};
  const oCards=boss?(specials[rung.key]??=X.generateOppCards(rung,0)).slice():[];
  const g={rung,houseRule,_random:{seed:X._seedText(key)},pPts:0,oPts:0,turnNum:0,oppTurnCount:0,pTurns:0,oTurns:0,_isBoss:boss,
    turnCap:houseRule?X._houseTurns(houseRule,boss):boss?X.TURN_CAP_BOSS:X.TURN_CAP_PATRON,
    target:rung.target+(X.famOwnTier('high_table')?500:0),_sealRule:seal,_tell:boss?rung.tell:null,_tellState:{lastNpcBank:0},
    matchDice:s.run.dice.slice(),matchOppDice:rung.dice.slice(),_enchArr:s.run.dieEnch.slice(),pCards:s.run.cards.filter(Boolean),oCards,
    pF:X._famInit(),oF:X._famInitOpp(rung),npcCardState:{usedOnce:{},playerOnce:{}},growth:{p:[],o:[]}};
  X._recordMatch?.(g);X.set(s,g);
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
      g._wardArmed=false;g._castEnch=[];g._qsUsed=[];
      if(g._loanRemaining>0){g._loanRemaining--;g.pPts=Math.max(0,g.pPts-200)}
      if(canUse('loan')&&(g.target-g.pPts<=2500||t>=g.turnCap-2||g.oPts>=g.target*.7)){
        spend();g.pPts+=1500;g._loanRemaining=5;
      }
    }
    const mats=p?g.matchDice:g.matchOppDice;
    const rd=d=>{const f=X._rollTable(d.mat,d);return f[Math.floor(die()*f.length)]};
    const counter=who=>{const c=card(g[who+'F'],'retort'),k=who==='p'?'oPts':'pPts';if(c)g[k]=Math.max(0,g[k]-api.power(c))};
    const redraw=d=>{const f=X._rollTable(d.mat,d).filter(v=>v!==d.val);return f.length?f[Math.floor(die()*f.length)]:rd(d)};
    const reset=()=>mats.map((m,i)=>p?{...deal(i,m),ench:X._dealtEnchant(i)}:deal(i,m));
    let pinch=false;
    if(!p){
      const flip=play('double_or_nothing');
      if(flip&&g.pPts-g.oPts>=1000){flip.state.armed=true;flip.charges--}
      const sleight=play('sleight');
      if(sleight&&g.pPts-g.oPts>=800&&!g.sleight){g.sleight=true;sleight.charges--}
      if(play('ill_omen')&&g._pLastRolls>=3){const c=play('ill_omen');g.omen=api.power(c);c.charges--}
    }
    if(p){
      inc(stat,'turns');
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
    let row=reset(),free=row.slice(),base=0,kept=[],roll=0,first=0,hot=0,peek=null,burn=false;
    if(pinch){free.pop();row=free.slice();counter('p')}
    const saved=g[side+'Saved'];g[side+'Saved']=null;
    if(saved&&p){
      const d=free.find(d=>d.lane===saved.lane&&d.mat===saved.mat);
      if(d){d.val=saved.val;d.saved=true}
    }else if(saved&&free.length>1){
      const d=free.find(d=>d.lane===saved.lane&&d.mat===saved.mat);
      if(d){
        d.val=saved.val;free=free.filter(v=>v!==d);
        base=d.val===1?100:50;
        kept.push({pts:base,dice:[d],ss:X._starstonePay([d]),vals:[d.val]});
      }
    }
    if(!p){
      const available=free.map(d=>d.lane);
      const cuts=L.cuts(available,X._lmDueList('_snuff'));
      if(cuts.length)free=free.filter(d=>!cuts.includes(d.lane));
      X._lmSpend('_snuff');
    }
    // The rival reads newly kept dice before those held from earlier
    // throws. A hot sweep clears this view but preserves the score ledger.
    let honey,held=kept.flatMap(k=>k.dice);
    const onTable=()=>kept.at(-1).dice.concat(held);
    function preserve(){
      const c=play('preserve');
      if(!c||t>=g.turnCap)return;
      const keptHere=p?row.filter(d=>kept.some(k=>k.dice.includes(d))):onTable();
      const d=keptHere.find(d=>d.val===1&&!d.cast)||keptHere.find(d=>d.val===5&&!d.cast);
      if(d){c.charges--;g[side+'Saved']={...d}}
    }
    const cook=has('slow_cook');if(cook)cook.state.acc=0;
    const input=(a=base,ks=kept)=>({actor:side,base:a,rolls:roll,keeps:ks,first,free:free.length});
    const credit=()=>{
      const v=B.plan(g,input(),api,fx);
      if(g.bestBank&&v.status==='banked')g.bestBank[side]=v.patch[side+'Pts'];
      Object.assign(g,v.patch);
      for(const ch of v.changes)Object.assign(ch.card.state,ch.state);
      const amt=v.status==='banked'?v.total:0;
      if(p){
        g._lastBankAmount=g._pTurnBanked=amt;g._featMaxBank=Math.max(amt,g._featMaxBank||0);
        if(amt>=1500)inc(stat,'big');if(amt>=3000)inc(stat,'jackpot');
        if(amt>=6000)inc(stat,'sixK');if(amt>=12000)inc(stat,'twelveK');stat.peak=Math.max(stat.peak||0,amt);
        if(v.status==='refused')inc(stat,'refused');
        if(amt&&hot)inc(stat,'hotSaved');
        inc(stat,'paid',amt);
      }else{g._oLastBank=amt;if(amt)g._tellState.lastNpcBank=amt}
    };
    let fromCard=false,excludeHeld=false,stitch=false;
    for(let guard=0;guard<90;guard++){
      const reroll=fromCard;fromCard=false;
      roll++;
      if(p)g._pLastRolls=roll;
      if(p){
        inc(stat,'rolls');
        if(!reroll&&rule('first_strike')){const fee=R.rollToll(s.run.gold,tells.first_strike.perRoll);s.run.gold-=fee;inc(stat,'toll',fee)}
        g._tellState.bonus=100*(roll-1);
      }
      if(cook&&roll>=3)cook.state.acc+=api.power(cook);
      if(p&&roll===1&&g.sleight){
        // Consume the discarded first set before revealing the redraw.
        g.sleight=false;for(const d of free)rd(d);
        counter('p');inc(stat,'sleights');
      }
      if(!p&&!reroll&&rule('pickpocket')&&fx()<tells.pickpocket.chance&&free.length>1)free.pop();
      let broken=0;
      for(const d of free){
        if(d.saved||d._frozen){d.saved=false;continue}
        d.val=peek?.get(d)??(excludeHeld?redraw(d):rd(d));const e=X._dieEffect(d);
        if(!reroll&&e?.mechanic==='shatter_bonus'&&fx()<e.chance&&mats.length>1){
          d.gone=true;base+=e.amount;broken+=e.amount;if(p)inc(stat,'shatters');
          const removed=d.lane;
          mats.splice(removed,1);
          if(p)g._enchArr.splice(removed,1);
          for(const other of row)if(other.lane>removed)other.lane--;
        }
      }
      excludeHeld=false;
      if(broken){free=free.filter(d=>!d.gone);row=row.filter(d=>!d.gone)}
      if(honey&&free.length){free[0].val=honey;honey=null}
      peek=null;
      const fog=p?[]:L.cuts(free.map(d=>d.lane),X._lmDueList('_fog'));
      const snares=p?[]:X._lmDueList('_snare');
      if(!p){X._lmSpend('_fog');X._lmSpend('_snare')}
      const price=()=>{
        const seen=fog.length?free.filter(d=>!fog.includes(d.lane)):free;
        const choices=keeps(row,seen,list,roll,side,g.growth[side]);
        for(const k of choices){
          if(fog.length)k.left+=fog.length;
          if(snares.length)k.pts=L.snare(k.pts,k.sel,snares).points;
        }
        return choices;
      };
      if(p&&!reroll&&rule('pickpocket')&&fx()<tells.pickpocket.chance&&free.length>1){
        const victim=palmTarget(free,fx);
        if(victim){free=free.filter(v=>v!==victim);row=row.filter(v=>v!==victim)}
      }
      if(!reroll&&p&&t>=2&&kept.length)for(const e of g.special){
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
      if(!reroll&&p&&t>=2&&options.length)for(const e of g.special){
        if(e.mechanic!=='swap_best_to_3'||(book.usedOnce[e.id]||0)>=e.cap)continue;
        const victims=free.filter(d=>[1,5].includes(d.val)&&!d._frozen&&!X._dieIsIcon(d)).sort((a,b)=>a.val-b.val).slice(0,e.swapN);
        if(victims.length){for(const d of victims)d.val=e.swapTo||3;inc(book.usedOnce,e.id);counter('p');options=price()}
      }
      if(!options.length&&!broken){
        if(!p&&!reroll&&play('encore')){play('encore').charges--;fromCard=true;continue}
        const last=p&&free.length===1&&play('last_chance');
        if(last){last.charges--;free[0].val=rd(free[0]);options=price()}
        const fg=!options.length&&p&&play('fools_gold_f');
        if(fg&&!burn){
          fg.charges--;burn=true;roll++;g._pLastRolls=roll;inc(stat,'rolls');
          if(cook&&roll>=3)cook.state.acc+=api.power(cook);
          for(const d of free)d.val=rd(d);
          options=price();if(options.length)burn=false;
        }
      }
      const cap=rule('drill_order')&&roll>=tells.drill_order.maxRolls,need=rule('mending')&&roll<tells.mending.minRolls;
      if(!options.length){
        if(broken){credit();return}
        const rescue=phase=>Z.choose(g,{actor:side,amount:base,turn:t,capped:cap,phase,brinksmen:0,secondWind:stitch,special:p?[]:g.special});
        const a=rescue('dead');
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
        Z.expireBet(g,side);
        const consequence=Z.consequences(g,side,base,api);Object.assign(g,consequence.patch);
        counter(side);
        if(burn)g[mine]=Math.max(0,g[mine]-base);
        if(p){inc(stat,'bust');inc(stat,'lost',base);if(base>=1000)inc(stat,'lostThousand');if(hot)inc(stat,'hotLost')}
        else g._oLastBank=0;
        return;
      }
      const value=k=>k.pts+k.ss;
      if(p){
        if(has('vanguard_f')&&free.includes(row[0])&&!options[0].sel.includes(row[0])){
          // Slide the first Vagabond aside, or bring a scoring one to the front.
          const slots=row.filter(d=>free.includes(d));
          const to=slots[0].mat==='vagabond'&&options[0].sel.includes(slots[1])?1:0;
          const from=to?0:slots.findIndex(d=>d.mat==='vagabond'&&options[0].sel.includes(d));
          if(from>=0){
            slots.splice(to,0,slots.splice(from,1)[0]);
            row=row.map(d=>free.includes(d)?slots.shift():d);
            options=price();
          }
        }
        // Each trophy has its own timing. These strategies only use visible
        // faces, e.g. Flask cannot redraw any die in a possible scoring set.
        if(canUse('grogs_flask')){
          const used=new Set(options.flatMap(k=>k.sel));
          const blanks=free.filter(d=>!used.has(d)).slice(0,2);
          if(blanks.length){spend();for(const d of blanks)d.val=redraw(d);options=price()}
        }
        if(canUse('alchemists_chisel')){
          const order=priorities(pol,s.run);
          const left=free.find(d=>!options[0].sel.includes(d)&&free.some(o=>o.lane>d.lane&&order.indexOf(o.mat)-order.indexOf(d.mat)>=3));
          if(left){
            const right=free.filter(d=>d.lane>left.lane).sort((a,b)=>order.indexOf(b.mat)-order.indexOf(a.mat))[0];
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
        if(g._enchArr.some(e=>e?.t==='quicksilver')){
          g.pool=row;
          for(let d=X._quickTarget();d&&!options[0].sel.includes(d);d=X._quickTarget()){
            g._qsUsed.push(d.ench);inc(stat,'cast.quicksilver');d.val=rd(d);options=price();
          }
        }
        const trans=play('transmute');
        if(trans&&free.length>=3){
          const hasPair=d=>free.some(o=>o!==d&&o.val===d.val);
          const d=free.find(d=>!d._frozen&&!hasPair(d)&&!options[0].sel.includes(d));
          if(d&&free.some(hasPair)){
            // Choose a loose target before revealing the charge's two faces.
            // Cancelling keeps the same draw, even on another turn.
            const v=d.val;
            let best=value(options[0]),pick;
            for(const face of X._transOptions(d,trans)){
              d.val=face;const found=price()[0];
              if(found&&value(found)>best){pick=face;best=value(found)}
            }
            d.val=pick??v;
            if(pick){trans.charges--;inc(stat,'transmuted');options=price()}
            else inc(stat,'passedTransmute');
          }
        }
        if(play('steady_hand')){
          const d=steadyTarget(free,options[0],pol.target);
          if(d&&!d._frozen){inc(stat,'rerolls');d.val=rd(d);play('steady_hand').charges--;options=price()}
        }
        if(options[0].pts<=100&&free.length>=4&&play('encore')){
          play('encore').charges--;fromCard=true;continue;
        }
        if(options[0].pts<=100&&base<=150&&play('powder_keg')){
          play('powder_keg').charges--;fromCard=true;row=reset();free=row.slice();base=0;kept=[];continue;
        }
      }
      let k;
      const replay=L.repeatable(ai);
      function consider(total,left,candidate){
        const ks=candidate?[...kept,{ss:candidate.ss,dice:candidate.sel}]:kept;
        const view=L.outlook(g,input(total,ks),api,B.plan);
        const bank=L.decide(view,{capped:cap,mending:need,sweep:(candidate?.left??left)===0},stake=>{
          if(g.bestBank&&t>=g.turnCap&&stake<=g.pPts&&g.oPts<=g.pPts)return false;
          const name=boss?X._bossKey(rung):P.identity(g),sel=(candidate||k).sel;
          const habit=name&&!view.held?X._habitChoice(name,{pot:stake,roll,left,target:g.target,
            turn:t,lastOwn:g._oLastBank||0,dare:name==='grog'?replay()():0,pair:new Set(sel.map(d=>d.val)).size<sel.length,
            final:t>=g.turnCap,urgent:g.pPts>=g.target*.85&&g.oPts<g.pPts,gap:g.oPts-g.pPts,
            lastPlayer:g._pTurnBanked||0,lastBust:t>1&&g._oLastBank===0,
            ones:(candidate||k).sel.filter(d=>d.val===1).length,triple:(candidate||k).isTriple,straight:(candidate||k).isStraight}):null;
          return habit?.bank??X.oppShouldBank(rung,stake,left,g.oPts,g.pPts,g.target,replay(),free.filter(d=>!(candidate||k).sel.includes(d)));
        });return bank;
      }
      if(p){
        k=options.sort((a,b)=>value(b)-value(a))[0];
        if(play('sacrifice')&&mats.length>=5&&free.length>k.sel.length&&base+value(k)+g.pPts<g.target){
          const d=free.find(d=>!k.sel.includes(d)&&d.mat==='bone');
          if(d){const c=play('sacrifice');base+=api.power(c);c.charges--;mats.splice(d.lane,1);g._enchArr.splice(d.lane,1);for(const o of row)if(o.lane>d.lane)o.lane--;free=free.filter(v=>v!==d);row=row.filter(v=>v!==d);k.left--}
        }
      }else{
        k=X._npcDecide(free,options[0].pts,base,{candidates:options,rung,patron:boss?X._bossKey(rung):P.identity(g),hotHand:mats.length,
          evTable:forecast(mats,g),bankFn:consider}).pick;
      }
      if(has('cultivate'))for(const i of k.hand.wildIndices)inc(g.growth[side],k.sel[i].lane,50);
      if(k.icons)for(const icon of k.icons){
        inc(stat,'cast.'+icon.ench.t);X._iconFire(icon,'p');icon.cast=true;
      }
      const scored=k.scoring||k.sel;
      const receipt={pts:k.pts,ss:k.ss,dice:scored,vals:scored.map(d=>d.val)};
      kept.push(receipt);base+=k.pts;if(roll===1)first=k.sel.length;
      if(!p){
        let stop=consider(base,k.left);
        if(!stop&&k.left&&!need&&play('stargazer')){
          const next=free.filter(d=>!k.sel.includes(d));play('stargazer').charges--;
          peek=new Map(next.map(d=>[d,rd(d)]));
          stop=!scorePossible(next.map(d=>({...d,val:peek.get(d)})));
        }
        if(stop){preserve();credit();return}
        if(k.left&&play('honeytrap')){
          const vals=onTable().map(d=>d.val);
          honey=vals.find((v,i)=>vals.lastIndexOf(v)>i);
          if(honey)play('honeytrap').charges--;
        }
        if(k.left)held.push(...k.sel);else held=[];
      }else{
        const q=B.plan(g,input(),api,()=>1);
        const safe=q.status==='banked'&&(!g.bestBank||q.net>0),points=q.net;
        const win=g.pPts+points>=g.target;
        const answer=g._finalAnswerUsed||t>=g.turnCap&&g.oTurns>=g.turnCap;
        let stop=win||cap&&k.left>0||answer&&g.pPts+points>g.oPts||
          (!answer&&(points>=pol.threshold||k.left>0&&k.left<=pol.left)&&(!pol.push||k.left||points>=2000));
        if(!need&&safe&&!stop&&play('stargazer')&&k.left>0&&k.left<=4){
          play('stargazer').charges--;
          const next=free.filter(d=>!k.sel.includes(d));
          peek=new Map(next.map(d=>[d,rd(d)]));
          stop=!scorePossible(next.map(d=>({...d,val:peek.get(d)})));
        }
        if(!need&&(stop&&safe||cap&&k.left)){
          const flip=play('double_or_nothing');
          if(flip&&!win&&safe&&betNow(g,points,answer,pol.bet)){inc(stat,'bets');flip.state.armed=true;flip.charges--}
          preserve();
          credit();return;
        }
        if(canUse('second_wind')&&base>=250&&k.left>0&&k.left<=3){spend();stitch=true}
        if(canUse('frozen_die')&&k.left>=3){
          const pool=free.filter(d=>!k.sel.includes(d)&&!d._frozen);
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
        if(p){g._featHotDiceCount=(g._featHotDiceCount||0)+1;if(k.sel.length===6)inc(stat,'clean');inc(stat,'hot');if(hot===2)inc(stat,'doubleHot')}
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
    turn(side);
    if(side==='p'&&g.omen){
      if(g._pTurnBanked)g.pPts+=g.omen[1];
      else{const take=Math.min(g.pPts,g.omen[0]);g.pPts-=take;g.oPts+=take;if(take)card(g.pF,'retort')&&(g.oPts=Math.max(0,g.oPts-api.power(card(g.pF,'retort'))))}
      g.omen=null;
    }
    if(side==='p')g.pTurns++;else g.oTurns++;
    if(g.pPts>=g.target||g.oPts>=g.target){g.win=g.pPts>=g.target;return g}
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
function scorePossible(ds){return X.score.best(ds.map(d=>d.val),[],0,{},ds.map(d=>d.mat),ds.map(()=>null)).total>0}

const prefs={pickpocket:9,falling_star:8,retort:8,transmute:9,reprisal:7,short_fuse:5,steady_hand:5,slow_cook:7,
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
function draft(s,g,st,pol){
  const order=priorities(pol,s.run);
  const r=s.run,choices=X.famOffer(false,g.oF,g.rung._visit?.rematchCard,g._sealRule&&g.rung._cursePrize),rank=c=>worth(c,s)+(pol.favorites?.includes(c.id)?4:0)+((pol.loyal||pol.keepCard)&&c.id===X.FARK_STARTERS[r.starter]?.card?5:0);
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
  const swaps=!g._isBoss&&!pol.noPrize&&R.prizeSwaps?.(r,g.rung);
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
       (pol.noShop||order.indexOf(prize.mat)+(prize.mark?3:0)>order.indexOf(prize.out))){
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
  const protect=pol.loyal||pol.keepDie?r.dice.indexOf(r.starter):-1;
  const low=r.dice.reduce((i,m,j)=>j!==protect&&(i===protect||order.indexOf(m)<order.indexOf(r.dice[i]))?j:i,0);
  const choose=stock=>order.slice(Math.max(2,order.indexOf(r.dice[low])+1)).reverse().find(m=>(m!=='starstone'||r.dice.filter(v=>v===m).length<(pol.limit??6))&&stock.includes(m)&&X._dicePrice(m)<=r.gold);
  let buy=choose(shelf);
  if(!buy&&pol.restock&&r.gold>=R.restockCost+750&&X._shopReserve().length&&X._shopRestock(r._shopRoll)){
    inc(st,'restocks');inc(st,'spent',R.restockCost);buy=choose(X._shopOfferMats());
    if(buy)inc(st,'found');
  }
  if(pol.enchants&&r.dieEnch.filter(Boolean).length<(pol.markLimit??6)){
    // Buy only on a die the player wants to keep, instead of wasting a mark
    // on the next replacement slot. The stamped face is drawn by the game.
    for(const k of pol.enchants){
      if(r.dieEnch.some(e=>e?.t===k))continue;
      const offer=X._enchantOffer(k);
      if(offer.reason)continue;
      const ids=r.dice.map((m,i)=>i).filter(i=>offer.eligible[i]&&order.indexOf(r.dice[i])>=5&&(!buy||i!==low));
      const slot=ids.sort((i,j)=>order.indexOf(r.dice[j])-order.indexOf(r.dice[i]))[0];
      if(slot==null)continue;
      if(buy&&r.gold<X._dicePrice(buy)+X._enchDef(k).price&&r.tier<3)break;
      const before=r.gold;
      X._gbEnchantApply(k,slot,k==='quicksilver'?null:X._iconFaceRoll(r.dice[slot]),null,true);
      if(r.dieEnch[slot]?.t!==k)throw Error('Failed to equip '+k);
      inc(st,'mark.'+k);inc(st,'markSpend',before-r.gold);inc(st,'spent',before-r.gold);
      return;
    }
  }
  if(!buy)return;
  const q=X._shopQuote(buy);
  if(q.mark)inc(st,'boughtMarkedDie');
  if(!X._shopBuyDie(q,low).ok)throw Error('purchase');
  inc(st,'spent',q.price);inc(st,'bought');inc(st,buy);
}
function start(i,chosen){
  const s={run:X._freshRun()};X.set(s,null);
  X.Math.random=stream('start/'+i);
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
  if(pol.house){
    s.totalWins=1;r.houseRule=pol.house;
    if(X._houseRule(s).id!==pol.house)throw Error('Unknown house rule');
  }
  if(pol.house==='bone'){
    r.dice.fill('bone');r.diceStock=X._initDiceStock('bone');
    if(starter==='jade')r.fcards=[{id:X.FARK_STARTERS.amber.card,tier:1}];
  }
  if(pol.house==='collector')X._openingExtras(r,starter,stream('run/'+i+'/extras'));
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
      if(count>1)shop(r,st,pol);
      if(r.coins===1&&!last){last=true;inc(result,'lastHeart')}
      let idx=n.seatsPlayed.findIndex((v,j)=>!v&&j!==n.handicapSeat);
      if(idx<0||pol.curse&&!n.seatsPlayed[n.handicapSeat]&&r.points===0)idx=n.handicapSeat;
      if(!gate&&pol.scout){
        const other=n.roster.findIndex((p,j)=>!n.seatsPlayed[j]&&j!==n.handicapSeat&&
          X._patronTrick(p.fcards,p._visit?.rematchCard)?.upgrade);
        if(other>=0)idx=other;
      }
      const pat=gate?boss:n.roster[idx],seal=!gate&&idx===n.handicapSeat?n.sealTell:null;
      if(seal&&X._seatUpgrade){
        const stake=X._seatUpgrade(pat,true);
        if(stake?.curse)pat._cursePrize=stake;
      }
      const buy=gate?0:P.stake(pat,X.NIGHT_BUYINS[ti],r.gold,false);
      if(!gate){inc(st,'stakes',buy);if(!buy)inc(st,'noBuyIn')}
      if(!gate){
        if(pat._visit?.round)inc(st,'house');
        r.gold-=buy;P.sit(s,pat);n.seatsPlayed[idx]=true}
      // Replay from an independent copy, with the same turn and dice streams.
      // Restore the original state before the campaign plays its real match.
      if(gate&&b===1&&pol.probe){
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
        r.gold+=r._lastWinGold;draft(s,g,st,pol);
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
  enchanted:{enchants:general},trophies:{trophies:true},
  builder:{prefer:'amber',favorites:['transmute','bloom','steady_hand'],enchants:general,trophies:true,
    trophyList:['grogs_flask','gamblers_eye','frozen_die','double_down'],chooseDie:true,scout:true},
  dash:{prefer:'starstone',favorites:['falling_star','short_fuse','slow_cook'],enchants:['quicksilver','ward','snuff'],
    trophies:true,trophyList:['grogs_flask','second_wind','double_down'],push:true,threshold:800,left:1,chooseDie:true},
  guard:{prefer:'silver',favorites:['retort','pickpocket','vanguard_f'],enchants:['fog','snare','snuff','ward'],
    trophies:true,trophyList:['grogs_flask','loan'],threshold:350,left:3,chooseDie:true},
  pairBuilder:{prefer:'amber',mix:true,markLimit:2,favorites:['transmute','bloom','steady_hand'],enchants:general,trophies:true,
    trophyList:['grogs_flask','gamblers_eye','frozen_die','double_down'],chooseDie:true,scout:true},
  aim:{target:true},wager:{bet:'selective'},fold:{bet:'never'},readTable:{target:true,bet:'selective',push:true},
  pressLater:{threshold:800,left:1},sweeps:{push:true},
  bone:{house:'bone'},collector:{house:'collector'},rareOffers:{rare:true},
  generous:{house:'generous'},closing:{house:'closing'},vulture:{house:'vulture'},high:{house:'high'},deep:{house:'deep'},spend:{house:'spend'},
  flexible:{explore:1},roaming:{explore:2},keepDie:{keepDie:true},keepCard:{keepCard:true},
  ...Object.fromEntries(Object.keys(X.FARK_STARTERS).map(prefer=>['buy-'+prefer,{prefer}])),
  steady:{},chooseDie:{chooseDie:true},scout:{scout:true},loyal:{loyal:true},cautious:{threshold:300,left:3},push:{threshold:800,left:1,push:true},curse:{curse:true},
  noShop:{noShop:true},restock:{restock:true},noPrize:{noPrize:true},bare:{noShop:true,noPrize:true},noPurse:{noPurse:true},first:{first:true},passive:{act:false},single:{limit:1},noStars:{limit:0}};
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
module.exports={X,match,run,start,stream,steadyTarget,betNow,palmTarget};
