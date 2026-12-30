'use strict';
// Run in a disposable Playwright page on fark_proto.html after startup.
// Real handlers and ledgers, deterministic faces and immediate presentation callbacks.
module.exports=async function checkCards(page){
  return page.evaluate(()=>{
    _getS();S.run=_freshRun();S.settings.music=false;
    let count=0;
    function eq(a,b,key){if(a!==b)throw Error(key+' got '+JSON.stringify(a)+' expected '+JSON.stringify(b));count++;}
    const errors=[],noop=()=>{};
    const render=famRenderRow;
    const report=console.error;
    console.error=(...args)=>{errors.push(args.join(' '));report(...args);};
    _familyCue=_cardRead=famRenderRow=_famPop=famLog=updHUD=refreshSelUI=refreshKeptTray=setStatusMsg=setBtns=
      _updatePlayerCardVisuals=_updateNpcCardVisuals=_updateCardGlints=triggerCard=spawnPop=save=showScreen=
      _markSeatResult=_checkNightFail=_refreshBankLabel=_renderSelTags=_placeTurnText=_famRefloatGhosts=_honeyMarks=noop;
    _afterRowSettle=(row,ms,f)=>f();_savedThrow=(side,id,free,f)=>f();_diceRowInMotion=()=>false;
    const draw=_matchRandom,roll=_rollD;
    _quietMotion=()=>true;_turnLater=(scope,f)=>f();
    const confirm=()=>document.querySelector('.fk-actions button:last-child').click();
    _matchRandom=()=>0;_rollD=()=>1;
    let dead=0;
    _tryBustSave=()=>false;doBust=()=>{dead++;};_resolveDeadRoll=()=>{dead++;};
    function inst(id,tier=1){const d=famDef(id);return {id,tier,state:{},charges:d.charges?.[tier-1]||0};}
    function reset(ids=[],tier=1,actor='p'){
      G=newG({...RUNGS[0]},[],[],0,0);
      G.pF=[];G.oF=[];G[actor+'F']=ids.map(id=>inst(id,tier));
      G.phase=actor==='p'?'choosing':'opp';G.pPts=G.oPts=3000;G.target=10000;
      G.turnNum=4;G.turnRollCount=2;G.matchDice=Array(6).fill('bone');G.matchOppDice=G.matchDice.slice();
      G.pool=[5,3,5,4,4,1].map((val,lane)=>({val,lane,mat:'bone',committed:false,sel:false}));
      G.oppDice=G.pool.map(d=>({...d}));
      _beginTurn(G,actor);
      return G[actor+'F'][0];
    }
    const on=(hook,actor='p',more={})=>{const ev={actor,...more};famFire(hook,ev);return ev;};
    for(let t=1;t<=3;t++){
      for(const side of ['p','o']){
        const c=reset(['short_fuse','slow_cook','bloom','vanguard_f'],t,side);
        const commit=()=>on('commit',side,{isTriple:true,jade:[{}],hitFirst:true,preview:true});
        _countThrow(side,2);eq(commit()._mul,1,'early fuse');
        _countThrow(side,3);eq(commit()._mul,t+1,'fuse '+side);
        eq(commit()._delta,[450,625,800][t-1],'bloom and vanguard');
        eq(G[side+'F'][1].state.acc,[200,350,500][t-1],'cook '+side);
        on('bust',side);eq(G[side+'F'][1].state.acc,0,'cook reset');
        reset(['retort'],t,side);on('cardHit',side);
        eq(G[side==='p'?'oPts':'pPts'],3000-[400,550,700][t-1],'retort');
        for(const pts of [0,499,500,950]){
          const omen=reset(['ill_omen'],t,side);famUse(0,side);
          if(side==='p'){
            eq(omen.charges,1,'opening omen is free');
            document.querySelector('.fp-omen-bets [data-bet=under]').click();
          }
          eq(omen.charges,0,'prediction spends once');
          on('rivalTurn',side,{pts});on('rivalTurn',side,{pts});
          const take=[600,900,1200][t-1],risk=150;
          eq(G[side+'Pts'],pts>=500?3000:3000+take,'omen');
          eq(G[side==='p'?'oPts':'pPts'],pts>=500?3000+risk:3000-take,'omen rival');
        }
        for(const id of ['double_or_nothing','sleight','preserve','honeytrap','stargazer']){
          const item=reset([id],t,side),p=side==='p';
          G.pool[0].sel=true;G.kept=[{dice:[{mat:'bone',val:5,lane:2}],vals:[5],pts:50}];G.pool[2].committed=true;
          G.oppDice[0].kept=G.oppDice[2].kept=true;
          const before=item.charges;
          famUse(0,side,p&&id==='preserve'?G.pool[0]:null);
          if(p&&id==='sleight')document.querySelector('.fp-traps button').click();
          famUse(0,side);
          eq(item.charges,before-1,id+' spend once '+side);
          if(id==='preserve')eq((p?G._famPreserve:G._ovDie).bonus,t===3?150:0,'saved bonus '+side);
          const result={double_or_nothing:item.state.armed,sleight:p?!!_lmLive('_sleight').length:!!G._oSleight,
            preserve:(p?G._famPreserve:G._ovDie)?.val,honeytrap:p?G._famHoneyVal:G._oHoneyVal,
            stargazer:(p?G._famPeekVals:G._oPeekVals)?.length}[id];
          eq(result,({double_or_nothing:true,sleight:true,preserve:5,honeytrap:5,stargazer:p?5:4})[id],id+' '+side);
          if(id==='double_or_nothing'){
            eq(before,t===1?1:2,'coin uses');
            eq(FarkRescues.expireBet(G,side),true,'bust burns the armed flip');
            eq(FarkRescues.expireBet(G,side),false,'second bust callback');
            eq(item.charges,before-1,'bust keeps spare');
            famUse(0,side);
            eq(item.charges,0,'no spare after last bet');
            eq(item.state.armed,t>1,'another flip only after upgrading');
          }
        }
      }
      const omen=reset(['ill_omen'],t);
      famUse(0);document.querySelector('.fp-choice .fk-actions button').click();
      eq(omen.charges,1,'cancel omen');eq(!G._famIllOmen,true,'no prediction');
      famUse(0);document.querySelector('[data-bet=bust]').click();
      on('rivalTurn','p',{pts:0,busted:true});on('rivalTurn','p',{pts:0,busted:true});
      eq(G.pPts,3000+[1200,1800,2400][t-1],'bust bet pays twice');
      eq(G.oPts,3000-[1200,1800,2400][t-1],'bust bet actual transfer');
      reset(['ill_omen'],t);famUse(0);document.querySelector('[data-bet=bust]').click();
      on('rivalTurn','p',{pts:0});
      eq(G.pPts,3000,'blank turn does not count as bust');
      eq(G.oPts,3150,'wrong call pays rival');
      for(const id of ['powder_keg','encore']){
        const c=reset([id,'slow_cook'],t);
        G.pool[2].committed=true;G.pool[1]._frozen=true;G.pool[3].sel=true;
        G.kept=[{dice:[G.pool[2]],pts:50}];G._turnBonusPot=250;G.turnPts=300;
        G._famHoneyVal=5;G._famPeekVals=[{lane:4,val:6}];
        famUse(0);
        eq(c.charges,id==='powder_keg'&&t===3?1:t-1,id);eq(G.turnRollCount,3,id+' rolls');
        eq(G.pF[1].state.acc,[100,175,250][t-1],id+' cook');
        eq(G.pool[0].val,5,id+' honey');eq(G.pool[4].val,6,id+' forecast');
        eq(G._famPeekVals,null,'consumed forecast');
        eq(G.pool[1].val,id==='powder_keg'?1:3,id+' frozen');
        eq(G.kept.length,id==='powder_keg'?0:1,id+' kept');eq(G.phase,'choosing',id);
        eq(G.turnPts,id==='powder_keg'?(t===3?550:250):300,id+' pot');
      }
      let card=reset(['fools_gold_f'],t);G.pool[1]._frozen=true;
      eq(on('deadRoll','p',{free:G.pool})._claimed,true,'rescue');confirm();eq(card.charges,t-1,'fools');
      eq(G.pool[1].val,3,'frozen protected');eq(G.phase,'choosing','rescue success');
      card=reset(['fools_gold_f'],t);_rollD=()=>2;G.pool=G.pool.slice(0,2);
      on('deadRoll','p',{free:G.pool});confirm();eq(card.state.burn,true,'debt armed');
      on('bust','p',{lost:350});on('bust','p',{lost:350});eq(G.pPts,2650,'debt once');
      _rollD=()=>1;
      card=reset(['lucky_dip'],t);
      for(const d of G.pool){d.el=document.createElement('div');d.el.style.cssText='width:44px;height:44px';document.body.append(d.el);}
      let dips=0;
      _matchRandom=()=>{dips++;return 0;};
      famUse(0,'p',G.pool[0]);document.querySelector('.fp-seat[data-lane="2"]').click();
      eq(dips,0,'looking at the cup draws nothing');eq(card.charges,1,'cup opening is free');
      document.querySelector('.fp-dip .fk-actions button').click();
      eq(dips,0,'cancel cup without a draw');eq(card.charges,1,'cancel cup without spending');
      famUse(0,'p',G.pool[0]);document.querySelector('.fp-seat[data-lane="2"]').click();
      confirm();
      eq(dips,t===3?2:1,'lucky dip uses existing draws');eq(card.charges,0,'shake spends exactly once');
      eq(G.pool[2].val,t===1?5:1,'dip guarantee');eq(G.pool[0].val,1,'other face');
      eq(G.pool[1].val,3,'untargeted lane');eq(G.phase,'choosing','dip hands control back');
      for(const d of G.pool)d.el.remove();
      _matchRandom=()=>0;
      card=reset(['steady_hand'],t);G.pool[1].el=document.createElement('div');
      G.pool[1].el.style.cssText='width:44px;height:44px';document.body.append(G.pool[1].el);
      famUse(0);eq(card.charges,t+1,'steady target');document.querySelector('.fp-seat[data-lane="1"]').click();
      G.pool[1].el.remove();
      eq(!!document.querySelector('.fk-die'),false,'no flick step');eq(G.pool[1].val!==3,true,'steady face');eq(card.charges,t,'steady cost');
      card=reset(['transmute'],t);
      const collide=()=>{
        for(const d of G.pool){d.el=document.createElement('div');d.el.style.cssText='width:44px;height:44px';document.body.append(d.el)}
        famUse(0,'p',G.pool[1]);
      };
      collide();document.querySelector('.fp-seat[data-picked=yes]').click();eq(card.charges,t,'cancel free');
      famUse(0,'p',G.pool[1]);document.querySelector('.fp-seat').click();
      eq(G.pool[1].val,5,'transmute');eq(card.charges,t-1,'transmute cost');
      for(const d of G.pool)d.el.remove();
      card=reset(['sacrifice'],t);famUse(0,'p',G.pool[1]);
      eq(G.matchDice.length,5,'sacrifice');eq(G._sacPot,[800,1200,1600][t-1],'sacrifice bonus');
    }
    reset(['cultivate']);const jade={lane:3};
    for(let i=0;i<2;i++)eq(on('commit','p',{scoredJade:[jade],wildJade:[jade],preview:true})._delta,150,'same preview');
    eq(on('commit','p',{scoredJade:[jade],wildJade:[jade]})._delta,150,'grow immediately');
    eq(on('commit','p',{scoredJade:[jade]})._delta,150,'cultivate');
    eq(on('commit','p',{scoredJade:[{lane:1}]})._delta,0,'other lane');
    reset(['tamper']);G.oF=[inst('slow_cook'),inst('reprisal',3)];
    famUse(0);eq(G.oF[1].broken,true,'tamper');
    reset(['encore'],3,'o');G.oppDice[0].kept=true;
    const loose=G.oppDice.slice(1);
    FarkOpponent.clearSpent();
    // Rival row actions commit on the turn ticket, never through a player's picker.
    let encore;
    eq(FarkOpponent.play({free:loose,keep:[loose[1],loose[4]],score:100,bank:0,
      roll:1,capped:false,done:out=>encore=out}),true,'encore accepted');
    eq(!!encore?.throw,true,'encore counts as a throw');eq(G.oF[0].charges,2,'encore spent once');
    eq(G.oppDice[0].val,5,'encore kept');eq(G.oppDice[1].val,1,'encore new');

    for(const c of NPC_CARDS){
      reset();G.oCards=[c.id];G.rung={...RUNGS.find(r=>r.cardPool.includes(c.id))||RUNGS[0]};
      const r=G.rung,e=c.effect;G.rung.agg=-100;
      _npcOpeningCards(r);
      if(e.type==='start_bonus')eq(G.oPts,3000+e.amount,c.id);
      if(e.mechanic==='immune_modifiers')eq(G.rung.agg,RUNGS[r.id].agg,c.id);
      if(e.mechanic==='hidden_cards')eq(_npcHandHidden(),true,c.id);
      if(e.mechanic==='reduce_first_roll'){
        G.turnRollCount=0;_npcFirstThrowCards();eq(G.numDice,5,c.id);
        G.numDice=6;G.turnRollCount=1;_npcFirstThrowCards();eq(G.numDice,6,c.id+' next');
      }
      if(e.mechanic==='challenge'){_npcTurnCards();eq(G.npcCardState.challengeThreshold,e.threshold,c.id);}
      if(['swap_die','steal_die'].includes(e.mechanic)){
        G.matchDice=['silver','silver','bone'];G.matchOppDice=['bone','bone'];G.pool=[];
        _npcTurnCards();_npcTurnCards();
        eq(G.matchDice.join(),({best_for_worst:'bone,silver,bone',downgrade_best:'bone,bone,bone',take_best:'silver,bone',take_and_use:'silver,bone'})[e.mode],c.id);
        eq(G.matchOppDice.includes('silver'),['take_and_use','best_for_worst'].includes(e.mode),c.id+' received');
      }
      if(e.mechanic==='swap_best_to_3'){
        const free=G.pool;
        _npcAfterThrow(free);eq(free[5].val,e.swapTo||3,c.id);
        eq(free[0].val,e.swapTo||3,c.id+' second');eq(free[2].val,5,c.id+' untouched');
        _npcAfterThrow(free);eq(G.npcCardState.usedOnce[c.id],_useCap(c.id),c.id+' cap');
      }
      if(e.mechanic==='reroll_all_kept'){
        G.pF=[inst('retort')];const d=G.pool[0];d.committed=true;
        G.kept=[{pts:50,vals:[5],dice:[_keepFace(d)]}];
        _npcAfterThrow(G.pool.slice(1));eq(d.val,1,c.id);eq(G.turnPts,100,c.id+' new total');eq(G.oPts,2600,c.id+' hit');
      }
    }
    const trophyReads=[];
    _cardRead=(side,id,copy)=>{if(_isTrophy(id))trophyReads.push([id,copy]);};
    reset();G.pCards=['grogs_flask'];G.activeCardState.usedCards.grogs_flask=1;
    G.pool[1].sel=true;G.pool[3]._frozen=true;
    activateCard('grogs_flask');
    eq(trophyReads.at(-1)?.[1],'Rerolled 1 die.','single Flask target');
    eq(G.pool[1].val,3,'selected stays');eq(G.pool[3].val,4,'frozen stays');
    eq(_stitchRoll(['bone','bone']).vals.join(''),'111','rescue roll of 3');
    for(const c of CARDS.filter(c=>_isTrophy(c.id))){
      reset();G.pCards=[c.id];G.activeCardState.usedCards[c.id]=c.maxUses;
      if(c.id==='loan')G.phase='idle';
      if(c.id==='frozen_die')G.pool[2].sel=true;
      if(c.id==='alchemists_chisel'){
        G.pool[1].sel=G.pool[3].sel=true;G.pool[1].lane=4;G.pool[3].mat='silver';
      }
      if(c.id==='double_down'){G._turnBonusPot=300;G.kept=[{vals:[5],pts:50,dice:[{val:5,mat:'bone'}]}];}
      if(c.id==='the_pyre')G.pF=[inst('slow_cook')];
      if(c.id==='grogs_flask'){
        G.pool[1].val=4;eq(_flaskTargets().length,0,'keep scoring triples');G.pool[1].val=3;
      }
      const rollNow=handleRoll;
      if(c.id==='gamblers_eye')handleRoll=()=>{G.eyeRolled=true;};
      const target=c.id==='alchemists_chisel'?[G.pool[3],G.pool[1]]:c.id==='gamblers_eye'?[G.pool[0]]:c.id==='frozen_die'?G.pool[2]:null;
      activateCard(c.id,target);handleRoll=rollNow;
      eq(G.activeCardState.usedCards[c.id],c.maxUses-1,c.id+' spent');
      switch(c.id){
        case 'the_pyre':document.querySelector('.pyre-card').click();eq(G.activeCardState.pyreBonus,500,c.id);eq(G.pF[0].broken,true,'burnt');_countThrow('p',4);eq(G.pF[0].state.acc,undefined,'burnt passive');break;
        case 'frozen_die':eq(G.pool[2]._frozen,true,c.id);break;
        case 'grogs_flask':eq(trophyReads.at(-1)?.[1],'Rerolled 2 dice.',c.id);eq(G.pool[1].val!==3&&G.pool[3].val!==4,true,c.id);break;
        case 'second_wind':eq(G.activeCardState.secondWindActive,true,c.id);break;
        case 'loan':eq(G.pPts,4500,c.id);eq(G._loanRemaining,5,'note');break;
        case 'gamblers_eye':eq(G.eyeRolled,true,c.id);eq(G.pool[0]._frozen,true,'held die');eq(G._geExclude[1],3,'fresh roll');break;
        case 'alchemists_chisel':eq(G.matchDice[4],'silver',c.id);eq(G.pool[3].sel,true,'independent keep');break;
        case 'double_down':eq(G.turnPts,400,c.id);eq(trophyReads.at(-1)?.[1],'Kept 50 → 100. Rerolling all dice.',c.id);break;
        default:throw Error('untested '+c.id);
      }
    }
    reset(['transmute']);
    const last=G.pool[0];G.pool=[last,{val:3,mat:'bone',lane:1}];
    for(const d of G.pool){d.el=document.createElement('div');d.el.style.cssText='width:44px;height:44px';document.body.append(d.el)}
    famUse(0,'p',last);document.querySelector('.fp-seat:nth-child(2)').click();
    for(const d of G.pool)d.el.remove();
    eq(dead,4,'changing the last scoring die');
    const bonusRandom=_diceRandom;
    reset(['dead_mans_wager']);G.phase='idle';
    eq(_famWhyNot(G.pF[0]),'ROLL FIRST','wait for the ordinary roll');
    G.phase='choosing';G.turnPts=0;
    let draws=0;_diceRandom=()=>{draws++;return 0;};
    famCardTap(0);document.querySelector('.fp-wager .fk-actions button:first-child').click();
    eq(draws,0,'cancel without drawing');eq(G.pF[0].charges,1,'cancel without paying');
    for(const tier of [1,2,3])for(const face of [1,2,3,4,5,6]){
      const wager=reset(['dead_mans_wager'],tier),uses=wager.charges;G.turnPts=0;
      const mult=FarkRules.wagerFaces(tier)[face-1],prior=dead;
      draws=0;_diceRandom=()=>{draws++;return (face-.5)/6;};
      eq(_famWhyNot(wager),'','no scoring selection required');
      famUse(0);confirm();
      eq(draws,1,'draw once');eq(wager.charges,uses-1,'pay once');
      eq(G._deathMultiplier||0,mult,'exact face reward');
      eq(dead-prior,mult?0:1,'every skull busts');
      if(mult&&uses>1)eq(_famWhyNot(wager),'ALREADY ACTIVE','no double spending');
    }
    _diceRandom=bonusRandom;eq(dead,13,'nine skulls across three tiers');
    reset();G._oSleight=3;const oldFace=G.pool[2].val;
    G.pool[2].sel=true;G.turnPts=100;
    eq(_bankQuote().status,'trap','cannot promise points before Sleight');
    eq(_hasWager(_bankQuote()),false,'Sleight is not a coin flip');
    eq(FarkPlay.spring([G.pool[0]]),false,'sleight ignores other lanes');
    eq(FarkPlay.spring([G.pool[2]]),true,'sleight springs on target');
    eq(G.pool[2].val===oldFace,false,'sleight changed face');
    eq(FarkPlay.spring([G.pool[2]]),false,'sleight spent');
    reset();_lmArm('_sleight',2,1);
    const marked={lane:2,ench:{t:'fog'}};
    eq(_iconRefused(marked),true,'no double booking');
    _lmBustDisarm();eq(_iconRefused(marked),false,'bust clears the trap');
    G.matchOppDice.length=2;
    for(const t of ['trade','fog','snare','snuff'])eq(_iconRefused({lane:2,ench:{t}}),true,'no absent targets '+t);
    reset(['stargazer'],2);
    G.pool.forEach((d,i)=>{d.committed=i<3;d.sel=i>=3});famUse(0);
    eq(G._famPeekVals?.length,6,'forecast includes returning dice on hot hand');
    reset(['honeytrap','stargazer','steady_hand'],2);
    G.pool[0].sel=G.pool[2].sel=true;
    famUse(0);famUse(1);G.pool[3].el=document.createElement('div');
    famUse(2,'p',G.pool[3]);
    eq(G._famHoneyVal,5,'honey survives single edit');
    eq(G._famPeekVals?.length,6,'forecast survives single edit');
    reset();G.oCards=['royal_seizure'];G.matchDice=['silver'];_npcTurnCards();eq(G.matchDice.length,1,'last die safe');
    reset();G.oCards=['collateral_die'];_npcTurnCards();eq(G.npcCardState.usedOnce.collateral_die,undefined,'no downgrade on bone');
    reset();G.matchOppDice=['bone','jade','amber','lead','iron','flint'];
    G._oCultArr=[1,2,3,4,5,6];G._oEnchArr=[null,{t:'tithe'},{t:'ward'},null,null,null];
    _playDieTransfer('collateral_die','p');
    eq(G.matchOppDice.join(),'bone,bone,bone,lead,iron,flint','both Collateral picks');
    eq(G._oCultArr.join(),'1,0,0,4,5,6','only vacated seats reset');
    eq(G._oEnchArr.filter(Boolean).length,0,'marks left with dice');
    G.matchOppDice=['bone','bone','bone'];
    eq(_glintReady('collateral_die'),false,'no downgrades');
    eq(_glintReady('royal_seizure'),false,'seizure floor');
    reset();G.matchDice=['silver','bone'];G.matchOppDice=['jade','amber'];
    G.oCards=['blessed_confiscation'];_npcTurnCards();
    eq(G.matchDice.join(),'bone','die gone for the match');
    eq(G.matchOppDice.join(),'jade,amber','Ambrose keeps his better dice');
    reset();S.run.fcards=[inst('the_tab'),inst('high_table'),inst('marked_table')];S.run.gold=200;
    famTabTake();famTabTake();eq(S.run.gold,450,'borrow only once');_tabSettle();eq(S.run.gold,50,'repayment');
    eq(_seatTarget({target:2000}),2500,'high table');S.run.points=4;S.run._hotdNext=true;_hotdToll();eq(S.run.points,3,'hair of the dog');
    _rsFire('matchArmed',{plays:{double_stakes:true,for_keeps:true}});
    eq(G._doubleStakes,true,'double stakes');eq(G._forKeeps,true,'wager');
    S.run.dice=['silver',...Array(5).fill('bone')];S.run.diceInv=[];
    const route={win:false,isHandicap:true,curseLoss:2,_forKeeps:true};
    _settleEndRoute(route);_settleEndRoute(route);
    eq(S.run.points,1,'marked table');eq(route._fkLost,'silver','for keeps');eq(S.run.dice.length,6,'replacement');
    reset();G.oCards=['old_roads','the_quiet_decree','royal_seizure'];
    G.oF=[inst('vanguard_f'),inst('sleight'),inst('pickpocket')];
    const hidden=()=>document.querySelectorAll('#famRowO .facedown').length;
    render();eq(hidden(),6,'old roads conceals both kinds of card');
    _revealOpponentCard('sleight');_revealOpponentCard('royal_seizure');render();
    eq(hidden(),4,'old roads reveals only played cards');
    // Invalid selections should offer a real way out, without counting
    // already-kept dice or prompting over a card's targeting mode.
    reset();
    const hint=(faces,n)=>{
      G.pool.forEach((d,i)=>{d.val=faces[i];d.sel=i<n;});
      return _keepHint(G.pool.filter(d=>d.sel));
    };
    const triple=[3,3,3,4,1,6];
    eq(hint(triple,1),'Tap two more 3s','start a set');
    eq(hint(triple,2),'Tap one more 3','finish a set');
    eq(hint(triple,4),'Deselect the 4','remove a non-scorer');
    G.pool[2].committed=true;
    eq(hint(triple,2),'These dice don’t score together','ignore a kept match');
    G.pool[2].committed=false;
    eq(hint([2,3,4,1,6,5],2),'Select all six to score','complete a straight');
    G.pool[5].mat='jade';
    eq(hint([3,3,2,4,1,6],2),'Add a wild die','wild can complete a scoring group');
    G.pool[5].mat='bone';
    _dieChoice={hooks:[]};
    eq(hint(triple,2),'','card targeting takes priority');_cancelDieChoice();
    // Exercise both charges on the SAME die with the real match stream.
    // Only the current face is excluded. Silver keeps its weighted table.
    _matchRandom=draw;_rollD=roll;
    for(const mat of ['bone','silver']){
      let repeats=0;
      for(let seed=42;seed<106;seed++){
        const hand=reset(['steady_hand']),die=G.pool[1];
        die.el=document.createElement('div');die.mat=mat;
        G._random=_newMatchRandom(seed);
        const expected=_newMatchRandom(seed).streams.playerDice,faces=_enchFaces(mat,null);
        let first;
        for(let i=0;i<2;i++){
          const choices=faces.filter(f=>f!==die.val),next=choices[Math.floor(_randomFloat(expected)*choices.length)];
          famUse(0,'p',die);
          eq(hand.charges,1-i,'Steady Hand charges');
          eq(G._random.streams.playerDice.draws,i+1,'one fresh draw per reroll');
          eq(die.val,next,'Steady Hand result');
          eq(die.el._trueVal,next,'face handed to renderer');
          if(i===0)first=next;else if(first===next)repeats++;
        }
      }
      eq(repeats,0,'Steady Hand always changes the face');
    }
    eq(errors.length,0,errors.join('; '));
    return count;
  });
};

if(require.main===module){
  // Pass an isolated local test server, e.g. node tools/card-browser.cjs http://127.0.0.1:8000
  (async()=>{
    const url=new URL('/fark_proto.html',process.argv[2]);
    if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Use a local checkout');
    const browser=await require('playwright').chromium.launch({headless:true,args:['--mute-audio','--disable-audio-output'],channel:process.env.BROWSER_CHANNEL||undefined});
    try{
      const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await require('./mute-test-page.cjs')(page);
      await page.goto(url.href,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>typeof newG==='function'&&typeof FarkTurns!=='undefined');
      const n=await module.exports(page);
      if(errors.length)throw Error(errors.join(', '));
      console.log(n,'browser checks passed');
    }finally{await browser.close();}
  })().catch(err=>{console.error(err);process.exitCode=1;});
}
