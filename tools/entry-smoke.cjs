'use strict';
// Interrupt a genuine seat purchase before the opening animation or first turn.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
const web=!!process.env.WEBKIT;
async function exercise(b,mode){
  const context=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',
    isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const p=await context.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(14500);
  const wait=t=>p.waitForTimeout(t),run=(fn,v)=>p.evaluate(fn,v),tap=s=>p.locator(s).tap();
  const ready=async()=>{
    await p.waitForFunction(()=>typeof S!=='undefined'&&!!S&&typeof launchBossMatch==='function');
    await wait(710);
  };
  const read=()=>run(()=>({
    seat:LO.seatIdx,boss:LO.isBoss,rival:G.rung.name,paid:LO.buyIn,hearts:S.run.coins,
    gold:S.run.gold,pts:G.pPts,target:G.rung.target,opening:G._random.seed,
    flags:[!!G._doubleStakes,!!G._forKeeps,!!G._highTable],hand:G.pF.map(c=>[c.id,c.tier]),
    seats:S.run.night.seatsPlayed,opponent:G.oF.map(c=>[c.id,c.tier]),
    supply:S.run.fcards.map(c=>c.id),color:window._lastSeatColor,passive:window._lastSeatTrait,
    lanes:G.rung.dice,credit:S.npcState?.[G.rung.key]?.carryover||0
  }));
  const idle=()=>p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
  const restore=async raw=>{
    await p.goto('about:blank');await p.goto(url,{waitUntil:'domcontentloaded'});await ready();
    await run(src=>localStorage.setItem(FK_SAVE_KEY,src),raw);
    await p.reload({waitUntil:'domcontentloaded'});await ready();await tap('#hsBtnBottom');await idle();
  };
  try{
    await p.goto(url,{waitUntil:'domcontentloaded'});await ready();
    const deal=await run(mode=>{
      _getS();S.settings.music=S.settings.ambience=S.settings.sfx=false;S.totalWins=1;
      const r=S.run=_freshRun();r.tier=5;r.gold=2400;r.coins=2;r.starter='starstone';
      r.dice[4]='starstone';r.fcards=[{id:'steady_hand',tier:2}];r._p12CardsConverted=true;
      if(mode==='armed'){
        r.fcards.push({id:'double_stakes',tier:1},{id:'for_keeps',tier:1});
        r._dsArmed=r._fkArmed=true;
      }
      if(mode!=='legacy')r.bossHands=_dealBossHands();
      if(mode==='boss'||mode==='legacy')r.points=TIERS[r.tier].pointsNeeded;
      _ensureNight();save();
      const n=r.night,prices=n.roster.map((pat,i)=>_seatStake(pat,i,mode==='armed'));
      const i=prices.indexOf(Math.max(...prices));
      if(mode==='boss'||mode==='legacy'){
        const boss=_bossFor(TIERS[r.tier]);S.npcState??={};S.npcState[boss.key]={carryover:200};
        launchBossMatch();launchBossMatch();
      }else{launchSeat(i);launchSeat(i)}
      return {raw:localStorage.getItem(FK_SAVE_KEY),price:mode==='boss'||mode==='legacy'?0:prices[i]};
    },mode);
    const pending=JSON.parse(deal.raw);
    assert.equal(pending.run.gold,2400-deal.price);
    assert.equal(pending.pendingMatch.starting,true);
    assert.equal(pending.pendingMatch.buyIn,deal.price);
    await p.waitForFunction(()=>!!G&&_currentScreen==='match');
    const mid=await run(()=>localStorage.getItem(FK_SAVE_KEY));
    await idle();
    const normal=await read();
    assert.equal(normal.hearts,2);assert.equal(normal.gold,pending.run.gold);
    assert.equal(normal.opening,pending.pendingMatch.dealSeed);
    assert.equal(normal.pts,mode==='boss'||mode==='legacy'?200:0);assert.equal(normal.credit,0);
    if(mode!=='boss'&&mode!=='legacy'){assert.ok(normal.paid>0);assert.ok(normal.seats[normal.seat])}
    if(mode==='armed'){assert.deepEqual(normal.flags,[true,true,false]);assert.ok(!normal.supply.includes('for_keeps'))}
    for(const raw of [deal.raw,mid]){
      await restore(raw);
      assert.deepEqual(await read(),normal);
    }
    console.log(mode,normal.rival,normal.paid,'paid once, same cards, seed, hearts and head start');
    assert.deepEqual(errors,[]);
  }finally{await context.close()}
}
(async()=>{
  const b=web?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
       args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{for(const mode of (process.env.CASES||'patron,armed,boss,legacy').split(','))await exercise(b,mode)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
