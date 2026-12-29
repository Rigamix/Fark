'use strict';
const assert=require('node:assert/strict');
// Exercise real touch, score and save boundaries. Force only the player's
// opening dice during this fixture. All following matches use the caller's RNG.
async function earnDeal(p,onStep=async()=>{}){
  await p.waitForSelector('#barRoom .bar-seat');
  for(let i=0;i<3;i++){
    await p.waitForTimeout(550);
    await onStep('seats'+i);
    await p.evaluate(()=>{
      window.beforeBarRoll=_enchRollM;
      _enchRollM=(...args)=>_activeTurn(G)?.actor==='p'?1:window.beforeBarRoll(...args);
    });
    const boss=i===2;
    await p.locator(boss?'#barStart':'#barRoom .bar-seat:not(:disabled)').first().tap();
    await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
    const info=await p.evaluate(()=>({
      boss:!!G._isBoss,cap:G.turnCap,guest:G.rung.name,
      hero:G.matchDice,rival:G.matchOppDice,labels:[G.pCards,G.oCards,G.pF,G.oF].flat().length,
      marks:[...G._enchArr,...G._oEnchArr].filter(Boolean).length,
      rule:G.houseRule.id,extra:!!(G._sealRule||G._tell),bar:G.rung._bar
    }));
    assert.equal(info.boss,boss);assert.equal(info.cap,boss?4:3);
    assert(info.bar&&!info.extra&&!info.labels&&!info.marks,JSON.stringify(info));
    assert.deepEqual(info.hero,Array(6).fill('bone'));assert.deepEqual(info.rival,info.hero);
    assert.equal(info.rule,'classic');
    await onStep('start'+i);
    await p.locator('#btnRoll').tap();
    await p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'));
    await onStep('roll'+i);
    for(let k=0;k<6;k++){
      const point=await p.evaluate(j=>{
        const d=G.pool[j];if(d.sel)return null;
        const b=d.el.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2];
      },k);
      if(point){await p.touchscreen.tap(...point);await p.waitForTimeout(65)}
    }
    await p.waitForFunction(()=>_bankQuote().wouldWin&&_playerCanAct('bank'));
    await onStep('bank'+i);
    await p.locator('#btnBank').tap();
    await p.waitForFunction(()=>!G&&!S.pendingMatch&&_currentScreen==='gauntlet');
    if(!boss)assert.equal(await p.evaluate(()=>S.run.bar.won.length),i+1);
    await p.evaluate(()=>{_enchRollM=window.beforeBarRoll;delete window.beforeBarRoll;});
  }
  await p.waitForSelector('#nrDice .nrdie');
  assert.deepEqual(await p.evaluate(()=>[S.run.tier,!!S.run.bar,S.run._famFirstDraft,S.run.coins,!!S.run.night,S.learnedAtBar]),[0,false,true,3,false,true]);
}
module.exports={earnDeal};
