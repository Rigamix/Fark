'use strict';
const assert=require('node:assert/strict');
const {X,stream,start}=require('../tools/run-audit.cjs');
const random=stream('deals');
const s=start(5,'silver'),r=s.run;
X.set(s,null);
const original=JSON.stringify(X.TIERS),seen=new Map();
let rare=0;
for(let i=0;i<1000;i++){
  const previous=r.bossHands;
  r.bossHands=X._dealBossHands(previous,random);
  for(const [tier,t] of X.TIERS.entries()){
    r.tier=tier;
    const boss=X._bossFor(t,r),k=X._bossKey(boss);
    if(previous)assert.notEqual(r.bossHands[k],previous[k]);
    assert.deepEqual(boss,X._bossFor(t,JSON.parse(JSON.stringify(r))));
    assert.equal(boss.dice.length,6);
    assert(boss.dice.every(m=>X.DICE_STORE.some(d=>d.mat===m)));
    const marks=X.FarkRivals.deck(boss);
    if(k==='whisper')assert.equal(marks.filter(Boolean).length,1);
    marks.forEach((e,i)=>{if(e&&e.t!=='quicksilver')assert(X._iconFaces(boss.dice[i]).includes(e.face));});
    const cards=X._famInitOpp(boss);
    assert.equal(cards.length,tier<3?1:tier<6?2:3);
    for(const c of cards){
      const d=X.famDef(c.id);
      assert(X._famDraftable(d));
      if(k==='ambrose'&&c.id==='falling_star')assert.equal(d.p[c.tier-1],1500);
      if(d.kind==='active')assert(X.NPC_FAM_READY[d.id]);
      assert.notEqual(X.famRecipeStatus(d.id,boss).status,'missing');
    }
    if(!seen.has(k))seen.set(k,new Set());
    seen.get(k).add(JSON.stringify([boss.dice,cards]));
  }
  const deal=X._rareDeal(random);
  if(!deal)continue;
  rare++;
  assert(X.famDef(deal.id).epic);
  r.rareDeal=deal;
  const offer=[{lesson:true},{curse:true},{upgrade:true}];
  X._offerRare(r,offer);assert(r.rareDeal);
  offer[2]={};X._offerRare(r,offer);
  assert(offer[2].epic&&offer[0].lesson&&offer[1].curse);
  assert(!r.rareDeal);
}
assert(rare>200&&rare<300);
assert.equal(seen.size,8);
for(const [key,v] of seen)assert.equal(v.size,X.BOSS_HANDS[key].length);
assert.equal(original,JSON.stringify(X.TIERS));
// Save migration must not redeal the hand that the player saw.
const originalHands={mabel:2,corvus:1,brutus:1,whisper:1,ambrose:1};
for(const [i,t] of X.TIERS.entries()){
  const key=X._bossKey(t.boss);
  if(!Object.hasOwn(originalHands,key))continue;
  const old={...r,bossHands:originalHands,tier:i};
  delete old.bossDeal;
  const prior=X._bossFor(t,old),next=X._bossFor(t,{...old,bossDeal:2});
  assert.deepEqual(prior,X._bossFor(t,JSON.parse(JSON.stringify(old))));
  if(key==='ambrose')assert.equal(prior.bossHand[1].tier,3);
  else assert.notDeepEqual(next.dice,prior.dice);
}
for(const mat in X.FARK_STARTERS){
  for(const houseRule of ['collector','enchanted']){
    const {run}=start(0,mat);run.houseRule=houseRule;
    X._openingExtras(run,mat,random);
    assert(run.dice.includes(mat));
    if(houseRule==='collector'){
      assert.equal(new Set(run.dice).size,6);
      assert(Object.values(run.diceStock).every(n=>n>=0));
    }else{
      assert.equal(new Set(run.dieEnch.map(e=>e.t)).size,6);
      assert(run.dieEnch.some(e=>e.t==='quicksilver'&&e.face==null));
      run.dieEnch.forEach((e,i)=>{if(e.t!=='quicksilver')assert(X._iconFaces(run.dice[i]).includes(e.face));});
    }
  }
}
s.totalWins=1;r.houseRule='deep';X.set(s,null);
r.fcards=['retort','preserve','steady_hand'].map(id=>({id,tier:1}));
assert(X.famApplyPick({id:'last_chance',tier:1}).ok);
assert.equal(r.fcards.length,4);
assert(!X.famApplyPick({id:'pickpocket',tier:1}).ok);
assert(X.famApplyPick({id:'pickpocket',tier:1},3).ok);
r.houseRule='high';
for(const id of ['retort','reprisal','ill_omen','pickpocket'])assert(!X._famDraftable(X.famDef(id)));
for(const [i,t] of X.TIERS.entries()){
  r.tier=i;
  for(let j=0;j<X.BOSS_HANDS[X._bossKey(t.boss)].length;j++){
    r.bossHands[X._bossKey(t.boss)]=j;
    const boss=X._bossFor(t,r),hand=X._famInitOpp(boss);
    assert.equal(new Set(hand.map(c=>c.id)).size,boss.bossHand.length);
    for(const c of hand){
      const d=X.famDef(c.id);
      assert(X._famDraftable(d));
      if(d.kind==='active')assert(X.NPC_FAM_READY[d.id]);
      assert.notEqual(X.famRecipeStatus(d.id,boss).status,'missing');
    }
  }
}
r.houseRule='bone';assert.deepEqual(X._shopOfferMats(),[]);
assert.deepEqual(X.FarkRules.prizeSwaps(r,{dice:['amber']}),[]);
r.houseRule='spend';r.gold=140;assert.equal(X._bossPurse(r),140);
assert.equal(r.gold,0);r.gold=-5;X._bossPurse(r);assert.equal(r.gold,-5);
const api={npc:X.getNpcCard,card:X.getCard,power:c=>X.famDef(c.id).p?.[c.tier-1],cap:X._useCap,regular:[],name:id=>id,rule:()=>false,floor:500};
for(const side of ['p','o']){
  const other=side==='p'?'o':'p';
  const g={target:5000,turnNum:2,oppTurnCount:2,pPts:0,oPts:0,pF:[],oF:[],pCards:[],oCards:[],npcCardState:{},houseRule:{id:'vulture'}};
  assert.equal(X.FarkRescues.consequences(g,side,555,api).patch[other+'Pts'],277);
  assert.equal(X.FarkRescues.consequences(g,side,0,api).effects.length,0);
  g.houseRule={id:'high'};X._recordMatch(g);
  g.bestBank[side]=1000;
  g[side+'Pts']+=50;assert.equal(g[side+'Pts'],1000);
  const plan=base=>X.FarkBank.plan(g,{actor:side,base,rolls:1,first:1,keeps:[],free:3},api,()=>1);
  assert.equal(plan(600).net,0);
  assert.equal(plan(1500).net,500);
  assert.equal(plan(1500).patch[side+'Pts'],1500);
}
console.log([...seen.values()].reduce((n,v)=>n+v.size,0)+' boss hands, 1,000 runs, '+rare+' rare offers and house rule checks passed');
