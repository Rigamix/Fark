'use strict';
// Matched deals. Change ONE card, for one seat, with the same six materials,
// opponent and per-turn streams. Deliberately no shop, gifts or boss trophies.
const fs=require('node:fs');
const {X,start,match,stream}=require('./run-audit.cjs');
const ids=X.FAM_CARDS.filter(c=>X._famDraftable(c)&&c.fam!=='tavern').map(c=>c.id);
const [n='100',tier='1',file,seat='p',offset='0',...pick]=process.argv.slice(2);
if(!['p','o'].includes(seat)||![1,2,3].includes(+tier)||!(+n>0))throw Error('n tier output seat offset');
const include=pick.length?ids.filter(id=>pick.includes(id)):ids;
if(!include.length)throw Error('No cards');
const onlyJade=process.env.FARK_JADE==='1';
const results=Object.fromEntries(['empty',...include].map(id=>[id,{deals:0,wins:0,turned:0,lost:0,plays:0,spent:0,pts:0,bust:0,hot:0,turns:0,peak:0}]));
const pol=process.env.FARK_PUSH==='2'?{act:true,threshold:1150,left:0,push:true}:process.env.FARK_PUSH==='1'?{act:true,threshold:800,left:1,push:true}:{act:true,threshold:500,left:2};
for(let i=+offset;i<+offset+(+n);i++){
  const key='paired/'+i;
  const level=onlyJade?2+i%2:1+i%4;
  const s0=start(i,'bone');s0.run.tier=level;
  X.Math.random=stream(key+'/match');
  const pat=X.generatePatron(level,X._PERSONA_KEYS[i%6]);
  const mats=[['bone','bone','bone','bone','bone','amber'],
    ['bone','bone','bone','iron','silver','jade'],
    ['vagabond','bone','jade','lead','amber','bone'],
    ['bone','iron','obsidian','bone','starstone','silver']][level-1];
  // A common target, dice and neutral opponent make both directions useful.
  pat.dice=mats.slice();pat.fcards=[];pat.target=5000;
  let baseline;
  for(const [id,stat] of Object.entries(results)){
    if(!onlyJade&&X.famDef(id)?.needs?.includes('jade')&&!mats.includes('jade'))continue;
    const s=start(i,'bone');s.run.tier=level;s.run.dice=mats.slice();
    const cards=id==='empty'?[]:[{id,tier:Math.min(+tier,X.famMaxTier(X.famDef(id)))}];
    if(seat==='p')s.run.fcards=cards;
    const st={},g=match(s,{...pat,fcards:seat==='o'?cards:[]},null,pol,key,st);
    const won=seat==='p'?g.win:!g.win;
    if(id==='empty')baseline=won;
    if(cards.length&&g[seat+'F'][0]?.id!==id)throw Error('Card did not reach '+seat+': '+id);
    stat.deals++;
    const used=cards.length?(X.famDef(id).charges?.[cards[0].tier-1]||0)-g[seat+'F'][0].charges:0;
    if(used>0)stat.plays++;
    stat.spent+=used;stat.wins+=+won;stat.pts+=g[seat+'Pts'];
    stat.turned+=+(!baseline&&won);stat.lost+=+(baseline&&!won);
    stat.turns+=g[seat+'Turns'];stat.bust+=st[seat==='p'?'bust':'oppBust']||0;
    stat.hot+=st[seat==='p'?'hot':'oppHot']||0;
    stat.peak=Math.max(stat.peak,st.peak||0);
  }
}
if(file)fs.writeFileSync(file,JSON.stringify({n:+n,tier:+tier,offset:+offset,seat,pol,results}));
const ratio=(v,t)=>(v*100/t).toFixed(1);
for(const [id,s] of Object.entries(results).filter(([,s])=>s.deals).sort((a,b)=>b[1].wins/b[1].deals-a[1].wins/a[1].deals)){
  console.log(id.padEnd(18),ratio(s.wins,s.deals),ratio(s.turned-s.lost,s.deals),ratio(s.plays,s.deals),(s.spent/s.deals).toFixed(2));
}
