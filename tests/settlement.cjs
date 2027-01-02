'use strict';
const assert=require('node:assert/strict');
const Bank=require('../assets/fark/bank.js');
const Rescue=require('../assets/fark/rescues.js');
const Turns=require('../assets/fark/turns.js');
const defs={
  levy:{mechanic:'steal_pct',pct:.3},trap:{mechanic:'steal_low_bank',threshold:600},
  writ:{mechanic:'halve_big_bank',threshold:400},first:{mechanic:'double_first_bank'},
  seal:{mechanic:'halve_first_bank'},challenge:{mechanic:'challenge',threshold:600,penalty:600},
  badge:{mechanic:'flat_bonus',amount:250},gate:{mechanic:'steal_on_bust'},night:{type:'on_player_bust',mechanic:'gain_pts',amount:500},
  judge:{type:'on_player_bust',mechanic:'punish_busts',threshold:2,penalty:1500},
  drain:{mechanic:'periodic_drain',interval:2,amount:125},block:{mechanic:'limit_activations',interval:2}
};
const api={card:id=>({arch:'safeBanker'}),npc:id=>({effect:defs[id]}),regular:[],name:id=>id,
  cap:()=>1,rule:()=>false,power:c=>c.power,floor:500,bounty:(id,s,info)=>info.bankTotal>=+id};
const state=(extra={})=>({pPts:500,oPts:1600,target:5000,turnNum:3,oppTurnCount:3,
  pCards:[],oCards:[],pF:[],oF:[],npcCardState:{},...extra});
const input=(base,actor='p')=>({base,actor,rolls:2,first:1,keeps:[{vals:[1,5,5]}],free:3});
const fam=(id,power,x={})=>({id,power,state:x});
const flip=fam('double_or_nothing',.5,{armed:true});
const cook=fam('slow_cook',0,{acc:150});
const lift=fam('pickpocket',100);
const pay=(s,amt,a=api,side='p',roll=1)=>Bank.plan(s,input(amt,side),a,()=>roll);
const quoted=(s,amt,a=api)=>Bank.quote(s,input(amt),a);
// Last-table prizes are part of this bank only. A multiplier, a coin
// flip or a bonus drink cannot increase the amount the patron promised.
{
  const g=state({_dareBonus:600,_deathMultiplier:3});
  const preview=quoted(g,700);
  assert.equal(preview.amount,2700);
  assert.equal(preview.parts.find(p=>p.source==='tavern_dare').amount,600);
  assert.equal(pay(g,700).total,2700);
  assert.equal(pay(g,700,api,'o').total,700);
  assert.equal(pay(g,0).total,0);
  assert.equal(pay(g,700,{...api,dog:true}).total,4800);
  const side=state({_dareBonus:600,pF:[flip]});
  assert.equal(quoted(side,700).min,950);
  assert.equal(quoted(side,700).max,2000);
  assert.equal(pay(side,700,api,'p',0).net,2000);
  assert.equal(pay(side,700,api,'p',1).net,950);
  const refused=pay(g,200,{...api,rule:id=>id==='last_call'});
  assert.equal(refused.status,'refused');assert.equal(refused.net,0);
}
const reply={_finalAnswerUsed:true,pTurns:8,oTurns:8,turnCap:8};
assert(quoted(state(reply),1150).wouldWin);
assert(!quoted(state(reply),1100).wouldWin);
assert(!quoted(state({...reply,oTurns:7}),1150).wouldWin);
assert(!quoted(state({...reply,_extraTurn:1}),1150).wouldWin);
assert(!quoted(state({...reply,pF:[flip]}),1150).wouldWin);
assert(quoted(state({...reply,pF:[lift]}),1000).wouldWin); // pickpocket changes both banks
// Both seats can use the boss dice. Still Waters also silences both bonuses.
for(const side of ['p','o']){
  const prev=side==='p'?'_prevBankAmt':'_oPrevBankAmt';
  const dice=side==='p'?'matchDice':'matchOppDice';
  const g=state({[prev]:200,[dice]:['ambrose_weight','corvus_ledger_d']});
  const result=pay(g,300,api,side);
  assert.equal(result.total,800);assert.equal(result.patch[prev],800);
  assert.equal(side==='p'?result.gold:result.patch._oTithe,5);
  const hushed=pay(g,300,{...api,rule:id=>id==='still_waters'},side);
  assert.equal(hushed.total,300);assert.equal(hushed.gold,0);
  assert.equal(hushed.patch._oTithe,undefined);
}
// Comparing both sides of a wager must not arm the card or consume a charge.
for(const power of [.5,1/3,.25]){
  const bet={...fam('double_or_nothing',power),charges:1};
  const g=state({pF:[bet,lift,fam('reprisal',.25)],oF:[fam('retort',125)]});
  const original=structuredClone(g);
  const peek=Bank.wager(g,input(575),api,bet);
  assert.deepEqual(g,original);
  const live=structuredClone(g);live.pF[0].state.armed=true;
  live.pF[0].charges=0;
  assert.equal(peek.min,pay(live,575).net);
  assert.equal(peek.max,pay(live,575,api,'p',0).net);
  assert.deepEqual(peek,Bank.wager(live,input(575),api,live.pF[0]));
  assert.equal(Bank.wager({...g,_tabArmedVsPlayer:true},input(575),api,bet),null);
  assert.equal(Bank.wager(g,input(125),{...api,rule:id=>id==='last_call'},bet),null);
  assert.equal(Bank.wager(g,input(575),api,{...bet}),null);
  bet.charges=0;
  assert.equal(Bank.wager(g,input(575),api,bet),null);
}
const refused=state({pCards:['beggars_bowl','the_ledger'],pF:[flip,cook,lift],oCards:['levy']});
const rules={...api,dog:true,rule:id=>id==='last_call'};
const before=structuredClone(refused);
assert.equal(quoted(refused,100,rules).refused,true);
const denied=Bank.plan(refused,input(100),rules,()=>assert.fail('RNG on refusal'));
assert.deepEqual(denied.patch,{});assert.deepEqual(denied.changes,[]);assert.equal(denied.net,0);
assert.deepEqual(refused,before);
const held=pay(state({_tabArmedVsPlayer:true,pF:[cook,lift,flip]}),500,rules);
assert.equal(held.patch._tabHeldPlayer,500);assert.equal(held.net,0);assert.equal(held.changes.length,0);
assert.equal(held.consumedDog,false);
const stolen=pay(state({pF:[lift,flip],oCards:['trap'],_tabArmedVsPlayer:true}),500);
assert.equal(stolen.status,'stolen');assert.equal(stolen.patch.oPts,2100);assert.equal(stolen.patch.npcCardState.usedOnce.trap,1);
assert.equal(stolen.changes.length,0);assert.equal(stolen.patch._tabHeldPlayer,undefined);
const trapState=state({oCards:['trap']});
assert.equal(quoted(trapState,599).status,'stolen');
assert.equal(quoted(trapState,599).amount,0);
assert.equal(quoted(trapState,600).status,'banked');
assert.equal(quoted({...trapState,npcCardState:{usedOnce:{trap:1}}},599).status,'banked');
assert.equal(quoted(state({_tabArmedVsPlayer:true}),500).status,'held');
assert.equal(quoted(state({pF:[flip]}),500).status,null);
const intercepted=pay(state({pCards:['first','the_ledger','fortunes_wheel'],oCards:['trap']}),100);
assert.equal(intercepted.status,'stolen');
assert.equal(intercepted.patch._ledgerStack,undefined);
assert.equal(intercepted.patch._bankCount,undefined);
assert.equal(intercepted.patch.safeTurnStreak,undefined);
assert.equal(intercepted.patch.npcCardState.playerOnce,undefined);
assert.equal(intercepted.patch.npcCardState.usedOnce.trap,1);
const pyre=state({oCards:['the_pyre','the_ledger'],npcCardState:{npcActiveUses:{the_pyre:1}}});
const burnInput={...input(400,'o'),burn:'the_ledger'};
const paid=Bank.plan(pyre,burnInput,api,()=>1);
assert.equal(paid.total,900);assert.deepEqual(paid.patch.oCards,['the_pyre']);
assert.equal(paid.patch.npcCardState.npcActiveUses.the_pyre,0);
assert.equal(paid.patch._oLedgerTotal,undefined);
const rejected=Bank.plan(pyre,burnInput,{...rules,floor:1000},()=>1);
assert.equal(rejected.status,'refused');assert.deepEqual(rejected.patch,{});
assert.equal(pyre.npcCardState.npcActiveUses.the_pyre,1);
assert.equal(pyre.oCards.length,2);
const limited=pay(state({oPts:20,pF:[lift],oF:[fam('retort',90)]}),500);
assert.equal(limited.net,430);assert.equal(limited.patch.oPts,0);
const hit=pay(state({pPts:200,npcCardState:{challengeActive:true,challengeThreshold:600,challengePenalty:600},oCards:['challenge']}),100);
assert.equal(hit.patch.pPts,0);assert.equal(hit.net,-200);
assert.equal(pay(state({oCards:['writ'],pF:[fam('retort',125)]}),501).patch.oPts,1475);
assert.equal(pay(state({oCards:['writ'],pF:[{...fam('retort',125),broken:true}]}),501).patch.oPts,1600);
const jackpot=state({pF:[fam('falling_star',1500),flip],pCards:['opening_shot']});
assert.equal(pay(jackpot,725,api,'p',0).patch._fExtraTurn,true);
assert.equal(pay(jackpot,725).patch._fExtraTurn,undefined);
assert.equal(quoted(jackpot,725).min,400);assert.equal(quoted(jackpot,725).max,1600);
assert.equal(pay(state({pCards:['the_ledger','compound_interest']}),200).total,200);
assert.equal(pay(state({_handicap:'rising_stakes',_rsBankStreak:2}),400).total,800);
const bounty=state({_handicap:'bounty_board',_bounties:[{id:'400',reward:300},{id:'600',reward:200}]});
assert.equal(pay(bounty,400).total,700);assert.equal(bounty._bounties[0].claimed,undefined);
const stars=state({matchOppDice:['starstone','bone']});
assert.equal(pay(stars,100,api,'o').total,100);
assert.equal(Bank.plan(stars,{...input(100,'o'),keeps:[{dice:[{val:1}],ss:500}]},api,()=>1).total,600);
assert.equal(Bank.facts([{vals:[1,2,3]},{vals:[4,5,6]}]).fullStraight,false);
assert.equal(Bank.facts([{vals:[1]},{vals:[1]},{vals:[1]}]).triples,0);
assert.equal(Bank.facts([{vals:[1,1,1,5,5,5]}]).triples,2);
assert.equal(Bank.facts([{vals:[2,2,2,1,5],groups:[{kind:'kind',face:2,lanes:[0,1,2]}]}]).types.size,3);
assert.deepEqual(Rescue.halve([{pts:51},{pts:51}],51),{amounts:[25,26],pot:25,total:76});
for(const actor of ['p','o']){
  const s=state({[actor+'Cards']:['iron_stomach','martyr','brutus_grit','thick_skin','aegis']});
  const req={actor,amount:121,turn:3,capped:false,phase:'dead',brinksmen:3,special:[
    {id:'round',name:'Round',cap:1,mechanic:'bust_survive'},{id:'stitch',name:'Stitch',cap:1,mechanic:'bust_bank_half'}]};
  for(const id of ['brutus_grit','martyr','iron_stomach','iron_stomach','round']){
    const r=Rescue.choose(s,req);
    assert.equal(r.cid,id);Rescue.apply(s,r);
  }
  assert.equal(Rescue.choose(s,req),null);
  req.phase='bust';assert.equal(Rescue.choose(s,{...req,amount:0}),null);
  const thick=Rescue.choose(s,req);assert.equal(thick.points,120);Rescue.apply(s,thick);
  const stitch=Rescue.choose(s,req);assert.equal(stitch.points,60);Rescue.apply(s,stitch);
  assert.equal(Rescue.choose(s,req),null);
  const copy={};Turns.restore(copy,Turns.snapshot(s,'opponent'));
  assert.equal(copy[actor==='p'?'_isUsed':'_oIsUsed'],2);
  assert.equal(Rescue.choose(s,{...req,phase:'dead',turn:1,capped:true,amount:0}),null);
}
assert.equal(Rescue.blocked(['block'],1,api.npc),true);
assert.equal(Rescue.blocked(['block'],2,api.npc),false);
const cards='half_measure the_hearth thrifty_gambler beggars_bowl kings_ransom slow_burn fools_gold the_whetstone fortunes_wheel greedy_hands tab_at_bar last_orders stakes_rising the_ledger compound_interest the_estate honor_guard standard_bearer opening_shot prompt_hand the_harmony coin_jar mabels_ward corvus_book bakers_dozen brutus_grit the_heir aldrics_banner underdog chain_lightning the_collector closing_bell the_grudge hot_streak high_roller blood_tithe twin_flames first'.split(' ');
assert.equal(pay(state({pCards:['slow_burn'],safeTurnStreak:2}),100).total,600);
assert.equal(pay(state({pCards:['the_heir'],turnNum:5}),100).total,400);
assert.equal(pay(state({pCards:['tab_at_bar','the_ledger']}),100).total,400);
assert.equal(pay(state({oCards:['badge']}),100).patch.oPts,1850);
assert.equal(pay(state({pCards:['badge']}),100).total,100);
assert.equal(pay(state({pCards:['writ']}),500,api,'o').total,500);
assert.equal(pay(state({pCards:['writ'],_playerWritArmed:true}),500,api,'o').total,250);
assert.equal(pay(state({oCards:['thieves_luck']}),200).status,'banked');
assert.equal(pay(state({oCards:['thieves_luck']}),199).status,'stolen');
assert.equal(pay(state({pCards:['the_collector']}),300).total,300);
const receipt={dice:[2,2,2,1,5].map(val=>({val})),groups:[{kind:'kind',face:2,lanes:[0,1,2]}],singles:[1,5]};
assert.equal(Bank.plan(state({pCards:['the_collector']}),{...input(350),keeps:[receipt]},api,()=>0).total,750);
const uncapped=state({oCards:['gate','night','judge','rats_in_cellar','turncoat','bar_brawl'],pPts:2000});
const a=Rescue.consequences(uncapped,'p',50,api);
assert.equal(a.patch.oPts,2400);assert.equal(a.patch.pPts,1600);assert.equal(a.patch._oTurncoatArmed,true);
const b=Rescue.consequences({...uncapped,...a.patch},'p',500,api);
assert.equal(b.patch.oPts,3200);assert.equal(b.patch.pPts,0);assert.equal(b.patch.npcCardState.usedOnce.judge,1);
const recovered=Rescue.consequences(uncapped,'p',0,api);
assert.equal(recovered.patch.npcCardState.usedOnce.gate,undefined);
assert.equal(Rescue.choose(state({_wardArmed:true,_wardBoost:true}),{actor:'p',phase:'bust',amount:101,secondWind:true}).points,67);
assert.equal(Bank.facts([{vals:[1,2,3,4,5,6],groups:[{kind:'straight',lanes:[0,1,2,3,4,5]}],singles:[]}]).types.size,1);
for(const card of cards){
  const p=state({pCards:[card],pPts:1000,oPts:2200,turnNum:5,matchDice:['bone','silver']});
  const o=state({oCards:[card],oPts:1000,pPts:2200,oppTurnCount:5,matchOppDice:['bone','silver']});
  for(const base of [100,500,1000])assert.equal(pay(p,base).total,pay(o,base,api,'o').total,card);
}
for(const side of ['p','o']){
  const s=state({[side+'Cards']:['slow_burn','hot_streak']});
  const ready=side==='p'?'_hotStreakReady':'_oHotStreakReady';
  for(let i=1;i<=6;i++){
    s[ready]=false;
    const r=pay(s,100,api,side);
    assert.equal(r.total,i%3===0?600:100);
    Object.assign(s,r.patch);assert.equal(s[ready],i%2===0);
  }
}
for(let a=1;a<=6;a++)for(let b=1;b<=6;b++){
  const row=[{val:a},{val:b},{val:6,_frozen:true},{val:2,kept:true}];
  const edits=Bank.hotStreak(row,()=>0);
  assert.deepEqual(row.map(d=>d.val),[a,b,6,2]);
  for(const {die,val} of edits)die.val=val;
  assert.deepEqual(row.map(d=>d.val).slice(0,2).sort(),[1,5]);
  assert.deepEqual(row.map(d=>d.val).slice(2),[6,2]);
}
let cases=0;
for(const card of cards)for(const b of [1,50,100,250,399,400,499,500,501,600,750,1500,3500])
for(const attack of ['levy','writ','trap','seal','drain',null])for(const flag of [0,1,2,3]){
  const s=state({pCards:[card],oCards:attack?[attack]:[],pF:flag===0?[cook,lift]:flag===1?[flip,lift,fam('reprisal',.25)]:[],
    oF:[fam('retort',110)],npcCardState:{playerTurnCount:2},_tabArmedVsPlayer:flag===2});
  const snap=structuredClone(s),a=flag===3?rules:api,q=quoted(s,b,a);
  const outcomes=[pay(s,b,a),pay(s,b,a,'p',0)];
  assert.deepEqual(s,snap);assert.equal(q.min,Math.min(...outcomes.map(r=>r.net)));assert.equal(q.max,Math.max(...outcomes.map(r=>r.net)));
  for(const r of outcomes){
    assert.ok(Number.isSafeInteger(r.total)&&r.total>=0);
    if(r.status==='refused')continue;
    assert.ok(r.patch.pPts>=0&&r.patch.oPts>=0);
    assert.equal(r.net,r.patch.pPts-s.pPts);
    assert.equal(b+r.parts.filter(x=>!x.saved).reduce((n,x)=>n+x.amount,0),r.total);
    assert.equal((r.status==='banked'?r.total:0)+r.parts.filter(x=>x.saved).reduce((n,x)=>n+x.amount,0),r.net);
    assert.equal(q.status,q.exact?r.status:null);
    if(q.exact&&!q.held)assert.equal(q.amount,r.net);
    if(q.exact&&r.status==='banked'&&r.net>0){
      assert.equal(q.projection.player,r.patch.pPts);
      assert.equal(q.projection.rival,r.patch.oPts);
      assert.equal(q.projection.extraTurn,!!r.patch._fExtraTurn);
    }else assert.equal(q.projection,null);
  }
  cases++;
}
console.log({cases,pass:true});
