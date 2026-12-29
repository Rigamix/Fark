'use strict';
// Check the painted counter before any CSS lighting, then use the actual
// rolled hand to check that the extra light belongs only to a risky choice.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
const web=!!process.env.WEBKIT;
(async()=>{
  const b=web?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{
    const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
    await require('./mute-test-page.cjs')(p);
    p.setDefaultTimeout(18000);
    const wait=t=>p.waitForTimeout(t),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const shot=async name=>{if(process.env.SCREEN_DIR)await p.screenshot({path:path.join(process.env.SCREEN_DIR,(web?'wk-':'')+'light-'+name+'.png')})};
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#hsBtnBottom');await wait(1000);
    const profiles=await p.evaluate(async()=>{
      async function sample(file){
        const im=new Image();im.src='assets/fark/tables/'+file+'.webp';await im.decode();
        const c=document.createElement('canvas');c.width=100;c.height=180;
        const ctx=c.getContext('2d');ctx.drawImage(im,0,0,c.width,c.height);
        const rows=ctx.getImageData(0,0,100,180).data;
        function median(x0,x1,y0,y1){
          const l=[];
          for(let x=x0;x<x1;x++)for(let y=y0;y<y1;y++){
            const k=(x+y*100)*4;
            l.push(.2126*rows[k]+.7152*rows[k+1]+.0722*rows[k+2]);
          }
          return Math.round(l.sort((a,b)=>a-b)[l.length>>1]);
        }
        return {upper:median(34,66,19,41),center:median(29,71,74,106),lower:median(34,66,128,151)};
      }
      return [await sample('innkeeper'),await sample('grog')];
    });
    console.log('Measured wood luminance, counter and Grog',profiles);
    const [bar,grog]=profiles;
    assert(Math.abs(bar.center-grog.center)<30);
    assert(bar.center-(bar.upper+bar.lower)/2<45);
    await p.evaluate(()=>{startNewRun();showScreen('gauntlet')});
    await p.waitForSelector('.bar-seat');await wait(810);
    await p.locator('.bar-seat').first().tap();
    const idle=()=>p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll')&&document.querySelector('#matchPlate')?.complete);
    await idle();
    await wait(760);
    const take=()=>p.evaluate(()=>{
      const faces=[3,5,3,6,3,5],previous=_enchRollM;
      _enchRollM=(...args)=>faces.shift()||previous(...args);
    });
    const light=async state=>{
      await wait(675);
      const risk=await p.evaluate(()=>{
        const v=document.querySelector('#labVig');
        return [v.dataset.risk||'',+getComputedStyle(v,'::after').opacity];
      });
      console.log('Light',state,risk);
      assert.equal(risk[0],state);
      return risk[1];
    };
    const pick=async lane=>{
      const [x,y]=await p.evaluate(i=>{
        const r=_effectBounds(G.pool[i].el);
        return [r.left+r.width/2,r.top+r.height/2];
      },lane);
      await p.touchscreen.tap(x,y);await wait(130);
    };
    const roll=async()=>{
      await take();await p.locator('#btnRoll').tap();
      await p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'));
    };
    await shot('empty');await roll();
    assert.equal(await light(''),0);
    await shot('bar');
    for(const i of [0,2,4,1])await pick(i);
    const two=await light('2');await shot('two');
    await pick(5);
    const one=await light('1');await shot('one');
    assert(one>two&&two>0);
    await pick(5);await pick(1);assert.equal(await light(''),0);
    await shot('reset');
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForSelector('#hsBtnBottom');await wait(950);
    await p.evaluate(()=>{
      S.run=_freshRun();S.run.fcards=[];S.run._p12CardsConverted=true;S.pendingMatch=null;
      S.run.points=10;_randomSeed=()=>107735;launchBossMatch();
    });
    await idle();await wait(760);
    assert.equal(await p.locator('#matchPlate').getAttribute('data-host'),'grog');
    await roll();await wait(675);await shot('grog');
    assert.deepEqual(errors,[]);
    console.log('Counter, Grog, both risk states and deselection passed');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
