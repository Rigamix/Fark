'use strict';
// A face carries a number AND a power. Check the offer, the checkout,
// both players' scores, saved charges and prizes without a browser.
const assert=require('node:assert/strict');
const {X,start,stream}=require('../tools/run-audit.cjs');
const R=X.FarkRules,V=X.FarkRivals;
const ids=['tithe','ward','snare','break','trade','snuff','fog'];
const a=start(199,'bone'),r=a.run;
r.gold=6000;
const ones=Array(7).fill(0),shelves=new Set(),hands=stream('boss hands');
X.Math.random=()=>{throw Error('An inspection consumed a gameplay draw')};
for(let seed=0;seed<512;seed++){
  r.markSeed=seed;r.bossHands=X._dealBossHands({},hands);
  for(const [index,tier] of X.TIERS.entries()){
    r.tier=index;
    const faces=ids.map(k=>X._enchantOffer(k,true).face);
    assert.equal(X._enchantOffer('quicksilver').face,null);
    assert(faces.every(f=>f===1||f===5));
    assert([3,4].includes(faces.filter(f=>f===1).length));
    for(const [i,f] of faces.entries())ones[i]+=+(f===1);
    const back=JSON.parse(JSON.stringify(r));
    for(const [i,k] of ids.entries())assert.equal(X._counterFace(k,back),faces[i]);
    shelves.add(faces.join(''));
    assert.deepEqual(X._bossFor(tier,back),X._bossFor(tier,r));
  }
}
assert.equal(shelves.size,70);
for(const n of ones)assert(Math.abs(n/4096-.5)<.035);
assert.equal(r.gold,6000);
delete r.markSeed;
for(const k of ids)assert.equal(X._counterFace(k),X._counterFace(k,JSON.parse(JSON.stringify(r))));
for(const {id} of X.DICE_TYPES){
  const plain=X._enchFaces(id,null);
  for(const face of [1,5]){
    assert(X._iconFaces(id).includes(face),id);
    for(const t of ids)assert.deepEqual(X._enchFaces(id,{t,face}),plain,id);
  }
}
// Offers only change between tables. An obsolete checkout cannot assign a
// new number, inscribe an unseen die or debit twice.
for(const k of [...ids,'quicksilver']){
  const s=start(51,'silver'),run=s.run;
  run.gold=1000;
  const {quote,face}=X._enchantOffer(k,true),cost=X._enchDef(k).price;
  const apply=f=>X._gbEnchantApply(k,5,f,null,true,quote);
  assert(!apply(face===1?5:1));
  run.tier++;assert(!apply(face));run.tier--;
  run.dice[5]='jade';assert.equal(X._enchantOffer(k).face,face);assert(!apply(face));
  assert.equal(run.gold,1000);
  run.dice[5]='silver';assert(apply(face));assert(!apply(face));
  assert.equal(run.gold,1000-cost);
  assert.deepEqual(run.dieEnch[5],face?{t:k,face}:{t:k});
}
for(const actor of ['p','o'])for(const [vals,score] of [
  [[1],100],[[5],50],[[5,5,5],500],[[1,1,1],1000],[[1,5,1,5,1],1100],[[1,2,3,4,5,6],1500],[[1,1,1,1,1,1],8000]
]){
  const s=start(7,'bone');
  const row=vals.map((val,lane)=>({mat:'bone',val,lane,owner:actor,ench:[1,5].includes(val)?{t:'tithe',face:val}:null}));
  const g={pF:[],oF:[],kept:[],pool:row,oppDice:row,turnRollCount:1,turnNum:1,pTurns:1,
    _enchArr:row.map(d=>d.ench),_oEnchArr:row.map(d=>d.ench),_castEnch:[],_oCastEnch:[]};
  X.set(s,g);
  const plan=()=>X._planKeep(X._splitIcons(row),actor,[],0,row);
  assert.equal(plan().pts,score);
  if(vals.length===3){row[0].mat='amber';assert.equal(plan().pts,score*2)}
  row[0].mat='starstone';
  assert.equal(X._starstonePay(plan().result.dice),225);
  row[0].mat='bone';
  const bank=s.run.gold;
  X._iconFire(row[0],actor);X._iconFire(row[0],actor);
  assert.equal(s.run.gold,bank+(actor==='p'?20:0));
  if(actor==='o')assert.equal(g._oTithe,20);
  assert.equal(X._dealtEnchant(0,actor),null);
  assert.equal(X._splitIcons(row).icons.includes(row[0]),false);
  assert.equal(plan().pts,score);
  g._castEnch=[];g._oCastEnch=[];
  assert.equal(X._dealtEnchant(0,actor),row[0].ench);
}
{
  const s=start(0,'bone'),g={pool:[],pF:[],oF:[],kept:[],matchOppDice:['bone'],pTurns:1,oppTurnCount:0};
  X.set(s,g);
  const d={lane:0,mat:'bone',owner:'p',val:5,ench:{t:'fog',face:5}};
  g.pool=[d];assert(X._lmArm('_snare',0));
  const split=X._splitIcons([d]);
  assert.deepEqual(split.refused,[d]);assert.equal(split.icons.length,0);
  assert.equal(X._planKeep(split,'p',[],0).pts,50);
  X._iconFire(d,'p');assert.equal(X._lmLive().length,1);
  assert.equal(X._lmLive()[0].t,'_snare');
}
for(let seed=0;seed<16;seed++){
  const s=start(seed,'jade'),r=s.run;
  const prize=V.prize('flint',seed,[1,5]),owner={dice:['flint','bone'],_visit:{prizeMark:prize}};
  const pick=R.prizeSwaps(r,owner).find(p=>p.slot===5);
  assert(pick?.mark);
  assert(!R.takePrize(r,owner,{...pick,mark:{...pick.mark,face:prize.face===5?1:5}}));
  assert(R.takePrize(r,owner,pick));
  const reloaded=JSON.parse(JSON.stringify(r));
  assert.equal(reloaded.dice[5],prize.mat);
  assert.deepEqual(reloaded.dieEnch[5],pick.mark);
}
console.log('Numbered enchants: 4,096 shelves, all 70 mixes. 1 shares:',ones.map(n=>(n/4096).toFixed(3)).join(', '));
