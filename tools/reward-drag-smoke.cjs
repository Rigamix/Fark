// Exercise reward gestures through the real end-of-match picker in an isolated profile.
// Usage: node tools/reward-drag-smoke.cjs http://127.0.0.1:8080/fark_proto.html
'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const webkitRun=!!process.env.WEBKIT;
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
(async()=>{
  const browser=await (webkitRun?webkit:chromium).launch(webkitRun?{headless:true}:{
    channel:process.env.BROWSER_CHANNEL||undefined,headless:true,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{
    const p=await browser.newPage({isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const client=webkitRun?null:await p.context().newCDPSession(p);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(15000);
    const wait=ms=>p.waitForTimeout(ms);
    const ctl=s=>p.locator(s);
    const tap=async s=>{await ctl(s).tap();await wait(450)};
    const shot=async name=>process.env.SCREEN_DIR&&p.screenshot({path:require('node:path').join(process.env.SCREEN_DIR,'drop-'+name+'.png')});
    const center=async s=>{
      const r=await ctl(s).boundingBox();
      assert(r,'Missing '+s);
      return [r.x+r.width/2,r.y+r.height/2];
    };
    const loadout=()=>p.evaluate(()=>({cards:S.run.fcards,dice:S.run.dice,marks:S.run.dieEnch,gold:S.run.gold,trophy:S.run.cards?.[0]}));
    const source='.fo-card:first-child',focus='.prize-printing',die='.die-trade .trade-offer button:first-child';
    const hand=i=>'.fo-slot[data-ci="'+i+'"]',slot=i=>'.trade-slots [data-index="'+i+'"]',tray=i=>'.die-trade .mm-die:has([aria-label^="Slot '+(i+1)+' "])';
    const touch=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x==null?[]:[{x,y,id:1}]});
    async function drag(from,to,{mouse=webkitRun,cancel=false,outside=false,pic,hover=true}={}){
      const a=await center(from),b=await center(to);
      if(mouse){await p.mouse.move(...a);await p.mouse.down();}
      else await touch('Start',...a);
      const move=(x,y)=>mouse?p.mouse.move(x,y):touch('Move',x,y);
      for(let i=1;i<=7;i++)await move(...a.map((n,j)=>n+(b[j]-n)*i/7));
      await wait(120);
      if(pic==='keeps')assert.equal(await ctl('.die-trade strong').innerText(),'Bone');
      if(pic==='fan')assert.equal(await ctl('.rewards .prize-title').innerText(),'Replace Short Fuse');
      if(pic)await shot(pic);
      if(hover)assert.equal(await ctl(to+'.prize-target').count(),1,'highlight '+to);
      else assert.equal(await ctl('.prize-target').count(),0,'unexpected target');
      if(outside)await move(p.viewportSize().width/2,35);
      if(mouse){if(cancel)await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await p.mouse.up();}
      else await touch(cancel?'Cancel':'End');
      await wait(245);
      assert.equal(await ctl('[data-lifting],.prize-target,.prize-lift,.prize-legal').count(),0);
    }
    const scenarios=['full','fan','open','upgrade','die','enchanted','keeps','marked'];
    for(const mode of scenarios){
      if(process.env.CASES&&!process.env.CASES.split(',').includes(mode))continue;
      const small=['full','die','upgrade','keeps'].includes(mode);
      await p.setViewportSize(small?{width:320,height:568}:{width:390,height:844});
      await p.goto(url,{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>typeof launchSeat==='function'&&typeof _getS==='function'&&!!S);
      await wait(930);
      const index=await p.evaluate(mode=>{
        _getS();S.settings.music=false;S.settings.ambience=false;S.totalWins=1;
        const r=S.run=_freshRun();
        r.tier=0;r.coins=2;r._p12CardsConverted=true;r.houseRule=mode==='full'?'deep':'classic';
        const cards=mode==='open'?['transmute']:mode==='upgrade'?['steady_hand','retort']:
          mode==='full'?['transmute','short_fuse','steady_hand','double_or_nothing']:
          ['steady_hand','bloom','short_fuse'];
        r.fcards=cards.map(id=>({id,tier:1}));
        r.dice=['silver','jade','iron','amber','obsidian','vagabond'];r.starter='amber';
        r.dieEnch=[null,null,{t:'tithe',face:1},null,null,null];
        if(mode==='fan'||mode==='open'){
          r.cards[0]='grogs_flask';
          r.trophyAt=mode==='fan'?1:0;
        }
        _ensureNight();
        const n=r.night,i=n.handicapSeat===0?1:0,pat=n.roster[i];
        pat._art='Twill';pat.fcards=[{id:'retort',tier:1}];pat.dice=['flint','bone','bone','bone','bone','bone'];
        pat._visit.prizeMark=mode==='marked'?{mat:'flint',t:'tithe',face:1}:null;
        save();showScreen('gauntlet');return i;
      },mode);
      await wait(1100);
      await p.evaluate(i=>launchSeat(i),index);
      await p.waitForFunction(()=>G?.phase==='idle');
      await wait(980);
      await p.evaluate(mode=>{
        G.pPts=G.target;G.oF=[{id:'retort',tier:1}];
        if(mode==='keeps')G._forKeeps=true;
        endMatch(true);
      },mode);
      await wait(2000);
      const before=await loadout(),expected=structuredClone(before);
      const unchanged=async()=>assert.deepEqual(await loadout(),before);
      if(mode==='full'||mode==='fan'||mode==='open'||mode==='upgrade'){
        await tap('.prize-fan');
        assert.equal(await ctl(source+' .fcv').getAttribute('data-cid'),'retort');
        const card=await p.evaluate(()=>({id:_famOffer[0].id,tier:_famOffer[0].tier}));
        if(mode==='fan'){
          assert.deepEqual(await ctl('.fo-deck .fcv').evaluateAll(nodes=>nodes.map(el=>el.dataset.cid)),
            ['steady_hand','grogs_flask','bloom','short_fuse']);
          await tap('.fo-slot[data-ci="1"]');
          assert.match(await ctl('#inspectCard').innerText(),/Bloom/i);
          await tap('#inspectCard button');
          await drag(source,hand(0),{outside:true});await unchanged();
          await drag(source,'.fo-trophy',{hover:false});await unchanged();
          assert.equal(await ctl('.reward-read').count(),0);
          await drag(source,hand(2),{pic:'fan'});
          expected.cards[2]=card;
        }else{
          if(mode==='full'){
            // Three pixels of movement should still open the card to read.
            const [x,y]=await center(source);
            if(client){
              await touch('Start',x,y);await touch('Move',x+2,y+2);await touch('End');
            }else{
              await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+2,y+2);await p.mouse.up();
            }
            await wait(460);await unchanged();
            assert.equal(await ctl('.reward-read').count(),1);
          }else await tap(source);
          if(mode==='full'){
            await tap(slot(1));
            await drag(focus,slot(0),{cancel:true,pic:'cancel'});
            await unchanged();
            assert.equal(await ctl(slot(1)).getAttribute('aria-pressed'),'true');
            await drag(focus,slot(2),{outside:true});await unchanged();
            await drag(focus,slot(3),{pic:'full'});
            expected.cards[3]=card;
          }else if(mode==='open'){
            await drag(focus,slot(0),{hover:false});await unchanged();
            await drag(focus,'.trade-slots .empty-place:first-child',{mouse:true,pic:'empty'});
            expected.cards.unshift(card);
          }else{
            await drag(focus,slot(0),{hover:false});await unchanged();
            await drag(focus,slot(1),{pic:'upgrade'});
            assert.equal(card.tier,2);expected.cards[1]=card;
          }
        }
      }else{
        if(mode==='keeps')await tap('.keeps-win [data-mat=flint]');
        else await tap('.reward-dice');
        if(mode==='keeps'){
          const bone='.die-trade .trade-offer [data-mat=bone]';
          await drag(bone,tray(4),{outside:true});await unchanged();
          assert.equal(await ctl('.die-trade strong').innerText(),'Flint');
          await drag(bone,tray(4),{pic:'keeps'});
          expected.dice[4]='bone';
        }else if(mode==='die'){
          await drag(die,tray(3),{cancel:true});await unchanged();
          await drag(die,tray(5),{mouse:true,outside:true});await unchanged();
          assert(await ctl('[data-die-claim]').isDisabled());
          await drag(die,tray(1),{pic:'jade'});await unchanged();
          assert.match(await ctl('.trade-cost').innerText(),/Bloom needs Jade/);
          await drag(die,tray(5),{pic:'die'});expected.dice[5]='flint';
        }else if(mode==='enchanted'){
          await drag(die,tray(2),{mouse:true,pic:'enchant'});await unchanged();
          assert.match(await ctl('.trade-cost').innerText(),/Lose Gold enchant/);
          await tap('[data-die-claim]');
          expected.dice[2]='flint';expected.marks[2]=null;
        }else{
          await drag(die,tray(0),{pic:'marked'});
          expected.dice[0]='flint';expected.marks[0]={t:'tithe',face:1};
        }
      }
      await p.waitForFunction(()=>!G);
      assert.deepEqual(await loadout(),expected,mode);
      if(mode==='open'||mode==='fan'){
        assert.equal(await p.evaluate(()=>S.run.trophyAt),1);
        const held=expected.cards.map(c=>c.id);
        held.splice(1,0,'grogs_flask');
        assert.deepEqual(await p.evaluate(()=>_showHandCards(S.run.fcards,S.run.cards).map(c=>c.id)),held);
      }
      assert.deepEqual(errors,[]);console.log(mode,'passed');
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
