// Run against the built page with a disposable profile. Force the opening faces
// only. The game still deals, chooses, plays, commits, settles and hands back.
'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const fallback=process.env.NO_GL==='1';
const url=process.argv[2]||'http://127.0.0.1:8080/fark_proto.html';
const pic=(page,name)=>process.env.SCREEN_DIR&&page.screenshot({path:require('node:path').join(process.env.SCREEN_DIR,'rival-'+(fallback?'css-':process.env.WEBKIT?'wk-':'')+name+'.png')});
(async()=>{
  const browser=process.env.WEBKIT?await webkit.launch({headless:true}):await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,
    args:[fallback?'--disable-webgl':'--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  const errors=[];
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});
    p.on('console',e=>{if(fallback&&e.text()==='THREE.WebGLRenderer: Error creating WebGL context.')return;
      if(e.type()==='error'){console.log(e.text());errors.push(e.text().slice(0,160))}});
    p.setDefaultTimeout(20000);
    await p.goto(url,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof launchBossMatch==='function'&&typeof S!=='undefined'&&!!S);
    await p.evaluate(()=>{
      _getS();S.run=_freshRun();S.run.inGauntlet=true;S.run.points=2;S.pendingMatch=null;
      S.run._p12CardsConverted=true;S.run.fcards=[{id:'steady_hand',tier:1}];
      S.settings.music=false;S.settings.fastRival=true;_randomSeed=()=>107735;launchBossMatch();
    });
    await p.waitForFunction(()=>G?.phase==='idle'&&_playerCanAct('roll'));
    await p.waitForTimeout(600);
    // Simulate three marks on a shortened hand. Leave a playable die,
    // then release the other two if one breaks and one is held in honey.
    const spare=await p.evaluate(()=>{
      const row=Array.from({length:3},(_,lane)=>({lane,el:document.createElement('div')}));
      const marks=row.map(d=>({lane:d.lane}));
      const masked=()=>row.filter(d=>d.el.classList.contains('fp-fogged')).map(d=>d.lane);
      FarkOpponent.approach(row,marks);
      const during=masked();
      row[0]._preserved=true;row[1]._shattered=true;
      return [during,FarkOpponent.settleMist(row,marks),masked()];
    });
    assert.deepEqual(spare,[[0,1],[],[]]);
    await p.evaluate(()=>{
      window.probe={};
      const hand=_handBackOrCap,show=_familyCue,draw=_diceRandom,mark=_iconFire,bank=_settleBank,commit=_bsTakeCommit;
      _bsTakeCommit=(who,dice,pts,resolved)=>{
        if(who==='o')probe.keeps.push({pts,dice:dice.map(d=>d.val),faces:G.oppDice.map(d=>d.val)});
        return commit(who,dice,pts,resolved);
      };
      _handBackOrCap=()=>{probe.finished=true;probe.extra=G._oExtraTurn;if(probe.pass)hand()};
      _familyCue=(actor,id,i)=>{
        if(actor==='o')probe.cues.push({id,faces:G.oppDice.map(d=>d.val),lanes:G.oppDice.map(d=>d.lane)});
        return show(actor,id,i);
      };
      _settleBank=(actor,n,r)=>{probe.bank=n;probe.rolls=r;return bank(actor,n,r)};
      _iconFire=(d,side)=>{if(side==='o')probe.marks.push(d.ench.t);
        const result=mark(d,side);
        if(side==='o'&&d.ench?.t==='break')probe.fractures=G._oBrokenLanes.slice();
        return result};
      _diceRandom=()=>probe.faces?.length?(probe.faces.shift()-.5)/6:draw();
      // Keep the actual turn, renderer and cue guards. Shorten the wait for a
      // still row and stop after one decision except in the handoff check.
      const after=_afterRowSettle;
      _afterRowSettle=(sel,ms,cb)=>after(sel,probe.pass?ms:60,cb);
      // A noose is visible under the rival before a throw. The same knot
      // closes on impact and only cinches if the rival keeps that lane.
      const ink=FarkMarks.inlays.paint;
      FarkMarks.inlays.paint=(ctx,item,surface)=>{
        if(item.kind==='rope'&&item.info?.caught&&item.info.loop&&probe.rope)probe.rope.pulled=true;
        return ink(ctx,item,surface);
      };
      const decide=oppShouldBank;
      oppShouldBank=(...a)=>probe.force==='twice'?G._oRollNum>2:probe.force==='once'?G._oRollNum>1:probe.force??decide(...a);
      _habitChoice=()=>null;
      _habitReact=(a,b,c,go)=>_turnLater(_activeTurn(G),go,probe.pass?450:30,false);
    });
    async function play(id,opts={}){
      await p.evaluate(({id,faces=[1,2,2,3,4,6],more=[],marks=[],oneRead=false,saved,pass=false,force=true,mat,prize,extra=[],pPts=1100,oPts=0,cap,tell,fog=-1,snare=-1})=>{
        const dice=mat||faces.map(()=> 'bone');
        const rung={...RUNGS[0],id:-1,key:'probe',name:'Nell',_art:'Nell',tell:tell||null,target:12000,
          dice,dieEnch:marks,_visit:{prizeMark:prize},bossHand:null,fcards:[id,...extra].filter(Boolean).map(id=>({id,tier:1}))};
        clearRow('playerDiceRow');clearRow('oppDiceRow');
        G=newG(rung,[],[],0,0);G.rung=rung;G._isBoss=false;G._practice=!pass;
        G.matchDice=Array(6).fill('bone');G._enchArr=Array(6).fill(null);
        G._random=_newMatchRandom(1204);G.pPts=pPts;G.oPts=oPts;G.phase='opp';G.turnCap=cap||8;
        if(oneRead)G.oF[0].charges=1;
        G._pLastRolls=4;G._tell=tell||null;G._ovDie=saved;G.turnNum=2;G.pTurns=1;
        if(fog>=0)_lmArm('_fog',fog,1);
        if(snare>=0)_lmArm('_snare',snare,1);
        if(G.oF.length!==rung.fcards.length)throw Error('Rival hand not dealt');
        FarkTable.start(G);famRenderRow();setTurnMode(true);updHUD();
        window.probe={cues:[],marks:[],keeps:[],faces:faces.concat(more),pass,force};
        // In the match, endPTurn announces the opponent before dealing.
        // Give a waiting trap that same interval, including fast mode.
        if(snare>=0){
          const check=probe.rope={waiting:false,over:false,pulled:false,drift:0};
          let loop,x,y;
          const inspect=()=>{
            if(probe.rope!==check||probe.finished)return;
            const node=document.querySelector('.fp-noose.near[data-lane="'+snare+'"]');
            if(node){
              const u=parseFloat(node.style.left),v=parseFloat(node.style.top);
              if(!loop){loop=node;x=u;y=v;check.waiting=!G.oppDice.length&&!node.classList.contains('over');}
              check.over||=node.classList.contains('over');
              check.drift=Math.max(check.drift,node===loop?Math.hypot(x-u,y-v):Infinity);
            }
            requestAnimationFrame(inspect);
          };
          requestAnimationFrame(inspect);
        }
        if(fog>=0||snare>=0)setTimeout(runOppTurn,_oppDelay(1050));
        else runOppTurn();
      },{id,...opts});
      try{
        await p.waitForFunction(()=>probe.finished||G?._endMatchFired);
      }catch(e){
        console.log('Stalled',id,await p.evaluate(()=>[probe,G.phase,G.oppDice.map(d=>[d.val,d.kept]),G.oF]));
        throw e;
      }
      const result=await p.evaluate(()=>({...probe,oPts:G.oPts,pPts:G.pPts,
        charges:G.oF.map(c=>c.charges),length:G.matchOppDice.length,quick:G._oQsUsed.length,
        growth:G._oCultArr,stored:G._oHoneyVal,traps:G._againstPlayer,sleight:G._oSleight,saved:G._ovDie?.val,
        mats:G.matchOppDice.slice(),myMats:G.matchDice.slice(),brands:G._oEnchArr.map(e=>e?.t||''),pHand:G.pF.map(c=>c.charges),gold:S.run.gold,ward:G._oWardArmed,coin:G._oTithe}));
      console.log(id||'enchant',result.cues.map(c=>c.id).join(','),result.marks.join(','),result.bank,result.rolls);
      assert.deepEqual(errors,[]);
      if(id){
        assert(result.cues.some(c=>c.id===id),id+' never played '+JSON.stringify(result));
        assert.equal(result.charges[0],opts.oneRead?0:famUses[id]-1,id+' consumed the wrong charge count');
      }
      return result;
    }
    const famUses=await p.evaluate(()=>Object.fromEntries(FAM_CARDS.map(c=>[c.id,c.charges?.[0]||0])));
    if(!process.env.QUICK&&!process.env.HANDOFF){ // A fresh game for every fixture.
    for(const id of ['transmute','steady_hand','counterfeit','newtons_cradle','domino','magnet','lucky_dip','juggler','powder_keg','encore','sacrifice']){
      const out=await play(id,{more:[1,1,1,2,3,4,5],cap:id==='sacrifice'?2:8});
      if(id==='domino')assert(out.cues.some(c=>c.id==='domino'),'Rival uses the topple');
      else assert.equal(out.rolls,['powder_keg','encore'].includes(id)?2:1,id);
      if(id==='sacrifice')assert.equal(out.length,5);
      if(id==='counterfeit')assert(out.bank>=300);
      if(id==='transmute')assert(out.keeps[0].faces.filter(v=>v===2).length!==2);
    }
    const double=await play('dead_mans_wager',{faces:[1,1,1,2,3,4],more:[1]});
    assert.equal(double.oPts,double.bank*2);
    const five=await play('dead_mans_wager',{faces:[1,1,1,2,3,4],more:[5]});
    assert.equal(five.oPts,five.bank*2);
    const triple=await play('dead_mans_wager',{faces:[1,1,1,2,3,4],more:[3]});
    assert.equal(triple.oPts,triple.bank*3);
    for(const skull of [2,4,6]){
      const bust=await play('dead_mans_wager',{faces:[1,1,1,2,3,4],more:[skull]});
      assert.equal(bust.oPts,0);assert.equal(bust.keeps.length,0);
    }
    }
    if(!process.env.HANDOFF){
    const keg=await play('powder_keg',{faces:[5,1,3,4,6,3],marks:[{t:'tithe',face:5}],
      more:[5,2,3,6, 2,1,1,1,4,6],force:'once'});
    assert.equal(keg.rolls,3);assert.equal(keg.oPts,1000);
    assert.deepEqual(keg.marks,['tithe']);assert.equal(keg.coin,20);
    const miss=await play(null,{faces:[2,2,3,3,4,6],extra:['retort']});
    assert.equal(miss.pPts,700);
    const behind=await play(null,{extra:['reprisal'],oPts:2000,pPts:3000});
    assert.equal(behind.pPts,3000);assert.equal(behind.charges[0],0);
    assert([1000,3000].includes(behind.oPts-behind.bank),'Rival wins or loses half their bank before rolling');
    const theft=await play(null,{extra:['pickpocket']});
    assert.equal(theft.pPts,1050);assert.equal(theft.oPts,150);
    const jade=await play(null,{faces:[6,3,3,4,2,6],mat:['jade','bone','bone','bone','bone','bone'],extra:['bloom','cultivate']});
    assert.equal(jade.growth[0],150);assert.equal(jade.oPts,1200); // Wild 5 completes 2–6. Cultivate and Bloom pay on the same keep.
    const fuse=await play(null,{extra:['short_fuse','slow_cook'],faces:[1,2,3,4,4,6],more:[1,2,3,4,6,1,3,4,6],force:'twice'});
    assert.equal(fuse.rolls,3);assert.equal(fuse.oPts,600);
    const star=await play(null,{extra:['falling_star'],faces:[1,1,1,1,2,3]});
    assert(star.extra);
    // A snared five would cut 150 to 75. Keep the clean 100 instead.
    const avoid=await play(null,{faces:[1,5,2,2,3,6],snare:1});
    assert.equal(avoid.bank,100);assert.deepEqual(avoid.keeps[0].dice,[1]);
    // The very same trap is worth springing when it completes three sixes.
    const accept=await play(null,{faces:[1,6,6,6,3,4],snare:1});
    assert.equal(accept.bank,350);assert.deepEqual(accept.keeps[0].dice.slice().sort(),[1,6,6,6]);
    for(const {rope} of [avoid,accept]){
      assert(rope.waiting&&rope.over&&rope.drift<5,'Rival Snare moved '+JSON.stringify(rope));
    }
    assert(!avoid.rope.pulled&&accept.rope.pulled,'The knot should only pull on a scored die '+JSON.stringify([avoid.rope,accept.rope]));
    // The rival may be playing at full speed. Record the lane as soon
    // as the mist appears, before Encore deals the second roll.
    await p.evaluate(()=>{
      window.cloudCheck=null;
      // Check after the card launches but before the score callback
      // removes the old roll's traps. The second result must be visible.
      const after=_afterRowSettle;
      _afterRowSettle=(sel,ms,cb)=>after(sel,ms,(...args)=>{
        if(window.cloudCheck&&probe.cues.some(c=>c.id==='encore')){
          const d=G.oppDice.find(d=>d.lane===2);
          window.revealCheck=[!!d,!!d?._fogged,!!d?.el?.classList.contains('fp-fogged'),
            !!document.querySelector('.fp-pin._fog.veiled')];
          _afterRowSettle=after;
        }
        return cb(...args);
      });
      let first,waiting;
      window.farMist={drift:0,shots:0,resize:0};
      const observer=new MutationObserver(()=>{
        const pin=document.querySelector('.fp-pin._fog:not(.hostile,.preview)');
        if(!pin)return;
        if(!pin.matches('.incoming,.gathering,.veiled')&&pin._bank?.isConnected&&!waiting){
          waiting={node:pin,bank:pin._bank,rect:pin.getBoundingClientRect()};
        }
        const die=G.oppDice.find(d=>d.lane===+pin.dataset.lane);
        if(!die?.el)return;
        if(pin.classList.contains('incoming')||pin.classList.contains('gathering')){
          if(die.el.classList.contains('fp-fogged')&&!die._fogged&&!first){
            first=pin;
            farMist.waiting=waiting?.node===pin&&waiting.bank===pin._bank;
            const r=waiting?.rect||pin.getBoundingClientRect();
            function watch(){
              if(!pin.isConnected||!pin.matches('.incoming,.gathering,.veiled'))return;
              const b=pin.getBoundingClientRect();
              farMist.shots++;
              farMist.drift=Math.max(farMist.drift,Math.hypot(b.x-r.x,b.y-r.y));
              farMist.resize=Math.max(farMist.resize,Math.abs(b.width-r.width),Math.abs(b.height-r.height));
              requestAnimationFrame(watch);
            }
            watch();
          }
          return;
        }
        if(!pin.classList.contains('veiled'))return;
        window.cloudCheck=[die.lane,!!die._fogged,!!pin.firstChild,die.el.classList.contains('fp-fogged'),pin===first];
        observer.disconnect();
      });
      observer.observe(document.getElementById('screen-match'),{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    });
    const mist=await play('encore',{faces:[1,2,3,4,2,3],fog:2,more:[1,1,1,3,4,6]});
    assert.equal(mist.bank,1000);assert.equal(mist.rolls,2);
    assert.deepEqual(await p.evaluate(()=>window.revealCheck),[true,false,false,false],'Encore kept a spent Fog over the new throw');
    assert.deepEqual(await p.evaluate(()=>window.cloudCheck),[2,true,true,true,true],'Rival Fog did not follow the same die from the throw to rest');
    await p.waitForFunction(()=>!document.querySelector('.fp-pin._fog.veiled'));
    const far=await p.evaluate(()=>window.farMist);
    console.log('Rival Fog',far);
    assert(far.waiting&&far.shots>1&&far.drift<4&&!far.resize,'Rival cloud late or moving during drop '+JSON.stringify(far));
    }
    if(!process.env.FOCUS){
    if(!process.env.HANDOFF){
    const brass=await play(null,{faces:[5,2,3,4,6],oPts:1000,mat:['brass','bone','bone','bone','bone']});
    assert.equal(brass.oPts,850);
    const hushed=await play(null,{mat:['finnicks_palm','bone','bone','bone'],faces:[4,2,1,5],tell:{id:'still_waters'}});
    assert.equal(hushed.bank,150);assert.equal(hushed.mats[0],'finnicks_palm');
    const roamer=await play(null,{extra:['vanguard_f'],faces:[2,1,3,4,6,2],
      mat:['bone','vagabond','bone','bone','bone','bone'],marks:[null,{t:'ward',face:5}]});
    assert.equal(roamer.bank,100 + 150 + 150, "one plus edge Vagabond and first-lane Vanguard");assert.equal(roamer.mats[0],'vagabond');assert.equal(roamer.brands[0],'ward');
    const palm=await play(null,{mat:['finnicks_palm','bone','bone','bone'],faces:[4,2,1,5]});
    assert.equal(palm.bank,350);assert.equal(palm.mats[2],'finnicks_palm');
    const ward=await play(null,{marks:[{t:'ward',face:1}],faces:[1,1,2,3,6],more:[2,3,6],force:'once'});
    assert.equal(ward.oPts,100);
    const shield=await play(null,{mat:['brutus_shield','bone','bone','bone'],faces:[3,1,2,3],more:[2,3],force:'once'});
    assert.deepEqual(shield.marks,['ward']);assert.equal(shield.oPts,75);
    const broken=await play(null,{marks:[{t:'break',face:5}],faces:[5,1,2,3,6]});
    assert.equal(broken.length,5);assert.equal(broken.bank,500);assert.equal(broken.fractures.length,1);
    const trade=await play(null,{marks:[{t:'trade',face:5}],faces:[5,1,3],mat:['amber','bone','bone']});
    assert.equal(trade.bank,150);assert.deepEqual(trade.marks,['trade']);assert.equal(trade.myMats[0],'amber');assert.equal(trade.mats[0],'bone');
    const honey=await play('honeytrap',{faces:[1,1,2,3,4,6],more:[2,3,4,6],force:'once'});
    assert.equal(honey.rolls,2);assert(honey.keeps[1].dice.includes(1));
    const forecast=await play('stargazer',{faces:[1,2,3,4,6],more:[2,3,4,6],force:'once'});
    assert.equal(forecast.rolls,1);assert.equal(forecast.bank,100);
    const savedRoll=await play('stargazer',{faces:[1,2,4],more:[5,4,2,3,4],force:true,oneRead:true});
    assert(savedRoll.rolls>=2,'a known scorer can turn a short bank into a push');
    const burnt=await play('fools_gold_f',{faces:[1,2,3,3,4,6],more:[2,3,3,4,6,2,3,3,4,6],force:'once',oPts:500});
    assert.equal(burnt.oPts,400);
    assert.equal((await play('last_chance',{faces:[2],more:[1,2]})).keeps[0].pts,100);
    assert.equal((await play('fools_gold_f',{faces:[2,3,4],more:[1,3,4]})).rolls,2);
    assert.equal((await play('preserve')).saved,1);
    assert.equal((await play('sleight')).sleight,1);
    await play('ill_omen');await play('double_or_nothing');
    assert.equal((await play(null,{mat:Array(6).fill('bone'),faces:[1,1,2,3,4],saved:{val:1,mat:'bone',lane:2}})).bank,1000);
    const quick=await play(null,{prize:{mat:'bone',t:'quicksilver'},faces:[2,1,4,6,2,6],more:[1]});
    assert.equal(quick.quick,1);assert.equal(quick.bank,200);
    const several=await play(null,{marks:[{t:'quicksilver'},{t:'quicksilver'},{t:'quicksilver'}],faces:[1,2,4,6,2,6],more:[1,1]});
    assert.equal(several.quick,2);assert.equal(several.bank,1000);
    const own=await play(null,{marks:[{t:'tithe',face:1},null,null],faces:[1,1,3]});
    assert.equal(own.bank,200);assert.equal(own.coin,20);assert.equal(own.gold,quick.gold);
    }
    const cast=play('tar_pit',{faces:[1,5,2,1,5,6],marks:[null,{t:'snuff',face:5},null,{t:'fog',face:1},{t:'snare',face:5}],pass:true});
    if(process.env.SCREEN_DIR){
      await p.waitForFunction(()=>probe.marks?.length===3);
      await p.waitForTimeout(370);await pic(p,'cast');
      await p.waitForTimeout(520);await pic(p,'chain');
    }
    const hit=await cast;
    assert.deepEqual(hit.marks.sort(),['fog','snare','snuff']);
    await p.waitForFunction(()=>G.phase==='idle'&&_playerCanAct('roll'));
    assert.deepEqual(await p.evaluate(()=>G._pCuts),[0,1]);
    await p.waitForSelector('.fp-pin._fog.hostile[data-lane="3"]');
    await p.evaluate(()=>{
      // A bank of mist is waiting on the wood. It does not chase the
      // die, grow with its free fall, or jump when its result is locked.
      const cloud=document.querySelector('.fp-pin._fog.hostile');
      const start=cloud.getBoundingClientRect(),back=cloud._bank;
      const rope=document.querySelector('.fp-noose.near[data-lane="4"]');
      const wick=document.querySelector('.fp-pin._snuff.vacant[data-lane="1"]');
      const tag=document.querySelector('.fp-pin._snare.hostile[data-lane="4"]');
      if(!rope||!wick||tag?.dataset.mat!=='½'||rope.classList.contains('over'))
        throw Error('The rope and empty candle must be waiting on the table');
      const x=el=>parseFloat(el.style.left),y=el=>parseFloat(el.style.top);
      const placed=[rope,wick].map(el=>[el,x(el),y(el)]);
      window.trapCheck=()=>({
        attached:placed.every(([el])=>el.isConnected),
        drift:Math.max(...placed.map(([el,a,b])=>Math.hypot(x(el)-a,y(el)-b))),
        caught:rope.matches('.over.taut')&&tag.classList.contains('taut'),
        height:y(rope)+document.getElementById('screen-match').getBoundingClientRect().top-_effectBounds(G.pool.find(d=>d.lane===4).el).top
      });
      window.mistCheck={frames:0,visible:0,replaced:false,contact:false,drift:0,resize:0,
        width:start.width,resting:!!back&&getComputedStyle(back,'::before').backgroundImage!=='none'};
      probe.faces=[2,1,1,3];handleRoll();
      const inspect=()=>{
        const d=G.pool.find(d=>d.lane===3);
        const el=d?.el,die=el&&D3X._dieOfChip(el);
        if(!el||G.phase!=='rolling')return;
        if(document.querySelector('.fp-pin._fog.hostile')!==cloud||cloud._bank!==back)mistCheck.replaced=true;
        const r=cloud.getBoundingClientRect();
        mistCheck.drift=Math.max(mistCheck.drift,Math.hypot(r.x-start.x,r.y-start.y));
        mistCheck.resize=Math.max(mistCheck.resize,Math.abs(r.width-start.width),Math.abs(r.height-start.height));
        if(cloud.classList.contains('gathering'))mistCheck.contact=true;
        if(die?.roll&&die.obj.visible){
          die.obj.traverse(o=>{
            const face=o.material?.userData?.fkFaceShade;
            if(face){
              mistCheck.frames++;
              if(face.fog.value!==1||(die.roll.nextTap&&face.depth.value<1))mistCheck.visible++;
            }
          });
        }else if(!die&&el._d3?.phase==='roll'){
          mistCheck.frames++;
          if(!el.classList.contains('fp-fogged'))mistCheck.visible++;
        }
        requestAnimationFrame(inspect);
      };
      requestAnimationFrame(inspect);
    });
    await p.waitForFunction(()=>G.phase==='choosing'&&_playerCanAct('die'));
    const trace=await p.evaluate(()=>mistCheck);
    assert(trace.frames>0&&!trace.visible&&!trace.replaced&&trace.contact,'Fog reveal or jump during flight '+JSON.stringify(trace));
    console.log('Bank of fog',trace);
    assert(trace.width>75&&trace.resting&&!trace.resize&&trace.drift<4,'Fog shifted during a throw '+JSON.stringify(trace));
    const check=await p.evaluate(()=>{
      const d=G.pool.find(d=>d.lane===4);
      toggleDie(d);toggleDie(G.pool.find(d=>d.lane===3));
      return [G.pool.map(d=>d.lane),G.pool.filter(d=>d._fogged).map(d=>d.lane),G.turnPts,G.pool.filter(d=>d.sel).map(d=>d.lane)];
    });
    await p.waitForTimeout(490);await pic(p,'incoming');
    const traps=await p.evaluate(()=>trapCheck());
    assert(traps.attached&&traps.caught&&traps.drift<5&&traps.height>10&&traps.height<50,
      'Snare or Snuff drifted at contact '+JSON.stringify(traps));
    assert.deepEqual(check,[[2,3,4,5],[3],50,[4]]);
    assert(await p.evaluate(()=>_saveSettledHand()),'Could not save the mixed trap hand');
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>typeof resumeMatch==='function'&&typeof S!=='undefined'&&!!S);
    await p.evaluate(()=>{_getS();if(!S.pendingMatch?.hand)throw Error('No saved hand');resumeMatch()});
    await p.waitForFunction(()=>G?.phase==='choosing'&&_playerCanAct('die'));
    const restored=await p.evaluate(()=>{
      const fog=G.pool.find(d=>d._fogged);
      if(fog)toggleDie(fog);
      return [G.pool.map(d=>d.lane),G.pool.filter(d=>d._fogged).map(d=>d.lane),G.turnPts,G.pool.filter(d=>d.sel).map(d=>d.lane)];
    });
    assert.deepEqual(restored,check);
    assert.deepEqual(await p.evaluate(()=>[G._pCuts,G._pSnares.map(m=>m.lane),G._oEnchArr.filter(Boolean).map(e=>e.t)]),
      [[0,1],[4],['snuff','fog','snare']]);
    await p.waitForTimeout(1800);await pic(p,'restored');
    await p.waitForFunction(()=>document.querySelector('.fp-pin._fog.veiled b'));
    const cover=await p.evaluate(()=>{
      const cloud=document.querySelector('.fp-pin._fog.veiled');
      const d=G.pool.find(d=>d._fogged),die=D3X._dieOfChip(d.el);
      let hidden=false;
      die?.obj?.traverse(o=>{if(o.material?.userData?.fkFaceShade?.fog.value===1)hidden=true});
      return [getComputedStyle(cloud,'::before').animationName,getComputedStyle(cloud,'::after').animationName,
        +cloud.dataset.lane,die?hidden:d.el.classList.contains('fp-fogged')];
    });
    assert.deepEqual(cover,['fp-billow','fp-shallows',3,true]);
    // The edge fades before a neighbouring die. The artwork itself never scales.
    const squeezed=await p.evaluate(async()=>{
      const tick=()=>new Promise(r=>requestAnimationFrame(r));
      const resized=async()=>{FarkPlay.paint();await tick();void cloud.offsetWidth;
        for(const animation of cloud.getAnimations())if(animation.transitionProperty)animation.finish();
      };
      const bounds=_effectBounds;
      const chips=G.pool.filter(d=>[2,3].includes(d.lane)).map(d=>d.el);
      const cloud=document.querySelector('.fp-pin._fog.veiled');
      try{
        let distance=70;
        _effectBounds=el=>{
          const i=chips.indexOf(el);
          return i<0?bounds(el):{left:178+(i-1)*distance,top:337,width:40,height:45};
        };
        await resized();
        const before=cloud.offsetWidth;
        const left=()=>parseFloat(cloud.style.getPropertyValue('--cut-l'));
        const clear=left();
        distance=42;await resized();
        return {before,after:cloud.offsetWidth,clear,close:left()};
      }finally{_effectBounds=bounds;await resized()}
    });
    assert(squeezed.before===squeezed.after&&squeezed.close>squeezed.clear,'Fog edge '+JSON.stringify(squeezed));
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.waitForFunction(()=>getComputedStyle(document.querySelector('.fp-pin._fog.veiled'),'::before').animationName==='none');
    assert.equal(await p.locator('.fp-pin._fog.veiled b:visible').count(),1);
    await p.emulateMedia({reducedMotion:'no-preference'});
    const offsets=await p.evaluate(()=>G.pool.filter(d=>[3,4].includes(d.lane)).map(d=>{
      const box=_effectBounds(d.el),pin=document.querySelector(d.lane===3?'.fp-pin._fog.hostile':'.fp-pin._snare.hostile');
      const r=pin.getBoundingClientRect();
      return [Math.abs(box.left+box.width/2-(r.left+r.width/2)),d.lane===3?Math.abs(box.top+box.height/2-(r.top+r.height/2)):Math.max(0,r.bottom-box.top)];
    }));
    assert(offsets.every(([x,y])=>x<15&&y<8),'Lane labels drifted after restore '+JSON.stringify(offsets));
    console.log('Saved and restored the same lanes, marks, selection and points');
    // Keep just the snared 1. The die under Fog is thrown again. It must
    // regain its click handler and no trap may be charged a second time.
    await p.evaluate(()=>{_diceRandom=()=>0;});
    await p.locator('#btnRoll').tap();
    await p.waitForFunction(()=>G.phase==='choosing'&&G.turnRollCount===2&&_playerCanAct('die'));
    const recovered=await p.evaluate(()=>{
      const d=G.pool.find(x=>x.lane===3);
      d.el.click();
      return [d.sel,!!d._fogged,G.turnPts,G._pSnares.length,G._pMist.length,G._pCuts.slice()];
    });
    assert.deepEqual(recovered,[true,false,150,0,0,[0,1]]);
    assert.equal(await p.locator('.fp-pin._fog,.fp-pin._snare,.fp-noose,.fog-lift,.fp-vapour,.fp-fogged').count(),0);
    console.log('The exposed die is selectable on the next roll. Snare paid once.');
    }
    assert.deepEqual(errors,[]);
    console.log('Rival plays, payments and lane handoff passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
