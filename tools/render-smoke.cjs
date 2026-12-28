'use strict';
// Sample the running renderer with and without input at phone width.
// Frame counts belong to the browser on this machine. Do not treat them
// as measurements on a phone.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
const web=!!process.env.WEBKIT;
(async()=>{
 const b=web?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
   args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
   reducedMotion:'no-preference',serviceWorkers:'block'});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 p.setDefaultTimeout(14000);
 const wait=n=>p.waitForTimeout(n),run=(fn,v)=>p.evaluate(fn,v);
 // Playwright locator logs retain each past element in DevTools. Sample
 // coordinates by value, then deliver a real touch without an ElementHandle.
 const tap=async s=>{
   await p.waitForFunction(s=>{
     const el=document.querySelector(s);
     if(!el||!el.offsetWidth||el.disabled)return false;
     const b=el.getBoundingClientRect();
     return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
   },s);
   await wait(220);
   const [x,y]=await run(s=>{
     const b=document.querySelector(s).getBoundingClientRect();
     return [b.x+b.width/2,b.y+b.height/2];
   },s);
   await p.touchscreen.tap(x,y);await wait(210);
 };
 const data=[];
 const measure=async(name,ms)=>{
   const reading=await run(ms=>new Promise(resolve=>{
     const probe=window._renderProbe;
     probe.reset();const start=performance.now();let last=start;
     const frames=[];
     function frame(){
       const t=performance.now();frames.push(t-last);last=t;
       if(t-start<ms)return requestAnimationFrame(frame);
       const dt=t-start;frames.sort((a,b)=>a-b);
       const stats=probe.stats;
       resolve({ms:Math.round(dt),fps:Math.round(1000*frames.length/dt),frames:frames.length,
         draws:stats.render?.[0]||0,slowFrames:frames.filter(d=>d>50).length,
         p95:Math.round(frames[Math.floor(frames.length*.95)]),stats,
         dice:D3X.dice.length,phase:G?.phase||'',dirty:D3X._shDirty,pend:D3X._pend?.length||0});
     }
     requestAnimationFrame(frame);
   }),ms);
   data.push({name,...reading});
   console.log(name,reading.ms+'ms',reading.fps+'fps',reading.draws+' draws',reading.dice+' dice',reading.slowFrames+' >50ms');
   return reading;
 };
 try{
   await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof S!=='undefined'&&!!S);await wait(800);
   await run(()=>{
     S.run=_freshRun();S.settings.music=S.settings.ambience=false;S.totalWins=1;
     const r=S.run;r.gold=2400;r.starter='amber';r.dice=['bone','amber','silver','lead','starstone','jade'];
     r.dieEnch=Array(6).fill(null);r._p12CardsConverted=true;
     r.fcards=['steady_hand','transmute','retort'].map(id=>({id,tier:2}));
     r.bossHands=_dealBossHands();_ensureNight();_randomSeed=()=>107735;save();showScreen('gauntlet');D3X.boot();
   });
   await p.waitForFunction(()=>D3X.ready&&!!D3X.renderer);
   await run(()=>{
     const probe=window._renderProbe={reset(){this.stats={}}};probe.reset();
     const track=(obj,name)=>{
       const orig=obj[name];if(typeof orig!=='function')return;
       obj[name]=function(...args){
         const t=performance.now(),out=orig.apply(this,args),dt=performance.now()-t;
         const row=probe.stats[name]??=[0,0,0];row[0]++;row[1]+=dt;row[2]=Math.max(row[2],dt);return out;
       };
     };
     for(const name of ['frame','tick','_liveChips','_surfaceEffects','_fitTables','_slaveHost','_shadowFootprint','_drawStates','_drawGlow'])track(D3X,name);
     for(const name of ['_drawDiceShadows','_diceShadowPaint','_mLightCalc','_drawCandle'])track(window,name);
     track(D3X.renderer,'render');
   });
   await wait(1500);await measure('room',1550);
   await tap('#ptNav [title="Your shelf"]');await wait(1400);await measure('shelf',2050);
   await tap('#loBack');await wait(590);await tap('#ptNav [title=shop]');await wait(1350);await measure('shop',2050);
   await tap('.stNavBtn[aria-label="Close shop"]');await wait(630);
   await run(()=>launchBossMatch());await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
   await wait(1000);await measure('empty',1800);
   await p.locator('#btnRoll').tap();const moving=await measure('throw',1350);
   await p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'));await wait(1400);
   const table=await measure('choice',2700);
   const xy=await run(()=>{
     const b=G.pool.find(d=>d.val===1||d.val===5)?.el?.getBoundingClientRect();
     return b?[b.x+b.width/2,b.y+b.height/2]:null;
   });
   if(xy){
     await p.touchscreen.tap(...xy);
     await wait(1200);await measure('selected',2500);
     assert(await run(()=>G.pool.some(d=>d.sel)));
   }
   assert(moving.draws>0&&table.dice>0);
   assert.deepEqual(errors,[]);
 }finally{
   if(process.env.RENDER_LOG)require('node:fs').writeFileSync(process.env.RENDER_LOG,JSON.stringify(data));
   await b.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
