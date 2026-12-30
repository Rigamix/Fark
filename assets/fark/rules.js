// Pure scoring decisions. Inputs are snapshots or borrowed read-only dice.
// No timers, UI, charge mutation or game globals. Drafts take an explicit random source.
const FarkRules=(()=>{
'use strict';
// Read the actual numbered lanes. Empty, banked and frozen seats stop a chain.
function trail(pool,start,step=1){
  if(!start||!Number.isInteger(start.lane)||Math.abs(step)!==1)return [];
  const at=new Map(pool.filter(d=>!d.committed&&!d._shattered&&!d._frozen&&!d._fogged).map(d=>[d.lane,d]));
  const row=[];
  for(let n=start.lane;at.has(n);n+=step)row.push(at.get(n));
  return row;
}
function sideFace(top,index){
  return Array.from({length:6},(_,i)=>i+1).filter(face=>face!==top&&face!==7-top)[index];
}
function reprisalStake(points){
  return Number.isFinite(points)?Math.max(0,Math.floor(points/2)):0;
}
function collision(a,b,draw){
  if(!a||!b||a===b||a.val===b.val)return null;
  const [receiver,source]=draw()<.5?[a,b]:[b,a];
  return {receiver,source,from:receiver.val,val:source.val};
}
function bonus(fact,amount,reason){
  return {rules:[{when:[{fact,is:true}],op:'add',amount,reason}]};
}
const recipes={
  cultivate:bonus('grown',{fact:'growth'},'Stored Jade growth'),
  palm_adjacent:bonus('adjacent',{fact:'palmPoints'},'Kept beside the Palm'),
  drag_reorder:bonus('edge',{fact:'edgePoints'},'Scored at the end of the row'),
  fang:bonus('kept',200,'Kept the Fang'),
  vanguard:bonus('lead',300,'Leading one or five'),
  sequence:bonus('sequence',1500,'Consecutive row'),
  flanks:bonus('ends',200,'Both ends kept'),
  hot_hand:bonus('kept',{fact:'chainPoints'},'Consecutive keeps'),
  perfect_storm:bonus('large',400,'Five or more dice'),
  triple_hunter:bonus('triple',500,'First natural triple'),
  bloom:{rules:[{when:[{fact:'jadePattern',is:true}],op:'add',amount:{parameter:'p'},reason:'Jade in a scoring pattern'}]},
  short_fuse:{rules:[{when:[{fact:'rollCount',atLeast:3}],op:'multiply',amount:{parameter:'p',fallback:2},reason:'Ignition roll reached'}]},
  vanguard_f:bonus('hitFirst',{parameter:'p',fallback:150},'First die scores')
};
function _commitRecipeNumber(value,context){
  if(typeof value==='object'&&value){
    if(typeof value.fact==='string')return numeric(context.facts[value.fact]);
    var params=context.parameters||{},name=value.parameter;
    if(typeof name!=='string'||!Object.prototype.hasOwnProperty.call(params,name)){
      if(value.fallback===undefined)throw Error('Missing recipe parameter');
      value=value.fallback;
    }else{
      var row=params[name],n=Array.isArray(row)?row[(context.tier||1)-1]:undefined;
      value=n??value.fallback;
    }
  }
  return numeric(value);
}
function numeric(value){
  if(!Number.isFinite(value)||value<0)throw Error('Invalid recipe value');
  return value;
}
function plan(recipe,context){
  if(!recipe||!context)throw Error('Missing commit recipe context');
  var rules=recipe.rules;
  if(recipe.tiers){
    var tier=Object.prototype.hasOwnProperty.call(recipe.tiers,context.tier)?context.tier:recipe.fallbackTier;
    rules=recipe.tiers[tier];
  }
  if(!Array.isArray(rules))throw Error('Missing recipe rules');
  var add=0,multiply=1,operations=[];
  rules.forEach(function(rule){
    if(!rule||!['add','multiply'].includes(rule.op)||!Array.isArray(rule.when))throw Error('Invalid recipe operation');
    var amount=_commitRecipeNumber(rule.amount,context),matches=true;
    if(rule.op==='multiply'&&amount===0)throw Error('Invalid recipe multiplier');
    rule.when.forEach(function(condition){
      if(!condition||!Object.prototype.hasOwnProperty.call(context.facts||{},condition.fact))throw Error('Unknown recipe fact');
      var actual=context.facts[condition.fact];
      if(Object.prototype.hasOwnProperty.call(condition,'is')){
        if(typeof condition.is!=='boolean'||typeof actual!=='boolean'||condition.atLeast!==undefined)throw Error('Invalid recipe condition');
        if(actual!==condition.is)matches=false;
      }else if(condition.atLeast!==undefined){
        if(!Number.isFinite(actual))throw Error('Invalid numeric recipe fact');
        if(actual<_commitRecipeNumber(condition.atLeast,context))matches=false;
      }else throw Error('Missing recipe comparison');
    });
    if(!context.mine||!matches)return;
    if(rule.op==='add')add+=amount;else multiply*=amount;
    operations.push(Object.freeze({source:context.source,op:rule.op,amount:amount,reason:rule.reason||''}));
  });
  if(!Number.isFinite(add)||!Number.isFinite(multiply))throw Error('Recipe overflow');
  return Object.freeze({add:add,multiply:multiply,operations:Object.freeze(operations)});
}

function freeze(o){
  if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}
  return o;
}
freeze(recipes);

const edgePoints=150;
function relics(row,dice,effect){
  const hits=[];
  for(const [i,d] of row.entries()){
    const e=effect(d);
    if(!e||!['palm_adjacent','fang','drag_reorder'].includes(e.mechanic))continue;
    const neighbors=[row[i-1],row[i+1]].filter(x=>x&&dice.includes(x)&&
      (!Number.isInteger(d.lane)||!Number.isInteger(x.lane)||Math.abs(x.lane-d.lane)===1)).length;
    const facts={edge:(i===0||i===row.length-1)&&dice.includes(d),edgePoints,kept:dice.includes(d),adjacent:neighbors>0,palmPoints:neighbors*(e.amount??100)};
    for(const op of plan(recipes[e.mechanic],{source:d.mat,mine:true,facts}).operations)
      hits.push({op,die:d});
  }
  return hits;
}

// Consume once-per-roll flags only in the caller, after a legal commit.
function extras(row,dice,cards,state){
  const first=row[0], last=row[row.length-1], chain=state.chain+1;
  const sequence=state.armed&&cards.includes('sequence');
  const step=row.length>1?row[1].val-first.val:0;
  const facts={
    lead:dice.includes(first)&&[1,5].includes(first.val),
    sequence:sequence&&row.length>=3&&Math.abs(step)===1&&row.every((d,i)=>d.val===first.val+i*step),
    ends:first!==last&&dice.includes(first)&&dice.includes(last),
    kept:dice.length>0, chainPoints:chain*75, large:dice.length>=5,
    triple:!state.hunted&&dice.some(d=>dice.filter(x=>x.val===d.val).length>=3)
  };
  const ops=[];
  for(const source of ['vanguard','sequence','flanks','hot_hand','perfect_storm','triple_hunter']){
    if(cards.includes(source))ops.push(...plan(recipes[source],{source,mine:true,facts}).operations);
  }
  return {ops,sequence,chain};
}

// Score the entire selection first. Anchor can rescue only the physical last
// die. Remove it only if the full hand failed, retaining all other indices.
function keep({rest,row=[],actor,cards,locked,context,resolve}){
  const dice=rest.slice(), last=row[row.length-1];
  const anchor=['p','o'].includes(actor)&&cards.includes('anchor')&&last?.val===6&&dice.includes(last);
  if(anchor&&dice[dice.length-1]!==last){dice.splice(dice.indexOf(last),1);dice.push(last);}
  const values=dice.map(d=>d.val);
  if(row.length){
    const first=row[0];
    context={...context,_bookendsEligible:first!==last&&dice.includes(first)&&dice.includes(last)&&first.val===last.val};
  }
  function score(ds,ctx){
    return resolve(ds.map(d=>d.val),cards,locked,{...ctx},ds.map(d=>d.mat),ds.map(d=>d.ench||null));
  }
  let result=score(dice,context);
  if(anchor&&!result.valid){
    result=score(dice.slice(0,-1),{...context,_bookendsEligible:false});
    if(result.valid){
      const h=result.hand,index=dice.length-1;
      h.faces.push(6);h.resolvedFaces.push(6);h.usedIndices.push(index);
      h.counts[6]=(h.counts[6]||0)+1;
      let run=1;while(h.counts[6-run])run++;
      h.runLen=Math.max(run,h.runLen);
      result.used.push(true);
      result.singleAwards=[...(result.singleAwards||[]),{index,points:600}];
    }else result=score(dice,context);
  }
  result.dice=dice;
  result.anchor=!!(anchor&&result.valid);
  const pts=result.valid?result.total+(anchor?600:0):-1;
  const legal=Number.isFinite(pts)&&pts>0;
  return {result,values,anchor,pts,legal};
}
// At most 63 subsets for the standard six dice. Try singles first, stop
// at the first legal keep for bust checks. AI may request all candidates.
function* selections(free){
  for(let mask=1;mask<2**free.length;mask++)
    yield free.filter((_,i)=>mask&(1<<i));
}
// Each rival teaches one trick they actually carried. Scouting and the
// reward share the same ranking. Don't consume a roll to inspect a hand.
function lesson(hand,lookup){
  let pick=null,best=-1;
  const seen=new Set();
  for(const c of hand||[]){
    if(!c||seen.has(c.id))continue;
    seen.add(c.id);
    const candidate=lookup(c.id);
    if(!candidate||candidate.missing||candidate.tier>=candidate.cap)continue;
    const rank=(candidate.equipped?4:0)+(candidate.tier?2:0)+(c.prize?1:0);
    if(rank>best){best=rank;pick={id:c.id,tier:candidate.tier+1,upgrade:!!candidate.tier};}
  }
  return pick;
}
// Preserve the regular tavern draw and any naturally rolled higher tier.
// If three tavern cards were drawn, only the last one gives way.
function teach(offer,pick){
  if(!pick)return offer;
  const i=offer.findIndex(o=>o.id===pick.id);
  if(i>=0)offer[i].lesson=true;
  else{
    let slot=offer.length;
    if(slot>=3){
      slot=offer.findLastIndex(o=>o.upgrade!==undefined);
      if(slot<0)slot=offer.length-1;
    }
    offer[slot]={...pick,lesson:true};
  }
  return offer;
}
// Break sits one loose die out until its owner starts another turn.
const breakPoints=350;
// Take the toll up front, including on a bust. Playing with an empty purse stays possible.
function rollToll(gold,fee){return Math.min(Math.max(0,gold),fee);}
// Resolve both seats from the same snapshot before touching lane-bound marks,
// forecasts or preserved dice. Equal grades always break from the left.
function dieTransfer(mode,from,to,rank,floor=1){
  if(!from?.length||!to?.length)return null;
  const seat=(row,high)=>row.reduce((best,m,i)=>
    (high?rank(m)>rank(row[best]):rank(m)<rank(row[best]))?i:best,0);
  const best=seat(from,true),mat=from[best];
  if(mode==='downgrade_best'){
    const next=from.slice(),slots=[];
    for(let i=0;i<2;i++){
      const index=seat(next,true);
      if(rank(next[index])<=rank('bone'))break;
      slots.push(index);next[index]='bone';
    }
    return slots.length?{slots,replace:'bone'}:null;
  }
  const worst=seat(to,false);
  if(mode==='best_for_worst')return {slots:[best],replace:to[worst],receive:worst};
  if(!['take_best','take_and_use'].includes(mode)||from.length<=floor)return null;
  const receive=mode==='take_and_use'&&rank(mat)>rank(to[worst])?worst:null;
  return {slots:[best],receive};
}
// Each option describes one legal exchange. The first is the old quick pick.
// Use the same list for the table, the reward and final validation.
function prizeSwaps(run,pat,keeps=false){
  if(run.houseRule==='bone')return [];
  if(!keeps&&(run._fkArmed||run._prizeTier===run.tier))return [];
  const owned=new Set([...run.dice,...(run.diceInv||[])].map(m=>/^jade/.test(m)?'jade':m));
  const ordinary=['bone','iron','flint','lead'];
  const materials=['starstone','jade','silver','amber','obsidian','vagabond','lead','flint','iron'];
  const offers=[];
  const special=!keeps&&pat._visit?.prizeMark;
  const slots=run.dice.map((out,slot)=>({slot,out,grade:ordinary.indexOf(out)}));
  // Default to an unmarked, inexpensive die. Never silently sacrifice a mark.
  const cost=p=>(run.dieEnch?.[p.slot]?100:0)+(p.grade<0?4:p.grade);
  slots.sort((a,b)=>cost(a)-cost(b));
  // A marked copy can improve the same material. The outgoing mark is
  // part of the quote so an unseen enchant cannot be lost on a stale tap.
  const loss=slot=>run.dieEnch?.[slot]?{loss:{...run.dieEnch[slot]}}:{};
  const duplicateWard=special?.t==='ward'&&[...(run.dieEnch||[]),...(run.dieEnchInv||[])].some(e=>e?.t==='ward');
  if(special&&!duplicateWard&&materials.includes(special.mat)&&pat.dice.includes(special.mat)){
    const {mat,t,face}=special;
    for(const {slot,out} of slots){
      const prev=run.dieEnch?.[slot];
      if(out===mat&&prev?.t===t&&prev.face===face)continue;
      offers.push({mat,slot,out,...loss(slot),mark:face?{t,face}:{t}});
    }
  }
  for(const mat of keeps?[...new Set(pat.dice||[])]:materials){
    if(mat===special?.mat)continue;
    if(!mat||mat==='lucky'||!pat.dice?.includes(mat)||!keeps&&owned.has(mat))continue;
    // Rarity ranks suggestions, never which slot the player can choose.
    for(const {slot,out} of slots){
      if(mat!==out)offers.push({mat,slot,out,...loss(slot)});
    }
  }
  return offers;
}
function prizeDie(run,pat){return prizeSwaps(run,pat)[0]||null;}
function takePrize(run,pat,pick){
  const valid=pick&&prizeSwaps(run,pat).find(p=>p.mat===pick.mat&&p.out===pick.out&&p.slot===pick.slot);
  if(!valid||valid.loss?.t!==pick.loss?.t||valid.loss?.face!==pick.loss?.face||
    valid.mark?.t!==pick.mark?.t||valid.mark?.face!==pick.mark?.face)return false;
  if(valid.mark||valid.loss)(run.dieEnch??=Array(run.dice.length).fill(null))[pick.slot]=valid.mark||null;
  run.dice[pick.slot]=pick.mat;
  run._prizeTier=run.tier;
  return true;
}
// The rival always picks by grade, breaking ties from the left.
function wagerRisk(run,getDie){
  let best=null,rank=-1;
  for(const key of ['dice','diceInv']){
    (run[key]||[]).forEach((mat,slot)=>{
      const d=getDie(mat),value=d.relic?3:d.effect?2:mat!=='bone'?1:0;
      if(value<=rank)return;
      const ench=key==='dice'?'dieEnch':'dieEnchInv';
      best={mat,slot,key,ench,mark:run[ench]?.[slot]?.t||null};rank=value;
    });
  }
  return best;
}
function loseWager(run,getDie){
  const lost=wagerRisk(run,getDie);
  if(!lost)return null;
  const {key,ench,slot}=lost;
  // Preserve the other lanes, including all attached enchantments.
  if(key==='dice'){
    run.dice[slot]='bone';
    if(run[ench])run[ench][slot]=null;
  }else{
    run[key].splice(slot,1);run[ench]?.splice(slot,1);
  }
  return lost;
}
// Lay out as many different types as possible, using only unsold stock.
function newStock(offers,available,random){
  const pool=available.filter(m=>!offers.includes(m));
  if(!pool.length)return null;
  const order=[];
  while(pool.length)order.push(pool.splice(Math.floor(random()*pool.length),1)[0]);
  return order.concat(offers);
}
const restockCost=150;
// Winnings are scaled first. The exact stake paid is returned once.
function purse(tier,persona,sealed,doubled,high,stake=0){
  const reward=(20+12*Math.min(tier,1)+5*Math.max(0,tier-1))*(sealed?2:1)*(doubled?2:1);
  const multiplier=high?1.5:1;
  return Math.floor(reward*multiplier)+stake;
}
// Compare trophies with a modest early purse or a full late enchant.
function spoilsGold(tier=0){return [200,225,250,250,275,300,300,300][tier]||150;}
function hotReward(){return 300;}
// The destination is a coin toss. Only the top tier guarantees that both
// dice will score. No random draw is consumed by the card preview.
function luckyDip(tier,a,b,draw,roll){
  const [one,other]=draw()<.5?[b,a]:[a,b];
  return [[one,tier>=2?1:5],[other,tier>=3?(draw()<.5?1:5):roll(other)]];
}
// Each entry is a physical face of the card die. Zero is a skull.
const wagerBase=Object.freeze([2,0,3,0,2,0]),wagerTop=Object.freeze([2,0,3,0,3,0]);
function wagerFaces(tier=1){return tier>=3?wagerTop:wagerBase;}
// Grow on the triggering keep, exactly once per die. A preview never writes.
function jadeGrowth(scored,wild,stored){
  const step=150,used=new Set(scored.map(d=>d.lane).filter(n=>Number.isInteger(n)&&n>=0));
  const lanes=[...new Set(wild.map(d=>d.lane).filter(i=>used.has(i)))];
  let total=step*lanes.length;
  for(const lane of used)total+=stored[lane]||0;
  return {total,lanes,step};
}
// A draft can echo one of the player's purchases. These are existing cards,
// with their ordinary rules, prerequisites and caps.
const pairings=Object.freeze({
  ward:'short_fuse',snare:'stargazer',fog:'ill_omen',snuff:'ill_omen',
  trade:'transmute',break:'transmute',quicksilver:'slow_cook',tithe:'transmute'
});
function markPartners(enchants=[]){
  return [...new Set((enchants||[]).map(e=>pairings[e?.t]).filter(Boolean))];
}
function markPair(id,enchants=[]){
  const mark=(enchants||[]).find(e=>e&&pairings[e.t]===id)?.t;
  return mark?{mark}:null;
}
// Offer variety only. No matching bonus, card gate or recommended move.
const support={
  amber:['transmute','honeytrap','counterfeit'],vagabond:['vanguard_f','domino','newtons_cradle'],silver:['slow_cook','preserve','stargazer'],
  obsidian:['double_or_nothing','falling_star','reprisal'],starstone:['falling_star','preserve','stargazer'],
  jade:['cultivate','bloom']
};
// Only the first reward. Every suggestion is a normal card that also
// works without this pairing. Keep a third slot free for a different idea.
const openingFriends={
  amber:['honeytrap','counterfeit','steady_hand'],
  silver:['last_chance','slow_cook','short_fuse'],
  jade:['cultivate','transmute','honeytrap'],
  obsidian:['falling_star','retort','dead_mans_wager'],
  starstone:['falling_star','preserve','steady_hand'],
  vagabond:['domino','newtons_cradle','tar_pit']
};
function openingFriendsFor(mat){
  return Object.hasOwn(openingFriends,mat)?openingFriends[mat].slice():[];
}
// One slot in the draft may echo a repeated material. Never replace a
// promised card or create a prerequisite. Tied materials share the pool.
function leanings(dice=[]){
  const counts=new Map();
  for(const mat of dice){
    const key=/^jade/.test(mat)?'jade':mat;
    if(Object.hasOwn(support,key))counts.set(key,(counts.get(key)||0)+1);
  }
  const most=Math.max(2,...counts.values());
  return partners([...counts.keys()].filter(k=>counts.get(k)===most));
}
function partners(dice=[]){
  return [...new Set(dice.flatMap(m=>support[/^jade/.test(m)?'jade':m]||[]))];
}
// A single observed fact, never a forecast or a retroactive payout.
// Read the finished match only. Missing counters in older saves stay quiet.
function rewardNote(card,tier,match){
  if(!match||!card)return '';
  const count=value=>Number.isSafeInteger(value)&&value>0?value:0;
  const points=n=>n.toLocaleString('en-US');
  const rolls=count(match._featMaxRolls),busts=count(match._featBusts);
  const bank=count(match._featMaxBank),gap=count(match._featMaxDeficit);
  switch(card.id){
    case 'short_fuse':case 'slow_cook':
      if(rolls>=(card.id==='slow_cook'?2:3))return 'Your longest turn lasted '+rolls+' rolls.';
      break;
    case 'falling_star':
      if(bank&&bank>=card.p?.[tier-1])return 'Your best bank was '+points(bank)+'.';
      break;
    case 'reprisal':
      if(gap>=1000)return 'You came back from '+points(gap)+' behind.';
      break;
    case 'retort':case 'fools_gold_f':
      if(busts)return 'You busted '+(busts===1?'once':busts===2?'twice':busts+' times')+' this match.';
      break;
  }
  return '';
}
// Deal without replacement. Exclude only the last complete trio, in any order.
// A reload reuses the saved deal without advancing the random stream.
function opening(keys,previous,saved,random){
  const valid=a=>Array.isArray(a)&&a.length===3&&new Set(a).size===3&&a.every(k=>keys.includes(k));
  if(valid(saved))return saved.slice();
  const trios=[];
  for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++)for(let k=j+1;k<keys.length;k++){
    const trio=[keys[i],keys[j],keys[k]];
    if(keys.length>3&&valid(previous)&&trio.every(x=>previous.includes(x)))continue;
    trios.push(trio);
  }
  const deal=trios[Math.floor(random()*trios.length)];
  for(let i=deal.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [deal[i],deal[j]]=[deal[j],deal[i]];
  }
  return deal;
}
// Bloom needs a Jade die. Bone Dry substitutes a different, playable
// starter while keeping the other two offers and the saved deal intact.
function bonePartner(keys,offer){
  return keys.find(k=>k!=='jade'&&!offer.includes(k));
}
return Object.freeze({trail,sideFace,reprisalStake,collision,opening,bonePartner,restockCost,newStock,rollToll,dieTransfer,prizeDie,prizeSwaps,takePrize,wagerRisk,loseWager,purse,spoilsGold,hotReward,luckyDip,wagerFaces,jadeGrowth,partners,leanings,openingFriendsFor,markPartners,markPair,rewardNote,recipes,plan,keep,extras,relics,edgePoints,selections,lesson,teach,breakPoints});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=FarkRules;
