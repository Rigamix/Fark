'use strict';
const assert=require('node:assert/strict');
const Cues=require('../assets/fark/cues.js');
function clock(){
  let pending=null,now=0,paused=false;
  const errors=[],events=[];
  const c=Cues.create({
    request(fn){assert.equal(pending,null);pending=fn;return 1;},
    cancel(){pending=null;},paused:()=>paused,report:e=>errors.push(e.message)
  });
  function frame(dt=50){
    const fn=pending;pending=null;now+=dt;
    if(fn)fn(now);
  }
  return {c,errors,events,frame,run(n){while(n--)frame();},idle:()=>!pending,
    pause(b){paused=b;c.resetTime();}};
}
{
  const {c,events,errors,frame,run,idle,pause}=clock();
  for(const n of [1,2])c.play({track:'center',serial:true,duration:300,
    start:()=>events.push('coin'+n),cleanup:why=>events.push(why)});
  c.after('center',200,()=>events.push('handoff'),null,200);
  frame(0);frame(3000);assert.equal(c.now(),100);
  pause(true);frame(23000);pause(false);frame(3000);
  assert.equal(c.now(),100);assert.deepEqual(events,['coin1']);
  run(4);assert.deepEqual(events,['coin1','done','coin2']);
  run(6);assert.deepEqual(events,['coin1','done','coin2','done']);
  run(3);assert.equal(events.length,4);frame();assert.equal(events[4],'handoff');
  assert.ok(idle());assert.deepEqual(errors,[]);
}
{
  const {c,events,frame,run,idle}=clock();
  let owner=1;
  c.later(100,()=>events.push('old'),()=>owner===1);
  c.play({key:'p:1',duration:100,cleanup:why=>events.push(why)});
  c.play({key:'o:1',duration:200,cleanup:why=>events.push('o '+why)});
  frame();owner++;
  c.play({key:'p:1',duration:50,cleanup:why=>events.push('p '+why)});
  run(5);assert.deepEqual(events,['replaced','p done','o done']);assert.ok(idle());
}
{
  const {c,events,errors,frame,idle}=clock();
  c.play({track:'center',start(){throw Error('missing art');},cleanup:r=>events.push(r)});
  c.after('center',0,()=>events.push('winner'));
  c.play({paint(){throw Error('renderer');},cleanup(){throw Error('cleanup');}});
  c.later(0,()=>c.later(0,()=>events.push('child')));
  frame();assert.deepEqual(events,['error','winner']);frame();
  assert.deepEqual(events,['error','winner','child']);
  assert.deepEqual(errors,['missing art','cleanup','renderer']);assert.ok(idle());
}
{
  const {c,events,frame,idle}=clock();
  c.play({start(){c.clear();},paint(){events.push('paint');},cleanup:r=>events.push(r)});
  c.later(0,()=>events.push('stale'));
  frame();assert.deepEqual(events,['clear']);assert.ok(idle());
  c.after('center',0,()=>events.push('fresh'));frame();assert.equal(events[1],'fresh');
}
{
  const {c,events,run,idle}=clock();
  for(let i=0;i<20;i++)c.play({track:'minor',serial:true,limit:2,duration:50,start:()=>events.push(i)});
  c.later(50,()=>events.push('turn'));run(6);
  assert.deepEqual(events,[18,19,'turn']);assert.ok(idle());
}
for(const reduced of [true,false]){
  const {reveal,hold}=Cues.coin(reduced);
  assert.ok(hold-reveal>=900);
  assert.equal(reveal===0,reduced);
}
console.log('Cue clock, pauses, serial playback, handoff, cancellations, failures and bounds passed');

// Exercise match speech with the same simulated frame clock as card playback.
{
  const {c,run,errors}=clock();
  const html=require('node:fs').readFileSync('fark_proto.html','utf8');
  const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i);return html.slice(i,j);};
  const turn={roll:1},lines=[];
  const ctx={_cues:c,G:{},_activeTurn:()=>turn,_currentScreen:'match',_bankScene:null,
    _cardFocusEl:null,_famDrag:null,_dieChoice:null,
    document:{getElementById:()=>null,querySelector:()=>null}};
  const dlg=require('node:vm').runInNewContext('({'+cut('const DLG={quietUntil:','    lastTime:').split('DLG={')[1]+
    cut("    show(text,cat=", '    say(text,')+'})',ctx);
  dlg.hide=()=>{dlg.active=false;};
  const calls=[];
  dlg.say=(text,cat,amount)=>{lines.push(text);calls.push([cat,amount]);dlg.active=true;};
  ctx._transDie={};
  assert.ok(dlg.occupied());
  ctx._transDie=null;
  dlg.show('Watch','MATCH_START');
  dlg.action(300);
  assert.equal(dlg.active,false);
  for(let i=0;i<2;i++)c.play({track:'card-read',serial:true,duration:700});
  dlg.show('After','OPP_BIG_BANK',false,1800);
  run(30);
  assert.deepEqual(lines,['Watch']);
  dlg.action(350); // Scoring follows the second card.
  run(15);
  assert.deepEqual(lines,['Watch']);
  run(4);
  assert.deepEqual(lines,['Watch','After']);
  assert.deepEqual(calls,[['MATCH_START',0],['OPP_BIG_BANK',1800]]);
  dlg.action(200);
  dlg.show('Old setup','OPP_TURN_START');
  turn.roll++;
  run(22);
  dlg.show('Wrong match');
  ctx.G={};
  run(10);
  assert.deepEqual(lines,['Watch','After']);
  assert.deepEqual(errors,[]);
}
