'use strict';
// Check the film and the first bar match, including animation-linked contacts.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
const web=!!process.env.WEBKIT;
async function exercise(p,mode){
  const failures=[];
  p.on('pageerror',e=>failures.push(e.message));
  p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failures.push(r.status()+' '+r.url())});
  await p.goto(url,{waitUntil:'domcontentloaded'});
  const wait=t=>p.waitForTimeout(t);
  const tap=s=>p.locator(s).tap({timeout:6000});
  await p.waitForFunction(()=>typeof S!=='undefined'&&!!S);
  await wait(1550);
  await p.evaluate(()=>{
    window.movieLog=[];window.contacts=[];
    const play=SFX.intro;
    SFX.intro=id=>{contacts.push(id);return play(id)};
    window.addEventListener('message',e=>{
      if(String(e.data).startsWith('fark:intro-'))movieLog.push(String(e.data).slice(11));
    });
  });
  await tap('#hsBtnBottom');
  if(mode!=='reduce'){
    await p.waitForFunction(()=>movieLog.includes('ready'),null,{timeout:16000});
    const film=p.frameLocator('#tavernIntro');
    if(mode==='skip')await film.locator('#skip').tap();
    else{
      await p.waitForFunction(()=>contacts.includes('latch'));
      await film.locator('#pause').tap();
      await p.waitForFunction(()=>movieLog.includes('paused'));
      // Redrawing and staying paused beyond the host's six second
      // watchdog must not skip ahead or play additional sound.
      await p.setViewportSize({width:390,height:817});
      await wait(6250);
      assert.deepEqual(await p.evaluate(()=>contacts),['latch']);
      assert.equal(await p.locator('#tavernIntro').count(),1);
      await film.locator('#pause').tap();
    }
  }
  await p.waitForSelector('#barRoom .bar-seat',{timeout:48000});
  await wait(2100);
  const info=await p.evaluate(()=>({
    log:movieLog,contacts,frames:document.querySelectorAll('#tavernIntro').length,
    offers:document.querySelectorAll('#barRoom .bar-seat').length,
    menuInert:document.getElementById('screen-menu').inert
  }));
  assert.equal(info.frames,0);assert.equal(info.offers,3);assert.equal(info.menuInert,false);
  if(mode==='full'){
    assert.deepEqual(info.log.slice(-2),['fading','finished']);
    assert.deepEqual(info.contacts,['latch','flick','palm','land','land','bounce','bounce']);
  }else{
    assert(!info.contacts.some(c=>c!=='latch'));
    if(mode==='reduce')assert.deepEqual(info.log,[]);
  }
  await tap('.bar-seat:nth-child(2)');
  await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
  assert.deepEqual(await p.evaluate(()=>[S.run.dice.length,S.run.fcards.length,G.rung._bar,G.oF.length]),[6,0,true,0]);
  assert.deepEqual(failures,[]);
  console.log(mode,'intro and first guest passed');
}
(async()=>{
  const b=web?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--autoplay-policy=no-user-gesture-required']});
  try{
    for(const mode of (process.env.CASES||'full,skip,reduce').split(',')){
      const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
        serviceWorkers:'block',reducedMotion:mode==='reduce'?'reduce':'no-preference'});
      try{await exercise(p,mode)}finally{await p.close()}
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
