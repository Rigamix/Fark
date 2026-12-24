'use strict';
// Exhaust each weighted table. Take the base scorer's choice, with no bonus
// hunting, cards, enchantments, shattering, rerolling or movement.
const {X,start}=require('./run-audit.cjs');
X.set(start(0,'bone'),{pool:[],oppDice:[],_enchArr:[],pCards:[],oCards:[]});
function check(mats,roll=1){
  const label=mats.join(' + ')||'six bone';
  const row=Array.from({length:6},(_,lane)=>({lane,mat:mats[lane]||'bone'}));
  const tables=row.map(d=>X._rollTable(d.mat,d));
  const hits={};
  let total=0;
  function visit(i){
    if(i<6){
      for(const v of tables[i]){row[i].val=v;visit(i+1)}
      return;
    }
    total++;
    const r=X.score.best(row.map(d=>d.val),[],0,{},row.map(d=>d.mat),row.map(()=>null));
    if(r.total<=0)return;
    const hit=X.FarkRules.specialKeep(row,row,r.hand,false,roll,r.singleAwards);
    if(hit)hits[hit.name]=(hits[hit.name]||0)+1;
  }
  visit(0);
  console.log(label,'roll',roll,total,hits);
}
check([]);
check(['amber','jade']);
check(['flint']);
check(['obsidian']);
check(['starstone']);
check(['bone','vagabond']);
check(['silver'],2);
check(['silver','iron','obsidian','amber','starstone','bone']);
