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
    const event=freeze({id:log.next++,turn:game.turnNum,roll:game.turnRollCount,actor,kind,data:clone(payload)});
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
  // One foreground clock for transient clips. No game callbacks on completion.
  let frame=0,last=0,clips=[];
  const host=()=>document.getElementById('screen-match');
  const quiet=()=>S?.settings?.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
  function unpin(){document.getElementById('wardPin')?.remove();}
  function clear(){
    cancelAnimationFrame(frame);frame=last=0;
    clips.forEach(c=>c.node.remove());clips=[];unpin();
  }
  function tick(now){
    frame=0;
    const dt=last&&!document.hidden?Math.max(0,now-last):0;last=now;
    clips=clips.filter(c=>{
      if(c.owner===G&&!G._endMatchFired&&c.node.isConnected&&c.time<c.duration){
        c.time+=dt;
        try{if(c.paint(Math.min(c.time,c.duration))!==false)return true;}catch(e){console.warn('Cue frame',e);}
      }
      c.node.remove();return false;
    });
    if(clips.length)frame=requestAnimationFrame(tick);else last=0;
  }
  document.addEventListener('visibilitychange',()=>{last=0;});
  function clip(owner,node,duration,paint){
    node.classList.add('fk-cue');host().appendChild(node);
    clips.push({owner,node,time:0,duration,paint});
    if(!frame)frame=requestAnimationFrame(tick);
  }
  const center=r=>[r.left+r.width/2,r.top+r.height/2];
  function flight(game,el,kind,label){
    const a=_effectBounds(el),b=_effectBounds(document.querySelector('.tokPImg'));
    if(!a||!b)return;
    const [x,y]=center(a),[u,v]=center(b),node=document.createElement('div');
    node.className='fk-flight '+kind;node.textContent=label;
    const still=quiet();
    clip(game,node,1140,t=>{
      const s=still?1:Math.min(1,t/530),f=1-(1-s)**2,r=host().getBoundingClientRect();
      node.style.left=(x+(u-90-x)*f-r.left)+'px';
      node.style.top=(y+(v+38-y)*f-32*Math.sin(s*Math.PI)-r.top)+'px';
      node.style.opacity=Math.min(1,(1140-t)/200);
    });
  }
  function present(game,e,anchor){
    if(e.kind==='transmute')return trick(game,e,anchor);
    if(e.kind==='hot'&&Ferrand.active)window.DLG?.hide();
    if(e.kind==='tithe')flight(game,anchor,'gold','+'+e.data.gold+'g');
    if(e.kind==='ward'){
      unpin();
      const pin=document.createElement('div');pin.id='wardPin';
      pin.textContent=e.data.boosted?'⅔':'½';
      document.getElementById('raceWrap').appendChild(pin);
    }
    if(e.kind==='saved'){
      unpin();flight(game,document.getElementById('keptTotal')||host(),'ward','+'+e.data.points);
    }
    if(Ferrand.active)Ferrand.react(game,e);
  }
  // A hot iron throws sparks upward. A fist on oak throws chips sideways.
  // All motion uses real visible time and deterministic cosmetic variation.
  function outcome(game,hot){
    if(quiet())return;
    const word=document.querySelector(hot?'.hot-word':'.bust-word');
    if(!word)return;
    const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
    const length=hot?1000:970;
    const start=performance.now();
    const ink=(fill,edge='#471e0d',width=1.6)=>{
      c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=width;c.stroke();
    };
    function flame(x,y,h,w,bend){
      c.beginPath();c.moveTo(x-w,y);
      c.bezierCurveTo(x-w*1.4,y-h*.45,x+w*.25,y-h*.43,x+bend,y-h);
      c.bezierCurveTo(x+w*.4+bend,y-h*.79,x+w*1.6,y-h*.38,x+w,y);
      c.quadraticCurveTo(x,y+w*.9,x-w,y);
    }
    clip(game,canvas,length,t=>{
      t=Math.max(t,performance.now()-start);if(t>length)return false;
      const rect=host().getBoundingClientRect(),density=Math.min(devicePixelRatio,2);
      const w=Math.round(rect.width*density),h=Math.round(rect.height*density);
      if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}
      const r=word.getBoundingClientRect(),p=t/length,s=rect.width/390;
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
      c.translate(w/2,(r.top+r.height/2-rect.top)*density);c.scale(s*density,s*density);
      c.lineJoin='round';
      const spread=Math.min(126,r.width/s/2);
      if(hot){
        // Double-painted tongues above the iron, darkest at the outer edge.
        for(let i=0;i<14;i++){
          const f=(p-i*.023)/.63;if(f<=0||f>=1)continue;
          const x=(i/13-.5)*spread*1.88,bend=8*Math.sin(f*7+i),k=Math.sin(Math.PI*f);
          const height=k*(17+12*Math.cos(i*2.4)+17*Math.sin(5*f+i)**2);
          const y=-17-k*5;
          c.globalAlpha=Math.min(1,3*k);
          flame(x,y,height,9*k,bend);ink('#dc501c','#782509',1.3);
          flame(x,y,height*.75,6.5*k,bend*.6);c.fillStyle='#ffac2e';c.fill();
          flame(x,y,height*.43,4.4*k,bend*.4);c.fillStyle='#fff6ad';c.fill();
        }
      }else{
        for(const dir of [-1,1]){
          c.save();c.scale(dir,1);
          const f=Math.max(0,(t-105)/395);
          if(f<1){
            const k=Math.sin(f*Math.PI),x=spread+9+24*f;
            c.globalAlpha=k;
            for(let j=-1;j<=1;j++){
              c.save();c.translate(x,6+j*13);c.rotate(j*.72);
              c.beginPath();c.moveTo(0,0);c.lineTo((40-10*Math.abs(j))*k,-6);
              c.lineTo((35-10*Math.abs(j))*k,3);c.closePath();ink('#ffca73');c.restore();
            }
          }
          c.restore();
        }
      }
      for(let i=0;i<(hot?28:22);i++){
        const z=(i*.618034)%1,f=(p-(hot ? .4*z:.13+.12*z))/(.48+.27*z);
        if(f<0||f>=1)continue;
        const dir=i%2?1:-1;
        c.save();c.globalAlpha=Math.min(1,6*f,(1-f)*3);
        if(hot){
          c.translate((z-.5)*spread*2+dir*16*f+6*Math.sin(9*f+i),-14-f*(47+59*((i*.37)%1)));
          c.rotate(.45*Math.cos(i+f*8));c.beginPath();c.ellipse(0,0,1.2+z,3+z*3,0,0,Math.PI*2);
          ink(i%3?'#ffc655':'#fffcc9','#db601e',1);
        }else{
          const d=(i*.37)%1;
          c.translate(dir*(24+d*58+f*(44+93*z)),22-(56+d*75)*f+151*f*f);
          c.rotate(i+dir*f*9);c.beginPath();c.moveTo(-7*z,-3);c.lineTo(9*z,-2);
          c.lineTo(3*z,3);c.lineTo(-5*z,2);c.closePath();ink(i%2?'#c98445':'#f7c980');
        }
        c.restore();
      }
    });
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
        ctx.lineCap='round';ctx.shadowColor='#ffe29b';ctx.shadowBlur=11;
        for(let i=0;i<24;i++){
          const s=(t-i*6)/210;if(s<0||s>1)continue;
          const bend=Math.sin(Math.PI*s);
          ctx.fillStyle='rgba(255,231,157,'+(1-i/24)+')';ctx.beginPath();
          ctx.arc(x+(u-x)*s+28*bend,y+(v-y)*s-24*bend,3.4-i*.12,0,Math.PI*2);ctx.fill();
        }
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
        const tint=i?'#ffd280':'#aaffcf';
        ctx.shadowBlur=12;ctx.shadowColor=tint;ctx.strokeStyle=tint;
        ctx.lineJoin='round';ctx.lineWidth=2.8;
        ctx.globalAlpha=fixed ? .85:Math.min(1,f*9,(1-f)*2.3);
        group.lanes.forEach(lane=>{
          const d=game.pool.find(x=>_laneOf(x)===lane);
          const box=_effectBounds(d?.el);if(!box)return;
          const [cx,cy]=center(box),k=fixed?1.09:1.06+.12*f;
          ctx.beginPath();
          box.hull.forEach(([x,y],j)=>ctx[j?'lineTo':'moveTo'](cx+(x-cx)*k,cy+(y-cy)*k));
          ctx.closePath();ctx.stroke();
          ctx.fillStyle=tint+'29';ctx.fill();
        });
        ctx.globalAlpha=1;
      });
      if(!fixed&&isFerrand&&paired)startle(ctx,age-365);
      if(!reacted&&age>345&&isFerrand&&paired){
        reacted=true;_patronCue('caught');
        window.DLG?.show(Ferrand.active?'Two triples. Dare you roll again?':'Two sets? I saw that five.');
      }
    });
  }
  return Object.freeze({start,snapshot,record,die,groups,source,transmute,picker,clear,unpin,outcome});
})();
