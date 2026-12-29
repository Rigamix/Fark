'use strict';
// Read every enchant from both sides of the scouting tray, then tap an
// enchanted die in a real boss hand before and after changing the lane.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const web=!!process.env.WEBKIT;
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
(async()=>{
  const browser=web?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{
    const p=await browser.newPage({viewport:{width:375,height:667},hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'});
    await require('./mute-test-page.cjs')(p);
    const errors=[];p.on('pageerror',error=>errors.push(error.message));
    const wait=n=>p.waitForTimeout(n);
    const tap=async s=>{await p.locator(s).tap();await wait(420)};
    const shot=async id=>{if(process.env.SCREEN_DIR)await p.screenshot({path:path.join(process.env.SCREEN_DIR,(web?'wk-':'')+'scout-'+id+'.png')})};
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof S!=='undefined'&&!!S&&!!document.querySelector('#hsBtnBottom'));
    await wait(750);
    const samples=await p.evaluate(()=>{
      S.settings.music=S.settings.sfx=S.settings.ambience=false;
      S.pendingMatch=null;
      const r=S.run=_freshRun();r.tier=6;r.dice[3]='amber';r.dice[4]='jade';
      r.bossHands={whisper:0};r.points=TIERS[6].pointsNeeded;
      _ensureNight();save();showScreen('gauntlet');
      const wrap=document.createElement('div');
      const samples=[];
      for(const t of ENCH_GRID){
        for(const face of t==='quicksilver'?[null]:[1,5]){
          const mark=face?{t,face}:{t};
          for(const rival of [false,true]){
            wrap.innerHTML=FarkFocus.die('bone',{mark,opponent:rival?{name:'Pell',lane:3}:null});
            const name=wrap.querySelector('.rule-rival')?.textContent;
            samples.push({t,face,rival,name,text:wrap.textContent.replace(/\s+/g,' '),price:_enchDef(t).price});
          }
        }
      }
      return samples;
    });
    assert.equal(samples.length,30);
    for(const {t,face,rival,name,text,price} of samples){
      assert(!/undefined|null|NaN/.test(text),text);
      if(face)assert.match(text,new RegExp('on '+face));
      if(t==='quicksilver')assert.equal(price,750);
      if(rival){
        assert.equal(name,'Pell',text);
        assert(!/Your rival|Tap the wing/.test(text),text);
        if(['trade','snuff','fog','snare'].includes(t))assert.match(text,/your Amber/);
      }else assert(!name&&!text.includes('Pell'));
    }
    const rivalDice=await p.evaluate(()=>{
      const list=DICE_TYPES.filter(d=>d.id!=='bone'),el=document.createElement('div');
      return list.map(({id})=>{
        el.innerHTML=FarkFocus.die(id,{opponent:{name:'Pell',lane:2}});
        const theirs=el.textContent;
        el.innerHTML=FarkFocus.die(id);
        return [id,theirs,el.textContent];
      });
    });
    for(const [id,theirs,ours] of rivalDice){
      assert.doesNotMatch(theirs,/\b(?:you|your|drag|undefined|null|NaN)\b/i,id+': '+theirs);
      if(id==='vagabond'){assert.match(theirs,/Pell can move/);assert.match(ours,/Drag to shift/)}
      if(id==='starstone'){assert.match(theirs,/Pell gains \+225/);assert.match(ours,/when you\s+bank/)}
    }
    await wait(860);
    await tap('#ptBossName');
    const mark='.bp-tray .d3chip:nth-child(4)';
    await p.waitForSelector(mark);
    await tap(mark);
    const details=p.locator('#inspectCard');
    const read=async()=> (await details.innerText()).replace(/\s+/g,' ');
    assert.match(await read(),/Whisper can block your Amber on your next roll/);
    assert(await p.evaluate(()=>document.querySelector('#inspectCard').style.getPropertyValue('--rule-rival')===BOSS_ACCENT.whisper));
    await shot('whisper');
    await tap('#inspectCard button');await tap('#bossPeekContent .kit-toggle');
    await p.locator('.kit-row [data-slot="3"]').focus();
    await p.keyboard.press('ArrowRight');await wait(350);
    assert.equal(await p.locator('.kit-hint').innerText(),'Their Fog targets Jade');
    await shot('incoming');
    await tap(mark);
    assert.match(await read(),/Whisper can block your Jade on your next roll/);
    await tap('#inspectCard button');
    await tap('#bossPeekPanel .painted-sheet-close');
    assert.deepEqual(errors,[]);
    console.log('All enchant previews, both faces, named owners and moving boss targets passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
