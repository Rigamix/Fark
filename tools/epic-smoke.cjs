// Run with a disposable browser profile. Seed the opening throws and the rare reward
// schedule for reproducibility, then use table controls to play each card.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const url = process.argv[2] || 'http://127.0.0.1:8080/fark_proto.html';

async function exercise(p){
  const wait=t=>p.waitForTimeout(t);
  const tap=async s=>{await p.locator(s).tap({timeout:5500});await wait(510)};
  const pic=tag=>process.env.SCREEN_DIR&&p.screenshot({path:join(process.env.SCREEN_DIR,tag+'.png')});
  const opened=async()=>{
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof launchBossMatch==='function'&&typeof S!=='undefined'&&!!S);
    await wait(920);
  };
  p.setDefaultTimeout(22500);
  async function opening(){
    await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
    await wait(770);
  }
  async function setup(id,mode='normal'){
    await opened();
    await p.evaluate(({id,mode})=>{
      _getS();S.run=_freshRun();
      const run=S.run;
      run.fcards=[{id,tier:1},{id:'steady_hand',tier:1}];
      run._p12CardsConverted=true;run.inGauntlet=true;
      run.gold=183;run.coins=2;run.points=2;
      run.bossHands={grog:0};run.bossSpecials={grog:[]};
      S.pendingMatch=null;
      S.settings.music=false;S.settings.reducedMotion=mode==='quiet';
      _randomSeed=()=>id==='last_chance'?541:107735;
      if(mode==='patron'){
        run.tier=2;run.points=0;_ensureNight();
        const night=run.night;
        const idx=night.roster.findIndex((pat,i)=>i!==night.handicapSeat&&
          FarkRegulars.stake(pat,NIGHT_BUYINS[run.tier],run.gold,false)>0);
        launchSeat(idx);
      }else{
        if(id==='divine_grace'){
          _enchInit();
          run.dieEnch[0]={t:'tithe',face:1};
        }
        launchBossMatch();
      }
    },{id,mode});
    await opening();
    if(id!=='last_chance')assert.equal(await p.locator('#famRowP .glass-pane').count(),1,id+' in hand');
  }
  const locate=id=>'#famRowP .fcv[data-cid="'+id+'"]';
  const roll=async()=>{
    await tap('#btnRoll');
    await p.waitForFunction(()=>G.phase==='choosing'&&_playerCanAct('die'));
    await wait(480);
  };
  const resume=async()=>{
    await p.reload({waitUntil:'domcontentloaded'});
    await wait(920);
    await p.evaluate(()=>{_getS();if(!S.pendingMatch)throw Error('No saved game');resumeMatch()});
    await p.waitForFunction(()=>_currentScreen==='match'&&G&&['idle','choosing'].includes(G.phase)&&_playerCanAct('roll'));
    await wait(540);
  };
  const spent=async id=>{
    const state=await p.evaluate(id=>[S.run.fcards,G.pF,S.pendingMatch?.famState?.pF,S.pendingMatch?.hand?.data?.pF]
      .map(hand=>!!hand?.some(c=>c.id===id)),id);
    assert(!state.some(Boolean),'Card still present in slot, hand or saved match '+id);
    assert.equal(await p.locator(locate(id)).count(),0,id+' visible after use');
  };
  const glass=async(id,quiet=false)=>{
    const host=p.locator('.glass-release');
    await host.waitFor({state:'attached',timeout:10000});
    if(quiet){
      assert.equal(await host.locator(':scope > img').count(),1);
    }else{
      assert.equal(await host.locator(':scope > div').count(),9,id+' shards');
      await wait(370);
      await pic(id+'-release');
    }
  };
  const blocked=async(id,why)=>{
    await tap(locate(id));await pic(id+'-blocked');
    assert.match(await p.locator('#cardFocusTip').innerText(),why);
    assert.equal(await p.locator('.cft-play').count(),0);
    await tap(locate(id));
    assert.equal(await p.locator('#cardFocusTip').count(),0);
    assert.equal(await p.evaluate(id=>famInst(id).charges,id),1);
  };
  const play=async(id,quiet=false)=>{
    await tap(locate(id));await pic(id+'-before');
    await p.locator('#cardActions .cft-play').tap({timeout:3000});
    if(id==='royal_heist'){
      const board=p.locator('#heistPocket canvas');
      await board.waitFor({state:'visible'});
      await wait(225);
      const rect=await board.boundingBox();
      assert.equal(await p.evaluate(()=>S.run.fcards[0].id),id);
      const route=require('./heist-path.cjs')(await p.evaluate(()=>window._transDie.pocket));
      await pic(id+'-pocket');
      for(const [i,point] of route.entries()){
        await p.mouse.move(rect.x+rect.width*point.x/360,rect.y+rect.height*(point.y+40)/564);
        if(!i)await p.mouse.down();
      }
      await p.mouse.up();
      await p.waitForSelector('#heistPocket[data-result="stolen"]');
      await pic(id+'-out');
    }
    await glass(id,quiet);await spent(id);
    await wait(1100);await pic(id+'-after');
    assert.equal(await p.locator('.glass-release').count(),0);
  };
  const choose=async lanes=>{
   for(const lane of lanes){
     const pt=await p.evaluate(l=>{const d=G.pool.find(x=>x.lane===l);const r=_effectBounds(d.el);return [r.left+r.width/2,r.top+r.height/2]},lane);
     await p.touchscreen.tap(...pt);await wait(140);
   }
   await wait(490);
  };

  const reward=async(id,full=false)=>{
   await opened();
   await p.evaluate(({id,full})=>{
     _getS();S.run=_freshRun();S.settings.music=false;S.pendingMatch=null;
     const run=S.run;run._p12CardsConverted=true;run.tier=2;run.points=0;
     run.inGauntlet=true;run.coins=2;run.gold=183;run.rareDeal={tier:2,id};
     // Schedule the epic on a table with an open reward slot.
     run.fcards=(full?['steady_hand','transmute','slow_cook']:['steady_hand']).map(id=>({id,tier:1}));
     _ensureNight();const n=run.night;
     // Keep a clean ordinary slot. A rare deal intentionally defers if the whole row is promised.
     n.roster[0].fcards=[{id:'encore',tier:1}];n.handicapSeat=1;
     _randomSeed=()=>21095;
     launchSeat(0);
   },{id,full});
   await opening();
   await p.evaluate(()=>{G.pPts=G.target-50;G.oTurns=1;G.oPts=0;updHUD();});
   await roll();
   const keep=await p.evaluate(()=>_legalKeeps(G.pool,'p')[0].sel.map(d=>d.lane));
   await choose(keep);
   await tap('#btnBank');await p.waitForSelector('.prize-fan');await wait(660);
   await tap('.prize-fan');
   const idx=await p.evaluate(id=>_famOffer.findIndex(o=>o.id===id&&o.epic),id);assert(idx>=0);
   await pic(id+'-offer');await p.locator('.fo-card').nth(idx).tap();await wait(640);
   assert.equal(await p.locator('.reward-read .take .glass-pane').count(),1);await pic(id+'-take');
   if(full){await tap('.reward-read [data-index="1"]');await pic(id+'-swap')}
   await tap('.reward-read .trade-choices button:last-child');
   await p.waitForFunction(()=>_currentScreen==='gauntlet');await wait(260);
   console.log(id,full?'replacement passed':'open slot passed');
   assert.deepEqual(await p.evaluate(()=>S.run.fcards.map(c=>c.id)),full?['steady_hand',id,'slow_cook']:['steady_hand',id]);
  };
  const epics=['royal_heist','second_sunrise','royal_ransom','last_laugh','divine_grace'];
  await opened();
  assert.deepEqual(await p.evaluate(()=>FAM_CARDS.filter(d=>d.epic).map(d=>d.id).sort()),[...epics].sort());
  if(process.env.EPIC_PART!=='effects'){
    for(const [i,id] of epics.entries())await reward(id,i%2===1);
  }
  if(process.env.EPIC_PART==='offers')return;

  await setup('royal_heist');
  // An owned tier 3 and an unrevealed card must both be ignored.
  await p.evaluate(()=>{
    G.oCards=['old_roads'];
    G.oF=[{id:'steady_hand',tier:3,charges:4,state:{}},{id:'encore',tier:1,charges:1,state:{}},
      {id:'double_or_nothing',tier:2,charges:1,state:{}}];
    famRenderRow();saveMatchState();
  });
  await blocked('royal_heist',/reveal/i);
  await p.evaluate(()=>_revealOpponentCard('steady_hand'));
  assert.equal(await p.evaluate(()=>!!_heistTarget()),false);
  await p.evaluate(()=>_revealOpponentCard('encore'));
  assert.equal(await p.evaluate(()=>_heistTarget().id),'encore');
  await p.evaluate(()=>_revealOpponentCard('double_or_nothing'));
  assert.equal(await p.evaluate(()=>_heistTarget().id),'double_or_nothing');
  await play('royal_heist');
  const heist=async()=>{
    assert.deepEqual(await p.evaluate(()=>[G.pF[0].id,G.pF[0].tier,G.oF.map(c=>c.id),S.run.fcards.map(c=>c.id)]),
      ['double_or_nothing',2,['steady_hand','encore'],['double_or_nothing','steady_hand']]);
  };
  await heist();await resume();await spent('royal_heist');await heist();
  console.log('The Heist passed');

  const brand=()=>p.evaluate(()=>{
    const die=G.pool[0],model=D3X._dieOfChip(die.el),faces=[];
    model?.obj.traverse(o=>{
      const ink=o.material?.userData?.fkBrand;
      if(ink)faces.push([ink.value,!!o.material.emissiveMap]);
    });
    return [die.el._ench?.t||null,faces,S.run.dieEnch[0]?.t];
  });
  for(const [id,why] of [['royal_ransom',/need gold/i],['second_sunrise',/full/i],['divine_grace',/roll all six/i]]){
    await setup(id);
    await p.evaluate(id=>{
      if(id==='royal_ransom')S.run.gold=0;
      if(id==='second_sunrise')S.run.coins=3;
    },id);
    await blocked(id,why);
    await p.evaluate(()=>{S.run.gold=183;S.run.coins=2});
    await roll();
    // Backgrounding before play creates a snapshot of the old cards and dice.
    await p.evaluate(()=>_saveSettledHand());
    assert(await p.evaluate(()=>!!S.pendingMatch.hand));
    await play(id);
    if(id==='divine_grace')assert.deepEqual(await brand(),['tithe',[[1,false]],'tithe']);
    const expected=[id==='royal_ransom'?366:183,id==='second_sunrise'?3:2,id==='divine_grace'?'111111':'243111'];
    const saved=await p.evaluate(()=>{
      const s=JSON.parse(localStorage.getItem(FK_SAVE_KEY));
      return [s.pendingMatch.hand.gold,s.run.coins,s.pendingMatch.hand.data.pool.map(d=>d.val).join('')];
    });
    assert.deepEqual(saved,expected,'Save during '+id);
    await resume();await spent(id);
    assert.deepEqual(await p.evaluate(()=>[S.run.gold,S.run.coins,G.pool.map(d=>d.val).join('')]),expected);
    if(id==='divine_grace'){
      assert.equal(await p.evaluate(()=>G.pool.some(_dieIsIcon)),true);
      assert.equal(await p.evaluate(()=>S.run.dieEnch[0].t),'tithe');
      await choose([0,1,2,3,4,5]);
      assert.equal(await p.evaluate(()=>G.turnPts),8000,'Six natural ones');
      // Grog's current rule requires another roll even after six ones.
      // Play the Hot Dice throw and keep the original 8,000 at risk.
      assert(await p.evaluate(()=>_mendGate().blocked));
      await p.evaluate(()=>{let i=0;_enchRollM=()=>[2,5,3,4,6,2][i++%6]});
      await roll();
      assert.deepEqual(await p.evaluate(()=>[G.turnPts,G._sweepPot,G.turnRollCount,_mendGate().blocked]),[8300,300,2,false]);
      assert.equal(await p.evaluate(()=>S.run.gold),203,'The marked 1 paid once during the sweep');
      await pic('divine_grace-bank');
      await tap('#btnBank');
      await p.waitForFunction(()=>G.pPts>=8300);
      assert.equal(await p.evaluate(()=>G.pPts),8300,'Six ones plus the Hot Dice bonus');
    }
    console.log(id,'blocked, played, consumed and resumed');
  }
  // A forced 1 still carries its inscription. Rerolling before keeping it must not spend it.
  await setup('divine_grace');
  await roll();
  await play('divine_grace');
  await resume();
  assert.deepEqual(await brand(),['tithe',[[1,false]],'tithe']);
  await choose([0]);
  await tap(locate('steady_hand'));
  await tap('#cardActions .cft-play');
  await tap('.fp-seat[data-lane="0"]');
  assert.equal(await p.locator('.fk-die,.fp-choice').count(),0);
  await p.waitForFunction(()=>_playerCanAct('die'));await wait(400);
  // Steady Hand excludes the current face. The one stays marked
  // even though this reroll cannot land on it.
  assert.notEqual(await p.evaluate(()=>G.pool[0].val),1);
  const restored=await brand();
  assert.equal(restored[0],'tithe');assert.equal(restored[1][0][0],1);
  await pic('divine_grace-reroll');
  await setup('royal_ransom','quiet');
  await play('royal_ransom',true);
  assert.equal(await p.evaluate(()=>S.run.gold),366);
  console.log('Reduced motion passed');

  for(const interrupted of [false,true]){
    await setup('last_laugh',interrupted?'normal':'patron');
    const info=()=>p.evaluate(()=>[G.rung.name,S.run.coins,S.run.gold,LO.buyIn,LO.seatIdx??null,G._isBoss,G._sealRule]);
    const before=await info();
    if(!interrupted)assert(before[3]>0,'A paid seat is needed to check the stake');
    await tap(locate('last_laugh'));await pic('last_laugh-before');
    assert.equal(await p.locator('#cardActions .cft-play').count(),0);
    await tap(locate('last_laugh'));
    await p.evaluate(()=>{
      // Enter the last round behind, then settle normally using Bank.
      G.turnCap=1;G.oPts=G.target+600;G.oTurns=1;G.pTurns=0;G.turnNum=1;updHUD();
      window.previousMatch=G;
    });
    await roll();await choose([3,4,5]);
    if(await p.evaluate(()=>_mendGate().blocked)){
      await p.evaluate(()=>{let i=0;_enchRollM=()=>[2,5,3][i++%3]});
      await roll();
    }
    await tap('#btnBank');await glass('last_laugh');
    assert(await p.evaluate(()=>JSON.parse(localStorage.getItem(FK_SAVE_KEY)).pendingMatch?.freeRematch));
    if(interrupted)await resume();
    else{
      await p.waitForFunction(()=>G!==window.previousMatch&&G?.phase==='idle'&&_playerCanAct('roll'));
      await wait(500);
    }
    await spent('last_laugh');
    assert.deepEqual(await info(),before,'Free replay preserves the rival, hearts and purse');
    assert.deepEqual(await p.evaluate(()=>[G.turnNum,G.pPts,G.pTurns,G.oTurns]),[1,0,0,0]);
    await pic('last_laugh-rematch');
    console.log('The Last Laugh passed',interrupted?'after interrupt':'at a paid seat');
  }
  await setup('last_laugh');
  await p.evaluate(()=>{window.leftMatch=G;doFlee()});
  await wait(1700);
  assert(await p.evaluate(()=>S.run.fcards.some(c=>c.id==='last_laugh')&&window.leftMatch._fled&&!S.pendingMatch&&S.run.coins===1));
  console.log('Flee retained the unused card');

  // Last Chance has tiers and recharges in a new match. It is not a glass epic.
  await setup('last_chance');await roll();await choose([0,1,2,3,4]);
  assert.equal(await p.evaluate(()=>G.turnPts),700);
  await roll();
  assert.deepEqual(await p.evaluate(()=>[G.turnPts,G.pool[5].val,G._random.streams.playerDice.draws,
    _activeTurn(G).roll.lastChance,G.pF[0].charges,S.run.fcards[0].id]),[700,1,8,true,0,'last_chance']);
  await pic('last_chance-reroll');
  console.log('Last Chance rerolled once');
}

(async()=>{
  const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--autoplay-policy=no-user-gesture-required']});
  try{
    const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    await require('./mute-test-page.cjs')(p);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='warning'&&/Glass animation|Card paint|Card contact|Hand save skipped/.test(m.text()))errors.push(m.text())});
    await exercise(p);
    assert.deepEqual(errors,[]);
    console.log('Epic cards passed.');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
