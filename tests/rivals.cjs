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
// A card's plan depends on a live charge and the actual committed row.
const active=(id,charges=1)=>({id,charges});
const keep=H.readKeep([{val:1,lane:1}],[{val:1,lane:3}]);
assert.deepEqual(keep,{lead:false,honey:true,savable:true});
assert.deepEqual(H.readKeep([{val:4,lane:0}],[]),{lead:true,honey:false,savable:false});
for(const boss of ['mabel','brutus','whisper']){
  const state={...base,...keep,pot:600,pair:true,triple:true};
  assert.equal(H.choose(boss,{...state,cards:[active('honeytrap')]}).bank,false);
  assert.equal(H.choose(boss,{...state,cards:[active('honeytrap',0)]}).bank,true);
  assert.equal(H.choose(boss,{...state,cards:[active('honeytrap')],final:true}),null);
}
assert.equal(H.choose('grog',{...base,pot:450,cards:[{id:'double_or_nothing',state:{armed:true}}]}).bank,true);
assert.equal(H.choose('ambrose',{...base,pot:800,lastPlayer:750,cards:[active('falling_star',0)]}).bank,false);
assert.equal(H.choose('ambrose',{...base,pot:800,lastPlayer:750,cards:[]}).bank,true);
assert.equal(H.choose('aldric',{...base,gap:-1100,target:9800,pot:650,cards:[active('reprisal',0)]}).bank,true);
const free=[1,3,4].map((val,lane)=>({lane,val,mat:'bone'}));
const flick={cards:[active('steady_hand')],free,keep:[free[0]],score:100};
assert.equal(X.FarkRivals.choose({...flick,patron:'mabel',bank:400}),null);
assert(X.FarkRivals.choose({...flick,patron:'mabel',bank:350}));
assert(X.FarkRivals.choose({...flick,patron:'aldric',bank:400}));
// Charge conservation follows the visible dice. A record-chasing final
// throw overrides these habits, never the legality and payment gates.
const hand=(...values)=>values.map((val,lane)=>({lane,val,mat:'bone'}));
for(const [patron,id] of [['brutus','newtons_cradle'],['grog','domino'],['aldric','magnet'],['finnick','juggler'],['corvus','counterfeit']]){
  const free=hand(1,5,3);
  const s={cards:[active(id)],free,keep:[free[0],free[1]],patron,score:150,trail:X.FarkRules.trail};
  assert.equal(X.FarkRivals.choose(s),null,patron);
  assert(X.FarkRivals.choose({...s,turnsLeft:1}),patron);
  const scored=hand(1,2,2,3,4);
  const good=X.FarkRivals.choose({...s,turnsLeft:3,free:scored,keep:scored.slice(0,1)});
  assert(good,patron);
  assert(good.dice.every(d=>scored.includes(d)));
}
const serve={...base,savable:true,roll:1,left:4,pot:400};
assert.match(H.choose('Mudge',{...serve,cards:[active('preserve')]}).line,/rides/);
assert(!H.choose('Mudge',{...serve,cards:[active('preserve',0)]}).bank);
assert(!H.choose('Dunstan',{...base,roll:2,triple:true,cards:[active('short_fuse')]}).bank);
assert(H.choose('Rask',{...base,left:2,rule:'vulture',pot:450}).bank);
assert(!H.choose('Rask',{...base,left:2,rule:'classic',pot:450}).bank);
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
