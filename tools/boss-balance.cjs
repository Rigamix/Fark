'use strict';
// Compare whole runs and paired first attempts. Change only one die per hand.
// Swap the other version in memory only, before starting a separate campaign.
const assert=require('node:assert/strict');
const {X,match,run}=require('./run-audit.cjs');
const n=Number(process.argv[2]||200),offset=Number(process.argv[3]||81500);
const policies=process.argv.slice(4);
if(!policies.length)policies.push('steady','cautious','push');
const edits=[
  ['grog',2,3,'iron','bone'],
  ['mabel',1,1,'bone','amber'],
  ['finnick',1,3,'bone','amber'],
  ['brutus',1,1,'bone','jade'],
  ['whisper',1,1,'bone','starstone'],
];
function set(version,only){
  for(const [id,hand,lane,oldValue,newValue] of edits){
    if(only&&only!==id)continue;
    const row=X.BOSS_HANDS[id][hand],parts=row[0].split(' ');
    assert([oldValue,newValue].includes(parts[lane]));
    parts[lane]=version==='before'?oldValue:newValue;
    row[0]=parts.join(' ');
  }
}
function totals(result){
  const sum=name=>result.nights.reduce((a,r)=>a+(r[name]||0),0);
  return {runs:result.n,clears:result.nights.at(-1).clear||0,matches:sum('matches'),turns:sum('turns'),
    busts:sum('bust'),jackpots:sum('jackpot'),cameBack:sum('cameBack'),behind:sum('behind'),first:result.nights.map(row=>[row.firstWin,row.first])};
}
for(const policy of policies){
  const paired={};
  set('before');
  const before=run(n,policy,offset,null,(s,i,pol,key)=>{
    const tier=X.TIERS[i],boss=X._bossKey(tier.boss),edit=edits.find(([id])=>id===boss);
    if(!edit)return;
    const [,hand]=edit;
    const data=JSON.stringify(s);
    const h=paired[boss]??={attempts:0,old:0,new:0,helped:0,hurt:0,others:Array(X.BOSS_HANDS[boss].length-1).fill(0)};
    function play(j,change=false){
      const copy=JSON.parse(data);
      X.set(copy,null);
      copy.run.bossHands[boss]=j;
      if(change)set('after',boss);
      const rival=X._bossFor(tier,copy.run);
      if(change)set('before',boss);
      return match(copy,rival,null,pol,key,{}).win;
    }
    const a=play(hand),b=play(hand,true);
    h.attempts++;h.old+=+a;h.new+=+b;h.helped+=+(!a&&b);h.hurt+=+(a&&!b);
    X.BOSS_HANDS[boss].map((_,j)=>j).filter(j=>j!==hand).forEach((j,k)=>h.others[k]+=+play(j));
  });
  set('after');
  const after=run(n,policy,offset);
  console.log(JSON.stringify({policy,offset,paired,before:totals(before),after:totals(after)}));
}
