'use strict';
// Recover the same action after a hard close, with no pagehide handler or
// chance to change the chosen lanes. Only the first throw is a fixture.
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
  const settled=async n=>{
    await p.waitForFunction(n=>G?.phase==='choosing'&&G.turnRollCount===n&&_playerCanAct('die'),n);
    await wait(430);
  };
  const state=()=>run(()=>({
    dice:G.pool.map(d=>[d.lane,d.val,d.mat,!!d.sel,!!d.committed,!!d._frozen,d.ench?.t||'']),
    paid:G._castEnch?.map(e=>e.t),gold:S.run.gold,pts:G.turnPts,base:G.turnRollCount,
    chain:G._hotChain,keeps:G.kept.map(k=>[k.pts,k.vals]),last:!!_activeTurn(G).roll.lastDie,
    cards:G.pF.map(c=>[c.id,c.tier,c.charges]),rng:G._random.streams.playerDice,
    counts:[G.pTurns,G.oTurns,G.turnNum],bonus:G._turnBonusPot||0
  }));
  const restore=async src=>{
    if(src)await run(raw=>localStorage.setItem(FK_SAVE_KEY,raw),src);
    await p.reload({waitUntil:'domcontentloaded'});await ready();await tap('#hsBtnBottom');
  };
  try{
    await p.goto(url,{waitUntil:'domcontentloaded'});await ready();
    await run(mode=>{
      _getS();S.settings.music=S.settings.ambience=S.settings.sfx=false;
      S.run=_freshRun();const r=S.run;r.tier=3;r.points=TIERS[3].pointsNeeded;r.gold=700;
      r.fcards=[{id:'steady_hand',tier:2},{id:'last_chance',tier:2}];r._p12CardsConverted=true;
      r.starter='amber';r.dice=Array(6).fill('bone');r.dieEnch=Array(6).fill(null);
      if(mode==='cast')r.dieEnch[0]={t:'tithe',face:5};
      r.bossSpecials={merchant:[]};_ensureNight();save();_randomSeed=()=>mode==='bust'?107735:21095;launchBossMatch();
    },mode);
    await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));await wait(650);
    await run(mode=>{
      G.oF=[];G.oCards=[];
      const vals=mode==='hot'?[1,2,3,4,5,6]:mode==='last'?[1,1,1,5,5,2]:[5,1,1,1,2,3];
      const natural=_enchRollM;
      window._enchRollM=(m,e)=>vals.length?vals.shift():natural(m,e);
    },mode);
    await tap('#btnRoll');await settled(1);
    const first=await state();
    assert.equal(first.gold,695);
    assert(await run(()=>!!S.pendingMatch?.hand?.data));
    await run(mode=>{
      const n=mode==='hot'?6:mode==='last'?5:4;
      for(const d of G.pool.slice(0,n))if(!d.sel)toggleDie(d);
    },mode);
    await wait(400);
    const flying=await run(()=>{
      document.getElementById('btnRoll').click();
      return localStorage.getItem(FK_SAVE_KEY);
    });
    assert.equal(JSON.parse(flying).pendingMatch.hand.reroll,true);
    if(mode==='bust'){
      const resolve=async()=>{
        await p.waitForFunction(()=>S.pendingMatch?.boundary?.next==='opponent');
        return run(()=>{
          const m=S.pendingMatch;
          return [m.runGoldAtTurnStart,m.pPts,m.oPts,m.pTurns,m.oTurns,m.randomState.streams.playerDice.draws];
        });
      };
      const a=await resolve();
      assert.deepEqual(a,[690,0,0,1,0,2]);
      await p.goto('about:blank');await p.goto(url,{waitUntil:'domcontentloaded'});await ready();
      await restore(flying);
      assert.deepEqual(await resolve(),a);assert.deepEqual(errors,[]);
      console.log('Busted throw handed over once on both paths');
      return;
    }
    await settled(2);
    const before=await state();
    assert.equal(before.gold,mode==='cast'?710:690);
    assert.equal(before.last,mode==='last');
    if(mode==='hot')assert.equal(before.bonus,300);
    assert.equal(await run(()=>S.pendingMatch?.hand?.reroll),false);
    // Put only the exact mid-flight save into a fresh page. Do not allow a
    // graceful teardown of the control run to replace it with its outcome.
    await p.goto('about:blank');await p.goto(url,{waitUntil:'domcontentloaded'});await ready();
    await restore(flying);await settled(2);
    const after=await state();
    assert.deepEqual(after,before);
    assert.equal(await run(()=>S.pendingMatch.hand.reroll),false);
    await restore();await settled(2);
    assert.deepEqual(await state(),before);
    assert.deepEqual(errors,[]);
    console.log(mode,'same result after hard close, then settled reload',before.gold,before.pts);
  }catch(e){
    console.error(mode,await run(()=>[G?.phase,G?.turnRollCount,G?.turnPts,G?.pool.map(d=>d.val),
        S.run?.gold,S.pendingMatch?.boundary?.next,S.pendingMatch?.hand?.reroll,document.body.innerText.slice(-200),!!G?._rollLocked]));
    throw e;
  }finally{await context.close()}
}
(async()=>{
  const b=web?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
       args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{for(const mode of (process.env.CASES||'normal,last,hot,cast,bust').split(','))await exercise(b,mode)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
