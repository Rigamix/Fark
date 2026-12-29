'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
const web=!!process.env.WEBKIT;
(async()=>{
 const b=web?await webkit.launch({headless:true}):await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,
   args:[process.env.NO_GL?'--disable-webgl':'--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--disable-audio-output']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await require('./mute-test-page.cjs')(p);
  const wait=ms=>p.waitForTimeout(ms),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(18000);
  const shot=async name=>{if(process.env.SCREEN_DIR)await p.screenshot({path:path.join(process.env.SCREEN_DIR,(web?'wk-':'')+name+'.png')})};
  const open=async()=>{
   await p.goto(url,{waitUntil:'domcontentloaded'});
   await p.waitForSelector('#hsBtnBottom');await wait(800);
  };
  async function match(bar,width,height,faces){
   await p.setViewportSize({width,height});
   await open();
   await p.evaluate(bar=>{
    if(bar){startNewRun();showScreen('gauntlet');return;}
    _getS();S.pendingMatch=null;
    const r=S.run=_freshRun();r.tier=1;r._p12CardsConverted=true;r.gold=650;r.starter='amber';
    r.fcards=[{id:'steady_hand',tier:2}];r.dice=Array(6).fill('bone');r.dieEnch=Array(6).fill(null);
    _ensureNight();
    r.night.handicapSeat=1;r.night.sealTell='last_call';
    r.night.roster[1]._art='Twill';
    _randomSeed=()=>107735;
    save();showScreen('gauntlet');
   },bar);
   await wait(980);
   if(bar)await p.locator('.bar-seat').first().tap();else await p.evaluate(()=>launchSeat(1));
   await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
   await p.evaluate(faces=>{
    const draw=_enchRollM;
    _enchRollM=(...a)=>faces.shift()||draw(...a);
   },faces||[4,2,1,3,1,2,4,5,2,3,2]);
  }

  const tapDie=async i=>{
   const center=await p.evaluate(i=>{
    const r=_effectBounds(G.pool[i].el);
    return [r.left+r.width/2,r.top+r.height/2];
   },i);
   await p.touchscreen.tap(...center);
   await wait(180);
  };
  const ready=async()=>{
   await p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'));
   await wait(300);
  };
  for(const [bar,w,h] of [[false,320,480],[true,320,568],[false,390,844]]){
   await match(bar,w,h);
   const id=(bar?'bar':'rule')+'-'+h;
   await wait(150);
   await p.evaluate(()=>{
    DLG.say("There now. Everyone loses a hand now and then, dear. Sit a while, have something warm.");
   });
   await wait(470);
   await p.evaluate(()=>{
    const box=document.getElementById('dlgBox'),scroll=document.getElementById('dlgScroll');
    const start=DLG.hideTimer,text=scroll.innerText;
    const audit=window.audit={phases:{},seen:0,broken:false,crowded:false};
    const tick=()=>{
     if(audit.stop)return;
     const s=getComputedStyle(box);
     audit.seen++;
     audit.phases[G.phase]=true;
     if(start!==DLG.hideTimer||!DLG.active||text!==scroll.innerText||s.visibility==='hidden'||+s.opacity<.9)audit.broken=true;
     const hint=document.getElementById('statusBot');
     if(hint.textContent&&hint.getBoundingClientRect().top<scroll.getBoundingClientRect().bottom-1)audit.crowded=true;
     requestAnimationFrame(tick);
    };
    tick();
   });
   await p.locator('#btnRoll').tap();
   await wait(260);await shot(id+'-roll');
   await ready();await shot(id+'-after');
   if(bar)assert.match(await p.locator('#statusBot').innerText(),/Tap a 1/i);
   await tapDie(2);
   const watched=await p.evaluate(()=>{window.audit.stop=true;return window.audit;});
   assert(watched.seen>3&&watched.phases.rolling&&watched.phases.choosing,JSON.stringify(watched));
   assert(!watched.broken&&!watched.crowded,id+' '+JSON.stringify(watched));
   if(!bar){
    await p.locator('#famRowP [data-cid="steady_hand"]').tap();
    await p.locator('#cardActions .cft-back').tap();
    await wait(220);
    assert.equal(await p.evaluate(()=>DLG.active),false,'a dismissed line cannot resume');
   }
   console.log(id,'continuous speech across the throw and scoring preview');
  }
  await p.setViewportSize({width:390,height:844});
  {
  await open();
  await p.evaluate(()=>{
    _getS();S.pendingMatch=null;
    const r=S.run=_freshRun();r.gold=1000;r._p12CardsConverted=true;r.starter='silver';
    r.fcards=[{id:'steady_hand',tier:2}];r.dice=['bone','bone','bone','bone','bone','silver'];
    r.dieEnch=Array(6).fill(null);
    _ensureNight();
    r.night.handicapSeat=1;r.night.sealTell='last_call';
    for(const pat of r.night.roster){
      pat.dice=['lucky','bone','bone','bone','bone','flint'];pat.dieEnch=Array(6).fill(null);delete pat._visit?.prizeMark;
    }
    save();showScreen('gauntlet');
  });
  await wait(970);
  await p.locator('#ptCards .place:first-child .ptcard').tap();
  await wait(750);
  const tap=async s=>{await p.locator(s).tap();await wait(100)};
  const toggle=()=>tap('#ptPanelSheet .kit-toggle');

   const seen=[];
   async function check(index){
    const check=await p.evaluate(()=>{
     const kit=document.querySelector('#ptPanelSheet'),editing=kit.classList.contains('kit-open');
     const pins=[...kit.querySelectorAll('#ptvDiePrizes>span')];
     const die=kit.querySelector('#ptvDice>.d3chip:last-child');
     const r=kit.getBoundingClientRect(),d=die.getBoundingClientRect(),s=pins[0]?.getBoundingClientRect();
     const own=kit.querySelector('.kit-row');
     const a=kit.querySelector('.kit-toggle').getBoundingClientRect(),b=kit.querySelector('#ptBtnSit').getBoundingClientRect();
     return {offset:(a.top+a.bottom-b.top-b.bottom)/2,editing,own:!!own,dx:s&&s.x+s.width/2-d.x-d.width/2,dy:s&&(s.y+s.height/2-r.top)/r.height,
      count:pins.length,eligible:die.dataset.prize==='true',ownPrizes:own?.querySelectorAll('[data-prize],.prize-mark,#ptvDiePrizes').length||0};
    });
    assert.equal(check.editing,index%2===1);
    assert(Math.abs(check.offset)<4,JSON.stringify(check));
    assert.equal(check.own,check.editing);
    assert.equal(check.ownPrizes,0);
    assert.equal(check.count,1);
    assert(check.eligible&&Math.abs(check.dx)<1&&Math.abs(check.dy-(check.editing?.5075:.6726))<.002,JSON.stringify(check));
    seen.push(check);
   }
   for(let i=0;i<25;i++){
    if(i)await toggle();
    if(i===3){
     await p.locator('#ptPanelSheet .kit-row [data-slot="5"]').press('ArrowLeft');
     await wait(330);
     assert.equal(await p.evaluate(()=>S.run.dice.indexOf('silver')),4);
    }
    if(i===10){await p.setViewportSize({width:320,height:568});await wait(450);}
    await check(i);
    if([0,3,11,24].includes(i))await shot('seat-'+i);
   }
   await p.evaluate(()=>{_ptClosePanel();S.run._prizeTier=S.run.tier;});
   await wait(550);
   await p.locator('#ptCards .place:first-child .ptcard').tap();await wait(650);await toggle();
   assert.equal(await p.locator('#ptvDiePrizes>span,#ptvDice [data-prize],.kit-row [data-prize]').count(),0);
   await p.evaluate(()=>{
    _ptClosePanel();delete S.run._prizeTier;
    for(const pat of S.run.night.roster)pat.dice=['amber','bone','amber','iron','silver','flint'];
   });
   await wait(550);
   await p.locator('#ptCards .place:first-child .ptcard').tap();await wait(650);
   for(let i=0;i<3;i++){
    if(i)await toggle();
    const flags=await p.evaluate(()=>[...document.querySelectorAll('#ptvDiePrizes>span')].map(pin=>{
     const n=+pin.style.gridColumnStart,chip=document.querySelector('#ptvDice').children[n-1];
     const a=pin.getBoundingClientRect(),b=chip.getBoundingClientRect();
     return [n,chip.dataset.prize,Math.abs((a.left+a.right-b.left-b.right)/2)<1];
    }));
    assert.deepEqual(flags,[[1,'true',true],[4,'true',true],[6,'true',true]]);
    assert.equal(await p.locator('.kit-row [data-prize],.kit-row .prize-mark').count(),0);
    if(i===1)await shot('multi-prizes');
   }
   console.log('Prize stayed on the opposing slot for',seen.length,'layouts, drag reorder, resize and seat refresh');
  }
  await p.setViewportSize({width:390,height:844});
  {
   async function bundles(still){
    await open();
    await p.evaluate(still=>{
     _getS();S.pendingMatch=null;const r=S.run=_freshRun();
     delete r.bar;r.fcards=[];r._earnedDeal=true;r._famFirstDraft=true;
     S.settings.reducedMotion=still;save();famRunDraftShow();
    },still);
    await p.waitForSelector('#nrDice .nr-gift',{state:'attached'});
   }
   await bundles(false);
   await wait(430);
   const gifts=()=>p.locator('#nrDice .nr-gift').evaluateAll(cards=>cards.map(card=>{
    const s=getComputedStyle(card),r=card.getBoundingClientRect();
    return {opacity:+s.opacity,y:r.top,turn:s.rotate,hidden:s.visibility==='hidden'};
   }));
   assert((await gifts()).every(t=>t.opacity===0),'cards wait for dice');
   await wait(3450);
   const before=await gifts();assert.equal(before.length,3);
   await shot('hover');
   await wait(1300);const mid=await gifts();
   await wait(1350);const after=await gifts();await shot('hover-2');
   for(const [i,a] of before.entries()){
    const ys=[a.y,mid[i].y,after[i].y];
    assert(a.opacity===1&&a.turn!==after[i].turn&&Math.max(...ys)-Math.min(...ys)>.8,JSON.stringify(ys));
    assert(Math.max(...ys)-Math.min(...ys)<12,JSON.stringify(ys));
   }
   await p.locator('.nrdie').first().tap();await wait(380);assert((await gifts()).every(c=>c.hidden));
   await p.locator('#nrBackBtn').tap();await wait(320);assert((await gifts()).every(c=>!c.hidden));
   await bundles(true);await wait(770);
   const fixed=await gifts();await wait(660);assert.deepEqual(await gifts(),fixed);
   console.log('Three drifting bundles, delayed reveal, focus/back and reduced motion passed');
  }
  // Keep a scoring hand intact while playing a different card on each of
  // the other lanes. Only the opening hand and deal are arranged here.
  {
   await p.setViewportSize({width:390,height:844});
   await open();
   await p.evaluate(()=>{
    _getS();S.pendingMatch=null;
    const r=S.run=_freshRun();delete r.bar;r._p12CardsConverted=true;r.starter='silver';
    r.dice=['bone','bone','bone','bone','flint','silver'];r.dieEnch=Array(6).fill(null);
    r.fcards=['steady_hand','transmute','preserve'].map(id=>({id,tier:2}));
    r.cards[0]='alchemists_chisel';r.inGauntlet=true;r.points=2;
    _randomSeed=()=>107735;launchBossMatch();
   });
   await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
   await p.evaluate(()=>{
    const faces=[1,5,1,5,3,4],draw=_enchRollM;
    _enchRollM=(...args)=>faces.shift()||draw(...args);
   });
   await wait(780);await p.locator('#btnRoll').tap();await ready();
   const data=()=>p.evaluate(()=>({
    faces:G.pool.map(d=>d.val),
    keep:G.pool.filter(d=>d.sel&&!d.committed).map(d=>d.lane),
    gold:G.pool.filter(d=>d.el.classList.contains('selected')).map(d=>d.lane),
    total:G.turnPts,
    uses:G.pF.map(c=>c.charges).concat(G.activeCardState.usedCards.alchemists_chisel),
    draws:G._random.streams.playerDice.draws
   }));
   const held=async(keep,total)=>{
    const s=await data();
    assert.deepEqual(s.keep,keep,JSON.stringify(s));assert.deepEqual(s.gold,keep);
    assert.equal(s.total,total,JSON.stringify(s));
   };
   const card=async id=>{
    await p.locator('#famRowP .fcv[data-cid="'+id+'"]').tap();
    if(id!=='transmute')await p.locator('#cardActions .cft-play').tap();
    await p.waitForSelector('.fp-guides[data-card="'+id+'"]');await wait(280);
   };
   const cancel=async()=>{await p.locator('.fp-pair-bar [aria-label^=Cancel]').tap();await wait(230);};
   const purple=()=>p.locator('.fp-ink g[data-aim="picked"]').evaluateAll(gs=>gs.map(g=>+g.dataset.lane));
   const clean=async()=>assert.equal(await p.locator('.fp-guides,.fp-pair-bar,.fp-active,[data-card-aim],.fp-hand,.fk-die').count(),0);
   const point=async(lane,required)=>{
    const state=await p.evaluate(lane=>{
     const hands=[...document.querySelectorAll('.fp-hand')],hand=hands[0];
     if(!hand)return {n:0};
     const r=hand.getBoundingClientRect(),die=_effectBounds(G.pool[lane].el);
     const labels=[...document.querySelectorAll('.selTag,#keptTotal,#turnExtra,.fcv-drag')];
     const covered=labels.filter(n=>{
      if(getComputedStyle(n).visibility==='hidden')return false;
      const b=n.getBoundingClientRect();
      return b.height&&b.width&&r.right>b.left&&r.left<b.right&&r.bottom>b.top&&r.top<b.bottom;
     }).map(n=>n.id||n.className);
     return {n:hands.length,for:+hand.dataset.for,dx:Math.abs(r.left+r.width*.5-die.left-die.width/2),
      gap:r.top-die.bottom,covered,transparent:getComputedStyle(hand).pointerEvents==='none'};
    },lane);
    if(required)assert.equal(state.n,1);
    if(state.n)assert(state.n===1&&state.for===lane&&state.dx<1&&state.gap>0&&!state.covered.length&&state.transparent,JSON.stringify(state));
   };
   const select=[0,1,2];
   for(const i of select)await tapDie(i);
   const before=await data();await held(select,250);await shot('three-gold');
   await card('steady_hand');assert.deepEqual(await purple(),[]);
   assert.deepEqual(await data(),before);
   assert.equal(await p.locator('.fp-hand').count(),0);
   await shot('pick-reroll');await cancel();await clean();
   assert.deepEqual(await data(),before);
   await card('transmute');await tapDie(4);
   assert.deepEqual(await purple(),[4]);
   assert.deepEqual(await data(),before);
   assert.equal(await p.locator('.selTag:visible').count(),3);
   assert.match(await p.locator('#keptZone .turn-tally').innerText(),/250/);
   await shot('three-gold-one-target');
   await wait(790);await shot('point-at-target');await point(4,true);
   await cancel();await clean();assert.deepEqual(await data(),before);
   await card('transmute');await tapDie(0);
   assert.deepEqual(await purple(),[0]);
   assert.equal(await p.locator('.fp-seat[data-lane="2"]').isDisabled(),true);
   assert.deepEqual(await data(),before);
   await wait(350);await shot('point-at-gold');await point(0,false);
   await p.keyboard.press('Escape');await clean();assert.deepEqual(await data(),before);
   await card('steady_hand');await tapDie(4);await ready();await clean();
   const changed=await data();
   assert.notEqual(changed.faces[4],before.faces[4]);
   assert.equal(changed.uses[0],before.uses[0]-1);
   assert.equal(changed.draws,before.draws+1);
   assert.deepEqual({...changed,draws:before.draws,uses:before.uses,faces:changed.faces.map((v,i)=>i===4?before.faces[i]:v)},before);
   await shot('rerolled-one');
   await tapDie(3);const four=[0,1,2,3];await held(four,300);
   await card('preserve');
   assert.equal(await p.locator('.fp-seat').count(),4);
   await tapDie(4);await held(four,300);
   assert(await p.locator('.fp-guides').isVisible());
   await tapDie(1);await clean();
   assert.equal(await p.evaluate(()=>G._famPreserve.lane),1);
   await held(four,300);
   await card('alchemists_chisel');await tapDie(5);
   await shot('whetstone');await cancel();await clean();
   assert.equal((await data()).uses.at(-1),before.uses.at(-1));
   await card('alchemists_chisel');await tapDie(5);await tapDie(4);await clean();
   await held(four,300);assert.equal((await data()).uses.at(-1),before.uses.at(-1)-1);
   assert.equal(await p.evaluate(()=>G.matchDice[4]),'silver');
   await card('transmute');await tapDie(5);
   await p.setViewportSize({width:375,height:812});await wait(300);
   await clean();await held(four,300);
   assert.equal((await data()).uses[1],before.uses[1]);
   await card('steady_hand');await tapDie(5);await ready();await clean();await held(four,300);
   await shot('four-gold');
   const done=await data();
   assert.equal(done.uses[0],before.uses[0]-2);
   assert.notEqual(done.faces[5],before.faces[5]);
   assert.equal(done.draws,before.draws+2);
   const a=done.faces[4]===done.faces[5]?0:4;
   await card('transmute');await tapDie(a);await tapDie(5);await ready();await clean();
   const landed=await data();
   assert.equal(landed.faces[5],landed.faces[a]);
   assert.equal(landed.uses[1],before.uses[1]-1);
   const kept=four.filter(l=>l!==a||done.faces[l]===landed.faces[l]);
   assert.deepEqual(landed.keep,kept);assert.deepEqual(landed.gold,kept);
   await p.locator('#btnRoll').tap();
   await p.waitForFunction(()=>G.kept.length>0);
   assert.deepEqual(await p.evaluate(()=>G.kept[0].dice.map(d=>d.lane)),kept);
   console.log('Gold keeps, violet picks, cancellation, invalid taps, Whetstone, Steady Hand, Transmute and committed lanes OK');
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
