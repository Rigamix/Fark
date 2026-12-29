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
    assert.match(label,new RegExp(next.price+'g'));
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
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
