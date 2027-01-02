'use strict';
// Run against a local game or the deployed Pages build. All mutable state is
// in a separate, muted browser context. The pocket is played by touch.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const mute = require('./mute-test-page.cjs');
const findRoute = require('./heist-path.cjs');
const url = process.argv[2] || 'http://127.0.0.1:8080/fark_proto.html';
const offline = process.env.HEIST_OFFLINE === '1';

async function install(p) {
  // The worker verifies the bytes of the complete pack. The page stays
  // muted and cannot play or request audio from the network.
  await p.context().route('**/assets/Audio/**', route =>
    route.request().serviceWorker() ? route.continue() : route.fallback());
  p.on('console',m=>{if(m.text().includes('Offline download:'))console.error(m.text());});
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.locator('#fkOffline').tap();
  // An install reloads the title once before it offers "Ready offline".
  await p.locator('#fkOffline').filter({hasText:/Ready offline|Retry download|Storage full/}).waitFor({timeout:150000});
  assert(await p.evaluate(()=>FarkOffline.local),'offline installation failed');
  await p.context().setOffline(true);
  const r=await p.reload({waitUntil:'domcontentloaded'});
  assert(r.fromServiceWorker() && !await p.evaluate(()=>navigator.onLine),'game did not open offline');
  console.log('Installed the complete pack, disconnected and restarted the game');
}

async function exercise(p) {
  const shot = name => process.env.SCREEN_DIR && p.screenshot({path:path.join(process.env.SCREEN_DIR,name+'.png')});
  const tap = selector => p.locator(selector).tap();
  const wait = ms => p.waitForTimeout(ms);
  const slot = '#famRowP .fcv[data-cid="royal_heist"]';
  const play = '#cardActions .cft-play';
  const board = '#heistPocket canvas';
  const touch = await p.context().newCDPSession(p);
  const finger = (type, point) => touch.send('Input.dispatchTouchEvent',{
    type,touchPoints:point ? [{...point,id:1,radiusX:15,radiusY:17}] : []
  });
  const load = async () => {
    const page=await p.goto(url,{waitUntil:'domcontentloaded'});
    if(offline)assert(page.fromServiceWorker());
    await p.waitForFunction(()=>typeof resumeMatch==='function' && typeof FarkHeist!=='undefined');
    await p.waitForSelector('#hsBtnBottom');
  };
  const ready = phase => p.waitForFunction(want=>G?.phase===want && _playerCanAct('roll'),phase);
  const state = () => p.evaluate(()=>{
    const disk = JSON.parse(localStorage.getItem(FK_SAVE_KEY));
    const hand = list => list?.map(c=>[c.id,c.tier,c.charges??null]);
    return {
      player:hand(G.pF),rival:hand(G.oF),run:hand(S.run.fcards),
      saved:hand(disk.run.fcards),boundary:hand(disk.pendingMatch.famState.pF),
      other:hand(disk.pendingMatch.famState.oF),
      live:hand(disk.pendingMatch.hand?.data?.pF),foe:hand(disk.pendingMatch.hand?.data?.oF),
      heist:disk.pendingMatch.heist,slot:S.run.trophyAt,
      table:{pool:G.pool.map(d=>[d.lane,d.val,!!d.sel,!!d.committed]),points:G.turnPts,
        phase:G.phase,roll:G.turnRollCount,score:[G.pPts,G.oPts],gold:S.run.gold,coins:S.run.coins,
        draws:G._random.streams.playerDice?.draws||0}
    };
  });
  async function begin({width=390,height=844,quiet=false,roll=false,boss=false}={}) {
    await p.setViewportSize({width,height});
    await load();
    await p.evaluate(({quiet,boss})=>{
      _getS();S.pendingMatch=null;
      const r=S.run=_freshRun();
      r._p12CardsConverted=true;r.starter='amber';r.gold=700;r.coins=2;
      r.fcards=['steady_hand','royal_heist','slow_cook'].map(id=>({id,tier:1}));
      r.trophyAt=2;r.dice=Array(6).fill('bone');r.dieEnch=Array(6).fill(null);
      S.settings.reducedMotion=quiet;S.settings.music=false;
      _randomSeed=()=>107735;
      if(boss){
        r.inGauntlet=true;r.points=2;r.bossHands={grog:0};r.bossSpecials={grog:[]};
        launchBossMatch();
      }else{
        r.tier=1;_ensureNight();r.night.handicapSeat=1;r.night.sealTell='last_call';
        save();showScreen('gauntlet');launchSeat(0);
      }
    },{quiet,boss});
    await ready('idle');
    await p.evaluate(()=>{
      G.oCards=['old_roads'];G._npcRevealed={};
      const item=(id,tier,broken=false)=>({id,tier,charges:0,state:{},broken});
      G.oF=[item('steady_hand',3),item('encore',1),item('double_or_nothing',2),item('bloom',3)];
      famRenderRow();saveMatchState();
    });
    await wait(440);
    if(roll){
      await tap('#btnRoll');
      await p.waitForFunction(()=>G.phase==='choosing'&&_playerCanAct('die'));
      await wait(360);
      const pt=await p.evaluate(()=>{
        const keep=_legalKeeps(G.pool,'p').find(k=>k.sel.length===1);
        if(!keep)throw Error('Seed needs a single scoring die');
        const r=_effectBounds(keep.sel[0].el);
        return [r.left+r.width/2,r.top+r.height/2];
      });
      await p.touchscreen.tap(...pt);
      await p.waitForFunction(()=>G.pool.some(d=>d.sel));
      await wait(240);
    }
    await p.evaluate(()=>{
      _revealOpponentCard('steady_hand');
      _revealOpponentCard('bloom');
      if(_heistTarget())throw Error('Owned, hidden or unusable card eligible');
      _revealOpponentCard('encore');
      if(_heistTarget()?.id!=='encore')throw Error('Wrong visible target');
      _revealOpponentCard('double_or_nothing');
      if(_heistTarget()?.id!=='double_or_nothing')throw Error('Wrong tier');
    });
    await wait(220);
  }
  async function inPocket() {
    await p.waitForSelector(board);
    await wait(245);
    const [rect, viewport] = [await p.locator(board).boundingBox(),p.viewportSize()];
    assert(rect.x>=-1&&rect.y>=-1&&rect.x+rect.width<=viewport.width+1&&rect.y+rect.height<=viewport.height+1,JSON.stringify(rect));
    assert(rect.width*68/360>=(viewport.height>viewport.width?55:37),'thumb target');
    assert.equal(await p.locator('#heistPocket button').count(),0);
    assert.deepEqual(await p.evaluate(()=>{
      const before=G.turnRollCount;
      handleRoll();handleBank();openMatchMenu();famUse(1,'p');
      return [_playerCanAct('roll'),_famCanPlay(1),G.turnRollCount===before,!!document.querySelector('#matchMenuPanel.on'),document.querySelectorAll('#heistPocket').length];
    }),[false,false,true,false,1]);
  }
  async function enter(cancel=false) {
    await tap(slot);
    await wait(400);
    assert.match(await p.locator('#cardFocusTip').innerText(),/Double or Nothing/i);
    assert.match(await p.locator('#cardFocusTip').innerText(),/caught/i);
    if(cancel){
      await shot('focus');
      await tap('#cardActions .cft-back');await wait(190);
      assert.equal((await state()).heist,undefined);
      await tap(slot);await wait(340);
    }
    await tap(play);
    await inPocket();
  }
  const resume = async () => {
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForSelector('#hsBtnBottom');
    await p.evaluate(()=>{_getS();resumeMatch();});
  };
  const geometry = async () => {
    const rect=await p.locator(board).boundingBox();
    const route=findRoute(await p.evaluate(()=>window._transDie.pocket));
    const points=[route[0]];
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i];
      const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/12);
      for(let j=1;j<=n;j++)points.push({x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n});
    }
    const at=q=>({x:rect.x+rect.width*q.x/360,y:rect.y+rect.height*(q.y+48)/564+11});
    return {points,at};
  };
  async function partial() {
    const {points,at}=await geometry();
    const index=Math.floor(points.length*.36);
    await finger('touchStart',at(points[0]));
    for(const step of points.slice(1,index+1))await finger('touchMove',at(step));
    await finger('touchEnd');await wait(90);
    const saved=(await state()).heist;
    assert(Math.abs(saved.position.y-points[index].y)<1.5 && Math.abs(saved.position.x-points[index].x)<1.5,'paused card position');
    await finger('touchStart',at(saved.position));await finger('touchCancel');
    await shot('paused');
    await resume();await inPocket();
    const reloaded=await state();
    assert.deepEqual(reloaded.heist,saved,'reload changed the pocket, card, tier or position');
    await shot('resumed');
    return {remaining:points.slice(index+1),paused:saved.position};
  }
  async function steal(from) {
    const {points,at}=await geometry();
    await finger('touchStart',at(from?.paused||points[0]));
    for(const q of from?.remaining||points.slice(1))await finger('touchMove',at(q));
    await finger('touchEnd');
    await p.waitForSelector('#heistPocket[data-result="stolen"]',{timeout:1400});
  }
  async function caught() {
    const {points,at}=await geometry();
    await finger('touchStart',at(points[0]));
    await finger('touchMove',at({x:points[0].x,y:6}));
    await finger('touchEnd');
    await p.waitForSelector('#heistPocket[data-result="caught"]',{timeout:1400});
  }
  function settled(s,initial,win) {
    assert.equal(s.heist,undefined);
    assert.deepEqual(s.table,initial.table,'the turn changed');
    const player=initial.player.slice();
    player.splice(1,1,...(win?[['double_or_nothing',2,2]]:[]));
    const rival=initial.rival.filter(([id])=>!win||id!=='double_or_nothing');
    assert.deepEqual(s.player,player);
    assert.deepEqual(s.rival,rival);
    assert.deepEqual(s.boundary,player);
    assert.deepEqual(s.other,rival);
    if(s.table.phase==='choosing'){
      assert.deepEqual(s.live,player);assert.deepEqual(s.foe,rival);
    }
    assert.deepEqual(s.run,player.map(([id,t])=>[id,t,null]));
    assert.deepEqual(s.saved,s.run);
    assert.equal(s.slot,initial.slot-(win?0:1));
  }

  await begin({boss:true});
  const opening=await state();
  await enter(true);
  assert.deepEqual((await state()).player,opening.player);
  await shot('before-roll');
  const from=await partial();
  await steal(from);
  settled(await state(),opening,true);
  await wait(315);await shot('stolen');
  await resume();await ready('idle');
  settled(await state(),opening,true);
  await wait(525);await shot('stolen-hand');
  console.log('Before rolling: cancel, lower grip, pause, touch cancellation, same pocket on reload, win, reload during win');

  await begin({roll:true,width:320,height:568});
  const choosing=await state();
  await enter();await shot('small');
  await caught();
  settled(await state(),choosing,false);
  await wait(280);await shot('caught');
  await resume();await ready('choosing');
  settled(await state(),choosing,false);
  await wait(370);await shot('caught-hand');
  assert.equal(await p.locator(slot).count(),0);
  console.log('After a keep selection: caught on a fast swipe, card lost, rival unchanged, selection restored on reload');
  if(process.env.HEIST_SHORT)return;

  await begin({roll:true,width:393,height:852,quiet:true});
  const quiet=await state();
  await enter();
  const rest=await partial();
  assert.deepEqual((await state()).table,quiet.table);
  await steal(rest);
  await p.waitForFunction(()=>!window._transDie && _playerCanAct('die'));
  settled(await state(),quiet,true);
  assert.equal(await p.locator('#famRowP .fcv[data-cid="double_or_nothing"]').count(),1);
  await tap('#famRowP .fcv[data-cid="double_or_nothing"]');await wait(420);
  await tap(play);
  assert.equal(await p.evaluate(()=>!!famInst('double_or_nothing').state.armed),true);
  console.log('After a roll: resume with the same selected dice, reduced motion, usable stolen charge');
  await begin({width:844,height:390});
  const side=await state();
  await p.evaluate(()=>famUse(1,'p'));
  await inPocket();await shot('landscape');
  await p.setViewportSize({width:390,height:844});await wait(290);
  await inPocket();await shot('turned');
  await caught();await p.waitForFunction(()=>!window._transDie&&_playerCanAct('roll'));
  settled(await state(),side,false);
  assert.equal(await p.locator('#heistPocket').count(),0);
  console.log('Rotate during attempt: pocket fits, caught, return to same turn');

  await begin();
  const original=await state();
  if(!offline){
    await p.route('**/assets/fark/heist/lining.webp',r=>r.abort(),{times:1});
    const failure=p.waitForEvent('console',{predicate:m=>m.text().includes('Heist unavailable')});
    await p.evaluate(()=>famUse(1,'p'));
    await failure;await ready('idle');
    assert.deepEqual(await state(),original,'artwork failure spent an attempt');
    assert.equal(await p.locator('#heistPocket').count(),0);
    console.log('Missing artwork: back at table, no charge or other change');
  }
  await enter();
  const position=(await state()).heist.position;
  await p.keyboard.press('ArrowUp');
  await p.waitForFunction(y=>S.pendingMatch.heist?.position.y===y-5,position.y);
  for(let i=0;i<10;i++)await p.keyboard.press('ArrowDown');
  await p.waitForSelector('#heistPocket[data-result="caught"]',{timeout:1400});
  await shot('keyboard');
  await ready('idle');
  settled(await state(),original,false);
  await tap('#btnRoll');await ready('choosing');
  console.log('Keyboard controls: caught on the way down, same turn continues with a roll');
}

(async()=>{
  const browser = await chromium.launch({headless:true,args:['--mute-audio','--disable-audio-output',
    process.env.NO_GL?'--disable-webgl':'--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
      serviceWorkers:offline?'allow':'block'});
    await mute(page);
    page.setDefaultTimeout(24000);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    page.on('console',m=>{if(/Hand save skipped|Glass animation unavailable|Match sequence/.test(m.text()))errors.push(m.text());});
    try {
      if(offline)await install(page);
      await exercise(page);
    }
    catch(err) {
      if(process.env.SCREEN_DIR)await page.screenshot({path:path.join(process.env.SCREEN_DIR,'failure.png')}).catch(()=>{});
      console.log('At failure',await page.evaluate(()=>[document.querySelector('#heistMessage')?.textContent, G?.phase,
        !!window._transDie,S?.pendingMatch?.heist?.id,!!S?.pendingMatch?.hand,G?.pF?.map(c=>c.id)]).catch(()=>null),errors);
      throw err;
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
