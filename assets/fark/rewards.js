// A reward belongs to one settled match. Looking through the fan never deals
// again. A deliberate drop and a confirmed tap use the same acquisition writers.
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
  // Keep the original painted surface under the pointer, including live glass,
  // enchant marks and canvas dice. Only the print moves, never the layout.
  function dragPrize(root,source,art,{slots,valid,current,preview,drop}){
    let dragged=false;
    source.addEventListener('dragstart',e=>e.preventDefault());
    source.addEventListener('click',e=>{
      if(!dragged||e.detail===0)return;
      dragged=false;e.preventDefault();e.stopImmediatePropagation();
    },true);
    source.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||!current()||root.hasAttribute('data-lifting'))return;
      dragged=false;
      const id=e.pointerId,startX=e.clientX,startY=e.clientY;
      const watch=new AbortController(),opts={signal:watch.signal};
      let home,targets,hot=null;
      source.setPointerCapture(id);
      function start(){
        dragged=true;
        root.setAttribute('data-lifting','');
        source.classList.add('prize-source');
        art.classList.add('prize-lift');
        // Finish any remaining deal-in motion before measuring. The row then
        // stays still for hit testing even when the selected item lifts up.
        for(const el of new Set([source,art]))for(const a of el.getAnimations()){
          if(a.effect?.getTiming().iterations!==Infinity)a.finish();
        }
        preview(null);
        home=art.getBoundingClientRect();
        targets=slots.map((el,i)=>{
          const r=el.getBoundingClientRect();
          const print=el.querySelector('.fcv')||el;
          return {el,i,r,legal:valid(i),x:r.left+r.width/2,size:print.offsetWidth};
        });
        for(const t of targets)t.el.classList.toggle('prize-legal',t.legal);
      }
      function hit(e){
        const x=e.clientX,y=e.clientY;
        let best=null;
        for(const t of targets){
          const r=t.r;
          if(!r.width||x<r.left-3||x>r.right+3||y<r.top-5||y>r.bottom+5)continue;
          if(!best||Math.abs(t.x-x)<Math.abs(best.x-x))best=t;
        }
        return best?.legal?best:null;
      }
      function move(e){
        if(e.pointerId!==id)return;
        if(!source.isConnected){cancel();return;}
        const dx=e.clientX-startX,dy=e.clientY-startY;
        if(!dragged&&Math.hypot(dx,dy)<9)return;
        if(!dragged)start();
        const to=hit(e);
        if(hot!==to){
          hot?.el.classList.remove('prize-target');hot=to;
          hot?.el.classList.add('prize-target');
          preview(hot?.i??null);
        }
        const t=Math.max(0,Math.min(1,dy/Math.max(1,targets[0].r.top-startY)));
        const k=t*t*(3-2*t),size=(hot||targets[0]).size;
        const scale=1+k*(size/home.width-1);
        const x=dx+k*(startX-home.left-home.width/2);
        const lift=Math.min(24,home.height*scale*.32);
        const y=dy+k*(startY-home.top-home.height/2-lift);
        art.style.translate=x+'px '+y+'px';
        art.style.scale=String(scale);
        e.preventDefault();
      }
      function cancel(){end();}
      function end(e){
        if(e&&e.pointerId!==id)return;
        watch.abort();
        if(source.hasPointerCapture(id))source.releasePointerCapture(id);
        if(!dragged)return;
        const to=e?.type==='pointerup'&&current()&&hit(e);
        const from=art.getBoundingClientRect();
        art.style.removeProperty('translate');art.style.removeProperty('scale');
        source.classList.remove('prize-source');art.classList.remove('prize-lift');
        root.removeAttribute('data-lifting');
        for(const {el} of targets)el.classList.remove('prize-target','prize-legal');
        preview(undefined);
        if(to&&drop(to.i,from))return;
        _tradeFlight(from,art,215);
      }
      source.addEventListener('pointermove',move,opts);
      for(const type of ['pointerup','pointercancel','lostpointercapture'])source.addEventListener(type,end,opts);
      window.addEventListener('blur',cancel,opts);
      window.addEventListener('resize',cancel,opts);
      document.addEventListener('visibilitychange',cancel,opts);
    });
  }
  function cardDrag(root,source,art,o,current,ctx){
    const held=S.run.fcards,stamp=JSON.stringify(held),layout=_foLayout(held.length);
    const full=held.length===_handLimit(),caption=root.querySelector(ctx?'.reward-hand':'.prize-title');
    const normal=ctx?caption.textContent:'Pick a card';
    const slots=Array.from(root.querySelectorAll(ctx?'.trade-slots > *':'.fo-slot'));
    const match=held.findIndex(c=>c.id===o.id);
    // A new card fills a gap first. An upgrade belongs only on its own
    // print. The separate boss trophy is never in this list.
    function valid(pos){
      const i=layout[pos];
      return o.upgrade?match>=0&&i===match:full?i!==null:i===null;
    }
    if(!slots.some((_,pos)=>valid(pos)))return;
    dragPrize(root,source,art,{
      slots,valid,
      current:()=>current()&&!document.getElementById('inspectCard')&&JSON.stringify(S.run.fcards)===stamp,
      preview(pos){
        const i=layout[pos];
        const action=o.upgrade?'Upgrade':full?'Replace':'Add to hand';
        caption.textContent=pos===undefined?normal:pos===null?
          (o.upgrade?'Drop on the matching card':full?'Choose a card to replace':'Drop in an empty slot'):
          action+(i==null?'':' '+famDef(held[i].id).name);
        if(ctx?.swap)highlight(ctx,pos===undefined?ctx.index:i);
      },
      drop(pos,from){
        return _takeRewardCard(o,layout[pos],from,pos);
      }
    });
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
    _foFocusPrep();
    root.querySelectorAll('.fo-card').forEach((b,i)=>{
      cardDrag(root,b,b.querySelector('.offer-print'),offer[i],()=>current()&&root.dataset.step==='cards');
    });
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
    const print=stage.querySelector('.prize-printing');
    cardDrag(stage,print,print,o,()=>_tradeCurrent()===ctx,ctx);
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
    highlight(ctx,index);
  }
  function highlight(ctx,index){
    const sheet=ctx.stage;
    sheet.querySelectorAll('.trade-slots button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.index===index)));
    sheet.querySelectorAll('.trade-compare [data-for]').forEach(el=>el.setAttribute('aria-hidden',String(+el.dataset.for!==index)));
    sheet.querySelector('.trade-choices button:last-child').disabled=index==null||sheet.hasAttribute('data-lifting');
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
  return {show,compare,inspect,finish,dragPrize};
})();
