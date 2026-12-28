'use strict';
// Keep real dice positions, through both stopping to look at one's hand
// and starting the same deal again from a local save.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
(async()=>{
  const web=!!process.env.WEBKIT;
  const b=web?await webkit.launch({headless:true}):await chromium.launch({
    channel:process.env.BROWSER_CHANNEL||undefined,headless:true,
    args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']
  });
  try{
    const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    p.setDefaultTimeout(20000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const wait=n=>p.waitForTimeout(n);
    const shot=name=>process.env.SCREEN_DIR&&p.screenshot({path:path.join(process.env.SCREEN_DIR,(web?'wk-':'')+'printed-'+name+'.png')});
    const ready=async()=>{await p.waitForFunction(()=>typeof S!=='undefined'&&S&&typeof launchBossMatch==='function');await wait(720)};
    const settled=async()=>{
      try{
        await p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die')&&G.pool.length===6&&
          G.pool.every(d=>D3X._dieOfChip(d.el)?.phys?.q&&FarkSigns.faces(d.ench)),null,{timeout:11500});
      }catch(error){
        await shot('stuck');
        console.log('State',errors,await p.evaluate(()=>JSON.stringify({screen:_currentScreen,turn:G?.turnNum,phase:G?.phase,ready:_playerCanAct('die'),gl:D3X.ready,
          gear:S.run.dieEnch,values:G?.pool.map(d=>[d.val,d.mat,d.ench,!!D3X._dieOfChip(d.el)?.phys?.q,!!FarkSigns.faces(d.ench)])})));
        throw error;
      }
      await wait(360);
    };
    const pose=()=>p.evaluate(()=>G.pool.map(d=>{
      const m=D3X._dieOfChip(d.el),p=m.phys;
      const up=new THREE.Vector3(...D3X.FACE[d.val][1]).applyQuaternion(p.q);
      return {lane:d.lane,sel:d.sel,face:d.val,pos:[p.x,p.y,p.z],angle:Math.atan2(up.x,-up.z),
        side:m.obj.parent.scale.x*m.obj.scale.x,rot:p.q.toArray()};
    }));
    const same=async (first,selected=true)=>{
      const now=await pose();
      for(const [i,a] of first.entries()){
        const d=now[i];
        if(selected)assert.equal(d.sel,a.sel);
        assert.equal(a.face,d.face);assert.equal(a.lane,d.lane);
        assert(Math.abs(d.side-a.side)<.05,'Scale changed '+i+' '+a.side+' vs '+d.side);
        for(const key of ['rot','pos'])for(const [j,v] of a[key].entries())
          assert(Math.abs(v-d[key][j])<.00005,'Die '+i+' jumped '+key);
      }
    };
    await p.goto(url,{waitUntil:'domcontentloaded'});await ready();
    await p.evaluate(()=>{
      _getS();S.settings.music=S.settings.ambience=S.settings.sfx=false;S.pendingMatch=null;
      const r=S.run=_freshRun();
      Object.assign(r,{starter:'silver',inGauntlet:true,_p12CardsConverted:true,points:2,fcards:[{id:'steady_hand',tier:2}],
        dice:['bone','silver','jade','amber','bone','starstone'],
        dieEnch:['tithe','ward','snare','fog','trade','quicksilver'].map((t,i)=>i===5?{t}:{t,face:i%2?5:1})});
      _ensureNight();save();_randomSeed=()=>107735;launchBossMatch();
    });
    await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll')&&D3X.ready);
    await wait(620);
    await p.evaluate(()=>{
      // Exercise every rolled number, including reflections of the same
      // cube pose on either side of the table. Compare each corner set.
      const up=new THREE.Vector3(0,1,0);
      const corners=q=>{
        const pts=[];
        for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])
          pts.push(new THREE.Vector3(x,y,z).applyQuaternion(q));
        return pts;
      };
      for(let v=1;v<=6;v++)for(let a=-180;a<=180;a+=3){
        const u=new THREE.Vector3(...D3X.FACE[v][1]),n=new THREE.Vector3(...D3X.FACE[v][2]);
        const q=new THREE.Quaternion().setFromUnitVectors(n,up)
          .premultiply(new THREE.Quaternion().setFromAxisAngle(up,a*Math.PI/180));
        const fixed=q.clone().multiply(D3X._inkTurn(q,v));
        if(n.applyQuaternion(fixed).distanceTo(up)>1e-6||u.applyQuaternion(fixed).z>-.70710)throw Error('Turned print '+[v,a]);
        const old=corners(q);
        if(corners(fixed).some(p=>old.every(c=>p.distanceTo(c)>1e-5)))throw Error('Shape changed '+[v,a]);
        if(Math.abs((D3.printSpin(a+360)-a)%90)>.001)throw Error('CSS cube changed');
      }
      const vals=[1,5,1,5,1,4],nat=_enchRollM;
      window._enchRollM=(...args)=>vals.shift()||nat(...args);
    });
    await p.locator('#btnRoll').tap();await settled();
    const old=await pose();
    const degrees=old.map(d=>Math.round(d.angle*180/Math.PI));
    console.log('Landing angles',degrees,'side lengths',old.map(d=>+d.side.toFixed(2)));
    assert(degrees.every(v=>Math.abs(v)<=45));
    assert(new Set(degrees).size>=3);
    assert(Math.max(...old.map(d=>d.side))-Math.min(...old.map(d=>d.side))<.05);
    await shot('loose');
    // Change only the markings. Compare every projected edge of the actual
    // match dice, rather than their transparent CSS hit areas.
    const delta=await p.evaluate(()=>{
      const read=()=>{
        D3X.frame();
        return G.pool.flatMap(d=>{
          const b=_effectBounds(d.el);
          return [b.left,b.top,b.right,b.bottom];
        });
      };
      const marks=G.pool.map(d=>d.ench),printed=read();
      G.pool.forEach(d=>_tradePaint(d,d.mat,null));
      const bare=read();
      G.pool.forEach((d,i)=>_tradePaint(d,d.mat,marks[i]));
      const restored=read();
      return Math.max(...printed.map((v,i)=>Math.max(Math.abs(v-bare[i]),Math.abs(v-restored[i]))));
    });
    console.log('Largest shift vs plain faces in pixels',delta);
    assert(delta<.05);
    await same(old);
    for(let i=0;i<5;i++){
      const xy=await p.evaluate(i=>{const a=_effectBounds(G.pool[i].el);return [(a.left+a.right)/2,(a.top+a.bottom)/2]},i);
      await p.touchscreen.tap(...xy);await wait(125);
    }
    await wait(570);await same(old,false);
    const first=await pose();
    assert.deepEqual(first.map(d=>d.sel),[true,true,true,true,true,false]);
    await shot('selected');
    await p.evaluate(()=>openMatchMenu());await wait(680);await shot('tray');
    await p.evaluate(()=>closeMatchMenu());await wait(600);await same(first);
    assert(await p.evaluate(()=>!!_saveSettledHand()));
    await p.reload({waitUntil:'domcontentloaded'});await ready();
    await p.locator('#hsBtnBottom').tap();await settled();await same(first);
    await shot('reloaded');
    console.log('Die shape preserved for 726 poses, five selections, tray and reload.');
    // A print on its first visit can finish loading after a tray has been
    // repainted or closed. Only the currently displayed version may update.
    let resume;
    const halt=new Promise(r=>{resume=r});
    let begin;const loaded=new Promise(r=>{begin=r});
    await p.route('**/signs/numbered/break-5.webp*',async route=>{begin();await halt;await route.continue()});
    const start=await p.evaluate(()=>{
      const slot=[{mat:'bone'}],mark=[{t:'break',face:5}];
      const tray=document.createElement('div'),old=document.createElement('div');
      document.body.append(tray,old);_tableTray(tray,slot,mark);_tableTray(old,slot,mark);
      _tableTray(old,slot,[]);
      window._pinTest={tray,old,original:old.firstElementChild,live:tray._printTicket,stale:old._printTicket};
      return [tray._printTicket!=null,!!FarkSigns.faces(mark[0])];
    });
    assert.deepEqual(start,[true,false]);
    let timer;
    try{
      await Promise.race([loaded,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Expected first print')),7500)})]);
    }finally{clearTimeout(timer);resume()}
    await p.waitForFunction(()=>_pinTest.live!==_pinTest.tray._printTicket&&!!FarkSigns.faces({t:'break',face:5}));
    const count=await p.evaluate(()=>{
      const {tray,old,original}=_pinTest;
      const mark=[{t:'break',face:5}],slot=[{mat:'bone'}];
      const rgba=el=>el.querySelector('canvas').getContext('2d').getImageData(0,0,144,144).data;
      const got=rgba(tray),other=rgba(old);
      if(old._printTicket!==_pinTest.stale||!old.contains(original))throw Error('Delayed artwork hit the wrong tray');
      _tableTray(tray,slot,mark);
      // Count substantial pixel changes. Encoded images can differ under
      // WebKit even when the two paintings agree at normal viewing size.
      const distance=data=>got.reduce((n,c,i)=>n+Number(Math.abs(c-data[i])>10),0);
      const toOld=distance(other),toNew=distance(rgba(tray));
      if(toOld<500||toNew>toOld*.12)throw Error('Print differences '+JSON.stringify({toOld,toNew}));
      tray.remove();old.remove();delete window._pinTest;
      const maps=Object.values(D3X._pipPool);
      return {toOld,toNew,count:maps.length,dim:[maps[0].image.width,maps[0].image.height],textures:D3X.renderer.info.memory.textures};
    });
    await same(first);assert.deepEqual(errors,[]);
    console.log('Delayed print and replacement tray passed',count);
    // Repeated shop visits should retire old sheets, while live, spent
    // and focused dice keep drawing from the same exact textures.
    await p.waitForFunction(()=>Object.keys(FK_ENCH_ICONS).every(t=>
      [1,5].every(face=>FarkSigns.faces({t,face}))));
    const load=await p.evaluate(async()=>{
      const slot=document.createElement('div');
      const focus=FarkTable.turnModel({mat:'silver',val:5},slot,{t:'break',face:5},true);
      focus.land(5);
      const active=new Set();
      const track=o=>{
        const ink=o.material?.userData?.printedMap;
        if(ink&&o.material.userData.printedFace)active.add(ink);
      };
      for(const d of D3X.dice)d.obj.traverse(track);
      for(const d of D3X._focusDice)d.traverse(track);
      const tray=document.createElement('div');
      const slots=G.pool.map(d=>({mat:d.mat}));
      for(const t of Object.keys(FK_ENCH_ICONS))for(const face of [1,5])
        _tableTray(tray,slots,slots.map(()=>t==='quicksilver'?{t}:{t,face}));
      const peak=D3X._printKeys.size;
      await new Promise(r=>requestAnimationFrame(r));
      const maps=new Set(Object.values(D3X._pipPool));
      const result={peak,kept:D3X._printKeys.size,active:active.size,lost:[...active].filter(m=>!maps.has(m)).length};
      focus.dispose();
      result.focusLeft=D3X._focusDice.size;
      return result;
    });
    console.log('Sheet retention',load);
    assert(load.peak>36&&load.kept<=18&&load.active>=7);
    assert.equal(load.lost,0);assert.equal(load.focusLeft,0);
    await same(first);
    // Worst-case inward rolls, with adjacent corners nearly touching.
    // Bounding rectangles alone cannot distinguish diamonds that fit.
    for(const [width,height] of [[320,480],[390,844]]){
      await p.setViewportSize({width,height});await wait(450);
      const clearance=await p.evaluate(()=>{
        const dice=G.pool.map(d=>D3X._dieOfChip(d.el)),rect=D3X.mount.getBoundingClientRect();
        const size=dice[0].w0*D3X.MSCALE,pitch=(dice[5].hx-dice[0].hx)/(5*size);
        const inv=size*2*Math.tan(D3X.FOV_MATCH*Math.PI/360)/rect.height;
        const room=D3X._laneRoom(pitch,inv),up=new THREE.Vector3(0,1,0);
        function gap(a,b){
          let sep=-Infinity;
          for(const hull of [a,b])for(let i=0;i<hull.length;i++){
            const [x,y]=hull[i],[u,v]=hull[(i+1)%hull.length],len=Math.hypot(v-y,x-u);
            if(!len)continue;
            const dot=([s,t])=>((v-y)*s+(x-u)*t)/len;
            sep=Math.max(sep,Math.min(...b.map(dot))-Math.max(...a.map(dot)));
          }
          return sep;
        }
        let least=Infinity;
        for(const z of [-.93,0,.93])for(const a of [35,45,-35])for(const b of [0,-45,36])for(let lane=0;lane<5;lane++){
          dice.forEach(({obj,phys},i)=>{
            const dx=i===lane?room:i===lane+1?-room:0;
            obj.position.set(D3X._landingX((i-2.5)*pitch,dx,z,inv),.48,z);
            obj.quaternion.setFromUnitVectors(new THREE.Vector3(...D3X.FACE[phys.v][2]),up)
              .premultiply(new THREE.Quaternion().setFromAxisAngle(up,(i===lane?a:b)*Math.PI/180));
          });
          D3X._fitTables(0,rect);
          const hulls=G.pool.map(d=>_effectBounds(d.el));
          least=Math.min(least,hulls[0].left-rect.left,rect.right-hulls[5].right,
            gap(hulls[lane].hull,hulls[lane+1].hull));
        }
        D3X.frame();
        return least;
      });
      console.log(width,'minimum edge or die clearance',clearance);
      assert(clearance>0);
    }
    // Exercise both extremes on the shortest supported portrait. A
    // Quicksilver tap and an opposing lane name must fit above the die
    // without hitting a hand, the rule or the total. Anchor the trap
    // with the same camera as the visible mesh after a resize.
    await p.evaluate(()=>{
      G.matchOppDice=['starstone','silver','starstone','obsidian','vagabond','amber'];
      for(const [i,d] of G.pool.entries()){
        if(i%2&&d.sel)toggleDie(d);
        const e=G._enchArr[d.lane]=i%2?{t:'quicksilver'}:{t:i===2?'fog':'snare',face:d.val};
        _tradePaint(d,'bone',e);
      }
      FarkPlay.paint();
    });
    await wait(350);
    for(const [width,height] of [[375,613],[360,560],[320,480]]){
      await p.setViewportSize({width,height});await wait(340);
      for(const z of [-.93,.93]){
        await p.evaluate(z=>{
          const rect=D3X.mount.getBoundingClientRect(),up=new THREE.Vector3(0,1,0);
          for(const [i,d] of G.pool.entries()){
            const m=D3X._dieOfChip(d.el),size=m.w0*D3X.MSCALE;
            const inv=size*2*Math.tan(D3X.FOV_MATCH*Math.PI/360)/rect.height;
            const mid=D3X._rowMid(D3X._rowKey(m));
            m.phys.z=z;m.phys.x=D3X._landingX((m.hx-mid)/size,0,z,inv);
            m.phys.q.setFromUnitVectors(new THREE.Vector3(...D3X.FACE[d.val][2]),up)
              .premultiply(new THREE.Quaternion().setFromAxisAngle(up,(i%2?40:-40)*Math.PI/180));
          }
          D3X.frame();_layoutTable();
        },z);
        await wait(370);
        const room=await p.evaluate(()=>{
          const rect=s=>document.querySelector(s).getBoundingClientRect();
          const controls=[...document.querySelectorAll('.fp-pin.wing,.fp-pin.aim-away')];
          const upper=rect('#famRowO').bottom;
          const gap=controls.map(e=>{
            const b=e.getBoundingClientRect();
            if(e.matches('.wing'))return b.top-upper;
            const label=getComputedStyle(e,'::after');
            return b.bottom-parseFloat(label.bottom)-parseFloat(label.height)-upper;
          });
          const miss=G.pool.map(d=>{
            const m=D3X._dieOfChip(d.el),r=D3X.mount.getBoundingClientRect();
            const v=m.obj.getWorldPosition(new THREE.Vector3()).project(D3X.cam);
            const home=D3X._mistHome(d.el,true);
            return Math.hypot(home.x-r.left-(1+v.x)*r.width/2,home.y-r.top-(1-v.y)*r.height/2);
          });
          return {controls:controls.length,above:Math.min(...gap),
            below:rect('#famRowP').top-rect('#keptTotal').bottom,
            score:rect('#keptTotal').top-rect('.selTag').bottom,miss:Math.max(...miss)};
        });
        console.log(height,z,room);
        assert.equal(room.controls,6);
        assert(room.above>=0&&room.below>0&&room.score>0&&room.miss<1,JSON.stringify(room));
        if(width===320)await shot(z<0?'far':'near');
        if(width===320&&z<0){
          await p.evaluate(()=>{
            G._tell={id:'last_call',name:'FULL PLATE',minBank:500};
            G._sealRule='last_call';G._isBoss=false;_initTellHUD();
            DLG.say('There now. Everyone loses a hand now and then, dear. Sit a while, have something warm.');
            clearTimeout(DLG.hideTimer);
          });
          await wait(580);await shot('busy');
          const show=await p.evaluate(()=>{
            const line=document.querySelector('.fp-pin.aim-away[data-lane="0"]');
            const info=getComputedStyle(line,'::after');
            const textY=line.getBoundingClientRect().bottom-parseFloat(info.bottom)-parseFloat(info.height);
            const rule=document.querySelector('#tellBadge').getBoundingClientRect();
            const speech=document.querySelector('#dlgScroll').getBoundingClientRect();
            return {rule:textY-rule.bottom,bubble:textY-speech.bottom};
          });
          console.log('Preview headroom',show);
          assert(show.rule>0&&show.bubble>0);
          await p.evaluate(()=>DLG.hide());
        }
      }
    }
    // Undo the full preview, then put points in the existing pot. Ward
    // and a nonzero running total must both fit below the Reroll control.
    await p.evaluate(()=>{
      for(const d of G.pool)if(d.sel)toggleDie(d);
      const label=document.getElementById('keptTotal');
      if(label.textContent!==(G.turnPts?G.turnPts.toLocaleString():''))throw Error('Stale preview after deselect');
      G._turnBonusPot=100;refreshSelUI();
      if(label.textContent!=='100')throw Error('Lost the bonus on deselect');
      setStatusMsg('WARD — HALF SAFE','gold');
      FarkPlay.paint();
    });
    await wait(350);
    await shot('ward');
    assert(await p.evaluate(()=>{
      const box=s=>document.querySelector(s).getBoundingClientRect();
      const message=box('#statusBot');
      return message.top>Math.max(...G.pool.map(d=>_effectBounds(d.el).bottom))&&
        message.bottom<box('#keptZone .turn-tally').top;
    }),'Lane buttons hid the Ward message');
    await p.locator('.fp-pin.wing[data-lane="3"]').tap();
    await p.waitForFunction(()=>G.phase==='choosing'&&G._qsUsed?.length===1&&_playerCanAct('die'));
    assert.deepEqual(await p.evaluate(()=>G._qsUsed.map(e=>G._enchArr.indexOf(e))),[3]);
    assert.deepEqual(errors,[]);
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
