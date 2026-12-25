'use strict';
const assert=require('node:assert/strict');
const {X,run,start,stream,steadyTarget,betNow}=require('../tools/run-audit.cjs');
const R=X.FarkRules,P=X.FarkRegulars;
assert.equal(P.stake({},10,-20,false),0);
assert.equal(P.stake({},10,8,true),8);
assert.deepEqual([0,1,2,3,50].map(n=>R.hotReward(n)),[300,300,300,300,300]);
assert.equal(R.hotReward(0,true),300);
assert.equal(R.spoilsGold(),400);
assert.deepEqual(R.partners(['amber','amber','jade2']),['transmute','steady_hand','cultivate','bloom']);
const staples=new Set();
let patrons=0,lessons=0,rounds=0;
for(let seed=0;seed<500;seed++){
  const s=start(seed),r=s.run;
  X.Math.random=stream('checks/'+seed);
  const stock=X._shopOfferMats();
  assert(stock.includes('iron')&&stock.includes('flint'));assert.equal(stock.length,4);
  assert.equal(r.diceStock.starstone,r.starter==='starstone'?0:1);
  const q=X._shopQuote('iron');
  assert(X._shopBuyDie(q,0).ok);assert.equal(r.gold,40);
  assert(!X._shopBuyDie(q,0).ok);
  assert.deepEqual(X._shopOfferMats(),stock);
  r.tier=seed%7+1;
  r.dice=['amber','vagabond','iron','starstone','obsidian','jade'];
  X._ensureNight();
  const shelf=X._shopOfferMats();
  assert.equal(new Set(shelf).size,4);
  assert(shelf.filter(m=>X._matFam(m)).length>=2);
  assert(shelf.includes('silver')&&!shelf.includes('jade2'));
  r.dice=Array(6).fill('bone');
  for(const mat of shelf)if(!X._matFam(mat))staples.add(mat);
  assert(!X._shopBuyDie(X._shopQuote(shelf[0]),1).ok);
  const room=JSON.stringify(r.night);X._ensureNight();assert.equal(JSON.stringify(r.night),room);
  for(const pat of r.night.roster){
    patrons++;
    assert.equal(new Set(pat.fcards.map(c=>c.id)).size,pat.fcards.length);
    for(const c of pat.fcards){
      assert.notEqual(X.famRecipeStatus(c.id,pat).status,'missing');
      assert(c.tier<=X.famMaxTier(X.famDef(c.id)));
    }
    const lesson=X._patronTrick(pat.fcards),offer=X.famOffer(false,pat.fcards);
    assert.equal(new Set(offer.map(c=>c.id)).size,3);
    if(lesson){
      lessons++;
      assert(offer.some(v=>v.lesson&&v.id===lesson.id&&v.tier>=lesson.tier));
    }
    assert(offer.every(o=>X.famRecipeStatus(o.id,r).status!=='missing'));
  }
  r._lastWinGold=1000;assert.equal(X._famDeclineGold(),75);
  const candidates=[{_visit:{close:true,claim:'lead'}},{_visit:{close:true,invite:{hosted:true}}},
    {_visit:{close:true}},{_visit:{close:true}}];
  P.houseRound(candidates);
  assert.deepEqual(candidates.map(P.bonus),[0,0,25,0]);rounds++;
  assert.equal(P.table('Twill',0,candidates[2]._visit),'patron_bread_and_ale');
  const g={rung:X.RUNGS[5],_tell:X.RUNGS[5].tell};
  X.set(s,g);assert(X._stillWaters('p')&&X._stillWaters('o'));
  assert.equal(X._starstonePay([{mat:'starstone'}]),0);
  assert.equal(X._rollTable('silver',{mat:'silver'}).length,6);
  assert.equal(X._rollTable('iron',{mat:'iron'}).filter(v=>v===5).length,2);
  g._tell=X.RUNGS[0].tell;
  assert(X._ruleActive('last_call','p'));assert(!X._ruleActive('last_call','o'));
  g._sealRule='still_waters';assert(X._stillWaters('o'));
  r.tier=5;
  assert.deepEqual(X._famInitOpp(X.RUNGS[5]).map(c=>c.id).sort(),['reprisal','retort']);
}
assert.deepEqual([...staples].sort(),['flint','iron','lead']);
const s=start(100);
s.run.diceInv=['jade'];s.run.diceStock=X._initDiceStock();s.run.diceStock.starstone=3;
assert.equal(X._patronTrick([{id:'bloom'}]).id,'bloom');
s.run._shopRoll={tier:0,version:1,order:['lead','silver','jade','starstone'],sold:{}};
assert.deepEqual(X._shopOfferMats(),s.run._shopRoll.order);
assert.equal(s.run.diceStock.starstone,3);
assert(P.rematch('Nell',{round:25},{roll:1,left:4,pot:400}).bank===false);
assert(!P.rematch('Nell',{round:25},{roll:2,left:4,pot:400}));
// New policy tests use only public scores and visible dice.
const silver={mat:'silver',val:2},one={mat:'bone',val:1},pair=[{val:4},{val:4}],keep={sel:[one],pts:100};
assert.equal(steadyTarget([one,...pair,silver],keep,true),silver);
assert.equal(steadyTarget([one,...pair],keep,true),null);
assert.equal(steadyTarget([one,...pair],keep,false),pair[0]);
assert.equal(steadyTarget([one,silver,{val:4},{val:6}],keep,true),null);
const chase={pPts:1000,oPts:1750,target:2800};
assert.equal(betNow(chase,900,false,'selective'),true);
assert.equal(betNow(chase,800,false,'selective'),false);
assert.equal(betNow(chase,800,true,'selective'),false);
assert.equal(betNow(chase,500,true,'selective'),true);
assert.equal(betNow(chase,500,true,'never'),false);
const a=run(6,'steady');assert.deepEqual(a,run(6,'steady'));
assert.equal(a.nights[0].enter,6);assert(a.lengths.every(n=>n>=3));
console.log({patrons,lessons,rounds,reproducible:true});
