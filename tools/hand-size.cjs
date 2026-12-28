'use strict';
// Replay each Deep Pockets boss visit with all four cards and then
// without each one, holding lanes, marks, opponent and dice stream fixed.
// The three-card counterfactuals never affect the real run's next offer.
const {X,run,match}=require('./run-audit.cjs');
const [count='400',offset='720900',dest,policyName='house-deep']=process.argv.slice(2);
const perCard={},perBoss={},perSet={};
let n=0,won=0,short=0;
const campaign=run(+count,policyName,+offset,null,(s,i,policy,key)=>{
  const hand=s.run.fcards;
  if(hand.length!==4)return;
  const data=JSON.stringify(s),tier=X.TIERS[i];
  function trial(skip){
    const clone=JSON.parse(data);
    if(skip>=0)clone.run.fcards.splice(skip,1);
    X.set(clone,null);
    return +match(clone,X._bossFor(tier,clone.run),null,policy,key,{}).win;
  }
  const full=trial(-1),name=hand.map(c=>c.id).sort().join(' ');
  function add(tab,k,fewer){
    const row=tab[k]??={n:0,all:0,less:0};
    row.n++;row.all+=full;row.less+=fewer;
  }
  const three=hand.reduce((a,c,j)=>{
    const fewer=trial(j);
    add(perCard,c.id,fewer);
    return a+fewer;
  },0)/4;
  add(perSet,name,three);add(perBoss,X._bossKey(tier.boss),three);
  ++n;won+=full;short+=three;
});
const result={policyName,count:+count,offset:+offset,n,won,short,sets:Object.keys(perSet).length,
  clears:campaign.nights.at(-1).clear,perCard,perBoss,perSet};
if(dest)require('node:fs').writeFileSync(dest,JSON.stringify(result));
else console.log({...result,perSet:undefined});
