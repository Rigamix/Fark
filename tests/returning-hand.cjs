'use strict';
const assert=require('node:assert/strict');
const {X,start,stream}=require('../tools/run-audit.cjs');
const s=start(4,'silver'),r=s.run;
X.Math.random=stream('swap');
const card=(id,tier=1)=>({id,tier});
r.tier=4;
for(const floor of [1,2,3]){
  r.fcards=[card('steady_hand',3),card('retort',floor),card('preserve',3)];
  const hand=[card('slow_cook'),card('retort')];
  for(let i=0;i<200;i++){
    const choices=X.famOffer(false,hand);
    assert.equal(choices.length,3);
    assert.equal(new Set(choices.map(c=>c.id)).size,3);
    for(const o of choices){
      const min=Math.min(floor,X.famMaxTier(X.famDef(o.id)));
      assert(o.upgrade||o.tier>=min);
      if(o.matchTier){
        // Two manual cards. Only the first new automatic play can match the best rank.
        const change=choices.find(c=>!c.upgrade&&X.famMaxTier(X.famDef(c.id))>1&&
          (X.famDef(c.id).kind==='passive'||['last_chance','fools_gold_f'].includes(c.id)));
        assert.equal(o.tier,o===change?3:min);
        assert(o.tier>1&&!o.upgrade);
      }
    }
    assert(choices.every(o=>o.tier<=X.famMaxTier(X.famDef(o.id))));
    if(floor<3)assert(choices[0].upgrade&&choices[0].tier===floor+1);
    else assert(choices[0].id==='slow_cook'&&choices[0].lesson&&choices[0].tier===3);
    assert(!choices.some(o=>o.id==='bloom'));
  }
}
assert(X.famOffer(true,[]).every(c=>c.tier===1));
const offer=X.famOffer(false,[card('slow_cook')])[0];
assert.equal(X.famApplyPick(offer).reason,'replacement-required');
assert(X.famApplyPick(offer,2).ok);
assert.equal(X.famApplyPick(offer,2).ok,false);
assert.deepEqual([...r.fcards.map(c=>c.id)],['steady_hand','retort','slow_cook']);
r.fcards=[card('slow_cook'),card('steady_hand'),card('preserve')];
const pat={dice:r.dice,_visit:{games:2,lesson:'slow_cook'},fcards:[card('vanguard_f',2),card('retort'),card('reprisal')]};
assert(X._rematchCard(pat));
assert.equal(pat.fcards[0].id,'vanguard_f');
assert.equal(pat.fcards.length,3);
assert.equal(pat.fcards[2].id,'slow_cook');
assert(X._rematchCard(pat));
const id=pat._visit.rematchCard;
assert.equal(X._patronTrick(pat.fcards,id).id,id);
assert.equal(X.famOffer(false,X._famInitOpp(pat),id)[0].tier,2);
r.fcards[0].tier=3;
assert(!X._rematchCard(pat));
assert.notEqual(X._patronTrick(pat.fcards,id)?.id,id);
r.fcards.shift();
assert(!X.FarkRegulars.hint(pat,r.fcards).includes('their card'));
assert.equal(X._tradeFloor(r),1);
pat._visit={lesson:'steady_hand'};
assert(X._rematchCard(pat));
assert.equal(pat._visit.rematchCard,'steady_hand');
assert(pat.fcards.some(c=>c.id==='steady_hand'));
pat._visit={lesson:'for_keeps'};
assert(!X._rematchCard(pat));
r.tier=2;pat._visit={lesson:'preserve'};
pat.fcards=[card('double_or_nothing'),card('slow_cook')];
assert(X._rematchCard(pat));
assert.equal(pat.fcards.filter(c=>X.famDef(c.id).kind==='active').length,1);
console.log('Returning hands and rank limits passed');
