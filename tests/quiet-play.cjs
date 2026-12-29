'use strict';
// Verify the no-playback setting without opening a real browser or speaker.
const assert = require('node:assert/strict');
const fs = require('node:fs'),path = require('node:path'),vm = require('node:vm');
const silence = require('../tools/mute-test-page.cjs');
(async () => {
  let intercept,init;
  await silence({
    route(pattern,fn) { assert.equal(pattern,'**/assets/Audio/**');intercept=fn; },
    addInitScript(fn) { init=fn; }
  });
  assert.deepEqual(await intercept({fulfill:opts=>opts}),{status:204});
  for(let i=0;i<2;i++){
    class Media {
      play(){throw Error('Native play reached')}
      pause(){this.paused=true}
    }
    const window={AudioContext:class {},webkitAudioContext:class {}};
    vm.runInNewContext('('+init.toString()+')()',{window,HTMLMediaElement:Media});
    assert.equal(window.AudioContext,undefined);
    assert.equal(window.webkitAudioContext,undefined);
    const el=new Media();await el.play();assert(el.paused);
  }
  for(const test of ['bar','bar-run','scout','seat-lanes','lighting','gauntlet','shop']){
    const script=fs.readFileSync(path.join(__dirname,'../tools/'+test+'-smoke.cjs'),'utf8');
    const hook=script.indexOf("await require('./mute-test-page.cjs')(p)");
    assert(hook>=0&&hook<script.indexOf('p.goto('),test+' must block playback before navigation');
  }
  console.log('Audio disabled before all gameplay checks in the bar suite');
})().catch(e=>{console.error(e);process.exitCode=1});
