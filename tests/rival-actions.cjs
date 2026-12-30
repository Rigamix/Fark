'use strict';
const assert=require('node:assert/strict');
const X=require('../tools/run-rules.cjs')(),V=X.FarkRivals,R=X.FarkRules,L=X.FarkRolls;
const row=(...faces)=>faces.map((val,lane)=>({val,lane,mat:'bone',owner:'o'}));
const board=()=>({pTurns:1,oppTurnCount:1,_random:{seed:101},matchDice:Array(6).fill('bone'),matchOppDice:Array(6).fill('bone'),
  _enchArr:Array(6).fill(null),_oEnchArr:Array(6).fill(null),_cultArr:[],_oCultArr:[],_laneMark:{},pool:[],oppDice:[]});
const hand=X.FAM_CARDS.filter(d=>X._famDraftable(d)&&d.fam!=='tavern');
const actives=hand.filter(d=>d.kind==='active').map(d=>d.id).sort();
assert.deepEqual(Object.keys(X.NPC_FAM_READY).sort(),actives);
assert.equal(hand.length,30);
for(const {id} of hand)for(const tier of [1,2,3]){
  const s={run:X._freshRun()};
  s.run.fcards=[{id,tier}];X.set(s,board());
  const mine=X._famInit(),theirs=X._famInitOpp({name:'Nell',fcards:s.run.fcards});
  assert.equal(theirs.length,1,id);
  assert.equal(theirs[0].id,id);
  assert.deepEqual(theirs,mine,id+' tier '+tier);
  assert.notEqual(mine[0].state,theirs[0].state);
}
// Build the two hands independently. The player taps each selection and
// the rival lists legal options. No policy may invent a scoring keep.
let comparisons=0;
for(const {id} of X.DICE_TYPES)for(const hush of [false,true]){
  for(const n of new Set(X.getDie(id).faces)){
    const g=board();
    if(hush)g._tell={id:'still_waters'};
    X.set({run:X._freshRun()},g);
    g.matchOppDice[0]=g.matchDice[0]=id;
    g.kept=[];
    const birth=X._bornEnch(id);
    g._enchArr[0]=birth?{...birth,born:true}:null;
    g._oEnchArr=V.deck({dice:g.matchOppDice},g.matchOppDice,X._bornEnch);
    assert.deepEqual(g._oEnchArr,g._enchArr);
    assert.notEqual(g._oEnchArr,g._enchArr);
    const mirror=(who,mats)=>{
      g._oppTurnActive=who==='o';
      const values=[n,n===6?2:n,n===6?2:n,1,4,5];
      const dice=mats.map((mat,lane)=>({lane,mat,val:values[lane],owner:who,ench:X._dealtEnchant(lane,who)}));
      g[who==='o'?'oppDice':'pool']=dice;
      const faceTable=X._enchFaces(id,dice[0].ench);
      assert.deepEqual(faceTable,hush&&X._matFam(id)?X.getDie(id).faces:X.getDie(id).rollTable||X.getDie(id).faces);
      const totals={};
      function record(kept,raw,resolved){
        const indices=kept.map(d=>d.lane).join('');
        const scored=resolved.dice;
        const relics=R.relics(dice,scored,X._dieEffect).map(v=>v.op.amount);
        totals[indices]=[raw,scored.map(d=>d.lane),resolved.hand.resolvedFaces,X._starstonePay(scored),relics];
      }
      if(who==='p'){
        for(let bits=1;bits<64;bits++){
          const kept=dice.filter(d=>bits&(1<<d.lane));
          const plan=X._planKeep(X._splitIcons(kept),'p',[],0,dice,{});
          if(plan.legal)record(kept,plan.pts,plan.result);
          comparisons++;
        }
      }else{
        for(const k of X._legalKeeps(dice,'o',0,[],dice,{}))record(k.sel,k.pts,k.resolved);
      }
      return {faceTable,totals};
    };
    const left=mirror('p',g.matchDice),right=mirror('o',g.matchOppDice);
    assert.deepEqual(right,left,id+' face '+n+' hush '+hush);
  }
}
console.log(X.DICE_TYPES.length+' materials, '+comparisons+' possible keeps on both sides, including Still Waters.');
const marks=Array.from({length:16},(_,i)=>V.prize('amber',i,[1,5]));
assert.deepEqual([...new Set(marks.map(e=>e.t))].sort(),['break','fog','quicksilver','snare','snuff','tithe','trade','ward']);
for(const mark of marks){
  const hand={dice:['bone','amber','amber'],_visit:{prizeMark:mark}};
  const dealt=V.deck(hand);
  assert.deepEqual(dealt,[null,mark.face?{t:mark.t,face:mark.face}:{t:mark.t},null]);
  assert.equal(V.prize('iron',7,[],true).t,'quicksilver');
  assert.notEqual(V.prize('iron',7,[5],true).t,'ward');
  const fixed=V.deck(hand,hand.dice,m=>m==='bone'?{t:'ward',face:1}:null);
  assert(fixed[0].born);assert.notEqual(fixed[0],mark);
}
function pick(id,free,extras={}){
  return V.choose({cards:[{id,tier:1,charges:1}],free,keep:free.slice(0,1),score:100,bank:0,gap:1000,turnsLeft:1,trail:R.trail,...extras});
}
for(const id of V.changes){
  const dice=row(1,2,2,3,4,6);
  const secret=dice.splice(3,1)[0];
  Object.defineProperty(secret,'val',{get(){throw Error('Read hidden face with '+id)}});
  secret._fogged=true;
  const plan=pick(id,dice,{hidden:[secret]});
  if(!['powder_keg','encore'].includes(id))assert(!plan?.dice.includes(secret));
  assert(!pick(id,dice,{cards:[{id,charges:0}]}));
  assert(!pick(id,dice,{cards:[{id,charges:2,broken:true}]}));
  assert(!pick(id,dice,{need:100}));
}
for(const face of [.4999,.5]){
  const dice=row(1,2,2,4,6,6);
  const plan=pick('transmute',dice);
  assert.deepEqual(plan.dice.map(d=>d.val),[4,6]);
  let draws=0;
  const out=V.execute(plan,{draw:()=>{draws++;return face},collision:R.collision,write(d,v){d.val=v}});
  assert.equal(draws,1);assert.deepEqual(plan.dice.map(d=>d.val),face<.5?[6,6]:[4,4]);
  assert.equal(out.changed.length,1);
}
{
  const dice=row(1,4,3,5,6);dice[2]._fogged=true;dice[4].kept=dice[4].committed=true;
  assert.deepEqual(R.trail(dice,dice[1]),[dice[1]]);
  assert.deepEqual(R.trail(dice,dice[3],-1),[dice[3]]);
  const right=pick('domino',dice);
  assert.deepEqual(right.dice,[dice[0],dice[1],dice[3]]);
  const left=pick('domino',dice,{cards:[{id:'domino',tier:3,charges:1}],roll:2});
  assert.deepEqual(left.dice,[dice[3],dice[1],dice[0]]);
  for(const plan of [right,left]){
    const work=[];
    V.execute(plan,{roll:()=>assert.fail('Domino must use a side face'),
      tip:(d,dir)=>R.sideFace(d.val,dir===1?1:2),
      write:(d,face,opts)=>{assert(opts.number);assert.notEqual(face,d.val);work.push(d.lane);}});
    assert.deepEqual(work,plan.dice.map(d=>d.lane));
  }
}
{
  const g=board();g._famPreserve={lane:1};
  assert(!V.arm(g,'fog',1));
  assert(!V.arm(g,'fog',6));
  assert(V.arm(g,'snare',2));assert(!V.arm(g,'snuff',2));
  assert(V.arm(g,'snuff',0,true));assert(V.arm(g,'tar',3));
  assert(V.arm(g,'fog',4,true));assert(V.arm(g,'sleight',5));
  assert(!V.arm(g,'tar',5));assert(!V.arm(g,'sleight',1));
  const next=board();X.FarkTurns.restore(next,X.FarkTurns.snapshot(g,'player'));
  assert.equal(next._oSleight,6);
  assert.equal(V.receive(next,L.cuts,5),2);
  assert.deepEqual(next._pCuts,[0,3]);assert.equal(next._pMist[0].lane,4);
  assert.equal(L.snare(1550,[{lane:2}],next._pSnares).points,775);
  assert.equal(L.snare(1550,[{lane:4}],next._pSnares).points,1550);
  assert.equal(V.receive(next,L.cuts,5),1);assert.equal(next._pMist[0].lane,4);
  assert(!next._pSnares.length);assert.equal(V.receive(next,L.cuts,5),0);
  assert(!next._pMist.length);
  V.drop(g,3);
  assert.equal(g._oSleight,5);assert.equal(g._againstPlayer.find(m=>m.kind==='fog').lane,3);
  V.drop(g,4);assert.equal(g._oSleight,0);
  g.matchDice=['bone','bone'];g._famPreserve=null;
  assert.equal(V.target(g,'tar'),-1);
}
{
  const g=board();
  g.matchDice[0]='jade';g.matchOppDice[0]='amber';
  g._enchArr[0]={t:'snare',face:1};g._oEnchArr[0]={t:'trade',face:5};
  g._oCultArr[0]=g._cultArr[0]=250;
  const d=row(5)[0];d.ench=g._oEnchArr[0];d.mat='amber';
  X.set({run:X._freshRun()},g);
  X._iconFire(d,'o');
  assert.equal(g._oCastEnch[0].t,'trade');assert.equal(d.mat,'jade');
  assert.deepEqual([g._cultArr[0],g._oCultArr[0],g._enchArr[0],g._oEnchArr[0]],[0,0,null,null]);
  const dice=row(3,1,4);dice[0].mat='jade';dice[1].mat=g.matchOppDice[1]='vagabond';
  g._oEnchArr[1]=dice[1].ench={t:'ward',face:5};g._oCultArr[1]=100;
  const plan=V.slide(dice,dice,[dice[1]],{vanguard:200});
  assert(plan);V.applySlide(plan,g.matchOppDice,g._oEnchArr,g._oCultArr,g._tradeSwaps);
  assert.equal(g._oEnchArr[0].t,'ward');assert.equal(g._oCultArr[0],100);
  assert.equal(g._tradeSwaps[0].oLane,1);
  assert.equal(X._tradeRestore(),1);assert.equal(X._tradeRestore(),0);
  assert.equal(g.matchDice[0],'jade');assert.equal(g.matchOppDice[1],'amber');assert.equal(g._oEnchArr[1].t,'trade');
  assert.equal(g._enchArr[0].t,'snare');
}
{
  const s={run:X._freshRun()},g=board();X.set(s,g);
  const [source,kept,hidden,other,spare]=g.oppDice=row(1,1,4,5,6);
  source.ench={t:'break',face:1};kept.kept=hidden._fogged=true;other.mat='amber';
  let hits=0;
  const act=()=>X._iconFire(source,'o',d=>{hits++;assert.equal(d,spare);return true});
  assert.equal(act(),R.breakPoints);assert.equal(act(),0);assert.equal(hits,1);
  assert.equal(V.victim([source,kept,hidden],source),undefined);
}
console.log('Both seats deal the same 30 cards at three tiers. Lane visibility, charge gates, eight enchants, exchange and restore passed.');
