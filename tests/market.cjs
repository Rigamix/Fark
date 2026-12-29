'use strict';
const assert=require('node:assert/strict');
const {X,start,stream,planLanes}=require('../tools/run-audit.cjs');
const R=X.FarkRules;
// Match the pre-game tray. Keep the die and mark together through multiple
// swaps, including a swap into a slot that holds the next mark to aim.
{
  const r={dice:['bone','lead','flint','silver','amber','bone'],
    dieEnch:[{t:'trade',face:5},null,{t:'fog',face:1},null,null,{t:'snuff',face:5}]};
  const rival={dice:['jade','bone','starstone','silver','lead','amber']};
  const before=structuredClone({r,rival});
  planLanes(r,rival,{});
  assert.deepEqual(r,before.r);
  const policy={planTrade:true,aimMarks:true};
  planLanes(r,rival,policy);
  assert.deepEqual(r.dieEnch.map(e=>e?.t||null),['snuff',null,'trade',null,null,'fog']);
  assert.deepEqual(r.dice,['bone','lead','bone','silver','amber','flint']);
  assert.deepEqual(r.dieEnch[5],before.r.dieEnch[2]);
  const arranged=structuredClone(r);
  planLanes(r,rival,policy);
  assert.deepEqual(r,arranged);
  assert.deepEqual(rival,before.rival);
}
// The keeper can tailor one late ticket per run. No new copies of rare dice
// or redraws on reopening. A matching slot pays only for the inscription.
{
  let visits=0,miss=0;
  for(let i=0;i<240;i++){
    const s=start(i,'amber'),r=s.run;
    r.diceStock=X._initDiceStock('amber');
    r.gold=1300;
    let times=0;
    for(let k=0;k<8;k++){
      r.tier=k;
      const before={...r.diceStock},shelf=X._shopOfferMats();
      assert.equal(shelf.length,4);
      assert.equal(new Set(shelf).size,4);
      assert.deepEqual(before,r.diceStock);
      assert(shelf.some(m=>['flint','lead','iron'].includes(m)));
      const ticket=r._shopRoll.special;
      if(!ticket?.keeper)continue;
      assert(k>=4);
      assert.equal(ticket.mat,'amber');
      assert(['snuff','quicksilver'].includes(ticket.mark.t));
      assert(shelf.includes(ticket.mat));
      times++;
      const saved=structuredClone(s); X.set(saved,null);
      assert.deepEqual(X._shopOfferMats(),shelf);
      assert.deepEqual(saved.run._shopRoll.special,ticket);
      X.set(s,null);
    }
    assert(times<=1);if(times)visits++;else miss++;
  }
  assert(visits>120&&miss>20);
  const s=start(12,'amber'),r=s.run;
  r.tier=5;r.gold=500;r.diceStock=X._initDiceStock('amber');
  r.regulars={Tam:{claim:'amber'}};
  const mark={t:'quicksilver'};
  r._shopRoll={version:1,tier:5,order:['amber','lead','silver','iron'],sold:{},special:{mat:'amber',mark,keeper:true}};
  const q=X._shopQuote('amber');
  assert.equal(q.price,700);assert.equal(q.stamp,375);
  assert.equal(X._shopBuyDie(q,0).reason,'unaffordable');
  assert.equal(X._shopBuyDie({...q,stamp:1},5).reason,'changed-offer');
  assert.equal(r.gold,500);
  const jade=q.dice.slice();
  const result=X._shopBuyDie(q,5);
  assert(result.ok);assert.equal(result.price,375);assert.equal(r.gold,125);
  assert.deepEqual(jade,r.dice);assert.deepEqual(r.dieEnch[5],mark);
  assert.equal(r.regulars.Tam.claim,'amber');
  assert(!X._shopBuyDie(q,5).ok);assert.equal(r.diceStock.amber,1);
  assert(!r._shopRoll.special);assert.equal(X._shopQuote('amber').price,325);
  r.gold=2000;const stale=X._shopQuote('lead');
  r.dieEnch[5].t='fog';
  assert.equal(X._shopBuyDie(stale,5).reason,'changed-slot');
  assert.equal(r.gold,2000);assert.equal(r.dieEnch[5].t,'fog');
  const p={_art:'Nell',dice:['silver','bone','bone','bone','bone','bone'],fcards:[],
    _visit:{cap:25,budgetSeat:false,prizeMark:{mat:'silver',t:'tithe',face:5}}};
  r.night={roster:[p],handicapSeat:-1};const small=X._seatStake(p,0,false);
  p._visit.prizeMark={mat:'silver',t:'quicksilver'};
  const rich=X._seatStake(p,0,false);assert(rich>small);
  r.gold=2;assert.equal(X._seatStake(p,0,false),2);
}
let changed=0;
{
  const s=start(18,'bone'),r=s.run;
  r.tier=7;r.gold=4000;
  const p={_art:'Nell',dice:['flint','starstone','bone','bone','bone','bone'],fcards:[{id:'preserve',tier:1}],
    _visit:{cap:25,budgetSeat:false,prizeMark:{mat:'flint',t:'fog',face:5}}};
  r.night={roster:[p],handicapSeat:-1};
  X.Math.random=()=>{throw Error('Pricing touched the dice')};
  const price=()=>X._seatStake(p,0,false);
  assert.equal(price(),805); // More valuable than the marked Flint. Never charge for both.
  assert.equal(X._seatStake(JSON.parse(JSON.stringify(p)),0,true),1610);
  r._prizeTier=7;assert.equal(price(),90);
  r.fcards=['transmute','steady_hand','retort'].map(id=>({id,tier:3}));
  assert.equal(price(),350); // Already at tier III, an even swap.
  r.fcards=[];
  r.fcards=[{id:'preserve',tier:2}];assert.equal(price(),675);
  r.fcards[0].tier=3;assert.equal(price(),25);
  r.gold=3;assert.equal(price(),3);
  r.gold=4000;p._visit.treat=25;assert.equal(price(),0);
  X.Math.random=stream('after pricing');
}
{
  const seats=['bone','iron','amber','starstone'].map(m=>({
    dice:[m,'bone'],fcards:[{tier:1}],_visit:{cap:25}
  }));
  seats[3]._visit.prizeMark={mat:'starstone',t:'fog',face:5};
  X.FarkRegulars.priceRoom({tier:6,roster:seats,handicapSeat:1},80);
  const price=p=>X.FarkRegulars.stake(p,80,4000,false,{tier:6,choices:[{mat:p.dice[0],mark:p._visit.prizeMark}]});
  assert.equal(price(seats[0]),25);
  const early=X.FarkRegulars;
  const quote=(gold,card,choices=[])=>early.stake(seats[0],80,gold,false,{card,choices,tier:6});
  assert.equal(quote(1400,{tier:1}),25);
  assert.equal(quote(1400,{tier:3}),155);
  assert.equal(quote(1400,{tier:3,upgrade:true}),160);
  assert.equal(quote(1400,{tier:3},[{mat:'starstone'}]),160);
  assert.equal(quote(150,{tier:3}),150);
  assert.equal(quote(25,{tier:3}),25);
  assert.equal(quote(4,{tier:3}),4);
  assert.equal(quote(0,{tier:3}),0);
  assert(price(seats[3])>price(seats[2])&&price(seats[2])>price(seats[1]));
  assert.equal(X.FarkRegulars.stake(seats[3],80,9,true),9);
  seats[3]._visit.treat=25;assert.equal(price(seats[3]),0);
  early.priceRoom({tier:6,roster:seats,handicapSeat:1},
    [{card:{tier:3}},{},{card:{tier:1}},{card:{tier:3}}]);
  assert.deepEqual(seats.map(p=>p._visit.budgetSeat),[false,false,true,false]);
  const r=start(94,'bone').run;
  r.tier=6;r.dice[0]='starstone';r.dieEnch[1]={t:'ward',face:1};
  const offer=R.prizeSwaps(r,seats[3]).find(p=>p.slot===0);
  assert(offer);assert(!R.takePrize(r,seats[3],{...offer,slot:1}));
  // The old checkout would silently substitute a different marking.
  assert(!R.takePrize(r,seats[3],{...offer,mark:{t:'ward',face:1}}));
  assert(!r.dieEnch[0]);assert.equal(r._prizeTier===r.tier,false);
  assert(R.takePrize(r,seats[3],offer));
  assert.deepEqual(r.dieEnch[0],{t:'fog',face:5});
  assert(!R.takePrize(r,seats[3],offer));
}
{
  const player=start(107,'bone'),r=player.run;
  const wing={t:'quicksilver'},cost=X._enchDef(wing.t).price;
  assert.equal(cost,750);
  const base=X._dicePrice('amber',null);
  assert.equal(X._dicePrice('amber',wing),base+375);
  player.renownPerks={shopDiscount:true};
  assert.equal(X._dicePrice('amber',wing),Math.ceil((base+375)*.85));
  r.gold=cost-1;
  assert.equal(X._enchantOffer(wing.t).reason,'Need 1 more gold');
  r.gold++;
  const {quote}=X._enchantOffer(wing.t,true);
  assert(!X._gbEnchantApply(wing.t,1,null,null,true,{...quote,price:400}));
  assert.equal(r.gold,cost);
  assert(X._gbEnchantApply(wing.t,1,null,null,true,quote));
  assert.equal(r.gold,0);
  assert.deepEqual(r.dieEnch[1],wing);
}
for(let i=0;i<60;i++){
  const state=start(i,'bone'),r=state.run;
  r.tier=3+i%5;r.gold=4000;
  X._shopOfferMats();
  const {mat,mark}=r._shopRoll.special;
  const clone=JSON.parse(JSON.stringify(state));X.set(clone,null);
  const q=X._shopQuote(mat);
  assert.deepEqual(q.mark,mark);
  const old=clone.run._shopRoll.special.mark;
  clone.run._shopRoll.special.mark={t:old.t==='fog'?'tithe':'fog',face:5};
  assert.equal(X._shopBuyDie(q,2).reason,'changed-offer');
  assert.equal(clone.run.gold,4000);
  clone.run._shopRoll.special.mark=old;
  assert(mark.t==='quicksilver'||X._iconFaces(mat).includes(mark.face));
  assert(X._shopBuyDie(q,2).ok);
  assert.equal(clone.run.gold,4000-q.price);
  assert.deepEqual(clone.run.dieEnch[2],mark);
  assert(!X._shopBuyDie(q,4).ok);
  assert(!clone.run._shopRoll.special);
}
for(let i=0;i<300;i++){
  const s=start(i,'bone'),r=s.run;
  X.Math.random=stream('market/'+i);
  const shelf=X._shopOfferMats(),roll=r._shopRoll;
  assert.deepEqual(shelf.slice(2).sort(),['flint','iron']);
  assert.equal(X._dicePrice('flint'),100);
  const q=X._shopQuote('iron');
  assert(!X._shopRestock(roll));assert.equal(r.gold,100);
  r.gold=R.restockCost;
  const stock={...r.diceStock};
  const draw=X.Math.random;
  X.Math.random=()=>{throw Error('Restocking changed the dice stream')};
  const offer=X._nextCounter(roll);
  assert.deepEqual(offer,X._nextCounter(roll));
  assert(!shelf.includes(offer.mat));
  assert(!X._shopRestock(roll,{...offer,price:offer.price+1}));
  assert.equal(r.gold,R.restockCost);
  assert(!X._shopRestock(roll,offer));
  assert.equal(r.gold,R.restockCost);
  r.gold+=offer.cheapest;
  assert(X._shopRestock(roll,offer));
  assert(X._shopOfferMats().includes(offer.mat));
  assert.equal(X._dicePrice(offer.mat),offer.price);
  X.Math.random=draw;
  const after=X._shopOfferMats();
  assert.equal(after.length,4);
  assert(after.every(m=>!shelf.includes(m)));
  assert.equal(new Set(after).size,4);
  assert.deepEqual(r.diceStock,stock);
  assert.equal(r.gold,offer.cheapest);r.gold=3000;
  assert(!X._shopRestock(roll));assert(!X._shopRestock(r._shopRoll));
  assert.equal(X._shopBuyDie(q,0).reason,'stale-offer');
  const resumed=JSON.parse(JSON.stringify(s));
  X.set(resumed,null);
  assert.deepEqual(X._shopOfferMats(),after);
  assert(!X._shopRestock(resumed.run._shopRoll));assert.equal(resumed.run.gold,3000);
  resumed.run.tier=4;assert(!X._shopRestock(resumed.run._shopRoll));
  const old=X._shopOfferMats();
  const again=X._nextCounter(resumed.run._shopRoll);
  const saved=JSON.parse(JSON.stringify(resumed));
  X.set(saved,null);
  assert.deepEqual(X._nextCounter(saved.run._shopRoll),again);
  assert(again.next.special);
  const bad=structuredClone(again);
  bad.next.special.mark.t=again.next.special.mark.t==='break'?'snare':'break';
  assert(!X._shopRestock(saved.run._shopRoll,bad));
  assert(X._shopRestock(saved.run._shopRoll,again));
  assert(!old.includes(again.mat));
  assert(X._shopOfferMats().includes(again.mat));
  assert.equal(X._dicePrice(again.mat),again.price);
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
  assert.equal(R.prizeDie(r,{dice:['iron','flint','lucky']}).mat,'flint');
  r.dieEnch[5]={t:'ward'};assert.equal(R.prizeSwaps(r,{dice:['amber']}).length,6);
}
assert.equal(R.purse(1,'hoard',false,false,true),R.purse(1,'ones',false,false,true));
assert.deepEqual([-1,0,1,5,10].map(g=>R.rollToll(g,5)),[0,0,1,5,5]);
{
  const r=start(123,'bone').run;
  r.dice=['silver','bone','bone','bone','bone','iron'];r.dieEnch=[null,{t:'ward'}];
  const pat={dice:['jade','amber','jade','silver','lucky','bone']};
  const options=R.prizeSwaps(r,pat);
  assert.deepEqual([...new Set(options.map(x=>x.mat))],['jade','amber']);
  assert.deepEqual(options.filter(x=>x.mat==='amber').map(x=>x.slot),[2,3,4,5,0,1]);
  assert(!R.prizeSwaps(r,pat,true).some(p=>p.mat===p.out||p.mat==='lucky'));
  const pick=options.find(p=>p.mat==='amber'&&p.slot===4);
  r.dice[4]='lead';assert(!R.takePrize(r,pat,pick));r.dice[4]='bone';
  assert(R.takePrize(r,pat,pick));assert(!R.takePrize(r,pat,options[0]));
  assert.equal(r.dice[4],'amber');
  const die=m=>({effect:m==='amber'});
  r.dieEnch[4]={t:'tithe'};
  const risk=R.wagerRisk(r,die);
  assert.equal(risk.mark,'tithe');assert.equal(risk.slot,4);
  assert.deepEqual(R.loseWager(r,die),risk);
  assert.equal(r.dice[4],'bone');assert.equal(r.dieEnch[4],null);assert.equal(r.dieEnch[1].t,'ward');
  r.diceInv=['amber'];r.dieEnchInv=[{t:'trade'}];
  assert.equal(R.loseWager(r,die).key,'diceInv');assert(!r.diceInv.length&&!r.dieEnchInv.length);
}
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

{
  // Holding six special dice must not lock a player out of a new material.
  const pat={dice:['flint']};
  for(let i=0;i<6;i++){
    const dice=['amber','silver','jade','starstone','obsidian','vagabond'];
    const marks=dice.map(()=>({t:'fog',face:1}));
    const r={dice:dice.slice(),dieEnch:marks.slice(),tier:5};
    const swaps=R.prizeSwaps(r,pat);
    assert.equal(swaps.length,6);
    const slot=swaps.find(p=>p.slot===i);
    assert.deepEqual(slot.loss,marks[i]);
    r.dieEnch[i]={t:'ward',face:1};
    assert(!R.takePrize(r,pat,slot));
    r.dieEnch[i]=marks[i];
    assert(R.takePrize(r,pat,slot));
    dice[i]='flint';marks[i]=null;
    assert.deepEqual(r.dice,dice);assert.deepEqual(r.dieEnch,marks);
    assert(!R.takePrize(r,pat,slot));
  }
}
