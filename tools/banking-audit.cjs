'use strict';
// Roll exactly once more, then keep the highest-paying legal selection and
// bank. No cards, marks, house modifiers, cap or forced reroll. The six-die
// cases are a refill, so the new +300 is also lost on a bust. No bonus for
// merely using the last die. Every physical outcome has its true weight.
const assert=require('node:assert/strict');
const {X,start}=require('./run-audit.cjs');
function compare(mats,refill=false){
  X.set(start(0,'bone'),{pool:[],oppDice:[],_enchArr:[],pCards:[],oCards:[]});
  const tables=mats.map(mat=>X._rollTable(mat,{mat}));
  const bonus=refill?X._hotReward():0;
  const selections=new Map();
  // A Starstone in a tied group can change the best bank. Check all legal
  // subsets instead of picking the first raw score, with a cache by slot.
  function selected(mask){
    const row=[];
    for(let i=0;i<mats.length;i++)if(mask&(1<<i))row.push(i);
    const dice=row.map(i=>mats[i]),empty=row.map(()=>null);
    const pay=X._starstonePay(dice.map(mat=>({mat})));
    const cache=new Map();
    return vals=>{
      let key=0;
      for(const i of row)key=key*7+vals[i];
      let points=cache.get(key);
      if(points===undefined){
        const s=X.score.resolveSelection(row.map(i=>vals[i]),[],0,{},dice,empty);
        points=s.valid&&s.total>0?s.total+pay:0;
        cache.set(key,points);
      }
      return points;
    };
  }
  for(let mask=1;mask<(1<<mats.length);mask++)selections.set(mask,selected(mask));
  const vals=[],buckets=new Map();
  let total=0,earned=0,bust=0;
  function visit(i){
    if(i<mats.length){
      for(const face of tables[i]){vals[i]=face;visit(i+1)}
      return;
    }
    let bank=0;
    for(const quote of selections.values())bank=Math.max(bank,quote(vals));
    total++;
    if(!bank)bust++;
    else{bank+=bonus;earned+=bank}
    buckets.set(bank,(buckets.get(bank)||0)+1);
  }
  visit(0);
  assert.equal(total,tables.reduce((p,t)=>p*t.length,1));
  const gain=points=>(earned-bust*points)/total;
  const reach=gap=>[...buckets].reduce((n,[k,v])=>n+(k>=gap?v:0),0)/total;
  return {total,bust,earned,breakEven:earned/bust,gain,reach};
}
module.exports={compare};
if(require.main===module){
  console.log('dice,weighted outcomes,bust %,break even,change at 500,change at 2000,chance of +500 or better %');
  for(const [count,...special] of [[1],[1,'silver'],[1,'starstone'],[2],[2,'silver'],[2,'starstone'],[2,'silver','starstone'],[3],[4],[5],[6],[6,'starstone'],[6,'silver'],[6,'amber','amber','starstone','silver']]){
    const mats=Array.from({length:count},(_,i)=>special[i]||'bone');
    const r=compare(mats,count===6);
    console.log([mats.join('+'),r.total,(100*r.bust/r.total).toFixed(2),r.breakEven.toFixed(1),r.gain(500).toFixed(1),r.gain(2000).toFixed(1),(100*r.reach(500)).toFixed(2)].join(','));
  }
}
