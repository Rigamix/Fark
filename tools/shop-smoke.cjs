'use strict';
// A disposable run. Exercise both compact and tall trays without touching a player's save.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
      serviceWorkers:'block',reducedMotion:'reduce'});
    await require('./mute-test-page.cjs')(p);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(15000);
    const wait=t=>p.waitForTimeout(t);
    const tap=async selector=>{await p.locator(selector).tap();await wait(370)};
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof _getS==='function'&&typeof _enchantOffer==='function');
    await wait(850);
    await p.evaluate(()=>{
      _getS();S.settings.music=false;S.settings.ambience=false;S.pendingMatch=null;
      S.run=_freshRun();
      S.run.gold=['ward','tithe','snare','snuff','break','quicksilver'].reduce((gold,t)=>gold+_enchDef(t).price,50);
      _ensureNight();showScreen('gauntlet');
    });
    await wait(1100);
    await tap('#ptNav [title=shop]');
    await wait(670);
    const tab=await p.locator('.stTabLbl.R').boundingBox();
    await p.touchscreen.tap(tab.x+tab.width/2,tab.y+tab.height/2);
    const inspect=name=>tap('.stEnch[aria-label^="Inspect '+name+',"]');
    const back='#stEnchActions button:first-child',done='#stEnchPickCancel';
    const snapshot=()=>p.evaluate(()=>[S.run.gold,S.run.dieEnch]);
    const original=await p.evaluate(()=>{
      const saved=S.run.dice;
      S.run.dice=['starstone','obsidian','vagabond','silver','jade','iron'];
      return saved;
    });
    const start=await snapshot();
    assert.equal(await p.locator('.stEnch').count(),8);
    for(const [width,height] of [[390,844],[320,568],[320,480]]){
      await p.setViewportSize({width,height});await wait(330);
      for(const name of ['Reroll','Break','Trade']){
        await inspect(name);
        await tap('.stPickDie[data-i="5"]');
        if(name==='Trade'){
          assert.match(await p.locator('.stEnchAction').innerText(),/Send your Iron to your rival/);
          if(process.env.SCREEN_DIR)await p.screenshot({path:process.env.SCREEN_DIR+'/'+(process.env.WEBKIT?'wk-':'')+'shop-trade-'+height+'.png'});
        }
        const spaces=await p.evaluate(()=>{
          const box=s=>document.querySelector(s).getBoundingClientRect();
          const labels=Array.from(document.querySelectorAll('#stEnchPickTray .trayLbl'),el=>{
            const range=document.createRange();
            range.selectNodeContents(el);
            return range.getBoundingClientRect();
          });
          if(labels.length!==6)throw Error('Expected six labels in the shop tray');
          return [...labels.slice(1).map((r,i)=>r.left-labels[i].right),
            box('#stEnchPickIcon').top,
            box('#stEnchPickHint').top-box('#stEnchPickSub').bottom,
            box('.stEnchAction').top-box('#stEnchPickHint').bottom,
            box('#stEnchBuy').top-box('#stEnchPickTray .trayLbl').bottom];
        });
        assert(spaces.every(n=>n>=2),[width,height,name,spaces].join(' '));
        await tap(back);
        assert.deepEqual(await snapshot(),start);
      }
    }
    // A return from a purchase used to rebuild eight animating signs. Trying to
    // focus the bottom row could then scroll the whole shop away from the dice.
    await p.setViewportSize({width:390,height:844});
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.evaluate(saved=>{S.run.dice=saved;_gbShop(false)},original);
    const shelf=await p.locator('#stEnchGrid').elementHandle();
    await wait(740);
    const buy=async(name,i,id)=>{
      await inspect(name);
      assert(await p.locator('#stEnchBuy').isDisabled());
      assert.equal(await p.locator('.stPickDie:disabled').count(),0);
      await tap('.stPickDie[data-i="'+i+'"]');
      await tap('#stEnchBuy');
      await p.waitForFunction(()=>document.getElementById('stEnchPickPrice').textContent.startsWith('Die '));
      assert.equal(await p.locator('#famToast.on').count(),0,'A toast obscures the enchanted tray');
      const state=await snapshot();
      assert.equal(state[1][i].t,id);
      assert.equal(await p.locator('.stPickDie:disabled').count(),6);
      if(id==='quicksilver')assert.equal(state[1][i].face,undefined);
      else assert([1,5].includes(state[1][i].face));
      const position=await p.evaluate(()=>{
        const shop=document.getElementById('gbShop');
        const tray=document.getElementById('stEnchPickTray').getBoundingClientRect();
        const dice=Array.from(document.querySelectorAll('#stEnchPickTray .d3chip'));
        return [shop.scrollLeft,shop.scrollTop,Math.round(tray.left+tray.width/2-innerWidth/2),
          dice.filter(node=>{
            const slot=node.getBoundingClientRect();
            return slot.top+slot.height/2>tray.top&&slot.bottom-slot.height/2<tray.bottom&&
              slot.x>=tray.x&&slot.right<=tray.right;
          }).length];
      });
      assert.deepEqual(position,[0,0,0,6]);
      await tap(done);
      assert(await shelf.evaluate(node=>node.isConnected),'Shop shelf was replaced');
    };
    await buy('Ward',0,'ward');
    await inspect('Ward');
    assert.equal(await p.locator('.stEnchReason').innerText(),'One Ward per set');
    await tap(done);
    await buy('Gold',1,'tithe');
    await buy('Snare',2,'snare');
    await buy('Snuff',3,'snuff');
    await buy('Break',4,'break');
    await buy('Reroll',5,'quicksilver');
    assert.equal((await snapshot())[0],50);
    assert.equal(await p.locator('button.stEnch.dim').count(),8);
    await inspect('Gold');
    assert.equal(await p.locator('.stEnchReason').innerText(),'Need 50 more gold');
    assert.equal(await p.locator('#stEnchBuy').count(),0);
    await tap(done);
    const fogCost=await p.evaluate(()=>{const price=_enchDef('fog').price;S.run.gold=price*2;_gbShop(false);return price});
    await inspect('Fog');
    await tap('.stPickDie[data-i="1"]');
    assert.match(await p.locator('.stEnchAction').textContent(),/Fog replaces Gold/);
    assert.match(await p.locator('#stEnchBuy').textContent(),new RegExp('Swap · '+fogCost+'g'));
    await tap(back);
    assert.equal((await snapshot())[0],fogCost*2);
    assert.equal((await snapshot())[1][1].t,'tithe');
    await inspect('Fog');
    await tap('.stPickDie[data-i="1"]');
    await tap('#stEnchBuy');
    await p.waitForFunction(()=>document.getElementById('stEnchPickPrice').textContent.startsWith('Die '));
    assert.equal((await snapshot())[0],fogCost);
    assert.equal((await snapshot())[1][1].t,'fog');
    await tap(done);
    await inspect('Fog');
    assert(await p.locator('.stPickDie[data-i="1"]').isDisabled());
    await tap(back);
    await p.evaluate(()=>{S.run.gold=50;_gbShop(false)});
    const left=await p.locator('.stTabLbl.L').boundingBox();
    await p.touchscreen.tap(left.x+left.width/2,left.y+left.height/2);await wait(550);
    assert.equal(await p.locator('.stPrice.dim').count(),4);
    assert.equal(await p.locator('#stChange').count(),0);
    // Use the same open purchase while the viewport changes. A safe area
    // can change separately, without dispatching another window resize.
    const client=await p.context().newCDPSession(p);
    const shelfState=await p.evaluate(()=>{
      S.run=_freshRun();
      S.run.dice=['lead','jade','silver','amber','obsidian','vagabond'];
      S.run.dieEnch=[{t:'snuff',face:1},{t:'ward',face:5},null,null,null,null];
      S.run.fcards=[{id:'bloom',tier:1}];
      S.run._p12CardsConverted=true;
      S.run.gold=1537;
      S.run._shopRoll={tier:S.run.tier,version:1,order:['starstone','silver','iron','flint'],sold:{}};
      _gbShop(false);
      return [S.run.gold,S.run.dice,S.run.dieEnch];
    });
    await wait(550);
    const star='.stStand[data-mat=starstone]';
    await tap(star);
    await tap('#stTradeRow .stTSlot[data-i="1"]');
    const cap=p.locator('#stTradeRow .cap');
    assert.match(await cap.textContent(),/Lose Ward.*Bloom needs Jade/);
    assert.match(await p.locator('#stFocusPanel .shop-balance').textContent(),/→ 637/);
    for(const [width,height,top,bottom] of [[320,480,20,0],[390,844,47,34],[375,724,47,34],[430,932,59,34],[768,1024,24,20],[390,844,0,0]]){
      await p.setViewportSize({width,height});
      await wait(200);
      await client.send('Emulation.setSafeAreaInsetsOverride',{insets:{top,bottom}});
      await wait(200);
      const layout=await p.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect();
        const a=rect('#stFocusPanel .shop-balance'),b=rect('.stStand.zoom'),c=rect('#stFocusPanel .ffaces');
        const desc=document.querySelector('#stFocusPanel .fdesc');
        const texts=Array.from(document.querySelectorAll('#stTradeRow .trayLbl'),el=>{
          const range=document.createRange();range.selectNodeContents(el);return range.getBoundingClientRect();
        });
        return [Math.abs(b.left+b.right-innerWidth),Math.abs(b.top+b.bottom-a.bottom-c.top),
          b.top-a.bottom,c.top-b.bottom,rect('#stTradeRow .cap').top-rect('#stFocusPanel .fdesc').bottom,
          desc.clientHeight-desc.scrollHeight,Math.min(...texts.slice(1).map((box,j)=>box.left-texts[j].right))];
      });
      assert(layout[0]<3&&layout[1]<6&&layout.slice(2,5).every(v=>v>=3)&&layout[5]>=-1&&layout[6]>=2,[width,height,...layout].join(' '));
    }
    const center=async s=>{const r=await p.locator(s).boundingBox();return [r.x+r.width/2,r.y+r.height/2]};
    await p.mouse.move(...await center(star));await p.mouse.down();
    const other='#stTradeRow .stTSlot[data-i="0"]';
    await p.mouse.move(...await center(other),{steps:7});await p.mouse.up();
    await wait(400);
    assert.equal(await p.locator(other).getAttribute('aria-pressed'),'true');
    assert.match(await cap.textContent(),/Lose Snuff/);
    assert(Math.abs((await center(star))[0]-195)<2);
    await tap('#stDieActions button:first-child');
    assert.deepEqual(await p.evaluate(()=>[S.run.gold,S.run.dice,S.run.dieEnch]),shelfState);
    await tap(star);
    const from=await center(star),to=await center('#stTradeRow .stTSlot[data-i="4"]');
    const move=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y}]});
    for(const end of ['outside','touchEnd']){
      await move('touchStart',...from);
      for(let i=1;i<=8;i++)await move('touchMove',...from.map((n,j)=>n+(to[j]-n)*i/8));
      if(end==='outside')await move('touchMove',from[0],from[1]+50);
      await wait(180);await move('touchEnd');await wait(430);
      if(end==='outside')assert.deepEqual(await p.evaluate(()=>[S.run.gold,S.run.dice,S.run.dieEnch]),shelfState);
    }
    assert.deepEqual(await p.evaluate(()=>[S.run.gold,S.run.dice[4]]),[637,'starstone']);
    await p.waitForSelector("#stTradeRow",{state:"detached"});
    await p.evaluate(()=>{S.run.gold=187;S.run.diceStock.starstone=1;_gbShop(false)});
    await wait(800);
    await tap('#stChange');
    assert.match(await p.locator('#stChange').textContent(),/37g left.*Too little/);
    assert.equal((await snapshot())[0],187);
    assert.equal(await p.locator('#stChange').getAttribute('aria-disabled'),'true');
    await tap('#stChange');
    assert.equal((await snapshot())[0],187);
    await tap(star);
    await tap('#stBackBtn');
    assert.equal(await p.locator('#stChange.confirm').count(),0);
    assert.equal((await snapshot())[0],187);
    const incoming=await p.evaluate(()=>{S.run.gold=3200;_gbShop(false);return _nextCounter(S.run._shopRoll)});
    await wait(800);
    await tap('#stChange');
    assert.match(await p.locator('#stChange').textContent(),new RegExp(incoming.mat+(incoming.inscribe?' · '+incoming.inscribe:' '+incoming.price)+'g','i'));
    assert(await p.locator('#stChange small').evaluate(el=>el.scrollWidth<=el.parentElement.clientWidth));
    await tap('#stChange');
    assert.equal((await snapshot())[0],3050);
    assert(await p.evaluate(mat=>_shopOfferMats().includes(mat),incoming.mat));
    assert.equal(await p.locator('#stChange').count(),0);
    console.log('Die focus, late safe area updates, replacement, cancel and restock passed.');
    await tap('.stNavBtn[aria-label="Close shop"]');
    await p.waitForFunction(()=>_currentScreen==='gauntlet');
    assert.deepEqual(errors,[]);
    console.log('Shop checks passed at three phone sizes. No cost on cancel, six purchases, Ward limit and full set.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
