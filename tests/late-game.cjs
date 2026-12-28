'use strict';
const assert=require('node:assert/strict');
const {X,start}=require('../tools/run-audit.cjs');
const R=X.FarkRules,B=X.FarkBank;
function setup(kindred){
  const s=start(0,'bone');
  s.run.gold=3000;
  const g={pPts:0,oPts:0,pCards:[],oCards:[],oF:[],pF:[],turnNum:1,pTurns:1,oppTurnCount:0,pool:[],_enchArr:s.run.dieEnch,_tell:kindred?{id:'kindred'}:null};
  X.set(s,g);
  function buy(k,i,face=1){X._gbEnchantApply(k,i,face,null,true);}
  function keep(lane){
    const d={lane,mat:'bone',ench:g._enchArr[lane],val:1};
    g.pool.push(d);
    assert.equal(X._iconFire(d,'p'),0);
    d.committed=true;
    return d;
  }
  return {s,g,buy,keep};
}
{
  setup(false);
  for(const {id} of X.DICE_TYPES){
    const plain=X._enchFaces(id,null);
    for(const face of X._iconFaces(id)){
      assert.ok(face===1||face===5);
      assert.deepEqual(X._enchFaces(id,{t:'tithe',face}),plain,id);
    }
    assert.deepEqual(X._enchFaces(id,{t:'quicksilver'}),plain,id);
  }
}
{
  // A player can change their mind about a paid enchant, even on a full set.
  const {s,buy}=setup(false);
  s.run.gold=85;
  assert.equal(X._enchantOffer('ward').reason,'Need 40 more gold');
  s.run.gold=X._enchDef('ward').price+5*X._enchDef('quicksilver').price-75;
  buy('ward',2);
  assert.equal(X._enchantOffer('ward').reason,'One Ward per set');
  assert.deepEqual(X._enchantOffer('tithe').eligible,[true,true,true,true,true,true]);
  [0,1,3,4,5].forEach(i=>buy('quicksilver',i));
  assert.equal(X._enchantOffer('tithe').eligible[5],true);
  assert.equal(X._enchantOffer('quicksilver').reason,'Need 75 more gold');
  s.run.gold=X._enchDef('quicksilver').price;buy('quicksilver',5);
  assert.equal(s.run.gold,0);
  assert.equal(X._enchantOffer('tithe').reason,'Need 100 more gold');
  assert.equal(X._enchantOffer('ward').reason,'One Ward per set');
  s.run.gold=800;
  const offer=X._enchantOffer('fog',true);
  assert(offer.eligible.every(Boolean));
  assert.equal(X._enchantOffer('quicksilver').eligible.filter(Boolean).length,1);
  const apply=(q)=>X._gbEnchantApply('fog',2,q?.face??5,null,true,q);
  assert(!apply(null));
  s.run.dieEnch[2].face=5;
  assert(!apply(offer.quote),'Changed since inspection');
  s.run.dieEnch[2].born=true;
  assert.equal(X._enchantOffer('fog').eligible[2],false);
  assert(!apply(X._enchantOffer('fog',true).quote));
  assert.equal(s.run.gold,800);
  delete s.run.dieEnch[2].born;
  const q=X._enchantOffer('fog',true).quote;
  assert(apply(q));
  assert(!apply(q));
  assert.equal(s.run.gold,800-X._enchDef('fog').price);
  assert.deepEqual(s.run.dieEnch[2],{t:'fog',face:q.face});
  assert.equal(X._enchantOffer('ward').reason,'');
  assert.equal(X._enchantOffer('fog').eligible[2],false);
}
for(const boosted of [false,true]){
  const {s,g,buy,keep}=setup(boosted);
  buy('tithe',0);
  buy('ward',0);buy('tithe',9);buy('tithe',2,3);
  assert.equal(s.run.gold,2900);
  assert.equal(X._kindredActive(),boosted);
  const d=keep(0);
  X._iconFire(d,'p');
  assert.equal(s.run.gold,boosted?2940:2920);
  assert.equal(X._dealtEnchant(0),null);
  buy('ward',1);buy('ward',2);
  assert.equal(g._enchArr[2],null);
  keep(1);
  const save=X.FarkRescues.choose(g,{actor:'p',amount:900,turn:1,special:[],phase:'bust'});
  assert.equal(save.points,boosted?600:450);
  buy('snare',2);keep(2);buy('fog',3);keep(3);buy('snuff',4);keep(4);
  g.oppTurnCount=1;
  const marks=X._lmDueList('_snare');
  assert.equal(X.FarkRolls.snare(800,[{lane:0}],marks).points,800);
  assert.equal(X.FarkRolls.snare(800,[{lane:2}],marks).points,boosted?200:400);
  for(const k of ['_snuff','_fog']){
    assert.equal(X._lmDueList(k).length,1);
    X._lmSpend(k);
  }
  g.oppTurnCount=2;
  for(const k of ['_snuff','_fog'])assert.equal(X._lmDueList(k).length,Number(boosted));
  X._lmBustDisarm();
  assert.equal(X._lmDueList('_fog').length,0);
}
{
  const {s,g,buy}=setup(true);
  buy('tithe',0);
  assert.equal(X._kindredActive(),true);
  g._enchArr=g._enchArr.slice(1); // Whisper takes the marked die, but only for this match.
  assert.equal(X._kindredActive(),false);
  assert.match(X._seatRule(g._tell),/Play as usual/);
  X.set(s,null);
  assert.match(X._seatRule(g._tell),/Gold pays 40g/);
}
{
  const {s,g,buy}=setup(true);
  buy('quicksilver',2);buy('quicksilver',1);
  assert.equal(X._kindredActive(),false);
  buy('tithe',0);buy('tithe',3);
  g.pool=[3,2,1,0].map(lane=>({lane,ench:g._enchArr[lane],val:1,committed:lane===3}));
  assert.equal(X._quickTarget().lane,1);
  const loaded=JSON.parse(JSON.stringify(g));
  X.set(s,loaded);
  X._restoreCharges({wings:[1],marks:[3]});
  assert.equal(X._quickTarget().lane,2);
  loaded._qsUsed.push(X._quickTarget().ench);
  assert.equal(X._quickTarget(),undefined);
  assert.equal(X._dealtEnchant(3),null);
  assert.equal(X._dealtEnchant(0),loaded._enchArr[0]);
  assert.equal(loaded.pool[0].ench,loaded._enchArr[3]);
  assert.equal(R.markPair('slow_cook',loaded._enchArr).mark,'quicksilver');
  assert.deepEqual([...R.markPartners(loaded._enchArr)],['transmute','slow_cook']);
}
for(const [n,reward] of [300,300,300,300].entries()){
  assert.equal(R.hotReward(n,false,5),reward);
  assert.equal(R.hotReward(n,false,6),reward);
}
for(const id of ['the_quiet_decree','the_oath_npc']){
  const state={pPts:0,oPts:0,target:5000,turnNum:1,oppTurnCount:1,pCards:[],oCards:[id],pF:[],oF:[],npcCardState:{}};
  const api={card:X.getCard,npc:X.getNpcCard,cap:X._useCap,regular:[],name:id=>id,rule:()=>false,power:c=>0,floor:500};
  const input={base:800,actor:'p',rolls:2,first:1,keeps:[{vals:[1,5,5]}],free:3};
  for(const amount of id==='the_quiet_decree'?[600,600,800]:[640,640,640]){
    const before=JSON.stringify(state);
    B.quote(state,input,api);
    const v=B.plan(state,input,api,()=>1);
    assert.equal(JSON.stringify(state),before);
    assert.equal(v.patch.pPts-state.pPts,amount);
    assert.equal(v.patch.oPts-state.oPts,800-amount);
    Object.assign(state,v.patch);
  }
}
console.log('Late game rules passed');
