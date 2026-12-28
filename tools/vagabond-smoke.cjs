'use strict';
// Use the actual table and pointer capture. A moved mark must survive a hard quit.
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
      r.fcards=[{id:'vanguard_f',tier:1}];r._p12CardsConverted=true;
      r.starter='vagabond';r.dice=Array(6).fill('bone');r.dice[0]='vagabond';r.dice[1]='amber';r.dieEnch=Array(6).fill(null);
      r.dieEnch[0]={t:'quicksilver'};
      r.bossSpecials={merchant:[]};_ensureNight();save();_randomSeed=()=>mode==='bust'?107735:21095;launchBossMatch();
    },mode);
    await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));await wait(650);
    await run(mode=>{
      G.oF=[];G.oCards=[];
      const vals=mode==='hot'?[1,2,3,4,5,6]:mode==='last'?[1,1,1,5,5,2]:[2,1,3,5,2,3];
      const natural=_enchRollM;
      window._enchRollM=(m,e)=>vals.length?vals.shift():natural(m,e);
    },mode);
    await tap('#btnRoll');await settled(1);
    const row=()=>run(()=>G.pool.map(d=>{
      const a=d.el.getBoundingClientRect();
      return {mat:d.mat,x:a.x+a.width/2,y:a.y+a.height/2};
    }));
    const cdp=mode==='touch'?await context.newCDPSession(p):null;
    const finger=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
    const drag=async (a,b,cancel=false)=>{
      const points=await row(),{x,y}=points[a],dx=points[b].x-x;
      if(cdp)await finger('touchStart',{x,y});
      else {await p.mouse.move(x,y);await p.mouse.down()}
      await wait(mode==='hold'?530:65);
      for(let i=1;i<=6;i++){
        const px=x+dx*i/6;
        if(cdp)await finger('touchMove',{x:px,y});else await p.mouse.move(px,y);
        await wait(27);
      }
      if(cdp)await finger(cancel?'touchCancel':'touchEnd');
      else {if(cancel)await run(()=>window.dispatchEvent(new Event('blur')));await p.mouse.up()}
      await wait(380);
    };
    const before=await state();assert.equal(before.dice[0][2],'vagabond');
    if(!await run(()=>_canDragDie(G.pool[0].el)&&_vgRowInfo()?.dice.length===6))throw Error('Die cannot be dragged');
    await drag(0,3,true);
    assert.deepEqual((await state()).dice,before.dice);
    await drag(0,3);
    const moved=await state(),expect=[1,2,3,0,4,5].map((j,i)=>[i,...before.dice[j].slice(1)]);
    assert.deepEqual(moved.dice,expect);
    assert.equal(await run(()=>G._enchArr[3]?.t),'quicksilver');
    const saved=await run(()=>localStorage.getItem(FK_SAVE_KEY));
    assert.equal(JSON.parse(saved).pendingMatch.hand.data.pool[3].mat,'vagabond');
    const tapDie=async index=>{const {x,y}=(await row())[index];await p.touchscreen.tap(x,y);await wait(240)};
    await tapDie(0);
    assert.equal((await state()).dice[0][3],true);
    assert.equal((await state()).dice.filter(x=>x[3]).length,1);
    // The dragged row must also be the row used to calculate the bonus.
    assert.equal(await run(()=>_turnScoreView().bank),250,'Amber 1 + Vanguard');
    await tapDie(0);
    await tapDie(2);
    assert.equal(await run(()=>_turnScoreView().bank),50,'5 outside Vanguard lane');
    await p.goto('about:blank');await p.goto(url,{waitUntil:'domcontentloaded'});await ready();
    await restore(saved);await settled(1);
    assert.deepEqual((await state()).dice,expect);
    assert.equal(await run(()=>G._enchArr[3]?.t),'quicksilver');
    await drag(3,0);assert.deepEqual((await state()).dice,before.dice);
    await tapDie(1);
    assert.equal(await run(()=>_turnScoreView().bank),100,'Amber no longer first');
    assert.deepEqual(errors,[]);console.log(mode,'dragged, cancelled, tapped, recovered mark, returned die to its lane');
  }finally{await context.close()}
}
(async()=>{
  const b=web?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
       args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{for(const mode of (process.env.CASES||(web?'mouse,hold':'mouse,hold,touch')).split(','))await exercise(b,mode)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
