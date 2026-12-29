'use strict';
const assert=require('node:assert/strict');
const {X,start,stream}=require('../tools/run-audit.cjs');
const rules=X.FarkRules,keys=Object.keys(X.FARK_STARTERS);
const trios=new Set(),positions=new Set(),random=stream('first-night');
assert.equal(keys.length,6);
let last;
for(let i=0;i<3000;i++){
  const deal=rules.opening(keys,last,null,random);
  assert.equal(new Set(deal).size,3);
  assert(!last||deal.some(m=>!last.includes(m)));
  assert.deepEqual(rules.opening(keys,last,deal,()=>assert.fail('redrew')),deal);
  trios.add(deal.slice().sort().join());
  positions.add(deal.join());
  last=deal;
}
for(const trio of trios){
  const offer=trio.split(',');
  if(!offer.includes('jade'))continue;
  const other=rules.bonePartner(keys,offer);
  assert(other&&!offer.includes(other)&&other!=='jade');
}
assert.equal(trios.size,20);
assert.equal(positions.size,120);
for(const invalid of [[],['jade','jade','amber'],['old','silver','amber'],'bad']){
  const deal=rules.opening(keys,[],invalid,random);
  assert(deal.every(k=>keys.includes(k)));
  assert.equal(new Set(deal).size,3);
}
let drafts=0;
for(const starter of keys){
  const friends=rules.openingFriendsFor(starter);
  assert.equal(new Set(friends).size,3);
  let total=0;
  for(let i=0;i<240;i++){
    start(i,starter);
    X.Math.random=stream('suggestion/'+i);
    const list=X.famOffer(false,[{id:'reprisal'}]);
    assert.equal(list[0].id,'reprisal');
    assert.equal(list.length,3);
    assert(list.every(c=>!X.famDef(c.id).epic));
    if(list.some(c=>friends.includes(c.id)))total++;
  }
  assert(total>=170&&total<234,starter+' '+total);
}
for(const starter of keys){
  const {card}=X.FARK_STARTERS[starter];
  const r=start(0,starter).run;
  assert(r.dice.includes(starter));
  if(starter==='vagabond')assert.equal(r.dice[0],starter);
  assert.equal(r.diceStock[starter],X._initDiceStock()[starter]-1);
  r.fcards=[];
  assert(X.famApplyPick({id:card,tier:1}).ok);
  assert.notEqual(X.famRecipeStatus(card,r).status,'missing');
  assert.equal(r.fcards[0].id,card);
  X.Math.random=stream('offers/'+starter);
  const seen=new Set();
  for(let i=0;i<300;i++){
    r.tier=i%8;
    const previous=r._lastRewards||[];
    const teacher=i%5?[]:[{id:card,tier:1}];
    const choices=X.famOffer(false,teacher);
    assert.equal(new Set(choices.map(o=>o.id)).size,3);
    assert(choices.some(o=>!o.upgrade&&!o.lesson));
    if(teacher.length)assert(choices.some(o=>o.id===card&&o.upgrade&&o.lesson));
    for(const o of choices){
      assert(o.lesson||!previous.includes(o.id));
      assert(o.tier<=X.famMaxTier(X.famDef(o.id)));
      assert.notEqual(X.famRecipeStatus(o.id,r).status,'missing');
      if(o.upgrade){assert.equal(o.id,card);assert.equal(o.tier,2)}
      seen.add(o.id);
    }
    drafts++;
  }
  assert(seen.size>=15);
  r.fcards[0].tier=3;
  for(let i=0;i<20;i++)assert(!X.famOffer(false,[{id:card}]).some(o=>o.id===card));
  for(const id of rules.partners([starter]))assert(X._famDraftable(X.famDef(id)));
}
console.log({trios:trios.size,orders:positions.size,drafts});

for(const d of X.FAM_CARDS.filter(d=>X._famDraftable(d))){
  assert.equal(X.famUpgradeLabel(d,1),'');
  for(let tier=2;tier<=X.famMaxTier(d);tier++){
    const label=X.famUpgradeLabel(d,tier);
    assert.match(label,/→/);
    assert.doesNotMatch(label,/undefined|NaN/);
  }
}
assert.equal(X.famUpgradeLabel(X.famDef('falling_star'),2),'Bank needed  1500 → 1300');
assert.equal(X.famUpgradeLabel(X.famDef('steady_hand'),3),'Uses per match  3 → 4');
const coin=X.famDef('double_or_nothing');
assert.equal(X.famUpgradeLabel(coin,2),'Uses per match  1 → 2');
assert.equal(X.famUpgradeLabel(coin,3),'Loss  1/2 → 1/4');
for(const tier of [1,2,3]){
  const loss=tier===3?'a quarter':'half';
  assert(X.famRuleText(coin,tier).includes(loss));
  assert(X._rivalFamilyRule(coin,tier,'Nell').includes(loss));
  assert.equal(X._rivalFamilyRule(coin,tier,'Nell').includes('2 times'),tier>1);
  assert(X.famRuleText(X.famDef('bloom'),tier).includes('+'+(150+150*tier)));
}

const fours=mats=>X.score.best([4,4,4],[],0,{},mats,[null,null,null]).total;
assert.equal(fours(['bone','bone','bone']),400);
assert.equal(fours(['bone','bone','amber']),800);
assert.equal(fours(['amber','bone','bone']),800);
assert.equal(fours(['amber','bone','amber']),1200);
assert.deepEqual([...X.famDef('transmute').needs],[]);
assert(!require('node:fs').readFileSync(require.resolve('../fark_proto.html'),'utf8').includes('FAMILIES[d.fam].name'));
assert(!X._rivalFamilyRule(X.famDef('transmute'),2,'Nell',false).includes('times'));
assert(X._rivalFamilyRule(X.famDef('transmute'),2,'Nell').includes('2 times'));
