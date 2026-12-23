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
  function picker(d){
    setStatusMsg('','');
    const cancel='_gbModalClose();_transPick(0)';
    const faces=Array.from({length:6},(_,i)=>'<button type="button" class="gbx-btn fk-face" aria-label="Change to '+(i+1)+'" data-f="'+(i+1)+'" onclick="_gbModalClose();_transPick(this.dataset.f)"></button>');
    const tray=items=>'<div class="fk-tray">'+items.join('')+'</div>';
    _gbModalOpen('<div class="fk-faces" role="dialog" aria-label="Transmute">'+
      '<div class="fk-ribbon">Choose a face</div>'+tray(faces.slice(0,3))+tray(faces.slice(3))+
      '<button type="button" class="fk-cancel" aria-label="Leave unchanged" onclick="'+cancel+'"></button></div>');
    const buttons=[...document.querySelectorAll('#gbModalHost .fk-face')];
    try{if(renderChoices(d,buttons))return;}catch(e){console.warn('Die preview unavailable',e);}
    buttons.forEach((button,i)=>{button.replaceChildren();_stargazerFacePreview(button,d,i+1);});
  }
  // One offscreen pass for all six poses. Share the table's geometry, light rig
  // and material atlas without moving a live die or changing its physics state.
  function renderChoices(d,buttons){
    const dx=window.D3X,T=window.THREE,live=dx?._dieOfChip?.(d.el);
    if(!live?.obj||!dx.ready||dx.fail||!T)return false;
    const renderer=dx.renderer,size=192,w=3*size,h=2*size,span=1.58;
    const stage=new T.Scene(),camera=new T.OrthographicCamera(-span*1.5,span*1.5,span,-span,.1,40);
    camera.position.z=12;
    for(const light of dx.scene.children)if(light.isLight){
      const copy=light.clone();
      if(copy.name==='fkBounce')copy.intensity*=.35;
      if(copy.isAmbientLight)copy.intensity*=.82;
      stage.add(copy);
    }
    const materials=[];
    const target=new T.WebGLRenderTarget(w,h,{depthBuffer:true,stencilBuffer:false});
    target.texture.encoding=renderer.outputEncoding;
    const previous=renderer.getRenderTarget();
    try{
      // Build lightweight mesh instances. Cloning the match root would copy live
      // animation data and the dimmed atlas for a different value.
      const model=new T.Group();
      const copy=(src,parent,outline)=>{
        const out=outline||src.userData.outline;
        const obj=src.isMesh?new T.Mesh(src.geometry,src.material):new T.Group();
        obj.position.copy(src.position);obj.quaternion.copy(src.quaternion);obj.scale.copy(src.scale);
        if(src.isMesh&&!out){
          const m=src.material;
          if(m.userData.liveMap&&m.map!==m.userData.liveMap){
            obj.material=m.clone();materials.push(obj.material);obj.material.map=m.userData.liveMap;
          }
        }
        parent.add(obj);src.children.forEach(child=>copy(child,obj,out));
      };
      copy(live.obj.children[0],model,false);
      if(live.obj.userData.out)copy(live.obj.userData.out,model,true);
      for(let i=0;i<6;i++){
        const obj=model.clone(true);
        obj.position.set((i%3-1)*span,(i<3 ? .5:-.5)*span,0);
        obj.quaternion.copy(dx._isoQ(i+1,64,true));
        obj.quaternion.premultiply(new T.Quaternion().setFromEuler(new T.Euler(0,[-.27,-.22,-.26][i%3],.10)));
        stage.add(obj);
      }
      const data=new Uint8Array(w*h*4);
      renderer.setRenderTarget(target);renderer.clear();renderer.render(stage,camera);
      renderer.readRenderTargetPixels(target,0,0,w,h,data);
      if(!data.some((value,index)=>index%4===3&&value))return false;
      // WebGL's origin is bottom left. Convert once, then cut out each pose.
      const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
      const ctx=sheet.getContext('2d'),pixels=ctx.createImageData(w,h);
      for(let y=0;y<h;y++)pixels.data.set(data.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4);
      ctx.putImageData(pixels,0,0);
      buttons.forEach((button,i)=>{
        const view=document.createElement('canvas');view.width=view.height=size;
        view.className='fk-cube';view.setAttribute('aria-hidden','true');
        view.getContext('2d').drawImage(sheet,(i%3)*size,(i<3?0:size),size,size,0,0,size,size);
        button.appendChild(view);
      });
      return true;
    }finally{
      renderer.setRenderTarget(previous);target.dispose();materials.forEach(m=>m.dispose());
    }
  }
  const host=()=>document.getElementById('screen-match');
  const quiet=()=>_quietMotion();
  function unpin(){document.getElementById('wardPin')?.remove();}
  function clear(){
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
        if(!strikes.has(i)){strikes.add(i);SFX._tone(i?664:498,'sine',.052,.006,.16);}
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
