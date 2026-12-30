'use strict';
// Use the shipped card parameters, hands and bank planner, not synthetic card names.
const assert=require('node:assert/strict');
const X=require('../tools/run-rules.cjs')(),run=X._freshRun();
X.set({run},{});
let seed=75;X.Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
const live=X.FAM_CARDS.filter(c=>X.FAM_LIVE[c.id]);
let ranks=0;
for(const d of live){
  for(let tier=1;tier<=X.famMaxTier(d);tier++){
    ranks++;run.fcards=[{id:d.id,tier}];
    const [c]=X._famInit();
    assert.equal(c.tier,tier);
    assert.equal(c.charges,d.charges?.[tier-1]||0);
    assert.doesNotMatch(X.famRuleText(d,tier)||'undefined',/undefined|NaN/);
    if(d.charges)assert(c.charges>0);
  }
}
assert.equal(ranks,100);
const dealt=new Set();
for(const [tier,{boss}] of X.TIERS.entries()){
  run.tier=tier;
  for(let i=0;i<100;i++){
    const cards=X._famInitOpp(boss);
    assert(cards.length,boss.name);
    for(const c of cards){
      const d=X.famDef(c.id);
      if(d.kind==='active')assert(X.NPC_FAM_READY[c.id],c.id);
      if(d.needs)assert(d.needs.every(m=>boss.dice.includes(m)),c.id);
    }
    for(const id of X.generateOppCards(boss)){
      assert(X.getNpcCard(id)?.effect,id);dealt.add(id);
    }
  }
}
for(const r of X.RUNGS)for(const id of r.cardPool)assert(dealt.has(id),id);
for(let i=0;i<800;i++){
  run.tier=i%8;
  const pat=X.generatePatron(run.tier);X._fitPatronHand(pat);
  assert(pat.fcards.length);
  for(const c of pat.fcards){
    const d=X.famDef(c.id);
    assert(c.tier<=X.famMaxTier(d),c.id);
    assert.notEqual(X.famRecipeStatus(c.id,pat).status,'missing',c.id);
    if(d.kind==='active')assert(X.NPC_FAM_READY[c.id],c.id);
  }
}
const api={npc:X.getNpcCard,card:X.getCard,power:c=>X.famDef(c.id).p?.[c.tier-1],cap:X._useCap,regular:[],name:id=>id,rule:()=>false,floor:500};
const state=(extra={})=>({pPts:2000,oPts:3400,target:9000,turnNum:3,oppTurnCount:3,pCards:[],oCards:[],pF:[],oF:[],npcCardState:{},...extra});
const bank=(extra,base=1000,actor='p',coin=1,opts={})=>X.FarkBank.plan(state(extra),{base,actor,rolls:3,first:1,keeps:[{vals:[1,5,5]}],free:3},{...api,...opts},()=>coin);
for(const tier of [1,2,3]){
  const fam=(id,state={})=>({id,tier,state});
  for(const side of ['p','o']){
    const other=side==='p'?'o':'p';
    const pay=(c,amt=1000,coin=1,extra={})=>bank({[side+'Pts']:2000,[other+'Pts']:3400,[side+'F']:[c],...extra},amt,side,coin);
    const flip=fam('double_or_nothing',{armed:true});
    assert.equal(pay(flip,1200,0).net,2400);
    assert.equal(pay(flip,1200).net,[600,600,900][tier-1]);
    assert.equal(pay(fam('slow_cook',{acc:150}),400).net,550);
    const pick=fam('pickpocket'),take=[50,75,100][tier-1];
    const stolen=pay(pick);
    assert.equal(stolen.net,1000+take,'pickpocket');
    assert.equal(stolen.patch[other+'Pts'],3400-take);
    assert.equal(pay(pick,1000,1,{[other+'F']:[fam('retort')]}).net,1000+take-[400,550,700][tier-1]);
    const reprisal=fam('reprisal');
    assert.equal(pay(reprisal).net,1000,'Reprisal no longer takes points from the rival when banking');
    assert.equal(pay(reprisal).patch[other+'Pts'],3400);
    const star=fam('falling_star'),threshold=[1500,1300,1150][tier-1],key=side==='p'?'_fExtraTurn':'_oExtraTurn';
    assert.equal(pay(star,threshold).patch[key],true);
    assert(!pay(star,threshold-1).patch[key]);
  }
}
for(const [points,stake] of [[0,0],[1,0],[2,1],[2001,1000],[11000,5500]])
  assert.equal(X.FarkRules.reprisalStake(points),stake);
// Ill Omen is a bet on the actual bank, after the toss and before the
// victory check. Quoting a bank cannot settle the bet or count a Retort.
for(const actor of ['p','o']){
  const key=actor==='p'?'_oIllOmen':'_famIllOmen',rival=actor==='p'?'o':'p';
  const bet={[key]:{tier:1},pPts:1000,oPts:1000};
  for(const amount of [50,499,500,1500]){
    const result=bank(bet,amount,actor);
    const hits=amount<500;
    assert.equal(result.omen.hit,hits);
    assert.equal(result.net,amount+(hits?-600:150));
    assert.equal(result.patch[rival+'Pts'],hits?1600:1000);
    assert.equal(result.patch[key],null);
    assert.deepEqual(bet[key],{tier:1});
  }
  for(const tier of [1,2,3]){
    const bustBet={...bet,[key]:{tier,mode:'bust'},[actor+'Pts']:5000};
    const under=bank(bustBet,50,actor);
    assert.equal(under.omen.hit,false);
    assert.equal(under.net,200);
    assert.equal(under.patch[key],null);
    const busted=X.FarkBank.omen(bustBet,actor,0,api,5000,true);
    assert.equal(busted.hit,true);
    assert.equal(busted.amount,[1200,1800,2400][tier-1]);
    assert.equal(X.FarkBank.omen(bustBet,actor,0,api,725,true).amount,725);
    assert.deepEqual(X.FarkBank.omen(bustBet,actor,0,api,5000,false),{key,mode:'bust',hit:false,amount:150});
  }
  const c=id=>({id,tier:1,state:{armed:true}});
  const answer=bank({...bet,[actor+'F']:[c('retort')]},400,actor);
  assert.equal(answer.patch[rival+'Pts'],1200);
  const flip={...bet,[actor+'F']:[c('double_or_nothing')]};
  assert.equal(bank(flip,400,actor,0).net,950);
  assert.equal(bank(flip,400,actor,1).net,-400);
  const little=bank({...bet,[actor+'Pts']:0},50,actor);
  assert.equal(little.net,0);
  assert.equal(little.patch[rival+'Pts'],1050);
  for(const multiplier of [2,3]){
    const boosted={...bet,[actor==='p'?'_deathMultiplier':'_oDeathMultiplier']:multiplier};
    assert.equal(bank(boosted,250,actor).net,250*multiplier+150);
    assert.equal(bank(boosted,250,rival).net,bank(bet,250,rival).net);
  }
}
const dice=[{lane:0},{lane:1}];
for(const tier of [1,2,3]){
  const faces=X.FarkRules.wagerFaces(tier);
  assert.deepEqual([...faces].sort(),[0,0,0,2,tier===3?3:2,3]);
  assert.equal(faces.reduce((n,v)=>n+v,0),tier===3?8:7);
  for(let i=0;i<6;i++){
    let draws=0;
    const out=require('../assets/fark/rivals.js').execute({card:{id:'dead_mans_wager',tier},dice:[]},{face:()=>{draws++;return i/6;}});
    assert.equal(draws,1);assert.equal(out.face,i+1);assert.equal(out.multiplier,faces[i]);
  }
}
for(const d of live)for(let tier=2;tier<=X.famMaxTier(d);tier++){
  assert.ok(X.famUpgradeLabel(d,tier),d.id+' missing tier '+tier);
  assert.notEqual(X.famRuleText(d,tier)+' '+X.famUseLabel(d,tier),X.famRuleText(d,tier-1)+' '+X.famUseLabel(d,tier-1),d.id);
}
for(let t=1;t<=3;t++)for(const first of [0,.9])for(const second of [0,.9]){
  const tape=[first,second],draw=()=>tape.shift();
  const out=X.FarkRules.luckyDip(t,...dice,draw,()=>3);
  assert.equal(out[0][0],dice[first===0?1:0]);
  assert.notEqual(out[0][0],out[1][0]);
  assert.deepEqual(out.map(x=>x[1]),[t===1?5:1,t<3?3:second===0?1:5]);
  assert(out.every(pair=>pair.length===2));
}
assert.equal(bank({},500,'p',1,{dog:true}).net,1000);
assert.equal(bank({_famBankCount:1},500,'p',1,{dog:true}).net,500);
const vs=(id,amount=1000,ns={})=>bank({oCards:[id],npcCardState:ns},amount);
for(const [id,n] of Object.entries({the_skim:300,the_oath_npc:200,the_quiet_decree:250})){
  const r=vs(id);assert.equal(r.net,1000-n,id);assert.equal(r.patch.oPts,3400+n,id);
}
assert.equal(vs('the_quiet_decree',1000,{usedOnce:{the_quiet_decree:2}}).net,1000);
assert.equal(vs('old_partners_badge').patch.oPts,3650);
assert.equal(vs('fine_print').net,500);
assert.equal(vs('fine_print',1000,{firstBankDone:true}).net,1000);
assert.equal(vs('corvus_writ',399).net,399);
assert.equal(vs('corvus_writ',400).net,200);
assert.equal(vs('the_lords_seal',599).patch.oPts,3999);
assert.equal(vs('the_lords_seal',600).net,600);
assert.equal(vs('interest_due',1000,{playerTurnCount:2}).net,850);
assert.equal(vs('interest_due',1000,{playerTurnCount:3}).net,1000);
for(const id of ['steady_hands','the_verdict_npc']){
  const {threshold,penalty}=X.getNpcCard(id).effect;
  const ns={challengeActive:true,challengePenalty:penalty,challengeThreshold:threshold};
  assert.equal(vs(id,threshold-1,ns).net,threshold-1-penalty);
  assert.equal(vs(id,threshold,ns).net,threshold);
}
assert.equal(bank({oCards:['measure_twice']},500,'o').net,1000);
assert.equal(bank({oCards:['the_audit']},500,'o').net,1000);
const R=X.FarkRescues;
for(const [id,phase,points] of [['one_more_round','dead',350],['the_last_stitch_npc','bust',350],['hold_the_line','dead',700],['sundays_rest','dead',700]]){
  const c=X.getNpcCard(id);
  const save=(turn,used)=>R.choose(state({npcCardState:{usedOnce:{[id]:used}}}),{actor:'o',amount:700,phase,turn,special:[{id,name:c.name,...c.effect,cap:1}]});
  assert.equal(save(1,0)?.points,points,id);
  assert(!save(4,1));
}
const bust=(id,count=0)=>R.consequences(state({oCards:[id],npcCardState:{playerBustCount:count}}),'p',700,api).patch;
assert.equal(bust('iron_gate_npc').oPts,4100);
assert.equal(bust('the_nightshift').oPts,3900);
assert.equal(bust('judgment_npc').pPts,undefined);
assert.equal(bust('judgment_npc',1).pPts,500);
for(let i=1;i<=8;i++){
  assert.equal(R.blocked(['the_sermon'],i,api.npc),i%4===0);
  assert.equal(R.blocked(['point_of_order'],i,api.npc),i%2!==0);
}
assert.equal(X.FarkRegulars.stake({},10,50,true),20);
assert.equal(X.FarkRules.purse(0,null,false,true,false,20),60);
assert.equal(X.FarkRules.purse(0,null,false,false,true,10),40);
console.log(live.length,'cards,',ranks,'tiers, 800 boss and 800 patron deals,',dealt.size,'opponent specials, bank and rescue boundaries passed');
