'use strict';
// Play the cards against the same six real dice, advance through contact,
// and make sure the face and controls agree after the animation. Also
// exercise cached paintings on the same board at multiple phone aspects.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const fallback=process.env.NO_GL==='1';
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
(async()=>{
  const browser=process.env.WEBKIT?await webkit.launch({headless:true}):await chromium.launch({
    channel:process.env.BROWSER_CHANNEL||undefined,headless:true,
    args:[fallback?'--disable-webgl':'--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{
    const errors=[];
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
      deviceScaleFactor:2,serviceWorkers:'block'});
    await require('./mute-test-page.cjs')(p);
    p.on('pageerror',e=>errors.push(e.stack));
    p.on('console',e=>{
      if(fallback&&e.text()==='THREE.WebGLRenderer: Error creating WebGL context.')return;
      if(e.type()==='error'||e.type()==='warning'&&/contact|fail|card|cue|sequence/i.test(e.text()))errors.push(e.text());
    });
    p.setDefaultTimeout(25000);
    await p.clock.install({time:new Date('2026-12-27T13:20:00Z')});
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof launchBossMatch==='function'&&typeof S!=='undefined'&&!!S);
    const wait=t=>p.waitForTimeout(t),read=fn=>p.evaluate(fn);
    await read(()=>{
      _getS();S.settings.music=false;S.settings.ambience=false;S.pendingMatch=null;S.run=_freshRun();_ensureNight();
      S.run.inGauntlet=true;S.run.points=2;S.run._p12CardsConverted=true;S.run.fcards=[{id:'steady_hand',tier:1}];
      S.run.dice=Array(6).fill('bone');S.run.dieEnch=Array(6).fill(null);
      _randomSeed=()=>107735;launchBossMatch();
    });
    await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
    await read(()=>{let n=0;_enchRollM=()=>[5,3,3,2,4,1][n++%6];_diceRandom=()=>.043;});
    await p.locator('#btnRoll').tap();
    await p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die')&&G.pool.length===6);
    await wait(590);
    await p.clock.pauseAt(new Date((await p.evaluate(()=>Date.now()))+160));
    const step=async t=>{await p.clock.runFor(t);await wait(14)};
    const go=async(id,lanes=[],choice=0)=>p.evaluate(({id,lanes,choice})=>{
      _cancelDieChoice();G.pF=[{id,tier:1,charges:2,state:{}}];G.turnPts=450;
      for(const d of G.pool)d.sel=false;
      famRenderRow();refreshSelUI();famUse(0,'p',G.pool[lanes[0]]);
      for(const n of lanes.slice(1))document.querySelector('.fp-seat[data-lane="'+n+'"]')?.click();
      if(id==='newtons_cradle')document.querySelector('[aria-label="Flick right"]')?.click();
      if(id==='juggler')document.querySelectorAll('.fp-choice .fk-actions button')[choice]?.click();
      if(id==='lucky_dip')document.querySelector('.fp-dip .fk-actions button:last-child').click();
      if(id==='domino'){
        const expected=G.pool.map(d=>FarkTable.readTopple(d,1).face);
        document.querySelector('.fp-domino .fk-actions button:last-child').click();
        return expected;
      }
    },{id,lanes,choice});

    const rows=[['transmute',[0,4]],['counterfeit',[3,0]],['magnet',[1]],['lucky_dip',[2,4]],
      ['newtons_cradle',[0]],['powder_keg',[]],['encore',[]],['domino',[0]],['juggler',[1,3,5],1]];
    for(const [id,list,choice] of rows){
      await read(()=>{
        if(!_playerCanAct('die')||G.pool.length!==6)throw Error(G.phase);
        G.pool.forEach((d,i)=>{
          FarkPlay.clearCopy(d);d.sel=false;
          _setDieVal(d,[5,3,3,2,4,1][i],{imprint:true});
        });
        _rollD=()=>1;
      });
      await step(160);
      const expected=await go(id,list,choice);
      if(id==='lucky_dip'){
        assert(await read(()=>!!document.querySelector('.fp-dip.shaking')));
        await step(1100); // Shake and reveal precede contact on the table.
      }
      let visible=false;
      for(const time of [140,126,112]){
        await step(time);
        visible||=await read(()=>{
          const c=document.querySelector('#tableMarks');
          if(!c?.width||!c.height)return false;
          const {data}=c.getContext('2d').getImageData(0,Math.floor(c.height*.32),c.width,Math.floor(c.height*.35));
          for(let i=3;i<data.length;i+=4)if(data[i]>12)return true;
          return false;
        });
      }
      assert(visible,'No contact on the dice for '+id+' '+errors.join(','));
      await step(2050);
      // Domino starts the last die up to 925 ms after the first one.
      // Wait only for a live chain, bounded to well below the 6.5 s
      // graphics recovery timeout. Still require a clean, playable table.
      if(id==='domino'){
        for(let i=0;i<10&&await read(()=>G.phase==='rolling');i++)await step(80);
        assert.deepEqual(await read(()=>G.pool.map(d=>d.val)),expected,'Domino must reach all six lanes');
      }
      const report=await read(()=>({ph:G.phase,charges:G.pF[0]?.charges,
        dice:G.pool.map(d=>[d.val,window.D3X?._dieOfChip(d.el)?.phys?.v]),
        leftover:document.querySelectorAll('#tableMarks,.fp-choice').length}));
      assert.equal(report.charges,1,id);
      assert(report.dice.every(([v,t])=>fallback||t===v),id+JSON.stringify(report.dice));
      assert.equal(report.ph,'choosing',id);
      assert(await read(()=>_playerCanAct('die')),id+' still locked after settling');
      assert.equal(report.leftover,0,id);
    }
    console.log(rows.length+' cards resolved with no lingering effects');
    const bosses=['grog','mabel','finnick','corvus','brutus','aldric','whisper','ambrose'];
    for(const [width,height] of [[390,844],[320,480],[375,667],[393,915]]){
      await p.setViewportSize({width,height});await step(400);
      for(const id of bosses){
        await p.evaluate(async name=>{
          G.rung={...G.rung,name};_matchDress(true);await document.getElementById('matchPlate').decode();
        },id);
        await step(150);
        const fit=await read(()=>{
          const c=document.getElementById('matchCloth'),img=document.getElementById('matchPlate');
          if(!c)return null;
          const rgba=c.getContext('2d').getImageData(100,120,1,1).data;
          return {name:c.dataset.host,filled:rgba[0]>0&&rgba[3]===255,
            clear:Number(img.dataset.crop)>0&&img.dataset.crop===c.dataset.crop,
            full:c.width===img.naturalWidth,shared:window._tblImg===c};
        });
        const clear=!['aldric','ambrose'].includes(id);
        assert.deepEqual(fit,{name:id,filled:true,clear,full:true,shared:true},id+' at '+width);
      }
      console.log(width+' × '+height+' – all eight paintings');
    }
    await read(async()=>{_matchDress(false);await document.getElementById('matchPlate').decode();});
    await step(150);
    assert(await read(()=>!document.querySelector('#matchCloth')&&window._tblImg.id==='matchPlate'));
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
