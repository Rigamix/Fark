'use strict';
// Check the two views against one another and test a rematch through the live router.
// Run with Playwright, in an empty browser context. No contact with the tester's save.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
      serviceWorkers:'block',reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(16000);
    const wait=t=>p.waitForTimeout(t);
    const tap=async selector=>{await p.locator(selector).tap();await wait(480)};
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof _bossScene==='function'&&typeof _getS==='function');
    await wait(850);
    await p.evaluate(()=>{
      _getS();S.settings.music=false;S.settings.ambience=false;S.pendingMatch=null;
      S.run=_freshRun();_ensureNight();showScreen('gauntlet');
    });
    await wait(1000);
    const freeze=await p.addStyleTag({content:'*{transition:none!important;animation:none!important}'});
    // A new painting may change materials and motifs only. Check the decoded
    // cutouts, rather than WebP encodings that can vary with compression.
    await p.evaluate(async()=>{
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
      async function alpha(src){
        const img=new Image();img.src=src;await img.decode();
        canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
        ctx.drawImage(img,0,0);
        return ctx.getImageData(0,0,canvas.width,canvas.height).data;
      }
      const template=await alpha('assets/fark/alehouse.webp');
      let first;
      for(const t of TIERS){
        const file=_bossScene(t).frame,data=await alpha(file);
        const trayEnd=canvas.width*980*4;
        for(let i=3;i<data.length;i+=4){
          if(i<trayEnd&&data[i]!==template[i])throw Error(file+' differs from the original portrait or tray at '+(i>>2));
          if(first&&data[i]!==first[i])throw Error(file+' changed shape at '+(i>>2));
        }
        first??=data;
      }
    });
    for(const [width,height] of [[390,844],[320,480],[430,932]]){
      await p.setViewportSize({width,height});await wait(200);
      const seen=new Set();
      for(let i=0;i<8;i++){
        await p.evaluate(i=>{S.run=_freshRun();S.run.tier=i;_ensureNight()},i);
        for(const [step,pose] of ['idle','curious','ready'].entries()){
          const name=await p.evaluate(async step=>{
            const r=S.run,t=TIERS[r.tier];
            r.points=[0,Math.ceil(t.pointsNeeded/2),t.pointsNeeded][step];
            _gbRenderRoom(t);
            await Promise.all(['#ptFgL','#ptBgL'].map(sel=>document.querySelector(sel).decode()));
            await document.fonts.ready;
            return t.boss.name;
          },step);
          const fg=p.locator('#ptFgL'),art=await fg.getAttribute('src');
          assert.equal(await fg.getAttribute('data-boss'),name);
          assert.equal(await fg.getAttribute('data-pose'),pose);
          assert(art.endsWith('_'+pose+'_opt.webp'));seen.add(art);
          const save=view=>process.env.SCREEN_DIR&&p.screenshot({
            path:require('node:path').join(process.env.SCREEN_DIR,[height,name,step,view].join('-')+'.png')});
          await save('room');
          await p.evaluate(async ()=>{
            openBossPeek();
            await Promise.all([...document.querySelectorAll('#bossPeekContent img')].filter(img=>img.src).map(img=>img.decode()));
          });
          assert.equal(await p.locator('.bp-portrait img:last-child').getAttribute('src'),art);
          assert.equal(await p.locator('.bp-frame img:first-child').getAttribute('src'),'assets/fark/frames/'+name.toLowerCase()+'.webp');
          assert.equal(await p.locator('#ptBossName .bs').textContent(),await p.locator('#bossPeekContent .bs').textContent());
          assert.equal(await p.locator('.bp-go').count(),step===2?1:0);
          await save('detail');
          await p.evaluate(()=>closeBossPeek());
        }
      }
      assert.equal(seen.size,24);
      console.log(width,height,seen.size,'paintings loaded in both views');
    }
    await freeze.evaluate(el=>el.remove());
    await wait(440);
    assert.equal(await p.locator('.bp-portrait').count(),0);
    await p.evaluate(()=>{S.run.coins=2;S.run.fcards=[{id:'steady_hand',tier:1}];save()});
    for(const hearts of [1,0]){
      await tap('#ptBossName');await tap('.bp-go');
      await p.waitForFunction(()=>G?._isBoss&&G.phase==='idle'&&_playerCanAct('roll'));
      await p.evaluate(()=>{G.pPts=11300;G.oPts=12050;G._endReason='cap';endMatch(false)});
      const tally=p.locator(hearts?'.lo-tally':'#gbBarred .go-heading p');
      await tally.waitFor();
      const expected=await p.evaluate(()=>'You '+(11300).toLocaleString()+' – '+(12050).toLocaleString()+' Ambrose');
      assert.equal(await tally.textContent(),expected);
      assert.equal(await p.evaluate(()=>S.run.coins),hearts);
      if(hearts){
        await tap('#loNext');
        assert.equal(await p.locator('#ptFgL').getAttribute('data-pose'),'ready');
        assert.equal(await p.locator('#ptBossName .bs').textContent(),'Rematch ready');
      }
    }
    assert.deepEqual(errors,[]);
    console.log('Rematch and final defeat passed.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
