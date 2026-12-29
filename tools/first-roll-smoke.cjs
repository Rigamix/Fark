'use strict';
// First game at the bar, including an interrupted GPU and a second
// allocation failure while attempting to display the fallback dice.
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
const faces=[4,2,1,3,1,2];
const web=!!process.env.WEBKIT;

async function exercise(browser,mode){
  const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,
    isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  try{
    await require('./mute-test-page.cjs')(ctx);
    // Exercise the fixed backing-store branch as well as Chromium's.
    if(!web&&mode==='landing')await ctx.addInitScript(()=>{
      Object.defineProperty(navigator,'vendor',{get:()=>'Apple Computer, Inc.'});
    });
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(20000);
    const shot=async name=>{
      if(process.env.SCREEN_DIR)await p.screenshot({scale:'css',path:path.join(process.env.SCREEN_DIR,'first-'+mode+'-'+name+'.png')});
    };
    const play=async()=>{
      await p.waitForFunction(()=>typeof S!=='undefined'&&!!S&&!!document.querySelector('#hsBtnBottom'));
      await p.waitForTimeout(960);
      await p.locator('#hsBtnBottom').tap();
    };
    const idle=()=>p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
    const choosing=()=>p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'));
    const state=()=>p.evaluate(()=>G.pool.map(d=>[d.lane,d.val,!!d.sel]));
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await play();
    await p.waitForSelector('#barRoom .bar-seat');
    await p.waitForTimeout(520);
    await p.locator('.bar-seat').first().tap();
    await idle();
    await p.waitForFunction(()=>D3X.ready);
    await p.evaluate(({mode,faces})=>{
      const draw=_enchRollM;
      _enchRollM=(...args)=>_activeTurn(G)?.actor==='p'&&faces.length?faces.shift():draw(...args);
      window.interruptTable=()=>{
        const gl=D3X.renderer.getContext(),ext=gl.getExtension('WEBGL_lose_context');
        if(!ext)throw Error('Missing WebGL loss simulation');
        const proto=HTMLCanvasElement.prototype,original=proto.getContext;
        // Simulate the phone also refusing new 2D surfaces. A lasting
        // outage tests whether the next turn works with the fallback.
        proto.getContext=function(type,...options){
          if(type==='2d'&&!this.isConnected)return null;
          return original.call(this,type,...options);
        };
        if(mode==='landing')setTimeout(()=>{proto.getContext=original;},600);
        if(mode==='landing'){
          const draw=D3X.frame;
          D3X.frame=function(){
            const result=draw.call(this);
            if(this.ready&&this.renderer?.getContext()!==gl&&this._matchOn&&this.dice.length===6){
              window.facesOnHandoff=G.pool.filter(d=>getComputedStyle(d.el._d3.slot).visibility==='visible').length;
              D3X.frame=draw;
            }
            return result;
          };
        }
        ext.loseContext();
        for(const el of document.querySelectorAll('#matchCloth,#tokOImg canvas')){
          el.width=el.width;
          el.dispatchEvent(new Event('contextlost'));
        }
      };
      if(mode==='flight'){
        const watch=()=>D3X.dice.some(d=>d.roll?.t0!=null)?interruptTable():requestAnimationFrame(watch);
        watch();
      }
    },{mode,faces});
    await p.locator('#btnRoll').tap();
    if(mode==='landing'){
      await choosing();
      await p.evaluate(()=>interruptTable());
    }
    await p.waitForFunction(()=>D3X._lostAt!=null&&!D3X.ready);
    await choosing();
    await p.waitForFunction(()=>{
      const table=document.getElementById('matchPlate'),face=document.querySelector('#tokOImg img.npc-avatar-art');
      return table.naturalWidth>0&&getComputedStyle(table).visibility==='visible'&&face?.naturalWidth>0;
    });
    assert.deepEqual(await state(),faces.map((v,i)=>[i,v,false]));
    await shot('fallback');
    for(const lane of [2,4]){
      const xy=await p.evaluate(i=>{
        const el=G.pool[i].el,box=el.getBoundingClientRect();
        return [box.x+box.width/2,box.y+box.height/2];
      },lane);
      await p.touchscreen.tap(...xy);
      await p.waitForTimeout(230);
    }
    const picked=faces.map((v,i)=>[i,v,v===1]);
    await p.waitForFunction(()=>G.turnPts===200&&_playerCanAct('bank'));
    assert.deepEqual(await state(),picked);
    if(mode==='landing'){
      await p.waitForFunction(()=>D3X.ready&&D3X._tbl?.parent===D3X.scene&&
        D3X.dice.filter(d=>d.match&&d.obj.visible&&d.phys).length===6);
      assert.equal(await p.evaluate(()=>window.facesOnHandoff),6,'Keep faces visible for the first new frame');
      await p.waitForFunction(()=>G.pool.every(d=>d.el._d3.slot.style.visibility==='hidden'));
      await p.waitForTimeout(350);
      await shot('recovered');
      await p.reload({waitUntil:'domcontentloaded'});
      await play();await choosing();
      assert.deepEqual(await state(),picked,'Selections and lane positions must survive a reload');
      assert.equal(await p.evaluate(()=>G.turnPts),200);
    }else{
      await p.waitForFunction(()=>D3X.fail&&!D3X.ready);
      assert(await p.evaluate(()=>G.pool.every(d=>!d.el._d3._d3xOwned&&
        d.el._d3.phase!=='roll'&&d.el._d3.faces.every(f=>f.el.style.backgroundImage.includes('bone_')))));
    }
    // End the rival turn with a definite bust. Force a playable second throw.
    await p.evaluate(()=>{
      const draw=_enchRollM,rival=[2,2,3,3,4,6],next=[4,2,5,6,1,2];
      _enchRollM=(...args)=>(_activeTurn(G)?.actor==='p'?next:rival).shift()||draw(...args);
    });
    await p.locator('#btnBank').tap();
    await idle();
    assert.equal(await p.evaluate(()=>G.pPts),200);
    await p.locator('#btnRoll').tap();
    await choosing();
    assert.deepEqual((await state()).map(d=>d[1]),[4,2,5,6,1,2]);
    assert.deepEqual(errors,[]);
    console.log(mode,'both 1s scored, banked 200, rival played and second roll is active');
  }finally{await ctx.close()}
}
(async()=>{
  const browser=web?await webkit.launch({headless:true}):await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--disable-audio-output']});
  try{for(const mode of ['landing','flight'])await exercise(browser,mode);}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
