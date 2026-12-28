'use strict';
// Repeated visits in one profile with no reload. Set the score after the
// dice settle to exercise cleanup, not to measure wins or difficulty.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
const web=!!process.env.WEBKIT,rounds=+(process.env.ROUNDS||24);
(async()=>{
 const b=web?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
   args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
   reducedMotion:'reduce',serviceWorkers:'block'});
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
 const client=web?null:await p.context().newCDPSession(p);
 const results=[];
 async function sample(round){
   await wait(740);
   let heap=0,nodes=0,listeners=0;
   if(client){
     await client.send('Runtime.discardConsoleEntries');
     await client.send('HeapProfiler.collectGarbage');
     const m=await client.send('Memory.getDOMCounters');
     heap=Math.round((await client.send('Runtime.getHeapUsage')).usedSize/1048576*10)/10;
     nodes=m.nodes;listeners=m.jsEventListeners;
   }
   const stats=await run(()=>({
     canvases:document.querySelectorAll('canvas').length,dom:document.querySelectorAll('*').length,
     animations:document.getAnimations().length,detached:D3X.dice?.filter(d=>!d.chip.isConnected).length,
     live:D3X.dice?.length,gl:!!D3X.renderer&&!D3X.fail,programs:D3X.renderer?.info.programs?.length,
     prints:D3X._printKeys.size,models:D3X._focusDice.size,
     ...D3X.renderer?.info.memory,overlays:document.querySelectorAll('#gbLoadout,.fo-focus,.lo-screen,#end-ov.show').length,
     save:localStorage.getItem(FK_SAVE_KEY)?.length
   }));
   const row={round,heap,nodes,listeners,...stats};
   console.log(JSON.stringify(row));results.push(row);
   assert(stats.prints<=18);assert.equal(stats.models,0);
   assert.equal(stats.overlays,0);assert.equal(stats.detached,0);
   if(!web)assert(stats.gl);
 }
 try{
   await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof S!=='undefined'&&!!S);await wait(1150);
   await run(()=>{
     S.run=_freshRun();S.settings.music=false;S.settings.ambience=false;S.totalWins=1;
     const r=S.run;r.gold=6000;r.starter='amber';r.dice=['bone','amber','silver','lead','starstone','jade'];
     r.dieEnch=[null,null,null,null,null,null];r._p12CardsConverted=true;
     r.fcards=['steady_hand','transmute','retort'].map(id=>({id,tier:2}));
     _ensureNight();_randomSeed=()=>107735;save();showScreen('gauntlet');
   });
   for(let n=0;n<rounds;n++){
     await p.waitForFunction(()=>!!document.querySelector('#ptNav [title=shop]'));
     await wait(330);
     if(n%2===0){
       await tap('#ptNav [title=shop]');await wait(410);
       await tap('.stNavBtn[aria-label="Close shop"]');
     }else{
       await tap('#ptNav [title="Your shelf"]');await wait(480);await tap('#loBack');
     }
     await wait(400);
     const boss=await run(n=>{
       const r=S.run;r.night=null;r.points=0;r.tier=Math.floor(n/2)%7;
       // Visit every finish through the same renderer. Keep the first
       // lane plain for the deterministic selection.
       const marks=['tithe','snare','fog','snuff','ward','quicksilver'];
       r.dieEnch=r.dice.map((_,lane)=>{
         const t=marks[(n+lane)%marks.length];
         return lane===0?null:t==='quicksilver'?{t}:{t,face:n%4<2?1:5};
       });
       _ensureNight();
       if(n%2){r.points=TIERS[r.tier].pointsNeeded;launchBossMatch();return true}
       launchSeat(r.night.handicapSeat===0?1:0);return false;
     },n);
     await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
     await tap('#btnRoll');
     await p.waitForFunction(()=>G&&G.phase==='choosing'&&_playerCanAct('die'));
     await wait(210);
     await run(()=>{
       const d=G.pool.find(d=>d.val===1||d.val===5);
       if(d)toggleDie(d);
       G.pPts=G.target;endMatch(true);
     });
     if(boss)await tap('[data-pick=purse]');
     await tap('.reward-gold');await tap('.rewards .trade-choices button:last-child');
     await p.waitForFunction(()=>!G&&_currentScreen==='gauntlet');
     if(n%2||n===rounds-1)await sample(n+1);
     assert.deepEqual(errors,[]);
   }
   const last=results.at(-1);
   if(rounds>=24){
     const early=results[6];
     assert(last.canvases<=early.canvases+6);
     assert(last.animations<=early.animations+18);
     if(!web){
       assert(last.heap<=early.heap+5);
       assert(last.textures<=early.textures+12);
       assert(last.listeners<=early.listeners+130);
     }
   }
   console.log(rounds,'visits passed');
 }finally{
   console.log('Last screen',await run(()=>[_currentScreen,G?.phase,G?.rung?.name]));
   if(process.env.SESSION_LOG)require('node:fs').writeFileSync(process.env.SESSION_LOG,JSON.stringify(results));
   await b.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
