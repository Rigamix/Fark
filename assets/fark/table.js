/* Match receipts are data. Painting one can never spend a charge or pay an award. */
const FarkTable=(()=>{
  'use strict';
  const logs=new WeakMap();
  const clone=value=>JSON.parse(JSON.stringify(value));
  function freeze(value){
    if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}
    return value;
  }
  function start(game,saved){
    clear();
    const rows=saved?.version===1&&Array.isArray(saved.rows)
      ?clone(saved.rows.slice(-64)).filter(e=>e&&Number.isSafeInteger(e.id)&&e.data).map(freeze):[];
    logs.set(game,{rows,next:(rows.at(-1)?.id||0)+1});
  }
  function snapshot(game){return {version:1,rows:(logs.get(game)?.rows||[]).slice()};}
  function die(d){return {val:d.val,mat:d.mat||'bone',lane:_laneOf(d),brand:d.ench?.t||null};}
  function groups(result,dice){
    if(!result?.hand||result.hand.faces.length!==dice.length)return [];
    return result.hand.patterns.map(p=>({kind:p.type,face:p.face,lanes:p.indices.map(i=>_laneOf(dice[i]))}));
  }
  function record(game,kind,actor,payload,anchor){
    const log=logs.get(game);
    if(!log||game._endMatchFired)return null;
    const event=freeze({id:log.next++,turn:game.turnNum,roll:actor==='o'?(game._oRollNum||0):game.turnRollCount,actor,kind,data:clone(payload)});
    log.rows.push(event);
    if(log.rows.length>64)log.rows.shift();
    try{present(game,event,anchor);}catch(e){console.warn('Table cue',kind,e);}
    return event;
  }
  function source(id){return _effectBounds(document.querySelector('#famRowP .fcv[data-cid="'+id+'"]'));}
  function transmute(game,d,from,origin,charges){
    const live=game.pool.filter(x=>!x.committed);
    const resolved=_resolveDiceSelection(live,'p',effectiveCards(),game.kept.reduce((n,k)=>n+k.pts,0));
    record(game,'transmute','p',{from,die:die(d),charges,groups:groups(resolved,resolved.dice)}, {origin,el:d.el});
  }
  // Rotate a separate copy. The live die stays on its rolled value until confirmation.
  function picker(d){
    setStatusMsg('','');
    const start=d.val,scope=window._transScope,offers=_transOptions(d,window._transInst);
    const label=f=>_transLabel(d,f);
    const brand=d.ench?.face&&_dieIsIcon({...d,val:d.ench.face})?d.ench:null;
    const textures=typeof FarkBone!=='undefined'&&window.D3X&&
      FarkBone.cssFaces(d.mat,getDie(d.mat)?.faces,D3X.PIP,D3X.MATCOL[d.mat]);
    function faceArt(face){
      const icon=brand?.face===face&&window.FK_ENCH_ICONS?.[brand.t];
      return icon?'<img src="'+icon+'" alt="">':textures?'<img src="'+textures[face-1]+'" alt="">':_bsMiniDie(face,d.mat);
    }
    const option=(face,step)=>`<button type="button" data-step="${step}" data-face="${face}"
      aria-label="Choose ${label(face)}" aria-pressed="false"><span>${faceArt(face)}</span></button>`;
    _gbModalOpen(`<div class="fk-faces" role="dialog" aria-modal="true" aria-label="Transmute">
      <div class="fk-prompt">Choose a face</div>
      <div class="fk-turn">
        ${option(offers[0],-1)}
        <div class="fk-die" role="slider" tabindex="0" aria-label="Die face" aria-valuemin="1" aria-valuemax="6"></div>
        ${option(offers[1],1)}
      </div>
      <div class="fk-actions"><button type="button">Cancel</button><button type="button" disabled>Confirm</button></div>
    </div>`);
    const modal=document.getElementById('gbModalHost'),slot=modal.querySelector('.fk-die');
    const [back,apply]=modal.querySelectorAll('.fk-actions button');
    const buttons=modal.querySelectorAll('[data-step]'),still=_quietMotion();
    let view,drag,selected=start,closed=false;
    try{view=turnModel(d,slot,d.ench?.face?brand:d.ench);}catch(e){console.warn('Die preview unavailable',e);}
    function choose(face){
      if(closed)return;
      if(view){
        try{view.land(face);}
        catch(e){view.dispose();view=null;}
      }
      if(!view)slot.innerHTML='<span>'+faceArt(face)+'</span>';
      if(selected!==face){
        Haptic.tap();SFX.pop?.();
        if(!still)slot.animate?.([{scale:1},{scale:1.07,offset:.58},{scale:1}],{duration:305});
      }
      selected=face;
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.face===face)));
      slot.setAttribute('aria-valuenow',face);
      slot.setAttribute('aria-valuetext',label(face));
      apply.disabled=face===start;
      apply.textContent=apply.disabled?'Confirm':(label(face).length>1?'Choose ':'Change to ')+label(face);
    }
    function step(by){
      if(!drag)choose(offers[by>0?1:0]);
    }
    function finish(face){
      if(closed)return;
      // The existing pick handler validates turn, card, die and remaining uses.
      const commit=!!face&&_turnCurrent(scope,false)&&d.val===start&&window._transDie===d;
      _gbModalClose(commit);
      if(commit)_transPick(face);
    }
    modal._disposePicker=confirmed=>{
      closed=true;view?.dispose();document.removeEventListener('keydown',key,true);
      if(!confirmed&&window._transDie===d)window._transDie=window._transScope=window._transInst=null;
    };
    const key=e=>{
      if(e.key==='Escape')finish(0);
      else if(['ArrowRight','ArrowUp'].includes(e.key))step(1);
      else if(['ArrowLeft','ArrowDown'].includes(e.key))step(-1);
      else if(e.key==='Enter'&&e.target===slot&&!apply.disabled)finish(selected);
      else return;
      e.preventDefault();e.stopPropagation();
    };
    document.addEventListener('keydown',key,true);
    buttons.forEach(b=>b.onclick=()=>step(+b.dataset.step));
    back.onclick=()=>finish(0);
    apply.onclick=()=>{if(!drag&&!apply.disabled)finish(selected);};
    slot.onpointerdown=e=>{
      if(drag||e.button!==0)return;
      slot.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};
      view?.grab();
    };
    function move(e){
      const x=e.clientX-drag.x,y=e.clientY-drag.y;
      if(!drag.axis&&Math.max(Math.abs(x),Math.abs(y))>6)drag.axis=Math.abs(x)>=Math.abs(y)?'x':'y';
      if(!drag.axis)return 0;
      const amount=Math.max(-1,Math.min(1,(drag.axis==='x'?x:-y)/Math.max(54,slot.clientWidth*.4)));
      if(!still)view?.tilt(offers[amount>0?1:0],Math.abs(amount));
      return amount;
    }
    slot.onpointermove=e=>{if(drag?.id===e.pointerId)move(e);};
    slot.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      const amount=move(e);drag=null;
      if(Math.abs(amount)<.28)choose(selected);
      else step(amount);
    };
    slot.onlostpointercapture=slot.onpointercancel=e=>{
      if(drag?.id===e.pointerId){drag=null;choose(selected);}
    };
    choose(start);
    if(document.activeElement?.matches(':focus-visible'))slot.focus({preventScroll:true});
  }

  // Keep the same renderer, light rig, material and painted pips as the table.
  // Only draw while moving. The two small render targets are released on close.
  function turnModel(d,slot,brand){
    const dx=window.D3X,T=window.THREE;
    if(!dx?.ready||dx.fail||!T||dx.renderer.getContext().isContextLost())return;
    const r=dx.renderer,scene=new T.Scene(),cam=new T.OrthographicCamera(-.91,.91,.91,-.91,.1,20);
    cam.position.z=5;
    for(const light of dx.scene.children)if(light.isLight)scene.add(light.clone());
    const model=dx._mkDie(d.mat,brand);
    // The ink shader paints its own lighting. Give just this copy a warm
    // key and cool reflected light as it turns, leaving the pips untouched.
    model.traverse(o=>{
      if(o.isMesh&&o.material.userData.fkBrand)o.material.defines={...o.material.defines,FK_TRANSMUTE:1};
    });
    scene.add(model);
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const stillSize=Math.min(512,Math.max(256,Math.round(slot.clientWidth*Math.min(2.5,devicePixelRatio))));
    canvas.width=canvas.height=stillSize;
    slot.appendChild(canvas);
    const buffers=new Map();
    function paint(moving){
      const size=moving?Math.min(224,stillSize):stillSize;
      if(!buffers.has(size)){
        const target=new T.WebGLRenderTarget(size,size,{encoding:r.outputEncoding,generateMipmaps:false,minFilter:T.LinearFilter});
        const pixels=ctx.createImageData(size,size);
        buffers.set(size,{target,pixels,bytes:new Uint8Array(pixels.data.buffer)});
      }
      const {target,pixels,bytes}=buffers.get(size),prev=r.getRenderTarget();
      try{
        r.setRenderTarget(target);r.clear();r.render(scene,cam);
        r.readRenderTargetPixels(target,0,0,size,size,bytes);
      }finally{r.setRenderTarget(prev);}
      if(canvas.height!==size)canvas.width=canvas.height=size;
      ctx.putImageData(pixels,0,0);
    }
    const base=new T.Quaternion().setFromEuler(new T.Euler(.30,-.25,-.045));
    const poses=Array.from({length:6},(_,i)=>base.clone().multiply(dx._isoQ(i+1,0,false)));
    let rest=poses[d.val-1],frame;
    function grab(){cancelAnimationFrame(frame);model.quaternion.copy(rest);}
    function tilt(face,amount){
      model.quaternion.copy(rest).slerp(poses[face-1],amount);
      cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>paint(true));
    }
    function land(face){
      cancelAnimationFrame(frame);
      const from=model.quaternion.clone(),to=poses[face-1];
      rest=to;
      if(!buffers.size||_quietMotion()||Math.abs(from.dot(to))>.99999){model.quaternion.copy(to);paint(false);}
      else{
        const began=performance.now();
        const animate=now=>{
          const t=Math.max(0,Math.min(1,(now-began)/280));
          model.quaternion.copy(from).slerp(to,1-(1-t)**3);paint(t<1);
          if(t<1)frame=requestAnimationFrame(animate);
        };
        frame=requestAnimationFrame(animate);
      }
    }
    function dispose(){
      cancelAnimationFrame(frame);
      for(const b of buffers.values())b.target.dispose();
      model.traverse(o=>{if(o.isMesh)o.material.dispose();});
    }
    return {grab,tilt,land,dispose};
  }
  const host=()=>document.getElementById('screen-match');
  const quiet=()=>_quietMotion();
  function unpin(){document.getElementById('wardPin')?.remove();}
  function clear(){
    if(window._transDie)_gbModalClose();
    if(G){purses.delete(G);saves.delete(G);}
    _cues.clear();unpin();
    window._fkAmberChip=window._fkAmberWrap=null;
  }
  function clip(owner,node,duration,paint){
    node.classList.add('fk-cue');host().appendChild(node);
    _cues.play({duration,valid:()=>owner===G&&!owner._endMatchFired&&node.isConnected,
      paint,cleanup:()=>node.remove()});
  }
  const center=r=>[r.left+r.width/2,r.top+r.height/2];
  function flight(game,el,kind,label,actor,origin){
    const rival=actor==='o',root=host(),r=root.getBoundingClientRect();
    const a=origin?{left:r.left+origin.x*r.width,top:r.top+origin.y*r.height,width:0,height:0}:
      _effectBounds(el)||_effectBounds(document.querySelector(rival?'#oppDiceRow':'#playerDiceRow'));
    if(!a||!r.width||!r.height)return;
    const [x,y]=center(a),node=document.createElement('div');
    node.className='fk-flight '+kind;node.textContent=label;
    FarkScoreInk.accent(node,kind,parseFloat(label),true);
    const still=quiet(),owner=_activeTurn(game);
    clip(game,node,1140,t=>{
      if(owner!==_activeTurn(game))return false;
      const b=_effectBounds(document.getElementById(rival?'oScore':'pScore'))||
        _effectBounds(document.querySelector(rival?'.rbFlagL':'.rbFlagR'));
      if(!b)return false;
      const box=root.getBoundingClientRect();
      if(!box.width||!box.height)return false;
      const s=still?1:Math.min(1,t/530),f=1-(1-s)**2;
      const w=root.clientWidth,h=root.clientHeight;
      const half=node.offsetWidth/2+5;
      const endX=(b.left+b.width/2-box.left)/box.width*w;
      // Dock below the score. A lateral curve avoids arcing up through it.
      const dock=(b.bottom-box.top)/box.height*h+node.offsetHeight/2+9;
      if(kind==='ward'){
        // Read beside the portrait, above the flag gestures. Never pass
        // through the speech ribbon, even if the phone changes height.
        const offset=Math.min(1,t/350),move=still?1:offset*(2-offset);
        const x=rival?half+w*.18:w*.82-half;
        node.style.left=(x+(rival?1:-1)*(1-move)*w*.08)+'px';
        node.style.top=Math.max(node.offsetHeight/2+3,(b.top-box.top)/box.height*h-w*.082+10*(1-move))+'px';
        node.style.opacity=Math.min(1,(1140-t)/200);
        return;
      }
      // Reach the outside rail before climbing past BANKED on short screens.
      const outward=kind==='gold'?1-(1-s)**4:f;
      const rise=kind==='gold'?s*s*(3-2*s):f;
      const px=(x-r.left)/r.width*w*(1-outward)+endX*outward;
      const py=(y-r.top)/r.height*h*(1-rise)+dock*rise;
      const turn=kind==='gold'?0:(endX<w/2?1:-1)*Math.min(w*.08,28)*Math.sin(s*Math.PI);
      node.style.left=Math.max(half,Math.min(w-half,px+turn))+'px';
      node.style.top=Math.max(dock,py)+'px';
      node.style.opacity=Math.min(1,(1140-t)/200);
    });
  }
  // One flight per keep, including a handful of coins struck together.
  // Record each die separately and combine only the displayed gold.
  const purses=new WeakMap();
  function tithe(game,e,anchor){
    const owner=_activeTurn(game);
    let batch=purses.get(game);
    if(!batch||batch.owner!==owner||batch.actor!==e.actor||batch.roll!==e.roll){
      batch={owner,actor:e.actor,roll:e.roll,amount:0,bounds:[]};
      purses.set(game,batch);
      _cues.later(0,()=>{
        if(purses.get(game)===batch)purses.delete(game);
        const a=batch.bounds,n=a.length;
        if(n){
          const x=a.reduce((sum,b)=>sum+b.x,0)/n,y=a.reduce((sum,b)=>sum+b.y,0)/n;
          flight(game,null,'gold','+'+batch.amount+'g',batch.actor,{x,y});
        }
      },()=>game===G&&!game._endMatchFired&&owner===_activeTurn(game));
    }
    batch.amount+=e.data.gold;
    const r=host().getBoundingClientRect(),b=_effectBounds(anchor);
    if(!b||!r.width||!r.height)return;
    const [x,y]=center(b);
    batch.bounds.push({x:(x-r.left)/r.width,y:(y-r.top)/r.height});
  }
  // Keep the separate receipts. One number reaches the flag per event
  // tick, with no stack of labels travelling over the dialogue or BUST.
  const saves=new WeakMap();
  function saved(game,e){
    unpin();
    if(!(e.data.points>0))return;
    const now=_cues.now(),owner=_activeTurn(game);
    let pile=saves.get(game);
    if(!pile||pile.actor!==e.actor||pile.owner!==owner||pile.now!==now){
      pile={actor:e.actor,owner,now,points:0};
      saves.set(game,pile);
      _cues.later(0,()=>{
        if(saves.get(game)===pile)saves.delete(game);
        const rival=pile.actor==='o';
        flight(game,null,'ward','+'+pile.points.toLocaleString(),pile.actor,
          {x:rival ? .11 : .89,y:.26});
      },()=>G===game&&!game._endMatchFired&&owner===_activeTurn(game));
    }
    pile.points+=e.data.points;
  }
  function present(game,e,anchor){
    if(e.kind==='transmute')return trick(game,e,anchor);
    if(e.kind==='hot'&&Ferrand.active)window.DLG?.hide();
    if(e.kind==='tithe')tithe(game,e,anchor);
    if(e.kind==='ward'){
      unpin();
      const pin=document.createElement('div');pin.id='wardPin';
      pin.textContent=e.data.boosted?'⅔':'½';
      document.getElementById('raceWrap').appendChild(pin);
    }
    if(e.kind==='saved')saved(game,e);

  }
  // A hot iron throws sparks upward. A fist on oak throws chips sideways.
  // All motion uses real visible time and deterministic cosmetic variation.
  function outcome(game,hot){
    if(quiet())return;
    const word=document.querySelector(hot?'.hot-word':'.bust-word');
    if(!word)return;
    if(hot)return FarkHearth.start(game,word,FarkCues.outcome(true).word);
    const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
    const length=970;
    clip(game,canvas,length,t=>{
      const rect=canvas.getBoundingClientRect(),density=Math.min(devicePixelRatio,2);
      const w=Math.round(rect.width*density),h=Math.round(rect.height*density);
      if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}
      const r=word.getBoundingClientRect(),s=host().getBoundingClientRect().width/390;
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
      c.translate(w/2,(r.top+r.height/2-rect.top)*density);c.scale(s*density,s*density);
      c.lineJoin='round';
      FarkInk.impact(c,t);
    });
    // Keep the lettering legible even when a cloud crosses the first letter.
    word.before(canvas);
  }
  function pipFlick(c,box,age,count){
    // Old pips lift like ebony studs, then drop out of frame.
    const [x,y]=center(box);
    for(let i=0;i<count;i++){
      const f=(age-i*24)/425;if(f<=0||f>=1)continue;
      const side=i-(count-1)/2;
      c.save();c.globalAlpha=Math.min(1,(1-f)*4);
      c.translate(x+side*20*f,y-box.height*.18-(82+15*Math.cos(i*3))*4*f*(1-f));
      c.scale(1-f*.55,1-f*.55);c.rotate(i+f*7);
      c.fillStyle='#27170d';c.strokeStyle='#f5c577';c.lineWidth=1.4;
      c.beginPath();c.ellipse(0,0,5,5*Math.abs(Math.cos(6*f))+.5,0,0,Math.PI*2);c.fill();c.stroke();
      c.fillStyle='#ffedba';c.fillRect(-2,-1,2,1);c.restore();
    }
  }
  function startle(c,age){
    const r=_effectBounds(document.getElementById('tokOImg'));
    if(!r)return;
    const k=Math.min(1,age/90,(720-age)/160);if(k<=0)return;
    c.save();c.translate(r.right+6,r.top+r.height*.45);c.scale(k,k);
    c.rotate(.26+.13*Math.sin(age/53));
    c.fillStyle='#ffe6a0';c.lineWidth=2.2;c.strokeStyle='#321909';c.lineJoin='round';
    c.beginPath();c.moveTo(-2,4);c.lineTo(-4,-9);c.quadraticCurveTo(2,-15,6,-9);
    c.lineTo(2,4);c.closePath();c.stroke();c.fill();
    c.beginPath();c.arc(0,10,2.8,0,Math.PI*2);c.stroke();c.fill();c.restore();
  }
  function trick(game,e,{origin,el}){
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const fixed=quiet(),turn=game.turnNum,roll=game.turnRollCount;
    const groups=e.data.groups.filter(g=>g.kind==='kind'||g.kind==='straight');
    const paired=groups.length===2&&groups.every(g=>g.kind==='kind'&&g.lanes.length===3);
    const isFerrand=game.rung?._art==='Ferrand';
    let landed=null,reacted=false;
    const strikes=new Set();
    // Wait for the replacement mesh before picking up the two sets.
    clip(game,canvas,2800,t=>{
      if(game.turnNum!==turn||game.turnRollCount!==roll||game.phase!=='choosing'||!el.isConnected)return false;
      const r=host().getBoundingClientRect(),scale=Math.min(2,devicePixelRatio||1);
      const w=Math.ceil(r.width*scale),h=Math.ceil(r.height*scale);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      ctx.setTransform(scale,0,0,scale,-r.left*scale,-r.top*scale);ctx.clearRect(r.left,r.top,r.width+1,r.height+1);
      const dest=_effectBounds(el);if(!dest)return;
      if(!fixed&&origin&&t<340){
        const [x,y]=center(origin),[u,v]=center(dest);
        FarkInk.flourish(ctx,x,y,u,v,t/210);
      }
      ctx.shadowBlur=0;
      if(!fixed&&t<770&&e.data.from!==e.data.die.val)pipFlick(ctx,dest,t-180,e.data.from);
      if(landed===null&&_rowSettled('#playerDiceRow'))landed=t;
      if(landed===null)return;
      const age=t-landed;
      if(age>1500)return false;
      const beats=groups.length?groups:[{lanes:[e.data.die.lane]}];
      beats.forEach((group,i)=>{
        const f=(age-(fixed?0:i*385))/930;
        if(f<0||f>=1)return;
        if(!strikes.has(i)){strikes.add(i);SFX.accent('shift',i);}
        group.lanes.forEach(lane=>{
          const d=game.pool.find(x=>_laneOf(x)===lane);
          const box=_effectBounds(d?.el);
          if(box)FarkInk.halo(ctx,box,f,12+lane*17,!i,fixed);
        });
      });
      if(!fixed&&isFerrand&&paired)startle(ctx,age-365);
      if(!reacted&&age>345&&isFerrand&&paired){
        reacted=true;_patronCue('caught');
        window.DLG?.show(Ferrand.active?'Two triples. Dare you roll again?':'Two sets? I saw you turn that die.');
      }
    });
  }
  return Object.freeze({start,snapshot,record,die,groups,source,transmute,picker,clear,unpin,outcome});
})();
