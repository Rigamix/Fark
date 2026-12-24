'use strict';
const assert=require('node:assert/strict');
const {X,start}=require('../tools/run-audit.cjs');
const R=X.FarkRules;
X.set(start(0,'bone'),{pool:[],_enchArr:[],pCards:[],oCards:[],turnRollCount:1,_oRollNum:1,oppDice:[]});
function evaluate(values,mats=[],roll=1,hushed=false,lanes,selection){
  const row=values.map((val,i)=>({val,mat:mats[i]||'bone',lane:lanes?.[i]??i}));
  const ds=selection?selection.map(i=>row[i]):row;
  const r=X.score.resolveSelection(ds.map(d=>d.val),[],0,{},ds.map(d=>d.mat),ds.map(()=>null));
  return r.valid&&r.total>0?R.specialKeep(row,ds,r.hand,hushed,roll,r.singleAwards):null;
}
const mixed=['silver','iron','obsidian','amber','starstone','bone'];
const straight=[1,2,3,4,5,6];
assert.equal(evaluate(straight,mixed),R.hands.mixed);
assert.equal(evaluate(straight,['jade','jade2',...mixed.slice(2)]),R.hands.stars);
assert.equal(evaluate(straight,mixed,1,true),null);
assert.equal(evaluate([4,4,4,4,4,4],mixed),R.hands.six);
assert.equal(evaluate([4,4,4],['flint']),R.hands.flint);
assert.equal(evaluate([4,4,4,6,6,6],['flint','bone','bone','obsidian']),R.hands.black);
assert.equal(evaluate([6,6,6,6],['jade']),null);
assert.equal(evaluate([3,6,3,3],['amber','jade']),R.hands.fire);
assert.equal(evaluate([3,6,3,3],['amber','jade'],1,true),null);
assert.equal(evaluate([3,6,3,3],['bone','jade']),R.hands.jade);
assert.equal(evaluate([3,3,3,3],['amber']),R.hands.amber);
assert.equal(evaluate([3,3,3],['amber']),null);
assert.equal(evaluate([1,5,1],['bone','vagabond']),R.hands.road);
assert.equal(evaluate([1,5,1],['bone','vagabond'],1,false,[0,1,3]),null);
assert.equal(evaluate([1,5,1],['bone','vagabond'],1,false,null,[2,0,1]),R.hands.road);
assert.equal(evaluate([1,5,1],['bone','vagabond'],1,false,null,[1,2]),null);
assert.equal(evaluate([1,5],['silver']),null);
assert.equal(evaluate([1,5],['silver'],2),R.hands.silver);
assert.equal(evaluate([1,5],['bone','silver'],3),R.hands.silver);
assert.equal(evaluate([1,1,1,5],['silver'],2),null);
assert.equal(evaluate(straight,['silver'],2),null);
assert.equal(R.handGuide(['jade','jade2',...mixed.slice(2)]).some(t=>t.name==='Full Table'),false);
assert.equal(R.handGuide(['bone']).length,1);
assert.equal(R.handGuide(mixed).some(t=>t.name==='Wildfire'),false);
assert.equal(R.handGuide(['amber','jade2']).some(t=>t.name==='Wildfire'),true);
let count=0;
for(let n=0;n<6**6;n++){
  const values=Array.from({length:6},(_,i)=>1+Math.floor(n/6**i)%6);
  const hit=evaluate(values);
  if(hit){assert.equal(hit,R.hands.six);assert.ok(values.every(v=>v===values[0]));count++}
}
assert.equal(count,6);
console.log('Rare hands OK, including all 46,656 ordered Bone rolls');
