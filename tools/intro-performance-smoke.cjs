'use strict';
// Drive only the film clock. Render final frames through the normal WebGL paths.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=new URL('Fark_Intro.html',process.argv[2]||'http://127.0.0.1:8080/fark_proto.html').href;

async function exercise(browser,ratio){
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:ratio});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
    let frame=0,run=null,now=200;
    const raf=requestAnimationFrame.bind(window),cancel=cancelAnimationFrame.bind(window);
    window.requestAnimationFrame=cb=>{
      if(cb.name!=='tick')return raf(cb);
      run=cb;return --frame;
    };
    window.cancelAnimationFrame=n=>{if(n===frame)run=null;else if(n>=0)cancel(n)};
    window.advance=(n,ms)=>{
      for(let i=0;i<n;i++){
        if(!run)throw Error('film not playing');
        const tick=run;run=null;
        tick(now+=ms);
      }
      return document.querySelector('canvas').width;
    };
    window.playing=()=>!!run;
  });
  await p.goto(url);
  await p.waitForFunction(()=>window.playing?.());
  const step=(n,ms)=>p.evaluate(([n,ms])=>advance(n,ms),[n,ms]);
  const normal=Math.min(2,ratio)*390;
  assert.equal(await step(68,33),normal,'normal rate');
  assert.equal(await step(6,800),normal,'long stalls');
  await p.evaluate(()=>document.getElementById('pause').click());
  assert.equal(await p.evaluate(()=>playing()),false);
  await p.evaluate(()=>document.getElementById('pause').click());
  assert.equal(await step(24,55),normal,'wait for a full sample after resume');
  const reduced=Math.floor(Math.min(1.35,ratio)*390);
  assert.equal(await step(1,55),reduced,'one sustained slowdown');
  assert.equal(await step(30,17),reduced,'stable on recovery');
  await p.setViewportSize({width:412,height:880});
  await p.waitForFunction(w=>document.querySelector('canvas').width===w,Math.floor(Math.min(1.35,ratio)*412));
  assert.deepEqual(errors,[]);
  await p.close();
  console.log('Film resolution',ratio,normal,reduced,'OK');
}
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--mute-audio','--disable-audio-output']});
  try{for(const ratio of [3,1])await exercise(browser,ratio)}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
