// Run against a served Fark build with Playwright. Observe actual samples
// started by the game in a fresh context, including when the player backs
// out of a reward. No calls to speak() from the test.
'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
(async()=>{
  const b=process.env.WEBKIT?await webkit.launch():await chromium.launch({
    channel:process.env.BROWSER_CHANNEL||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{
    const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    p.setDefaultTimeout(20000);
    const wait=n=>p.waitForTimeout(n),errors=[];
    const tap=async selector=>{await p.locator(selector).tap();await wait(455)};
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{
      window.heard=[];
      if(!window.AudioBufferSourceNode)return;
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(t,offset){
        if(this.buffer?.duration>28&&this.buffer.duration<29&&typeof FarkTableSounds!=='undefined'){
          const key=Object.keys(FarkTableSounds.cuts).find(k=>FarkTableSounds.cuts[k][0]===Math.round(offset*1000));
          if(key)heard.push(key);
        }
        return start.apply(this,arguments);
      };
    });
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof launchSeat==='function'&&typeof S!=='undefined'&&S);
    await wait(920);
    // The Windows WebKit test port lacks Web Audio. Still verify the same
    // live game flow there with no audio device. Only check samples with
    // a real decoder, never a mock.
    const hasSound=await p.evaluate(()=>!!(window.AudioContext||window.webkitAudioContext));
    if(!hasSound)console.log('No Web Audio on this browser. Checking silent fallback only.');
    const expected=n=>hasSound?n:0;
    await p.evaluate(()=>{
      _getS();S.settings.music=false;S.settings.ambience=false;S.settings.sfx=true;
      document.addEventListener('touchstart',()=>SFX._get()?.resume(),{once:true});
    });
    await p.touchscreen.tap(6,8);
    const slot=await p.evaluate(()=>{
      S.totalWins=1;S.pendingMatch=null;S.run=_freshRun();S.run.coins=2;
      S.run.fcards=[{id:'steady_hand',tier:1}];_ensureNight();
      const n=S.run.night,i=n.handicapSeat===0?1:0,pat=n.roster[i];
      pat._art='Twill';pat.fcards=[{id:'retort',tier:1}];save();showScreen('gauntlet');
      return i;
    });
    await wait(1400);
    await p.evaluate(i=>launchSeat(i),slot);
    await p.waitForFunction(audio=>G?.phase==='idle'&&_playerCanAct('roll')&&(!audio||SFX.ready),hasSound);
    await wait(1050);
    const calls=()=>p.evaluate(()=>heard.filter(key=>FarkTableSounds.voices.twill[0].includes(key)));
    assert.equal(await p.evaluate(()=>FarkRegulars.identity(G)),'Twill');
    assert.deepEqual(await calls(),[]);
    const show=async(cat,amount=0)=>{
      await p.evaluate(([cat,amount])=>{
        DLG.hide();DLG.busyUntil=0;DLG.quietUntil=0;
        const text=DLG.getLine(cat);
        if(!text)throw Error('No line for '+cat);
        DLG.show(text,cat,false,amount);
      },[cat,amount]);
      await p.waitForFunction(()=>DLG.active);
      await wait(480);
    };
    await show('PLAYER_IDLE');
    await show('OPP_BIG_BANK',600);
    assert.deepEqual(await calls(),[],'greeting, idle or small payout was audible');
    await show('BIG_BANK',2400);
    assert.equal((await calls()).length,expected(1));
    await show('OPP_BIG_BANK',2450);
    assert.equal((await calls()).length,expected(1),'back-to-back reactions');
    await p.evaluate(()=>{G.pPts=G.target;G.oF=[{id:'retort',tier:1}];endMatch(true)});
    await p.waitForSelector('.prize-fan');await wait(1380);
    await tap('.prize-fan');
    await tap('.fo-card:nth-child(2)');
    assert.equal((await calls()).length,expected(1),'unrelated offer spoke');
    await tap('.reward-read .trade-choices button:first-child');
    await tap('.fo-card:first-child');
    assert.equal(await p.locator('.reward-read .lesson-face').getAttribute('aria-label'),'Twill');
    assert.equal((await calls()).length,expected(2));
    await tap('.reward-read .trade-choices button:first-child');
    await wait(1900);
    await tap('.fo-card:first-child');
    assert.equal((await calls()).length,expected(2),'reopening a prize repeated the call');
    assert.deepEqual(errors,[]);
    console.log(hasSound?'Only the big score and first owner reward spoke':'Silent game and reward flow passed',await calls());
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
