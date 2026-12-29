const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
async function exercise(p,mode){
  const wait=t=>p.waitForTimeout(t),tap=async s=>{await p.locator(s).tap({timeout:6000});await wait(520)};
  const pic=tag=>process.env.SCREEN_DIR&&p.screenshot({path:require('node:path').join(process.env.SCREEN_DIR,tag+'.png')});
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>typeof launchBossMatch==='function'&&typeof S!=='undefined'&&!!S);
  await wait(950);
  await p.evaluate(mode=>{
   _getS();S.run=_freshRun();if(mode==='tall')S.run.houseRule='deep';
   const cards=mode==='pairs'?['honeytrap','preserve','steady_hand']:mode==='tall'?['steady_hand','transmute','honeytrap','sacrifice']:['steady_hand','transmute','sacrifice'];
   S.run.fcards=cards.map(id=>({id,tier:2}));
   S.run._p12CardsConverted=true;S.run.cards[0]=mode==='pairs'?'gamblers_eye':'frozen_die';S.run.inGauntlet=true;S.run.points=2;S.pendingMatch=null;
   S.settings.music=false;
   _randomSeed=()=>107735;launchBossMatch()
  },mode);
  p.setDefaultTimeout(18000);
  await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
  await wait(990);
  await tap('#btnRoll');
  await p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'));
  await wait(520);
  const ready=async()=>{await p.waitForFunction(()=>_playerCanAct('die')&&G.phase==='choosing');await wait(300)};
  const hand=async (id,lane,tier=1)=>{
    await ready();
    await p.evaluate(([id,tier])=>{
      _cancelDieChoice();
      G.pF=[{id,tier,charges:2,state:{}}];
      G.pool.forEach((d,i)=>{d.sel=false;_setDieVal(d,[3,2,3,4,5,1][i])});
      famRenderRow();refreshSelUI();
    },[id,tier]);
    await ready();
    await p.evaluate(lane=>famUse(0,'p',G.pool[lane]),lane);
    await wait(360);
    await pic(id);
  };
  const spent=async(n=1)=>assert.equal(await p.evaluate(()=>G.pF[0].charges),2-n,await p.evaluate(()=>G.pF[0].id));
  const vals=()=>p.evaluate(()=>G.pool.map(d=>d.val));
  await hand('transmute',0);
  await tap('.fp-seat:nth-child(2)');
  await ready();await spent();
  const v=await vals();assert.equal(v[0],v[1]);assert([2,3].includes(v[1]));
  await hand('steady_hand',0);
  await tap('.fk-actions button');await spent(0);
  await p.evaluate(()=>famUse(0,'p',G.pool[0]));await tap('.fk-die');
  await ready();await spent();assert.notEqual((await vals())[0],3);
  await hand('newtons_cradle',1);await tap('.fp-arrow[aria-label="Flick left"]');
  await ready();await spent();assert.deepEqual((await vals()).slice(2),[3,4,5,1]);
  await hand('magnet',2);await ready();await spent();assert.equal((await vals())[1],2);
  await hand('lucky_dip',0);await tap('.fp-seat:nth-child(2)');await ready();await spent();
  assert((await vals()).slice(0,2).includes(5));
  await hand('lucky_dip',0,2);await tap('.fp-seat:nth-child(2)');await ready();await spent();
  assert((await vals()).slice(0,2).includes(1));
  await hand('lucky_dip',0,3);await tap('.fp-seat:nth-child(2)');await ready();await spent();
  const pair=(await vals()).slice(0,2);
  assert(pair.includes(1)&&pair.every(v=>v===1||v===5));
  await hand('counterfeit',0);
  await p.evaluate(()=>{G.pool[1].mat='amber'});
  await tap('.fp-seat:nth-child(2)');await ready();await spent();
  assert.deepEqual(await p.evaluate(()=>[G.pool[0].mat,G.pool[0].val]),['bone',2]);
  await hand('counterfeit',0,2);
  await p.evaluate(()=>{G.pool[1].mat='amber'});
  await tap('.fp-seat:nth-child(2)');await ready();await spent();assert.equal((await vals())[0],2);
  assert.deepEqual(await p.evaluate(()=>{
    const d=G.pool[0],old=d._originalMat,skin=d.el._trueMat;
    _setDieVal(d,4);G.pool[1].mat='bone';return [skin,d.mat===old,d.el._trueMat===old];
  }),['amber',true,true]);
  await hand('counterfeit',0,3);
  const before=await p.evaluate(()=>G._turnBonusPot||0);
  await tap('.fp-seat:nth-child(2)');await ready();await spent();
  assert.equal(await p.evaluate(()=>G._turnBonusPot),before+150);
  await hand('domino',0);await ready();await spent();
  await hand('juggler',0);await tap('.fp-seat:nth-child(2)');await tap('.fp-seat:nth-child(3)');await pic('trio');
  await spent();await tap('.fk-actions button:first-child');assert.deepEqual(await vals(),[3,2,3,4,5,1]);
  await hand('stargazer');await spent();assert(await p.evaluate(()=>G._famPeekVals?.length>0));
  await hand('tar_pit');await tap('.fp-traps button:nth-child(2)');await spent();
  await hand('sleight');assert(await p.locator('.fp-traps button:nth-child(2)').isDisabled());await tap('.fp-traps button:nth-child(3)');await spent();
  await pic('traps');
  await hand('double_or_nothing');await spent();await p.evaluate(()=>{toggleDie(G.pool[5]);toggleDie(G.pool[4])});await wait(450);
  await p.evaluate(()=>{G.turnRollCount=2;refreshSelUI();handleBank()});
  await wait(390);await pic('coin');await tap('.fp-coin');await wait(900);
  assert.equal(await p.locator('.fp-coin').count(),0);
  await p.waitForFunction(()=>G.phase==='opp'&&G.oppDice?.length>=4&&!!document.querySelector('.fp-pin.vacant'));
  await wait(520);await pic('opponent-lanes');
  const lanes=await p.evaluate(()=>G.oppDice.map(d=>d.lane));
  assert(!lanes.includes(1)&&lanes.includes(2));
  await p.waitForFunction(()=>G.phase==='idle'&&_playerCanAct('roll'),undefined,{timeout:50000});
  assert.equal(await p.evaluate(()=>_lmLive().length),0);
}
(async()=>{
  const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{
    const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const errors = [];p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,130))});
    try{await exercise(p,'cross')}catch(err){console.log(await p.evaluate(()=>[G?.phase,G?.pF?.[0]?.id,document.getElementById('gbModalHost')?.innerText]));throw err}
    assert.deepEqual(errors,[]);
    console.log('Card interactions passed');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
