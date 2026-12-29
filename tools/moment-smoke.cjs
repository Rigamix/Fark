// Exercise the same bank on a regular throw, a six and a final answer.
// Only rolls and starting totals are fixed. Tap real dice and bank controls.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
async function play(p,scenario){
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>typeof launchBossMatch==='function'&&typeof S!=='undefined'&&!!S);
  const quiet=scenario==='quiet',answer=quiet||scenario==='answer';
  await p.emulateMedia({reducedMotion:quiet?'reduce':'no-preference'});
  await p.evaluate(()=>{
    _getS();S.settings.music=false;S.settings.ambience=false;
    S.run=_freshRun();S.run._p12CardsConverted=true;S.run.inGauntlet=true;S.pendingMatch=null;S.run.fcards=[];
    S.run.tier=2;S.run.points=10;_randomSeed=()=>107735;launchBossMatch();
  });
  await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'),null,{timeout:15000});
  await p.waitForTimeout(780);
  await p.evaluate(({scenario,answer})=>{
    const vals=scenario==='six'?[2,2,2,2,2,2]:[1,4,4,4,2,1];
    Object.assign(G,{_tell:null,_sealRule:null,_handicap:null,_sleeve:null,matchDice:Array(6).fill('bone'),
      pCards:[],oCards:[],pF:[],oF:[],_enchArr:Array(6).fill(null),oPts:answer?1350:0,pPts:1000,_turnScoreBase:1000,
      _turnBonusPot:0,target:7200,_featMaxBank:2000,activeSynergies:[]});
    if(answer)G.pTurns=G.oTurns=G.turnCap,G._finalAnswerUsed=true;
    const normal=_enchRollM;window._enchRollM=(m,e)=>vals.length?vals.shift():normal(m,e);
    const bank=SFX.bank;window.payments=[];
    SFX.bank=(amount,moment)=>{window.payments.push([amount,moment]);bank(amount,moment);};
    updHUD();
  },{scenario,answer});
  await p.locator('#btnRoll').tap({timeout:6000});
  await p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'),null,{timeout:14000});
  await p.waitForTimeout(630);
  for(const lane of scenario==='six'?[0,1,2,3,4,5]:[1,2,3]){
    const pos=await p.evaluate(i=>{const r=_effectBounds(G.pool[i].el);return [r.left+r.width/2,r.top+r.height/2]},lane);
    await p.touchscreen.tap(...pos);await p.waitForTimeout(185);
  }
  const amount=await p.evaluate(()=>_bankQuote().amount);
  assert.equal(amount,scenario==='six'?1600:400);
  await p.locator('#btnBank').tap();
  await p.waitForTimeout(320);
  const read=await p.evaluate(()=>{
    const scope=_activeTurn(G),line=document.querySelector('#statusBot');
    const box=(line.firstElementChild||line).getBoundingClientRect();
    return {status:line.textContent,pts:G.pPts,hand:scope.handMoment,moment:scope.bankMoment,
      flying:!!FarkMarks.pace(document.getElementById('pScore'),G.pPts),fits:box.left>=-1&&box.right<=innerWidth+1};
  });
  if(process.env.SCREEN_DIR)await p.screenshot({path:require('node:path').join(process.env.SCREEN_DIR,'bank-'+scenario+'.png')});
  console.log(scenario,read);
  const moment=answer?'COMEBACK WIN':scenario==='six'?'SIX OF A KIND':'';
  assert.equal(read.pts,1000+amount);
  assert.equal(read.moment,moment);
  assert.equal(read.hand,scenario==='six'?'SIX OF A KIND':'TRIPLE');
  assert.equal(read.flying,!!moment&&!quiet);
  assert(read.fits&&read.status.includes(moment));
  await p.waitForTimeout(620);
  assert.deepEqual(await p.evaluate(()=>window.payments),[[amount,moment]]);
}
(async()=>{
  const wk=process.env.WEBKIT==='1';
  const b=await (wk?webkit:chromium).launch(wk?{headless:true}:{channel:process.env.BROWSER_CHANNEL||undefined,headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--autoplay-policy=no-user-gesture-required']});
  try{
    for(const [scenario,width,height] of [['answer',320,568],['six',390,844],['quiet',375,667],['plain',320,480]]){
      const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));
      p.on('console',m=>{if(m.type()==='warning'&&m.text().includes('Bank presentation'))errors.push(m.text())});
      try{await play(p,scenario);assert.deepEqual(errors,[]);}
      finally{await p.close();}
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
