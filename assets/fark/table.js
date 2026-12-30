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
  function transmute(game,d,from,charges){
    const live=game.pool.filter(x=>!x.committed);
    const resolved=_resolveDiceSelection(live,'p',effectiveCards(),game.kept.reduce((n,k)=>n+k.pts,0));
    record(game,'transmute','p',{from,die:die(d),charges,groups:groups(resolved,resolved.dice)}, {el:d.el});
  }
  // Keep the same renderer, light rig, material and painted pips as the table.
  // Only draw while moving. The two small render targets are released on close.
  function turnModel(d,slot,brand,small=false,print=null){
    const dx=window.D3X,T=window.THREE;
    if(!dx?.ready||dx.fail||!T||dx.renderer.getContext().isContextLost())return;
    const r=dx.renderer,scene=new T.Scene(),cam=new T.OrthographicCamera(-.91,.91,.91,-.91,.1,20);
    cam.position.z=5;
    for(const light of dx.scene.children)if(light.isLight)scene.add(light.clone());
    const model=dx._mkDie(d.mat,brand);
    if(print)model.userData.out?.scale.setScalar(1.031);
    // The ink shader paints its own lighting. Give just this copy a warm
    // key and cool reflected light as it turns, leaving the pips untouched.
    model.traverse(o=>{
      if(!o.isMesh||!o.material.userData.fkBrand)return;
      const m=o.material;
      m.defines={...m.defines,...(print?{FK_WAGER:1}:{FK_TRANSMUTE:1})};
      if(print){
        // All six marks are baked into this copy. Never alter the shared table die.
        const sheet=dx._pipSheet(m.userData.fkSourceMap,d.mat,[1,2,3,4,5,6],print);
        if(!sheet)throw new Error('Missing card die texture');
        m.map=sheet;m.userData.fkBrand.value=-1;
      }
    });
    scene.add(model);
    dx._focusDice.add(model);
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const stillSize=print?Math.min(512,Math.max(320,Math.round(slot.clientWidth*2.4))):small?Math.min(192,Math.max(96,Math.round(slot.clientWidth*2))):
      Math.min(512,Math.max(256,Math.round(slot.clientWidth*Math.min(2.5,devicePixelRatio))));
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
    const base=new T.Quaternion().setFromEuler(print?new T.Euler(.53,.74,-.05):new T.Euler(.30,-.25,-.045));
    const poses=Array.from({length:6},(_,i)=>{
      const v=i+1;
      if(print||dx._inkOn(d.mat,brand,v))return base.clone().multiply(dx._isoQ(v,90,true));
      return base.clone().multiply(dx._isoQ(v,0,false));
    });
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
    // The visible side always carries the actual result. Ease through a full
    // turn from the preview pose and finish almost square to the player.
    const spin=new T.Quaternion(),axis=new T.Vector3(.88,.39,-.26).normalize();
    let phase=-1,end,endFace;
    function tumble(amount,side,face){
      const tick=amount>=1?40:Math.floor(amount*40);
      if(phase===tick&&face===endFace)return;
      phase=tick;
      const u=tick/40;
      if(face!==endFace){
        endFace=face;
        const upright=dx._isoQ(face,90,true);
        // Counter the turn in the UV artwork so the winning face always
        // lands upright, regardless of which side showed during the preview.
        if(print?.quarterTurn===face)upright.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2));
        end=new T.Quaternion().setFromEuler(new T.Euler(.155,-.13,-.024)).multiply(upright);
      }
      if(tick===40)model.quaternion.copy(end);
      else model.quaternion.copy(rest).slerp(end,u).premultiply(spin.setFromAxisAngle(axis,side*u*Math.PI*2));
      paint(tick!==40);
    }
    function dispose(){
      cancelAnimationFrame(frame);
      dx._focusDice.delete(model);
      for(const b of buffers.values())b.target.dispose();
      model.traverse(o=>{if(o.isMesh)o.material.dispose();});
    }
    return {grab,tilt,land,tumble,dispose};
  }
  const host=()=>document.getElementById('screen-match');
  const quiet=()=>_quietMotion();
  function unpin(){document.getElementById('wardPin')?.remove();}
  function ward(actor,boosted,source){
    unpin();
    const pin=document.createElement('div');pin.id='wardPin';
    pin.classList.toggle('rival',actor==='o');
    pin.textContent=boosted?'⅔':'½';
    pin.setAttribute('aria-label',(actor==='o'?'Rival':'Your')+' Ward saves '+(boosted?'two thirds':'half')+' on a bust.');
    document.getElementById('raceWrap')?.appendChild(pin);
    if(source&&!quiet()&&window.FKFX?.on){
      pin.hidden=true;
      _cues.play({duration:860,valid:()=>pin.isConnected,paint(t){
        if(t<840&&!FarkMarks.reached('shield',source,.37))return;
        pin.hidden=false;return false;
      },cleanup:()=>{pin.hidden=false}});
    }
  }
  function clear(){
    if(window._transDie)_gbModalClose();
    if(G){purses.delete(G);saves.delete(G);}
    _cues.clear();unpin();
    host()?.querySelector('.fp-rail')?.replaceChildren();
    host()?.querySelectorAll('.fp-vapour,.fp-noose').forEach(n=>n.remove());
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
    const gold=kind==='gold'&&!still;
    let released=gold?null:0;
    if(gold)node.style.opacity=0;
    clip(game,node,1140,t=>{
      if(owner!==_activeTurn(game))return false;
      if(released===null){
        if(t<515&&origin?.sources?.some(el=>!FarkMarks.reached('coin',el,.28)))return;
        released=t;
      }
      const b=_effectBounds(document.getElementById(rival?'oScore':'pScore'))||
        _effectBounds(document.querySelector(rival?'.rbFlagL':'.rbFlagR'));
      if(!b)return false;
      const box=root.getBoundingClientRect();
      if(!box.width||!box.height)return false;
      const s=still?1:Math.min(1,(t-released)/(gold?375:530)),f=1-(1-s)**2;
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
      const py=((y-r.top)/r.height*h-(gold?w*.105:0))*(1-rise)+dock*rise;
      const turn=kind==='gold'?0:(endX<w/2?1:-1)*Math.min(w*.08,28)*Math.sin(s*Math.PI);
      node.style.left=Math.max(half,Math.min(w-half,px+turn))+'px';
      node.style.top=Math.max(dock,py)+'px';
      node.style.opacity=Math.min(1,(1140-t)/200,gold?s*7:1);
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
          flight(game,null,'gold','+'+batch.amount+'g',batch.actor,{x,y,sources:a.map(b=>b.el)});
        }
      },()=>game===G&&!game._endMatchFired&&owner===_activeTurn(game));
    }
    batch.amount+=e.data.gold;
    const r=host().getBoundingClientRect(),b=_effectBounds(anchor);
    if(!b||!r.width||!r.height)return;
    const [x,y]=center(b);
    batch.bounds.push({x:(x-r.left)/r.width,y:(y-r.top)/r.height,el:anchor});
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
    if(e.kind==='ward')ward(e.actor,e.data.boosted,anchor);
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
  function trick(game,e,{el}){
    if(e.data.from===e.data.die.val)return;
    // The impact was already shown at contact. Pick out only the set the
    // new number completes. A different set was there before the play.
    const groups=e.data.groups.filter(g=>g.kind==='kind'||g.kind==='straight');
    const set=groups.find(g=>g.lanes.includes(e.data.die.lane));
    if(!set)return;
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const fixed=quiet(),turn=game.turnNum,roll=game.turnRollCount;
    const paired=groups.length===2&&groups.every(g=>g.kind==='kind'&&g.lanes.length===3);
    const isFerrand=game.rung?._art==='Ferrand';
    let reacted=false;
    clip(game,canvas,paired&&isFerrand?1070:650,age=>{
      if(game.turnNum!==turn||game.turnRollCount!==roll||game.phase!=='choosing'||!el.isConnected)return false;
      const r=host().getBoundingClientRect(),scale=Math.min(2,devicePixelRatio||1);
      const w=Math.ceil(r.width*scale),h=Math.ceil(r.height*scale);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      ctx.setTransform(scale,0,0,scale,-r.left*scale,-r.top*scale);ctx.clearRect(r.left,r.top,r.width+1,r.height+1);
      const f=age/650;
      if(f<1)for(const lane of set.lanes){
        const d=game.pool.find(x=>_laneOf(x)===lane);
        const box=_effectBounds(d?.el);
        if(box)FarkInk.halo(ctx,box,f,12+lane*17,true,fixed);
      }
      if(!fixed&&isFerrand&&paired)startle(ctx,age-365);
      if(!reacted&&age>345&&isFerrand&&paired){
        reacted=true;_patronCue('caught');
        window.DLG?.show(Ferrand.active?'Two triples. Dare you roll again?':'Two sets? I saw you turn that die.');
      }
    });
  }
  return Object.freeze({start,snapshot,record,die,groups,transmute,turnModel,clear,unpin,ward,outcome});
})();
