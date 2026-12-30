'use strict';
// Drive real buttons and rerun the same snapshot across a mid-cast reload.
// The regular dice and the card draw are pinned separately in a disposable game.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
const web=!!process.env.WEBKIT;
(async()=>{
  const b=web?await webkit.launch({headless:true}):await chromium.launch({headless:true,channel:process.env.BROWSER_CHANNEL||undefined,
    args:[process.env.NO_GL?'--disable-webgl':'--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--disable-audio-output']});
  try{
    const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:process.env.HD_DIE?3:1,isMobile:true,hasTouch:true,serviceWorkers:'block'});
    await require('./mute-test-page.cjs')(p);
    const wait=ms=>p.waitForTimeout(ms),errors=[];
    p.setDefaultTimeout(18000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(/Match sequence|Hand save skipped/.test(m.text()))errors.push(m.text());});
    const shot=async name=>{if(process.env.SCREEN_DIR)await p.screenshot({path:path.join(process.env.SCREEN_DIR,(web?'wk-':'')+name+'.png')})};
    const card='#famRowP .fcv[data-cid=dead_mans_wager]',box='.fp-wager',die=box+' .fp-wager-die';
    const tap=selector=>p.locator(selector).tap();
    const open=async()=>{
      await p.goto(url,{waitUntil:'domcontentloaded'});
      await p.waitForSelector('#hsBtnBottom');await wait(850);
    };
    const ready=()=>p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'));
    const begin=async(width,height,tier,still=false)=>{
      await p.setViewportSize({width,height});await open();
      await p.evaluate(([tier,still])=>{
        _getS();S.pendingMatch=null;const r=S.run=_freshRun();
        r._p12CardsConverted=true;r.tier=1;r.starter='amber';r.gold=700;
        r.fcards=[{id:'dead_mans_wager',tier}];
        r.dice=Array(6).fill('bone');r.dieEnch=Array(6).fill(null);
        S.settings.reducedMotion=still;S.settings.music=false;
        _randomSeed=()=>107735;_ensureNight();
        r.night.handicapSeat=1;r.night.sealTell='last_call';
        save();showScreen('gauntlet');
      },[tier,still]);
      await wait(950);await p.evaluate(()=>launchSeat(0));
      await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
      await p.evaluate(()=>{
        const draw=_enchRollM,faces=[5,1,2,3,6,4,1,3,4,2,6];
        _enchRollM=(...a)=>faces.shift()||draw(...a);
      });
      await tap('#btnRoll');await ready();await wait(310);
    };
    const tapDie=async i=>{
      const pt=await p.evaluate(i=>{
        const r=_effectBounds(G.pool[i].el);return [r.left+r.width/2,r.top+r.height/2];
      },i);
      await p.touchscreen.tap(...pt);await wait(200);
    };
    const state=()=>p.evaluate(()=>({
      phase:G.phase,faces:G.pool.map(d=>d.val).join(''),selected:G.pool.map(d=>+!!d.sel).join(''),
      score:G.turnPts,points:G.pPts,mult:G._deathMultiplier||0,uses:G.pF[0]?.charges,
      pick:!!window._transDie,saved:S.pendingMatch?.hand?.data?._wagerFace||0,
      draws:window.draws,focus:window.D3X?._focusDice?.size||0,
      hud:document.querySelector('#turnExtra').textContent
    }));
    async function preview(value){
      const orig=await state();
      await p.evaluate(v=>{
        const draw=_diceRandom;window.draws=0;
        _diceRandom=()=>{window.draws++;_diceRandom=draw;return (v-.5)/6;};
      },value);
      await tap(card);await p.waitForSelector(die);await wait(380);
      assert.equal(await p.locator(box+' .fp-help').innerText(),'');
      assert.equal(await p.locator(box+' .fp-odds').count(),0);
      if(!web)assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('signs/wager-bone.webp'))),true);
      assert.equal((await state()).draws,0);
      const frame=await p.locator(die).boundingBox();
      const controls=await p.locator(box+' .fk-actions').boundingBox();
      assert.ok(controls.y+controls.height<=p.viewportSize().height);
      return {orig,frame};
    }
    const settled=()=>p.waitForSelector('.fp-result[data-phase=settled]');
    async function roll(value,viaDie,tag='',reload=false){
      const {orig,frame}=await preview(value);
      if(tag)await shot(tag+'-preview');
      await tap(viaDie?die:box+' .fk-actions button:last-child');
      await p.waitForSelector('.fp-result');
      const paid=await state();
      assert.equal(paid.saved,value,JSON.stringify(paid));assert.equal(paid.uses,orig.uses-1);
      assert.equal(paid.draws,1);assert.ok(paid.pick);
      await p.keyboard.press('Escape');
      await p.evaluate(()=>{
        const b=document.querySelector('.fp-wager .fk-actions');
        b.lastElementChild.click();b.firstElementChild.click();
      });
      if(reload){
        await open();await p.evaluate(()=>{_getS();resumeMatch()});
      }
      await settled();
      const report=await p.evaluate(()=>{
        const r=document.querySelector('.fp-result');
        const model=Array.from(window.D3X?._focusDice||[]).at(-1);
        let facing;
        if(model){
          const normal=v=>new THREE.Vector3(...v).applyQuaternion(model.quaternion);
          const best=Object.entries(D3X.FACE).find(([,xyz])=>normal(xyz[2]).z>.95);
          // Face 2 is engraved a quarter turn clockwise for the side view.
          facing=best&&[+best[0],normal(best[1][+best[0]===2?0:1]).y>.94];
        }
        return {mult:+r.dataset.result,heading:document.querySelector('.fp-help strong').textContent,
          caption:document.querySelector('.fp-help').innerText,facing};
      });
      const expected=await p.evaluate(v=>FarkRules.wagerFaces(G.pF[0].tier)[v-1],value);
      assert.equal(report.mult,expected);
      assert.equal(report.caption.trim(),report.heading);
      assert.equal(report.heading,expected===3?'Triple':expected===2?'Double':'Bust!');
      if(report.facing)assert.deepEqual(report.facing,[value,true]);
      const end=await p.locator(die).boundingBox();
      if(!reload)for(const key of ['x','y','width','height'])assert.ok(Math.abs(frame[key]-end[key])<1,'moved '+key);
      const held=await state();assert.equal(held.uses,orig.uses-1);assert.equal(held.selected,orig.selected);
      if(tag)await shot(tag+'-land');
      await wait(925);
      assert.equal(await p.locator('.fp-result[data-phase=settled]').count(),1,'result disappeared too soon');
      await p.waitForSelector(box,{state:'detached'});
      if(expected){
        await ready();await wait(130);
        const after=await state();
        assert.equal(after.pick,false);assert.equal(after.focus,orig.focus);
        assert.equal(after.mult,expected);assert.equal(after.uses,orig.uses-1);
        assert.equal(after.points,orig.points);assert.equal(after.score,orig.score);
        assert.equal(after.selected,orig.selected);assert.equal(after.faces,orig.faces);assert.equal(after.saved,0);
        if(!reload)assert.equal(after.draws,1);
        assert.ok(after.hud.includes('×'+expected),JSON.stringify(after));
        if(tag)await shot(tag+'-back');
      }else{
        await p.waitForFunction(()=>_activeTurn(G)?.busting||G.phase==='opp'||G.pTurns>0);
        assert.equal((await state()).points,orig.points);
      }
      console.log(tag,report.heading,'uses',held.uses,report.facing||'flat',reload?'restored':'');
    }
    await begin(390,844,2);
    if(process.env.HD_DIE){
      await preview(3);
      await p.locator(die).screenshot({path:path.join(process.env.SCREEN_DIR,'die-detail.png')});
      return;
    }
    assert.equal((await state()).score,0);
    const before=await state();await preview(1);await tap(box+' .fk-actions button:first-child');await wait(210);
    const cancel=await state();assert.equal(cancel.uses,2);assert.equal(cancel.draws,0);
    assert.equal(cancel.focus,before.focus);assert.equal(cancel.pick,false);
    await roll(3,true,'triple');
    assert.equal(await p.evaluate(()=>_famWhyNot(G.pF[0])),'ALREADY ACTIVE');
    await tapDie(0);
    assert.deepEqual(await p.evaluate(()=>[G.turnPts,_bankQuote().amount]),[50,150]);
    await tap('#btnBank');
    await p.waitForFunction(()=>G.pPts===150);
    await begin(320,568,3,true);
    await tapDie(0);await tapDie(1);
    assert.equal((await state()).score,150);
    await roll(1,false,'double',true);
    assert.equal(await p.evaluate(()=>_bankQuote().amount),300);
    await tap('#btnRoll');await ready();
    assert.equal((await state()).mult,2);
    await begin(375,812,1);
    await roll(4,false,'bust');
    if(process.env.ALL_FACES){
      for(const v of [2,5,6]){
        await begin(390,844,3);
        await roll(v,true,'side-'+v);
      }
    }
    assert.deepEqual(errors,[]);
    console.log('Wager previews, payments, landing, cash-out, reload, reroll and skull passed');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
