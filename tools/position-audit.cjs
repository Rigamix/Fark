'use strict';
// One real campaign supplies the loadout and wallet at every first boss.
// Replay each observed position with the same dice streams. The alternate
// counters are *controlled comparisons*, not reported as shelf availability.
// Usage: node tools/position-audit.cjs hands|prices count offset out.json push
const {run,match,X}=require('./run-audit.cjs');
const [job='hands',n='200',offset='931111',output,policy='push']=process.argv.slice(2);
if(!['hands','prices'].includes(job))throw Error('Unknown trial '+job);
const result={job,n:+n,offset:+offset,policy,positions:{},summary:{}};
const order=['bone','vagabond','obsidian','iron','flint','silver','lead','amber','jade','starstone'];
function record(into,k,g,control,cost=0){
  const row=into[k]??={n:0,wins:0,up:0,down:0,cost:0,opp:0,player:0};
  row.n++;row.wins+=+g.win;row.up+=+(g.win&&!control.win);row.down+=+(!g.win&&control.win);
  row.cost+=cost;row.opp+=g.oPts;row.player+=g.pPts;
}
function trial(source,i,pol,key){
  const tier=X.TIERS[i],name=X._bossKey(tier.boss),raw=JSON.stringify(source);
  const byBoss=result.positions[name]??={};
  function load(){
    const copy=JSON.parse(raw);X.set(copy,null);return copy;
  }
  const play=s=>match(s,X._bossFor(tier,s.run),null,pol,key,{});
  const control=play(load());
  record(byBoss,'actual',control,control);
  if(job==='hands'){
    for(const [j,hand] of X.BOSS_HANDS[name].entries()){
      const s=load();s.run.bossHands[name]=j;
      const g=play(s);
      record(byBoss,j+' '+hand[1],g,control);
    }
  }else{
    // Match material comparisons to the same slot and the same run. All
    // the ordinary purchase checks apply, including wallet and live stock.
    // Never silently overwrite an enchant. Do not invent extra Starstones.
    const r=source.run;
    const low=r.dice.map((m,j)=>j).filter(j=>!r.dieEnch[j]).sort((a,b)=>order.indexOf(r.dice[a])-order.indexOf(r.dice[b]))[0];
    if(low==null)return;
    for(const mat of order.slice(1)){
      if(!r.diceStock[mat]||order.indexOf(mat)<=order.indexOf(r.dice[low]))continue;
      const s=load();
      s.run._shopRoll={version:1,tier:i,sold:{},order:[mat]};
      const q=X._shopQuote(mat);
      if(!q||q.price>r.gold)continue;
      const sale=X._shopBuyDie(q,low);
      if(!sale.ok)throw Error('checkout '+mat+' '+sale.reason);
      const g=play(s);
      record(byBoss,mat,g,control,sale.price);
      record(result.summary,mat,g,control,sale.price);
    }
  }
}
const campaign=run(+n,policy,+offset,null,trial);
result.clears=campaign.nights.at(-1).clear||0;
if(output)require('node:fs').writeFileSync(output,JSON.stringify(result));
else console.log(result);
