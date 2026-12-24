'use strict';
const {X,match,start}=require('./run-audit.cjs');
const n=Number(process.argv[2]||1000);
for(const t of [6,7]){
  const book={};
  let wins=0;
  for(let i=0;i<n;i++){
    const s=start(i,'bone');
    s.run.tier=t;
    s.run.dice=['silver','lead','jade','starstone','amber','jade2'];
    s.run.fcards=['pickpocket','falling_star','vanguard_f'].map(id=>({id,tier:2}));
    const g=match(s,X.RUNGS[t],null,{threshold:500,left:2,act:true},'late/'+i,{});
    wins+=Number(g.win);
    for(const k of new Set([...g.oCards,...g.oF.map(c=>c.id)])){
      const r=book[k]??=[0,0];r[0]++;r[1]+=Number(g.win);
    }
  }
  console.log(X.RUNGS[t].name,wins,'of',n,'player wins');
  console.table(Object.fromEntries(Object.entries(book).map(([k,[draw,wins]])=>[k,{draw,playerWinPct:+(100*wins/draw).toFixed(1)}])));
}
