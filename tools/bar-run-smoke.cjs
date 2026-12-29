'use strict';
// The real bar path without setting the match seed, editing the save,
// replacing the AI, forcing faces or skipping a turn.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const web=!!process.env.WEBKIT;
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
(async()=>{
  const b=web?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  const p=await b.newPage({viewport:{width:375,height:667},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await require('./mute-test-page.cjs')(p);
  const errors=[];p.setDefaultTimeout(38000);
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url())});
  const wait=n=>p.waitForTimeout(n);
  const tap=async (s,ms=280)=>{await p.locator(s).first().tap();await wait(ms)};
  const shot=async name=>{if(process.env.SCREEN_DIR)await p.screenshot({path:path.join(process.env.SCREEN_DIR,(web?'wk-':'')+'visit-'+name+'.png')})};
  const state=()=>p.evaluate(()=>({phase:G?.phase,name:G?.rung.name,score:[G?.pPts,G?.oPts],rolled:G?.turnRollCount,held:G?.turnPts,
    dice:G?.pool.map(d=>[d.val,!!d.sel,!!d.committed]),won:S.run.bar?.won,hearts:S.run.coins,gold:S.run.gold,seed:G?._random.seed}));
  let restored=false,shots=0;
  try{
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#hsBtnBottom');await wait(1200);
    await tap('#hsBtnBottom');
    await p.frameLocator('#tavernIntro').locator('#skip').tap();
    await p.waitForSelector('#barRoom');
    const funds=await p.evaluate(()=>[S.run.coins,S.run.gold]);
    for(let match=1;match<25;match++){
      await wait(850);
      const before=await state(),keeper=before.won?.length===2;
      await shot('room-'+match);
      await tap(keeper?'#barStart':'.bar-seat:not(:disabled)');
      await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
      await wait(430);
      console.log('Game',match,await p.evaluate(()=>[G.rung.name,G.target,G.turnCap]));
      assert.deepEqual(await p.evaluate(()=>[G.pF.length,G.oF.length,G.pCards.length,G.oCards.length,!!G._tell,!!G._sealRule]),[0,0,0,0,false,false]);
      let decisions=0;
      while(++decisions<100){
        await p.waitForFunction(()=>!G||G.phase==='idle'&&_playerCanAct('roll')||G.phase==='choosing'&&_playerCanAct('die'));
        if(await p.evaluate(()=>!G))break;
        if(await p.evaluate(()=>G.phase==='idle')){await tap('#btnRoll');continue;}
        const pick=await p.evaluate(()=>{
          const cards=effectiveCards(),loose=G.pool.filter(d=>!d.committed);
          const best=_legalKeeps(loose,'p',0,cards,G.pool)[0];
          if(!best)throw Error('No legal keep');
          return best.sel.map(d=>d.lane);
        });
        for(const lane of pick){
          const t=await p.evaluate(l=>{
            const d=G.pool.find(d=>d.lane===l);
            if(d.sel)return null;
            const r=d.el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];
          },lane);
          if(t){await p.touchscreen.tap(...t);await wait(95)}
        }
        await wait(220);
        const hand=await state();
        if(!restored){
          await tap('#matchPause');await tap('#matchMenuPanel button[onclick^=matchMenuHome]');
          await p.waitForSelector('#hsBtnBottom');await p.reload({waitUntil:'domcontentloaded'});
          await p.waitForSelector('#hsBtnBottom');await wait(1300);await tap('#hsBtnBottom');
          await p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'));await wait(550);
          assert.deepEqual(await state(),hand);restored=true;console.log('Live hand restored');
        }
        const next=await p.evaluate(()=>({
          win:_bankQuote().wouldWin,points:G.turnPts,answer:G._finalAnswerUsed,
          left:G.pool.filter(d=>!d.sel&&!d.committed).length,
          roll:G.turnRollCount,turn:G.turnNum,faces:G.pool.map(d=>d.committed?'_':d.val).join(''),
          lead:G.pPts+G.turnPts-G.oPts,button:document.querySelector('#btnBank').textContent.trim()
        }));
        assert(next.points>0,JSON.stringify(next));
        const bank=next.win||(next.answer?next.lead>0:!!next.left&&(next.points>=450||next.left<=2));
        if(shots<10)await shot('keep-'+(++shots));
        console.log(next.turn,next.roll,next.faces,next.points,bank?'bank':'roll');
        await tap(bank?'#btnBank':'#btnRoll',520);
      }
      assert(decisions<100);
      const after=await state();
      assert.deepEqual([after.hearts,after.gold],funds);
      if(!after.won){
        assert(keeper);
        await p.waitForSelector('#nrDice .nrdie');await wait(3000);await shot('gift');
        console.log('Won after',match,'games');break;
      }
      assert(after.won.length===before.won.length||after.won.length===before.won.length+1);
      console.log(await p.evaluate(()=>S.run.bar.result));
    }
    assert(restored);assert.deepEqual(errors,[]);
    assert.equal(await p.evaluate(()=>!!S.run._famFirstDraft&&!S.pendingMatch),true);
    console.log('Unmodified rolls, all seats, hand restore and shop unlock passed');
  }catch(e){await shot('fail');console.log(await state(),errors);throw e}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
