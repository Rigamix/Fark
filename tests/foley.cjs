'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const sounds=require('../assets/fark/table-sounds.js');
const hours=fs.readFileSync(require.resolve('../assets/Audio/small-hours.wav'));
assert.equal(hours.readUInt32LE(24),48000);
const length=hours.readUInt32LE(40)/hours.readUInt32LE(28);
const src=fs.readFileSync(require.resolve('../assets/fark/foley.js'),'utf8');
const wav=fs.readFileSync(require.resolve('../assets/Audio/soft-touch.wav'));
assert.equal(wav.toString('ascii',0,4),'RIFF');
assert.equal(wav.readUInt32LE(24),48000);
const duration=wav.readUInt32LE(40)/wav.readUInt32LE(28);
async function check(mode){
  const fallback=mode==='legacy',urls=[];
  let time=0;
  const hits=[],voices=[];let dense=false;
  const settings={sfx:true},doc={addEventListener(){},hidden:false};
  class Node{
    gain={setValueAtTime(v){this.value=v},cancelScheduledValues(){},linearRampToValueAtTime(){}};
    frequency={};playbackRate={};threshold={};knee={};ratio={};attack={};release={};
    connect(n){this.output=n} disconnect(){} stop(t){this.stopTime=t;}
    start(t,offset,length){
      // Check outside the engine, which isolates playback errors.
      hits.push({offset,length,duration:this.buffer.duration,rate:this.playbackRate.value,legacy:this.buffer.legacy,details:this.buffer.details});
      if(dense)voices.push(this);else this.onended();
    }
  }
  class AudioContext{
    currentTime=0;state='running';
    addEventListener(name,handler){this[name]=handler;}
    createGain(){return new Node()}
    createBiquadFilter(){return new Node()}
    createDynamicsCompressor(){return new Node()}
    createBufferSource(){return new Node()}
    decodeAudioData(bytes){
      if(mode==='decode'&&bytes.flac)return Promise.reject(new Error('codec'));
      return bytes;
    }
  }
  const api=vm.runInNewContext(src+';SFX',{
    FarkTableSounds:sounds,window:{AudioContext,addEventListener(){}},document:doc,
    location:{protocol:'https:'},S:{settings},performance:{now:()=>time},
    fetch:async url=>{
      urls.push(url);
      const legacy=url.includes('.mp3'),flac=url.includes('.flac');
      const details=url.includes('small-hours');
      return {ok:legacy||(!fallback&&!(flac&&mode==='fetch')),arrayBuffer:()=>({legacy,flac,details,duration:legacy?19.284:details?length:duration})};
    }
  });
  api.sync();await new Promise(r=>setImmediate(r));
  assert.ok(api.ready);
  for(const file of ['soft-touch','turns','small-hours']){
    assert.equal(urls.filter(u=>u.includes(file+'.flac')).length,1);
    assert.equal(urls.filter(u=>u.includes(file+'.wav')).length,mode==='flac'?0:1);
  }
  for(let i=1;i<=6;i++)api.commitAt(i);
  assert.equal(hits.length,6);
  assert.ok(hits.every((h,i)=>h.legacy===fallback&&(!i||h.rate>hits[i-1].rate)));
  const selected=hits[0].offset;
  time+=500;
  api.nav();api.nav();
  assert.equal(hits.length,7);
  assert.equal(hits.at(-1).offset,3.585);
  assert.notEqual(hits.at(-1).offset,selected);
  api.complete();
  assert.equal(hits.at(-1).legacy,true);
  assert.equal(hits.at(-1).offset,17.484);
  assert.ok(hits.every(h=>h.offset+h.length<=h.duration+1e-8));
  hits.length=0;
  const offset=(clip,old)=>fallback?old:sounds.cuts[clip][0]/1000;
  time+=200;
  api.cardFire('double_or_nothing');
  assert.equal(hits.length,1);
  api.cardFire('double_or_nothing',false,true);
  api.cardFire('double_or_nothing',false,true);
  assert.deepEqual(hits.map(h=>h.offset),[offset('ting',13.24)]); // Metal on arming, no paper or passive replay.
  time+=750;api.coinToss(false);
  time+=870;api.coinLand(false,false);
  api.bank();
  assert.deepEqual(hits.slice(1).map(h=>h.offset),[offset('flick',7.953),offset('coin',9.479)]);
  time+=1800;
  api.coinLand(true,true);
  assert.equal(hits.length,5);
  assert.ok(hits.every(h=>h.offset+h.length<=h.duration+1e-8));
  hits.length=0;
  time+=550;api.split(true);api.coins();api.split(true);
  assert.equal(hits.length,3);
  time+=1900;
  api.bank();api.bank();api.coins();
  assert.equal(hits.length,4);
  api.win();api.lose();
  assert.equal(hits.length,6);
  assert(!hits.slice(4).some(h=>h.offset===12.014));
  if(!fallback){
    assert.equal(hits.at(-1).offset,1.5);
    api.hotDice();api.hotDice();api.heartLose();api.heartLose();
    assert.deepEqual(hits.slice(6).map(h=>h.offset),[0,3.23]);
  }
  assert.ok(hits.every(h=>h.offset+h.length<=h.duration+1e-8));
  assert.ok(hits.every(h=>h.legacy===fallback&&(!fallback||h.offset+h.length<=17.484)));
  const marks=require('../assets/fark/marks.js');
  function beat(trigger,label,min=1,max=2){
    time+=2000;
    hits.length=0;
    trigger();
    assert.ok(hits.length>=min&&hits.length<=max,label+' layers: '+hits.length);
    for(const h of hits){
      assert.equal(h.legacy,fallback,label);
      assert.ok(h.rate>0&&h.length>0&&h.offset+h.length<=h.duration+1e-8,label);
      if(fallback)assert.ok(h.offset+h.length<=17.484,label+' leaked into jingle');
    }
    return hits.map(h=>h.offset);
  }
  const extras=['royal_heist','royal_ransom','second_sunrise','divine_grace','last_laugh','last_chance','double_stakes','high_table','marked_table','the_tab','hair_of_the_dog','for_keeps'];
  for(const id of [...Object.keys(marks.cards),...extras]){
    const clips=beat(()=>api.cardFire(id),id);
    if(!['pickpocket','stargazer','the_tab','tamper','gamblers_eye','sleight'].includes(id)){
      assert.ok(!clips.some(o=>o===24.11||o===4.359),id+' got a page turn');
    }
  }
  for(const kind of new Set([...Object.values(marks.brands),...Object.values(marks.materials)])){
    if(kind==='glass')continue; // Physical shatters use split().
    beat(()=>api.accent(kind),kind);
    const n=hits.length;
    time+=100;api.accent(kind);
    assert.equal(hits.length,n,kind+' repeated');
  }
  for(const id of ['ward','warded','second_wind','safety_net','thick_skin','mabels_stitch','iron_stomach',
    'brutus_grit','martyr','one_more_round','sundays_rest','jade','amber'])beat(()=>api.rescue(id),id);
  for(const kind of ['flask','bump','nudge','slip','recast'])beat(()=>api.strike(kind),kind);
  for(const kind of ['caught','veiled','vacancy','burn'])beat(()=>api.accent(kind),kind);
  for(const id of ['steal_die','swap_die','downgrade_die'])beat(()=>api.transfer(id),id);
  assert.deepEqual(beat(()=>{api.cardFire('powder_keg');api.cardFire('powder_keg',false,true);
    api.accent('blast');},'single explosion'),[offset('smelt',12.014)]);
  assert.deepEqual(beat(()=>api.cardFire('preserve'),'seal'),[offset('sapSeal',5.545)]);
  assert.deepEqual(beat(()=>api.cardFire('retort',true,true),'wind up'),[offset('glide',12.563)]);
  time+=120;api.accent('sky');api.accent('riposte');
  assert.deepEqual(hits.slice(-2).map(h=>h.offset),[offset('ash',11.111),offset('crest',13.24)]);
  beat(()=>{api.accent('steady');api.accent('pennant');api.cardFire('unknown');api.cardFire();},'decoration',0,0);
  // Ordinary speech is deliberately silent even after a high bank earlier
  // in the match. Big calls follow this table's actual score, once per beat.
  const table={target:7500};
  for(const cat of ['MATCH_START','REMATCH_START','PLAYER_IDLE','PLAYER_TRIPLE','OPP_BUST',
    'PLAYER_BUST','TELL','OPP_TURN_START','CARD_FIRE','PLAYER_TAKES_LEAD','EARLY_BANK','']){
    time+=11000;api.speak('Grog',table,cat,6000);
  }
  api.speak('GROG',table,'BIG_BANK',1450);
  api.speak('Mabel',table,'OPP_BIG_BANK',600);
  api.speak('Golgoth',table,'PRIZE');
  api.speak('unknown',table,'HEIST');
  doc.hidden=true;api.speak('Mabel',table,'PRIZE');doc.hidden=false;
  assert.equal(hits.length,0);
  api.speak('Grog',table,'BIG_BANK',1500);
  if(fallback)assert.equal(hits.length,0,'never substitute an object for an animal');
  else{
    const isCall=()=>hits.every(h=>h.details&&sounds.voices.grog[0].some(k=>offset(k)===h.offset));
    assert.equal(hits.length,1);
    time+=3000;api.speak('Grog',table,'HEIST');
    time+=7000;api.speak('Grog',table,'PLAYER_HOT_DICE');
    assert.equal(hits.length,1,'too close together');
    time+=500;api.speak('GROG',table,'OPP_BIG_BANK',1550);
    assert.equal(hits.length,2);
    assert.notEqual(hits[0].offset,hits[1].offset,'same call twice');
    time+=11000;api.speak('Grog',table,'HEIST');
    time+=11000;api.speak('Grog',table,'PLAYER_SIX_KIND');
    assert.equal(hits.length,3,'at most three during play');
    api.speak('Grog',table,'PRIZE');time+=11000;api.speak('Grog',table,'PRIZE');
    assert.equal(hits.length,4,'reward cannot repeat when reopening or swapping');
    assert.ok(isCall());
    time+=11000;api.bank(2000);api.speak('Grog',{target:4000},'BIG_BANK',2000);
    assert.equal(hits.length,5,'leave room for the deposit');
    time+=11000;api.speak('Grog',{target:4000},'BIG_BANK',2000);
    assert.equal(hits.length,6,'a new match has its own budget');
    hits.length=0;
  }
  time+=11000;
  beat(()=>api.bank(500),'plain bank',1,1);
  beat(()=>api.bank(2900,'SIX OF A KIND'),'exceptional bank',2,2);
  beat(()=>api.bank(1100,'HOT STREAK'),'cooldown',1,1);
  // The row's lute is on the original reel even with FLAC loaded.
  time+=2000;hits.length=0;api.complete();api.bank(2500,'BACK IN FRONT');
  assert.deepEqual(hits.map(h=>h.offset),[17.484,fallback?7.953:17.934]);
  beat(()=>api.bank(1100,'BACK IN FRONT'),'soft answer',2,2);
  time+=11000;
  for(const id of ['latch','flick','palm','land','bounce'])beat(()=>api.intro(id),'intro '+id,1,1);
  // Same-frame triggers can share a contact. A later collision is a
  // separate physical event even if that die has the same enchant.
  time+=2000;hits.length=0;
  for(let i=0;i<6;i++)api.glass();
  assert.equal(hits.length,1);
  time+=54;api.glass();
  assert.equal(hits.length,2);
  time+=2100;dense=true;hits.length=0;
  api.select(1);api._ctx.currentTime+=.05;time+=50;api.select(2);
  // The fallback is already a 69ms felt tap. It has no long sustain.
  if(fallback)assert.equal(voices[0].stopTime,undefined);
  else assert(voices[0].stopTime>.05&&voices[0].stopTime<.13);
  assert.equal(voices[1].stopTime,undefined);
  assert(hits[1].rate>hits[0].rate);
  voices.splice(0).forEach(o=>o.onended());
  api._ctx.currentTime=0;
  time+=2100;hits.length=0;
  for(let i=0;i<26;i++)api.sand();
  assert.equal(voices.length,16);
  api._ctx.currentTime+=.08;
  api.select(3);api.bank(2200);api.hotDice();api.win();
  assert.equal(voices.length,20);
  assert.equal(voices[16].output.gain.value,.175+.009*2);
  assert.equal(voices[17].output.gain.value,.215);
  assert.ok(voices.slice(0,16).every(o=>o.stopTime>.08&&o.stopTime<.16));
  assert.ok(voices.slice(16).every(o=>o.stopTime===undefined));
  for(const v of voices)v.onended();
  hits.length=0;dense=false;
  const old=api._ctx;
  old.state='closed';
  api.sync();
  assert.notEqual(api._ctx,old);
  api.select(1);assert.equal(hits.length,1);
  const active=api._ctx;
  dense=true;voices.length=hits.length=0;
  const throwClock={};
  for(let i=0;i<6;i++){
    time+=75;api.land(i,6,false,true,throwClock,15,1);
  }
  assert.equal(hits.length,3,'Stalled audio clock stacked the landing sounds');
  active.currentTime+=.06;time+=2200;
  api.complete();assert.equal(voices.length,4);
  api.interrupt();
  assert.ok(voices.slice(0,3).every(v=>v.stopTime>.06&&v.stopTime<.09));
  assert.equal(voices[3].stopTime,0,'Future notes should be cancelled immediately');
  api.cup(6);active.state='interrupted';active.statechange();
  assert.equal(voices.at(-1).stopTime,0);
  hits.length=0;
  let retries=0;
  active.state='suspended';active.resume=()=>{retries++;return new Promise(()=>{});};
  for(let i=0;i<6;i++)api.select(i+1);
  api._resume(true);assert.equal(retries,1);
  time+=400;api._resume(true);assert.equal(retries,2);
  api.cup(6);api.land(0,6,false,true,{},15,1);
  assert.equal(hits.length,0,'Cannot queue taps during an interruption');
  active.state='running';active.statechange();api.select(1);
  assert.equal(hits.length,1);api.interrupt();
  hits.length=0;
  settings.sfx=false;api.sync();api.speak('Grog',{target:5000},'BIG_BANK',4500);api.select(2);api.win();api.cardFire('encore');api.accent('coin');
  assert.equal(hits.length,0);
}
Promise.all(['flac','fetch','decode','legacy'].map(check)).then(()=>console.log('Foley reel, fallback, timing and mute passed'));
