'use strict';
const assert=require('node:assert/strict');
const {X,start,stream}=require('../tools/run-audit.cjs');
const R=X.FarkRules;
let changed=0;
for(let i=0;i<300;i++){
  const s=start(i,'bone'),r=s.run;
  X.Math.random=stream('market/'+i);
  const shelf=X._shopOfferMats(),roll=r._shopRoll;
  assert.deepEqual(shelf.slice(2).sort(),['flint','iron']);
  assert.equal(X._dicePrice('flint'),80);
  const q=X._shopQuote('iron');
  assert(!X._shopRestock(roll));assert.equal(r.gold,100);
  r.gold=R.restockCost;
  const stock={...r.diceStock};
  assert(X._shopRestock(roll));
  const after=X._shopOfferMats();
  assert.equal(after.length,4);
  assert(after.every(m=>!shelf.includes(m)));
  assert.equal(new Set(after).size,4);
  assert.deepEqual(r.diceStock,stock);
  assert.equal(r.gold,0);r.gold=3000;
  assert(!X._shopRestock(roll));assert(!X._shopRestock(r._shopRoll));
  assert.equal(X._shopBuyDie(q,0).reason,'stale-offer');
  const resumed=JSON.parse(JSON.stringify(s));
  X.set(resumed,null);
  assert.deepEqual(X._shopOfferMats(),after);
  assert(!X._shopRestock(resumed.run._shopRoll));assert.equal(resumed.run.gold,3000);
  resumed.run.tier++;assert(!X._shopRestock(resumed.run._shopRoll));
  X._shopOfferMats();assert(X._shopRestock(resumed.run._shopRoll));
  changed++;
}
{
  const s=start(11,'bone'),r=s.run;
  const shelf=X._shopOfferMats();r.gold=500;
  for(const m of X._shopReserve())r.diceStock[m]=0;
  assert(!X._shopRestock(r._shopRoll));assert.equal(r.gold,500);
  r.diceStock.lead=1;
  assert(X._shopRestock(r._shopRoll));
  assert.deepEqual(X._shopOfferMats(),['lead',...shelf.slice(0,3)]);
  assert(X._shopBuyDie(X._shopQuote('lead'),1).ok);
  assert.deepEqual(X._shopOfferMats(),shelf);
  assert.equal(r.diceStock.lead,0);
  const q=X._shopQuote('iron');
  s.renownPerks={shopDiscount:true};
  assert.equal(X._shopBuyDie(q,2).reason,'changed-offer');
  const disc=X._shopQuote('iron');
  assert.equal(disc.price,51);
  assert(X._shopBuyDie(disc,2).ok);
  r.dieEnch[2]={t:'ward',face:1};
  assert.equal(X._shopBuyDie(X._shopQuote('iron'),2).reason,'same-die');
  assert.equal(r.dieEnch[2].t,'ward');
  assert.equal(r.gold,99);
}
{
  const r=start(91,'bone').run;
  r.gold=0;r.dice=['iron','bone','flint','silver','obsidian','lead'];
  r.dieEnch[1]={t:'ward',face:1};
  const pat={dice:['lucky','jade','jade','flint','silver','bone']};
  const pick=R.prizeDie(r,pat);
  assert.deepEqual(pick,{mat:'jade',out:'iron',slot:0});
  assert(!R.takePrize(r,pat,{...pick,slot:1}));
  r._fkArmed=true;assert(!R.takePrize(r,pat,pick));r._fkArmed=false;
  r.diceInv=['jade'];assert(!R.prizeDie(r,pat));r.diceInv=[];
  r.dieEnch[0]={t:'ward'};assert(!R.takePrize(r,pat,pick));r.dieEnch[0]=null;
  assert(R.takePrize(r,pat,pick));
  assert.equal(r.dice[0],'jade');assert.equal(r.gold,0);
  assert.equal(r.dieEnch[1].t,'ward');
  const next={dice:['lucky','starstone','jade']};
  r.coins=1;assert(!R.prizeDie(r,next));
  r.tier++;
  assert(R.takePrize(r,next,R.prizeDie(r,next)));
  assert.equal(r.dice[2],'starstone');
  r.tier++;
  assert(!R.prizeDie(r,{dice:['iron','flint','lucky']}));
  r.dieEnch[5]={t:'ward'};assert(!R.prizeDie(r,{dice:['amber']}));
}
const dice=['bone','bone','silver','iron','amber','lead'];
assert.equal(R.shopHint('jade',dice,0).name,'Full Table');
assert.equal(R.shopHint('jade',dice,2).name,'Wildfire');
assert(!R.shopHint('jade',dice,4)); // Replacing Amber cannot unlock Wildfire.
assert(!R.shopHint('jade2',['jade',...dice.slice(1)],0));
assert.deepEqual([-1,0,1,5,10].map(g=>R.rollToll(g,5)),[0,0,1,5,5]);
console.log({changed,prize:'protected',toll:'capped'});
for(const d of X.DICE_TYPES){
  assert(d.desc.length<=72,d.id);
  assert(!/Wildfire|Overgrowth|[+]550/.test(d.desc),d.id);
}
let tiers=0;
for(const d of X.FAM_CARDS.filter(c=>X.FAM_LIVE[c.id])){
  for(let t=1;t<=X.famMaxTier(d);t++){
    const own=X.famRuleText(d,t),rival=X._rivalFamilyRule(d,t,'Pell');
    assert(own&&own.length<=85&&!/undefined/.test(own),d.id);
    assert(rival&&rival.length<=96&&!/undefined/.test(rival),d.id);
    const label=X.famUseLabel(d,t);
    if(d.charges&&!d.unique)assert(label.startsWith(String(d.charges[t-1])),d.id);
    tiers++;
  }
}
console.log({tiers});
