'use strict';
const assert=require('node:assert/strict');
const {X,start,stream}=require('../tools/run-audit.cjs');
const bar=require('../assets/fark/opening.js');
const pool=['Nell','Tuck','Roan','Nell','Remny','Twill'];
const bone=Array(6).fill('bone');
const reload=s=>{const saved=JSON.parse(JSON.stringify(s));X.set(saved,null);return saved};
function closed(s){
  const before=JSON.stringify(s);
  assert.equal(X._shopQuote('amber'),null);
  assert.equal(X._shopBuyDie({},0).reason,'shop-closed');
  assert.equal(X._shopRestock(),false);
  assert.equal(X._gbEnchantApply('gold',0,1,null,true),false);
  assert.equal(JSON.stringify(s),before);
}
assert.equal(bar.deal(null,1),null);
assert.throws(()=>bar.start(start(7,'bone'),['Tuck','Nell','Tuck']));
const starts=new Set();
for(let seed=1;seed<=80;seed++){
  let s=start(seed,'bone');
  // The opening is opt-in on New Run only. Loading a save from Grog never adds it.
  assert(!s.run.bar);
  s.run.gold=4000;
  s.totalWins=2;
  s.learnedAtBar=seed%2===0;
  bar.start(s,pool,stream('bar/'+seed));
  const guests=[...s.run.bar.guests];
  assert.equal(guests.length,3);assert.equal(new Set(guests).size,3);
  assert(guests.every(n=>pool.includes(n)));starts.add(guests.join('/'));
  for(const bad of [-2,-1,3,.5,null,undefined,'0'])assert.equal(bar.deal(s.run.bar,bad),null);
  for(let round=0;round<3;round++){
    s=reload(s);
    const b=s.run.bar;
    assert.deepEqual(b.guests,guests);
    assert.equal(b.won.length,round);
    assert.deepEqual(s.run.dice,bone);assert.deepEqual(s.run.fcards,[]);
    assert.deepEqual(s.run.dieEnch,Array(6).fill(null));
    assert.equal(X._ensureNight(),null);assert(!s.run.night);
    closed(s);
    const id=round===2?-1:(seed+round)%3;
    const deal=bar.deal(b,id);
    assert.equal(deal.isBoss,round===2);
    assert.equal(deal.buyIn,0);
    assert.equal(deal.rung.target,[500,750,1200][round]);
    assert.equal(deal.rung.turns,[3,3,4][round]);
    assert.deepEqual(deal.rung.dice,bone);
    assert.equal(deal.rung.name,round===2?'Innkeeper':guests[id]);
    assert.deepEqual([...deal.rung.fcards,...deal.rung.cardPool,...deal.oCards,...deal.pCards],[]);
    if(round===2)for(const i of [0,1,2])assert.equal(bar.deal(b,i),null);
    else assert.equal(bar.deal(b,-1),null);
    const g={rung:deal.rung,pPts:100,oPts:250};
    s.pendingMatch=deal;
    assert(!bar.settle(s,{...g,rung:{...g.rung,name:'wrong seat'}},true));
    assert(s.pendingMatch);
    assert(bar.settle(s,g,false));assert(!s.pendingMatch);
    assert.equal(b.won.length,round);assert(!b.result.win);
    assert(bar.settle(s,{...g,_fled:true},false));assert(!b.result);
    assert.equal(b.won.length,round);
    assert.deepEqual(bar.deal(b,id),deal);
    s.pendingMatch=deal;
    g.pPts=deal.rung.target;
    assert(bar.settle(s,g,true));assert(!s.pendingMatch);
    assert.equal(bar.settle(s,g,true),false);
    assert.equal(bar.deal(s.run.bar,id),null);
    assert.equal(s.run.coins,3);assert.equal(s.run.gold,4000);
    assert.equal(s.run.tier,0);assert.equal(s.run.points,0);
    assert.equal(!!s.run._famFirstDraft,round===2);
  }
  s=reload(s);
  assert(!s.run.bar&&s.run._earnedDeal&&s.run._famFirstDraft&&s.learnedAtBar);
  closed(s);
}
assert(starts.size>25);
const existing=start(22,'amber');X._ensureNight();
assert(existing.run.night&&existing.run.dice.includes('amber')&&!existing.run.bar);
console.log('Opening, free retries, saved seats, shop guards, keeper settlement and old saves passed');
