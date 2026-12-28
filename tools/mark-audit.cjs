'use strict';
// Exhaust the legal keeps on ordinary dice. An eligible mark must not turn
// a bust into a safe roll or change the natural value of any scoring group.
const assert=require('node:assert/strict');
const {X,start}=require('./run-audit.cjs');
const s=start(0,'bone'),g={pool:[],_enchArr:s.run.dieEnch,matchOppDice:Array(6).fill('bone'),kept:[],pF:[],oF:[]};
X.set(s,g);
const dice=Array.from({length:6},(_,lane)=>({mat:'bone',lane,owner:'p'}));
g.pool=dice;
const combos=new Map();
function info(group){
  const key=group.map(d=>d.val).sort().join('');
  if(combos.has(key))return combos.get(key);
  const vals=Array.from(key,Number),args=[vals,[],0,{},vals.map(()=>'bone'),vals.map(()=>null)];
  const best=X.score.best(...args).total;
  const full=X.score.resolveSelection(...args).valid;
  // Which values can this hand actually keep? A blank cannot fire by itself.
  const legal=new Set();
  for(const sel of X.FarkRules.selections(vals)){
    if(X.score.resolveSelection(sel,[],0,{},sel.map(()=>'bone'),sel.map(()=>null)).valid)
      for(const v of sel)legal.add(v);
  }
  const out={best,full,legal};combos.set(key,out);return out;
}
for(const count of [1,2,3,4,5,6]){
  const row=dice.slice(0,count);
  let bust=0,six=0,sum=0;
  const cast=Array(7).fill(0),safe=cast.slice(),dead=cast.slice();
  for(let n=0;n<6**count;n++){
    let x=n;
    for(const d of row){d.val=x%6+1;x=Math.floor(x/6)}
    const {best,full,legal}=info(row);
    if(!best)bust++;
    sum+=best;
    if(full)six++;
    const first=row[0];
    for(let f=1;f<=6;f++){
      if(f===first.val){
        if(legal.has(f))cast[f]++;else dead[f]++;
        if(!best)safe[f]++;
      }
    }
    // All dice marked, with alternating 1 and 5 faces. This is the same
    // split as preview, Bank, Roll and the opponent's move.
    for(const d of row)d.ench={t:'tithe',face:(n+d.lane)%2?1:5};
    const {icons,rest}=X._splitIcons(row);
    assert.equal(icons.length,row.filter(d=>d.val===d.ench.face).length);
    assert.deepEqual(rest,row);
    assert.equal(info(rest).best,best);
    assert.equal(info(rest).full,full);
  }
  const total=6**count,rate=n=>+(n*100/total).toFixed(2);
  const avg=a=>a.reduce((u,v)=>u+v,0)/6;
  assert.equal(safe[1]+safe[5]+dead[1]+dead[5],0);
  console.log(count,{rolls:total,bust:rate(bust),mean:+(sum/total).toFixed(2),sweep:six,
    markKeptByFace:cast.slice(1).map(rate),randomAny:rate(avg(cast)),bustIfAuto:rate(bust-avg(safe))});
}
