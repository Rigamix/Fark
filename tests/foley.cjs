'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require.resolve('../assets/fark/foley.js'),'utf8');
const wav=fs.readFileSync(require.resolve('../assets/Audio/soft-touch.wav'));
assert.equal(wav.toString('ascii',0,4),'RIFF');
assert.equal(wav.readUInt32LE(24),48000);
const duration=wav.readUInt32LE(40)/wav.readUInt32LE(28);
async function check(fallback){
  let time=0;
  const hits=[],settings={sfx:true};
  class Node{
    gain={setValueAtTime(){},linearRampToValueAtTime(){}};
    frequency={};playbackRate={};threshold={};knee={};ratio={};attack={};release={};
    connect(){} disconnect(){}
    start(t,offset,length){
      // Check outside the engine, which isolates playback errors.
      hits.push({offset,length,duration:this.buffer.duration,rate:this.playbackRate.value,legacy:this.buffer.legacy});
      this.onended();
    }
  }
  class AudioContext{
    currentTime=0;
    createGain(){return new Node()}
    createBiquadFilter(){return new Node()}
    createDynamicsCompressor(){return new Node()}
    createBufferSource(){return new Node()}
    decodeAudioData(bytes){return bytes}
  }
  const api=vm.runInNewContext(src+';SFX',{
    window:{AudioContext,addEventListener(){}},document:{addEventListener(){}},
    location:{protocol:'https:'},S:{settings},performance:{now:()=>time},
    fetch:async url=>{
      const legacy=url.includes('.mp3');
      return {ok:legacy||!fallback,arrayBuffer:()=>({legacy,duration:legacy?19.284:duration})};
    }
  });
  api.sync();await new Promise(r=>setImmediate(r));
  assert.ok(api.ready);
  for(let i=1;i<=6;i++)api.commitAt(i);
  assert.equal(hits.length,6);
  assert.ok(hits.every((h,i)=>h.legacy===fallback&&(!i||h.rate>hits[i-1].rate)));
  api.complete();
  assert.equal(hits.at(-1).legacy,true);
  assert.equal(hits.at(-1).offset,17.484);
  assert.ok(hits.every(h=>h.offset+h.length<=h.duration+1e-8));
  hits.length=0;
  api.cardFire('double_or_nothing');
  assert.equal(hits.length,1);
  api.cardFire('double_or_nothing',false,true);
  api.cardFire('double_or_nothing',false,true);
  api.cardTrigger('double_or_nothing');
  assert.deepEqual(hits.map(h=>h.offset),[13.24]); // Metal on arming, no paper or passive replay.
  api.coinToss(false);
  api.coinLand(false,false);
  api.bank();
  assert.deepEqual(hits.slice(1).map(h=>h.offset),[7.953,9.479]);
  time+=1800;
  api.coinLand(true,true);
  assert.equal(hits.length,5);
  assert.ok(hits.every(h=>h.offset+h.length<=h.duration+1e-8));
  hits.length=0;
  api.split(true);api.coins();api.split(true);
  assert.equal(hits.length,3);
  time+=1900;
  api.bank();api.bank();api.coins();
  assert.equal(hits.length,4);
  api.win();api.lose();
  assert.equal(hits.length,7);
  assert.ok(hits.every(h=>h.offset+h.length<=h.duration+1e-8));
  assert.ok(hits.every(h=>h.legacy===fallback&&(!fallback||h.offset+h.length<=17.484)));
  settings.sfx=false;api.sync();api.select(2);api.win();
  assert.equal(hits.length,7);
}
Promise.all([check(false),check(true)]).then(()=>console.log('Foley reel, fallback, timing and mute passed'));
