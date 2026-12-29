'use strict';
// Exercise the live music controller with an interrupted Web Audio clock.
// No sound card, browser, network or save is needed.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(require.resolve('../fark_proto.html'),'utf8');
const code=html.slice(html.indexOf('var BG_CTX=null;'),html.indexOf('function resetRun(){'));
let now=0,started=0,stopped=0,resumes=0;
const timers=new Map(),requests=[];
function alarm(fn,ms){const key={};timers.set(key,{fn,at:now+ms});return key;}
async function advance(ms){
  now+=ms;
  if(mixer.state==='running')mixer.currentTime+=ms/1000;
  for(const [key,t] of timers)if(t.at<=now){timers.delete(key);t.fn();}
  await new Promise(resolve=>setImmediate(resolve));
}
const ctx=Object.assign(new EventTarget(),{
  currentTime:0,state:'running',
  async resume(){resumes++;this.state='running';this.dispatchEvent(new Event('statechange'));},
  async suspend(){this.state='suspended';this.dispatchEvent(new Event('statechange'));},
  async decodeAudioData(){return {duration:60,length:600,numberOfChannels:1,sampleRate:10,getChannelData:()=>new Float32Array(600)};},
  createBufferSource(){return {start(){started++;},stop(){stopped++;},connect(){},disconnect(){}};},
  createGain(){return {gain:{value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;}},connect(){}};}
});
const document=new EventTarget(),window=new EventTarget(),settings={};
let mixer=ctx;
const game={S:{settings},SFX:{_get:()=>mixer,_resume(){if(['suspended','interrupted'].includes(mixer.state))mixer.resume()}},document,window,location:{protocol:'https:'},
  performance:{now:()=>now},setTimeout:alarm,clearTimeout:key=>timers.delete(key),
  async fetch(url){requests.push(url);return {ok:true,arrayBuffer:()=>new ArrayBuffer(8)};}};
vm.runInNewContext(code,game);
const send=(target,event)=>target.dispatchEvent(new Event(event));
(async()=>{
  const {BG_TAVERN:t,BG_BOSS:b,BG_AMB:a}=game;
  for(const event of ['touchstart','pointerup','touchend','click'])send(document,event);
  await advance(500);
  assert.equal(game.BG_CTX,ctx);
  assert.equal(started,2);
  assert(t.source.loop&&a.source.loop);
  assert.equal(a.source.loopStart,2);
  assert(!b.source);
  const playing=t.source;
  for(let i=0;i<6;i++){
    document.hidden=true;send(document,'visibilitychange');await ctx.suspend();
    await advance(1200);
    assert.equal(ctx.state,'suspended');
    document.hidden=false;send(document,'visibilitychange');send(window,'focus');
    send(document,'pointerup');await advance(3500);
    assert.equal(ctx.state,'running');
    assert.equal(t.source,playing);
    assert.equal(t.gain.gain.value,.07);
  }
  assert.equal(requests.length,2);
  assert.equal(resumes,6);
  assert.equal(stopped,0);
  game._resultMusic(true);send(window,'focus');
  assert.equal(t.gain.gain.value,.07*.16);
  settings.music=false;game._bgMusicSync();send(window,'focus');
  assert.equal(t.gain.gain.value,0);
  assert(a.gain.gain.value>0);
  settings.music=true;game._bgMusicSync();
  assert.equal(t.gain.gain.value,.07*.16);
  game._resultMusic(false);
  game._setMusicLayer('boss');
  assert.equal(t.gain.gain.value,.07); // Keep the current voice until decode succeeds.
  await advance(5);
  assert.equal(b.gain.gain.value,.07);
  assert.equal(t.gain.gain.value,0);
  game._setMusicLayer('tavern');await advance(1600);
  assert.equal(t.source,playing);
  assert(!b.source);
  assert.equal(stopped,1);
  ctx.state='interrupted';send(ctx,'statechange');await advance(500);
  assert.equal(ctx.state,'running');
  assert.equal(t.source,playing);
  assert.equal(t.gain.gain.value,.07);
  const beforeRecovery=resumes;
  const clock=ctx.currentTime;
  // Simulate a foreground clock that reports running but never advances.
  async function stalled(ms){ctx.currentTime=clock-ms/1000;await advance(ms)}
  send(window,'focus');await stalled(1100);
  assert.equal(resumes,beforeRecovery);
  await stalled(401);
  assert.equal(resumes,beforeRecovery+1);
  send(window,'focus');await stalled(1100);await stalled(500);
  assert.equal(resumes,beforeRecovery+1);assert.equal(t.source,playing);
  // A late boss decoder may finish after the browser has discarded the
  // current audio session. It must not attach to the replacement context.
  let late;
  const decode=ctx.decodeAudioData;
  ctx.decodeAudioData=()=>new Promise(resolve=>{late=resolve});
  game._setMusicLayer('boss');await advance(1);
  assert(!b.source&&late);
  mixer=Object.assign(new EventTarget(),ctx,{currentTime:0,state:'running',decodeAudioData:decode});
  const before=started;
  ctx.state='closed';send(window,'focus');await advance(10);
  assert.equal(game.BG_CTX,mixer);
  assert(b.source&&a.source&&!t.source);
  assert.equal(started,before+2);
  const current=b.source;
  late(await decode());await advance(1);
  assert.equal(b.source,current);
  assert.equal(started,before+2);
  game._setMusicLayer('tavern');document.hidden=true;send(document,'visibilitychange');
  await advance(100);
  assert(!t.source,'no decoder may start a voice behind another app');
  document.hidden=false;send(document,'visibilitychange');await advance(10);
  assert(t.source&&t.offset>0);
  assert.equal(started,before+3);
  // Simulate a hidden tab returning while an old decode never resolves.
  // Winning the request race must not add a second music player.
  await advance(1700);
  let wakeDecode,stuck;const place=t.source;
  mixer.decodeAudioData=()=>new Promise(done=>{wakeDecode=done});
  game._setMusicLayer('boss');await advance(1);
  document.hidden=true;send(document,'visibilitychange');
  assert(wakeDecode&&!b.loading&&t.source===place);
  mixer.decodeAudioData=()=>new Promise(done=>{stuck=done});
  document.hidden=false;send(document,'visibilitychange');await advance(1);
  assert(stuck&&b.loading&&t.source===place);
  const checkpoint=started;
  mixer.decodeAudioData=decode;await advance(24100);
  assert(b.source&&started===checkpoint+1);
  const fresh=b.source;wakeDecode(await decode());stuck(await decode());await advance(10);
  assert.equal(b.source,fresh);assert.equal(started,checkpoint+1,'a stale decoder started a second loop');
  await advance(1700);assert(!t.source&&b.source===fresh);
  // Focus can resume the clock once and still fail to make progress.
  // Only a single further attempt may bypass a pending unlock request.
  const retry=game.SFX._resume;let attempts=0;
  mixer.state='interrupted';game.SFX._resume=allowRetry=>{attempts++;if(allowRetry)retry()};
  send(window,'focus');await advance(1120);await advance(1000);
  assert.equal(attempts,2);assert.equal(mixer.state,'running');assert.equal(b.source,fresh);
  console.log('Shared loops, interrupted and lost clocks, closed and hung decoders, visibility changes, mute, duck and reversal passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
