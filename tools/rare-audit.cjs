'use strict';
// Exhaust all six-die weighted throws. No card, enchant, shatter, bank payout
// or second throw. "Sweep" is the share whose six dice can score together.
const {X,start}=require('./run-audit.cjs');
X.set(start(0,'bone'),{pool:[],oppDice:[],_enchArr:[],pCards:[],oCards:[]});
function check(...special){
  const mats=Array.from({length:6},(_,i)=>special[i]||'bone');
  const tables=mats.map(mat=>X._rollTable(mat,{mat}));
  const values=[],empty=mats.map(()=>null);
  let total=0,sum=0,bust=0,sweep=0,big=0,huge=0,peak=0;
  function visit(i){
    if(i<6){
      for(const face of tables[i]){values[i]=face;visit(i+1)}
      return;
    }
    total++;
    const r=X.score.best(values,[],0,{},mats,empty);
    sum+=r.total;
    if(!r.total)bust++;
    if(r.used.every(Boolean)||mats.includes('jade')&&X.score.resolveSelection(values,[],0,{},mats,empty).valid)sweep++;
    if(r.total>=3000)big++;
    if(r.total>=6000)huge++;
    peak=Math.max(peak,r.total);
  }
  visit(0);
  const percent=n=>(100*n/total).toFixed(3);
  console.log(special.join('+')||'bone',total,Math.round(sum/total),...[bust,sweep,big,huge].map(percent),peak);
}
console.log('dice throws mean bust% sweep% 3k% 6k% peak');
for(const m of [[],['iron'],['lead'],['flint'],['silver'],['amber'],['jade'],['flint','iron','lead'],['amber','jade'],['amber','amber','jade']])check(...m);
