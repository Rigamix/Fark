'use strict';
// Interrupt the player-facing purchase feedback before the next rendered frame.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
const web=!!process.env.WEBKIT;
(async()=>{
  const b=web?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  const p=await b.newPage({viewport:{width:375,height:724},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
  const wait=n=>p.waitForTimeout(n),run=(fn,v)=>p.evaluate(fn,v),tap=async(s,t=450)=>{await p.locator(s).tap();await wait(t)};
  const peek=()=>run(()=>({gold:S.run.gold,dice:S.run.dice,stock:S.run.diceStock,marks:S.run.dieEnch,
    roll:S.run._shopRoll,offers:_shopOfferMats()}));
  const open=async()=>{
    await p.waitForSelector('#ptNav [title=shop]');await wait(680);
    await tap('#ptNav [title=shop]',1200);
  };
  async function closeAt(s){
    const saved=await run(s=>{
      const el=document.querySelector(s);
      if(!el||el.disabled)throw Error('Purchase locked '+s);
      el.click();el.click();
      const r=JSON.parse(localStorage.getItem(FK_SAVE_KEY)).run;
      return {gold:r.gold,dice:r.dice,stock:r.diceStock,marks:r.dieEnch,roll:r._shopRoll};
    },s);
    const {offers,...current}=await peek();
    assert.deepEqual(saved,current);
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForSelector('#hsBtnBottom');await wait(860);
    await tap('#hsBtnBottom');await open();
    const now=await peek();assert.deepEqual(now,{...saved,offers});
    return now;
  }
  try{
    await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof S!=='undefined'&&!!S);
    await wait(650);
    await run(()=>{
      S.run=_freshRun();S.settings.music=S.settings.ambience=S.settings.sfx=false;
      const r=S.run;r.tier=6;r.starter='amber';r.gold=5000;r.dice[5]='amber';
      r.fcards=[{id:'transmute',tier:1}];r._p12CardsConverted=true;
      r.dieEnch=[{t:'tithe',face:5},null,null,null,null,null];
      _ensureNight();
      r._shopRoll={version:1,tier:r.tier,order:['iron','flint','silver','brass'],sold:{}};
      save();showScreen('gauntlet');
    });
    await open();
    const start=await peek(),next=await run(()=>_nextCounter(S.run._shopRoll));
    await tap('#stChange');
    const label=await p.locator('#stChange').textContent();
    assert.match(label,new RegExp((next.inscribe||next.price)+'g'));
    assert.deepEqual(await peek(),start);
    const fresh=await closeAt('#stChange');
    assert.equal(fresh.gold,start.gold-150);
    assert.deepEqual(fresh.roll,next.next);
    assert(fresh.offers.includes(next.mat));
    assert.equal(await p.locator('#stChange').count(),0);
    console.log('Restock survived reload',label);
    await tap('.stStand[data-mat="'+next.mat+'"]',800);
    await tap('#stTradeRow .stTSlot[data-i="1"]');
    const purchased=await closeAt('#stDieBuy');
    assert.equal(purchased.gold,fresh.gold-next.price);
    assert.equal(purchased.stock[next.mat],fresh.stock[next.mat]-1);
    assert.equal(purchased.dice[1],next.mat);
    assert.deepEqual(purchased.marks[1],next.next.special?.mark||null);
    assert.equal(purchased.roll.special,undefined);
    console.log('Purchased die, stamp and price restored once');
    const tab=await p.locator('.stTabLbl.R').boundingBox();
    await p.touchscreen.tap(tab.x+tab.width/2,tab.y+tab.height/2);await wait(740);
    await tap('.stEnch[data-enchant="fog"]');
    await tap('.stPickDie[data-i="0"]');
    assert.match(await p.locator('#stEnchBuy').innerText(),/swap/i);
    const face=Number((await p.locator('#stEnchPickHint').textContent()).match(/marked ([15]) /)[1]);
    const expected=purchased.gold-450;
    assert.equal(await p.locator('#stEnchPickPrice .shop-balance').getAttribute('aria-label'),
      purchased.gold+' gold, '+expected+' left after purchase');
    const marked=await closeAt('#stEnchBuy');
    assert.equal(marked.gold,expected);
    assert.deepEqual(marked.dice,purchased.dice);
    assert.deepEqual(marked.marks,[{t:'fog',face},...purchased.marks.slice(1)]);
    assert.deepEqual(errors,[]);console.log('Swap kept the new enchant and charged once');
    // A same-material die offers just its mark. The full ticket still applies
    // if we switch the target to a different die. Check both wallet states.
    const setup=async gold=>{
      await run(gold=>{
        const r=S.run;r.tier=6;r.gold=gold;r.dice[2]='amber';r.dieEnch[2]=null;
        r.diceStock=_initDiceStock('amber');
        r._shopRoll={version:1,tier:r.tier,order:['amber','iron','silver','lead'],sold:{},
          special:{mat:'amber',mark:{t:'quicksilver'},keeper:true}};
        save();_gbShop(false);
      },gold);
      await wait(650);
      const price=p.locator('.stStand[data-mat="amber"]+.stPrice');
      assert.equal(await price.textContent(),'375');
      assert.match(await price.getAttribute('aria-label'),/Enchant your Amber for 375 gold/);
      assert(await p.locator('.stStand[data-mat="amber"]>svg').isVisible());
      for(const side of ['R','L']){
        const bounds=await p.locator('.stTabLbl.'+side).boundingBox();
        await p.touchscreen.tap(bounds.x+bounds.width/2,bounds.y+bounds.height/2);await wait(570);
      }
      assert.equal(await price.textContent(),'375');
      assert(!await price.evaluate(n=>n.classList.contains('dim')));
      if(process.env.SCREEN_DIR)await p.screenshot({path:process.env.SCREEN_DIR+'/keeper-shelf-'+gold+'.png'});
      await tap('.stStand[data-mat="amber"]',780);
    };
    await setup(1000);
    assert.equal(await p.locator('#stFocusPanel .shop-balance').getAttribute('aria-label'),'1000 gold, 625 left after purchase');
    assert.match(await p.locator('#stTradeRow .cap').textContent(),/buy for 700g/i);
    if(process.env.SCREEN_DIR)await p.screenshot({path:process.env.SCREEN_DIR+'/keeper-both.png'});
    assert.match(await p.locator('#stTradeRow .cap').innerText(),/enchant amber for 375g/i);
    await tap('#stTradeRow .stTSlot[data-i="2"]');
    assert.match(await p.locator('#stDieBuy').innerText(),/enchant.*375/i);
    assert.equal(await p.locator('#stFocusPanel .shop-balance').getAttribute('aria-label'),'1000 gold, 625 left after purchase');
    if(process.env.SCREEN_DIR)await p.screenshot({path:process.env.SCREEN_DIR+'/keeper-trade.png'});
    // The 375g tag should never charge 700g on release.
    const beforeDrag=await peek();
    const center=async s=>{const rect=await p.locator(s).boundingBox();return [rect.x+rect.width/2,rect.y+rect.height/2]};
    await p.mouse.move(...await center('.stStand.zoom'));await p.mouse.down();
    await p.mouse.move(...await center('#stTradeRow .stTSlot[data-i="4"]'),{steps:7});
    await p.mouse.up();await wait(390);
    assert.deepEqual(await peek(),beforeDrag);
    assert.equal(await p.locator('#stTradeRow .stTSlot[data-i="4"]').getAttribute('aria-pressed'),'true');
    assert.match(await p.locator('#stDieBuy').innerText(),/buy.*700/i);
    assert.equal(await p.locator('#stFocusPanel .shop-balance').getAttribute('aria-label'),'1000 gold, 300 left after purchase');
    await tap('#stDieActions button:first-child',700);
    await setup(380);
    assert(await p.locator('#stTradeRow .stTSlot[data-i="4"]').isDisabled());
    await tap('#stTradeRow .stTSlot[data-i="2"]');
    if(process.env.SCREEN_DIR)await p.screenshot({path:process.env.SCREEN_DIR+'/keeper-upgrade.png'});
    const stamp=await closeAt('#stDieBuy');
    assert.equal(stamp.stock.amber,1);assert.equal(stamp.gold,5);
    assert.deepEqual(stamp.marks[2],{t:'quicksilver'});assert(!stamp.roll.special);
    // Force the same last unsold material in both previews. Even if a
    // second copy is affordable, the counter shows the existing die's offer.
    for(const rich of [false,true]){
      const quote=await run(rich=>{
        const r=S.run;
        r._shopRoll={version:1,tier:r.tier,order:['iron','flint','silver','lead'],sold:{}};
        r.diceStock={iron:1,flint:1,silver:1,lead:1,starstone:1};
        r.dice[4]='starstone';r.dieEnch[4]=null;
        const x=_nextCounter(r._shopRoll);
        r.gold=150+(rich?x.price+50:x.inscribe);
        _gbShop(false);
        return {price:x.inscribe,mat:x.mat,mark:_enchDef(x.next.special.mark.t).name};
      },rich);
      assert.equal(quote.mat,'starstone');assert(quote.price>0);
      await wait(600);await tap('#stChange');
      assert.equal(await p.locator('#stChange small').textContent(),quote.mark+' on Starstone · '+quote.price+'g');
      assert(await p.locator('#stChange small').evaluate(e=>e.scrollWidth<=e.parentElement.clientWidth-12));
      await tap('#stChange',640);
      assert.equal(await p.locator('.stStand[data-mat="starstone"]+.stPrice').textContent(),String(quote.price));
    }
    assert.deepEqual(errors,[]);console.log('Matching die got only its stamp. Gold and stock restored once.');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
