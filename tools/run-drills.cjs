'use strict';
const {X,start,stream,match}=require('./run-audit.cjs');
// Enumerate face *slots*, not distinct values. Duplicates carry real weight.
function single(mat){
  const faces=X._rollTable(mat,{mat}),ms=['bone','bone','bone','bone','bone',mat];
  const stats={hands:0,bust:0,sweep:0,total:0,star:0,triple:0};
  for(let k=0;k<6**5;k++)for(const v of faces){
    const vs=ms.map((_,j)=>j===5?v:1+Math.floor(k/6**j)%6);
    const r=X.score.best(vs,[],0,{},ms,ms.map(()=>null));
    stats.hands++;stats.total+=r.total;
    if(!r.total)stats.bust++;
    if(r.used.every(Boolean))stats.sweep++;
    if(r.used[5])stats.star+=X._starstonePay([{mat}]);
    if(r.hand?.isTriple)stats.triple++;
  }
  return stats;
}
function shelves(n){
  const freq={},seen={},orders={},prices=[100,120,140,180,200,500,700];
  for(let i=0;i<n;i++){
    const s=start(i);
    X.Math.random=stream('stock/'+i);
    const list=X._shopOfferMats();
    const floor=Math.min(...list.map(m=>X._dicePrice(m)));
    for(const p of prices)freq[p]=(freq[p]||0)+(floor<=p);
    for(const m of list)seen[m]=(seen[m]||0)+1;
    for(const m of s.run._shopRoll.order)orders[m]=(orders[m]||0)+1;
  }
  return {n,freq,seen,orders};
}
function trials(n,scenario){
  const rows={};
  for(let i=0;i<n;i++){
    const pol={threshold:500,left:2,act:true};
    function test(label,dice,cards,boss,change={}){
      const s=start(i,'bone');s.run.tier=boss??0;s.run.dice.splice(6-dice.length,dice.length,...dice);
      s.run.fcards=cards.map(id=>({id,tier:1}));
      X.Math.random=stream('trial/'+i);
      X._ensureNight();
      const opponent=boss==null?s.run.night.roster.find((x,j)=>j!==s.run.night.handicapSeat):{...X.RUNGS[boss],...change};
      const st=rows[label]??={wins:0};
      const g=match(s,opponent,null,pol,'trial/'+i+'/match',st);
      st.wins+=+g.win;
    }
    if(scenario==='boss'){
      const cards=['pickpocket','falling_star','vanguard_f'];
      const dice=['silver','lead','jade','starstone','amber','flint'];
      for(let j=0;j<3;j++){
        const d=dice.slice();
        if(!j)d[3]='silver';
        if(j===2)d[2]='starstone';
        test('aldric'+j,d,cards,5);
        test('ambrose'+j,d,cards,7);
      }
    }else{
      test('bone',[],[]);
      for(const [m,c] of Object.entries(X.FARK_STARTERS))test(m,[m],[c.card]);
      for(const c of ['pickpocket','falling_star','retort','reprisal','steady_hand','slow_cook','short_fuse','transmute',
        'fools_gold_f','double_or_nothing','vanguard_f','stargazer','tamper','encore','preserve','powder_keg'])test('card-'+c,[],[c]);
      for(const m of ['jade','flint','starstone','silver','amber'])test(m+'Only',[m],[]);
      test('jadeBloom',['jade'],['bloom']);test('jadeCultivate',['jade'],['cultivate']);
      test('starFall',['starstone'],['falling_star']);
      test('twoStars',['starstone','starstone'],[]);
    }
  }
  return rows;
}
const [mode='stock',count='1000',dest]=process.argv.slice(2);
const data=mode==='stock'?shelves(+count):mode==='faces'?
  Object.fromEntries(X.DICE_STORE.map(d=>[d.mat,single(d.mat)])):trials(+count,mode);
if(dest)require('node:fs').writeFileSync(dest,JSON.stringify(data));
if(mode==='stock'||mode==='faces')console.log(data);
else console.table(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,[v.wins,Math.round(v.paid/v.turns)]])));
