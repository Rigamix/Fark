'use strict';
// Real taps on a disposable match. Fixed dice make reloads and both kinds
// of wager settlement reproducible without touching an existing save.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:38741/fark_proto.html';
(async()=>{
  const browser=await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL||undefined,
    args:['--mute-audio','--disable-audio-output','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    await require('./mute-test-page.cjs')(page);
    page.setDefaultTimeout(16000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/Hand save skipped|Match sequence/.test(m.text()))errors.push(m.text());});
    const shot=async name=>{if(process.env.SCREEN_DIR)await page.screenshot({path:path.join(process.env.SCREEN_DIR,name+'.png')});};
    const tap=selector=>page.locator(selector).tap();
    const ready=()=>page.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'));
    async function open(){
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.waitForSelector('#hsBtnBottom');
      await page.waitForFunction(()=>typeof resumeMatch==='function');
    }
    async function reopen(){
      await open();await page.evaluate(()=>{_getS();resumeMatch();});
    }
    async function dice(faces){
      await page.evaluate(values=>{
        const draw=_enchRollM;
        _enchRollM=(...args)=>values.length?values.shift():draw(...args);
      },faces);
    }
    async function begin(id,width=390,height=844,tier=1){
      await page.setViewportSize({width,height});await open();
      await page.evaluate(([id,tier])=>{
        _getS();S.pendingMatch=null;const r=S.run=_freshRun();
        r._p12CardsConverted=true;r.tier=1;r.starter='amber';r.gold=700;
        r.fcards=[{id,tier}];r.dice=Array(6).fill('bone');r.dieEnch=Array(6).fill(null);
        S.settings.reducedMotion=false;S.settings.music=false;
        _randomSeed=()=>107735;_ensureNight();
        r.night.handicapSeat=1;r.night.sealTell='last_call';
        save();showScreen('gauntlet');
      },[id,tier]);
      await page.evaluate(()=>launchSeat(0));
      await page.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
      await page.evaluate(()=>{
        G.pPts=1700;G.oPts=2500;G.target=10000;
        G.matchOppDice=Array(6).fill('bone');G._oEnchArr=Array(6).fill(null);
        G.oF=[];G.oCards=[];
      });
      await dice([1,2,3,4,6,2]);
      await tap('#btnRoll');await ready();
    }
    const card=id=>'#famRowP .fcv[data-cid="'+id+'"]';
    const state=()=>page.evaluate(()=>({
      faces:G.pool.map(d=>d.val),score:G.pPts,rival:G.oPts,charge:G.pF[0].charges,
      dip:S.pendingMatch?.hand?.data?._luckyDipDraw,
      gold:S.pendingMatch?.hand?.data?._foolsGoldDraw,
      omen:G._famIllOmen,turn:G.turnNum,roll:G.turnRollCount
    }));
    async function fits(selector){
      const bounds=await page.locator(selector).boundingBox();
      const size=page.viewportSize();
      assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=size.width+1&&
        bounds.y+bounds.height<=size.height+1,JSON.stringify({selector,bounds,size}));
    }
    async function chooseCup(){
      await tap(card('lucky_dip'));
      if(!await page.locator('.fp-seat').count())await tap('.cft-play');
      await tap('.fp-seat[data-lane="1"]');await tap('.fp-seat[data-lane="2"]');
      await page.waitForSelector('.fp-cup');
    }
    await begin('lucky_dip',320,568,3);
    await chooseCup();
    await fits('.fp-dip .fk-actions');await shot('01-lucky-dip-short');
    const initial=await state();
    await tap('.fp-dip .fk-actions button:first-child');await ready();
    assert.deepEqual(await state(),initial);
    await chooseCup();
    await page.evaluate(()=>{
      const original=_matchRandom;
      window.dipDraws=0;
      _matchRandom=(channel,...args)=>channel==='effects'?(window.dipDraws++===0?0:.75):original(channel,...args);
    });
    await tap('.fp-cup');
    const paid=await state();
    assert.equal(paid.charge,0);
    assert.deepEqual(paid.dip,[[2,1],[1,5]]);
    assert.equal(await page.evaluate(()=>window.dipDraws),2);
    await reopen();
    await page.waitForSelector('.fp-dip.revealed');
    assert.equal(await page.locator('.fp-dip .fp-help').innerText(),'Die 2: 5 · Die 3: 1');
    await shot('02-lucky-dip-reveal');
    await ready();
    const revealed=await state();
    assert.deepEqual(revealed.faces,[1,5,1,4,6,2]);
    assert.equal(revealed.charge,0);assert.equal(revealed.dip,undefined);
    assert.equal(revealed.roll,initial.roll);
    console.log('Lucky Dip cancel, two draws, short layout and reload passed');

    await begin('ill_omen',320,568,2);
    await tap(card('ill_omen'));
    await fits('.fp-omen-bets');await fits('.fp-choice .fk-actions');await shot('03-ill-omen-short');
    await tap('.fp-choice .fk-actions button');await ready();
    assert.equal((await state()).charge,1);
    await tap(card('ill_omen'));await tap('.fp-omen-bets [data-bet=bust]');
    assert.deepEqual((await state()).omen,{tier:2,mode:'bust'});
    assert.equal((await state()).charge,0);
    await reopen();await ready();
    assert.deepEqual((await state()).omen,{tier:2,mode:'bust'});
    const beforeCall=await state();
    await page.evaluate(()=>{
      G.matchOppDice=Array(6).fill('bone');G._oEnchArr=Array(6).fill(null);
      G.oF=[];G.oCards=[];
    });
    await dice([2,3,4,6,2,3]);
    const die=await page.evaluate(()=>{
      const r=_effectBounds(G.pool[0].el);return [r.left+r.width/2,r.top+r.height/2];
    });
    await page.touchscreen.tap(...die);await tap('#btnBank');
    await page.waitForFunction(()=>!G._famIllOmen&&G.oTurns===1);
    const called=await state();
    const prize=Math.min(beforeCall.rival,1800);
    assert.equal(called.score,beforeCall.score+100+prize,JSON.stringify({beforeCall,called}));
    assert.equal(called.rival,beforeCall.rival-prize);
    console.log('Ill Omen cancel, persisted choice and actual rival bust payout passed');

    async function goldOffer(next=[2,3,4,6,2]){
      const die=await page.evaluate(()=>{
        const r=_effectBounds(G.pool[0].el);return [r.left+r.width/2,r.top+r.height/2];
      });
      await page.touchscreen.tap(...die);
      await dice([2,3,4,6,2,...next]);
      await tap('#btnRoll');await page.waitForSelector('.fp-gold .fp-coin');
    }
    await begin('fools_gold_f',390,844,2);
    await goldOffer();await shot('04-fools-gold');
    assert.equal(await page.locator('.fp-gold .fp-help').innerText(),
      'You busted. Reroll to save the turn. Bust again and lose 100 from your bank.');
    assert.equal(await page.locator('.fp-gold .fk-actions button:first-child').textContent(),'End turn');
    await tap('.fp-gold .fp-coin');
    const staked=await state();
    assert.equal(staked.charge,1);assert.equal(staked.gold,true);
    await reopen();
    await page.waitForFunction(()=>G?.pPts===1600&&G.pF[0].charges===1);
    const failed=await state();
    assert.equal(failed.score,1600);assert.equal(failed.charge,1);
    await page.waitForFunction(()=>G.pTurns===1);
    assert.equal((await state()).score,1600);
    await begin('fools_gold_f',320,568,1);
    await goldOffer();await fits('.fp-gold .fk-actions');
    await tap('.fp-gold .fk-actions button:first-child');
    await page.waitForFunction(()=>G.pTurns===1);
    const declined=await state();
    assert.equal(declined.score,1700);assert.equal(declined.charge,1);
    await begin('fools_gold_f');
    await goldOffer([5,2,3,4,6]);
    await tap('.fp-gold .fk-actions button:last-child');await ready();
    const saved=await state();
    assert.equal(saved.score,1700);assert.equal(saved.charge,0);
    assert.equal(saved.gold,undefined);assert.equal(saved.faces[1],5);
    console.log('Fool’s Gold coin, stake receipt, single loss after reload, decline and successful rescue passed');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
