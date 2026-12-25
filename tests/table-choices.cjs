'use strict';
const assert=require('node:assert/strict');
const regulars=require('../assets/fark/regulars.js');
const {X,start,stream}=require('../tools/run-audit.cjs');
const card=id=>({id,tier:1});
const seat=(...cards)=>({fcards:cards.map(card)});
const game=start(1,'amber');
const a=seat('encore','preserve'),b=seat('encore'),c=seat('preserve','retort');
regulars.deal([a,b,c],1,X._patronTrick);
assert.deepEqual([a,b,c].map(p=>X._seatPrize(p,false).id),['preserve','encore','retort']);
assert.deepEqual(a.fcards.map(c=>c.id),['encore','preserve']);
game.run.fcards=[card('encore')];
assert.equal(X._seatPrize(a,false).id,'encore'); // new upgrade wins
game.run.fcards=[{id:'preserve',tier:3}];
assert.equal(X._seatPrize(a,false).id,'encore');
game.run.fcards=[card('encore'),card('preserve')];
a._visit={rematchCard:'encore'};
assert.equal(X._seatPrize(a,false).id,'encore');
game.run.fcards=[card('for_keeps')];game.run._fkArmed=true;
assert.equal(X._seatPrize(a,false),null);
let seats=0,unique=0,bonus=0,marked=0;
for(let i=0;i<400;i++)for(let tier=0;tier<8;tier++){
  const s=start(i),r=s.run;r.tier=tier;
  X.Math.random=stream('run/'+i+'/'+tier+'/room');
  X._ensureNight();
  const n=r.night,before=JSON.stringify(n);
  X._ensureNight();
  assert.equal(JSON.stringify(r.night),before);
  const saved=JSON.parse(JSON.stringify(s));X.set(saved,null);
  const prizes=new Set();
  for(const [j,p] of saved.run.night.roster.entries()){
    const sealed=j===n.handicapSeat&&n.sealTell;
    const old=X.Math.random;
    X.Math.random=()=>{throw Error('preview consumed randomness')};
    const pick=X._seatPrize(p,sealed);
    const opp=X._famInitOpp(p);
    assert.equal(opp.length,Math.min(tier+1,3));
    assert.equal(new Set(opp.map(c=>c.id)).size,opp.length);
    assert(opp.filter(c=>c.prize).length<=1);
    for(const c of opp){
      const d=X.famDef(c.id);
      assert(d&&X._famDraftable(d)&&d.fam!=='tavern');
      assert(d.kind!=='active'||X.NPC_FAM_READY[c.id]);
      assert.notEqual(X.famRecipeStatus(c.id,p).status,'missing');
      assert(c.tier>=1&&c.tier<=X.famMaxTier(d));
      if(c.prize)marked++;
    }
    const lesson=X._patronTrick(opp,p._visit?.rematchCard);
    if(lesson)prizes.add(lesson.id);
    X.Math.random=old;
    const offer=X.famOffer(false,opp,p._visit?.rematchCard,pick?.curse?pick:null);
    if(lesson)assert(offer[0].id===lesson.id&&offer[0].lesson);
    if(pick){
      if(pick.curse)bonus++;
      assert(offer.some(c=>c.id===pick.id&&c.tier>=pick.tier));
    }
    seats++;
  }
  if(!tier&&prizes.size===n.roster.length)unique++;
  assert.equal(JSON.stringify(saved.run.night),before);
}
assert(unique>=360&&bonus>0&&marked>0);
console.log({seats,unique,bonus,marked});
