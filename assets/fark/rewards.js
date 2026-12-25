// A reward belongs to one settled match. Looking through the fan never deals
// again. Only the final confirmation calls the existing acquisition writers.
const FarkRewards=(()=>{
  const lines={
    Grog:'One more pint and I’d have won!', Mabel:'Mind the gravy stain, dear.',
    Finnick:'Check your other pocket.', Corvus:'I’ll need a receipt.',
    Brutus:'Won fair and square.', Aldric:'Do try to look after it.',
    Whisper:'You never saw me.', Ambrose:'Until we meet again.',
    Corbin:'Can I put that down as a loan?', Dunstan:'Ha! Forged that one myself.',
    Eira:'I signed the back for you.', Golgoth:'…', Krox:'Touch it. I dare you.',
    Mudge:'Free ferry ride if you leave it!', Nebb:'That was my good one!',
    Nell:'Go on. See if you can bluff with it.', Nix:'Ha! Almost scared you off.',
    Osgood:'You’ll have to come and get it.', Pell:'Mind the bent corner.',
    Poll:'I was saving that one!', Rask:'You slipped past my guard.',
    Regis:'Hear ye! I’ve been robbed!', Remny:'First my purse, now this?',
    Rilla:'Keep it, plum. You earned it.', Roan:'One more round for it?',
    Sil:'Use it sparingly.', Sparr:'That’s addressed to me!', Squib:'Was my bluff that bad?',
    Thorne:'A fine catch!', Tuck:'Trade you a pie for it!', Twill:'Oh, please leave me that one!',
    Vess:'Looks better on you.', Odo:'That was my lucky lure.', Ollis:'But I only just got it!',
    Peck:'I knew you’d pick that one.', Ferrand:'A trophy worthy of you!',
    Fenn:'I’ll carve you a die instead!', Tam:'Leave me the pie, then.'
  };
  const owner=o=>o.lesson&&(G._isBoss?toTitleCase(_bossKey(G.rung)):FarkRegulars.identity(G));
  function head(o,talk=false){
    const name=owner(o),svg=name&&typeof FarkRewardHeads!=='undefined'&&FarkRewardHeads.markup(name);
    if(!svg)return '';
    if(!talk)return '<span class="lesson-face" role="img" aria-label="'+name+'’s card">'+svg+'</span>';
    return '<div class="lesson-aside"><span class="lesson-face" role="img" aria-label="'+name+'">'+svg+
      '</span><div class="dlg-scroll"><div class="dlg-text">'+_bsEscape(lines[name]||'My favourite!')+'</div></div></div>';
  }
  function offered(o,i){
    const d=famDef(o.id);
    const sub=o.curse?'Curse · Upgrade':o.upgrade?'Upgrade':d.epic?'Epic':o.tier===3?'Max tier':'';
    return '<button type="button" class="fo-card" onclick="_foOfferTap('+i+')">'+
      '<span class="offer-print">'+famCardArt(o.id,o.tier)+head(o)+'</span>'+
      '<span class="offer-name">'+_bsEscape(d.name)+'</span>'+(sub?'<small>'+sub+'</small>':'')+'</button>';
  }
  function show(rc,offer,message=''){
    const game=G,run=S.run;
    const choices=game._isBoss||game._practice||game._isGauntlet||game._forKeeps?[]:FarkRules.prizeSwaps(run,game.rung);
    const mats=[...new Set(choices.map(p=>p.mat))],gold=_famDeclineGold();
    const fan=offer.map((o,i)=>famCardArt(o.id,o.tier,{style:'--n:'+(i-(offer.length-1)/2)})).join('');
    rc.innerHTML='<div class="fo-wrap rewards" data-step="prizes">'+
      (message?'<div class="prize-note">'+_bsEscape(message)+'</div>':'')+
      '<div class="prize-title">Choose a reward</div>'+
      '<div class="reward-row">'+
        (offer.length?'<button class="prize-fan" type="button"><span class="reward-fan">'+fan+'</span>Card</button>':'')+
        (mats.length?'<button class="reward-dice" type="button"><span>'+_prizeCanvas(0)+'</span>'+_dieShortName(mats[0])+' die</button>':'')+
        '<button class="reward-gold" type="button"><span><img src="Art/Assets/Match/Commoner/Props/optimized/pouch02_opt.webp" alt=""></span>'+gold+' gold</button>'+
      '</div><div class="fo-offer">'+offer.map(offered).join('')+'</div>'+
      '<div class="reward-hand">Your hand</div>'+_foDeckHtml(null)+
      '<button type="button" class="reward-back" aria-label="Back to rewards"><img alt="" src="Art/Assets/Icons/optimized/close_opt.webp"></button>'+
      '<div class="trade-choices"><button type="button">Back</button><button type="button">Take gold</button></div></div>';
    rc.classList.add('show');
    const root=rc.firstChild,title=root.querySelector('.prize-title'),die=root.querySelector('.reward-dice');
    const current=()=>game===G&&S.run===run&&_famOffer===offer&&_famOfferPending()&&!_famReplaceContext&&root.isConnected&&!rc.closest('.fo-focus');
    const fanCards=()=>Array.from(root.querySelectorAll('.reward-fan .fcv'));
    const spread=()=>Array.from(root.querySelectorAll('.fo-offer .fcv'));
    function step(next){
      if(!current())return;
      const was=root.dataset.step;
      const from=(was==='cards'?spread():fanCards()).map(el=>el.getBoundingClientRect());
      root.dataset.step=next;
      root.querySelector('.reward-gold').disabled=next==='gold';
      title.textContent=next==='cards'?'Pick a card':next==='gold'?'Take gold instead?':'Choose a reward';
      if(was==='cards'||next==='cards'){
        (next==='cards'?spread():fanCards()).forEach((el,i)=>_tradeFlight(from[i],el,300+30*i));
        SFX.cardFlip();
      }
    }
    if(offer.length)root.querySelector('.prize-fan').onclick=()=>step('cards');
    root.querySelector('.reward-back').onclick=()=>step('prizes');
    root.querySelector('.reward-gold').onclick=()=>{if(root.dataset.step!=='gold')step('gold')};
    const confirm=root.querySelector('.trade-choices');
    confirm.firstChild.onclick=()=>step('prizes');
    confirm.lastChild.onclick=()=>{if(current()&&root.dataset.step==='gold')famDraftDecline()};
    if(die){
      if(mats.length>1)die.lastChild.textContent='Die';
      _paintMenuDice(die,[{mat:mats[0]}],[]);
      die.onclick=()=>{
        if(!current())return;
        _openDiePrize(game,run,()=>game===G&&run===S.run&&_famOffer===offer&&_famOfferPending()&&root.isConnected,()=>{_famResolvedOffer=offer});
      };
    }
    _foFocusPrep();_foInstallDrag();
  }
  function compare(o,origin){
    if(_famReplaceContext||!_famOfferPending(o)||!famDef(o.id)||document.querySelector('#end-ov.fo-focus'))return;
    const run=S.run,limit=_handLimit(),held=run.fcards||[],target=held.findIndex(c=>c.id===o.id);
    const swap=!o.upgrade&&held.length===limit;
    const ctx=_famReplaceContext={run,cards:JSON.stringify(held),offer:o,index:null,swap,target};
    window._famReplaceOffer=o;
    const slots=_foLayout(held.length).map(i=>{
      if(i===null)return '<div class="empty-place"></div>';
      const c=held[i];
      return '<button type="button" data-index="'+i+'" aria-pressed="'+(o.upgrade&&target===i)+'" onclick="_tradeSelect('+i+')">'+
        famCardArt(c.id,c.tier)+'<span>'+_bsEscape(famDef(c.id).name)+'</span></button>';
    }).join('');
    const ov=document.getElementById('end-ov'),start=_tradePrints(ctx).map(el=>el?.getBoundingClientRect());
    if(origin?.width)start[0]=origin;
    const stage=ctx.stage=document.createElement('div'),d=famDef(o.id);
    stage.className='trade-in reward-read';
    stage.setAttribute('role','group');stage.setAttribute('aria-label',d.name);
    const change=o.upgrade?famUpgradeLabel(d,o.tier):'',note=!o.upgrade&&FarkRules.rewardNote(d,o.tier,G);
    const aside=head(o,true);
    ctx.caption=change?'<strong>'+_bsEscape(change)+'</strong>':note?_bsEscape(note):swap?'Tap a card to compare.':'';
    stage.innerHTML=_tradeEntry(o,'take')+aside+
      '<div class="reward-hand">'+(swap?'Choose a card to replace':'Your hand')+'</div>'+
      '<div class="trade-slots">'+slots+'</div>'+
      '<div class="trade-compare" aria-live="polite">'+
        ctx.caption+
      '</div><div class="trade-choices"><button type="button" onclick="_famReplaceCancel()">Back</button>'+
      '<button type="button" '+(swap?'disabled ':'')+'onclick="_famReplaceDo()">'+(swap?'Swap':o.upgrade?'Upgrade':'Take card')+'</button></div>';
    ov.appendChild(stage);ov.classList.add('trading');
    if(aside){
      const paper=stage.querySelector('.dlg-scroll'),text=paper.firstChild;
      ctx.stop=dlgBubbleWatch(paper,text,_bbSeed(text.textContent));
    }
    if(!_quietMotion()){
      _tradeFlight(start[0],stage.querySelector('.take .fcv'),350);
      for(const b of stage.querySelectorAll('[data-index]'))_tradeFlight(start[+b.dataset.index+1],b.firstChild,370);
    }
    window._rewardFocus=stage;_idlePrint(stage,'_rewardFocus');
  }
  function inspect(ctx,index){
    const sheet=ctx.stage;
    const reset=!ctx.swap&&ctx.index===index;
    ctx.index=reset?null:index;
    const selected=reset?ctx.target:index;
    sheet.querySelectorAll('.trade-slots button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.index===selected)));
    const text=sheet.querySelector('.trade-compare');
    text.innerHTML=reset?ctx.caption:_tradeEntry(ctx.run.fcards[index],ctx.swap?'give':'keep');
    if(ctx.swap)sheet.querySelector('.trade-choices button:last-child').disabled=false;
  }
  function finish(delay=480){
    const game=G,run=S.run,ov=document.getElementById('end-ov');
    if(!game||game._leavingPrize)return;
    game._leavingPrize=true;
    _endScreenPhase='leaving';
    ov.querySelector('#end-btns').style.display='none';
    ov.querySelector('#resCard').inert=true;
    setTimeout(()=>{
      if(G===game&&S.run===run&&ov.classList.contains('show'))exitMatch();
    },_quietMotion()?100:delay);
  }
  return {show,compare,inspect,finish};
})();
