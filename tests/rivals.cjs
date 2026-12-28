'use strict';
const assert=require('node:assert/strict');
const {X}=require('../tools/run-audit.cjs');
const H=X.FarkHabits, Ink=require('../assets/fark/score-ink.js');
const roster=[...X.PT_ART_POOL,...X.RUNGS.map(X._bossKey)];
assert.deepEqual(new Set(H.names),new Set(roster));
const base={left:4,turn:1,pot:300,target:3300,roll:1,dare:.2,gap:0,lastPlayer:350,lastOwn:800,ones:1};
assert.equal(H.choose('finnick',{...base,cards:[{id:'pickpocket'}]}).bank,true);
assert.equal(H.choose('finnick',{...base,cards:[{id:'pickpocket',broken:true}]}).bank,false);
assert.equal(X.FarkRegulars.rematch('Twill',{sawSweep:true},base).bank,true);
let cases=0;
for(const name of roster){
  let call;
  for(const left of [1,2,3,4,5])for(const pot of [150,250,350,400,500,650,850])
  for(const roll of [1,2,3])for(const gap of [-350,0,350]){
    const s={...base,roll,left,pot,gap,ones:left<4?2:0,turn:4,pair:left<4,triple:left<=3};
    const move=H.choose(name,s);
    cases++;
    if(!move)continue;
    call=move;
    assert.equal(typeof move.bank,'boolean');
    assert(move.line&&move.alt&&move.line!==move.alt);
    if(!move.bank&&left<3)assert(['Rask','grog'].includes(name)&&left===2&&pot<=500);
    for(const block of [{left:0},{final:true},{urgent:true},{pot:1200},{gap:-1200}])
      assert.equal(H.choose(name,{...s,...block},move),null);
  }
  assert(call,name);
}
assert(H.choose('Twill',base).bank);
assert(!H.choose('Rask',{...base,left:2}).bank);
assert(H.choose('Dunstan',{...base,triple:true}).bank);
assert(H.choose('grog',{...base,pot:500,left:2}).bank);
assert(!H.choose('grog',{...base,pot:500,left:2,turn:6}).bank);
const bank={pts:500,left:2,sel:[1,1,1,5].map(val=>({val})),isTriple:true};
const press={...bank,pts:450,left:3,sel:bank.sel.slice(0,3)};
assert.equal(H.select('Twill',[bank,press])[0],bank);
assert.equal(H.select('Dunstan',[bank,press])[0],press);
assert.equal(H.select('Dunstan',[bank,{...press,splitsGroup:true}])[0],bank);
assert.equal(H.select('Dunstan',[{...bank,left:0},press])[0].left,0);
assert.deepEqual([0,699,700,1399,1400,2199,2200].map(Ink.heat),[0,0,1,1,2,2,3]);
const result={status:'banked',net:1300,total:1300},before={deficit:850,record:900},after={target:3300,pPts:1800,oPts:1350};
assert.equal(Ink.milestone(result,before,after),'BACK IN FRONT');
assert.equal(Ink.milestone(result,{...before,deficit:200},after),'NEW BEST BANK');
assert.equal(Ink.milestone(result,{deficit:200,record:1300},after),'');
assert.equal(Ink.milestone(result,{deficit:200,record:0},after),'');
for(const change of [{status:'held'},{status:'refused'},{net:700},{flips:[{}]},{note:'Tab'}])
  assert.equal(Ink.milestone({...result,...change},before,after),'');
console.log({rivals:roster.length,cases});
