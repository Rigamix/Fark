'use strict';
const assert=require('node:assert/strict');
const {X,start,stream}=require('../tools/run-audit.cjs');
const r=start(50,'silver').run;
r.fcards=[{id:'retort',tier:1},{id:'slow_cook',tier:2},{id:'short_fuse',tier:3}];
r._lastRewards=['preserve','transmute','double_stakes'];
X.Math.random=stream('returning');
for(let i=0;i<1000;i++){
  r.tier=i%8;
  const recent=[...r._lastRewards,...(r._earlierRewards||[])];
  const teacher=i%4?[{id:'preserve'}]:[];
  const stake=i%2?{id:'retort',tier:2,curse:true}:null;
  const offer=X.famOffer(false,teacher,null,stake);
  assert.equal(new Set(offer.map(o=>o.id)).size,3);
  if(teacher.length)assert(offer[0].id==='preserve'&&offer[0].lesson);
  if(stake)assert(offer.some(o=>o.curse&&o.id==='retort'&&o.tier===2));
  assert(offer.every(o=>o.lesson||o.curse||!recent.includes(o.id)));
  assert(offer.filter(o=>X.famDef(o.id).fam==='tavern'||o.id==='for_keeps').length<=1);
}
const note=(id,tier,g)=>X.FarkRules.rewardNote(X.famDef(id),tier,g);
assert.equal(note('short_fuse',1,{_featMaxRolls:2}),'');
assert.match(note('slow_cook',2,{_featMaxRolls:4}),/4 rolls/);
assert.match(note('retort',1,{_featBusts:2}),/twice/);
assert.equal(note('falling_star',1,{_featMaxBank:1100}),'');
assert.match(note('falling_star',3,{_featMaxBank:1100}),/1,100/);
assert.equal(note('reprisal',1,{_featMaxDeficit:999}),'');
assert.equal(note('preserve',1,null),'');
console.log('Reward rotation, seat promises and match notes passed');
