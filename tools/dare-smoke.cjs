'use strict';
// Play the dares with real taps in an isolated, silent phone browser.
// Set DARE_ONLY=forge,mark,ferry for a subset, DARE_OFFLINE=1 to install
// the pack and play disconnected, or NO_GL=1 for the fallback dice.
require('./quiet-browser.cjs');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const mute = require('./mute-test-page.cjs');
const url = process.argv[2] || 'http://127.0.0.1:8080/fark_proto.html';
const shot = (p,name) => process.env.SCREEN_DIR && p.screenshot({
  path:path.join(process.env.SCREEN_DIR,name+'.png')
});

const offline = process.env.DARE_OFFLINE==='1';

async function install(p) {
  // Permit the worker to verify the complete offline pack. The test page
  // still has all playback disabled and cannot download the audio itself.
  await p.context().route('**/assets/Audio/**', r=>
    r.request().serviceWorker()?r.continue():r.fallback());
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.locator('#fkOffline').tap();
  await p.locator('#fkOffline').filter({hasText:/Ready offline|Retry download|Storage full/})
    .waitFor({timeout:150000});
  assert(await p.evaluate(()=>FarkOffline.local),'offline installation failed');
  await p.context().setOffline(true);
  const response=await p.reload({waitUntil:'domcontentloaded'});
  assert(response.fromServiceWorker()&&!await p.evaluate(()=>navigator.onLine));
  console.log('Playing disconnected from the installed pack');
}

async function exercise(p) {
  const wait = ms => p.waitForTimeout(ms);
  const tap = sel => p.locator(sel).tap();
  const read = () => p.evaluate(()=>{
    const save=JSON.parse(localStorage.getItem(FK_SAVE_KEY));
    return {
      dare:G._dare, gold:S.run.gold, saved:save.run.gold, hand:save.pendingMatch?.hand?.gold,
      points:[G.pPts,G.oPts], roll:G.turnRollCount, turns:[G.pTurns,G.oTurns],
      dice:G.pool.map(d=>[d.lane,d.val,!!d.sel,!!d.committed]),
      charges:G.pF.map(c=>[c.id,c.charges]), draws:G._random.streams.playerDice.draws
    };
  });
  const ready = (phase='choosing') => p.waitForFunction(want=>
    G?.phase===want && _playerCanAct(want==='choosing'?'die':'roll'),phase);
  async function load() {
    const response=await p.goto(url,{waitUntil:'domcontentloaded'});
    if(offline)assert(response.fromServiceWorker());
    await p.waitForSelector('#hsBtnBottom');
    await p.waitForFunction(()=>typeof resumeMatch==='function' && typeof FarkDares!=='undefined');
  }
  async function begin(who,id,{seed,tier=3,rule,small=false,quiet=false,marks=[],cards=['steady_hand','transmute','encore']}={}) {
    await p.setViewportSize(small?{width:320,height:568}:{width:390,height:844});
    await load();
    await p.evaluate(({who,seed,tier,rule,quiet,marks,cards})=>{
      _getS(); S.pendingMatch=null;
      const original=Math.random;
      if(seed!=null){
        const room=_newRandomStream(1);
        Math.random=()=>_randomFloat(room);
      }
      _randomSeed=()=>seed==null?107735:1;
      S.settings.reducedMotion=quiet;S.settings.fastRival=true;S.settings.music=false;
      const r=S.run=_freshRun(), boss=RUNGS.findIndex(b=>b.name===who.toUpperCase());
      r._p12CardsConverted=true;r.starter='amber';r.gold=1400;r.coins=2;
      if(rule)r.houseRule=rule;
      r.fcards=cards.map(id=>({id,tier:1}));
      r.dice=Array(6).fill('bone');
      r.dieEnch=r.dice.map((_,i)=>marks[i]?{t:marks[i],face:1}:null);
      if(boss>=0) {
        Math.random=original;_randomSeed=()=>seed??107735;
        r.tier=boss;r.inGauntlet=true;r.points=2;
        r.bossHands={[_bossKey(RUNGS[boss])]:0};r.bossSpecials={[RUNGS[boss].key]:[]};
        launchBossMatch();
      }else{
        r.tier=tier;_ensureNight();
        Math.random=original;_randomSeed=()=>seed??107735;
        if(seed==null){
          r.night.handicapSeat=1;r.night.sealTell='last_call';
          r.night.roster[0]._art=who;
        }
        save();showScreen('gauntlet');launchSeat(0);
      }
    },{who,seed,tier,rule,quiet,marks,cards});
    await ready('idle');
    if(seed!=null)return read();
    await p.evaluate(({id,who})=>{
      const actor=FarkRegulars.identity(G)||G.rung.name;
      if(actor.toUpperCase()!==who.toUpperCase())throw Error('Unexpected rival '+actor);
      G.oCards=[];
      const quietRival=id==='duel'||S.run.tier===7;
      G.oF=['lucky_dip','transmute','juggler'].map(name=>({id:name,tier:1,state:{},charges:quietRival?0:1}));
      G.matchOppDice=Array(6).fill('bone');G._oEnchArr=Array(6).fill(null);
      if(id==='favour')G.pF[0].charges=0;
      G._dare={id,who,seed:345,stage:'waiting'};
      FarkDares.start(G);
      famRenderRow();updHUD();saveMatchState();
    },{id,who});
    await wait(220);
    return read();
  }
  async function resume(phase='choosing') {
    await load();await p.evaluate(()=>{_getS();resumeMatch();});
    await ready(phase);await wait(360);
    return read();
  }
  // The saved stream produces these faces even after the page is reloaded
  // during a toss. The game's roller, scoring and response code still run.
  async function deal(faces,stream='playerDice') {
    await p.evaluate(({faces,stream})=>{
      const table=_enchFaces('bone',null);
      for(let i=1;i<=1000000;i++){
        const probe=_newRandomStream(i);
        if(!faces.every(face=>table[Math.floor(_randomFloat(probe)*table.length)]===face))continue;
        G._random.streams[stream].state=i;return;
      }
      throw Error('No test seed for '+faces);
    },{faces,stream});
  }
  async function roll(faces,natural=false) {
    if(!natural)await deal(faces);
    await tap('#btnRoll');await ready();await wait(160);
    const shown=(await read()).dice.filter(d=>!d[3]).map(d=>d[1]);
    assert.deepEqual(shown,faces,'wrong dealt faces');
  }
  async function pick(...lanes) {
    for(const lane of lanes) {
      const [x,y,was]=await p.evaluate(l=>{
        const d=G.pool.find(d=>d.lane===l&&!d.committed);
        const r=_effectBounds(d.el);return [r.left+r.width/2,r.top+r.height/2,!!d.sel];
      },lane);
      await p.touchscreen.tap(x,y);
      await p.waitForFunction(([l,v])=>G.pool.some(d=>d.lane===l&&!!d.sel!==v),[lane,was],{timeout:2000});
    }
  }

  async function clearStake(title) {
    const obstruction=await p.evaluate(()=>{
      const table=document.querySelector('#screen-match').getBoundingClientRect();
      const padding=table.width*.035;
      const props=[...document.querySelectorAll('#matchProps img')];
      for(const item of document.querySelectorAll('#darePurse img')){
        const a=item.getBoundingClientRect();
        for(const prop of props){
          const b=prop.getBoundingClientRect();
          if(Math.max(b.left-a.right,a.left-b.right,b.top-a.bottom,a.top-b.bottom)<padding)
            return prop.src+' by '+item.className;
        }
      }
      // The far props on the signature tables are part of the picture.
      const img=document.querySelector('#matchPlate'),plate=document.querySelector('#matchCloth');
      if(G._isBoss&&(!Number(img.dataset.crop)||plate&&plate.dataset.crop!==img.dataset.crop))
        return 'uncleared '+img.dataset.host+' illustration';
      return null;
    });
    assert.equal(obstruction,null,title+' stake overlaps table dressing: '+obstruction);
  }
  async function offer(title,stage='offer') {
    const d=(await read()).dare;
    assert.equal(d?.stage,stage,title+' '+JSON.stringify(d));
    const bubble=p.locator('#dareStage[data-mode="offer"] #dareSpeech');
    await bubble.waitFor({timeout:4200});
    await wait(860);
    assert.equal(await p.locator('#dareStage').count(),1,'duplicate dare');
    assert.equal(await p.locator('#dareStage button').count(),0,'extra prompt');
    assert.equal(await bubble.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
    const box=await bubble.boundingBox(),vp=p.viewportSize();
    assert(box && box.x>=-1 && box.y>=-1 && box.x+box.width<=vp.width+1 &&
      box.y+box.height<=vp.height+1,'speech outside phone '+JSON.stringify(box));
    const visible=await bubble.evaluate(el=>{
      const copy=el.querySelector('.dare-line').getBoundingClientRect();
      const art=[...document.querySelectorAll('#darePurse img')];
      const status=[...document.querySelectorAll('#statusTop,#statusBot')];
      const covers=rect=>Math.min(copy.right,rect.right)-Math.max(copy.left,rect.left)>2 &&
        Math.min(copy.bottom,rect.bottom)-Math.max(copy.top,rect.top)>2;
      return {
        coversDie:G.pool.some(d=>covers(_effectBounds(d.el))),
        copyFits:copy.left>=0&&copy.right<=innerWidth&&copy.top>=0&&copy.bottom<=innerHeight,
        coversStatus:status.some(n=>n.innerText.trim() && n.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}) &&
          covers(n.getBoundingClientRect())),
        artFits:art.length>0 && art.every(n=>n.naturalWidth && n.getBoundingClientRect().width<innerWidth*.32)
      };
    });
    assert.deepEqual(visible,{coversDie:false,copyFits:true,coversStatus:false,artFits:true},title);
    await clearStake(title);
    const copy=await bubble.innerText();
    assert(copy.trim().length>8,'missing terms');
    if(d.unit==='gold'&&d.id!=='purse')assert(copy.replaceAll(',','').includes(String(
      (stage==='offer'&&d.first)||d.amount)),'missing reward in '+copy);
    await shot(p,title);
    return d;
  }
  function outcome(s,before,result,gain=0) {
    assert.equal(s.dare.stage,'done',JSON.stringify(s.dare));
    assert.equal(s.dare.outcome,result);
    assert.equal(s.gold,before.gold+gain,'wrong purse');
    assert.equal(s.saved,s.gold,'unsaved gold');
    if(s.hand!=null)assert.equal(s.hand,s.gold,'stale hand');
  }
  async function bank() {
    await tap('#btnBank');
    await p.waitForFunction(()=>G.phase==='yielding');
    return read();
  }
  const cases={
    async regular(){
      // Room seed 1 draws Mudge in the first chair. The match seed below
      // naturally schedules a ferry offer and rolls three ones.
      const before=await begin('Mudge','ferry',{seed:281343});
      assert.equal(await p.evaluate(()=>FarkRegulars.identity(G)),'Mudge');
      assert.equal(before.dare?.stage,'waiting');
      await roll([1,1,1,2,3,4],true);
      const d=await offer('00-regular');
      assert.equal(d.id,'ferry');
      assert.equal(d.who,'Mudge');
      // Two other patrons here naturally have opening bets. Only the
      // first one should sit out after Mudge has spoken.
      for(const [seat,seed,who] of [[1,281343,'Poll'],[2,6,'Regis']]){
        await tap('#matchPause');await tap('#matchMenuPanel button.flee');await tap('#btnFlee');
        await p.waitForFunction(()=>_endScreenPhase==='ready'&&document.querySelector('#end-ov.show'));
        await tap('#btnContinue');await p.waitForFunction(()=>_currentScreen==='gauntlet');
        assert.equal(await p.locator('#dareStage').count(),0);
        await p.evaluate(({seat,seed})=>{_randomSeed=()=>seed;launchSeat(seat);},{seat,seed});
        await ready('idle');
        assert.equal(await p.evaluate(()=>FarkDares.plan(G)?.who),who);
        if(seat===1)assert.equal((await read()).dare,null,'back-to-back offers');
        else assert.equal((await offer('00-after-rest','opening')).who,who);
      }
    },
    async forge(){
      const before=await begin('Dunstan','forge');
      await roll([1,1,1,5,2,4]);
      const d=await offer('01-forge');
      const light=()=>p.locator('#dareStage').getAttribute('data-bet');
      assert.equal(await light(),null);
      await pick(0,1,2,3);
      assert.equal(await p.evaluate(()=>G.turnPts),1050);
      assert.equal(await light(),'pass');
      await wait(180);await shot(p,'01-forge-pass');
      await pick(0,1,2);
      assert.equal(await p.evaluate(()=>G.turnPts),50);
      assert.equal(await light(),'ready');
      await wait(180);await shot(p,'01-forge-ready');
      assert.deepEqual((await read()).dare,d,'changing a selection took the dare');
      await tap('#matchPause');await tap('#matchMenuPanel button[onclick="matchMenuHome()"]');
      await p.waitForSelector('#hsBtnBottom');
      assert.equal(await p.locator('#dareStage').count(),0);
      const restored=await resume();
      assert.deepEqual(restored.dare,d,'offer lost on menu return');
      assert.equal(await light(),'ready','restored selection should restore the light');
      assert.deepEqual(restored.dice.filter(row=>row[2]).map(row=>row[0]),[3]);
      await roll([1,2,2,4,6]);
      const won=await read();
      outcome(won,before,'won',d.amount);
      assert.equal(won.draws,11);
      await wait(280);
      assert.match(await p.locator('#darePrize').innerText(),new RegExp(d.amount+' gold'));
      await shot(p,'02-forged');
      const saved=await resume();
      outcome(saved,before,'won',d.amount);
      assert.deepEqual(saved.dice,won.dice);
      assert.equal(saved.draws,11);
      await pick(0);await roll([5,2,3,6]);
      outcome(await read(),before,'won',d.amount);
      assert.equal(await p.locator('#dareStage').count(),0);
    },
    async mark(){
      // The two Gold marks are identical. Only the first die showed it.
      for(const repeats of [true,false]){
        const before=await begin('Finnick','mark',{quiet:!repeats,marks:['tithe',null,null,null,'tithe']});
        await roll([1,6,6,6,2,4]);
        const d=await offer(repeats?'03-mark':'04-mark-quiet');
        assert.equal(d.lane,0);
        await pick(0);
        assert.equal(await p.locator('#dareStage').getAttribute('data-bet'),'pass');
        await pick(0);
        await pick(1,2,3);
        assert.equal(await p.locator('#dareStage').getAttribute('data-bet'),'ready');
        // A normal scoring five on the marked die AND the right enchant
        // on the wrong die are insufficient, even together.
        await roll(repeats?[1,2,4]:[5,1,4]);
        const result=repeats?'won':'lost',gold=repeats?d.amount:0;
        const end=await read();
        outcome(end,before,result,gold);
        assert.equal(end.draws,9);
        if(repeats)await wait(280);
        await shot(p,repeats?'05-mark-won':'06-wrong-mark');
        outcome(await resume(),before,result,gold);
      }
    },
    async ferry(){
      for(const rowBack of [true,false]){
        const before=await begin('Mudge','ferry',{small:true});
        await roll([1,1,1,2,3,4]);
        const d=await offer('07-mudge');
        await pick(0,1,2);await deal([1,2,6]);await tap('#btnRoll');
        if(rowBack)await resume();else await ready();
        const second=await offer('08-return','return');
        assert.equal(second.amount,d.amount);
        assert(second.amount>d.first&&d.first>0);
        assert.equal((await read()).gold,before.gold,'first stage paid twice');
        await pick(3);
        if(rowBack){
          await roll([1,2]);
          const won=await read();
          assert.equal(won.draws,11);
          outcome(won,before,'won',d.amount);
          outcome(await resume(),before,'won',d.amount);
        }else{
          const settled=await bank();
          outcome(settled,before,'won',d.first);
          assert.equal(settled.points[0],1100);
        }
      }
    },
    async round(){
      const before=await begin('Grog','round');
      await roll([1,1,1,2,3,4]);await pick(0,1,2);
      assert.equal((await read()).dare.stage,'waiting','offered while banking impossible');
      assert.equal(await p.locator('#dareStage').count(),0);
      await roll([1,2,3]);await offer('09-grog');await pick(3);
      const after=await bank();
      outcome(after,before,'pass');
      assert.deepEqual(after.points,[1100,0]);
    },
    async duel(){
      const before=await begin('Ferrand','duel');
      const d=await offer('10-duel','opening');
      await roll([1,1,1,2,3,4]);await pick(0,1,2);
      await deal([2,2,3,3,4,6],'opponentDice');
      const first=await bank();
      assert.equal(first.gold,before.gold,'duel paid before opponent replied');
      // Resume the opponent's turn. Their first throw is a bust.
      const second=await resume('idle');
      assert.deepEqual(second.turns,[1,1]);
      assert.deepEqual(second.points,[1000,0]);
      outcome(second,before,'won',d.amount);
      outcome(await resume('idle'),before,'won',d.amount);
    },
    async shot(){
      const before=await begin('Thorne','shot',{cards:['last_chance']});
      await roll([1,1,1,5,5,2]);await offer('11-shot');
      await pick(0,1,2,3,4);await deal([2,1]);await tap('#btnRoll');await ready();
      const missed=await read();
      assert.equal(missed.draws,8);
      assert.equal(missed.dice.at(-1)[1],1,'the rescue should land on a one');
      assert.equal(missed.charges[0][1],0);
      outcome(missed,before,'lost');
    },
    async shotMark(){
      const before=await begin('Thorne','shot',{marks:[null,null,null,null,null,'tithe']});
      await roll([1,1,1,5,5,2]);const d=await offer('11-marked-shot');
      await pick(0,1,2,3,4);await roll([1]);
      assert(await p.evaluate(()=>_dieIsIcon(G.pool.at(-1))));
      outcome(await read(),before,'won',d.amount);
    },
    async purse(){
      const before=await begin('Nell','purse',{cards:['fools_gold_f']});
      await roll([1,1,1,2,3,4]);await offer('12-purse');
      await pick(0,1,2);await deal([2,3,4]);await tap('#btnRoll');
      await p.waitForSelector('.fp-gold .fp-coin');
      await deal([1,2,3]);await tap('.fp-gold .fp-coin');await ready();
      const saved=await read();
      assert.equal(saved.charges[0][1],0);
      outcome(saved,before,'lost');
      outcome(await resume(),before,'lost');
    },
    async favour(){
      const before=await begin('Whisper','favour',{cards:['steady_hand','encore']});
      await roll([1,1,1,5,5,2]);const d=await offer('13-favour');
      assert.equal(d.cardId,'steady_hand');
      await pick(0,1,2,3,4);await roll([1]);
      const saved=await resume();
      outcome(saved,before,'won');
      assert.deepEqual(saved.charges,[['steady_hand',1],['encore',1]]);
    },
    async shortStake(){
      const before=await begin('Nell','purse');
      await roll([1,1,1,5,5,2]);await offer('12-one-die');
      await pick(3);await roll([1,2,3,4,6]);
      outcome(await read(),before,'pass');
    },
    async race(){
      const before=await begin('Regis','race');
      const d=await offer('14-race','opening');
      await roll([1,1,1,1,3,4]);await pick(0,1,2,3);
      outcome(await bank(),before,'won',d.amount);
      const again=await begin('Regis','race');
      const challenge=await offer('14-long-race','opening');
      assert.equal(challenge.goal,1500);
      await roll([1,1,1,2,3,4]);await pick(0,1,2);
      const short=await bank();
      assert.equal(short.gold,again.gold);
      assert.equal(short.dare.stage,'opening');
      assert.equal(await p.locator('#dareStage').getAttribute('data-mode'),'hold');
      assert(!await p.locator('#dareSpeech').isVisible());
    },
    async clean(){
      // Let the normal boss intro pick a dare and deal the entire hand.
      const before=await begin('Mabel','clean',{seed:281343});
      const d=await offer('15-clean','opening');
      assert.equal(d.id,'clean');
      assert.equal(d.unit,'gold');
      await roll([1,1,1,2,3,4],true);await pick(0,1,2);
      outcome(await bank(),before,'won',d.amount);
    },
    async cleanCard(){
      const before=await begin('Mabel','clean',{cards:['lucky_dip','steady_hand']});
      await offer('15-clean-card','opening');
      await roll([1,1,1,2,3,4]);
      const open=async()=>{
        await tap('#famRowP .fcv[data-cid="lucky_dip"]');
        if(!await p.locator('.fp-seat').count())await tap('.cft-play');
        await tap('.fp-seat[data-lane="3"]');await tap('.fp-seat[data-lane="4"]');
        await p.waitForSelector('.fp-cup');
      };
      const undecided=await read();
      await open();await tap('.fp-dip .fk-actions button:first-child');await ready();
      assert.deepEqual(await read(),undecided,'cancelled card broke the dare');
      await open();await tap('.fp-cup');await ready();
      const spent=await resume();
      assert.equal(spent.charges[0][1],0);
      await pick(0,1,2);
      const settled=await bank();
      assert.equal(settled.points[0],1000);
      outcome(settled,before,'pass');
    },
    async refund(){
      const before=await begin('Corvus','refund');
      await roll([1,1,1,5,2,4]);const d=await offer('16-toll');
      assert.equal((await read()).gold,before.gold-5);
      await pick(0,1,2,3);await roll([1,4]);
      assert.equal(await p.evaluate(()=>G._tellState.totalRollCost),10);
      outcome(await read(),before,'won',d.amount-10);
      outcome(await resume(),before,'won',d.amount-10);
    },
    async volley(){
      const before=await begin('Brutus','volley',{cards:['vanguard_f','steady_hand']});
      await roll([1,2,2,3,4,6]);await pick(0);
      await roll([1,2,3,4,6]);const d=await offer('17-volley');
      await pick(1);await roll([2,2,2,4]);
      outcome(await read(),before,'won',d.amount);
      await pick(2,3,4);
      assert(await p.evaluate(()=>_drillCap().blocked),'the three-roll limit still applies');
    },
    async points(){
      // The final table has no shop. Only the bank can cash this reward.
      for(const collect of [true,false]){
        const before=await begin('Nell','purse',{tier:7});
        await roll([1,1,1,2,3,4]);
        const d=await offer('18-last-table');
        assert.equal(d.unit,'points');
        await pick(0,1,2);await roll([1,2,6]);
        const won=await resume();
        outcome(won,before,'won');
        assert.equal(won.dare.paid,d.amount);
        await pick(3);
        assert.equal(await p.evaluate(()=>_bankQuote().amount),1100+d.amount);
        if(collect){
          await shot(p,'19-bank-quote');
          assert.deepEqual((await bank()).points,[1100+d.amount,0]);
        }else{
          await deal([2,2,3,3,4,6],'opponentDice');
          await deal([2,4]);await tap('#btnRoll');
          await ready('idle');
          const next=await read();
          assert.deepEqual(next.points,[0,0]);
          assert.deepEqual(next.turns,[1,1]);
          assert.equal(await p.evaluate(()=>G._dareBonus||0),0);
          assert.equal(next.gold,before.gold);
        }
      }
    },
    async gates(){
      await begin('Nell','purse');
      await roll([1,1,1,5,5,5]);
      assert.equal(await p.locator('#dareStage').count(),0,'dare on a free six');
      await begin('Nell','purse');
      await p.evaluate(()=>{G.pPts=G.target-1000;updHUD();});
      await roll([1,1,1,2,3,4]);
      assert.equal(await p.locator('#dareStage').count(),0,'dare instead of a match win');
    },
    async rotate(){
      const before=await begin('Finnick','mark',{small:true,marks:['tithe']});
      await roll([1,6,6,6,2,4]);
      const d=await offer('20-upright');
      await pick(1,2,3);
      for(const [width,height] of [[568,320],[320,568],[844,390],[390,844]]){
        await p.setViewportSize({width,height});await wait(630);
        const check=await p.evaluate(()=>{
          const rect=sel=>document.querySelector(sel).getBoundingClientRect();
          const line=rect('#dareSpeech'), pin=rect('#dareStage .dare-pin'), roll=rect('#btnRoll');
          const top=Math.max(rect('#raceWrap').bottom,rect('#famRowO').bottom);
          const bottom=Math.min(roll.top,rect('#famRowP').top);
          const free=G.pool.filter(d=>{
            const b=_effectBounds(d.el),x=b.left+b.width/2,y=b.top+b.height/2;
            const target=document.elementFromPoint(x,y);
            return b.top>=top-2&&b.bottom<=bottom+2&&d.el.closest('.die-wrap').contains(target)&&
              (b.right<=line.left||b.left>=line.right||b.bottom<=line.top||b.top>=line.bottom);
          });
          const marked=_effectBounds(G.pool.find(x=>x._dareTarget).el);
          return [free.length,Math.abs(pin.left+pin.width/2-marked.left-marked.width/2)<3,
            roll.bottom<=innerHeight+1,line.top>=0&&line.bottom<=innerHeight,
            document.getElementById('dareStage').dataset.bet];
        });
        await clearStake('rotation '+width);
        await shot(p,'20-turned-'+width);
        assert.deepEqual(check,[6,true,true,true,'ready'],'rotation '+width);
        assert.deepEqual((await read()).dare,d);
      }
      await roll([1,2,4]);
      outcome(await read(),before,'won',d.amount);
    },
    async cleanRescue(){
      const before=await begin('Mabel','clean',{cards:['fools_gold_f','steady_hand']});
      const d=await offer('20-clean-rescue','opening');
      await deal([2,2,3,3,4,6]);await tap('#btnRoll');
      await p.waitForSelector('.fp-gold .fp-coin');
      assert.equal((await read()).dare.stage,'opening','a rescue offer alone voided the bet');
      await deal([1,1,1,1,3,4]);await tap('.fp-gold .fp-coin');
      const rescued=await resume();
      assert.equal(rescued.charges[0][1],0);
      assert.equal(rescued.draws,12);
      outcome(rescued,before,'pass');
      await pick(0,1,2,3);
      await shot(p,'20-rescued-bank');
      const settled=await bank();
      assert.equal(settled.points[0],2000);
      assert(settled.points[0]>=d.goal);
      outcome(settled,before,'pass');
    },
    async spend(){
      const before=await begin('Finnick','mark',{rule:'spend',marks:['tithe']});
      await roll([1,6,6,6,2,4]);const d=await offer('21-spend');
      assert.equal(d.unit,'points');
      await pick(1,2,3);await roll([1,2,4]);
      // No extra selection, navigation or HUD refresh before reading the button.
      const total=600+d.amount;
      assert(await p.locator('#bankCap').isVisible());
      assert.equal((await p.locator('#bankCap').innerText()).replaceAll(',',''),'+'+total);
      outcome(await read(),before,'won');
      await shot(p,'22-spend-bank');
      outcome(await resume(),before,'won');
      const banked=await bank();
      assert.equal(banked.points[0],total);
      assert.equal(banked.gold,before.gold);
    },
    async duelWin(){
      const before=await begin('Ferrand','duel');
      const d=await offer('23-duel-win','opening');
      await roll([1,1,1,1,1,1]);await pick(0,1,2,3,4,5);
      assert(await p.locator('#btnBank.bank-to-win').isVisible());
      await shot(p,'23-duel-bank');
      const won=await bank();
      assert.equal(won.dare.outcome,'won');
      assert.equal(won.dare.paid,d.amount);
      assert.equal(won.gold,before.gold+d.amount);
      assert.deepEqual(won.points,[8000,0]);
      await p.waitForSelector('#end-ov.show');
      const end=await read();
      assert.equal(end.turns[1],0);
      assert.equal(end.saved,end.gold);
      const prize=await p.evaluate(()=>S.run._lastWinGold);
      assert.equal(end.gold,won.gold+prize,'normal match prize replaced or doubled the duel award');
    }
  };
  const names=process.env.DARE_ONLY?.split(',')||Object.keys(cases);
  for(const name of names) {
    assert(Object.hasOwn(cases,name),'unknown dare '+name);
    await cases[name]();
    console.log(name+' passed');
  }
}

(async()=>{
  const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-audio-output',
    process.env.NO_GL?'--disable-webgl':'--enable-unsafe-swiftshader']});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:offline?'allow':'block'});
    await mute(page);
    page.setDefaultTimeout(24000);
    const errors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    page.on('console',m=>{if(/Hand save skipped|Match sequence/.test(m.text()))errors.push(m.text());});
    try{
      if(offline)await install(page);
      await exercise(page);
    }
    catch(err){
      await shot(page,'failure')?.catch(()=>{});
      console.log('At failure',await page.evaluate(()=>({
        phase:G?.phase,turn:G?.turnNum,roll:G?.turnRollCount,gold:S?.run?.gold,dare:G?._dare,
        dice:G?.pool.map(d=>[d.lane,d.mat,d.val,!!d.sel,!!d.committed]),
        line:document.querySelector('#dareSpeech')?.innerText
      })).catch(()=>null),errors);
      throw err;
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
