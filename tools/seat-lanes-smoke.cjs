// Exercise lane planning before sitting down in an isolated profile.
// Usage: node tools/seat-lanes-smoke.cjs http://127.0.0.1:8080/fark_proto.html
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
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    await require('./mute-test-page.cjs')(p);
    const client=webkitRun?null:await p.context().newCDPSession(p);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(15000);
    const wait=ms=>p.waitForTimeout(ms);
    const ctl=s=>p.locator(s);
    const tap=async s=>{await ctl(s).tap();await wait(360)};
    const shot=async name=>process.env.SCREEN_DIR&&p.screenshot({path:require('node:path').join(process.env.SCREEN_DIR,'seat-'+(webkitRun?'wk-':'')+(process.env.NO_GL?'css-':'')+name+'.png')});
    const center=async s=>{
      const r=await ctl(s).boundingBox();
      assert(r,'Missing '+s);
      return [r.x+r.width/2,r.y+r.height/2];
    };

    const touch=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:x==null?[]:[{x,y,id:1}]});
    const own=i=>'.kit-row [data-slot="'+i+'"]';
    const panel='#ptPanelSheet',boss='#bossPeekContent';
    const state=()=>p.evaluate(()=>{
      const r=S.run,props=r=>[r.dice,r.dieEnch,r.gold,r.fcards,r.night.roster,r.night.seatsPlayed];
      return {dice:r.dice,marks:r.dieEnch,saved:props(JSON.parse(localStorage.getItem(FK_SAVE_KEY)).run),current:props(r)};
    });
    async function prepare(mode,width,height){
      await p.setViewportSize({width,height});
      await p.goto(url,{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>typeof launchSeat==='function'&&typeof S!=='undefined'&&!!S);
      await wait(620);
      await p.evaluate(mode=>{
        _getS();S.settings.music=false;S.settings.ambience=false;S.totalWins=1;S.pendingMatch=null;
        S.settings.reducedMotion=mode==='keeps';
        const r=S.run=_freshRun();r.tier=1;
        r._p12CardsConverted=true;r.gold=620;r.starter='amber';
        r.fcards=[{id:'steady_hand',tier:2}];
        r.dice=['silver','bone','jade','iron','bone','amber'];
        r.dieEnch=[null,{t:'snare',face:1},null,null,{t:'fog',face:5},null];
        if(mode==='sealed')r.dieEnch[5]={t:'trade',face:5};
        if(mode==='keeps'){r._fkArmed=true;r.fcards.push({id:'for_keeps',tier:1});}
        if(mode==='boss')r.points=TIERS[r.tier].pointsNeeded;
        _ensureNight();
        const n=r.night;
        n.handicapSeat=1;n.sealTell='last_call';
        for(const pat of n.roster){
          pat.dice=['lucky','flint','bone','bone','iron','bone'];
          pat.dieEnch=[null,{t:'snuff',face:5},null,null,null,null];
        }
        _randomSeed=()=>107735;
        save();showScreen('gauntlet');
      },mode);
      await wait(950);
    }
    async function open(mode){
      if(mode==='boss'||mode==='locked')await tap('#ptBossName');
      else await tap('#ptCards .place:nth-child('+(mode==='sealed'?2:1)+') .ptcard');
      await wait(440);
      // The panel enters from below. A busy browser may not have drawn
      // the first frame until several ticks after the initiating tap.
      await p.evaluate(async selector=>{
        const p=document.querySelector(selector);
        await Promise.allSettled((p?.getAnimations()||[]).filter(a=>a.effect?.getTiming().iterations===1).map(a=>a.finished));
      },(mode==='boss'||mode==='locked')?'#bossPeekPanel':'#ptPanel');
    }
    async function inspect(root){
      const item=root===boss?'.bp-go':'#ptBtnSit';
      const btn=root+' .kit-toggle';
      const rects=await p.evaluate(([btn,item])=>{
        const bounds=q=>document.querySelector(q)?.getBoundingClientRect().toJSON();
        return [bounds(btn),bounds(item),bounds(btn.includes('boss')?'#bossPeekPanel .painted-sheet-close':'#ptBtnClose')];
      },[btn,item]);
      const [left,right,close]=rects;
      assert(Math.abs(left.width/left.height-360/238)<.01,'icon button ratio');
      if(right){
        assert(Math.abs(right.width/right.height-729/194)<.01,'Sit Down ratio');
        assert(Math.abs(right.y+right.height/2-left.y-left.height/2)<1);
        assert(left.right+2<right.left&&(right.right<close.left+close.width*.25||right.bottom<close.top),'actions overlap');
      }
      if(root===boss){
        const rule=await ctl('.bp-rule span').boundingBox(),target=await ctl('.bp-target').boundingBox();
        assert(target.y-rule.y-rule.height>5,'rule runs into the target');
        assert(left.y-target.y-target.height>8,'target runs into the buttons');
        assert(close.top-left.bottom>5,'close touches action row');
      }
      await tap(btn);
      assert.equal(await ctl(btn).getAttribute('aria-expanded'),'true');
      if(right){const current=await ctl(item).boundingBox();for(const k in current)assert(Math.abs(current[k]-right[k])<1,"Sit Down moved "+k+" "+right[k]+" to "+current[k]);}
      await check(root);
    }
    async function check(root){
      const {dice,marks,current,saved}=await state();
      assert.deepEqual(saved,current,'loadout persists');
      const rows=await p.evaluate(root=>{
        const q=document.querySelector(root);
        const line=sel=>[...q.querySelectorAll(sel)].map(c=>{
          const box=c.getBoundingClientRect(),d=D3X.dice.find(d=>d.chip===c);
          const mark=D3X._deckEnch(c),symbol=mark?.face||(_faceAltered(c.dataset.mat,6)?6:0);
          const axes=d&&D3X.FACE[symbol||d.val].map(axis=>new THREE.Vector3(...axis).applyQuaternion(d.obj.quaternion));
          const up=axes?.[1],front=axes?.[2],css=c.querySelector('.die')?._d3;
          return {symbol,yUp:up?.y,zFront:front?.z,cssFace:css?.readFace,face:c._ench?.face||0,mat:c.dataset.mat,x:box.x+box.width/2,y:box.y+box.height/2,lane:c.dataset.slot,
            label:c.ariaLabel||c.getAttribute('aria-label'),model:d&&{mat:d.mat,top:d.top,on:d.obj.visible},
            fallback:!!c.querySelector('.die .d3die')};
        });
        return [line(':is(#ptvDice,.bp-tray) .d3chip'),line('.kit-row .loDie')];
      },root);
      assert(rows.every(row=>row.length===6));
      for(const [i,cell] of rows[1].entries()){
        assert.equal(cell.mat,dice[i]);assert.equal(+cell.lane,i);assert(cell.label.startsWith('Lane '+(i+1)+' '));
        const opposing=rows[0][i];
        assert(Math.abs(cell.x-opposing.x)<1,'column alignment '+i);
        assert(opposing.y<cell.y);
        for(const c of [cell,opposing]){
          if(c.model){
            assert.equal(c.mat,c.model.mat);
            assert(c.model.on);
            const expected=Math.cos(29*Math.PI/180);
            assert(Math.abs(c.zFront-expected)<.002,'uniform front tilt '+JSON.stringify(c));
            if(c.symbol)assert(Math.abs(c.yUp-expected)<.002,'upright glyph '+c.mat);
            assert.equal(c.model.top,c===cell?marks[i]?.face||0:c.face);
          }else{
            assert(c.fallback&&!!(process.env.NO_GL||webkitRun),'missing '+i);
            if(c.symbol)assert.equal(c.cssFace,c.symbol);
          }
        }
      }
      return rows[0].map(o=>o.mat);
    }
    async function drag(from,to,{cancel=false,miss=false,pic,mouse=webkitRun}={}){
      const before=await state(),a=await center(own(from));
      const b=await center(miss?'.kit-open :is(#ptvDice,.bp-tray) .d3chip:nth-child('+(to+1)+')':own(to));
      if(mouse){await p.mouse.move(...a);await p.mouse.down();}else await touch('Start',...a);
      for(let i=1;i<=8;i++){
        const xy=a.map((v,j)=>v+(b[j]-v)*i/8);
        if(mouse)await p.mouse.move(...xy);else await touch('Move',...xy);
      }
      await wait(160);
      assert.equal(await ctl('.kit-lift').count(),1,'lift');
      assert.equal(await ctl('.kit-target').count(),Number(!miss));
      assert.equal(await ctl('.kit-opposite').count(),Number(!miss));
      if(!miss){
        assert.equal(await ctl(own(to)+'.kit-target').count(),1);
        assert.equal(await ctl('.kit-opposite:nth-child('+(to+1)+')').count(),1);
      }
      assert.deepEqual(await state(),before,'no writes in flight');
      if(pic)await shot(pic);
      if(cancel==='escape')await p.keyboard.press('Escape');
      if(cancel==='blur')await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
      if(mouse)await p.mouse.up();else await touch(cancel==='touch'?'Cancel':'End');
      await wait(300);
      assert.equal(await ctl('.kit-open').count(),1,'panel closed accidentally');
      assert.equal(await ctl('.kit-lift,.kit-target,.kit-opposite').count(),0,'drag not cleared');
      assert.equal(await ctl('#inspectCard,.pt-focus').count(),0,'drag opened inspection');
      const after=await state();
      if(!cancel&&!miss)for(const arr of before.current.slice(0,2))[arr[from],arr[to]]=[arr[to],arr[from]];
      assert.deepEqual(after.current,before.current,'only player positions and marks can change');
    }

    const cases={sealed:[390,844],boss:[375,667],keeps:[320,568],locked:[320,480]};
    for(const [mode,dims] of Object.entries(cases)){
      if(process.env.CASES&&!process.env.CASES.split(',').includes(mode))continue;
      const root=mode==='boss'||mode==='locked'?boss:panel,toggle=root+' .kit-toggle';
      const close=root===boss?'#bossPeekPanel .painted-sheet-close':'#ptBtnClose';
      console.log('Seat',mode,dims.join('x'));
      await prepare(mode,...dims);
      await open(mode);
      await shot(mode+'-initial');
      await inspect(root);
      await shot(mode+'-open');
      const rival=await check(root);
      if(mode==='sealed'){
        await tap('#ptvDice .d3chip:nth-child(2)');
        assert.match(await ctl('#ptFocusPanel').innerText(),/Snuff/i);
        assert.equal(await ctl('#ptFocusPanel .rule-rival').innerText(),await p.evaluate(()=>window._ptCurSt.name));
        assert.match(await ctl('#ptFocusPanel').innerText(),/block your Bone/);
        await shot('snuff-detail');
        await tap('#ptFBack');
        await wait(400);
        await check(root);
        await drag(1,3,{cancel:webkitRun?'blur':'touch'});
        await drag(5,2,{cancel:'escape',mouse:true});
        await drag(2,3,{miss:true});
      }else if(root===boss){
        await tap('.bp-tray .d3chip:nth-child(2)');
        await tap('#inspectCard button');
        await wait(400);
      }
      await drag(1,4,{pic:mode+'-drag'});
      if(mode!=='keeps'){
        assert.equal(await ctl('.kit-pair').count(),2);
        assert.match(await ctl('.kit-hint').innerText(),/^Snare targets /);
        if(mode==='sealed')assert.equal(await ctl('.kit-hint').innerText(),'Snare targets Iron');
        await shot(mode+'-paired');
      }
      await check(root);
      await tap(own(1));
      assert.match(await ctl('#inspectCard').innerText(),/Fog/i);
      await tap('#inspectCard button');
      await wait(300);
      await drag(5,2,{mouse:true});
      if(mode==='sealed'){
        assert.equal(await ctl('.kit-hint').innerText(),'Trade Amber for Bone');
        assert.match(await ctl(own(2)).getAttribute('aria-label'),/Trade Amber for Bone/);
        await shot('trade');
        await tap(own(2));
        assert.match(await ctl('#inspectCard').innerText(),/Trade Amber for Bone/);
        await shot('trade-detail');
        await tap('#inspectCard button');
        await p.waitForFunction(()=>!document.querySelector('.kit-pair'));
        assert.equal(await ctl('.kit-hint').innerText(),'Drag your dice to swap');
      }
      await check(root);
      if(mode==='keeps'){
        assert.equal(await ctl(own(2)+'.kit-risk').count(),1);
        assert.match(await ctl('.kit-hint').innerText(),/Amber/i);
        await tap(toggle);
        assert.match(await ctl('#ptvFan .pt-prize b').innerText(),/Amber/i);
        await inspect(root);
      }
      if(mode==='locked'||mode==='sealed'){
        await ctl(own(0)).focus();
        await p.keyboard.press('ArrowRight');await wait(300);
        assert.equal((await state()).dice[1],'silver');
        if(mode==='sealed'){
          await tap('#ptvDice .d3chip:nth-child(2)');
          assert.match(await ctl('#ptFocusPanel').innerText(),/block your Silver/);
          await tap('#ptFBack');await wait(400);
        }
        await check(root);
        const prev=await state();
        await tap(close);
        await wait(480);
        assert.deepEqual((await state()).current,prev.current);
        if(mode==='sealed'){
          await p.reload({waitUntil:'domcontentloaded'});
          await p.waitForFunction(()=>typeof S!=='undefined'&&!!S);
          await wait(800);
          await p.evaluate(()=>{_randomSeed=()=>107735;showScreen('gauntlet');});
          await wait(900);
        }
        await open(mode);
        await inspect(root);
        assert.deepEqual((await state()).current,prev.current);
      }
      if(mode==='locked'){
        assert.equal(await ctl('.bp-go').count(),0);
        await tap(close);
        continue;
      }
      const expected=await state();
      await tap(root===boss?'.bp-go':'#ptBtnSit');
      await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
      await wait(800);
      const match=await p.evaluate(()=>({ours:G.matchDice,theirs:G.matchOppDice,marks:G._enchArr,opposing:G._oEnchArr}));
      assert.deepEqual(match.ours,expected.dice);
      assert.deepEqual(match.theirs,rival);
      assert.deepEqual(match.marks,expected.marks);
      if(root===panel)assert.equal(match.opposing[1]?.t,'snuff');
      await tap('#btnRoll');
      await p.waitForFunction(()=>G?.phase==='choosing');
      const pool=await p.evaluate(()=>G.pool.map(d=>({lane:d.lane,mat:d.mat,mark:d.ench||null})));
      assert.deepEqual(pool,expected.dice.map((mat,lane)=>({lane,mat,mark:expected.marks[lane]})));
      await shot(mode+'-roll');
      if(mode==='sealed'){
        // Exercise the same pinned tail with very different body widths and
        // heights. The curse and scores must remain above it.
        const lines=['Oh!', 'I guard wagons. Quiet work, till someone wants one.',
          'There now. Everyone loses a hand now and then, dear. Sit a while, have something warm.'];
        let anchor;
        for(const [i,line] of lines.entries()){
          await p.evaluate(text=>{DLG.say(text);clearTimeout(DLG.hideTimer);},line);
          await wait(465);
          const box=await p.evaluate(()=>{
            const by=id=>document.getElementById(id), rect=id=>by(id).getBoundingClientRect();
            const screen=rect('screen-match'), body=rect('dlgScroll'),text=rect('dlgText');
            const style=getComputedStyle(by('dlgScroll'));
            const tip=k=>parseFloat(style.getPropertyValue('--tip-'+k));
            const tailX=body.x+tip('x'),tailY=body.y+tip('y');
            return {x:(tailX-screen.x)/screen.width,y:tailY,
              gap:tailY-Math.max(rect('raceWrap').bottom,rect('tellBadge').bottom),
              width:body.width/screen.width,offset:text.y+text.height/2-body.y-body.height/2,
              lines:Math.round(text.height/parseFloat(getComputedStyle(by('dlgText')).lineHeight)),
              right:screen.right-body.right,visible:!!by('dlgScroll').querySelector('svg')};
          });
          const msg=JSON.stringify(box);
          assert(box.visible&&box.x>.14&&box.x<.19&&box.gap>=1&&box.right>=0,msg);
          assert(Math.abs(box.offset)<3,msg);
          if(!anchor)anchor=box;
          assert(Math.abs(anchor.y-box.y)<1&&Math.abs(anchor.x-box.x)<.002,msg);
          if(i===0)assert(box.width<.4,msg);
          if(i===1)assert(box.width>.8&&box.lines===1,msg);
          if(i===2)assert(box.lines===2,msg);
          await shot('speech-'+i);
        }
        // Force the busiest header with the narrowest available space. A
        // high-settling die needs clearance above the shared throw line.
        for(const height of [568,480]){
          await p.setViewportSize({width:320,height});
          await wait(240);
          await p.evaluate(text=>{
            G.oF=['retort','double_or_nothing','steady_hand','transmute'].map(id=>({id,tier:1,charges:1}));
            famRenderRow();_initTellHUD();
            DLG.say(text);clearTimeout(DLG.hideTimer);
          },lines[2]);
          await wait(480);
          const bounds=await p.evaluate(()=>{
            const rect=id=>document.getElementById(id).getBoundingClientRect();
            const body=rect('dlgScroll'),badge=rect('tellBadge'),row=rect('throwLine');
            // The words can now sit below the rule or beside it. Check
            // the actual separation from both the rule and the whole fan.
            const cards=Array.from(document.querySelectorAll('#famRowO .fcv'),c=>c.getBoundingClientRect());
            return {space:row.top-Math.max(body.bottom,badge.bottom),
              badge:Math.max(body.left-badge.right,body.top-badge.bottom),
              cards:body.top-Math.max(...cards.map(c=>c.bottom)),
              score:body.top-rect('raceWrap').bottom,right:rect('screen-match').right-body.right};
          });
          assert(bounds.space>=27&&bounds.badge>0&&bounds.cards>0&&bounds.score>=12&&bounds.right>=0,JSON.stringify(bounds));
          await shot('compact-'+height);
        }
      }
    }
    assert.deepEqual(errors,[]);
    console.log('Lane swaps, marks, saves and seat controls OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
