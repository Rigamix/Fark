'use strict';
// Uses an isolated save, purchases the real offers, then exercises projected
// animation on live 3D dice. SCREEN_DIR opts into reference frames.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const fallback=process.env.NO_GL==='1';
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
const pic=(page,name)=>process.env.SCREEN_DIR&&page.screenshot({path:require('node:path').join(process.env.SCREEN_DIR,'sign-'+(fallback?'css-':process.env.WEBKIT?'wk-':'')+name+'.png')});
(async()=>{
  const browser=process.env.WEBKIT?await webkit.launch({headless:true}):await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,
    args:[fallback?'--disable-webgl':'--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{
    const errors=[];
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});
    p.on('console',e=>{if(fallback&&e.text()==='THREE.WebGLRenderer: Error creating WebGL context.')return;
      if(e.type()==='error'){console.log(e.text());errors.push(e.text().slice(0,160))}});
    p.setDefaultTimeout(15000);
    const wait=t=>p.waitForTimeout(t);
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof launchBossMatch==='function'&&typeof S!=='undefined'&&!!S);
    await wait(850);
    const signs=await p.evaluate(()=>{
      _getS();S.settings.music=false;S.settings.ambience=false;S.pendingMatch=null;
      S.run=_freshRun();S.run.markSeed=690113;S.run.dice=Array(6).fill('bone');S.run.fcards=[];S.run.gold=8000;S.run.dieEnch=Array(6).fill(null);
      _ensureNight();save();_gbShopTab='ench';showScreen('shop');
      return Object.keys(FK_ENCH_ICONS);
    });
    await wait(900);assert.equal(signs.length,8);
    await p.waitForFunction(()=>[...document.querySelectorAll('.stEnchIcon')].filter(im=>im.naturalWidth>=256).length===8);
    const shelf=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.stEnch[data-enchant]')].map(el=>{
      const k=el.dataset.enchant,f=_counterFace(k);
      if(el.querySelector('.stEnchIcon').getAttribute("src")!==FK_ENCH_ICONS[k])throw Error('Wrong shelf artwork '+k);
      return [k,f];
    })));
    assert.deepEqual([...new Set(Object.values(shelf).filter(Boolean))].sort(),[1,5]);
    await pic(p,'shop');
    for(let i=0;i<signs.length;i++){
      const id=signs[i],slot=i%6;
      if(i===6)await p.evaluate(()=>{S.run.dieEnch=Array(6).fill(null);_gbShop(false)});
      await p.locator('.stEnch[data-enchant="'+id+'"]').tap();
      await p.waitForFunction(id=>window.FarkSigns?.faces({t:id,face:_stEnchQuote?.face})&&document.getElementById('stEnchPickIcon')?.naturalWidth>=256,id);
      assert.equal(await p.evaluate(()=>_stEnchQuote.face),shelf[id]);
      const plain=()=>p.evaluate(k=>document.querySelector('#stEnchPickIcon').getAttribute('src')===FK_ENCH_ICONS[k],id);
      assert(await plain(),'Standalone icon must be plain before purchase');
      assert((await p.locator('#stEnchPickHint').innerText()).includes(shelf[id]?'marked '+shelf[id]:'every face'));
      await p.locator('.stPickDie[data-i="'+slot+'"]').tap();
      if(id==='ward'||id==='break'){await wait(430);await pic(p,'offer-'+id)}
      await p.locator('#stEnchBuy').tap();
      if(id==='ward'){
        await wait(260);
        const stamp=await p.evaluate(i=>{
          const canvas=document.querySelector('.st-inscription');
          if(!canvas)return false;
          const chip=document.querySelector('.stPickDie[data-i="'+i+'"] .d3chip');
          const a=canvas.getBoundingClientRect(),b=chip.getBoundingClientRect();
          return a.width>0&&a.width<innerWidth*.5&&Math.abs(a.x+a.width*.5-b.x-b.width*.5)<2;
        },slot);
        assert(stamp,'The painted mark missed the turning die');
        await pic(p,'apply');
      }
      await p.waitForFunction(()=>document.getElementById('stEnchPickPrice').textContent.startsWith('Die '));
      const result=await p.evaluate(slot=>[S.run.dieEnch[slot].t,document.querySelectorAll('#stEnchPick canvas,.st-inscription').length],slot);
      assert.deepEqual(result,[id,0]);
      assert(await plain(),'Only the actual die gets the printed number after purchase');
      assert.equal(await p.evaluate(slot=>S.run.dieEnch[slot].face??null,slot),shelf[id]);
      if(i===5||i===7)await pic(p,'bought-'+id);
      await p.locator('#stEnchPickCancel').tap();
      assert.deepEqual(errors,[]);
    }
    console.log('All eight offers loaded and inscribed.');
    await p.waitForFunction(()=>FarkSigns.hearth()&&FarkSigns.get('quicksilver'));
    const prints=await p.evaluate(async()=>{
      const ids=Object.keys(window.FK_ENCH_ICONS);
      const pairs=ids.flatMap(t=>(t==='quicksilver'?[1,2,3,4,5,6]:[1,5]).map(face=>[t,face]));
      return Promise.all(pairs.map(async([t,f])=>{
        const img=new Image();img.src=FarkSigns.url(t,f);await img.decode();
        if(img.naturalWidth!==256||img.naturalHeight!==256)throw Error(t+' '+f);
        return img.src;
      }));
    });
    assert.equal(new Set(prints).size,20,'Every number needs a distinct painted face');
    await p.evaluate(()=>{
      S.run=_freshRun();S.run.inGauntlet=true;S.run.points=2;S.pendingMatch=null;
      S.run._p12CardsConverted=true;S.run.fcards=[{id:'steady_hand',tier:1}];
      S.run.dice=Array(6).fill('bone');S.run.dieEnch=['tithe','ward','snare','break','snuff',null].map(t=>t&&({t,face:1}));
      _randomSeed=()=>107735;launchBossMatch();
    });
    await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
    await wait(600);
    await p.evaluate(()=>{_diceRandom=()=>0;});
    await p.locator('#btnRoll').tap();
    await p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die')&&G.pool.length===6);
    await wait(540);await pic(p,'rolled');
    if(fallback)assert(await p.evaluate(()=>G.pool.filter(_dieIsIcon).every(d=>Math.abs(d.el._d3.spin-360*Math.round(d.el._d3.spin/360))<=45.01)),
      'A marked face was left turned sideways');
    // Read the real materials at phone size, including the wild and the
    // repeated faces of Iron and Lead. Restore this throw before exercising it.
    const looks=[
      ['tithe','ward','snare','break','trade','snuff'],
      ['fog','quicksilver','snuff','trade','snare','ward'],
      ['tithe','break','fog','quicksilver','quicksilver','quicksilver']
    ];
    await p.waitForFunction(()=>Object.keys(FK_ENCH_ICONS).every(t=>[1,5].every(face=>FarkSigns.faces({t,face}))));
    for(const [n,row] of looks.entries()){
      await p.evaluate(({n,row})=>{
        const vals=[[1,5,1,5,1,5],[5,1,1,5,5,1],[5,1,1,6,5,3]][n];
        const mats=['obsidian','starstone','silver','jade','iron','lead'];
        for(const d of G.pool){
          const i=d.lane,t=row[i],e=t==='quicksilver'?{t}:{t,face:vals[i]};
          _tradePaint(d,mats[i],e);
          _setDieVal(d,vals[i],{imprint:true});
        }
      },{n,row});
      await wait(245);
      await pic(p,'mixed-'+n);
    }
    await p.evaluate(()=>{
      for(const d of G.pool){
        _tradePaint(d,'bone',G._enchArr[d.lane]);
        _setDieVal(d,1,{imprint:true});
      }
    });
    await wait(160);
    // Trade must actually repaint the material and the pips at the settled pose.
    const skins=await p.evaluate(()=>{
      const d=G.pool[5],die=D3X._dieOfChip(d.el),model=die?.obj;
      const pose=()=>model&&[...model.position.toArray(),...model.quaternion.toArray()].join(',');
      const start=pose(),count=model?.children.length;
      let last;
      return ['amber','jade','bone'].map(mat=>{
        _tradePaint(d,mat,null);
        if(d.mat!==mat||d.el._trueMat!==mat)return false;
        if(!model)return true;
        let map;
        model.userData.body.traverse(o=>{if(o.isMesh)map=o.material.userData.liveMap});
        const ok=die.mat===mat&&die.obj===model&&count===model.children.length&&pose()===start&&!!map&&map!==last;
        last=map;return ok;
      });
    });
    assert.deepEqual(skins,[true,true,true],'Trade retained the previous skin or moved the die');
    await p.evaluate(()=>{
      window.paintLog=[];window.wingTrace=[];
      const ink=FarkMarks.inlays.paint;
      FarkMarks.inlays.paint=(ctx,item,surface)=>{
        const drew=ink(ctx,item,surface);
        if(drew&&item.t>0)paintLog.push(item.kind);
        if(drew&&item.kind==='mercury'&&!item.enchant)
          wingTrace.push([item.b.w,item.landing?.x,item.landing?.y]);
        return drew;
      };
    });
    const play=async (name,ids,actor='p')=>{
      const kinds=await p.evaluate(({ids,actor})=>{
        for(const [lane,t] of ids.entries()){
          if(!t)continue;
          const opts={enchant:true,actor,duration:1250,
            trade:t==='trade'?{mine:'bone',theirs:'jade'}:null};
          FarkMarks.play(FarkMarks.brands[t],G.pool[lane].el,opts);
        }
        return ids.filter(Boolean).map(t=>FarkMarks.brands[t]);
      },{ids,actor});
      await wait(440);await pic(p,name+'-lift');await wait(275);await pic(p,name+'-settle');
      await wait(820);
      const painted=await p.evaluate(()=>[...new Set(paintLog.splice(0))]);
      console.log(name,painted);
      for(const kind of kinds)assert(painted.includes(kind),'Missing '+kind);
      assert.deepEqual(errors,[]);
    };
    await play('row1',['tithe','ward','snare','break','snuff']);
    if(fallback){
      const stamps=await p.evaluate(()=>G.pool.map(({el})=>{
        if(el._d3._d3xOwned)throw Error('Expected CSS die');
        return el._d3.faces.flatMap((f,i)=>f.el.classList.contains('d3-ench')?[D3.PLACE[i].img+1]:[]);
      }));
      assert.deepEqual(stamps,[[1],[1],[1],[1],[1],[]]);
      const placement=await p.evaluate(()=>G.pool.map(({el},i)=>{
        const original=el._ench;
        el._ench={t:'snuff',face:i%2?5:1};D3._paint(el._d3);
        const bare=FarkBone.cssFaces('bone',getDie('bone')?.faces,D3X.PIP,D3X.MATCOL.bone);
        const changed=el._d3.faces.flatMap((f,j)=>{
          const n=D3.PLACE[j].img;
          const stamped=f.el.classList.contains('d3-ench');
          const numbered=f.el.style.backgroundImage.includes(bare[n]);
          if(stamped===numbered)throw Error('Bad face backing '+n);
          return stamped?[n+1]:[];
        });
        el._ench=original;D3._paint(el._d3);
        return changed;
      }));
      assert.deepEqual(placement,[[1],[5],[1],[5],[1],[5]]);
      await p.evaluate(()=>{G._pMist=[{lane:1,kind:'fog'}];paintLog.length=0;FarkOpponent.fog()});
      await wait(560);await pic(p,'veiled');
      assert(await p.evaluate(()=>paintLog.includes('mist')&&document.querySelectorAll('.fp-pin._fog.veiled').length===1));
      await p.evaluate(()=>{FarkOpponent.clearFog();FarkPlay.paint()});
      await wait(480);
    }
    await p.evaluate(()=>{
      for(const [i,t] of ['fog','ward','quicksilver'].entries()){
        const d=G.pool[i],chip=d.el;
        d.ench=G._enchArr[i]=t==='quicksilver'?{t}:{t,face:1};
        chip._ench=chip._d3.ench=d.ench;
        if(chip._d3._d3xOwned)D3X._rebrand(D3X._dieOfChip(chip));
        else D3._paint(chip._d3);
      }
    });
    await wait(450);
    await pic(p,'rolled2');
    await play('row2',['fog','trade','quicksilver']);
    await play('rival-trade',[null,null,null,'trade'],'o');
    await wait(580);
    assert.equal(await p.evaluate(()=>document.querySelectorAll('#tableMarks').length),0,'Lingering marks');
    await p.emulateMedia({reducedMotion:'reduce'});
    await play('quiet',['fog','trade','quicksilver']);
    await p.emulateMedia({reducedMotion:'no-preference'});
    const viewport=()=>p.evaluate(()=>{
      const root=document.querySelector('#screen-match');
      return {root:[root.scrollLeft,root.scrollTop],body:[document.body.scrollLeft,document.body.scrollTop],
        document:[scrollX,scrollY],zoom:visualViewport.scale,
        offsets:[visualViewport.offsetLeft,visualViewport.offsetTop],
        shifted:[...document.querySelectorAll('#screen-match,#screen-match *')].filter(n=>n.scrollTop||n.scrollLeft).map(n=>[n.id||n.className,n.scrollTop,n.scrollLeft])};
    });
    const before=await viewport();
    await p.evaluate(()=>{
      for(const i of [0,5]){
        const d=G.pool[i],chip=d.el;
        d.ench=G._enchArr[i]={t:'quicksilver'};
        chip._ench=chip._d3.ench=d.ench;
        if(chip._d3._d3xOwned)D3X._rebrand(D3X._dieOfChip(chip));
        else D3._paint(chip._d3);
      }
      G._pSnares=[{lane:5,kind:'snare'}];
      _iconFire(G.pool[1],'p');
      _paintQuick();
    });
    await wait(530);await pic(p,'wings');
    const wing='.fp-pin.wing';
    assert.equal(await p.locator(wing+':visible').count(),3);
    await p.evaluate(()=>{
      paintLog.length=0;wingTrace.length=0;
      // This snared die already has a pose, as it would on restore.
      // The free reroll must fly over the same loop and return into it.
      const knot=document.querySelector('.fp-noose.near[data-lane="5"]');
      const x=parseFloat(knot.style.left),y=parseFloat(knot.style.top);
      const watch=window.knotTrace={lifted:false,drift:0};
      const check=()=>{
        watch.lifted||=!knot.matches('.over');
        watch.drift=Math.max(watch.drift,Math.hypot(parseFloat(knot.style.left)-x,parseFloat(knot.style.top)-y));
        if(!watch.stop&&knot.isConnected)requestAnimationFrame(check);
      };
      check();
    });
    await p.locator(wing+'[data-lane="5"]').tap();
    await p.waitForFunction(()=>G.phase==='choosing'&&G._qsUsed.length===1&&_playerCanAct('die'));
    assert.deepEqual(await p.evaluate(()=>G._qsUsed.map(e=>G._enchArr.indexOf(e))),[5]);
    assert(await p.evaluate(()=>paintLog.includes('mercury')),'Reroll missed its painted wings');
    await wait(90);
    const wings=await p.evaluate(()=>({
      trap:Object.assign(knotTrace,{stop:true}),
      widths:new Set(wingTrace.map(t=>t[0])).size,
      landings:new Set(wingTrace.filter(t=>t[1]!=null).map(t=>t.slice(1).join(','))).size,
      landed:!!document.querySelector('.fp-noose.near.over[data-lane="5"]')
    }));
    assert(wings.trap.lifted&&wings.trap.drift<5&&wings.landed&&wings.widths===1&&wings.landings<=1,'Moving reroll anchor '+JSON.stringify(wings));
    await p.waitForFunction(()=>document.querySelectorAll('.fp-pin.wing').length===2);
    await p.locator(wing+'[data-lane="0"]').tap();
    await p.waitForFunction(()=>G.phase==='choosing'&&G._qsUsed.length===2&&_playerCanAct('die'));
    assert.deepEqual(await p.evaluate(()=>G._qsUsed.map(e=>G._enchArr.indexOf(e))),[5,0]);
    await wait(420);await pic(p,'wing');
    const after=await viewport();
    assert.deepEqual(after,before,'Reroll moved the board '+JSON.stringify({before,after}));
    // Commit four symbols through the real roll button. The dedicated
    // inlay probes above cover the illustrations but cannot prove the
    // marks survive an actual throw or that only one coin was paid.
    const bank=await p.evaluate(()=>{
      G._wardArmed=false;G._castEnch=[];G._pSnares=[];FarkTable.unpin();
      const stamps=['tithe','ward','snare','fog',null,'quicksilver'];
      for(const d of G.pool){
        const chip=d.el, t=stamps[d.lane];
        if(d.sel)toggleDie(d);
        const v=[1,5,1,5,1,4][d.lane];
        d.ench=G._enchArr[d.lane]=t?t==='quicksilver'?{t}:{t,face:v}:null;
        chip._ench=chip._d3.ench=d.ench;chip.classList.remove('brand-spent');
        if(chip._d3._d3xOwned)D3X._rebrand(D3X._dieOfChip(chip));
        else D3._paint(chip._d3);
        _setDieVal(d,v,{imprint:true});
      }
      for(const d of G.pool.filter(d=>d.lane<5))toggleDie(d);
      paintLog.length=0;
      const plan=_planKeep(_splitIcons(G.pool.filter(d=>d.sel)));
      if(!plan.legal||plan.pts!==1100)throw Error('Expected a triple and two 5s, got '+plan.pts);
      return S.run.gold;
    });
    const lineBefore=await p.evaluate(()=>document.getElementById('throwLine').getBoundingClientRect().top);
    await wait(300);await pic(p,'targets');
    const previews=await p.locator('.fp-pin.preview.aim-away').evaluateAll(nodes=>
      nodes.map(n=>[n.dataset.lane,n.dataset.mat,n.getAttribute('aria-label')]));
    assert.deepEqual(previews.map(v=>v[0]).sort(),['2','3']);
    for(const [,mat,label] of previews)assert(mat&&label.includes('targets your rival’s '+mat+' die'));
    await p.locator('#btnRoll').tap();
    await wait(360);await pic(p,'committed');
    assert.equal(await p.locator('.fp-pin.preview').count(),0,'Stale selections during the next throw');
    await p.waitForFunction(()=>G.phase==='choosing'&&G.turnRollCount===2&&_playerCanAct('die'));
    const cast=await p.evaluate(()=>({paid:S.run.gold,ward:G._wardArmed,used:G._castEnch.map(e=>e.t).sort(),
      seen:[...new Set(paintLog)],lanes:_lmLive().map(m=>[m.t,m.lane])}));
    console.log('Real keep',cast);
    assert.equal(cast.paid,bank+20);assert(cast.ward);
    assert.deepEqual(cast.used,['fog','snare','tithe','ward']);
    assert.deepEqual(cast.lanes,[['_snare',2],['_fog',3]]);
    for(const kind of ['rope','mist','coin','shield'])assert(cast.seen.includes(kind),kind+' did not animate on keep');
    await wait(400);await pic(p,'held');
    // Check the rendered row after committing. The fallback used to
    // insert a second pile and push this turn's points behind the hand.
    const layout=await p.evaluate(()=>{
      const rect=id=>document.getElementById(id).getBoundingClientRect();
      return {row:rect('throwLine').top,score:document.getElementById('keptTotal').textContent,
        expected:G.turnPts.toLocaleString(),gap:rect('famRowP').top-rect('keptTotal').bottom,
        duplicate:document.querySelectorAll('#keptTray .die').length};
    });
    assert(Math.abs(layout.row-lineBefore)<1&&layout.gap>0&&!layout.duplicate,JSON.stringify(layout));
    assert.equal(layout.score,layout.expected);
    const tell=await p.evaluate(()=>{
      const mist=document.querySelector('.fp-pin._fog:not(.preview,.veiled)');
      return [+mist.dataset.lane,getComputedStyle(mist,'::before').animationName,getComputedStyle(mist,'::after').animationName];
    });
    assert.deepEqual(tell,[3,'fp-billow','fp-shallows']);
    await p.evaluate(()=>{showScreen('gauntlet')});await wait(450);
    assert.equal(await p.locator('#tableMarks,.fp-rail .fp-pin,.fp-vapour,.fp-noose').count(),0);
    assert.deepEqual(errors,[]);
    console.log('Projected prints, reduced motion and cleanup passed.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
