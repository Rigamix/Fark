'use strict';
// Isolated tabs. Sample the game's music output directly on its audio clock.
// WebKit automation does not always emit focus when foregrounding a tab.
const {chromium,webkit}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html',web=!!process.env.WEBKIT;
(async()=>{
 const b=web?await webkit.launch():await chromium.launch({
  channel:process.env.BROWSER_CHANNEL||undefined,headless:true,
  ignoreDefaultArgs:['--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling'],
  args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']
 });
 try{
 const testCtx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const p=await testCtx.newPage(); p.on('pageerror',e=>console.log(e.stack?.slice(0,270)));p.on('console',m=>{if(m.type()==='warning'&&m.text().includes('Match sequence'))console.log(m.text())});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url,{waitUntil:'domcontentloaded'});
 await p.waitForTimeout(950);
await p.waitForFunction(()=>typeof _bgStarted!=='undefined'&&typeof S!=='undefined'&&!!S);
const run=fn=>p.evaluate(fn),wait=t=>p.waitForTimeout(t);
if(!web){
  const client=await p.context().newCDPSession(p);
  await client.send('Emulation.setFocusEmulationEnabled',{enabled:false});
}
await p.touchscreen.tap(42,382);
const assert=require('node:assert/strict');
if(!await run(()=>!!(window.AudioContext||window.webkitAudioContext))){
 // Some WebKit builds provide HTML audio only. Verify actual playhead progress
 // independently and never pass this branch off as a Web Audio test.
 const volume=ms=>p.waitForTimeout(ms);
 async function playing(track,want){
   await p.waitForFunction(([track,want])=>{
     const el=window[track]?.preview;
     return !!el&&!el.paused&&Math.abs(el.volume-want)<.0004&&el.currentTime>.05;
   },[track,want],{timeout:7000});
   const pos=()=>p.evaluate(k=>window[k].preview.currentTime,track),t=await pos();
   await volume(320);assert(await pos()>t);
 }
 await playing('BG_TAVERN',.07);
 await run(()=>{window.firstPreview=BG_TAVERN.preview;_resultMusic(true)});
 await playing('BG_TAVERN',.0112);
 await run(()=>{BG_TAVERN.preview.pause();window.dispatchEvent(new Event('focus'))});
 await playing('BG_TAVERN',.0112);
 await run(()=>{_resultMusic(false);_setMusicLayer('boss')});
 await playing('BG_BOSS',.07);
 assert(await run(()=>firstPreview.paused));
 await run(()=>{toggleAudio('music');window.dispatchEvent(new Event('focus'))});
 assert(await run(()=>BG_BOSS.preview.paused));
 await run(()=>{_setMusicLayer('tavern');toggleAudio('music')});
 await playing('BG_TAVERN',.07);
 assert(await run(()=>!BG_CTX&&BG_TAVERN.preview===firstPreview&&BG_BOSS.preview.paused));
 assert.deepEqual(errors,[]);
 console.log('Media-element fallback passed. No Web Audio API in this browser.');
 return;
}
await p.waitForFunction(()=>BG_TAVERN.source&&BG_AMB.source&&BG_CTX.state==='running',null,{timeout:9000});
await run(()=>{
 window.events=[];window.restarts=0;
 const old=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(){restarts++; for(const el of document.querySelectorAll('audio'))if(el!==this)el.pause();return old.call(this)};
 for(const ev of ['pageshow','focus','blur'])window.addEventListener(ev,()=>events.push(ev));
 document.addEventListener('visibilitychange',()=>events.push(document.hidden?'hidden':'visible'));
 window.measure=()=>{
  window.voice=_musicTrack().source;window.amb=BG_AMB.source;
  window.analyser=BG_CTX.createAnalyser();analyser.fftSize=4096;
  _musicTrack().gain.connect(analyser);
 };
 measure();
 window.snap=()=>{
   const data=new Float32Array(analyser.fftSize);
   analyser.getFloatTimeDomainData(data);
   return {time:BG_CTX.currentTime,state:BG_CTX.state,same:voice===_musicTrack().source&&amb===BG_AMB.source,one:BG_CTX===SFX._ctx&&!document.querySelectorAll('audio').length&&!restarts,
      gain:_musicTrack().gain.gain.value,amb:BG_AMB.gain.gain.value,
      rms:Math.sqrt(data.reduce((s,x)=>s+x*x,0)/data.length),layer:_bgCurrentLayer};
 };
});
await wait(610);
console.log('decoded',await run(()=>[BG_TAVERN,BG_AMB].map(l=>[l.url,l.source.buffer.duration,l.source.loop,l.source.loopStart,l.source.buffer.numberOfChannels])));
const inspect=async(label,volume=.07,ms=400)=>{
 const samples=[];
 for(let i=0;i<Math.ceil(ms/100);i++){
  await wait(100);const s=await run(()=>snap());samples.push(s);
  assert(s.one&&s.same&&s.state==='running'&&Math.abs(s.gain-volume)<.0003,label+' '+JSON.stringify(s));
  if(i)assert(s.time>samples[i-1].time,label+' no progress');
 }
 const sound=samples.filter(x=>x.rms>.000001).length;
 assert(volume?sound>=samples.length*.85:sound===0,label+' '+sound+'/'+samples.length);
 console.log(label,'output',sound+'/'+samples.length,'gain',samples[0].gain.toFixed(4));
};
const away=await testCtx.newPage();
const flip=async(suspend)=>{
 await away.bringToFront();await wait(75);
 if(suspend)await run(()=>BG_CTX.suspend());
 await wait(130);
 await p.bringToFront();
 if(web)await run(()=>window.dispatchEvent(new Event('focus')));
 await wait(270);
};
await p.bringToFront();await inspect('startup');
for(let i=0;i<3;i++){
 await run(async()=>{Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"));await BG_CTX.suspend()});
 await wait(460);assert.equal(await run(()=>BG_CTX.state),"suspended");
 await run(()=>{delete document.hidden;document.dispatchEvent(new Event("visibilitychange"));window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true}));});
 await wait(210);await inspect('restored visibility '+i);
}
await run(()=>{const l=BG_TAVERN; l.source.playbackRate.value=16; BG_AMB.source.playbackRate.value=6;});
await inspect('native loop passage',.07,10000);
await run(()=>{BG_TAVERN.source.playbackRate.value=1; BG_AMB.source.playbackRate.value=1;});
for(let i=0;i<4;i++){await flip(true); await p.keyboard.press('b');await inspect('interrupted '+i);}
await flip(false);await inspect('healthy resume',.07,4500);
await run(()=>{_resultMusic(true)});await wait(360);await flip(true);await inspect('ducked after app switch',.0112);
await run(()=>{toggleAudio('music');_audioEnforce()});await flip(true);await inspect('muted after switch',0);
await run(()=>{toggleAudio('music');_resultMusic(false)});await wait(1050);await inspect('restored');
await run(()=>_setMusicLayer('boss'));await p.waitForFunction(()=>BG_BOSS.source,null,{timeout:6000});await wait(270);
await run(()=>toggleAudio('music'));await wait(80);
const gains=await run(()=>[BG_TAVERN.gain.gain.value,BG_BOSS.gain.gain.value]);console.log('muted during fade',gains);assert.deepEqual(gains,[0,0]);
await run(()=>toggleAudio('music'));await p.waitForFunction(()=>BG_BOSS.source&&!BG_TAVERN.source,null,{timeout:6000});
await run(()=>measure());await flip(true);await inspect('boss',.07,1050);
await run(()=>_setMusicLayer('tavern'));await p.waitForFunction(()=>BG_TAVERN.source&&!BG_BOSS.source,null,{timeout:6000});
await run(()=>measure());await flip(true);await inspect('back to tavern',.07,850);
await run(()=>BG_CTX.suspend());await wait(850);await inspect('unexpected interruption');
await run(()=>{toggleAudio('sfx');toggleAudio('ambience');_audioEnforce()});await flip(true);await inspect('music only');
assert.equal(await run(()=>BG_AMB.gain.gain.value),0);
await run(()=>{toggleAudio('ambience');toggleAudio('sfx')});await wait(300);
await run(()=>{window.original=BG_CTX;return BG_CTX.close()});
await p.keyboard.press('b');
await p.waitForFunction(()=>BG_CTX!==original&&BG_TAVERN.source&&BG_AMB.source&&BG_CTX.state==='running',null,{timeout:8000});
await run(()=>measure());await wait(510);
await inspect('closed and replaced',.07,1000);
assert((await run(()=>events.filter(x=>x==='focus').length))>=7);
assert.deepEqual(errors,[]);
console.log('Interruption recovery, results and return passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
