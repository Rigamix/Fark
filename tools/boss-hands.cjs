'use strict';
// Compare every hand at the same first attempt, using the same starting
// state and dice stream. Only the original match advances the campaign.
const {X,run,match}=require('./run-audit.cjs');
const trials={};
run(Number(process.argv[2]||450),'steady',25612,null,(s,i,policy,key)=>{
  const tier=X.TIERS[i],k=X._bossKey(tier.boss);
  const results=trials[k]??={};
  const data=JSON.stringify(s);
  for(let j=0;j<X.BOSS_HANDS[k].length;j++){
    const clone=JSON.parse(data);
    X.set(clone,null);
    clone.run.bossHands[k]=j;
    const g=match(clone,X._bossFor(tier,clone.run),null,policy,key,{});
    const h=results['hand '+(j+1)]??={won:0,n:0};
    h.n++;
    if(g.win)h.won++;
  }
});
console.log(JSON.stringify(trials,null,2));
