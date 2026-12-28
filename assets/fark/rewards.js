// A reward belongs to one settled match. Looking through the fan never deals
// again. Only the final confirmation calls the existing acquisition writers.
const FarkRewards=(()=>{
  const lines={
    Grog:'Another round?', Mabel:'Mind the gravy!', Finnick:'Check your gold.',
    Corvus:'Sign here.', Brutus:'Fair fight.', Aldric:'How gallant.',
    Whisper:'Hush, now.', Ambrose:'Until next time.',
    Corbin:'Just a loan?', Dunstan:'Made it myself!', Eira:'I signed it.',
    Golgoth:'…', Krox:'I dare you.', Mudge:'Free ride?',
    Nebb:'My best one!', Nell:'Nice bluff.', Nix:'You bit!',
    Osgood:'Come get it.', Pell:'Bent corner.', Poll:'I need that!',
    Rask:'Well played.', Regis:'Robbery!', Remny:'That too?',
    Rilla:'Yours, plum.', Roan:'Play for it?', Sil:'Use it wisely.',
    Sparr:'My mail!', Squib:'You knew?', Thorne:'Fine catch!',
    Tuck:'Pie instead?', Twill:'Please, no!', Vess:'It suits you.',
    Odo:'My lucky one!', Ollis:'But it’s new!', Peck:'I knew it.',
    Ferrand:'A fine trophy!', Fenn:'Trade you?', Tam:'Leave the pie!'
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
    const titleText=message?'Choose a bonus':'Choose a reward';
    const choices=game._isBoss||game._practice||game._isGauntlet||game._forKeeps?[]:FarkRules.prizeSwaps(run,game.rung);
    const mats=[...new Set(choices.map(p=>p.mat))],gold=_famDeclineGold();
    const fan=offer.map((o,i)=>famCardArt(o.id,o.tier,{style:'--n:'+(i-(offer.length-1)/2)})).join('');
    rc.innerHTML='<div class="fo-wrap rewards" data-step="prizes">'+
      (message?'<div class="prize-note">'+_bsEscape(message)+'</div>':'')+
      '<div class="prize-title">'+titleText+'</div>'+
      '<div class="reward-row">'+
        (offer.length?'<button class="prize-fan" type="button"><span class="reward-fan">'+fan+'</span>Card</button>':'')+
        (mats.length?'<button class="reward-dice" type="button"><span>'+_prizeCanvas(0)+'</span>'+_dieShortName(mats[0])+' die</button>':'')+
        '<button class="reward-gold" type="button"><span><img src="Art/Assets/Match/Commoner/Props/optimized/pouch02_opt.webp" alt=""></span>+'+gold+' gold</button>'+
      '</div><div class="fo-offer">'+offer.map(offered).join('')+'</div>'+
      '<div class="reward-hand">Your hand</div>'+_foDeckHtml(null)+
      '<button type="button" class="reward-back" aria-label="Back to rewards"><img alt="" src="Art/Assets/Icons/optimized/close_opt.webp"></button>'+
      '<div class="trade-choices"><button type="button">Back</button><button type="button">Take '+gold+'g</button></div></div>';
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
      title.textContent=next==='cards'?'Pick a card':next==='gold'?(message?'Take bonus gold?':'Take gold instead?'):titleText;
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
      if(choices[0].mark){
        const icon=document.createElement('img');
        icon.className='prize-sign';icon.src=_signArt(choices[0].mark.t);
        icon.alt=_enchDef(choices[0].mark.t).name;
        die.firstChild.appendChild(icon);
      }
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
      // Only a full hand lets the player select a replacement. Other cards
      // open the same read-only preview as the fan and the shelf.
      const action=swap?'aria-pressed="false"':(o.upgrade&&target===i?'class="upgrading" ':'')+'aria-haspopup="dialog"';
      return '<button type="button" data-index="'+i+'" '+action+' onclick="_tradeSelect('+i+')">'+
        famCardArt(c.id,c.tier)+'<span>'+_bsEscape(famDef(c.id).name)+'</span></button>';
    }).join('');
    const ov=document.getElementById('end-ov'),start=_tradePrints(ctx).map(el=>el?.getBoundingClientRect());
    if(origin?.width)start[0]=origin;
    const stage=ctx.stage=document.createElement('div'),d=famDef(o.id);
    stage.className='trade-in reward-read'+(swap?' swapping':'');
    stage.style.setProperty('--ink',FAMILIES[d.fam]?.color||'#ffcc70');
    stage.setAttribute('role','group');stage.setAttribute('aria-label',d.name);
    const change=o.upgrade?famUpgradeLabel(d,o.tier):'',note=!o.upgrade&&FarkRules.rewardNote(d,o.tier,G);
    const aside=head(o,true);
    const detail=change||note;
    const compare=swap?'<div class="trade-compare" aria-live="polite">'+held.map((c,i)=>
      '<div aria-hidden="true" data-for="'+i+'">'+_tradeEntry(c,'give')+'</div>').join('')+'</div>':'';
    stage.innerHTML='<div class="trade-prize">'+_tradeEntry(o,'take',aside)+
      (detail?'<div class="trade-note'+(change?' upgrade':'')+'">'+_bsEscape(detail)+'</div>':'')+'</div>'+
      '<div class="reward-hand">'+(swap?'Choose a card to replace':'Your hand')+'</div>'+
      '<div class="trade-slots">'+slots+'</div>'+compare+
      '<div class="trade-choices"><button type="button" onclick="_famReplaceCancel()">Back</button>'+
      '<button type="button" '+(swap?'disabled ':'')+'onclick="_famReplaceDo()">'+(swap?'Swap':o.upgrade?'Upgrade':'Take card')+'</button></div>';
    ov.appendChild(stage);ov.classList.add('trading');
    if(aside){
      const paper=stage.querySelector('.dlg-scroll'),text=paper.firstChild;
      const stop=dlgBubbleWatch(paper,text,_bbSeed(text.textContent));
      ctx.stop=()=>{stop?.();if(typeof SFX!=='undefined')SFX.hush?.();};
      if(typeof SFX!=='undefined')SFX.speak?.(owner(o),G,'PRIZE');
    }
    if(!_quietMotion()){
      _tradeFlight(start[0],stage.querySelector('.prize-printing'),350);
      for(const b of stage.querySelectorAll('[data-index]'))_tradeFlight(start[+b.dataset.index+1],b.firstChild,370);
    }
    window._rewardFocus=stage;_idlePrint(stage,'_rewardFocus');
  }
  function inspect(ctx,index){
    const sheet=ctx.stage;
    if(!ctx.swap){
      const held=ctx.run.fcards[index];
      FarkFocus.card(sheet.querySelector('[data-index="'+index+'"]'),held.id,held.tier,{held:true});
      return;
    }
    ctx.index=index;
    sheet.querySelectorAll('.trade-slots button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.index===index)));
    sheet.querySelectorAll('.trade-compare [data-for]').forEach(el=>el.setAttribute('aria-hidden',String(+el.dataset.for!==index)));
    sheet.querySelector('.trade-choices button:last-child').disabled=false;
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
