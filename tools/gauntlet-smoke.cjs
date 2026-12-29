'use strict';
// A traversal test, not a balance simulation. The player rolls a fixture of
// legal 1s. Never replace the score, match result, price, reward or table number.
// node tools/gauntlet-smoke.cjs http://127.0.0.1:8080/fark_proto.html
// Set RULES to a comma-separated list. Use an isolated browser, never a player's save.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
const web=!!process.env.WEBKIT;
async function play(browser,rule){
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
      serviceWorkers:'block',reducedMotion:'reduce'});
  await require('./mute-test-page.cjs')(p);
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(17500);
  const wait=n=>p.waitForTimeout(n),run=(fn,v)=>p.evaluate(fn,v);
  const tap=async (sel,n=230)=>{
    const el=typeof sel==='string'?p.locator(sel).first():sel;
    await el.tap();await wait(n);
  };
  const room=async()=>{await p.waitForFunction(()=>!G&&_currentScreen==='gauntlet'&&
      document.querySelector('#ptCards .ptcard')&&document.querySelector('#ptFgL')?.naturalWidth>0);
    await wait(650);
  };
  try{
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof S!=='undefined'&&!!S&&!!document.querySelector('#hsBtnBottom'));
    await wait(780);
    const rules=await run(()=>{
      // Prior victory unlocks house choices.
      S.totalWins=1;S.settings.music=S.settings.ambience=S.settings.sfx=false;
      S.settings.fastRival=true;save();
      _randomSeed=()=>107735;
      const natural=_enchRollM;
      window._enchRollM=(mat,ench)=>{
        if(_activeTurn(G)?.actor!=='p')return natural(mat,ench);
        const faces=_enchFaces(mat,ench);
        if(!faces.includes(1))return faces.includes(5)?5:faces[0];
        return 1;
      };
      return HOUSE_RULES.map(h=>h.id);
    });
    assert(rules.includes(rule),rule);
    await tap('#hsBtnBottom');await require('./bar-play.cjs').earnDeal(p);
    await p.waitForSelector('#nrHouse .next');await wait(950);
    const forward=rules.indexOf(rule)<=rules.length/2;
    const steps=forward?rules.indexOf(rule):rules.length-rules.indexOf(rule);
    for(let j=0;j<steps;j++)await tap('#nrHouse '+(forward?'.next':'.prev'),180);
    assert.equal(await run(()=>_houseRule(S).id),rule);
    const i=await run(()=>Math.max(0,_starterOffer.findIndex(m=>m==='amber')));
    await tap(p.locator('#nrDice .nrdie').nth(i),760);await tap('#nrTakeBtn');
    await room();
    const open=await run(()=>({id:_houseRule(S).id,starter:S.run.starter,sets:new Set(S.run.dice).size,
        marks:new Set((S.run.dieEnch||[]).map(x=>x?.t).filter(Boolean)).size,limit:_handLimit()}));
    assert.equal(open.id,rule);assert.equal(open.limit,rule==='deep'?4:3);
    if(rule==='bone')assert.equal(open.sets,1);
    if(rule==='collector')assert.equal(open.sets,6);
    if(rule==='enchanted')assert.equal(open.marks,6);
    console.log(rule,open);
    let played=0;
    for(let tier=0;tier<8;tier++){
      const goal=await run(tier=>TIERS[tier].pointsNeeded,tier);
      while(true){
        const before=await run(()=>({points:S.run.points,tier:S.run.tier,gold:S.run.gold,
          seat:_ptSeats.findIndex(s=>!s.gone&&!s.sealed),house:_houseRule(S).id}));
        assert.equal(before.tier,tier);assert.equal(before.house,rule);
        const boss=before.points>=goal;
        if(boss){
          await tap('#ptBossName');await tap('.bp-go');
        }else{
          assert(before.seat>=0,JSON.stringify(before));
          const patron=p.locator('#ptCards .ptcard').nth(before.seat);
          await patron.evaluate(e=>e.scrollIntoView({inline:'center',block:'nearest',behavior:'instant'}));
          await wait(290);await tap(patron,510);await tap('#ptBtnSit');
        }
        await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
        const check=await run(()=>({id:G.houseRule.id,cap:G.turnCap,boss:!!G._isBoss,
          hero:G.matchDice,rival:G.matchOppDice,hot:_hotReward(),name:G.rung.name}));
        assert.equal(check.id,rule);assert.equal(check.cap,(boss?10:8)-(rule==='closing'?3:0));
        assert.equal(check.hot,rule==='generous'?600:300);
        assert.equal(check.boss,boss);
        if(rule==='bone')assert([...check.hero,...check.rival].every(m=>m==='bone'));
        let bank=null;
        for(let roll=0;roll<6;roll++){
          await tap('#btnRoll');
          await p.waitForFunction(()=>G?._endMatchFired||G?.phase==='choosing'&&_playerCanAct('die'));
          if(await run(()=>G._endMatchFired))break;
          const targets=await run(()=>{
            const dice=G.pool.filter(d=>!d.committed&&!d._shattered);
            const pick=_legalKeeps(dice,'p',0,effectiveCards(),G.pool)[0];
            if(!pick)throw new Error('No scoring dice');
            return pick.sel.filter(d=>!d.sel).map(d=>d.lane);
          });
          for(const lane of targets){
            const point=await run(l=>{
              const d=G.pool.find(d=>d.lane===l);
              if(d.sel)return;
              const b=d.el.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2];
            },lane);
            if(point){await p.touchscreen.tap(...point);await wait(45)}
          }
          await wait(105);
          const q=await run(()=>_bankQuote());
          if(roll===0&&!tier&&boss)assert(q.blocked);
          if(q.wouldWin){bank=q.bankTotal;await tap('#btnBank');break;}
          assert(await run(()=>G.turnPts>0));
        }
        await p.waitForFunction(()=>G?._endMatchFired,null,{timeout:22000});
        const result=await run(()=>({points:G.pPts,target:G.target,gold:S.run.gold,purse:G.rung.gold,
           due:S.run._lastWinGold,match:S.run._matchesThisRun}));
        assert(result.points>=result.target);
        if(bank!=null)assert.equal(result.points,bank);
        played++;
        if(boss&&rule==='spend')assert.equal(result.gold,result.due);
        if(boss&&tier===7){
          await tap('#btnContinue',600);
          await p.waitForSelector('#gbBarred .go-btns button');
          assert.equal(await run(()=>S.totalWins),2);
          assert.equal(await run(()=>S.run._matchesThisRun),played);
          assert(await run(()=>S.run._n8Paid&&!S.pendingMatch&&!S.run._unclaimed));
          break;
        }
        if(boss)await tap('[data-pick=purse]');
        await tap('.reward-gold');await tap('.rewards .trade-choices button:last-child');
        await room();
        assert.equal(await run(()=>!!S.run._unclaimed||!!S.pendingMatch),false);
        assert.deepEqual(errors,[]);
        if(boss)break;
        assert((await run(()=>S.run.points))>before.points);
      }
      console.log(rule,tier+1,'matches',played);
    }
    assert.deepEqual(errors,[]);
  }catch(e){
    console.error(rule,await run(()=>({screen:_currentScreen,tier:S.run.tier,won:S.totalWins,points:S.run.points,
      p:G?.phase,pool:G?.pool?.map(d=>[d.mat,d.val,d.sel,d.committed]),turn:G?.turnPts,view:document.body.innerText.slice(-460)})));
    if(process.env.SCREEN_DIR)await p.screenshot({path:require('node:path').join(process.env.SCREEN_DIR,'stuck-'+rule+'.png')});
    throw e;
  }finally{await p.close()}
}
(async()=>{
  const b=web?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{
    for(const rule of (process.env.RULES||'classic').split(','))await play(b,rule);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
