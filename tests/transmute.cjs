'use strict';
const assert=require('node:assert/strict');
const X=require('../tools/run-rules.cjs')(),R=X.FarkRules;

// Enumerate every possible shuffle, including repeated-face dice. Each ordered
// pair should be as likely as every other pair, without changing roll weights.
const orders=new Set();
for(let i=0;i<720;i++){
  let seed=i,n=6;
  const draw=R.transmuteDraw(()=>{
    const slot=seed%n;
    seed=Math.floor(seed/n);
    return (slot+.5)/n--;
  });
  orders.add(draw.join(''));
}
assert.equal(orders.size,720);
let examined=0;
for(const type of X.DICE_TYPES){
  const faces=[...new Set(type.faces)];
  for(const current of faces){
    const pairs=new Map();
    for(const order of orders){
      const offer=R.transmuteFaces([...order].map(Number),current,type.faces);
      assert.equal(new Set(offer).size,2);
      assert(offer.every(f=>faces.includes(f)&&f!==current));
      const key=offer.join('');
      pairs.set(key,(pairs.get(key)||0)+1);
      examined++;
    }
    assert.equal(pairs.size,(faces.length-1)*(faces.length-2));
    assert.equal(new Set(pairs.values()).size,1);
  }
}

// The odds of the next dice roll and the next card effect survive a free
// preview, save/restore and retarget. Only confirmation unlocks a new draw.
const seen=new Set(),die={mat:'bone',val:3};
for(let seed=0;seed<100;seed++){
  const g={_random:{seed},pF:[{id:'transmute',charges:2}]};
  const offer=g=>{X.set(null,g);return X._transOptions(die,g.pF[0]).join('')};
  const first=offer(g);
  const copy=JSON.parse(JSON.stringify(g));
  const card=g.pF[0];
  g.pF.unshift({id:'royal_ransom'});
  assert.equal(X._transOptions(die,card).join(''),first);
  g.pF.shift();
  X._transOptions({mat:'iron',val:2},g.pF[0]);
  assert.equal(offer(g),first);
  assert.equal(offer(copy),first);
  assert.deepEqual(g,copy);
  g.pF[0].charges--;
  seen.add(first===offer(g));
}
assert.equal(seen.has(false),true);
console.log(examined,'Transmute offers checked');
