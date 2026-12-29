'use strict';
const assert=require('node:assert/strict');
const R=require('../assets/fark/rolls.js');
const T=require('../assets/fark/turns.js');
const B=require('../assets/fark/bank.js');
let layouts=0;
for(let n=1;n<=6;n++){
  const all=Array.from({length:n},(_,lane)=>({lane}));
  for(let busy=0;busy<1<<n;busy++){
    const held=all.filter(d=>busy&(1<<d.lane));
    const open=R.seats(n,held);
    for(let marks=0;marks<1<<n;marks++){
      const due=all.filter(d=>marks&(1<<d.lane));
      const blocked=R.cuts(open,[...due,...due,{lane:n}]);
      const left=R.seats(n,held,blocked);
      assert.equal(blocked.length,new Set(blocked).size);
      assert.deepEqual(blocked,open.filter(l=>marks&(1<<l)).slice(0,Math.max(0,open.length-1)));
      assert.equal(left.length+blocked.length+held.length,n);
      if(open.length)assert(left.length);
      assert.deepEqual(R.cuts(open,due,1),[]);
      const row=all.map(d=>({...d,kept:held.includes(d),val:0}));
      R.forecast(row,left,left.map(l=>l+1));
      assert.deepEqual(row.map(d=>d.val),all.map(d=>left.includes(d.lane)?d.lane+1:0));
      layouts++;
    }
  }
}
const snares=[{lane:1,x2:true},{lane:2}];
assert.deepEqual(R.snare(101,[{lane:1},{lane:2}],snares),{points:12,hits:snares});
assert.deepEqual(R.snare(101,[{lane:0}],snares),{points:101,hits:[]});
assert.deepEqual(R.snare(0,[{lane:1}],snares),{points:0,hits:[]});
assert(R.triple([1,2,1,1].map(val=>({val}))));
assert(!R.triple([1,2,1,2].map(val=>({val}))));
const tick=R.landing(180,250);
for(const [now,visible,still,event='wait'] of [
  [0,true,false],[120,true,false],[300,false,true],[9000,true,false],
  [9130,true,false,'recover'],[9500,true,false],[9600,true,true],
  [9710,true,true],[9900,false,true],[12000,true,true],[13000,true,true],
  [13120,true,true],[13130,true,false],[13200,true,true],[13380,true,true,'land'],
  [13400,true,false,'done']])assert.equal(tick(now,visible,still),event);
let state={},t=T.create(()=>state);
for(const actor of ['p','o']){
  const scope=t._beginTurn(state,actor);
  assert(!t.beginRoll(actor==='p'?'o':'p'));
  let prior;
  for(let i=1;i<=100;i++){
    const ticket=t.beginRoll(actor);assert.equal(ticket.number,i);
    assert(!t.ownsRoll(prior));assert(!t.claimRoll(prior));
    assert(t.claimRoll(ticket));assert(!t.claimRoll(ticket));
    prior=ticket;
  }
  scope.settled=true;assert(!t.beginRoll(actor));assert(!t.ownsRoll(prior));
  assert(t._finishTurn(scope));
}
const scope=t._beginTurn(state,'p'),ticket=t.beginRoll('p');
state={};assert(!t.claimRoll(ticket));assert(!t._finishTurn(scope));
const saved={_playerQuickHandsArmed:true,turnRollCount:3,_ovDie:{lane:4},_oEnchArr:[{face:5}],_endReason:'cap'};
for(const next of ['yielding','won','lost']){
  const src=structuredClone(saved),b=T.snapshot(src,next),dst={};
  src._ovDie.lane=0;src._oEnchArr[0].face=1;
  assert.equal(T.restore(dst,b),next);assert.deepEqual(dst,saved);
  dst._ovDie.lane=0;assert.equal(b.state._ovDie.lane,4);
}
assert.throws(()=>T.snapshot({},'rolling'));
assert(!R.allowance(3,3,true));assert(R.allowance(3,3,false));
let count=0;
const replay=R.repeatable(()=>++count);
const first=replay(),second=replay();
assert.deepEqual([first(),first(),second(),second(),second(),first(),count],[1,2,1,2,3,3,3]);
const fail=()=>assert.fail('Unexpected random draw');
const dice=[{val:2,_frozen:true},{val:3,committed:true},{val:4,kept:true},{val:2},{val:4},{val:3}];
const original=structuredClone(dice);
for(let roll=1;roll<=4;roll++)for(const warm of [true,false]){
  const active=roll<=(warm?3:1);
  const ops=R.opening(dice,{roll,warm,ghost:true,thumb:true,loaded:true,streak:true},active?()=>0:fail,B.hotStreak);
  assert.deepEqual(ops.map(op=>op.val),active?[1,5,5]:[]);
  assert.deepEqual(ops.map(op=>dice.indexOf(op.die)),active?[3,4,5]:[]);
  assert.deepEqual(dice,original);
}
assert.deepEqual(R.opening(dice,{roll:1,thumb:true},()=>.75,B.hotStreak),[]);
assert.deepEqual(R.opening(dice,{roll:1,streak:true},()=>.3,B.hotStreak).map(x=>x.val),[1,5]);
const api={card:()=>({}),npc:id=>id==='challenge'?{effect:{mechanic:'challenge',threshold:600,penalty:100}}:null,
  cap:()=>1,name:id=>id,regular:[],power:c=>c.power,rule:()=>false,floor:500};
function outlook(base,s={},rules=api){
  const g={pPts:500,oPts:1000,target:1500,oppTurnCount:3,pCards:[],oCards:[],oF:[],pF:[],npcCardState:{},...s};
  const original=structuredClone(g);
  const v=R.outlook(g,{base,actor:'o',rolls:1,first:1,keeps:[{vals:[1]}]},rules,B.plan);
  assert.deepEqual(g,original);
  return v;
}
const victory=outlook(425,{oCards:['opening_shot']});
assert(!R.readStars({...victory,bank:true},1,false));
const peek={payable:true,bank:true};
assert(R.readStars(peek,2,false));assert(!R.readStars(peek,2,true));
assert(!R.readStars(peek,3,false));assert(R.readStars({...peek,bank:false},3,false));
for(const effect of [{held:true},{capped:true},{mending:true},{payable:false}])assert(!R.readStars({...peek,...effect},1,false));
assert(R.sweepPreview([{committed:true},{sel:true}]));
assert(!R.sweepPreview([{sel:true},{}]));assert(!R.sweepPreview([{committed:true}]));
assert(victory.win);assert(R.decide(victory,{sweep:true},fail));
assert(!R.decide(victory,{mending:true},fail));
assert(!outlook(1600,{_oSacPot:1600}).win);
assert(outlook(2100,{_oSacPot:1600}).win);
const held=outlook(500,{_tabArmedVsOpp:true});
assert(held.payable&&held.held&&!held.win);
const denied=outlook(450,{}, {...api,rule:id=>id==='last_call'});
assert(!denied.payable);assert(!R.decide(denied,{},fail));
assert(R.decide(denied,{capped:true},fail));assert(!R.decide(denied,{capped:true,sweep:true},fail));
const flip={id:'double_or_nothing',power:.5,state:{armed:true}};
assert(!outlook(500,{oF:[flip]}).win);
assert(!outlook(500,{oF:[flip],pCards:['challenge'],target:1250}).win);
assert(outlook(500,{oF:[flip],pCards:['challenge'],target:1200}).win);
assert(!R.decide(held,{},stake=>{assert.equal(stake,500);return false;}));
console.log({layouts,pass:true});
