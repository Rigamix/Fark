/* Dead rolls may continue, actual busts may pay insurance. Neither is a
   normal bank. Pick a single claimant before consuming any resource. */
const FarkRescues=(()=>{
'use strict';
function blocked(cards,turn,npc){
  return turn>0&&cards.some(id=>{
    const e=npc(id)?.effect;
    if(!e?.interval)return false;
    if(e.mechanic==='block_activations')return turn%e.interval===0;
    return e.mechanic==='limit_activations'&&turn%e.interval!==0;
  });
}
function choose(s,{actor,amount,turn,capped,phase,brinksmen,special,secondWind}){
  const p=actor==='p',cards=s[actor+'Cards']||[],key=(a,b)=>p?a:b;
  const ledger=key('playerOnce','usedOnce'),once=s.npcCardState?.[ledger]||{};
  const save=(cid,label,scope,field,next,kind='continue',points=amount)=>({
    cid,label,kind,points,bankOnly:!!capped,
    spend:scope?{scope,key:field,next}:null
  });
  const find=mechanic=>special.find(c=>c.mechanic===mechanic&&(once[c.id]||0)<c.cap);
  if(phase==='dead'){
    if(capped&&amount<=0)return null;
    const immune=special.find(c=>c.mechanic==='bust_immune_turns'&&turn<=(c.turns||2));
    if(immune)return save(immune.id,immune.name+' — NO BUST');
    const grit=key('_gritUses','_oGritUses'),martyr=key('martyrUsed','_oMartyrUsed'),iron=key('_isUsed','_oIsUsed');
    if(cards.includes('brutus_grit')&&amount<500&&!s[grit])return save('brutus_grit','GRIT — STILL STANDING','state',grit,1);
    if(cards.includes('martyr')&&!s[martyr])return save('martyr','MARTYR — SAVED!','state',martyr,true);
    if(cards.includes('iron_stomach')&&(s[iron]||0)<Math.min(2,brinksmen))
      return save('iron_stomach','IRON STOMACH','state',iron,(s[iron]||0)+1);
    const c=find('bust_survive');
    if(c&&(!capped||amount>=2))return save(c.id,c.name+' — SAVED (½ PTS)',ledger,c.id,(once[c.id]||0)+1,'halve',Math.floor(amount/2));
    return null;
  }
  if(phase!=='bust')throw Error('Unknown rescue phase');
  const ward=key('_wardArmed','_oWardArmed');
  if(s[ward])return save('ward','WARD','state',ward,false,'ward',Math.floor(amount*(s[key('_wardBoost','_oWardBoost')]?2/3:1/2)));
  if(secondWind)return save('second_wind','SECOND WIND',null,null,null,'roll',0);
  if(p&&s.activeCardState?.stitchActive)return save('mabels_stitch','STITCH',null,null,null,'fresh');
  const thick=key('_thickSkinUsed','_oThickSkinUsed'),half=Math.floor(amount/2);
  if(!half)return null;
  if(cards.includes('thick_skin')&&!s[thick]){
    const stack=cards.includes('aegis');
    return save('thick_skin',stack?'THICK SKIN + AEGIS':'THICK SKIN','state',thick,true,'half',half*(stack?2:1));
  }
  const c=find('bust_bank_half');
  if(c)return save(c.id,c.name.toUpperCase(),ledger,c.id,(once[c.id]||0)+1,'half',half);
  return null;
}
// Carry odd remainders across keeps. Rounding each row separately loses points.
function halve(kept,pot){
  let before=0,after=0;
  const amounts=kept.map(k=>{
    before+=k.pts;
    const current=Math.floor(before/2),share=current-after;
    after=current;return share;
  });
  const total=Math.floor((before+pot)/2);
  return {amounts,pot:total-after,total};
}
function apply(s,plan){
  const op=plan.spend;
  if(op){
    const target=op.scope==='state'?s:(s.npcCardState[op.scope]??={});
    target[op.key]=op.next;
  }
}
// Resolve a bust once, including when insurance recovers part of the loss.
// Continuations such as Martyr never enter this phase.
// A charge is spent at activation. Only an actual bust cancels the flip.
// Dead-roll rerolls and prevented busts keep the bet alive.
function expireBet(s,actor){
  let spent=false;
  for(const card of s[actor+'F']||[]){
    if(card.id==='double_or_nothing'&&card.state?.armed){
      card.state.armed=false;spent=true;
    }
  }
  return spent;
}
// Risk belongs to the hand that busted, including hands obtained by Trade.
function brassLoss(score,mats,getDie){
  let pct=0;
  for(const mat of mats||[]){
    const e=getDie(mat)?.effect;
    if(e?.mechanic==='reckless')pct+=e.penaltyPct;
  }
  return Math.min(score,Math.floor(score*pct));
}
function consequences(s,actor,lost,api){
  const p=actor==='p',counter=p?'playerBustCount':'oppBustCount',side=p?'o':'p';
  const n=s.npcCardState||{},book=p?'usedOnce':'playerOnce',once={...n[book]};
  const count=(n[counter]||0)+1,patch={npcCardState:{...n,[counter]:count,[book]:once}},effects=[];
  const bank=actor+'Pts',winner=side+'Pts';
  function gain(id,amount){
    if(amount<=0)return;
    patch[winner]=(patch[winner]??s[winner])+amount;
    effects.push({id,amount,side});
  }
  function lose(id,amount){
    const start=patch[bank]??s[bank],delta=Math.min(Math.max(0,start),amount);
    if(!delta)return;
    patch[bank]=start-delta;effects.push({id,amount:-delta,side,hit:true});
  }
  if(s.houseRule?.id==='vulture'&&lost>0)gain('vulture',Math.floor(lost/2));
  if(p&&n.challengeActive){
    patch.npcCardState.challengeActive=false;lose('challenge',n.challengePenalty);
  }
  for(const id of s[side+'Cards']||[]){
    const e=api.npc(id)?.effect;
    if(id==='turncoat')patch[p?'_oTurncoatArmed':'_turncoatArmed']=true;
    if(id==='blood_debt')gain(id,400);
    if(id==='bar_brawl'){
      const k=p?'_oBbHits':'_bbHits';patch[k]=(s[k]||0)+1;gain(id,250+(patch[k]-1)*50);
    }
    if(id==='rats_in_cellar')lose(id,400);
    if(!e)continue;
    if(e.mechanic==='gain_pts'&&e.type==='on_player_bust')gain(id,e.amount);
    const used=once[id]||0;
    if(used>=api.cap(id))continue;
    if(e.mechanic==='steal_on_bust'&&lost>0){
      once[id]=used+1;gain(id,lost);effects.at(-1).hit=true;
    }
    if(e.mechanic==='punish_busts'&&count>=e.threshold){
      once[id]=used+1;lose(id,e.penalty);
    }
  }
  return {patch,effects};
}
return Object.freeze({choose,apply,halve,blocked,expireBet,brassLoss,consequences});
})();
if(typeof module!=='undefined')module.exports=FarkRescues;
