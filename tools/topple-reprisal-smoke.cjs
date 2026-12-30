'use strict';
// Real touch controls, actual die geometry and disposable mid-wager saves.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:38741/fark_proto.html';
(async()=>{
  const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-audio-output',
    process.env.NO_GL?'--disable-webgl':'--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    await require('./mute-test-page.cjs')(page);
    page.setDefaultTimeout(18000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(/Hand save skipped|Match sequence/.test(m.text()))errors.push(m.text());});
    const tap=selector=>page.locator(selector).tap();
    const ready=()=>page.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'));
    const card=id=>'#famRowP .fcv[data-cid='+id+']';
    async function open(){
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await page.waitForSelector('#hsBtnBottom');
      await page.waitForFunction(()=>typeof resumeMatch==='function');
    }
    async function reopen(){
      await open();await page.evaluate(()=>{_getS();resumeMatch();});
    }
    async function begin(id,tier,width=390,height=844){
      await page.setViewportSize({width,height});await open();
      await page.evaluate(([id,tier])=>{
        _getS();S.pendingMatch=null;const r=S.run=_freshRun();
        r._p12CardsConverted=true;r.tier=1;r.starter='amber';r.gold=700;
        r.fcards=[{id,tier}];r.dice=Array(6).fill('bone');r.dieEnch=Array(6).fill(null);
        S.settings.reducedMotion=false;S.settings.music=false;
        _randomSeed=()=>107735;_ensureNight();r.night.handicapSeat=1;r.night.sealTell='last_call';
        save();showScreen('gauntlet');launchSeat(0);
      },[id,tier]);
      await page.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
      await page.evaluate(()=>{
        G.pPts=2001;G.oPts=3000;G.target=12000;G.oF=[];G.oCards=[];
        G.matchOppDice=Array(6).fill('bone');G._oEnchArr=Array(6).fill(null);
        const draw=_enchRollM,faces=[1,2,3,4,6,2,1,2,3,4,6];
        _enchRollM=(...args)=>faces.length?faces.shift():draw(...args);
        saveMatchState();
      });
    }
    const read=()=>page.evaluate(()=>({
      score:G.pPts,other:G.oPts,uses:G.pF[0].charges,
      faces:G.pool.map(d=>[d.lane,d.val]),roll:G.turnRollCount,phase:G.phase,
      picks:G.pool.filter(d=>d.sel).map(d=>d.lane),
      saved:S.pendingMatch?.hand?.data?._dominoDraw,savedScore:S.pendingMatch?.hand?.data?.pPts
    }));
    async function fits(sel){
      const bounds=await page.locator(sel).boundingBox(),vp=page.viewportSize();
      assert(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=vp.width+1&&bounds.y+bounds.height<=vp.height+1,JSON.stringify(bounds));
    }
    async function expected(dir){
      return page.evaluate(direction=>{
        return G.pool.filter(_freeForCard).map(d=>{
          const q=window.D3X?.ready&&!D3X.fail&&D3X._dieOfChip(d.el)?.phys?.q;
          const cube=d.el._d3;
          const normals=q?Object.entries(D3X.FACE).map(([v,axes])=>[+v,new THREE.Vector3(...axes[2]).applyQuaternion(q).x]):
            D3.PLACE.map(({img,n})=>[img+1,cube.cardPose?
              n.reduce((out,val,i)=>out+val*cube.cardPose[i][0],0):D3.rotv(n,cube.pitch,cube.yaw,cube.spin,cube.turn,0)[0]]);
          const face=normals.filter(([v])=>v!==d.val&&v!==7-d.val).sort((a,b)=>direction*(a[1]-b[1]))[0][0];
          return [d.lane,face,!!q];
        });
      },dir);
    }
    async function turn(direction,reload){
      const orig=await read(),wants=await expected(direction);
      assert.equal(wants.some(x=>x[2]),!process.env.NO_GL,'Rendered path');
      await tap(card('domino'));await fits('.fp-domino .fk-actions');
      assert.equal(await page.getByRole('button',{name:'Tip left',exact:true}).count(),direction<0?1:0);
      await tap('.fp-domino .fk-actions button:first-child');
      await ready();assert.deepEqual(await read(),orig,'Cancel is free');
      await tap(card('domino'));
      await tap(direction>0?'.fp-domino .fk-actions button:last-child':'.fp-domino .fk-actions button:nth-child(2)');
      const paid=await read();
      assert.equal(paid.uses,orig.uses-1);
      assert.equal(paid.saved.dir,direction);
      assert.deepEqual(paid.saved.poses.map(p=>[p.lane,p.face]),wants.toSorted((a,b)=>direction*(a[0]-b[0])).map(x=>x.slice(0,2)));
      if(reload)await reopen();
      await page.waitForFunction(()=>G?.pool.length&&!G._dominoDraw);
      const settled=await read();
      assert.equal(settled.uses,orig.uses-1);assert.equal(settled.roll,orig.roll,'Tip is not another throw');
      const final=new Map(settled.faces);
      for(const [lane,face] of wants)assert.equal(final.get(lane),face);
      const untipped=orig.faces.filter(([lane])=>!wants.some(([i])=>i===lane));
      for(const [lane,face] of untipped)assert.equal(final.get(lane),face);
    }
    await begin('domino',1);
    await tap('#btnRoll');await ready();
    await turn(1,false);
    await begin('domino',3,320,568);
    await tap('#btnRoll');await ready();
    const first=await page.evaluate(()=>{
      const d=G.pool[0],r=_effectBounds(d.el);return [r.left+r.width/2,r.top+r.height/2];
    });
    await page.touchscreen.tap(...first);
    await tap('#btnRoll');await ready();
    assert((await read()).faces.some(([i,v])=>i===0&&v===1),'first keep is on the table');
    await turn(-1,true);
    console.log('Domino side faces, two directions, cancel, kept die and reload passed');

    await begin('reprisal',3,320,568);
    await tap(card('reprisal'));await fits('.fp-choice .fk-actions');
    assert.equal(await page.locator('.fp-choice .fk-actions button:last-child').textContent(),'Bet 1,000');
    await tap('.fp-choice .fk-actions button:first-child');
    assert.equal((await read()).score,2001);assert.equal((await read()).uses,3);
    const control=win=>page.evaluate(won=>{
      const original=_matchRandom;
      window.flipDraws=0;
      _matchRandom=(channel,...rest)=>{
        if(channel!=='effects')return original(channel,...rest);
        window.flipDraws++;_matchRandom=original;return won?.25:.75;
      };
    },win);
    await tap(card('reprisal'));await control(true);
    await tap('.fp-choice .fk-actions button:last-child');
    assert.equal(await page.evaluate(()=>window.flipDraws),1);
    await page.waitForSelector('.bank-flip');
    assert.equal((await read()).score,3001);
    await reopen();
    await page.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
    const won=await read();assert.equal(won.score,3001);assert.equal(won.other,3000);assert.equal(won.uses,2);
    assert.equal(await page.evaluate(()=>_famWhyNot(G.pF[0])),'ONE BET PER TURN');
    await begin('reprisal',1);
    await tap('#btnRoll');await ready();
    await tap(card('reprisal'));await control(false);
    await tap('.fp-choice .fp-coin');await page.waitForSelector('.bank-flip.revealed');
    assert.equal(await page.locator('.bank-flip-result b').textContent(),'−1,000');
    const lost=await read();assert.equal(lost.score,1001);assert.equal(lost.savedScore,1001);assert.equal(lost.uses,0);
    await reopen();await ready();
    const restored=await read();assert.equal(restored.score,1001);assert.equal(restored.uses,0);
    assert.deepEqual(restored.faces,lost.faces);
    await begin('reprisal',1);
    await page.evaluate(()=>{G.target=2900;saveMatchState();});
    await tap(card('reprisal'));await control(true);
    await tap('.fp-choice .fp-coin');
    assert.equal(await page.evaluate(()=>S.pendingMatch.boundary.next),'won');
    await page.waitForFunction(()=>G?._endMatchFired);
    console.log('Reprisal exact half, cancel, win, loss, single draw, reload and match point passed');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
