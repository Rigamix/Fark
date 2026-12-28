// Exercise the bank readout at the actual touch targets. A fixed roll straddles
// the Seal's cutoff. Its Snuff keeps the combined cast + bank path in play.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
async function play(p,scenario){
  const wait=t=>p.waitForTimeout(t),tap=async s=>{await p.locator(s).tap({timeout:6000});await wait(470)};
  const pic=tag=>process.env.SCREEN_DIR&&p.screenshot({path:require('node:path').join(process.env.SCREEN_DIR,tag+'.png')});
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>typeof launchBossMatch==='function'&&typeof S!=='undefined'&&!!S);
  await wait(850);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.evaluate(()=>{
   _getS();S.settings.music=false;S.settings.ambience=false;
   S.run=_freshRun();S.run._p12CardsConverted=true;S.run.inGauntlet=true;S.run.points=2;S.pendingMatch=null;S.run.fcards=[];
   S.run.tier=2;S.run.points=10;_randomSeed=()=>107735;launchBossMatch()
  });
  await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'),null,{timeout:15000});await wait(800);
  await p.evaluate(()=>{
   Object.assign(G,{_tell:null,_sealRule:null,_handicap:null,_sleeve:null,_tabArmedVsPlayer:false,matchDice:Array(6).fill('bone'),pCards:[],oCards:['the_lords_seal'],oPts:0,pPts:0,pF:[],oF:[],_turnScoreBase:0,_turnBonusPot:0,activeSynergies:[],target:7200});
   G._enchArr=[{t:'snuff',face:1},null,null,null,null,null];
   const vals=[1,5,5,5,2,1],orig=window._enchRollM;window._enchRollM=(m,e)=>vals.length?vals.shift():orig(m,e);
  });
  await tap('#btnRoll');await p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'),null,{timeout:15000});await wait(530);
  const die=async i=>{const loc=await p.evaluate(i=>{const r=_effectBounds(G.pool[i].el);return [r.left+r.width/2,r.top+r.height/2]},i);await p.touchscreen.tap(...loc);await wait(290)};
  const get=()=>p.evaluate(()=>{const q=_bankQuote();return [G.turnPts,q.amount,q.status,q.exact,document.getElementById('bankCap').textContent,document.getElementById('turnExtra').textContent,document.getElementById('bankVerb').textContent,_tableRival()]});
  assert.equal(await p.evaluate(()=>G.pool[0].ench?.t),'snuff');
  for(const i of [0,1,2,3])await die(i);
  assert.deepEqual(await get(),[500,0,'stolen',true,'+0','Finnick takes it','BANK','Finnick']);
  assert.equal(await p.locator('#bankGhost').isHidden(),true);
  const light=()=>p.evaluate(()=>[document.getElementById('labVig').dataset.risk,document.querySelector('#btnRoll .btn-inner').dataset.bonus]);
  assert.deepEqual(await light(),['2',undefined]);
  await pic('bank-seal');
  if(scenario==='omen'){
    await p.evaluate(()=>{Object.assign(G,{pPts:6600,_turnScoreBase:6600,oCards:[],_oIllOmen:{tier:1}});refreshSelUI()});
    assert.deepEqual((await get()).slice(0,7),[500,650,'banked',true,'+650','+150 on bank','BANK TO WIN']);
    await die(3);await die(2);
    const res=await get();
    assert.deepEqual(res.slice(0,7),[50,-550,'banked',true,'−550','Ill Omen · Bank 500+','BANK']);
    assert.equal(await p.evaluate(()=>G._oIllOmen?.tier),1);
    await die(2);await die(3);
  }
  if(scenario==='bonus'){
    await die(5);
    assert.deepEqual(await light(),['1',undefined]);
    await pic('bank-last-die');
    assert.deepEqual((await get()).slice(0,7),[600,600,'banked',true,'+600','','BANK']);
    await die(5);
    const set=async data=>{await p.evaluate(v=>{Object.assign(G,v);refreshSelUI()},data);await wait(180);return (await get()).slice(0,7)};
    assert.deepEqual(await set({oCards:[],_tabArmedVsPlayer:true}),[500,500,'held',true,'500 held','Paid next turn','BANK']);
    await pic('bank-held');
    const gamble={id:'double_or_nothing',tier:1,state:{armed:true}};
    const risk=await set({_tabArmedVsPlayer:false,pF:[gamble]});
    assert.deepEqual(risk.slice(2,5),[null,false,'Coin flip']);
    assert.match(risk[5],/ or /);
    assert.deepEqual(await set({pF:[{id:'slow_cook',tier:1,state:{acc:300}}]}),[500,800,'banked',true,'+800','+300 on bank','BANK']);
    assert.equal((await set({pPts:6500,_turnScoreBase:6500}))[6],'BANK TO WIN');
    await pic('bank-bonus');
  }
  await tap('#btnBank');
  assert.deepEqual(await light(),['',undefined]);
  if(scenario==='omen')await p.waitForFunction(()=>G.pPts===7250&&!G._oIllOmen&&G._endMatchFired,null,{timeout:7000});
  else if(scenario==='bonus')await p.waitForFunction(()=>G.pPts===7300&&G._endMatchFired,null,{timeout:7000});
  else await p.waitForFunction(()=>G.oPts===500&&G.pPts===0&&G.npcCardState.usedOnce.the_lords_seal===1,null,{timeout:7000});
}
(async()=>{
  const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--autoplay-policy=no-user-gesture-required']});
  try{
    for(const [scenario,width,height] of [['stolen',390,844],['bonus',320,568],['omen',390,844]]){
      const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));
      await play(p,scenario);
      assert.deepEqual(errors,[]);
      console.log(scenario,'passed');
      await p.close();
    }
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
