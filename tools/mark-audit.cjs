'use strict';
// Enumerate opening throws. Ignore each mark's effect so the cost in points
// is visible independently of what the player does with the mark.
const {X,start}=require('./run-audit.cjs');
const s=start(0,'bone'),g={pool:[],_enchArr:s.run.dieEnch};
X.set(s,g);
for(const face of [1,5]){
  for(const count of [0,1,2,3]){
    if(!count&&face===5)continue;
    const row=Array.from({length:6},(_,lane)=>({mat:'bone',lane,ench:lane<count?{t:'tithe',face}:null}));
    const totals=new Map();
    let active=0,sum=0,six=0;
    for(let n=0;n<46656;n++){
      let x=n;
      for(const d of row){d.val=x%6+1;x=Math.floor(x/6)}
      const {icons,rest}=X._splitIcons(row);
      if(icons.length)active++;
      const vals=rest.map(d=>d.val).sort(),key=vals.join('');
      if(!totals.has(key)){
        const args=[vals,[],0,{},rest.map(d=>d.mat),rest.map(()=>null)];
        const best=X.score.best(...args).total;
        const full=rest.length===6&&X.score.resolveSelection(...args).valid;
        totals.set(key,{best,full});
      }
      const r=totals.get(key);
      sum+=r.best;
      if(r.full)six++;
    }
    console.log({face,count,active,meanBest:+(sum/46656).toFixed(2),six});
  }
}
