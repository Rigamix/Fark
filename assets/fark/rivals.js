// The rival and the balance bot make their choices on the visible throw.
// Decisions never receive an RNG. Draw only after a legal play is committed.
const FarkRivals=(()=>{
'use strict';
const rules=typeof module!=='undefined'&&module.exports?require('./rules.js'):FarkRules;
const changes=new Set(['transmute','newtons_cradle','magnet','domino','lucky_dip',
  'counterfeit','juggler','steady_hand','dead_mans_wager','sacrifice','powder_keg','encore']);
const loose=d=>!d.kept&&!d.committed&&!d._frozen&&!d._fogged&&!d._shattered;
function deck(rung,mats=rung?.dice||[],born=()=>null){
  const mark=rung?._visit?.prizeMark;
  const slot=mark?mats.indexOf(mark.mat):-1;
  return mats.map((m,i)=>{
    const fixed=born(m);
    if(fixed)return {...fixed,born:true};
    const e=rung?.dieEnch?.[i];
    if(e)return {...e};
    if(i!==slot||!mark?.t)return null;
    return mark.face?{t:mark.t,face:mark.face}:{t:mark.t};
  });
}
// A patron can bring one worked prize die from table four. Keep the mark
// stable for this room and respect the one-Ward limit.
function prize(mat,seed,faces,hasWard=false){
  const types=['snare','fog','snuff','quicksilver','tithe','break','trade','ward'];
  const pick=types[seed%types.length];
  const t=!faces.length||(hasWard&&pick==='ward')?'quicksilver':pick;
  return t==='quicksilver'?{mat,t}:{mat,t,face:faces[(seed>>>3)%faces.length]};
}
// Both seats share the same match-only exchange. The boards can shrink or
// slide separately, so track the addresses independently for the return.
function exchange(s,lane){
  const mine=s.matchDice?.[lane],theirs=s.matchOppDice?.[lane];
  if(!Number.isInteger(lane)||!mine||!theirs)return null;
  const myEn=s._enchArr?.[lane]||null,theirEn=s._oEnchArr?.[lane]||null;
  s.matchDice[lane]=theirs;s.matchOppDice[lane]=mine;
  for(const key of ['_enchArr','_oEnchArr'])if(s[key])s[key][lane]=null;
  for(const key of ['_cultArr','_oCultArr'])if(s[key])s[key][lane]=0;
  const trade={lane,oLane:lane,mine,theirs,myEn,theirEn,cnt:s.matchDice.filter(m=>m===theirs).length};
  (s._tradeSwaps??=[]).push(trade);
  return trade;
}
// No loadout splice. Even a Hot Dice refill skips this seat, and the
// next turn deals its original material, growth and mark again.
function fracture(row,d,cuts){
  const slot=row.indexOf(d);
  if(slot<0||!loose(d)||d._preserved||!Number.isInteger(d.lane)||d.lane<0||cuts.includes(d.lane))return false;
  cuts.push(d.lane);
  row.splice(slot,1);
  d._shattered=true;
  return true;
}
function victim(row,source,held=[]){
  // Save a working die if there is a plain, unmarked alternative.
  const choices=row.filter(d=>loose(d)&&d!==source&&!d._preserved&&!held.includes(d));
  return choices.find(d=>d.mat==='bone'&&!d.ench)||choices.find(d=>!d.ench)||choices[0];
}
// One legal slide at a time. Held, missing and obscured seats never enter
// the permutation. Only improve a keep the rival can already see.
function slide(row,free,keep,{vanguard=0,snares=[],sleight=-1}={}){
  const mobile=d=>d.mat==='vagabond'||d.mat==='finnicks_palm';
  if(!keep.length||!free.some(mobile))return null;
  const slots=free.filter(loose).sort((a,b)=>a.lane-b.lane);
  if(slots.length<2)return null;
  const first=Math.min(...row.map(d=>d.lane)),last=Math.max(...row.map(d=>d.lane));
  const scoring=new Set(keep);
  if(!scoring.size)return null;
  function value(list){
    const hits=new Set(slots.flatMap((d,i)=>scoring.has(list[i])?[d.lane]:[]));
    let points=hits.has(first)?vanguard:0;
    for(const [i,d] of list.entries())if(d.mat==='vagabond'&&scoring.has(d)&&
        (slots[i].lane===first||slots[i].lane===last))points+=rules.edgePoints;
    for(let i=0;i<list.length;i++)if(list[i].mat==='finnicks_palm'){
      const lane=slots[i].lane;
      points+=100*(Number(hits.has(lane-1))+Number(hits.has(lane+1)));
    }
    if(hits.has(sleight))points-=500;
    for(const m of snares)if(hits.has(m.lane))points-=m.x2?450:300;
    return points;
  }
  let best=value(slots),plan=null;
  for(let from=0;from<slots.length;from++){
    if(!mobile(slots[from]))continue;
    for(let to=0;to<slots.length;to++){
      if(from===to)continue;
      const order=slots.slice();
      order.splice(to,0,order.splice(from,1)[0]);
      // An active symbol needs a legal target. Don't change which
      // opposing die it hits or dislodge an already useful enchant.
      if(order.some((d,i)=>d!==slots[i]&&d.ench&&d.val===d.ench.face))continue;
      const points=value(order);
      if(points<=best)continue;
      best=points;plan={slots,order,from,to};
    }
  }
  return plan;
}
function applySlide({slots,order},mats,ench,growth,loans=[],key='oLane'){
  const dest=slots.map(d=>d.lane);
  const moved=new Map(order.map((d,i)=>[d.lane,dest[i]]));
  for(const item of loans)if(moved.has(item[key]))item[key]=moved.get(item[key]);
  for(const arr of [mats,ench,growth]){
    if(!arr)continue;
    const values=order.map(d=>arr[d.lane]);
    dest.forEach((lane,i)=>arr[lane]=values[i]);
  }
  order.forEach((d,i)=>d.lane=dest[i]);
}
function choose({cards,free,keep,score,bank=0,gap=0,need=Infinity,size=6,roll=1,
  first=true,held=[],hidden=[],doubled=false,capped=false,turnsLeft=Infinity,patron,trail,icon=()=>false}){
  if(!keep?.length||!free?.length||score+bank>=need)return null;
  const pool=free.filter(loose);
  const rowThrow=()=>[...pool,...hidden].sort((a,b)=>a.lane-b.lane);
  const spare=pool.filter(d=>!keep.includes(d)&&!icon(d));
  // Preserve valuable marks as destinations to keep. Their values can
  // still form pairs and serve as the source for a copy or a collision.
  const safe=pool.filter(d=>!icon(d));
  const count=d=>pool.filter(o=>d.val===o.val).length;
  const singles=spare.slice().sort((a,b)=>count(a)-count(b));
  // When there is a choice, chase the more valuable triple. The throw
  // still has the same two outcomes, with neither drawn until impact.
  const power=d=>(d.val===1?10:d.val)*(pool.some(o=>o.val===d.val&&o.mat==='amber')?2:1);
  const pairs=spare.slice().sort((a,b)=>count(b)-count(a)||power(b)-power(a));
  const pair=pairs.find(d=>count(d)===2);
  // Risk a loose Amber in a collision when it could join the winning set.
  const single=singles.find(d=>d.val!==pair?.val&&d.mat==='amber'&&count(d)===1)||singles.find(d=>d.val!==pair?.val);
  // Spend a charge on the visible opportunity that suits this player.
  // Never sample a collision, reroll or opponent's next face to rank it.
  const small=score+bank<500,urgent=turnsLeft<=1||gap>=need-500;
  const canSave=!urgent&&gap<500;
  const candidates=[];
  for(const c of cards||[]){
    if(!changes.has(c.id)||c.broken||!(c.charges>0))continue;
    const offer=(rank,dice,dir=1)=>{
      if(canSave){
        if(patron==='mabel'&&!small&&c.id==='lucky_dip')return;
        if(patron==='finnick'&&c.id==='juggler'&&spare.length<3)return;
        if(patron==='corvus'&&c.id==='counterfeit'&&rank<100)return;
        if(patron==='brutus'&&c.id==='newtons_cradle'&&dice.length<2)return;
        if(patron==='aldric'&&c.id==='magnet'&&dice.length<2)return;
        if(patron==='grog'&&c.id==='domino'&&spare.length<2)return;
        // Never burn the last throw correcting a made set. Save the
        // charge for the next time this customer is short of a bank.
        if(['Osgood','Twill','Remny','Ollis','Corbin'].includes(patron)&&!small&&
           ['steady_hand','lucky_dip','juggler'].includes(c.id))return;
      }
      candidates.push({card:c,dice,dir,rank});
    };
    switch(c.id){
      case 'transmute':{
        if(pair&&single)offer(80,[single,pair]);
        else if(single){
          // With no pair, only risk a 5 when a miss won't kill the hand.
          const one=pool.find(d=>d.val===1&&count(d)===2);
          const five=pool.find(d=>d.val===5);
          if(one&&keep.length>=2)offer(67,[single,one]);
          else if(five&&keep.length>1&&score<=200)offer(22,[single,five]);
        }
        break;
      }
      case 'counterfeit':{
        const withMaterial=c.tier>=2;
        const source=pool.slice().sort((a,b)=>copyValue(b)-copyValue(a))
          .find(d=>spare.some(o=>o.val!==d.val||withMaterial&&o.mat!==d.mat));
        if(!source||copyValue(source)===0)break;
        const dest=singles.find(d=>d.val!==source.val||withMaterial&&d.mat!==source.mat);
        if(dest)offer(count(source)>=2?100:43,[dest,source]);
        break;
        function copyValue(d){
          return count(d)>=2?(d.val===1?10:d.val)*(d.mat==='amber'?2:1)*100:
            d.val===1?100:d.val===5?50:0;
        }
      }
      case 'newtons_cradle':
        for(const d of spare)for(const dir of [-1,1]){
          const row=trail(pool,d,dir);
          if(row.length&&row.every(o=>spare.includes(o)))offer(33+row.length*8,row,dir);
        }
        break;
      case 'domino':
        if(pool.length>=2&&bank+score<need&&(score<=200||urgent&&score<=350)){
          const dir=c.tier>=3&&roll%2===0?-1:1;
          offer(37+pool.length*5,pool.slice().sort((a,b)=>dir*(a.lane-b.lane)),dir);
        }
        break;
      case 'magnet':
        for(const d of pairs){
          const group=pool.filter(o=>o.val===d.val);
          if(group.every(o=>spare.includes(o)))offer(35+group.length*9,group);
        }
        break;
      case 'lucky_dip':if(singles.length>=2)offer(65,singles.slice(0,2));break;
      case 'juggler':
        if(safe.length>=3&&spare.length)offer(61,[...singles,...safe.filter(d=>keep.includes(d))].slice(0,3));
        break;
      case 'steady_hand':
        // Keep Mabel's two flicks for a short plate. Don't rescue a
        // comfortable hand at the expense of the next turn.
        if(singles.length&&(patron!=='mabel'||small||urgent)){
          // A shot at a triple first. The smith and the gamblers risk a
          // loose Amber. Cautious hands favour an extra scoring face.
          const high=patron==='Dunstan'||patron==='Krox'||patron==='Rask'||patron==='Tuck';
          const loaded=patron==='Twill'||patron==='mabel'||patron==='aldric'||patron==='Remny';
          const aim=singles.find(d=>count(d)===1&&((high&&pair&&d.mat==='amber')||
            (loaded&&['lead','silver','iron','flint'].includes(d.mat))));
          offer(42,[aim||singles[0]]);
        }
        break;
      case 'encore':
      case 'powder_keg':
        // Encore leaves keeps alone. Keg can buy back a handful of
        // low-scoring keeps, but don't burn the pot after a hot sweep.
        if(capped||pool.length!==free.length||pool.some(icon))break;
        if(c.id==='encore'){
          if(score<=100&&pool.length+hidden.length>=4)offer(31,rowThrow());
        }else if(first&&roll===1&&score<=100&&pool.length+hidden.length>=4)offer(31,rowThrow());
        else if(held.length&&pool.length+hidden.length+held.length>=4&&bank+score<=200&&roll<=3)
          offer(39,[...held,...pool,...hidden].sort((a,b)=>a.lane-b.lane));
        break;
      case 'dead_mans_wager':
        if(!doubled&&score>0&&bank+score>=300&&(gap>=400||need<=2*(score+bank)))offer(50,[]);
        break;
      case 'sacrifice':
        // A missing die hurts on every later turn. This bonus can't finish
        // the game, so spend it to catch up only when time is running out.
        if(size>=4&&singles.length&&gap>0&&
           (turnsLeft<=2||need-gap<=950||need<=1600&&gap>=500))
          offer(55,[singles.find(d=>d.mat==='bone'&&!d.ench)||singles[0]]);
        break;
    }
  }
  return candidates.sort((a,b)=>b.rank-a.rank)[0]||null;
}
// A single target selection and a single payment. No fishing for an outcome
// by previewing dice. For Juggler the only choice is old trio vs new trio.
function execute(plan,{roll,other,draw,face,collision,write,tip,evaluate,remove}){
  const {card,dice}=plan,[a,b]=dice,id=card.id;
  const result={id,changed:[]};
  function update(d,v,opts){
    write(d,v,opts||{});
    result.changed.push(d);
  }
  switch(id){
    case 'transmute':{
      const hit=collision(a,b,draw);
      if(!hit)return null;
      result.source=hit.source;
      update(hit.receiver,hit.val,{number:true});
      break;
    }
    case 'counterfeit':update(a,b.val,card.tier>=2?{copy:b.mat}:{number:true});result.source=b;break;
    case 'steady_hand':update(a,other(a));break;
    case 'lucky_dip':{
      for(const [die,value] of rules.luckyDip(card.tier,a,b,draw,roll))update(die,value,{});
      break;
    }
    case 'juggler':{
      const proposal=dice.map(d=>roll(d));
      result.taken=evaluate(dice,proposal);
      if(result.taken)dice.forEach((d,i)=>update(d,proposal[i]));
      break;
    }
    case 'domino':
      if(!tip)return null;
      for(const d of dice)update(d,tip(d,plan.dir||1),{number:true});
      break;
    case 'newtons_cradle':case 'magnet':
      for(const d of dice)update(d,roll(d));break;
    case 'dead_mans_wager':
      result.face=1+Math.floor(face()*6);
      result.multiplier=rules.wagerFaces(card.tier)[result.face-1];break;
    case 'sacrifice':if(!remove(a))return null;break;
    case 'powder_keg':case 'encore':
      result.throw=true;
      for(const d of dice)update(d,roll(d));break;
    default:return null;
  }
  return result;
}

// Pending marks belong to a specific opposing seat. A removed die takes
// its trap with it. Live cuts last through a hot sweep, unlike fog and rope.
function blocked(s,lane,kind){
  const n=s.matchDice?.length||0;
  if(!Number.isInteger(lane)||lane<0||lane>=n)return true;
  if(kind==='trade')return s._famPreserve?.lane===lane||s._pvDie?.lane===lane;
  return s._famPreserve?.lane===lane||s._pvDie?.lane===lane||
    s._oSleight===lane+1||!!s._againstPlayer?.some(m=>m.lane===lane);
}
function target(s,kind){
  const mats=s.matchDice||[];
  const n=mats.reduce((n,_,i)=>n+Number(i!==s._famPreserve?.lane&&i!==s._pvDie?.lane&&
    !s._againstPlayer?.some(m=>m.lane===i&&(m.kind==='tar'||m.kind==='snuff'))),0);
  if(kind==='tar'&&(n<=1||s._againstPlayer?.some(m=>m.kind===kind)))return -1;
  if(kind==='sleight'&&s._oSleight)return -1;
  let best=-1,priority=-1;
  mats.forEach((m,i)=>{
    if(blocked(s,i,kind))return;
    const weight=(m!=='bone'?2:0)+(s._enchArr?.[i]?1:0);
    if(weight>priority){priority=weight;best=i;}
  });
  return best;
}
function arm(s,kind,lane,boost=false){
  if(blocked(s,lane,kind))return false;
  if((kind==='tar'||kind==='sleight')&&target(s,kind)<0)return false;
  if(kind==='sleight'){s._oSleight=lane+1;return true;}
  (s._againstPlayer??=[]).push({kind,lane,x2:boost,turns:boost&&(kind==='snuff'||kind==='fog')?2:1,turn:s.oppTurnCount});
  return true;
}
function drop(s,lane){
  // Sleight uses 1-based lanes so that 0 can mean disarmed.
  if(Number.isInteger(s._oSleight)&&s._oSleight>lane)
    s._oSleight=s._oSleight===lane+1?0:s._oSleight-1;
  for(const k of ['_againstPlayer','_pSnares','_pMist','_pStuck']){
    if(s[k])s[k]=s[k].filter(m=>m.lane!==lane).map(m=>m.lane>lane?{...m,lane:m.lane-1}:m);
  }
  if(s._pCuts)s._pCuts=s._pCuts.filter(i=>i!==lane).map(i=>i>lane?i-1:i);
}
function receive(s,cuts,limit){
  const marks=s._againstPlayer||[];
  const open=s.matchDice.map((_,i)=>i).filter(i=>i!==s._famPreserve?.lane);
  const due=marks.filter(m=>open.includes(m.lane));
  s._pCuts=cuts(open,due.filter(m=>m.kind==='snuff'||m.kind==='tar'),limit);
  s._pStuck=due.filter(m=>s._pCuts.includes(m.lane));
  s._pSnares=due.filter(m=>m.kind==='snare');
  s._pMist=due.filter(m=>m.kind==='fog');
  s._againstPlayer=marks.filter(m=>m.turns>1).map(m=>({...m,turns:m.turns-1}));
  return s._pCuts.length;
}
return Object.freeze({changes,loose,deck,prize,exchange,fracture,victim,slide,applySlide,choose,execute,blocked,target,arm,drop,receive});
})();
if(typeof module!=='undefined')module.exports=FarkRivals;
