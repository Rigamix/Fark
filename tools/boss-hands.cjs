'use strict';
// Compare every hand at the same first attempt, using the same starting
// state and dice stream. Only the original match advances the campaign.
const {X,run,match}=require('./run-audit.cjs');
const trials={};
const [n='450',policyName='steady',offset='25612',dest]=process.argv.slice(2);
run(+n,policyName,+offset,null,(s,i,policy,key)=>{
  const tier=X.TIERS[i],k=X._bossKey(tier.boss);
  const results=trials[k]??={};
  const data=JSON.stringify(s);
  for(let j=0;j<X.BOSS_HANDS[k].length;j++){
    const clone=JSON.parse(data);
    X.set(clone,null);
    clone.run.bossHands[k]=j;
    const stat={},g=match(clone,X._bossFor(tier,clone.run),null,policy,key,stat);
    const h=results['hand '+(j+1)]??={won:0,n:0};
    h.n++;
    for(const [k,v] of Object.entries(stat))if(k.startsWith('rival.')||k.startsWith('rivalCast.'))h[k]=(h[k]||0)+v;
    if(g.win)h.won++;
  }
});
if(dest)require('node:fs').writeFileSync(dest,JSON.stringify(trials));else console.log(JSON.stringify(trials,null,2));
