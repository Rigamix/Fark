'use strict';
const assert=require('node:assert/strict');
const {X,start,stream}=require('../tools/run-audit.cjs');
const P=require('../assets/fark/regulars.js');
X.Math.random=stream('house');
const pool=new Set(Array.from({length:300},()=>X._rollSealTell(0)));
assert.deepEqual([...pool].sort(),['mending','steeped']);
for(let i=1;i<8;i++)for(let j=0;j<100;j++)assert(!['kindred','zero_hour'].includes(X._rollSealTell(i)));
const s=start(3,'amber'),r=s.run;
X._ensureNight();
const n=r.night,k=n.handicapSeat;
n.sealTell='zero_hour';n.seatsPlayed[k]=true;
X._ensureNight();assert.equal(n.sealTell,'zero_hour');
n.seatsPlayed[k]=false;
X._ensureNight();assert.equal(n.sealTell,'mending');
assert.equal(n.prizeSeed,'zero_hour');
function loss({route={},g={},left=true}={}){
  const s={run:{tier:1}};
  const roster=['Rask','Nell','Twill','Pell'].map(_art=>({_art}));
  roster.forEach(p=>P.dress(s,p));
  s.run.night={roster,seatsPlayed:[true,false,!left,true],handicapSeat:1};
  const game={_featHotDiceCount:1,pPts:2400,oPts:2600,rung:roster[0],...g};
  P.finish(s,game,{seatIdx:0,win:false,...route},10,15);
  return {s,game,roster};
}
for(const options of [{route:{practice:true}},{route:{isBoss:true}},{route:{win:true}},{g:{_fled:true}},{g:{_featHotDiceCount:0}},{g:{_forKeeps:true}},{left:false}]){
  assert(!loss(options).game._roundGuest);
}
const round=loss();
assert.equal(round.game._roundGuest,'Twill');
const guest=JSON.parse(JSON.stringify(round.roster[2]));
assert.equal(P.stake(guest,15,100,false),0);
assert.equal(P.stake(guest,15,100,true),0);
assert.equal(P.bonus(guest),5);
assert.equal(P.table('Twill',0,guest._visit),'patron_bread_and_ale');
round.s.run.night.seatsPlayed[3]=false;
const replay={...round.game,_roundGuest:null,_metRegular:false};
P.finish(round.s,replay,{seatIdx:0,win:false},10,15);
assert(!replay._roundGuest);
assert(!P.paid(round.roster[3]));
console.log('Opening rules, save migration, hosted game and one-round limit passed');
