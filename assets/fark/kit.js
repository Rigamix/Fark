// A boss card has its own pocket for rewards, but the player can put it
// anywhere in the hand. Only the position is shared with ordinary cards.
const FarkKit=(()=>{
  function hand(run,cards,bonus){
    if(!bonus)return cards;
    const row=cards.slice();
    const at=run?.trophyAt;
    row.splice(Number.isInteger(at)&&at>=0?at:row.length,0,bonus);
    return row;
  }
  function prints(run){
    const id=run.cards?.find(_isTrophy);
    return hand(run,run.fcards,id&&{id,tier:1,trophy:true});
  }
  function layout(run,slots){
    // Fixed holes on the shelf let any two occupied slots trade places.
    const row=prints(run);
    const places=slots.map(i=>i===null?null:row[i]);
    if(row.length>run.fcards.length)places.push(row.at(-1));
    return places;
  }
  function rewards(run,slots){
    // On the reward screen the holes are drop targets. Keep their original
    // indices, inserting the trophy beside the card it precedes.
    const places=slots.map(i=>i===null?null:run.fcards[i]);
    const id=run.cards?.find(_isTrophy);
    if(id){
      const at=slots.indexOf(run.trophyAt);
      places.splice(at<0?places.length:at,0,{id,tier:1,trophy:true});
    }
    return places;
  }
  function swap(run,dice,a,b){
    const row=dice?run.dice:prints(run);
    if(a===b||![a,b].every(i=>Number.isInteger(i)&&i>=0&&i<row.length&&row[i]))return false;
    // Swap just these two lanes. Shifting intervening dice would also
    // change which lane every trap between the endpoints aims at.
    [row[a],row[b]]=[row[b],row[a]];
    if(dice){
      const marks=run.dieEnch;
      if(marks)[marks[a],marks[b]]=[marks[b]??null,marks[a]??null];
    }else if(row!==run.fcards){
      const at=row.findIndex(c=>c.trophy);
      if(at===row.length-1)delete run.trophyAt;
      else run.trophyAt=at;
      run.fcards=row.filter(c=>!c.trophy);
    }
    return true;
  }

  function bind(root,run,lanes){
    const stage=lanes?root:root.querySelector('#loStage');
    const notice=document.createElement('div');
    notice.className='kit-notice';
    notice.setAttribute('role','status');
    stage.append(notice);
    let active=null,blockClick=false;
    const current=()=>root.isConnected&&S.run===run&&!root.classList.contains('lo-focus')&&!document.getElementById('inspectCard')&&(!lanes||lanes.current());
    const row=dice=>Array.from(stage.querySelectorAll(dice?'.loDie':'.loCard'));
    function label(el,i){
      const die=el.classList.contains('loDie');
      const mark=die&&run.dieEnch?.[i];
      const name=die?_dieShortName(el.dataset.mat)+(mark?' · '+(_enchDef(mark.t)?.name||'Enchanted'):''):
        (famDef(el.dataset.cid)?.name||toTitleCase(getCard(el.dataset.cid).name));
      if(die)el.dataset.slot=i;
      el.setAttribute('aria-label',(die?'Lane ':'Card ')+(i+1)+' · '+name+
        (!die&&el.dataset.tier>1?' · Tier '+el.dataset.tier:'')+(lanes?lanes.label(i):''));
      el.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight');
    }
    for(const dice of [false,true])row(dice).forEach(label);

    // The artwork owns the glass canvas or 3D model. Keep its node alive,
    // and move its tab position and lane together with the painted item.
    function exchange(items,dice,a,b,keyboard=false){
      const from=items[a],to=items[b];
      if(!to||!current()||!swap(run,dice,a,b))return false;
      save();
      const x=from.style.left,anchor=document.createComment('');
      from.style.left=to.style.left;
      to.style.left=x;
      from.replaceWith(anchor);to.replaceWith(from);anchor.replaceWith(to);
      label(from,b);label(to,a);
      lanes?.changed(b,a);
      if(keyboard){
        from.focus({preventScroll:true});
        notice.textContent=from.getAttribute('aria-label');
      }
      _haptic(10);
      if(dice)SFX.land(0,1,false,false,{},8);
      else SFX.cardFlip();
      return true;
    }
    function finishMotion(el){
      el._kitFlight?.cancel();
      el._kitFlight=null;
    }
    function land(el,x,y=0){
      if(_quietMotion()||!el.animate||(!x&&!y))return;
      el._kitFlight=el.animate([{translate:x+'px '+y+'px'},{translate:'0 0'}],
        {duration:205,easing:'cubic-bezier(.18,.77,.29,1)'});
    }
    function settle(items){
      FarkFocus.settle(root);
      items.forEach(finishMotion);
    }
    // A real drag must not turn into an inspection click when it lands.
    stage.addEventListener('dragstart',e=>{if(e.target.closest('.loDie,.loCard'))e.preventDefault();});
    stage.addEventListener('click',e=>{
      if(!blockClick||!e.detail||!e.target.closest('.loDie,.loCard'))return;
      e.preventDefault();e.stopImmediatePropagation();
      blockClick=false;
    },true);
    root.addEventListener('keydown',e=>{
      if(active){e.preventDefault();e.stopImmediatePropagation();return;}
      if(!current()||!e.target.matches('.loDie,.loCard')||e.altKey||e.metaKey||e.ctrlKey)return;
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
      e.preventDefault();e.stopImmediatePropagation();
      const dice=e.target.matches('.loDie'),items=row(dice);
      const a=items.indexOf(e.target),b=a+(e.key==='ArrowLeft'?-1:1);
      if(!items[b])return;
      settle(items);
      const dx=items[b].offsetLeft-items[a].offsetLeft;
      if(exchange(items,dice,a,b,true)){
        land(items[a],-dx);land(items[b],dx);
      }
    },true);

    stage.addEventListener('pointerdown',start=>{
      if(!start.isPrimary||start.button!==0||active)return;
      blockClick=false;
      const source=start.target.closest('.loDie,.loCard');
      if(!source||!current())return;
      const dice=source.matches('.loDie'),items=row(dice);
      if(items.length<2)return;
      if(start.pointerType==='mouse')start.preventDefault();
      settle(items);
      const id=start.pointerId,a=items.indexOf(source);
      const watch=new AbortController(),opts={signal:watch.signal};
      const boxes=items.map(el=>el.getBoundingClientRect()),home=boxes[a];
      const lift=lanes?(lanes.rival.getBoundingClientRect().top+lanes.rival.offsetHeight/2-home.top-home.height/2)/2:-home.height*1.22;
      let moved=false,over=-1,dx=0,rise;
      function hit(e){
        const x=e.clientX,y=e.clientY;
        const room=lanes?Math.max(8,(48-home.height)/2):6;
        if(y<home.top-room||y>home.bottom+room)return -1;
        let best=-1,distance=Infinity;
        boxes.forEach((box,i)=>{
          const d=Math.abs(x-box.left-box.width/2);
          if(d<distance&&d<box.width/2+4){best=i;distance=d;}
        });
        return best===a?-1:best;
      }
      function move(e){
        if(e.pointerId!==id)return;
        if(!current()){cancel();return;}
        const x=e.clientX-start.clientX,y=e.clientY-start.clientY;
        if(!moved){
          if(Math.hypot(x,y)<8)return;
          moved=true;
          blockClick=true;
          source.classList.add('kit-lift');
          lanes?.aim(-1);
          // Lift out of the well without lagging behind the finger horizontally.
          if(!_quietMotion()&&source.animate)rise=source.animate([
            {transform:'translate(-50%,calc(-50% + '+(-lift)+'px))'},
            {transform:'translate(-50%,-50%)'}
          ],{duration:108,easing:'cubic-bezier(.2,.74,.29,1)'});
          _haptic(5);
        }
        e.preventDefault();
        const target=hit(e);
        if(target!==over){
          items[over]?.classList.remove('kit-target');
          over=target;
          items[over]?.classList.add('kit-target');
          lanes?.aim(over);
        }
        // Slide over the intended slot even when picked up by its edge.
        const center=home.left+home.width/2;
        const follow=e.clientX-center;
        dx=Math.max(boxes[0].left-home.left,Math.min(boxes.at(-1).right-home.right,follow));
        source.style.translate=dx+'px '+lift+'px';
      }
      function cancel(){end();}
      function end(e){
        if(e&&e.pointerId!==id)return;
        watch.abort();active=null;
        if(source.hasPointerCapture(id))source.releasePointerCapture(id);
        if(!moved)return;
        const b=e?.type==='pointerup'&&current()?hit(e):-1;
        const distance=items[b]?items[b].offsetLeft-source.offsetLeft:0;
        items[over]?.classList.remove('kit-target');
        source.classList.remove('kit-lift');
        lanes?.aim(null);
        const height=lift*(rise?.effect.getComputedTiming().progress??1);
        rise?.cancel();
        source.style.translate='';
        if(b!==-1&&exchange(items,dice,a,b)){
          land(items[b],distance);
          land(source,dx-distance,height);
        }else land(source,dx,height);
      }
      active={abort:cancel};
      source.setPointerCapture(id);
      source.addEventListener('pointermove',move,opts);
      for(const type of ['pointerup','pointercancel','lostpointercapture'])source.addEventListener(type,end,opts);
      // Dragging with a mouse needn't put focus on the die.
      window.addEventListener('keydown',e=>{
        if(e.key!=='Escape'&&e.key!=='Tab')return;
        e.preventDefault();e.stopImmediatePropagation();cancel();
      },{...opts,capture:true});
      window.addEventListener('blur',cancel,opts);
      window.addEventListener('resize',cancel,opts);
      document.addEventListener('visibilitychange',cancel,opts);
    });
    return ()=>active?.abort();
  }

  // Both scouting panels use the same die spacing. The opponent keeps their
  // original buttons and prizes. Only the player's tray accepts a drop.
  function seat(panel,rival,{tell,wager}={}){
    const run=S.run;
    panel._clearLanes?.();
    if(S.pendingMatch||run.dice?.length!==6||rival.children.length!==6)return;
    const root=document.createElement('div');
    root.className='kit-matchup';
    root.innerHTML='<button type="button" class="kit-toggle" aria-expanded="false" aria-label="Arrange my dice">'+
      '<img class="kit-icon" src="assets/fark/bone-button.png" alt="">'+
      '<img class="kit-back" src="Art/Assets/Icons/optimized/back_opt.webp" alt=""></button>';
    const toggle=root.firstElementChild;
    const against=[...rival.children];
    rival.setAttribute('role','group');
    rival.setAttribute('aria-label','Opponent’s dice');
    const launch=panel.querySelector('#ptBtnSit,.bp-go');
    panel.insertBefore(root,launch||panel.querySelector('#ptBtnClose'));
    panel.classList.add('kit-scout');
    const owner=panel.closest('#ptPanel,#bossPeekPanel');
    let leaving=false;
    const current=()=>!leaving&&owner.classList.contains('on')&&S.run===run&&!S.pendingMatch&&
      !panel.classList.contains('pt-focus')&&!document.querySelector('#inspectCard,#gbSheet.on');
    let tray,cancel,previewTimer;
    const instruction='Drag your dice to swap';
    const across=new Set(['trade','fog','snare','snuff']);
    function matchup(i){
      const theirs=against[i];
      if(!theirs)return '';
      const ours=run.dieEnch?.[i]?.t,other=theirs._ench?.t;
      const incoming=!across.has(ours),effect=incoming?other:ours;
      if(!across.has(effect))return '';
      const mine=_dieShortName(run.dice[i]),target=_dieShortName(theirs.dataset.mat);
      if(effect==='trade')return (incoming?'They trade '+target+' for '+mine:'Trade '+mine+' for '+target);
      return (incoming?'Their ':'')+_enchDef(effect).name+' targets '+(incoming?mine:target);
    }
    function label(i){
      const line=matchup(i);
      return line?' · '+line:'';
    }
    function resetCue(){
      clearTimeout(previewTimer);
      if(!tray)return;
      for(const el of panel.querySelectorAll('.kit-pair'))el.classList.remove('kit-pair');
      if(!wager)tray.querySelector('.kit-hint').textContent=instruction;
    }
    function aim(i){
      if(i===-1)resetCue();
      root.classList.toggle('kit-dragging',i!==null);
      against.forEach((chip,index)=>chip.classList.toggle('kit-opposite',index===i));
    }
    function changed(b,a){
      resetCue();
      if(!wager){
        // Once the lifted die has landed, use the space it just vacated.
        // If a plain die moved a trap, follow the trap back to its new lane.
        const lane=[b,a].find(i=>across.has(run.dieEnch?.[i]?.t))??[b,a].find(i=>matchup(i));
        if(lane===undefined)return;
        tray.querySelector('.kit-hint').textContent=matchup(lane);
        against[lane].classList.add('kit-pair');
        tray.querySelectorAll('.loDie')[lane].classList.add('kit-pair');
        previewTimer=setTimeout(resetCue,3100);
        return;
      }
      const risk=FarkRules.wagerRisk(run,getDie);
      const name=_wagerName(risk);
      wager.textContent=name;
      tray.querySelectorAll('.loDie').forEach((chip,i)=>{
        chip.classList.toggle('kit-risk',risk?.key==='dice'&&i===risk.slot);
      });
      root.querySelector('.kit-hint').textContent='At risk · '+name;
    }
    function close(){
      cancel?.();cancel=null;
      resetCue();aim(null);
      panel.classList.remove('kit-open');
      toggle.setAttribute('aria-expanded','false');
      toggle.setAttribute('aria-label','Arrange my dice');
      tray?.remove();tray=null;
    }
    function open(){
      _enchInit();
      FarkFocus.settle(panel);
      tray=document.createElement('div');
      tray.className='kit-row';
      tray.setAttribute('role','group');
      tray.setAttribute('aria-label','Your dice. Drag to swap or use the left and right arrows.');
      tray.innerHTML='<span class="kit-hint">'+instruction+'</span>';
      for(const [i,mat] of run.dice.entries()){
        const chip=document.createElement('button');
        chip.type='button';
        chip.className='loDie d3chip';
        chip.dataset.mat=mat;
        chip.dataset.iso='1';chip.dataset.shadow='1';
        // Centre on the six opposing chips, including the gaps between them.
        chip.style.left=(7.675+i*16.93)+'%';
        chip.onclick=()=>{
          if(!current())return;
          const lane=Number(chip.dataset.slot);
          const note=[matchup(lane),_seatDieNote(tell,mat)].filter(Boolean).join('. ');
          FarkFocus.menuDie(chip,{mat},run.dieEnch[lane],note);
        };
        tray.appendChild(chip);
      }
      root.appendChild(tray);
      toggle.setAttribute('aria-expanded','true');
      toggle.setAttribute('aria-label','Back to opponent details');
      panel.classList.add('kit-open');
      cancel=bind(tray,run,{rival,current,aim,changed,label});
      changed();
      _d3ChipScan(panel);
      tray.addEventListener('keydown',e=>{
        if(current()&&e.key==='Escape'){e.preventDefault();close();toggle.focus({preventScroll:true});}
      });
    }
    toggle.onclick=()=>{
      if(!current())return;
      SFX.nav();
      if(tray)close();else open();
    };
    // Freeze the controls as the sheet departs. Restoring the full width
    // Sit Down button during the slide made it jump under the user's finger.
    panel._clearLanes=function dispose(departing){
      if(departing){
        leaving=true;
        cancel?.();
        setTimeout(()=>{if(panel._clearLanes===dispose)dispose();},320);
        return;
      }
      close();
      root.remove();
      panel.classList.remove('kit-scout');
      delete panel._clearLanes;
    };
  }
  return {hand,layout,rewards,swap,bind,seat};
})();
