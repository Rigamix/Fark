// Exercise the shelf, save and first throw in an isolated profile.
// Usage: node tools/shelf-order-smoke.cjs http://127.0.0.1:8080/fark_proto.html
'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const webkitRun=!!process.env.WEBKIT;
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
(async()=>{
  const browser=await (webkitRun?webkit:chromium).launch(webkitRun?{headless:true}:{
    channel:process.env.BROWSER_CHANNEL||undefined,headless:true,
    args:[process.env.NO_GL?'--disable-webgl':'--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{
    const p=await browser.newPage({isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const client=webkitRun?null:await p.context().newCDPSession(p);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(15000);
    const wait=ms=>p.waitForTimeout(ms);
    const ctl=s=>p.locator(s);
    const tap=async s=>{await ctl(s).tap();await wait(360)};
    const shot=async name=>process.env.SCREEN_DIR&&p.screenshot({path:require('node:path').join(process.env.SCREEN_DIR,'kit-'+name+'.png')});
    const center=async s=>{
      const r=await ctl(s).boundingBox();
      assert(r,'Missing '+s);
      return [r.x+r.width/2,r.y+r.height/2];
    };
    const loadout=()=>p.evaluate(()=>({cards:S.run.fcards,dice:S.run.dice,marks:S.run.dieEnch,gold:S.run.gold,trophy:S.run.cards?.[0],at:S.run.trophyAt??null}));
    const touch=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x==null?[]:[{x,y,id:1}]});
    const card=id=>'#loCardPlane [data-cid="'+id+'"]',die=i=>'.loDie[data-slot="'+i+'"]';
    const pouch='#ptNav [title="Your shelf"]';
    const ids=s=>ctl(s).evaluateAll(els=>els.map(e=>e.dataset.cid));
    const fan=()=>ids('#loCardPlane .loCard');
    const saved=()=>p.evaluate(()=>{
      const r=JSON.parse(localStorage.getItem(FK_SAVE_KEY)).run;
      return {cards:r.fcards,dice:r.dice,marks:r.dieEnch,gold:r.gold,trophy:r.cards[0],at:r.trophyAt??null};
    });
    const inspect=()=>ctl('#gbLoadout.lo-focus,#inspectCard').count();
    const drag=async (from,to,{mouse=webkitRun,cancel,over=true,pic}={})=>{
      const a=await center(from),b=await center(to);
      const before=await loadout();
      if(mouse){await p.mouse.move(...a);await p.mouse.down();}
      else await touch('Start',...a);
      for(let i=1;i<=7;i++){
        const xy=a.map((v,j)=>v+(b[j]-v)*i/7);
        if(mouse)await p.mouse.move(...xy);else await touch('Move',...xy);
      }
      await wait(110);
      assert.equal(await ctl(from+'.kit-lift').count(),1,'lift '+from);
      assert.equal(await ctl('.kit-target').count(),Number(over),'target '+to);
      if(over)assert.equal(await ctl(to+'.kit-target').count(),1);
      assert.deepEqual(await loadout(),before,'no writes in flight');
      if(pic)await shot(pic);
      if(cancel==='escape')await p.keyboard.press('Escape');
      if(cancel==='blur')await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
      if(mouse)await p.mouse.up();else await touch(cancel==='touch'?'Cancel':'End');
      await wait(300);
      assert.equal(await ctl('#gbLoadout').count(),1,'shelf closed accidentally');
      assert.equal(await ctl('.kit-lift,.kit-target').count(),0,'drag not cleared');
      assert.equal(await inspect(),0,'drag opened preview');
      if(cancel||!over)assert.deepEqual(await loadout(),before,'cancel changed loadout');
    };
    const check=async (expected,order)=>{
      assert.deepEqual(await loadout(),expected,'saved state');
      assert.deepEqual(await saved(),expected,'persistent state');
      assert.deepEqual(await fan(),order,'shelf order');
      const tray=await p.evaluate(()=>Array.from(document.querySelectorAll('.loDie'),el=>{
        const d=D3X.dice.find(d=>d.chip===el),r=el.getBoundingClientRect();
        return {i:Number(el.dataset.slot),mat:el.dataset.mat,x:r.left+r.width/2,label:el.ariaLabel,
          model:d&&{mat:d.mat,top:d.top,x:d.obj.position.x+D3X.mount.getBoundingClientRect().x}};
      }));
      assert.equal(tray.length,6);
      assert.deepEqual(await ctl('#gbLoadout').evaluate(el=>[el.scrollTop,el.scrollLeft]),[0,0]);
      tray.forEach(({i,mat,x,label,model},index)=>{
        assert.equal(i,index);assert.equal(mat,expected.dice[i]);
        assert(label.startsWith('Lane '+(i+1)+' '),label);
        assert(!i||x>tray[i-1].x,'lane position');
        if(process.env.NO_GL)assert.equal(model,undefined);
        else if(!webkitRun)assert(model,'no 3D model');
        if(model){
          assert.equal(model.mat,mat);
          assert.equal(model.top,expected.marks[i]?.face||0,'face on lane '+i);
          assert(Math.abs(model.x-x)<1,'model position');
        }
      });
    };
    for(const mode of ['full','sparse','classic','gap']){
      if(process.env.CASES&&!process.env.CASES.split(',').includes(mode))continue;
      await p.setViewportSize(mode==='full'?{width:390,height:844}:mode==='sparse'?{width:320,height:480}:{width:375,height:667});
      await p.goto(url,{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>typeof launchSeat==='function'&&typeof S!=='undefined'&&!!S);
      await wait(880);
      await p.evaluate(mode=>{
        _getS();S.settings.music=false;S.settings.ambience=false;S.totalWins=1;S.pendingMatch=null;
        S.settings.reducedMotion=mode==='sparse';
        const r=S.run=_freshRun();
        r._p12CardsConverted=true;r.houseRule=mode==='full'?'deep':'classic';
        const cards=mode==='full'?['steady_hand','last_laugh','transmute','short_fuse']:
          mode==='classic'?['transmute','steady_hand','double_or_nothing']:['steady_hand','transmute'];
        r.fcards=cards.map(id=>({id,tier:id==='steady_hand'?2:1}));
        r.dice=['silver','bone','jade','iron','bone','amber'];r.starter='amber';
        r.dieEnch=[null,{t:'snare',face:1},null,null,{t:'fog',face:5},null];
        if(mode==='full'||mode==='gap')r.cards[0]='grogs_flask';
        _ensureNight();save();showScreen('gauntlet');
      },mode);
      await wait(1000);
      await tap(pouch);
      await wait(480);
      const expect=await loadout(),order=expect.cards.map(c=>c.id);
      if(expect.trophy)order.push(expect.trophy);
      const swap=(l,a,b)=>{[l[a],l[b]]=[l[b],l[a]];};
      const dice=(a,b)=>{swap(expect.dice,a,b);swap(expect.marks,a,b);};
      const cards=(a,b)=>{
        swap(order,a,b);
        const all=expect.cards;
        expect.cards=order.filter(id=>id!==expect.trophy).map(id=>all.find(c=>c.id===id));
        const i=order.indexOf(expect.trophy);
        expect.at=i<0||i===order.length-1?null:i;
      };
      assert.equal(expect.marks[1]?.t,'snare');assert.equal(expect.marks[4]?.t,'fog');
      await check(expect,order);
      const print=await ctl('.loCard').first().boundingBox();
      assert(print.height>print.width,'card squashed in perspective');
      await shot(mode+'-before');
      if(mode==='full'){
        await drag(die(0),die(3),{cancel:webkitRun?'blur':'touch'});
        await drag(card('steady_hand'),card('transmute'),{mouse:true,cancel:'escape'});
        await drag(card('short_fuse'),die(2),{over:false});
        await drag(die(1),card('steady_hand'),{over:false});
        await drag(card('grogs_flask'),card('last_laugh'),{pic:'trophy'});
        cards(4,1);await check(expect,order);
        await drag(die(1),die(4),{pic:'lane'});
        dice(1,4);await check(expect,order);
        await tap(die(1));
        assert.equal(await inspect(),1);
        assert.match(await ctl('#loFocusPanel').innerText(),/Fog/i);
        await tap('#loFBack');
      }
      if(mode==='gap'){
        await drag(card('grogs_flask'),card('steady_hand'));
        cards(2,0);await check(expect,order);
        await tap('#loBack');await tap(pouch);await wait(430);
        assert(await ctl('.loSlot:nth-child(2)').count());
        await check(expect,order);
        await drag(card('grogs_flask'),card('transmute'));
        cards(0,1);await check(expect,order);
        await drag(card('grogs_flask'),card('steady_hand'));
        cards(1,2);await check(expect,order);
      }
      if(mode==='sparse')await drag(card('transmute'),'.loSlot',{over:false});
      await drag(card('steady_hand'),card('transmute'),{pic:mode+'-card'});
      cards(order.indexOf('steady_hand'),order.indexOf('transmute'));
      await check(expect,order);
      await drag(die(5),die(0),{pic:mode+'-die'});
      dice(5,0);await check(expect,order);
      await drag(die(4),die(2),{mouse:true});dice(4,2);
      await check(expect,order);
      await tap(card('steady_hand'));
      assert.equal(await inspect(),1);
      assert.match(await ctl('#inspectCard').innerText(),/Steady Hand/i);
      await tap('#inspectCard button');
      await ctl(die(5)).press('ArrowRight');
      await ctl(die(0)).press('ArrowRight');
      dice(0,1);
      await ctl(card(order[0])).press('ArrowRight');cards(0,1);
      await wait(350);await check(expect,order);
      await shot(mode+'-after');
      await tap('#loBack');
      await p.reload({waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>typeof S!=='undefined'&&!!S);
      await wait(850);
      await p.evaluate(()=>showScreen('gauntlet'));
      await wait(850);await tap(pouch);await wait(350);
      await check(expect,order);
      await tap('#loBack');
      await p.evaluate(()=>{
        _randomSeed=()=>107735;
        const n=S.run.night;launchSeat(n.handicapSeat===0?1:0);
      });
      await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
      await wait(860);
      const match=await p.evaluate(()=>({dice:G.matchDice,marks:G._enchArr,cards:G.pF.map(({id,tier})=>({id,tier}))}));
      assert.deepEqual(match.dice,expect.dice);
      assert.deepEqual(match.marks,expect.marks);
      assert.deepEqual(match.cards,expect.cards);
      assert.deepEqual(await ids('#famRowP .fcv'),order,'table hand order');
      await tap('#btnRoll');
      await p.waitForFunction(()=>G?.phase==='choosing');
      await wait(600);
      const rolled=await p.evaluate(()=>G.pool.map(d=>({lane:d.lane,mat:d.mat,mark:d.ench||null})));
      assert.deepEqual(rolled,expect.dice.map((mat,lane)=>({lane,mat,mark:expect.marks[lane]})));
      await shot(mode+'-roll');
      await p.evaluate(()=>openMatchMenu());
      await wait(460);
      assert.deepEqual(await ids('#matchMenuCards .fcv'),order,'menu order');
      console.log(mode,order.join(' '),'| lanes',expect.dice.join(' '));
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
