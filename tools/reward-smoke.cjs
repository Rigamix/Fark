// Run against a local Fark server with Playwright installed.
// Fresh, isolated browser context. No access to the tester's save.
'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
(async()=>{
  const browser=process.env.WEBKIT?await webkit.launch():await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{
    const p=await browser.newPage({isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(13000);
    const tap=async selector=>{await p.locator(selector).tap();await p.waitForTimeout(430)};
    async function recover(){
      const snapshot=()=>p.evaluate(()=>JSON.parse(JSON.stringify({
        gold:S.run.gold,tier:S.run.tier,points:S.run.points,hearts:S.run.coins,matches:S.run._matchesThisRun,
        owed:S.run._unclaimed,ledger:S.npcLedger,cards:S.run.cards,renown:S.renown
      })));
      const before=await snapshot();
      assert(before.owed,'Missing reward save');
      assert(await p.evaluate(()=>!S.pendingMatch&&!!JSON.parse(localStorage.getItem(FK_SAVE_KEY)).run._unclaimed));
      await p.reload({waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>typeof _hsContinueTap==='function'&&typeof FarkRewards!=='undefined'&&S?.run?._unclaimed);
      await p.waitForTimeout(680);
      assert(await p.evaluate(()=>_hasLiveRun()&&FarkRewards.waiting()));
      await p.evaluate(()=>_hsContinueTap());
      await p.waitForFunction(()=>G?._endMatchFired&&document.querySelector('#end-ov.show .res-card.show'));
      assert.deepEqual(await snapshot(),before,'A reload modified the payout or the draft');
      if(before.owed.stage==='prizes')assert.deepEqual(await p.evaluate(()=>_famOffer.map(o=>({...o}))),before.owed.offer);
    }
    for(const mode of (process.env.CASES?.split(',')||['take','swap','upgrade','die','gold','loss','boss','purse','keeps','pass'])){
      const boss=mode==='boss'||mode==='purse',keeps=mode==='keeps'||mode==='pass';
      const small=mode==='swap'||mode==='die'||mode==='boss';
      await p.setViewportSize(small?{width:320,height:568}:{width:390,height:844});
      await p.goto(url,{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>typeof launchSeat==='function'&&typeof _getS==='function');
      await p.waitForTimeout(950);
      const index=await p.evaluate(mode=>{
        _getS();S.settings.music=false;S.settings.ambience=false;S.totalWins=1;S.run=_freshRun();
        const r=S.run;
        r.tier=0;r.houseRule=mode==='swap'?'deep':'classic';r.coins=2;
        r.fcards=(mode==='swap'?['transmute','short_fuse','steady_hand','double_or_nothing']:
          [mode==='upgrade'?'retort':'transmute']).map(id=>({id,tier:1}));
        r.dice[0]='silver';r.dice[5]='amber';r.starter='amber';
        if(['boss','purse'].includes(mode))r.points=2;
        _ensureNight();
        const n=r.night,i=n.handicapSeat===0?1:0,pat=n.roster[i];
        pat._art='Twill';pat.fcards=[{id:'retort',tier:1}];pat.dice[0]='flint';
        save();showScreen('gauntlet');return i;
      },mode);
      await p.waitForTimeout(1400);
      if(boss){await tap('#ptBossName');await tap('.bp-go')}
      else await p.evaluate(i=>launchSeat(i),index);
      await p.waitForFunction(()=>G?.phase==='idle');
      await p.waitForTimeout(1150);
      await p.evaluate(mode=>{
        const win=mode!=='loss';G._forKeeps=['keeps','pass'].includes(mode);
        G[win?'pPts':'oPts']=G.target;
        if(mode==='boss'||mode==='purse')G.oPts=G.target-50;
        G.oF=[{id:'retort',tier:1}];endMatch(win);
      },mode);
      if(process.env.RELOAD&&mode!=='loss')await recover();
      await p.waitForTimeout(2550);
      assert.equal(await p.locator('#resDlg').count(),0);
      if(mode!=='loss'){
        const earned=await p.evaluate(()=>G._endRoute.pointsEarned);
        assert.equal(await p.locator('#wbDmds img.won').count(),boss?0:earned);
        if(boss)assert.equal(await p.locator('#wbDmds .boss-total').textContent(),'1/8');
        else assert.equal(await p.locator('#wbDmds').getAttribute('aria-label'),earned+(earned===1?' win':' wins'));
      }
      if(process.env.SCREEN_DIR)await p.screenshot({path:require('node:path').join(process.env.SCREEN_DIR,'reward-'+mode+'.png')});
      if(boss){
        const line=p.locator('#resHow'),badge=p.locator('.earned-badge');
        assert.equal(await line.innerText(),'Won by just 50');
        const a=await line.boundingBox(),b=await badge.boundingBox();
        assert(a&&b&&a.y+a.height<=b.y+1,'Margin covered the badge');
        if(mode==='purse'){
          const [gold,purse]=await p.evaluate(()=>[S.run.gold,_spoils.purse]);
          await tap('[data-pick=purse]');
          if(process.env.RELOAD){await recover();await p.waitForTimeout(1150);}
          assert.equal(await p.evaluate(()=>S.run.gold),gold+purse);
          assert(!await p.locator('[data-pick]').count());
        }else{
        await tap('[data-pick=card]');
        if(process.env.RELOAD){await recover();await p.waitForTimeout(1250);}
        assert.equal(await p.locator('.fo-deck .fo-slot').count(),3);
        await tap('.fo-deck .fo-trophy');
        assert.match(await p.locator('#inspectCard .inspect-name').innerText(),/Grog.s Flask/i);
        await tap('#foFBack');
        }
      }
      const before=await p.evaluate(()=>({gold:S.run.gold,bonus:_famDeclineGold(),cards:S.run.fcards}));
      if(mode==='loss')await tap('#btnContinue');
      else if(mode==='pass')await tap('.keeps-win .trade-pass');
      else if(mode==='gold'||mode==='purse'){
        await tap('.reward-gold');await tap('.rewards .trade-choices button:last-child');
      }else if(mode==='die'||mode==='keeps'){
        await tap(keeps?'.keeps-win [data-mat=flint]':'.reward-dice');await tap('.die-trade button[aria-label^="Slot 3 "]');
        before.mat=await p.locator('.die-trade .trade-offer [aria-pressed=true]').getAttribute('data-mat');
        await tap('[data-die-claim]');
      }else{
        if(mode==='take'){
          await tap('.fo-slot.filled');await tap('#foFBack');
          await tap('.reward-gold');await tap('.rewards .trade-choices button:first-child');
        }
        await tap('.prize-fan');
        const owner=mode==='boss'?'Grog':'Twill';
        const first='.fo-card:first-child';
        assert.match(await p.locator(first+' .lesson-face').getAttribute('aria-label'),new RegExp(owner));
        await tap(first);
        const stage=p.locator('.reward-read');
        assert.equal(await stage.locator('.lesson-face').getAttribute('aria-label'),owner);
        assert(await stage.locator('.dlg-text').innerText());
        const line=stage.locator('.lesson-aside .dlg-scroll');
        assert.equal(await line.locator('svg.dlg-bubble').count(),1);
        assert(await line.evaluate(el=>{
          const {left,right,top}=el.getBoundingClientRect();
          return top>=0&&left>=0&&right<=innerWidth&&el.scrollWidth<=el.clientWidth+5;
        }),'reward aside must fit beside its speaker');
        if(process.env.SCREEN_DIR)await p.screenshot({path:require('node:path').join(process.env.SCREEN_DIR,'speech-'+mode+'.png')});
        assert(!(await p.locator('#end-ov .win-banner').isVisible()));
        const art=await stage.locator('.take .fcv').boundingBox();
        const face=await stage.locator('.lesson-face').boundingBox();
        assert(Math.abs(art.x+art.width/2-p.viewportSize().width/2)<3);
        assert(face.x<art.x&&face.x+face.width>art.x&&face.y<art.y&&face.y+face.height>art.y);

        const confirm=stage.locator('.trade-choices button:last-child');
        const slots=stage.locator('.trade-slots');
        const slotY=async()=>Math.round((await slots.boundingBox()).y);
        const initialY=await slotY();
        assert(await stage.evaluate(el=>el.scrollHeight<=el.clientHeight+1));
        if(mode==='swap'){
          assert(await confirm.isDisabled());
          await tap('.trade-slots button:first-child');
          assert.equal(await slotY(),initialY);
          assert.match(await stage.locator('[data-for][aria-hidden=false]').innerText(),/Transmute/i);
          await tap('.trade-slots button:last-child');
          assert.equal(await slotY(),initialY);
          assert.match(await stage.locator('[data-for][aria-hidden=false]').innerText(),/Double or Nothing/i);
        }else{
          assert.equal(await stage.locator('.trade-compare').count(),0);
          if(mode==='upgrade')assert.match(await stage.locator('.trade-prize .upgrade').innerText(),/400.*550/);
          await tap('.trade-slots button');
          assert.match(await p.locator('#inspectCard .inspect-name').innerText(),mode==='upgrade'?/Retort/i:/Transmute/i);
          await tap('#foFBack');
          assert.equal(await slotY(),initialY);
        }
        assert(await confirm.isEnabled());
        assert(await confirm.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight+1));
        assert.deepEqual(await p.evaluate(()=>S.run.fcards),before.cards);
        await tap('.reward-read .trade-choices button:first-child');
        assert.deepEqual(await p.evaluate(()=>S.run.fcards),before.cards);
        assert(await p.locator('#end-ov .win-banner').isVisible());
        await tap(first);
        if(mode==='swap')await tap('.trade-slots button:last-child');
        await tap('.reward-read .trade-choices button:last-child');
      }
      await p.waitForFunction(()=>!G);
      assert(await p.evaluate(()=>!S.run._unclaimed&&!JSON.parse(localStorage.getItem(FK_SAVE_KEY)).run._unclaimed),'Result paid twice');
      const final=await p.evaluate(()=>({hand:S.run.fcards,dice:S.run.dice,gold:S.run.gold,trophy:S.run.cards?.[0]}));
      if(mode==='gold'||mode==='purse')assert.equal(final.gold,before.gold+before.bonus);
      else if(mode==='die'||mode==='keeps')assert.equal(final.dice[2],before.mat);
      else if(mode==='pass')assert.deepEqual(final.hand,before.cards);
      else if(mode==='swap')assert.deepEqual(final.hand.map(c=>c.id),['transmute','short_fuse','steady_hand','retort']);
      else if(mode==='upgrade')assert.deepEqual(final.hand,[{id:'retort',tier:2}]);
      else if(mode!=='loss')assert.deepEqual(final.hand.map(c=>c.id),['transmute','retort']);
      if(mode==='boss')assert.equal(final.trophy,'grogs_flask');
      assert.deepEqual(errors,[]);console.log(mode,'passed');
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
