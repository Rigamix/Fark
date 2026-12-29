'use strict';
const assert=require('node:assert/strict');
const {X,start}=require('../tools/run-audit.cjs');
const {score,FarkRules:R}=X;
const state={pool:[],oppDice:[],_enchArr:[],pCards:[],oCards:[]};
X.set(start(0,'bone'),state);
const resolve=(s,...ms)=>{
  const values=Array.from(s,Number),mats=values.map((_,i)=>ms[i]||'bone');
  return score.resolveSelection(values,[],0,{},mats,mats.map(()=>null));
};
assert.equal(R.specialKeep,undefined);
assert.equal(R.handGuide,undefined);
assert.equal(resolve('4').valid,false);
assert.equal(resolve('4','flint').total,100);
assert.equal(resolve('444','flint').total,400);
assert.equal(resolve('444','amber').total,800);
assert.equal(resolve('444','amber','amber').total,1200);
assert.equal(resolve('4444','amber').total,1600);
assert.equal(resolve('111555','amber','bone','bone','amber').total,7500);
assert.equal(resolve('222333','mabels_thimble','amber').total,5400);
assert.equal(resolve('123456','amber').total,1500);
assert.equal(resolve('666','obsidian').total,600);
assert.equal(resolve('151','bone','vagabond','bone').total,250);
assert.equal(resolve('15','silver').total,150);
for(const mat of ['jade','jade2','jade3']){
  const r=resolve('611111',mat,'amber');
  assert.equal(r.total,16000);
  assert.deepEqual([...r.hand.faces],[6,1,1,1,1,1]);
  assert.deepEqual([...r.hand.resolvedFaces],[1,1,1,1,1,1]);
  assert.deepEqual([...r.hand.patterns[0].wildIndices],[0]);
  assert.equal(resolve('6',mat).total,100);
  assert.equal(resolve('62345',mat).hand.wildIndices.length,0);
  assert.equal(resolve('611223',mat).total,1000);
  assert.equal(resolve('613456',mat).total,1500);
  assert.equal(resolve('611222',mat).total,2500);
  assert.equal(resolve('6644',mat,mat).total,800);
  assert.equal(resolve('623',mat).valid,false);
}
assert.equal(resolve('666666',...Array(6).fill('jade')).total,8000);
// Check wild choices against independent substitutions, including cases
// where a higher partial score cannot actually be kept.
for(let n=0;n<6**4;n++){
  const rest=Array.from({length:4},(_,i)=>1+Math.floor(n/6**i)%6).join('');
  const best=Math.max(...[1,2,3,4,5,6].map(face=>resolve(face+rest,'bone','amber').total));
  assert.equal(resolve('6'+rest,'jade','amber').total,best,rest);
}
state._tell={id:'still_waters'};
assert.equal(resolve('6','jade').valid,false);
assert.equal(resolve('111','amber').total,1000);
assert.equal(score.best([6],[],0,{},['jade']).total,0);
assert.equal(resolve('4','flint').total,100);
state._tell=null;
for(const tier of [1,2,3]){
  const plan=(id,facts)=>R.plan(R.recipes[id],{tier,mine:true,parameters:X.famDef(id),facts});
  assert.equal(plan('vanguard_f',{hitFirst:false,hitLast:true}).add,0);
  assert.equal(plan('vanguard_f',{hitFirst:true,hitLast:true}).add,125+25*tier);
  assert.equal(plan('bloom',{jadePattern:true}).add,150+150*tier);
  assert.equal(plan('bloom',{jadePattern:false}).add,0);
  assert.equal(plan('short_fuse',{rollCount:2}).multiply,1);
  assert.equal(plan('short_fuse',{rollCount:3}).multiply,tier+1);
  assert.equal(X.famDef('preserve').charges[tier-1],Math.min(3,tier+1));
  assert.equal(X.famDef('preserve').p[tier-1],tier===3?150:0);
  assert.equal(X.famDef('powder_keg').charges[tier-1],Math.min(2,tier));
  assert.equal(X.famDef('powder_keg').p[tier-1],tier===3?300:0);
  for(const id of ['sleight','honeytrap'])assert.equal(X.famDef(id).charges[tier-1],tier);
}
const a={lane:1},b={lane:4},stored=Object.freeze([0,150,0,0,300]);
assert.deepEqual(R.jadeGrowth([a,b],[a,a,{lane:3}],stored),{lanes:[1],step:150,total:600});
assert.equal(R.jadeGrowth([a,b],[a,b],stored).total,750);
assert.equal(R.jadeGrowth([b],[],stored).total,300);
let count=0,peak=0,blank=0;
for(let n=0;n<6**6;n++){
  const values=Array.from({length:6},(_,i)=>1+Math.floor(n/6**i)%6);
  const hit=score.best(values,[],0,{},Array(6).fill('bone'));
  if(hit.hand.patterns.some(p=>p.type==='kind'&&p.indices.length===6))count++;
  if(!hit.total)blank++;
  peak=Math.max(peak,hit.total);
}
assert.equal(blank,1080);assert.equal(count,6);assert.equal(peak,8000);
console.log('Simple hands OK, including all 46,656 ordered Bone rolls and 1,296 Jade comparisons');
