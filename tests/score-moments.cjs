'use strict';
const assert=require('node:assert/strict');
const Ink=require('../assets/fark/score-ink.js');
const {X,start}=require('../tools/run-audit.cjs');
start(0,'amber');
function score(v,m=[]){
  return X.score.resolveSelection(v,[],0,{},v.map((_,i)=>m[i]||'bone'),v.map(()=>null));
}
function award(v,m){return Ink.award(score(v,m))}
assert.equal(award([2,2,2]),null);
assert.equal(award([6,2,2],['jade']).name,'Wild triple');
assert.equal(award([6,6,6],['jade']),null);
assert.equal(award([2,2,2],['amber']).name,'Amber triple');
assert.equal(award([6,2,2,2],['jade','amber']).grand,true);
assert.equal(award([2,2,2,2]).grand,false);
assert.equal(award([2,2,2,2,2]).grand,true);
assert.equal(award([1,1,1,1,1,1]).name,'Six of a kind');
assert.equal(award([1,2,3,4,5,6]).name,'Straight');
assert.equal(award([2,2,3,3,4,4]).name,'Three pairs');
assert.equal(award([2,2,2,3,3,3]).name,'Two triples');
const g={phase:'choosing',target:2800,pPts:1100,oPts:2000,turnCap:8};
const quote={exact:true,projection:{player:2700,rival:2000}};
const read=(player,x={},q={})=>Ink.decision({...g,...x},{...quote,projection:{...quote.projection,player},...q});
assert.equal(read(2700).hint,'100 short of goal');
assert.equal(read(2800).hint,'');
assert.equal(read(3750).share,1);
assert.equal(read(2100).hint,'Takes the lead');
assert.equal(read(2000).hint,'');
assert.equal(read(1250).hint,'');
for(const q of [{held:true},{refused:true},{blocked:true},{exact:false},{projection:null}])assert.equal(read(2700,{},q),null);
for(const x of [{phase:'rolling'},{phase:'opp'},{_sacPot:200},{_zeroHourEnds:true},{_endMatchFired:true}])assert.equal(read(2700,x),null);
const answer={_finalAnswerUsed:true,pTurns:8,oTurns:8};
assert.equal(read(1900,answer).hint,'100 short of a tie');
assert.equal(read(2000,answer).hint,'Ties the score');
assert.equal(read(1900,answer,{projection:{player:1900,rival:1800}}).hint,'Takes the lead');
assert.equal(read(1900,answer,{projection:{player:1900,rival:2000,extraTurn:true}}).hint,'');
for(const scale of [1,1.12]){
  const width=p=>Ink.extent(15.89,42.53,p,scale);
  assert.equal(width(0),2*15.89*scale);
  assert.equal(width(1.1),85.06);
  assert.ok(Math.abs(width(.5)-(width(0)+width(1))/2)<1e-6);
}
const paid={status:'banked',net:900,total:900},before={lastDie:true,record:1400,deficit:0};
assert.equal(Ink.milestone(paid,before,g),'LAST DIE');
assert.equal(Ink.milestone(paid,before,{...g,_hotChain:2}),'HOT STREAK');
assert.equal(Ink.milestone(paid,before,{...g,_bustSavedThisTurn:true}),'SAVED FROM A BUST');
assert.equal(Ink.milestone({...paid,status:'refused'},before,g),'');
// Only a committed pattern can trigger a reaction. A warm six-die
// refill or another scoring preview is not evidence of a six of a kind.
const group=(kind,n)=>({kind,lanes:Array.from({length:n},(_,i)=>i)});
const moment=(...groups)=>Ink.handMoment([{memory:{groups}}]);
assert.equal(moment(group('kind',6)),'SIX OF A KIND');
assert.equal(moment(group('kind',5)),'FIVE OF A KIND');
assert.equal(moment(group('kind',3),group('kind',3)),'TWO TRIPLES');
assert.equal(moment(group('kind',3)),'TRIPLE');
assert.equal(moment(group('threePairs',6)),'');
assert.equal(moment(group('straight',6)),'STRAIGHT');
assert.equal(Ink.handMoment([{groups:[group('kind',6)]},{dice:[]}]),'SIX OF A KIND');
assert.equal(Ink.handMoment([{dice:Array(6).fill({val:1})}]),'');
assert.equal(Ink.reaction(2000,'SIX OF A KIND',false),'PLAYER_SIX_KIND');
assert.equal(Ink.reaction(2000,'SIX OF A KIND',true),'BIG_BANK');
assert.equal(Ink.reaction(500,'TRIPLE',false),'PLAYER_TRIPLE');
assert.equal(Ink.reaction(0,'TRIPLE',false),'');
const ahead={...g,pPts:2200},final={...ahead,...answer};
assert.equal(Ink.milestone(paid,before,{...g,_hotChain:3}),'HOT DICE ×3');
const finish={pPts:3600,oPts:3550,_endReason:'cap',_bestHotChain:3};
assert.equal(Ink.finish(finish),'Last turn · Won by 50');
assert.equal(Ink.finish({...finish,_endReason:''}),'Won by just 50');
assert.equal(Ink.finish({...finish,pPts:3000}),'');
assert.equal(Ink.finish({...finish,pPts:4200}),'3 Hot Dice in a row');
assert.equal(Ink.finish({...finish,pPts:4200,_sixOfAKind:true}),'Six of a kind!');
assert.equal(Ink.finish({...finish,pPts:3550,_otRounds:4}),'You win the tie');
const behind={...before,deficit:200,hand:'SIX OF A KIND'};
assert.equal(Ink.milestone(paid,behind,ahead),'SIX OF A KIND');
assert.equal(Ink.milestone(paid,behind,final),'COMEBACK WIN');
assert.equal(Ink.milestone(paid,behind,{...ahead,pPts:2800}),'COMEBACK WIN');
for(const x of [{pPts:2000},{pPts:1900},{_fExtraTurn:true},{_sacPot:100},{bestBank:{}}])
  assert.notEqual(Ink.milestone(paid,behind,{...final,...x}),'COMEBACK WIN');
for(const x of [{note:'Theft'},{net:600},{status:'held'},{flips:[{}]}])
  assert.equal(Ink.milestone({...paid,...x},behind,final),'');
console.log('Live hand names, score projections, final answers and bank receipts passed');
