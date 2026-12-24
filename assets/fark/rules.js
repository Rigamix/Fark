// Pure scoring decisions. Inputs are snapshots or borrowed read-only dice.
// No timers, UI, random draws, charges or game globals belong here.
const FarkRules=(()=>{
'use strict';
function bonus(fact,amount,reason){
  return {rules:[{when:[{fact,is:true}],op:'add',amount,reason}]};
}
const recipes={
  cultivate:bonus('grown',{fact:'growth'},'Stored Jade growth'),
  palm_adjacent:bonus('adjacent',{fact:'palmPoints'},'Kept beside the Palm'),
  fang:bonus('kept',200,'Kept the Fang'),
  vanguard:bonus('lead',300,'Leading one or five'),
  sequence:bonus('sequence',1500,'Consecutive row'),
  flanks:bonus('ends',200,'Both ends kept'),
  hot_hand:bonus('kept',{fact:'chainPoints'},'Consecutive keeps'),
  perfect_storm:bonus('large',400,'Five or more dice'),
  triple_hunter:bonus('triple',500,'First natural triple'),
  bloom:{rules:[{when:[{fact:'jadePattern',is:true}],op:'add',amount:{parameter:'p'},reason:'Jade in a scoring pattern'}]},
  short_fuse:{rules:[{when:[{fact:'rollCount',atLeast:{parameter:'lit',fallback:3}}],op:'multiply',amount:{parameter:'p',fallback:2},reason:'Ignition roll reached'}]},
  vanguard_f:{fallbackTier:3,tiers:{
    1:[{when:[{fact:'hitFirst',is:true}],op:'add',amount:200,reason:'First position scores'}],
    2:[{when:[{fact:'hitFirst',is:true}],op:'add',amount:350,reason:'First position scores'},
       {when:[{fact:'hitLast',is:true}],op:'add',amount:350,reason:'Last position scores'}],
    3:[{when:[{fact:'bothEnds',is:true}],op:'add',amount:1200,reason:'Both positions score'},
       {when:[{fact:'oneEnd',is:true}],op:'add',amount:350,reason:'One end scores'}]
  }}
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

function relics(row,dice,effect){
  const hits=[];
  for(const [i,d] of row.entries()){
    const e=effect(d);
    if(!e||!['palm_adjacent','fang'].includes(e.mechanic))continue;
    const neighbors=[row[i-1],row[i+1]].filter(x=>x&&dice.includes(x)).length;
    const facts={kept:dice.includes(d),adjacent:neighbors>0,palmPoints:neighbors*(e.amount??100)};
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
function keep({rest,icons=[],row=[],actor,cards,locked,context,resolve}){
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
  const legal=Number.isFinite(pts)&&(pts>0||(pts===0&&icons.length>0));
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
    const rank=(candidate.equipped?2:0)+(candidate.tier?1:0);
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
function breakChoice(family,state){
  const amount=Math.min(Math.max(0,state._oLastBank||0),Math.max(0,state.oPts||0));
  const banking=!!(state._breakThenBank||state._breakBankNow||state._zeroHourEnds);
  switch(family){
    case 'obsidian':return {label:'+1,000',points:1000};
    case 'vagabond':return {label:amount?'+'+amount:'',points:amount};
    case 'starstone':return {label:'+1 turn'};
    case 'silver':return {label:'Bank'};
    case 'jade':return {label:banking?'':'Reroll'};
    case 'amber':return {label:banking||state._bustImmuneTurn?'':'Save'};
    default:return {label:''};
  }
}
// Take the toll up front, including on a bust. Playing with an empty purse stays possible.
function rollToll(gold,fee){return Math.min(Math.max(0,gold),fee);}
// One new material from the patron's actual set in lieu of a card or skip gold.
function prizeDie(run,pat){
  if(run._fkArmed||run._prizeTier===run.tier)return null;
  const owned=new Set([...run.dice,...(run.diceInv||[])]);
  const mat=['starstone','jade2','jade','silver','amber','obsidian','vagabond','lead','flint','iron']
    .find(m=>!owned.has(m)&&pat.dice?.includes(m));
  if(!mat)return null;
  // Offer a specific swap. A player's marked dice, relics and rarer
  // materials are never put up as the cost of the prize.
  const grades=['bone','iron','flint','lead'];
  const limit=grades.includes(mat)?grades.indexOf(mat):grades.length;
  for(const out of grades.slice(0,limit)){
    const slot=run.dice.findIndex((m,i)=>m===out&&!run.dieEnch?.[i]);
    if(slot!==-1)return {mat,slot,out};
  }
  return null;
}
function takePrize(run,pat,pick){
  const actual=prizeDie(run,pat);
  if(!actual||!pick||actual.mat!==pick.mat||actual.out!==pick.out||actual.slot!==pick.slot)return false;
  run.dice[actual.slot]=actual.mat;
  run._prizeTier=run.tier;
  return true;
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
// Explain new combinations in plain language while the die is over a slot.
function shopHint(mat,dice,slot){
  const old=new Set(handGuide(dice).map(h=>h.name));
  const next=dice.map((m,i)=>i===slot?mat:m);
  const hand=handGuide(next).find(h=>!old.has(h.name));
  if(!hand)return null;
  if(hand.name===hands.mixed.name)return {...hand,tip:'Six different dice'};
  if(hand.name===hands.fire.name)return {...hand,tip:'Amber + Jade'};
  return null;
}
// Winnings are scaled first. The exact stake paid is returned once.
function purse(tier,persona,sealed,doubled,high,stake=0){
  const reward=(20+12*tier)*(sealed?2:1)*(doubled?2:1);
  const multiplier=!high?1:(persona==='hoard'||persona==='triples'?2:1.5);
  return Math.floor(reward*multiplier)+stake;
}
// The optional purse buys one substantial enchant or several ordinary dice.
function spoilsGold(){return 400;}
function hotReward(previous=0,mates=false,scored=0){
  const amount=(mates?500:250)+250*Math.min(2,Math.max(0,previous));
  return scored===6?amount*2:amount;
}
// A draft can echo one of the player's purchases. These are existing cards,
// with their ordinary rules, prerequisites and caps.
const pairings=Object.freeze({
  ward:['short_fuse','Ward saves turn points. Your bank can still burn.'],
  snare:['stargazer','Peek before risking the Snare on another roll.'],
  fog:['ill_omen','Fog gives them fewer dice to score with.'],
  snuff:['ill_omen','Snuff gives them one fewer die for the whole turn.'],
  trade:['transmute','Change your Trade die to arrows, then keep it.'],
  break:['transmute','Change your Break die to a skull, then keep it.'],
  quicksilver:['slow_cook','Use Reroll to keep a long turn alive.'],
  tithe:['transmute','Turn your Gold die to its coin, then keep it.']
});
function markPartners(enchants=[]){
  return [...new Set((enchants||[]).map(e=>pairings[e?.t]?.[0]).filter(Boolean))];
}
function markPair(id,enchants=[]){
  const mark=(enchants||[]).find(e=>e&&pairings[e.t]?.[0]===id)?.t;
  return mark?{mark,hint:pairings[mark][1]}:null;
}
// One named bonus per keep. Read the existing scoring groups, never invent
// a legal keep or inspect unselected values. Row order matters for Vagabond.
const hands=freeze({
  six:{name:'Six of a Kind',amount:1500,tone:'gold'},
  mixed:{name:'Full Table',amount:800,tone:'gold'},
  fire:{name:'Wildfire',amount:550,tone:'ember'},
  black:{name:'Black Sixes',amount:650,tone:'stone'},
  stars:{name:'Constellation',amount:500,tone:'sky'},
  amber:{name:'Honeycomb',amount:250,tone:'ember'},
  jade:{name:'Overgrowth',amount:250,tone:'leaf'},
  flint:{name:'Sparks',amount:250,tone:'ember'},
  road:{name:'Crossroads',amount:350,tone:'gold'},
  silver:{name:'Loose Change',amount:250,tone:'silver'}
});
// Show only the paths available from the current loadout in the scoring sheet.
function handGuide(materials=[]){
  const mats=new Set(materials.map(m=>String(m).replace(/^jade[23]$/,'jade')));
  const tips=[];
  const add=(key,description)=>tips.push({...hands[key],description});
  add('six','Keep six of a kind.');
  if(mats.size>=6)add('mixed','Score six different materials at once. All Jade counts as one.');
  if(mats.has('amber')&&mats.has('jade'))add('fire','Make four or more alike with Amber and a wild Jade.');
  if(mats.has('obsidian'))add('black','Score three or more 6s with Obsidian.');
  if(mats.has('starstone'))add('stars','Score a 1–6 straight with Starstone.');
  if(mats.has('vagabond'))add('road','Slide Vagabond between two matching faces. Score all three together.');
  if(mats.has('silver'))add('silver','From roll two, score a 1 and a 5 as singles. Use Silver for either.');
  if(mats.has('amber'))add('amber','Make four or more alike with Amber.');
  if(mats.has('jade'))add('jade','Use a wild Jade to make four or more alike.');
  if(mats.has('flint'))add('flint','Score three or more 4s with Flint.');
  return tips;
}
function specialKeep(row,dice,hand,hushed=false,roll=1,singleAwards=[]){
  if(!hand||dice.length<2||hand.faces.length!==dice.length)return null;
  let win=null;
  const offer=id=>{
    const next=hands[id];
    if(!win||next.amount>win.amount||next.amount===win.amount&&next.name<win.name)win=next;
  };
  const groups=hand.patterns,used=hand.usedIndices;
  if(groups.some(p=>p.type==='kind'&&p.indices.length===6))return hands.six;
  if(used.length===6&&!hushed&&new Set(used.map(i=>String(dice[i].mat||'bone').replace(/^jade[23]$/,'jade'))).size===6)offer('mixed');
  for(const p of groups){
    const ids=p.indices;
    const has=mat=>ids.some(i=>dice[i].mat===mat);
    if(p.type==='kind'&&ids.length>=3){
      if(p.face===4&&has('flint'))offer('flint');
      if(hushed)continue;
      if(p.face===6&&has('obsidian'))offer('black');
      const amber=has('amber');
      const wild=p.wildIndices.some(i=>/^jade/.test(dice[i].mat));
      if(amber&&wild&&ids.length>=4)offer('fire');
      if(ids.length>=4){
        if(amber)offer('amber');
        if(wild)offer('jade');
      }
    }
    if(!hushed&&p.type==='straight'&&ids.length===6&&has('starstone'))offer('stars');
  }
  if(hushed)return win;
  if(roll>=2&&dice.some(d=>d.mat==='silver')){
    const singles=singleAwards.filter(a=>a.points>0&&[1,5].includes(dice[a.index].val)).map(a=>a.index);
    if(singles.some(i=>dice[i].mat==='silver')&&singles.some(i=>dice[i].val===1)&&singles.some(i=>dice[i].val===5))offer('silver');
  }
  if(used.length>=3&&used.some(i=>dice[i].mat==='vagabond')){
    const kept=d=>d&&used.some(i=>dice[i]===d);
    for(let j=1;j<row.length-1;j++){
      const d=row[j],a=row[j-1],b=row[j+1];
      if(d?.mat==='vagabond'&&kept(d)&&kept(a)&&kept(b)&&a.val===b.val&&
         (!Number.isInteger(d.lane)||a.lane===d.lane-1&&b.lane===d.lane+1)){offer('road');break;}
    }
  }
  return win;
}
// Tips use the equipment actually at the table. They never change a draw.
function buildHint(id,dice=[]){
  const has=mat=>dice.includes(mat);
  if(id==='transmute'){
    if(has('amber')&&dice.some(m=>/^jade/.test(m)))return ['Wildfire','Turn Jade to 6 to join an Amber triple.'];
    if(has('flint'))return ['Flint','Two 4s already? Make a third with Flint.'];
    if(has('obsidian'))return ['Obsidian','Make triple 6s with Obsidian for Black Sixes.'];
    if(has('amber'))return ['Amber','Add a fourth matching die to an Amber triple.'];
  }
  if(id==='vanguard_f'&&has('vagabond'))return ['Vagabond','Move to the edge for Vanguard, or between matches for Crossroads.'];
  if(id==='steady_hand'&&has('starstone'))return ['Starstone','One face short of a full straight? Reroll the odd die.'];
  if(id==='slow_cook'&&has('silver'))return ['Silver','From roll two, pair a Silver 1 with a 5, or a Silver 5 with a 1.'];
  return null;
}
function partners(dice=[]){
  const cards=new Set();
  for(const mat of dice){
    if(typeof mat==='string'&&mat.startsWith('jade')){cards.add('cultivate');cards.add('bloom');}
    if(mat==='amber')cards.add('transmute');
    if(mat==='vagabond')cards.add('vanguard_f');
    if(mat==='silver')cards.add('slow_cook');
    if(mat==='obsidian')cards.add('double_or_nothing');
    if(mat==='starstone')cards.add('falling_star');
  }
  return [...cards];
}
return Object.freeze({restockCost,newStock,rollToll,prizeDie,takePrize,shopHint,purse,spoilsGold,hotReward,hands,handGuide,specialKeep,buildHint,partners,markPartners,markPair,recipes,plan,keep,extras,relics,selections,lesson,teach,breakChoice});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=FarkRules;
