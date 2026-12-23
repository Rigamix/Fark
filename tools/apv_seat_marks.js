// Exercise the full bank and rival handoff. The three traps remain armed
// while the table is bare. Only a real catch should paint over a rival die.
eval(await (await fetch('/tools/_fxh.js')).text());
const out={}, hits=[];
const check=(name,value)=>{out[name]=!!value;if(!value)throw Error(name);};
const original=window.rollFace, originalPaint=FarkMarks.inlays.paint;
const fast=S.settings?.fastRival;
try{
  _getS();S.run.dice=Array(6).fill('bone');S.run.cards=[];S.settings.fastRival=false;
  _ensureNight();
  const seat=S.run.night.roster.findIndex((r,i)=>i!==S.run.night.handicapSeat&&!S.run.night.seatsPlayed[i]);
  check('available',seat>=0);
  launchSeat(seat);
  check('started',await FXH.until(()=>G?.phase==='idle',25000)!=null);
  await FXH.sleep(3000);
  G.pF=[];G.oF=[];G.oCards=[];G.pCards=[];G.target=99999;
  G._tell=G._sleeve=G._sealRule=G._handicap=null;
  G.rung._sawdust=false;G.matchOppDice=Array(6).fill('bone');
  G.oPts=G.pPts=0;
  G._enchArr=['ward','snare','fog','snuff','tithe',null].map(t=>t?{t,face:5}:null);
  const roll=await FXH.rollAndSettle({vals:[5,5,5,5,5,1]});
  check('roll',roll.ok);
  for(const d of G.pool){FXH.tap(d.el);await FXH.sleep(130);}
  const vals=[2,1,5,3,6];
  window.rollFace=(...args)=>vals.length?vals.shift():original(...args);
  FarkMarks.inlays.paint=(ctx,item,surface)=>{
    if(item.info?.caught&&!hits.some(h=>h[0]===item.kind)){
      hits.push([item.kind,G.oppDice.find(d=>d.el===item.chip)?.lane]);
    }
    return originalPaint(ctx,item,surface);
  };
  const start=_cues.now();
  handleBank();
  check('paid',G.pPts===100);
  check('armed',Object.values(G._laneMark).filter(m=>m.live).length===3);
  check('handoff',await FXH.until(()=>_cues.now()-start>=1260,8000)!=null);
  check('betweenRows',!G.pool.length&&!G.oppDice?.length);
  const clear=id=>{
    const cv=document.getElementById(id);
    if(!cv)return true;
    const px=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
    for(let i=3;i<px.length;i+=4)if(px[i])return false;
    return true;
  };
  check('clearTable',['dgCanvas','stCanvas','tableMarks'].every(clear));
  check('caught',await FXH.until(()=>hits.length===2,25000)!=null);
  check('snuff',G._oSnuffLanes.includes(3)&&G.oppDice.every(d=>d.lane!==3));
  check('targets',hits.some(([k,i])=>k==='rope'&&i===1)&&hits.some(([k,i])=>k==='mist'&&i===2));
  return {PASS:true,verdict:true,verdicts:out,hits};
}finally{
  window.rollFace=original;
  FarkMarks.inlays.paint=originalPaint;
  S.settings.fastRival=fast;
}
