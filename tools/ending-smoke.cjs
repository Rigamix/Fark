'use strict';
// Close on the final toast, on a killing blow, and on a recoverable defeat.
// No replay of the payout, loss of a second heart or stale recap after dismissal.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
async function exercise(p,mode){
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const wait=t=>p.waitForTimeout(t),tap=async s=>{await p.locator(s).tap();await wait(520)};
  const shot=()=>process.env.SCREEN_DIR&&p.screenshot({path:require('node:path').join(process.env.SCREEN_DIR,'final-'+mode+'.png')});
  const snapshot=()=>p.evaluate(()=>JSON.parse(JSON.stringify({
    gold:S.run.gold,life:S.run.coins,beats:S.run.bossesBeaten,renown:S.renown,unlocked:S.openingWins,
    wins:S.totalWins,record:S.npcLedger,count:S.run._matchesThisRun,tier:S.run.tier
  })));
  const reload=async()=>{
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof _currentScreen!=='undefined'&&!!_currentScreen&&!!S);
    await wait(850);
  };
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>typeof S!=='undefined'&&!!S);
  await wait(750);
  await p.evaluate(mode=>{
    _getS();S.run=_freshRun();S.settings.music=S.settings.ambience=S.settings.sfx=false;
    const r=S.run;r.tier=mode==='heart'?0:7;r.points=TIERS[r.tier].pointsNeeded;
    r.coins=mode==='heart'?2:1;r.gold=1200;r.starter='amber';r._matchesThisRun=18;
    r.dice[5]='amber';r.fcards=[{id:'steady_hand',tier:1}];r._p12CardsConverted=true;
    r._highBank=4100;r._featsThisRun=2;r._bestHotChain=3;
    _ensureNight();save();showScreen('gauntlet');
  },mode);
  await wait(950);
  await p.evaluate(()=>launchBossMatch());
  await p.waitForFunction(()=>G?.phase==='idle');
  await wait(700);
  const wins=await p.evaluate(()=>S.totalWins||0);
  await p.evaluate(win=>{
    G.pPts=G.target-(win?0:50);G.oPts=G.target-(win?50:0);endMatch(win);
  },mode==='win');
  const result=await snapshot();
  assert.equal(result.life,mode==='win'?2:mode==='heart'?1:0);
  assert.equal(result.count,19);
  assert.equal(result.wins||0,wins+(mode==='win'?1:0));
  assert(!await p.evaluate(()=>!!S.pendingMatch||!!S.run._unclaimed));
  for(let i=0;i<2;i++){
    await reload();
    assert.deepEqual(await snapshot(),result);
    if(mode==='heart'){
      await tap('#hsBtnBottom');
      await p.waitForSelector('#loNext');
      await wait(670);
      assert.equal(await p.locator('.lo-screen').count(),1);
      assert.match(await p.locator('.lo-tally').innerText(),/3,650.*3,700/);
    }else{
      await p.waitForSelector('#gbBarred .go-btns button:last-child');
      assert.equal(await p.evaluate(()=>_currentScreen),'gameover');
      const detail=await p.locator('#gbBarred').innerText();
      if(mode==='win')assert.match(detail,/Victory[\s\S]*150 renown/i);
      else assert.match(detail,/12,450.*12,500/);
    }
    if(i)await shot();
  }
  await tap(mode==='heart'?'#loNext':'#gbBarred .go-btns button:last-child');
  await reload();
  assert.equal(await p.evaluate(()=>_currentScreen),'menu');
  assert(!await p.evaluate(()=>!!S.run._recap||!!S.run._lastDefeat||!!S.run._lastOrders));
  assert.deepEqual(await snapshot(),result);
  assert.deepEqual(errors,[]);console.log(mode+' ending survived two reloads and dismissed');
}
(async()=>{
  const b=process.env.WEBKIT?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{
    for(const mode of (process.env.CASES||'win,loss,heart').split(',')){
      const p=await b.newPage({viewport:mode==='win'?{width:320,height:568}:{width:390,height:844},
        reducedMotion:'reduce',isMobile:true,hasTouch:true,serviceWorkers:'block'});
      p.setDefaultTimeout(11000);
      try{await exercise(p,mode)}finally{await p.close()}
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
