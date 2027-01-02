'use strict';
// Measure live match geometry with a settled hand. Both browser and page
// are silent and the profile is disposable. No player data is loaded.
require('./quiet-browser.cjs');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const mute=require('./mute-test-page.cjs');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
const dir=process.env.SCREEN_DIR;

async function deal(page) {
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof launchBossMatch==='function'&&!!S);
  await page.evaluate(()=>{
    _getS();S.pendingMatch=null;S.settings.music=false;S.settings.reducedMotion=true;
    _randomSeed=()=>107735;
    const r=S.run=_freshRun();
    r._p12CardsConverted=true;r.starter='amber';r.gold=1400;r.coins=2;
    r.fcards=['steady_hand','transmute','encore'].map(id=>({id,tier:1}));
    r.dice=Array(6).fill('bone');r.dieEnch=r.dice.map((_,i)=>i?null:{t:'tithe',face:1});
    r.tier=RUNGS.findIndex(x=>x.name==='FINNICK');r.inGauntlet=true;r.points=2;
    r.bossHands={[_bossKey(RUNGS[r.tier])]:0};r.bossSpecials={[RUNGS[r.tier].key]:[]};
    launchBossMatch();
  });
  await page.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
  await page.evaluate(()=>{
    G._dare=null;
    const faces=[1,6,6,6,2,4],draw=_enchRollM;
    _enchRollM=(...a)=>faces.shift()||draw(...a);
  });
  await page.locator('#btnRoll').tap();
  await page.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'));
  await page.evaluate(async()=>{
    await document.fonts.ready;
    DLG.hide();
    window.demoBet=(who,unit,stage='offer')=>{
      const id=FarkDares.assignment(who);
      const v={id,who,unit:id==='favour'?'charge':unit,stage,
        amount:unit==='gold'?625:1600,first:125,low:25,goal:1500,
        count:3,face:6,rune:'Gold',cardName:'Dead Man’s Hand',cardId:id==='favour'?'steady_hand':null,
        lanes:id==='mark'?[0]:id==='forge'?[1,2,3]:[]};
      v.copy=FarkDares.line(v);
      FarkDareMotion.show(v,true);
    };
    window.inspectLine=()=>{
      const $=s=>document.querySelector(s),rect=el=>el.getBoundingClientRect();
      const paper=$('#dareSpeech')||$('#dlgScroll'),line=paper.querySelector('.patron-line');
      const body=rect(paper),type=rect(line),table=rect($('#screen-match'));
      const style=getComputedStyle(paper),size=parseFloat(style.fontSize);
      const tip={x:body.x+parseFloat(style.getPropertyValue('--tip-x')),
        y:body.y+parseFloat(style.getPropertyValue('--tip-y'))};
      const amount=+style.opacity;
      const lines=Math.round(type.height/parseFloat(style.lineHeight));
      const dims=r=>[r.left-table.left,r.top-table.top,r.right-table.left,r.bottom-table.top].map(Math.round);
      const faults=[];
      function test(ok,what){if(!ok)faults.push(what);}
      const clear=(a,b,gap=0)=>Math.max(b.left-a.right,a.left-b.right,b.top-a.bottom,a.top-b.bottom)>=gap;
      test(amount>0&&style.visibility==='visible'&&style.pointerEvents==='none','visibility');
      test(lines>=1&&lines<=3,'lines');
      test(type.left>body.left+2&&type.right<body.right-2&&type.top>=body.top+2&&type.bottom<=body.bottom-2,'inset');
      test(line.scrollWidth<=line.clientWidth+1,'overflow');
      test(body.left>=table.left+1&&body.right<=table.right-1&&body.bottom<=table.bottom,'frame');
      test(tip.x>=table.left&&tip.x<table.left+table.width*.27&&tip.y<body.top&&tip.y>=rect($('#raceWrap')).bottom,'tip');
      const svg=paper.querySelector('svg');
      test(svg&&paper.querySelectorAll('svg').length===1&&!svg.innerHTML.includes('NaN'),'ink');
      const purse=$('#darePurse');
      const bag=purse&&rect(purse);
      // The score painting spans the full width. The space between
      // its two pennants below the turn number is clear table.
      const score={top:table.top,left:table.left,right:table.right,bottom:rect($('#turnNum')).bottom};
      const blockers=[['score',score],...Array.from(document.querySelectorAll('#raceWrap .rbFlag'),
        el=>['pennant',rect(el)]),...G.pool.map((d,i)=>['die'+i,_effectBounds(d.el)])];
      for (const el of document.querySelectorAll('#tellBadge,#famRowO .fcv')) {
        const b=rect(el);
        blockers.push([el.id?'badge':'card',b]);
        test(tip.x<b.left||tip.x>b.right||tip.y>b.bottom||tip.y<b.top,'tail-'+(el.id||'fan'));
      }
      for (const [label,box] of blockers) {
        test(clear(body,box,1),'paper-'+label);
        if(bag)test(clear(bag,box,-1),'prize-'+label);
      }
      if(bag){
        test(clear(body,bag,0),'prize-paper');
        test(bag.left>=table.left&&bag.right<=table.right,'prize-frame');
      }
      for (const pin of document.querySelectorAll('.dare-pin:not([hidden])')) {
        const marker=rect(pin);
        test(clear(body,marker,0),'coin-paper');
        if (bag) test(clear(bag,marker,-1),'coin-prize');
      }
      for(const pin of document.querySelectorAll('.fp-pin.wing,.fp-pin.preview')){
        const r=rect(pin);
        const label=getComputedStyle(pin,'::after');
        const controls=getComputedStyle(pin);
        const top=pin.matches('.wing')?(controls.backgroundImage==='none'?r.bottom-parseFloat(controls.lineHeight):
          r.top+(parseFloat(controls.getPropertyValue('--wing-ink'))||0)*r.height):
          r.bottom-parseFloat(label.bottom)-parseFloat(label.height);
        const control={left:r.left,right:r.right,top,bottom:r.bottom};
        test(clear(body,control),'control');
        if (bag) test(clear(bag,control,-1),'prize-control');
      }
      return {faults:[...new Set(faults)],lines,size,body:dims(body),bag:bag&&dims(bag),
        tip:[tip.x-table.x,tip.y-table.y].map(Math.round),copy:line.textContent};
    };
  });
}

async function exercise(p){
  const results=[];
  const client=await p.context().newCDPSession(p);
  const sizes=[[390,844,3],[320,480,3],[320,480,6],[320,568,4],[360,560,5],[375,613,3],
    [375,667,6],[412,732,4],[430,932,6],[768,1024,3],[844,390,4],[568,320,3],[390,844,0],
    [390,844,1,true],[375,667,2,true],[390,844,3,true],[320,568,4,true],[320,480,3,true],[320,480,6,true],[375,613,3,true],[390,844,6,true],
    [390,844,3,true,47,34],[375,724,3,true,47,34],[320,568,4,true,20],[320,480,3,true,20],
    [430,932,6,true,59,34],[568,320,1,true,20],[568,320,4,true,20]];
  for (const [width,height,fan,action,top=0,bottom=0] of sizes) {
    await p.setViewportSize({width,height});
    if(top)await client.send('Emulation.setSafeAreaInsetsOverride',{insets:{top,bottom}});
    await p.evaluate(([n,action])=>{
      FarkDareMotion.cleanup();DLG.hide();
      G.oF=['lucky_dip','transmute','juggler','encore','retort','steady_hand']
        .slice(0,n).map(id=>({id,tier:1,state:{},charges:1}));
      famRenderRow();
      G._tell=n?{id:'pickpocket',name:'PICKPOCKET',chance:.15}:null;
      _initTellHUD();
      if(action){
        for(const i of [1,3,5]){
          const d=G.pool[i];
          if(d.ench?.t!=='quicksilver')_tradePaint(d,'bone',G._enchArr[i]={t:'quicksilver'});
        }
        FarkPlay.paint();
      }
      _layoutTable();
    },[fan,action]);
    if(action)await p.waitForFunction(()=>document.querySelectorAll('.fp-pin.wing').length===3);
    await p.waitForTimeout(280);
    // Stress the gap above the throwing line. Leave the faces, charges
    // and dice stream untouched while posing every die at its high edge.
    if(top&&!process.env.NO_GL){
      await p.evaluate(()=>{
        const rect=D3X.mount.getBoundingClientRect(),up=new THREE.Vector3(0,1,0);
        for(const [i,d] of G.pool.entries()){
          const m=D3X._dieOfChip(d.el),size=m.w0*D3X.MSCALE;
          const inv=size*2*Math.tan(D3X.FOV_MATCH*Math.PI/360)/rect.height;
          const mid=D3X._rowMid(D3X._rowKey(m)),z=-.93;
          m.phys.z=z;m.phys.x=D3X._landingX((m.hx-mid)/size,0,z,inv);
          m.phys.q.setFromUnitVectors(new THREE.Vector3(...D3X.FACE[d.val][2]),up)
            .premultiply(new THREE.Quaternion().setFromAxisAngle(up,(i%2?40:-40)*Math.PI/180));
        }
        D3X.frame();_layoutTable();
      });
      await p.waitForTimeout(150);
    }
    const rows=await p.evaluate(()=>{
      const data=[];
      const stamp=()=>[G.pPts,G.oPts,G.phase,S.run.gold,JSON.stringify(G._random)];
      const before=stamp();
      const story=PATRON_LINES.reduce((long,row)=>row?.t?.length>long.length?row.t:long,'');
      for(const text of ['Oh!','I guard wagons. Quiet work, till someone wants one.',
        'There now. Everyone loses a hand now and then, dear. Sit a while, have something warm.',story]){
        DLG.say(text);clearTimeout(DLG.hideTimer);
        data.push({who:'ordinary',...inspectLine()});
      }
      DLG.hide();
      for(const who of Object.keys(FarkDares.sleeves)){
        for(const unit of ['gold','points']){
          if(unit==='points'&&['race','duel','clean','favour'].includes(FarkDares.assignment(who)))continue;
          demoBet(who,unit);
          data.push({who,unit,...inspectLine()});
        }
      }
      demoBet('Mudge','gold','return');
      data.push({who:'return',...inspectLine()});
      FarkDareMotion.cleanup();
      if(document.querySelector('#dareStage')||JSON.stringify(stamp())!==JSON.stringify(before))
        throw Error('layout touched game state');
      return data;
    });
    const group=width+'x'+height+'-'+fan+(action?'-action':'')+(top?'-safe'+top:'');
    const misses=rows.filter(r=>r.faults.length);
    const summary=[...new Set(misses.flatMap(r=>r.faults))];
    console.log(group,rows.length,'layouts,',misses.length,'problems',summary.join(' '));
    results.push(...rows.map(r=>({group,...r})));
    if(dir){
      const shot=misses.find(m=>m.who!=='ordinary')||{who:'Finnick',unit:'gold'};
      await p.evaluate(v=>demoBet(v.who,v.unit),shot);
      await p.waitForTimeout(120);
      await p.screenshot({path:path.join(dir,group+'.png')});
    }
  }
  if(dir)fs.writeFileSync(path.join(dir,'measurements.json'),JSON.stringify(results,null,2));
  const bad=results.filter(r=>r.faults.length);
  assert.equal(bad.length,0,JSON.stringify(bad.slice(0,3)));
  console.log(results.length+' spoken lines passed');

  // Leave an offer open. Do not ask the overlay to redraw from the
  // test. The table and the speaker must follow the browser on their own.
  await p.evaluate(()=>{
    FarkDareMotion.cleanup();
    demoBet('Finnick','gold');
    window.heldSpeech=document.querySelector('#dareSpeech');
  });
  let last;
  for(const [width,height,top,bottom] of [[390,844,47,34],[390,844,0,0],[375,700,0,0],
    [375,701,0,0],[320,568,20,0],[568,320,0,0],[390,844,47,34]]){
    await p.setViewportSize({width,height});
    await client.send('Emulation.setSafeAreaInsetsOverride',{insets:{top,bottom}});
    await p.waitForTimeout(480);
    const state=await p.evaluate(()=>{
      const el=document.querySelector('#dareSpeech'),die=_effectBounds(G.pool[0].el);
      const pin=document.querySelector('.dare-pin').getBoundingClientRect();
      const tip=inspectLine();
      if(el!==heldSpeech||document.querySelectorAll('#dareSpeech').length!==1)tip.faults.push('replaced');
      if(Math.abs(pin.x+pin.width/2-die.left-die.width/2)>3)tip.faults.push('moved marker');
      return {...tip,row:document.querySelector('#throwLine').getBoundingClientRect().top};
    });
    assert.deepEqual(state.faults,[],width+'x'+height+' '+JSON.stringify(state));
    if(height===701)assert(Math.abs(state.row-last.row)<=2,'throw line jumped at the toolbar breakpoint');
    last=state;
  }
  console.log('One offer held through toolbar, inset and orientation changes');
}

(async()=>{
 const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-audio-output',
   process.env.NO_GL?'--disable-webgl':'--enable-unsafe-swiftshader']});
 try{
   const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
   await mute(p);
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   await deal(p);
   await exercise(p);
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
