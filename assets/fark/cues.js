// Presentation time is local to a live table. Only explicit barriers wait for art.
const FarkCues=(()=>{
  'use strict';
  const coin=reduced=>reduced?{reveal:0,hold:900}:{reveal:650,hold:1700};
  // The result and the counter share the last hold. The next turn
  // waits for the flip itself, never a second train of card animations.
  function coinAnswer(reduced,hold,reveal){
    const at=reveal+(reduced?0:175);
    const span=hold-at;
    return {at,span,counter:reduced?0:Math.min(190,Math.round(span*.22))};
  }
  const outcome=hot=>hot?{word:1380,impact:1210}:{word:1300,impact:1050};
  function create({request=f=>requestAnimationFrame(f),cancel=id=>cancelAnimationFrame(id),
                   paused=()=>false,report=e=>console.warn('Match sequence',e)}={}){
    const jobs=new Set();
    let frame=null,last=null,time=0,running=false,clearing=false;
    function busy(track){return [...jobs].some(j=>j.track===track);}
    function wake(){
      if(frame===null&&!running&&jobs.size)frame=request(tick);
    }
    function finish(j,reason){
      if(!jobs.delete(j))return;
      try{j.cleanup?.(reason);}catch(e){report(e);}
      if(!jobs.size&&!running){
        if(frame!==null)cancel(frame);
        frame=last=null;
      }
    }
    function stop(key){
      for(const j of [...jobs])if(j.key===key)finish(j,'replaced');
    }
    function clear(){
      if(clearing)return;
      clearing=true;
      try{for(const j of [...jobs])finish(j,'clear');}
      finally{last=null;clearing=false;}
    }
    function tick(now){
      frame=null;running=true;
      try{
        if(paused()){last=null;return;}
        // A suspended tab or shader compile must never skip the reveal.
        if(last!==null)time+=Math.min(100,Math.max(0,now-last));
        last=now;
        for(const j of [...jobs]){
          if(!jobs.has(j))continue;
          try{
            if(j.valid&&!j.valid()){finish(j,'stale');continue;}
            if(j.waitFor&&busy(j.waitFor)){j.ready=null;continue;}
            if(j.ready===null)j.ready=time+j.tail;
            if(time<j.due||time<j.ready)continue;
            if(j.started===null){
              if(j.serial&&[...jobs].find(k=>k.track===j.track)!==j)continue;
              j.started=time;
              j.start?.();
              if(!jobs.has(j))continue;
            }
            const elapsed=time-j.started;
            if(j.paint?.(Math.min(elapsed,j.duration))===false||elapsed>=j.duration)finish(j,'done');
          }catch(e){finish(j,'error');report(e);}
        }
      }finally{
        running=false;
        if(!jobs.size)last=null;
        wake();
      }
    }
    function play(spec){
      if(clearing)return ()=>{};
      const j={duration:0,delay:0,tail:0,...spec,started:null,ready:0};
      if(j.key!=null)stop(j.key);
      if(j.limit){
        const pending=[...jobs].filter(k=>k.track===j.track&&k.started===null);
        if(pending.length>=j.limit)finish(pending[0],'overflow');
      }
      j.due=time+j.delay;
      if(j.waitFor&&busy(j.waitFor))j.ready=null;
      jobs.add(j);wake();
      return ()=>finish(j,'cancel');
    }
    const later=(delay,start,valid)=>play({delay,start,valid});
    const after=(waitFor,delay,start,valid,tail=0)=>play({waitFor,delay,start,valid,tail});
    return Object.freeze({play,later,after,paused,busy,clear,stop,now:()=>time,resetTime:()=>{last=null;}});
  }
  return Object.freeze({create,coin,coinAnswer,outcome});
})();
if(typeof module!=='undefined')module.exports=FarkCues;
