/* One read-only view. Always paint at the destination resolution. The
   small card stays in its own fan, along with its click handlers. */
const FarkFocus=(()=>{
  let current=null;
  function close(restore=true){
    if(!current)return;
    const {root,source}=current;
    current=null;
    window._focusPrint=null;
    root.remove();
    if(restore&&source?.isConnected)source.focus({preventScroll:true});
  }
  function dialog(name){
    const root=document.createElement('div');
    root.id='inspectCard';
    root.setAttribute('role','dialog');
    root.setAttribute('aria-modal','true');
    root.setAttribute('aria-label',name);
    return root;
  }
  function mount(root,source,held){
    root.insertAdjacentHTML('beforeend','<button type="button" '+(held?'id="foFBack" ':'')+'aria-label="Close preview">'+
      '<img src="Art/Assets/Icons/optimized/close_opt.webp" alt=""></button>');
    current={root,source};
    root.onclick=e=>{e.stopPropagation();close();};
    root.onkeydown=e=>{
      if(e.key==='Escape'){e.stopPropagation();e.preventDefault();close();}
      if(e.key==='Tab'){e.preventDefault();root.querySelector('button').focus();}
    };
    document.body.append(root);
    root.tabIndex=-1;root.focus({preventScroll:true});
  }
  function flight(source,art){
    const from=(source?.querySelector('.fcv')||source)?.getBoundingClientRect();
    if(from?.width&&!_quietMotion()){
      const to=art.getBoundingClientRect();
      const x=from.left-to.left+(from.width-to.width)/2,y=from.top-to.top+(from.height-to.height)/2;
      art.animate?.([{transform:'translate('+x+'px,'+y+'px) scale('+from.width/to.width+')'}, {transform:'rotate(-2deg)'}],
        {duration:320,easing:'cubic-bezier(.2,.8,.25,1)'});
    }
  }
  function card(source,id,tier=1,{rival='',reward,held=false,match=false}={}){
    const family=famDef(id),trophy=!rival&&_isTrophy(id);
    const d=family||getCard(id)||getNpcCard(id);
    if(!d)return;
    close(false);
    const name=family?d.name:toTitleCase(d.name);
    let use=family?famUseLabel(d,tier):trophy?_trophyUses(d):((d.kind||d.type)==='active'?'Active':'Passive');
    if(family&&!d.epic&&(d.consumable||id==='for_keeps'))use='One use';
    const inst=match&&G.pF?.find(c=>c.id===id);
    const left=match&&trophy?G.activeCardState?.usedCards?.[id]:inst&&d.charges&&d.kind==='active'&&!d.epic?inst.charges:null;
    if(Number.isInteger(left)){
      use=left===0?'Spent this match':left===1?'1 use left':left+' uses left';
    }
    const rule=rival?(family?_rivalFamilyRule(d,tier,rival,false):_rivalSpecialRule(d,rival))
      :family?famRuleText(d,tier):_trophyRule(d);
    const note=reward?.upgrade?'Upgrade · '+famUpgradeLabel(d,tier):'';
    const root=dialog(name);
    if(rival)root.style.setProperty('--rule-rival',_oppAccent());
    root.style.setProperty('--ink',FAMILIES[d.fam]?.color||'#ffcc70');
    root.innerHTML='<div class="inspect-content">'+famCardArt(id,tier)+
      '<div class="inspect-name">'+_bsEscape(name)+'</div>'+
      '<div class="inspect-use">'+_bsEscape(use)+'</div>'+
      '<div class="inspect-rule">'+_cardRuleInk(rule,rival)+
      (family&&!rival?famRecipeNote(id,S.run):'')+'</div>'+
      (note?'<div class="inspect-note">'+_bsEscape(note)+'</div>':'')+
      '</div>';
    mount(root,source,held);
    const art=root.querySelector('.fcv');
    flight(source,art);
    window._focusPrint=art;_idlePrint(art,'_focusPrint');
  }
  function menuCard(c,match){
    const d=famDef(c.id)||getCard(c.id);
    return '<button type="button" class="mm-card" aria-label="'+_bsEscape(d.name)+'" onclick="FarkFocus.card(this,&quot;'+
      c.id+'&quot;,'+(c.tier||1)+',{match:'+match+'})">'+famCardArt(c.id,c.tier||1,{cls:c.trophy?'trophy':''})+'</button>';
  }
  // The upper scouting row belongs to the rival. Describe their trigger and
  // the current lane from the player's seat, including after a tray swap.
  function opposingMark(mark,{name,lane,kindred}){
    const target=S.run.dice[lane],mine=target?'your '+_dieShortName(target):'your opposite die';
    switch(mark.t){
      case 'quicksilver':return name+' can reroll this die once per turn.';
      case 'tithe':return name+' earns '+(kindred?40:20)+' gold, even on a bust.';
      case 'ward':return name+' keeps '+(kindred?'two thirds':'half')+' of the turn’s points on a bust.';
      case 'break':return name+' can break another free die for +'+FarkRules.breakPoints+' this turn.';
      case 'snuff':return name+' can block '+mine+' for '+(kindred?'two turns.':'one turn.');
      case 'fog':return name+' can block '+mine+' on '+(kindred?'the first roll of your next two turns.':'your next roll.');
      case 'snare':return 'If '+mine+' scores on your next roll, '+name+' cuts that roll’s points '+(kindred?'to a quarter.':'in half.');
      case 'trade':return name+' can take '+mine+' in exchange for this die until the match ends. Both enchants fade.';
      default:return '';
    }
  }
  // Keep the normal controls on our dice. A player inspecting the other row
  // cannot drag those dice or collect the other side's bank bonus.
  function rivalPower(dt,name,hasMark){
    const amount=dt.effect?.amount;
    switch(dt.id){
      case 'starstone':return name+' gains +'+amount+' for banking this die.';
      case 'vagabond':return name+' can move this die. Scoring at either end adds +'+FarkRules.edgePoints+'.';
      case 'brass':return 'More 1s and 5s. A bust costs '+name+' 15% of their score.';
      case 'mabels_thimble':return name+' gains +'+amount+' for a triple with this die.';
      case 'finnicks_palm':return name+' can move this die. Each scoring neighbour gets +'+amount+'.';
      case 'corvus_ledger_d':return name+' gains +'+amount+' and 5 gold on banking this die.';
      case 'brutus_shield':return hasMark?'Rolls 1s and 5s more often.':name+' can keep a 5 to save half the turn on a bust.';
      case 'whispers_fang':return name+' gains +200 for scoring this die and loses 200 more on a bust.';
      case 'ambrose_weight':return name+' gains +'+amount+' for beating their last bank.';
      default:return '';
    }
  }
  function die(mat,{title,mark,prize,reason,opponent}={}){
    const dt=getDie(mat),en=mark&&_enchDef(mark.t);
    const faces=(dt.faces||[1,2,3,4,5,6]).map(n=>en&&mark.face===n
      ?'<img class="marked-face" src="'+_signArt(mark.t,n)+'" alt="'+n+' · '+_bsEscape(en.name)+'">':n);
    const name=opponent?.name||'';
    const desc=mat==='bone'?(en?'':'Standard die.'):((name&&rivalPower(dt,name,en))||dt.desc||'');
    const effect=en&&name?opposingMark(mark,opponent):'';
    const extra=en?'<div class="inspect-mark"><b>'+_bsEscape(en.name)+(mark.face?' on '+mark.face:'')+'</b>'+
      _cardRuleInk(effect||en.desc||'',name)+'</div>':'';
    return '<div class="fname">'+_bsEscape(title||toTitleCase(dt.name))+'</div>'+
      '<div class="ffaces">'+faces.join(' · ')+'</div>'+
      '<div class="fdesc">'+_cardRuleInk(desc,name)+extra+
      (prize&&mark?'<div class="inspect-note">Enchanted prize</div>':'')+
      (reason?'<div class="inspect-note">'+_bsEscape(reason)+'</div>':'')+'</div>';
  }

  function shopBalance(price){
    const gold=S.run.gold,remaining=gold-price;
    return '<span class="shop-balance" aria-label="'+gold+' gold, '+remaining+' left after purchase">'+
      '<img class="pcoin" src="Art/Assets/Icons/optimized/coin_opt.webp" alt="">'+
      gold.toLocaleString()+' <span aria-hidden="true">→</span> '+remaining.toLocaleString()+'</span>';
  }
  // An enchant and the last Jade supporting a card both need explicit
  // confirmation, whether the new die was bought or won.
  function dieLosses(run,out,mat,i,mark){
    const losses=[];
    if(mark)losses.push('Lose '+(_enchDef(mark.t)?.name||'this')+' enchant');
    if(/^jade/.test(out)&&!/^jade/.test(mat)&&!run.dice.some((m,j)=>j!==i&&/^jade/.test(m))){
      const needs=run.fcards?.filter(c=>famDef(c.id)?.needs?.includes('jade'));
      if(needs?.length)losses.push((needs.length===1?famDef(needs[0].id).name+' needs':'Cards need')+' Jade');
    }
    return losses;
  }
  // Tap to preview. A deliberate drop buys unless the outgoing die carries
  // a mark or powers a card that would be stranded. Both paths use one quote.
  function trade(gb,stand,quote){
    const {mat,price,dice,ench}=quote;
    const title=gb.querySelector('#stFocusPanel .fname');
    const stamp=i=>!!quote.mark&&dice[i]===mat&&!ench[i];
    const canStamp=dice.some((_,i)=>stamp(i));
    const name=_dieShortName(mat),inscription=quote.mark&&_enchDef(quote.mark.t).name;
    const canBuy=quote.run.gold>=price&&dice.some(m=>m!==mat);
    const base=canStamp?quote.stamp:price;
    title.insertAdjacentHTML('beforeend',shopBalance(base));
    const tray=document.createElement('div');
    tray.id='stTradeRow';
    const same=i=>!stamp(i)&&(dice[i]===mat||!canBuy);
    const protectedSlots=new Set();
    const labels=dice.map((mt,i)=>{
      const name=_dieShortName(mt);
      if(stamp(i))return 'Keep '+name+' · Add '+inscription+' for '+quote.stamp+'g';
      if(same(i))return dice[i]===mat?'Already equipped':'New die costs '+price+'g';
      const losses=dieLosses(quote.run,mt,mat,i,ench[i]);
      // A drag must never spend more than the tag the player tapped.
      if(losses.length||price>base)protectedSlots.add(i);
      return 'Replace '+name+' · '+(losses.length?losses.join(' · '):'Die '+(i+1));
    });
    tray.innerHTML='<div class="cap" role="status"></div><div class="tray">'+
      '<img src="Art/Assets/Store/optimized/dice_row_opt.webp" alt="">'+
      dice.map((mt,i)=>{
        const label=ench[i]?_enchDef(ench[i].t)?.name||'Marked':_dieShortName(mt);
        const x=13.3+14.5*i;
        return '<button type="button" class="stTSlot'+(same(i)?' same':'')+'" data-i="'+i+'" style="left:'+x+'%"'+
          ' aria-label="Die '+(i+1)+', '+_bsEscape(labels[i])+'" aria-pressed="false"'+(same(i)?' disabled':'')+'>'+
          '<span class="d3chip" data-iso="1" data-mat="'+mt+'" data-slot="'+i+'"></span></button>'+
          '<span class="trayLbl'+(ench[i]?' marked':'')+(label.length>=8?' wide':'')+'" data-i="'+i+'" style="left:'+x+'%">'+_bsEscape(label)+'</span>';
      }).join('')+'</div>';
    const actions=document.createElement('div');
    actions.id='stDieActions';
    actions.className='trade-choices shop-buy';
    actions.innerHTML='<button type="button">Back</button><button type="button" id="stDieBuy" disabled>Buy · '+price+'g</button>';
    gb.append(tray,actions);_d3ChipScan(tray);
    const slots=Array.from(tray.querySelectorAll('button')),cap=tray.querySelector('.cap');
    const [back,buy]=actions.children;
    let selected=null,drag=null,displayed=base;
    const prompt=canStamp?'Enchant '+name+' for '+quote.stamp+'g'+(canBuy?' or buy for '+price+'g':''):'Choose a die to replace';
    function show(slot){
      for(const el of slots){
        el.classList.toggle('hot',el===slot&&!el.disabled);
        el.setAttribute('aria-pressed',String(el===selected));
      }
      const msg=slot?labels[slot.dataset.i]:prompt;
      const apply=slot&&!slot.disabled?stamp(slot.dataset.i):canStamp;
      const cost=apply?quote.stamp:price;
      if(cost!==displayed){title.querySelector('.shop-balance').outerHTML=shopBalance(cost);displayed=cost;}
      const action=(apply?'Enchant':'Buy')+' · '+cost+'g';
      if(buy.textContent!==action)buy.textContent=action;
      if(cap.textContent!==msg){cap.textContent=msg;_stFitFocus();}
      buy.disabled=!selected||!!drag;
    }
    function choose(slot){
      if(slot&&!slot.disabled){selected=slot;SFX.nav();}
      show(selected);
    }
    show(null);
    slots.forEach(el=>el.onclick=()=>choose(el));
    back.onclick=_stUnfocus;
    function purchase(){
      if(_stQuote!==quote||!selected||drag||buy.disabled)return;
      const i=Number(selected.dataset.i),result=_shopBuyDie(quote,i);
      if(!result.ok){_gbShop();return;}
      stand.style.visibility='hidden';
      tray.dataset.sold="true";_stQuote=null;buy.disabled=back.disabled=true;
      for(const el of slots)el.disabled=true;
      selected.classList.remove('hot');
      const chip=selected.querySelector('.d3chip');
      const next=chip.cloneNode(false);
      next.dataset.mat=mat;
      chip.replaceWith(next);
      _d3ChipScan(tray);
      selected.classList.add('landed');
      const label=selected.nextElementSibling;
      label.textContent=quote.mark?_enchDef(quote.mark.t).name:_dieShortName(mat);label.classList.toggle('marked',!!quote.mark);
      label.classList.toggle('wide',label.textContent.length>=8);
      cap.textContent=label.textContent+' added · '+quote.run.gold.toLocaleString()+'g left';
      SFX.bank();
      setTimeout(()=>{
        if(tray.isConnected&&_currentScreen==='shop'&&S.run===quote.run&&S.run._shopRoll===quote.roll)_gbShop();
      },740);
    }
    buy.onclick=purchase;
    const home=stand.style.transform;
    stand.style.touchAction='none';
    function hit(e){
      const r=tray.querySelector('.tray').getBoundingClientRect(),x=(e.clientX-r.left)/r.width;
      if(e.clientY<r.top-12||e.clientY>r.bottom+8||x<.06||x>.932)return null;
      return slots[Math.round((x-.133)/.145)]||null;
    }
    stand.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||_stQuote!==quote||drag)return;
      stand.setPointerCapture(e.pointerId);
      const r=stand.getBoundingClientRect();
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,size:r.width,
        end:slots[0].offsetWidth/.92,dist:tray.getBoundingClientRect().top-e.clientY};
      buy.disabled=true;
    };
    stand.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moved&&dy<10)return;
      drag.moved=true;tray.classList.add('dropping');
      const t=Math.max(0,Math.min(1,dy/Math.max(1,drag.dist)));
      const scale=1+(drag.end/drag.size-1)*t*t*(3-2*t);
      stand.style.transition='none';
      stand.style.transform='translate('+dx+'px,'+dy+'px) '+home+' scale('+scale+')';
      show(hit(e));
    };
    function done(e){
      if(!drag||drag.id!==e.pointerId)return;
      const slot=drag.moved&&e.type==='pointerup'&&hit(e);
      drag=null;tray.classList.remove('dropping');
      if(slot&&!slot.disabled&&!protectedSlots.has(Number(slot.dataset.i))){
        selected=slot;show(selected);purchase();return;
      }
      stand.style.transition=_quietMotion()?'none':'transform .26s ease-out';
      stand.style.transform=home;
      choose(slot);
    }
    stand.onpointerup=stand.onpointercancel=stand.onlostpointercapture=done;
  }
  // Keep the match renderer on its original table, even mid-throw.
  function menuDie(source,slot,mark,reason,opponent){
    close(false);
    const root=dialog(getDie(slot.mat).name);
    if(opponent)root.style.setProperty('--rule-rival',opponent.accent||_oppAccent());
    root.innerHTML='<div class="inspect-content"><div class="inspect-die"><canvas width="448" height="448" data-slot="0"></canvas></div>'+
      die(slot.mat,{mark,reason,opponent})+'</div>';
    mount(root,source,false);
    const art=root.querySelector('.inspect-die');
    _paintMenuDice(art,[slot],[mark]);
    flight(source,art);
  }
  // Finish the previous return before measuring another die, even on a rapid retap.
  function settle(panel){
    for(const last of panel.querySelectorAll('.zoom')){
      if(!last._returnTimer)continue;
      clearTimeout(last._returnTimer);
      last._returnTimer=null;
      last.style.transition='none';
      last.classList.remove('zoom');
      void last.offsetWidth;
      last.style.transition='';
    }
  }
  return {settle,card,menuCard,menuDie,close,die,trade,dieLosses,shopBalance};
})();
