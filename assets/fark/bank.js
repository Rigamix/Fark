/* One ordered settlement for the preview and both seats. All writes are
   staged. A refusal discards the entire draft, including charges and transfers.
   "total" belongs to the bank receipt. "net" includes changes to saved points. */
const FarkBank=(()=>{
'use strict';
const engine=typeof module!=='undefined'&&module.exports?require('./rules.js'):FarkRules;
// Ordered groups use the same rule interpreter as dice keeps. Eligibility and
// amounts are recomputed from the running pot after each card, on both seats.
function award(id,eligible,amount){
  const rule=Object.freeze({when:Object.freeze([Object.freeze({fact:'eligible',is:true})]),
    op:'add',amount:Object.freeze({fact:'award'}),reason:id});
  return Object.freeze({id,eligible,amount,recipe:Object.freeze({rules:Object.freeze([rule])})});
}
const always=()=>true;
const recipes=Object.freeze({
  opening:Object.freeze([
    award('half_measure',c=>c.used===3,400),
    award('the_hearth',c=>c.rolls<=2,200),
    award('thrifty_gambler',c=>c.total>=400&&c.total<=600,150)
  ]),
  safe:Object.freeze([
    award('kings_ransom',c=>c.own+c.total-c.opp>=3000,1000),
    award('slow_burn',c=>c.streak%3===0,500),
    award('fools_gold',c=>c.total>0&&c.total%500===0,300),
    award('the_whetstone',always,c=>250*Math.min(3,c.rolls||1))
  ]),
  small:Object.freeze([
    award('greedy_hands',c=>c.total<=250,c=>c.total),
    award('tab_at_bar',always,c=>150*c.safeBankers)
  ]),
  loadout:Object.freeze([
    award('honor_guard',always,c=>Math.min(300,50*c.materials.filter(m=>m!=='bone').length)),
    award('standard_bearer',always,c=>150*new Set(c.materials).size),
    award('opening_shot',always,c=>75*c.first),
    award('prompt_hand',c=>c.rolls===1,c=>Math.floor(c.total/2)),
    award('the_harmony',c=>c.arches>=3,250)
  ]),
  late:Object.freeze([
    award('brutus_grit',c=>c.total>=500,c=>Math.floor(c.total*15/100)),
    award('the_heir',c=>c.turn>3,c=>150*(c.turn-3))
  ]),
  combos:Object.freeze([
    award('underdog',c=>c.opp-c.own>=1000,200),
    award('chain_lightning',c=>c.chain>1,c=>50*(c.chain-1)),
    award('the_collector',c=>c.types.size>=3,400),
    award('closing_bell',c=>c.own+c.total>=c.target,c=>Math.floor(c.total/2))
  ]),
  large:Object.freeze([award('high_roller',c=>c.total>=600,400)]),
  pairs:Object.freeze([award('twin_flames',c=>c.triples>=2,750)])
});
function facts(keeps){
  const triples=new Set(),types=new Set();
  let used=0,stars=0,fullStraight=false;
  for(const k of keeps){
    const m=k.memory||k, vals=k.vals||(m.dice||[]).map(d=>d.val), counts={};
    used+=vals.length; stars+=k.ss||0;
    for(const v of vals)counts[v]=(counts[v]||0)+1;
    const singles=m.singles??(Object.keys(counts).length===6?[]:[1,5].filter(v=>counts[v]>0&&counts[v]<3));
    for(const face of singles)if(face===1||face===5)types.add('single'+face);
    if(m.groups?.length){
      for(const g of m.groups){
        if(g.kind==='kind'&&g.lanes.length>=3)triples.add(g.face);
        if(g.kind==='straight'){types.add('straight');if(g.lanes.length===6)fullStraight=true;}
      }
    }else{
      for(const [v,n] of Object.entries(counts)){
        if(n>=3)triples.add(+v);
      }
      if(Object.keys(counts).length===6){types.add('straight');fullStraight=true;}
    }
  }
  if(triples.size)types.add('triple');
  return {used,stars,types,triples:triples.size,fullStraight};
}
// A held or refused score is a blank turn. A paid bank is judged after
// multipliers and before any saved-score transfer can decide the match.
function omenTerms([under,risk]){
  return {under,bust:under*2,risk};
}
function omen(s,actor,banked,api,available=s[actor+'Pts'],busted=false){
  const key=actor==='p'?'_oIllOmen':'_famIllOmen',card=s[key];
  if(!card)return null;
  const mode=card.mode==='bust'?'bust':'under';
  const terms=omenTerms(api.power({id:'ill_omen',tier:card.tier||1}));
  const hit=mode==='bust'?busted:banked<500;
  return {key,mode,hit,amount:hit?Math.min(terms[mode],Math.max(0,available)):terms.risk};
}
function plan(s,input,api,draw){
  const {actor,base,rolls,keeps,first}=input, p=actor==='p', other=p?'o':'p';
  const seat=(a,b)=>p?a:b, mine=actor+'Pts', theirs=other+'Pts';
  const cards=(s[actor+'Cards']||[]).slice(),rival=s[other+'Cards']||[];
  const family=(side)=>(s[side+'F']||[]).filter(c=>c&&!c.broken);
  const has=id=>cards.includes(id), sy=id=>s.activeSynergies?.includes(id);
  const n=s.npcCardState||{}, ns={...n,usedOnce:{...n.usedOnce},playerOnce:{...n.playerOnce}};
  const once=seat(ns.playerOnce,ns.usedOnce),against=seat(ns.usedOnce,ns.playerOnce);
  const active={...s.activeCardState},patch={npcCardState:ns};
  const read=k=>patch[k]??s[k]??0, inc=(a,b)=>{const k=seat(a,b);return patch[k]=read(k)+1;};
  const data=facts(keeps),hot=!!s[seat('_lastHotDice','_oLastHotDice')];
  const arch=id=>api.card(id)?.arch, count=(ids,a)=>ids.filter(id=>arch(id)===a).length;
  const materials=seat(s.matchDice,s.matchOppDice)||[];
  const cues=[],parts=[],changes=[],flips=[];
  let total=base,consumedDog=false,gold=0,stolen=false,note='',uncertain=false;
  let own=s[mine],opp=s[theirs];
  const part=(id,amount,side=actor,saved=false)=>{
    if(!amount)return;
    parts.push({source:id,name:api.name(id),amount,side,saved});
  };
  const add=(id,amount,side)=>{
    const prev=total;total=Math.max(0,total+amount);part(id,total-prev,side);
  };
  const saved=(id,delta,side=other)=>{
    const prev=own;own=delta<0?own-Math.min(-delta,Math.max(0,own)):own+delta;part(id,own-prev,side,true);
  };
  const retort=side=>{
    for(const c of family(side))if(c.id==='retort'){
      if(side===actor){const loss=Math.min(Math.max(0,opp),api.power(c));opp-=loss;if(loss)cues.push({id:c.id,side,label:'−'+loss});}
      else saved(c.id,-api.power(c),side);
    }
  };
  const cut=(id,amount,take=false)=>{
    const loss=Math.min(total,amount);
    if(loss>0){add(id,-loss,other);if(take)opp+=loss;retort(actor);}
  };
  function result(status){
    const refused=status==='refused',held=status==='held',credit=status==='banked';
    if(s.houseRule?.id==='high'){
      own=credit?Math.max(s[mine],total):s[mine];
      opp=s[theirs];
      if(credit&&own===s[mine])note='Best bank stays '+own;
    }
    const net=own-s[mine];
    if(refused){
      const toll=plan(s,{...input,base:0},api,draw);
      return {...toll,status,note};
    }
    // An interception can spend the attack and change saved scores. It
    // cannot grow the owner's ledger, claim a bounty or burn a card.
    if(base>0&&!credit&&!held){
      const spent=seat('usedOnce','playerOnce');
      const paid={...n,[spent]:against};
      if(ns.challengeActive!==n.challengeActive)paid.challengeActive=ns.challengeActive;
      const effects={npcCardState:paid,[mine]:own,[theirs]:opp};
      for(const key of ['_playerWritArmed','_silverTongueUsed','_badRepUsed']){
        if(key in patch)effects[key]=patch[key];
      }
      return {actor,status,total,net,patch:effects,parts,changes,cues:cues.filter(c=>c.id==='retort'),
        flips,note,consumedDog,gold,uncertain};
    }
    patch[mine]=own;patch[theirs]=opp;
    if(credit||held){
      ns[seat('firstBankDone','oppFirstBankDone')]=true;
      const stack=seat('_oGrudgeStack','_grudgeStack');
      if(rival.includes('the_grudge'))patch[stack]=Math.min(750,read(stack)+150);
    }
    return {actor,status,total,net,patch,parts,changes,cues,flips,note,consumedDog,gold,uncertain};
  }
  function drain(){
    const turn=seat(n.playerTurnCount,n.oppTurnCount);
    for(const id of rival){
      const e=api.npc(id)?.effect;
      if(e?.mechanic==='periodic_drain'&&turn>0&&turn%e.interval===0&&own>0){
        saved(id,-e.amount);retort(actor);
      }
    }
  }
  if(!(base>0)){drain();const r=result('empty');if(!parts.length)r.patch={};return r;}
  // Owner cards in scoring order. Conditions see earlier modifications.
  const ctx={...data,rolls,first:first||0,own,opp,materials,turn:p?s.turnNum:s.oppTurnCount,
    target:s.target,chain:s[seat('_chainCount','_oTurnRollScored')]||0,
    get total(){return total;},get safeBankers(){return count(cards,'safeBanker');},
    get arches(){return new Set(cards.map(arch).filter(Boolean)).size;}};
  function run(group){
    for(const {id,eligible,amount,recipe} of group){
      if(!has(id))continue;
      const ok=eligible(ctx);
      const award=ok?(typeof amount==='function'?amount(ctx):amount):0;
      const op=engine.plan(recipe,{mine:true,source:id,facts:{eligible:ok,award}});
      add(id,op.add);
    }
  }
  if(!p&&input.burn&&input.burn!=='the_pyre'&&has(input.burn)&&has('the_pyre')&&ns.npcActiveUses?.the_pyre>0){
    cards.splice(cards.indexOf(input.burn),1);
    patch.oCards=cards;
    ns.npcActiveUses={...ns.npcActiveUses,the_pyre:ns.npcActiveUses.the_pyre-1};
    add('the_pyre',500);
  }
  run(recipes.opening);
  const bowl=seat('_beggarsBowlUsed','_oBeggarsUsed');
  if(has('beggars_bowl')&&!s[bowl]){patch[bowl]=true;add('beggars_bowl',300);}
  const streak=ctx.streak=inc('safeTurnStreak','_oSafeBankStreak');
  run(recipes.safe);
  if(has('rusty_spur')&&p){patch.spurActive=Math.min(3,(Number(s.spurActive)||0)+1);cues.push({id:'rusty_spur',side:actor,label:'SPUR +1'});}
  if(has('fortunes_wheel')&&inc('_bankCount','_oFortuneCount')%3===0)add('fortunes_wheel',total);
  if(p&&active.ledgerActive){add('corvus_ledger',total);active.ledgerActive=false;}
  run(recipes.small);
  if(has('last_orders')&&count(cards,'safeBanker')>=3&&inc('_loBankCount','_oLoBankCount')%3===0)add('last_orders',total);
  if(has('stakes_rising')&&total>=500)patch[seat('_stakesRisingNext','_oStakesRisingNext')]=true;
  if(has('the_ledger')){
    const k=seat('_ledgerStack','_oLedgerTotal');add('the_ledger',read(k));patch[k]=read(k)+75;
  }
  if(has('compound_interest')){
    const k=seat('_ciMult','_oCompoundMult'), offset=p?0:1;
    const pct=Math.round(((s[k]||offset)-offset)*100);
    add('compound_interest',Math.floor(total*pct/100));patch[k]=offset+Math.min(50,pct+5)/100;
  }
  if(has('the_estate'))add('the_estate',50+100*inc('_estateBanks','_estateOppBanks'));
  run(recipes.loadout);
  if(has('coin_jar')){
    const k=inc('_coinJarBanks','_oCoinJarBanks');if(k%3===0)add('coin_jar',200*(k/3));
  }
  if(has('mabels_ward'))add('mabels_ward',inc('_wardBanks','_oWardCount')%3===0?600:200);
  for(const id of cards){
    const e=api.npc(id)?.effect;if(!e)continue;
    if(e.mechanic==='double_first_bank'&&(once[id]||0)<api.cap(id)){
      once[id]=(once[id]||0)+1;add(id,total);
    }

    if(e.mechanic==='gain_when_ahead'&&own+total>opp)add(id,e.amount||500);
  }
  if(has('corvus_book')){
    const k=seat('_cbInterest','_oCorvusInterest');add('corvus_book',read(k));patch[k]=read(k)+(total>=1000?150:75);
  }
  if(has('bakers_dozen')&&inc('_bdBanks','_oBakersCount')===13)add('bakers_dozen',1300);
  run(recipes.late);
  if(has('ambrose_chalice')){
    const a=(p?api.regular:cards).slice(0,3).map(arch);
    if(a.length===3&&a[0]&&new Set(a).size===1)add('ambrose_chalice',250);
  }
  if(has('aldrics_banner')){
    const k=seat('_abTypes','_oAbTypes'),types=patch[k]={...s[k]};
    for(const t of ['triple','straight'])if(data.types.has(t))types[t]=true;
    if(hot)types.hotdice=true;
    add('aldrics_banner',Object.keys(types).length*150);
  }
  run(recipes.combos);
  if(has('the_grudge')){const k=seat('_grudgeStack','_oGrudgeStack');add('the_grudge',read(k));patch[k]=0;}
  if(has('hot_streak')&&streak%2===0)patch[seat('_hotStreakReady','_oHotStreakReady')]=true;
  run(recipes.large);
  if(has('blood_tithe'))add('blood_tithe',has('the_alchemist')&&s._alchemistActive?-100:-50);
  run(recipes.pairs);
  if(p?active.allInActive:s._oAllInArmed){
    if(p)active.allInActive=false;else patch._oAllInArmed=false;
    add('all_in',total-(own+total*2<s.target?500:0));
  }
  if(p){
    if(active.pyreBonus>0){add('the_pyre',active.pyreBonus);active.pyreBonus=0;}
    if(s.activeCardState)patch.activeCardState=active;
    if(sy('tin_trio'))add('tin_trio',100);
    if(sy('slow_hand')&&!s._slowHandUsedThisTurn){patch._slowHandUsedThisTurn=true;add('slow_hand',200);}
    if(sy('mixed_metals')&&input.free<=2)add('mixed_metals',150);
  }

  if(api.rule('last_call',actor)&&total<api.floor){note='Full Plate needs '+api.floor;return result('refused');}
  // Interception operates on the draft. No hit or retaliation for a zero loss.
  for(const id of rival){
    if(!total)break;
    const e=api.npc(id)?.effect;if(!e)continue;
    const used=against[id]||0, available=used<api.cap(id);
    switch(e.mechanic){
      case 'steal_pct':
        if(e.type!=='twice'||available){
          if(e.type==='twice')against[id]=used+1;
          cut(id,Math.ceil(total*e.pct),true);
        }
        break;
      case 'halve_first_bank':
        if(!ns[seat('firstBankDone','oppFirstBankDone')])cut(id,Math.floor(total/2));
        break;
      case 'halve_big_bank':
        if(p&&available&&total>=(e.threshold||500)){against[id]=used+1;cut(id,Math.floor(total/2));}
        break;
      case 'steal_low_bank':
        if(available&&total<e.threshold){against[id]=used+1;cut(id,total,true);stolen=true;note='Taken by '+api.name(id);}
        break;
      case 'challenge':{
        if(p?!ns.challengeActive:!(available&&s.oppTurnCount>=2&&own>=e.threshold&&draw()<.4))break;
        if(p)ns.challengeActive=false;else against[id]=used+1;
        if(total<(p?ns.challengeThreshold:e.threshold)){
          const penalty=p?ns.challengePenalty:e.penalty,fromBank=Math.min(total,penalty);
          cut(id,fromBank);saved(id,fromBank-penalty);
        }
        break;
      }
    }
  }
  drain();
  if(total&&s._handicap==='rising_stakes'){
    const mult=1+(inc('_rsBankStreak','_rsOppStreak')-1)*.5;
    patch[seat('_rsMultiplier','_rsOppMultiplier')]=mult;
    add('rising_stakes',Math.floor(total*mult)-total);
  }
  if(total&&p&&s._handicap==='bounty_board'&&s._bounties){
    patch._bountyBankStreak=read('_bountyBankStreak')+1;
    const info={bankTotal:total,diceUsed:data.used,hotDice:hot,tripleCount:data.triples,fullStraight:data.fullStraight};
    const snapshot={...s,...patch,pPts:own,oPts:opp};
    patch._bounties=s._bounties.map(b=>{
      if(b.claimed||!api.bounty(b.id,snapshot,info))return b;
      add('bounty_board',b.reward);return {...b,claimed:true};
    });
    patch._bountyBustLastTurn=false;
  }
  if(rival.includes('cowards_bell'))cut('cowards_bell',Math.ceil(total*.1));
  if(!p){
    if(s._playerWritArmed&&total>=400){patch._playerWritArmed=false;cut('corvus_writ',Math.floor(total/2));}
    if(total&&!s._silverTongueUsed&&sy('silver_set')){patch._silverTongueUsed=true;cut('silver_set',Math.ceil(total/2));}
    if(s.rung?._shortPour)cut('short_pour',Math.ceil(total*(s._fenceActive ? .25 : .20)));
    if(total&&rival.includes('bad_reputation')&&!s._badRepUsed&&count(rival,'saboteur')>=3){
      patch._badRepUsed=true;cut('bad_reputation',Math.floor(total/2));
    }
  }
  if(rival.includes('taxing_breath')&&total>=400)cut('taxing_breath',400,true);
  if(total){
    if(has('the_underdog')&&opp-own>=1000)add('the_underdog',200);
    const turncoat=seat('_turncoatArmed','_oTurncoatArmed');
    if(has('turncoat')&&s[turncoat]){add('turncoat',250);patch[turncoat]=false;}
    add('starstone',data.stars);
    if(api.rule('steeped',actor))add('steeped',p?s._tellState?.bonus||0:Math.max(0,rolls-1)*100);
    const floor=p?s._tellState?.lastNpcBank:s._lastBankAmount;
    if(api.rule('reckoning',actor)&&total<floor){note='Reckoning needs '+floor;return result('refused');}

  }
  if(!total)return result(stolen?'stolen':'empty');
  const tab=seat('_tabArmedVsPlayer','_tabArmedVsOpp');
  if(s[tab]){
    const k=seat('_tabHeldPlayer','_tabHeldOpp');
    patch[tab]=false;patch[k]=read(k)+total;note='Held until next turn';return result('held');
  }
  if(rival.includes('thieves_luck')&&total<200){
    cut('thieves_luck',total,true);note='Taken by Thieves’ Luck';return result('stolen');
  }
  // Only credited banks get payout hooks. Family card identity stays intact.
  const list=family(actor);
  for(const c of list)if(c.id==='slow_cook'&&c.state?.acc>0){
    add(c.id,c.state.acc);changes.push({card:c,state:{acc:0}});
  }
  const multiplier=p?s._deathMultiplier:s._oDeathMultiplier;
  if(multiplier>1)add('dead_mans_wager',total*(multiplier-1));
  const previous=seat('_prevBankAmt','_oPrevBankAmt');
  const powers=!api.rule('still_waters',actor);
  if(powers&&materials.includes('ambrose_weight')&&s[previous]>0&&total>s[previous])add('ambrose_weight',500);
  if(p){
    patch._famBankCount=read('_famBankCount')+1;
    if(patch._famBankCount===1&&api.dog){add('hair_of_the_dog',total);consumedDog=true;}
    if(powers&&materials.includes('corvus_ledger_d'))gold=5;
  }else if(powers&&materials.includes('corvus_ledger_d'))patch._oTithe=read('_oTithe')+5;
  const pot=total;
  for(const id of rival){
    const e=api.npc(id)?.effect;
    if(e?.mechanic==='flat_bonus'&&e.amount>0){
      opp+=e.amount;cues.push({id,side:other,label:'+'+e.amount});
    }
  }
  own+=pot;
  for(const c of list)if(c.id==='double_or_nothing'&&c.state?.armed){
    uncertain=true;const won=draw()<.5;
    const delta=won?pot:-Math.min(total,Math.round(pot*api.power(c)));
    changes.push({card:c,state:{armed:false}});own+=delta;add(c.id,delta);
    flips.push({owner:actor,won,base:pot,delta,total,tier:c.tier||1});
  }
  // A last-table dare pays its promised flat amount, even with multipliers.
  if(p&&s._dareBonus>0&&total>0){
    own+=s._dareBonus;
    add('tavern_dare',s._dareBonus);
  }
  for(const c of list){
    const power=api.power(c);
    if(c.id==='falling_star'&&total>=power){
      const key=seat('_fExtraTurn','_oExtraTurn');
      if(!read(key)){
        patch[key]=true;if(p)patch._featStarChain=read('_featStarChain')+1;
        cues.push({id:c.id,side:actor,label:'ANOTHER TURN'});
      }
    }
    const take=Math.min(Math.max(0,opp),c.id==='pickpocket'?power:0);
    if(take>0){opp-=take;saved(c.id,take,actor);retort(other);}
  }
  const prediction=omen(s,actor,total,api,own);
  if(prediction){
    const {key,amount,hit}=prediction;
    patch[key]=null;
    if(hit){
      saved('ill_omen',-amount);opp+=amount;
      if(amount){
        if(!p)patch._featOmenTrue=true;
        retort(actor);
      }
    }else saved('ill_omen',amount);
  }
  patch[previous]=total;
  if(p){
    patch._famMinBank=patch._famBankCount===1?total:Math.min(s._famMinBank??total,total);
  }
  const paid=result('banked');
  if(prediction)paid.omen=prediction;
  return paid;
}
// Read an unplayed coin from a copy. Let the same two settlement plans
// apply rounding, rival effects and any post-flip transfers.
function wager(s,input,api,card){
  if(input.actor!=='p'||!card||card.id!=='double_or_nothing'||card.broken||
    !s.pF?.includes(card)||(!card.state?.armed&&!(card.charges>0)))return null;
  const pF=s.pF.map(c=>c===card?{...c,state:{...c.state,armed:true}}:c);
  const q=quote({...s,pF},input,api);
  return q.exact||q.held||q.refused?null:q;
}
function quote(s,input,api){
  // Both extrema use fixed draws. Inspecting the button never advances gameplay RNG.
  const lo=plan(s,input,api,()=>1), hi=lo.uncertain?plan(s,input,api,()=>0):lo;
  const held=lo.status==='held', exact=!lo.uncertain;
  const min=Math.min(lo.net,hi.net),max=Math.max(lo.net,hi.net);
  const bankTotal=lo.flips[0]?.base??lo.total;
  // A preview can only draw a definite payment. Keep both scores from
  // the same plan (a rival can gain or lose points when you bank).
  const projection=exact&&lo.status==='banked'&&lo.net>0?
    {player:lo.patch.pPts,rival:lo.patch.oPts,extraTurn:!!(lo.patch._fExtraTurn||s._fExtraTurn||s._extraTurn>0)}:null;
  // On the one reply after the clock expires, a lead is enough. A tie
  // still means overtime. An extra turn postpones that comparison.
  const finalLead=projection&&!projection.extraTurn&&s._finalAnswerUsed&&s.turnCap>0&&
    s.pTurns>=s.turnCap&&s.oTurns>=s.turnCap&&projection.player>projection.rival&&
    projection.player<s.target&&projection.rival<s.target&&!(s._sacPot>0);
  return {projection,amount:held?lo.total:exact?lo.net:bankTotal,net:exact?lo.net:null,min,max,held,heldAmount:held?lo.total:0,
    bankTotal,exact,omen:exact?lo.omen:null,status:exact?lo.status:null,blocked:false,refused:lo.status==='refused',note:exact?lo.note:'Double or Nothing',
    wouldWin:!!finalLead||lo.status==='banked'&&s.pPts+min-(s._sacPot||0)>=s.target,
    parts:exact?lo.parts:lo.parts.slice(0,lo.parts.findIndex(x=>x.source==='double_or_nothing'))};
}
// Keep any natural pair. Reserve a scoring face before replacing a
// duplicate, and never turn over a die that's locked or already kept.
function hotStreak(row,draw){
  const free=row.filter(d=>!d.kept&&!d.committed);
  const missing=[1,5].filter(v=>!free.some(d=>d.val===v));
  const reserved=new Set([1,5].map(v=>free.find(d=>d.val===v&&d._frozen)||free.find(d=>d.val===v)));
  const available=free.filter(d=>!reserved.has(d)&&!d._frozen),changes=[];
  for(const val of missing){
    if(!available.length)break;
    const plain=available.filter(d=>d.val!==1&&d.val!==5);
    const pool=plain.length?plain:available;
    const die=pool[Math.floor(draw()*pool.length)];
    changes.push({die,val});available.splice(available.indexOf(die),1);
  }
  return changes;
}
return Object.freeze({plan,quote,wager,omen,omenTerms,facts,recipes,hotStreak});
})();
if(typeof module!=='undefined')module.exports=FarkBank;
