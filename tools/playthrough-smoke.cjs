// Play the opening tables in an isolated mobile browser. No pre-existing saves.
// node tools/playthrough-smoke.cjs http://127.0.0.1:8080/fark_proto.html
// Set TAKE_TROPHY=1 to take the boss card instead of the purse, SCREEN_DIR to save snapshots.
// Use Playwright as in reward-smoke.cjs. The intro is skipped via reduced motion.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  p.setDefaultTimeout(18000);
  const wait=t=>p.waitForTimeout(t),tap=async (sel,t=350)=>{await (typeof sel==='string'?p.locator(sel):sel).tap();await wait(t)};
  const shot=id=>process.env.SCREEN_DIR&&p.screenshot({path:require('node:path').join(process.env.SCREEN_DIR,'play-'+id+'.png')});
  const hand=()=>p.evaluate(()=>({gold:S.run.gold,turn:G.turnNum,points:G.turnPts,rng:G._random.streams.playerDice,
    dice:G.pool.map(d=>[d.lane,d.mat,d.val,!!d.sel,!!d.committed])}));
  const choosing=()=>p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'));
  const room=async()=>{
    await p.waitForFunction(()=>_currentScreen==='gauntlet'&&document.getElementById('ptBossName'));
    await wait(1300);
    await p.waitForFunction(()=>document.querySelector('#ptFgL')?.naturalWidth>0);
    const scene=await p.evaluate(()=>{
      const img=document.querySelector('#ptFgL'),r=S.run;
      return [img.dataset.boss,img.dataset.pose,r.tier,r.points];
    });
    const [boss,pose,tier,points]=scene;
    assert.equal(boss,tier===0?'GROG':'MABEL');
    assert.equal(pose,['idle','curious','ready'][points]);
    console.log('room',await p.evaluate(()=>[S.run.tier,S.run.gold,S.run.points,S.run.fcards.map(c=>c.id)]));
  };
  // A straight with a Hot Dice follow-up, a triple followed by the rival's turn,
  // and a single 1 under Last Call followed by five 1s. These are regression
  // fixtures for turn transitions, never a sample for measuring game balance.
  const straight=42392,rival=107735,lastCall=21095;
  async function play(seed){
    const boss=seed===lastCall;
    // Only pin the game's own match seed. All scores, actions, rewards and saves come from actual play.
    await p.evaluate(seed=>{_randomSeed=()=>seed},seed);
    if(boss){await tap('#ptBossName');await tap('.bp-go')}
    else{
      const i=await p.evaluate(()=>_ptSeats.findIndex(s=>!s.gone&&!s.sealed));
      assert(i>=0);
      await tap(p.locator('#ptCards .ptcard').nth(i),600);
      await tap('#ptBtnSit');
    }
    await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
    await wait(940);
    console.log('match',await p.evaluate(()=>[G.target,G._tell?.id,G.oF.map(c=>c.id),G.rung?.dice,G._random.seed]));
    assert.equal(await p.evaluate(()=>G._random.seed),seed);
    for(let roll=0;roll<2;roll++){
      await tap('#btnRoll');
      await choosing();
      const keep=await p.evaluate(short=>{
        if(short)return [G.pool.find(d=>d.val===1).lane];
        const best=_legalKeeps(G.pool.filter(d=>!d.committed&&!d._shattered),'p')[0];
        return best.sel.map(d=>d.lane);
      },boss&&roll===0);
      for(const lane of keep){
        const pt=await p.evaluate(lane=>{
          const d=G.pool.find(d=>d.lane===lane);
          if(d.sel)return;
          const b=d.el.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2];
        },lane);
        if(pt){await p.touchscreen.tap(...pt);await wait(96)}
      }
      await wait(250);
      const before=await hand();
      console.log('selected',before.dice.map(d=>d[2]).join(''),before.points);
      assert(before.points>0);
      assert.deepEqual(before.dice.filter(d=>d[3]&&!d[4]).map(d=>d[0]).sort(),keep.sort());
      if(roll===0&&seed===straight){
        await shot('selected');
        await tap('#matchPause');
        await tap('#matchMenuPanel button[onclick^=matchMenuHome]');
        await p.waitForSelector('#hsBtnBottom');
        await p.reload({waitUntil:'domcontentloaded'});
        await wait(1200);
        await tap('#hsBtnBottom');
        await choosing();
        await wait(950);
        assert.deepEqual(await hand(),before);
        console.log('restored');
      }
      const q=await p.evaluate(()=>_bankQuote());
      if(boss&&roll===0){
        assert.equal(q.refused,true);
        console.log('short',q.refused,q.note);
        await tap('#btnBank');await shot('short');assert.deepEqual(await hand(),before);
      }
      if(seed===rival&&roll===0&&!q.wouldWin){
        await tap('#btnBank');
        await p.waitForFunction(turn=>G?.phase==='idle'&&G?.turnNum>turn&&_playerCanAct('roll'),before.turn,{timeout:35000});
        console.log('second turn',await p.evaluate(()=>[G.pPts,G.oPts]));
      }else if(q.wouldWin){
        await tap('#btnBank');
        await p.waitForFunction(()=>G?._endMatchFired);
        await wait(2450);
        return;
      }
    }
    throw Error('No win');
  }
  try{
    await p.goto(url,{waitUntil:'domcontentloaded'});await wait(1400);
    await tap('#hsBtnBottom');
    await p.waitForSelector('#nrDice .nrdie');await wait(1700);
    const offers=await p.locator('#nrDice .nrdie').allTextContents();console.log(offers);
    // These four materials use an unweighted face distribution.
    const i=offers.findIndex(name=>/amber|starstone|vagabond|jade/i.test(name));
    assert(i>=0);
    await tap(p.locator('#nrDice .nrdie').nth(i),820);
    await tap('#nrTakeBtn');
    await room();
    await play(straight);
    await shot('reward');
    const gold=()=>p.evaluate(()=>S.run.gold),payout=await gold();
    await tap('.reward-gold');await tap('.rewards .trade-choices button:last-child');
    await room();
    assert((await gold())>payout);
    assert.equal(await p.evaluate(()=>S.run.points),1);
    await tap('#ptNav [title=shop]',1800);
    await shot('shop');
    const stand=await p.evaluate(()=>[...document.querySelectorAll('.stStand')].find(el=>!el.nextElementSibling.classList.contains('dim'))?.id);
    assert(stand,'At least one die should be affordable after a gold reward');
    const loadout=()=>p.evaluate(()=>[S.run.gold,...S.run.dice]);
    const before=await loadout();
    await tap('#'+stand,1040);
    await tap(p.locator('#stTradeRow .stTSlot:not(.same)').first());
    await shot('shopoffer');
    await tap('#stDieActions button:first-child',900);
    await tap('.stNavBtn[aria-label="Close shop"]');
    await room();
    assert.deepEqual(await loadout(),before,'Leaving a shop preview must preserve the loadout');
    await play(rival);
    await tap('.prize-fan');await tap('.fo-card:first-child');
    await shot('prize');
    await tap('.reward-read .trade-choices button:last-child');
    await room();
    assert.equal(await p.evaluate(()=>S.run.points),2);
    assert.equal(await p.evaluate(()=>S.run.fcards.length),2);
    await play(lastCall);
    await shot('boss');
    const purse=await p.evaluate(()=>({gold:S.run.gold,amount:_spoils.purse,card:_spoils.card}));
    const takeCard=process.env.TAKE_TROPHY==='1';
    await tap(takeCard?'[data-pick=card]':'[data-pick=purse]');
    assert.equal(await p.locator('.rewards .prize-title').textContent(),'Choose a bonus');
    if(takeCard)assert.equal(await p.evaluate(()=>S.run.cards[0]),purse.card);
    else assert.equal(await p.evaluate(()=>S.run.gold),purse.gold+purse.amount);
    await shot(takeCard?'takecard':'purse');
    await tap('.reward-gold');await tap('.rewards .trade-choices button:last-child');
    await room();
    assert.equal(await p.evaluate(()=>S.run.tier),1);
    assert.deepEqual(errors,[]);
    console.log('First boss cleared.');
  }catch(e){
    console.log(await p.evaluate(()=>[_currentScreen,G?.phase,G?.turnNum,G?.turnPts]));
    await shot('stuck');console.error(e);process.exitCode=1;
  }finally{await browser.close()}
})();
