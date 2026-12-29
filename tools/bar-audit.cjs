'use strict';
// Replay complete visits to the bar. The pilots can identify scoring dice
// and combinations, but see no future rolls. Include retries in all lengths.
const {X,match,start,stream}=require('./run-audit.cjs');
const opening=require('../assets/fark/opening.js');
const policies={
  careful:{threshold:300,left:3},
  steady:{threshold:500,left:2},
  bold:{push:true,threshold:800,left:1},
  singles:{threshold:100,left:5},
};
function audit(n,offset,pol,settings={}){
  const rounds=[],trips=[],rolls=[],turns=[];
  let clean=0;
  for(let i=offset;i<offset+n;i++){
    const state=start(i,'bone'),stat={};
    state.learnedAtBar=!!settings.returning;
    opening.start(state,X.PT_ART_POOL,stream('guests/'+i));
    let games=0,actions=0;
    while(state.run.bar&&games<32){
      const bar=state.run.bar,step=bar.won.length,seat=step<2?step:-1;
      const {rung}=opening.deal(bar,seat);
      Object.assign(rung,settings[step]||{});
      const row=rounds[step]??={attempts:0,wins:0,atLimit:0,first:0};
      const g=match(state,rung,null,pol,'bar/'+i+'/'+step+'/'+(games-step),stat);
      if(g.pF.length||g.oF.length||g.oCards.length||g.pCards.length)throw Error('Cards at the bar');
      if(games===step&&g.win)row.first++;
      row.attempts++;if(g.win)row.wins++;if(g.cap)row.atLimit++;
      actions+=g.pTurns;
      if(!opening.settle(state,g,g.win))throw Error('Bad bar settlement');
      games++;
    }
    if(!state.run.bar&&games===3)clean++;
    trips.push(games);rolls.push(stat.rolls||0);turns.push(actions);
  }
  const pct=(a,b)=>+(100*a/b).toFixed(1);
  const dist=list=>{
    list.sort((a,b)=>a-b);
    return {median:list[Math.floor(n*.5)],p90:list[Math.floor(n*.9)],avg:+(list.reduce((a,b)=>a+b,0)/n).toFixed(2)};
  };
  return {n,clean:pct(clean,n),games:dist(trips),turns:dist(turns),rolls:dist(rolls),
    seats:rounds.map(x=>({wins:pct(x.wins,x.attempts),limit:pct(x.atLimit,x.attempts),games:x.attempts}))};
}
if(require.main===module){
  const [,,ns='1000',os='12760',cfg='{}']=process.argv;
  for(const [name,pol] of Object.entries(policies))console.log(name,JSON.stringify(audit(+ns,+os,pol,JSON.parse(cfg))));
}
module.exports={audit,policies};
