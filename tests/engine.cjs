'use strict';
// Run with node tests/engine.cjs from the project root.
const assert=require('node:assert/strict');
const R=require(process.cwd()+'/assets/fark/rules.js');
const T=require(process.cwd()+'/assets/fark/turns.js');
const S=require(process.cwd()+'/assets/fark/score.js');
const {resolveSelection:resolve}=S.create({getDie:()=>({}),_archCountIn:()=>0,_stillWaters:()=>false,_matFam:()=>null});
const dice=faces=>faces.map((val,lane)=>Object.freeze({val,lane,mat:'bone'}));
function keep(row,rest,cards=[],actor='p',icons=[],context={}){
  return R.keep({row,rest,cards,actor,icons,context,resolve,locked:0});
}
let rolls=0;
for(let n=1;n<=6;n++)for(let num=0;num<6**n;num++){
  const faces=Array.from({length:n},(_,i)=>1+Math.floor(num/6**i)%6);
  const row=dice(faces),cards=['anchor'];
  const base=resolve(faces,[],0,{},row.map(x=>x.mat));
  const normal=keep(row,row);
  assert.equal(normal.pts,base.total);
  assert.equal(normal.legal,base.total>0);
  const a=keep(row,row,cards),b=keep(row,row,cards,'o');
  assert.equal(a.legal,b.legal);assert.equal(a.pts,b.pts);
  assert.equal(a.result.hand.faces.length,n);
  if(a.legal){
    assert.equal(S.awards(n,a.pts,a.result).reduce((s,x)=>s+x.points,0),a.pts);
    assert(a.result.hand.usedIndices.every(i=>i>=0&&i<n));
  }
  if(row.at(-1).val!==6)assert.equal(a.pts,normal.pts);
  else if(normal.legal)assert.equal(a.pts,normal.pts+600);
  else{
    const rem=keep(row,row.slice(0,-1));
    assert.equal(a.pts,n===1?600:rem.legal?rem.pts+600:-1);
  }
  rolls++;
}
assert.equal(rolls,55986);
const row=dice([1,2,2,5,6]);
assert.equal(keep(row,[row[3],row[4]],['anchor'],'p',[row[0]]).pts,650);
assert.equal(keep(row,[row[1],row[4]],['anchor'],'p',[row[0]]).legal,false);
assert.equal(keep(row,[],[],'p',[row[0]]).legal,false);
assert.equal(keep(row,[],[]).legal,false);
assert.equal(keep(row,row.slice(1,3),['bookends'],'o').legal,false);
assert.equal([...R.selections(dice([1,2,3,4,5,6]))].length,63);
const context=Object.freeze({crowsLuck:true,crowsLuckRemaining:2}),straight=dice([1,2,3,4,5,6]);
for(const actor of ['p','o']){
  const k=keep(straight,straight,[],actor,[],context);
  assert.equal(k.result.context.crowsLuckRemaining,1);
  assert.equal(context.crowsLuckRemaining,2);
}
const facts={chain:0,hunted:false,armed:true};
const cards=['sequence','vanguard','flanks','hot_hand','perfect_storm','triple_hunter'];
const sum=ops=>ops.reduce((s,x)=>s+x.amount,0);
assert.equal(sum(R.extras(straight,straight,cards,facts).ops),2475);
assert.deepEqual(R.extras(straight,straight,cards,facts),R.extras(straight,straight,cards.slice().reverse(),facts));
const triple=dice([5,5,5]);
assert.equal(sum(R.extras(triple,triple,['triple_hunter'],facts).ops),500);
assert.equal(sum(R.extras(triple,triple,['triple_hunter'],{...facts,hunted:true}).ops),0);
const effect=d=>({mechanic:['fang','palm_adjacent',null][d.lane]});
assert.equal(sum(R.relics(triple,[triple[0],triple[2]],effect).map(x=>x.op)),400);
assert.equal(R.relics(triple,triple,()=>null).length,0);
assert(Object.isFrozen(R.recipes.bloom.rules[0]));
assert.throws(()=>R.plan(R.recipes.bloom,{mine:true,facts:{},parameters:{p:[2]}}));
assert.throws(()=>R.plan(R.recipes.cultivate,{mine:true,facts:{growth:NaN,grown:true}}));
for(let tier=1;tier<=3;tier++){
  const fuse=R.plan(R.recipes.short_fuse,{tier,mine:true,parameters:{p:[2,3,4]},facts:{rollCount:3}});
  assert.equal(fuse.multiply,[2,3,4][tier-1]);
  const v=R.plan(R.recipes.vanguard_f,{tier,mine:true,parameters:{p:[200,300,400]},facts:{hitFirst:true}});
  assert.equal(v.add,[200,300,400][tier-1]);
}
let g={phase:'choosing'},calls=0;
const turns=T.create(()=>g);
for(let i=0;i<10000;i++){
  let actor=i%2?'o':'p',scope=turns._beginTurn(g,actor);
  assert(scope);assert(!turns._beginTurn(g,actor));assert.equal(turns.canAct('bank'),actor==='p');
  const done=turns._turnCallback(scope,()=>calls++);done();done();
  assert(turns._finishTurn(scope));assert(!turns._finishTurn(scope));assert(!turns.canAct('roll'));
  turns._turnCallback(scope,()=>calls++)();
}
assert.equal(calls,10000);
const late=turns._turnCallback(turns._beginTurn(g,'p'),()=>calls++,true);
g={};late();assert.equal(calls,10000);
const state={matchDice:straight,numDice:4,_famPreserveAtTurnStart:true,_turnBonusPot:300,_ovDie:{lane:2},_lastCallDrop:137};
const saved=T.snapshot(state,'ready');state._ovDie.lane=4;
const restored={};T.restore(restored,saved);
assert.deepEqual(restored._readyTurn,{pot:300,penalty:1});
assert.equal(restored._ovDie.lane,2);
assert.equal(T.restore({},null),undefined);
const capped={pTurns:8,oTurns:8,pPts:100,oPts:200,target:5000};
for(const turnCap of [6,8,10]){
  for(let i=1;i<=turnCap;i++){
    const state={phase:'choosing',turnNum:i,pTurns:i-1,oTurns:i-1,turnCap};
    assert.equal(T.counter(state),i+'/'+turnCap);
    Object.assign(state,{phase:'opp',turnNum:i+1,pTurns:i});
    assert.equal(T.counter(state,{actor:'p',finished:true}),i+'/'+turnCap);
    assert.equal(T.counter(state,{actor:'o'}),i+'/'+turnCap);
    state.oTurns++;
    assert.equal(T.counter(state,{actor:'o',finished:true}),i+'/'+turnCap);
  }
}
const answer={...capped,turnNum:9,turnCap:8,phase:'idle'};
assert.equal(T.counter(answer),'OVERTIME');
assert.equal(T.counter({...answer,_finalAnswerUsed:true}),'FINAL TURN');
assert.equal(T.counter({...answer,_finalAnswerUsed:true,phase:'opp'}),'OVERTIME');
assert(T.handback(capped,8).changes._finalAnswerUsed);
assert.equal(T.handback({...capped,_finalAnswerUsed:true},8).win,false);
assert.equal(T.handback({...capped,pPts:200},8).changes._otRounds,1);
assert.equal(T.handback({...capped,pTurns:7,_oExtraTurn:true},8).next,'opponent');
console.log({rolls,turns:calls,pass:true});
