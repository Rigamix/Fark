/* Roll decisions depend only on this throw. No DOM, timers, global match or ambient RNG. */
const FarkRolls=(()=>{
'use strict';
// A quiet beat must be visibly continuous. Discount hidden and suspended time
// from both the dwell and the renderer recovery budget.
function landing(beat,budget=6500){
  let last=null,quiet=0,busy=0,wasStill=false,done=false,recovered=false;
  return (now,visible,still)=>{
    if(done)return 'done';
    const dt=last===null?0:now-last;
    last=visible?now:null;
    if(!visible){quiet=0;wasStill=false;return 'wait';}
    if(dt<0||dt>500){quiet=0;wasStill=false;}
    if(still){
      quiet+=wasStill?dt:0;wasStill=true;
      if(quiet>=Math.max(120,beat||0)){done=true;return 'land';}
    }else{
      quiet=0;wasStill=false;
      if(dt>0&&dt<=500)busy+=dt;
      if(!recovered&&busy>=budget){recovered=true;return 'recover';}
    }
    return 'wait';
  };
}
function seats(size,held=[],blocked=[]){
  const occupied=new Set([...held.map(d=>d.lane),...blocked]);
  return Array.from({length:size},(_,i)=>i).filter(i=>!occupied.has(i));
}
// Ignore marks on absent seats. Keep one playable seat even on a shortened hand.
function cuts(lanes,marks,limit=lanes.length){
  const due=new Set(marks.map(m=>m.lane));
  return lanes.filter(l=>due.has(l)).slice(0,Math.max(0,Math.min(limit,lanes.length)-1));
}
function snare(points,selection,marks){
  const lanes=new Set(selection.map(d=>d.lane)),hits=[];
  for(const m of marks)if(points>0&&lanes.has(m.lane)){
    hits.push(m);points=Math.floor(points/(m.x2?4:2));
  }
  return {points,hits};
}
function triple(row){
  const counts={};
  return row.some(d=>(counts[d.val]=(counts[d.val]||0)+1)>=3);
}
// Index forecasts by lane, never by how many dice survived a cut.
function forecast(row,lanes,values){
  const bySeat=new Map(lanes.map((lane,i)=>[lane,values[i]]));
  for(const die of row)if(!die.kept&&bySeat.has(die.lane))die.val=bySeat.get(die.lane);
}
function repeatable(draw){
  const tape=[];
  return ()=>{let i=0;return ()=>{if(i===tape.length)tape.push(draw());return tape[i++];};};
}
// Compute guaranteed outcomes using fixed draws. No peek at future dice,
// coin flips or challenges. All returned plans are disposable.
function outlook(state,input,api,settle){
  const low=settle(state,input,api,()=>1);
  const outcomes=[low];
  if(low.uncertain)outcomes.push(settle(state,input,api,()=>0));
  // Challenge precedes any coin toss. It can reduce the pot even on a
  // losing toss. Enumerate both branches without inspecting the live RNG.
  if(state.pCards.some(id=>api.npc(id)?.effect?.mechanic==='challenge')){
    for(const challenge of [0,1]){
      let first=true;
      outcomes.push(settle(state,input,api,()=>{
        if(first){first=false;return challenge;}
        return 1-challenge;
      }));
    }
  }
  const win=outcomes.every(r=>r.status==='banked'&&state.oPts+r.net-(state._oSacPot||0)>=state.target);
  const payable=outcomes.some(r=>r.status==='held'||(r.status==='banked'&&(state.houseRule?.id==='high'?r.net:r.total)>0));
  // A known hit costs the whole gain. A compulsory bank still takes priority.
  if(!win&&outcomes.every(r=>r.omen?.hit&&r.net<=0))return {win,payable:false,stake:low.total,held:false};
  return {win,payable,stake:low.flips[0]?.base??low.total,held:low.status==='held'};
}
// The forced roll and cap take precedence over strategies. A held pot has
// value but cannot win before release. Only spend an AI draw for a real choice.
function decide(view,{capped,mending,sweep},strategy){
  if(capped&&!sweep)return true;
  if(mending)return false;
  if(view.win)return true;
  if(sweep||!view.payable)return false;
  return strategy(view.stake);
}
// Only look when the answer can change the bank. In particular a final lead
// or a forced roll is never a reason to spend a forecast or risk the pot.
function readStars({bank,win,capped,mending,payable,held},left,final){
  return !win&&!capped&&!mending&&payable&&!held&&left>0&&left<=4&&(!bank||left<=2&&!final);
}
function sweepPreview(row){
  return row.some(d=>!d.committed&&d.sel)&&row.every(d=>d.committed||d.sel);
}
// Compute on working copies so neither seat can target a frozen die, drop
// the Ghost's one or reserve the same die twice. The caller owns all effects.
function opening(row,{roll,warm,ghost,thumb,loaded,streak},draw,hotStreak){
  if(roll<1||roll>(warm?3:1))return [];
  const dice=row.filter(d=>!d.committed&&!d.kept).map(die=>({die,val:die.val,_frozen:die._frozen}));
  const changes=[];
  function set(source,d,val){
    d.val=val;changes.push({source,die:d.die,val});
  }
  function change(source,accept,val,count){
    const pool=dice.filter(d=>!d._frozen&&accept(d.val));
    for(let i=0;i<count&&pool.length;i++){
      set(source,pool.splice(Math.floor(draw()*pool.length),1)[0],val);
    }
  }
  if(ghost)change('gamblers_ghost',v=>v!==1,1,1);
  if(thumb&&draw()<.75)change('gamblers_thumb',v=>v!==1&&v!==5,5,loaded?2:1);
  if(streak)for(const {die,val} of hotStreak(dice,draw))set('hot_streak',die,val);
  return changes;
}
function allowance(rolls,max,all){return rolls>=max&&!all;}
return Object.freeze({opening,landing,seats,cuts,snare,triple,forecast,repeatable,outlook,decide,readStars,sweepPreview,allowance});
})();
if(typeof module!=='undefined')module.exports=FarkRolls;
