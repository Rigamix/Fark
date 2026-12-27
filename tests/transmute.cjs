'use strict';
const assert=require('node:assert/strict');
const X=require('../tools/run-rules.cjs')(),R=X.FarkRules;
let draws=0;
for(let i=1;i<=6;i++)for(let j=1;j<=6;j++){
  const a=Object.freeze({val:i,lane:0,mat:'jade',ench:{t:'fog',face:1}});
  const b=Object.freeze({val:j,lane:4,mat:'amber'});
  for(const n of [0,.49999,.5,.99999]){
    const h=R.collision(a,b,()=>{draws++;return n});
    if(i===j){assert.equal(h,null);continue}
    assert.equal(h.receiver,n<.5?a:b);
    assert.equal(h.source,n<.5?b:a);
    assert.equal(h.from,h.receiver.val);assert.equal(h.val,h.source.val);
  }
}
assert.equal(draws,120);
const row=[1,3,0,2,5].map(lane=>({lane}));
const path=(start,dir)=>Array.from(R.trail(row,row[start],dir),d=>d.lane);
assert.deepEqual(path(0,1),[1,2,3]);
assert.deepEqual(path(1,-1),[3,2,1,0]);
assert.deepEqual(path(4,-1),[5]);
for(const k of ['_frozen','committed','_shattered']){
  row[3][k]=true;assert.deepEqual(path(0,1),[1]);delete row[3][k];
}
console.log('Collision and lane order passed');
