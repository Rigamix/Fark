'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium,webkit}=require('playwright'),{earnDeal}=require('./bar-play.cjs');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
const web=!!process.env.WEBKIT;
(async()=>{
  const browser=web?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  await require('./mute-test-page.cjs')(p);
  p.setDefaultTimeout(16000);
  const errors=[],wait=n=>p.waitForTimeout(n);
  p.on('pageerror',e=>{console.error(e.message,e.stack);errors.push(e.message)});
  p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico')){console.log(r.url());errors.push(r.status()+' '+r.url())}});
  const shot=async id=>{
    if(process.env.SCREEN_DIR)await p.screenshot({path:path.join(process.env.SCREEN_DIR,(web?'wk-':'')+'bar-'+id+'.png')});
  };
  const tap=async id=>{await p.locator(id).first().tap();await wait(380)};
  try{
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof S!=='undefined'&&!!S&&!!document.querySelector('#hsBtnBottom'));
    await wait(900);
    await tap('#hsBtnBottom');
    await p.waitForSelector('#barRoom .bar-seat');
    await wait(600);
    const info=()=>p.evaluate(()=>({room:S.run.bar,hearts:S.run.coins,gold:S.run.gold}));
    const original=await info();
    assert.equal(new Set(original.room.guests).size,3);
    assert.equal(await p.evaluate(()=>_hasLiveRun()),true);
    await shot('room');
    await tap('#barBook');await shot('book');await tap('#setX');
    await p.evaluate(()=>{showScreen('shop');launchBossMatch();launchSeat(0);famRunDraftShow()});
    assert.deepEqual(await p.evaluate(()=>[_currentScreen,!!S.pendingMatch,!!document.querySelector('#famRunDraft'),!!S.run.night]),['gauntlet',false,false,false]);
    for(const [width,height] of [[320,480],[320,568],[430,932],[390,844]]){
      await p.setViewportSize({width,height});await wait(350);
      await shot('room'+height);
      assert(await p.evaluate(()=>[...document.querySelectorAll('#barRoom button')].every(b=>{
        const r=b.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;
      })));
    }
    await tap('#barHome');await wait(900);await tap('#hsBtnBottom');
    assert.deepEqual(await info(),original);
    console.log('No early shop or house rules. Continue holds the same three guests.');
    await tap('.bar-seat');
    await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
    await p.evaluate(()=>openMatchMenu());await wait(450);await shot('menu');
    await tap('#matchMenuPanel .flee');await shot('flee');await tap('#btnFlee');
    await p.waitForSelector('#barRoom .bar-seat');assert.deepEqual(await info(),original);
    await earnDeal(p,async id=>{
      console.log(id);await wait(320);await shot(id);
      if(id==='seats2'){
        // A real bust, followed by a winning six of a kind across the bar.
        const old=await info();
        await p.evaluate(()=>{
          const misses=[2,2,3,3,4,6];
          window.lossRestore=_enchRollM;
          _enchRollM=(...args)=>_activeTurn(G)?.actor==='p'?
            (misses.shift()??window.lossRestore(...args)):1;
        });
        await tap('#barStart');
        await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
        await tap('#btnRoll');
        await p.waitForSelector('#barStart',{timeout:35000});
        await wait(600);await shot('retry');
        await p.evaluate(()=>{_enchRollM=window.lossRestore;delete window.lossRestore});
        const retry=await info();
        assert.deepEqual(retry.room.won,old.room.won);
        assert.deepEqual(retry.room.guests,old.room.guests);
        assert.deepEqual([retry.hearts,retry.gold],[old.hearts,old.gold]);
        assert(!retry.room.result.win&&retry.room.result.other>=1200&&!retry.room.result.player);
        assert(await p.locator('#barStart').getByText('Play again').count());
        console.log('Boss bust/retry retained both wins, hearts and purse');
      }
      if(id==='roll0'){
        assert.equal(await p.evaluate(()=>_openingRollTip([],false)),'Tap all six dice to score');
        const point=await p.evaluate(()=>{
          const b=G.pool[0].el.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2];
        });
        await p.touchscreen.tap(...point);await wait(250);
        assert.equal(await p.locator('#statusBot.opening-tip').innerText(),'All six dice score together');
        await shot('halfway');
      }
      if(id==='seats1'){
        const old=await info();
        await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('#hsBtnBottom');await wait(1100);
        await tap('#hsBtnBottom');await p.waitForSelector('#barRoom .bar-seat');assert.deepEqual(await info(),old);
        assert.equal(await p.locator('.bar-seat:disabled').count(),1);
      }
    });
    await wait(1400);await shot('gift');
    const offers=await p.evaluate(()=>S.run._firstDeal.slice());
    await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('#hsBtnBottom');await wait(1100);
    await tap('#hsBtnBottom');await p.waitForSelector('#nrDice .nrdie');
    assert.deepEqual(await p.evaluate(()=>S.run._firstDeal),offers);
    await wait(1700);await tap('#nrDice .nrdie:nth-child(2)');await wait(600);await tap('#nrTakeBtn');
    await p.waitForSelector('#ptCards .ptcard');await wait(900);await shot('grog');
    assert.deepEqual(await p.evaluate(()=>[S.run.tier,S.run.dice.filter(d=>d!=='bone').length,S.run.fcards.length,!!S.run.night]),[0,1,1,true]);
    const paid=await p.evaluate(()=>S.run.night.roster.map(p=>p._art));
    assert(!paid.some(a=>original.room.guests.includes(a)));
    await tap('#ptNav [title=shop]');await wait(650);await shot('shop');
    assert.equal(await p.evaluate(()=>_currentScreen),'shop');
    await p.evaluate(()=>{startNewRun();showScreen('gauntlet')});await p.waitForSelector('#barRoom .bar-seat');
    assert.deepEqual(await p.evaluate(()=>[S.run.bar.won.length,!!S.run._famFirstDraft,S.run.dice[5],S.run.fcards.length]),[0,false,'bone',0]);
    const returned=await info();
    assert(!returned.room.guests.some(a=>original.room.guests.includes(a)));
    assert.equal(returned.room.styles.length,3);
    await tap('.bar-seat');
    await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
    const [persona,hello]=await p.evaluate(()=>[G.rung.persona,DLG.getLine('MATCH_START')]);
    assert.equal(persona,returned.room.styles[0]);
    assert(hello&&!/Ones and fives/.test(hello));
    await shot('revisit');
    assert.deepEqual(errors,[]);
    console.log('Innkeeper to first deal to Grog, saved draft, shop and second run passed');
  }catch(err){
    await shot('fail');console.error(await p.evaluate(()=>({screen:_currentScreen,phase:G?.phase,
       rung:G?.rung?.name,bar:S?.run?.bar,marks:G?.pool?.map(d=>[d.val,d.sel]),log:document.body.innerText.slice(0,540)})));
    throw err;
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
