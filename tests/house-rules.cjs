'use strict';
const assert=require('node:assert/strict');
const {X,start,stream}=require('../tools/run-audit.cjs');
const s=start(12,'amber'),r=s.run;
const classic=X.HOUSE_RULES[0];
r.houseRule='generous';
assert.equal(X._houseRule(s),classic);
for(const old of [{totalWins:1},{bestTier:8},{openingWins:{amber:true}},{run:{_n8Paid:true}}]){
  assert(X._houseUnlocked(old));
}
for(const old of [{totalWins:0,bestTier:7},{openingWins:{amber:false}},{run:{tier:7}},{}]){
  assert(!X._houseUnlocked(old));
}
s.totalWins=1;
for(const [id,patron,boss,hot] of [['classic',8,10,300],['generous',8,10,600],['closing',5,7,300]]){
  r.houseRule=id;
  const rule=X._houseRule(JSON.parse(JSON.stringify(s)));
  assert.equal(rule.id,id);
  assert.equal(X._houseTurns(rule,false),patron);
  assert.equal(X._houseTurns(rule,true),boss);
  X.set(s,{houseRule:rule});
  assert.equal(X._hotReward(),hot);
  assert.equal(X._hotReward(classic),300);
}
for(let tier=0;tier<8;tier++){
  for(let hand=0;hand<X.BOSS_HANDS[X._bossKey(X.TIERS[tier].boss)].length;hand++){
    const s=start(tier,'bone'),r=s.run;r.houseRule='bone';s.totalWins=1;r.tier=tier;
    X.Math.random=stream('dry/'+tier+'/'+hand);
    r.bossHands={[X._bossKey(X.TIERS[tier].boss)]:hand};
    X._ensureNight();
    for(const seat of [...r.night.roster,X._bossFor(X.TIERS[tier],r)]){
      assert(seat.dice.length===6&&seat.dice.every(m=>m==='bone'));
      const cards=X._famInitOpp(seat);
      assert(cards.length);
      for(const c of cards)assert.notEqual(X.famRecipeStatus(c.id,seat).status,'missing');
    }
  }
}
X.set(s,null);
r.houseRule='obsolete';
assert.equal(X._houseRule(s),classic);
assert.equal(X._houseRule({...s,run:X._freshRun()}),classic);

const c=(id,tier=1)=>({id,tier});
const hand=[c('steady_hand'),c('double_or_nothing',2),c('transmute',3)];
r.fcards=hand;
const patron={fcards:[c('retort')]};
X.Math.random=stream('late hands');
r.tier=3;
assert.equal(X._seatPrize(patron,false).tier,1);
assert.equal(X._tradeAlternative(r),null);
r.tier=4;
assert.equal(X._seatPrize(patron,false).tier,3);
assert.equal(X._tradeAlternative(r,true),null);
assert.equal(X._tradeAlternative({...r,fcards:hand.slice(1)}),null);
assert.equal(X._tradeAlternative(r)(X.famDef('fools_gold_f')),3);
assert.equal(X._tradeAlternative(r)(X.famDef('the_tab')),0);
r.diceInv=['jade'];
assert.equal(X._tradeAlternative(r)(X.famDef('bloom')),0);
r.diceInv=[];
const stake={id:'steady_hand',tier:2,upgrade:true,curse:true};
const row=X.famOffer(false,patron.fcards,null,stake);
assert.deepEqual(row[1],stake);
assert(row[0].lesson&&row[0].id==='retort'&&row[0].tier===3);
assert.equal(patron.fcards[0].tier,1);
assert.equal(X.famApplyPick(row[0]).reason,'replacement-required');
assert.equal(X.famApplyPick(row[0],1).kind,'replace');
assert.deepEqual(r.fcards[1],c('retort',3));
assert(!X.famApplyPick(row[0],0).ok);
for(const manual of [true,false]){
  r.fcards=manual?[c('steady_hand',3),c('encore'),c('fools_gold_f')]:
    [c('fools_gold_f'),c('retort',3),c('pickpocket')];
  for(let i=0;i<500;i++){
    r.tier=4+i%4;
    const deal=X.famOffer(false,[c('reprisal')]);
    const raised=deal.filter(o=>o.tier===3&&!o.upgrade);
    assert.equal(raised.length,1);
    assert.equal(X._playsOnTap(X.famDef(raised[0].id)),!manual);
    assert.equal(deal[0].id,'reprisal');
    assert(deal.every(o=>o.tier<=X.famMaxTier(X.famDef(o.id))));
  }
}
console.log('House unlocks, saved rules, rival previews and 1,000 late offers passed');
