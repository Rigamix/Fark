// The shop, dice, lane markers and moving illustrations use the same prints.
window.FK_ENCH_ICONS=Object.freeze({
  tithe:'assets/fark/signs/tithe.webp?v=2',
  ward:'assets/fark/signs/ward.webp?v=2',
  snare:'assets/fark/signs/snare.webp?v=2',
  break:'assets/fark/signs/break.webp?v=2',
  trade:'assets/fark/signs/trade.webp?v=2',
  snuff:'assets/fark/signs/snuff.webp?v=2',
  fog:'assets/fark/signs/fog.webp?v=2',
  quicksilver:'assets/fark/signs/quicksilver.webp?v=2'
});
window.FarkSigns=(()=>{
  const images=new Map();
  // One small painted atlas for candlelight, smoke and banks of fog. The
  // live die and the lingering table layers share a single download.
  let sheet;
  function hearth(){
    if(typeof Image==='undefined')return null;
    if(!sheet){
      sheet=new Image();sheet.src='assets/fark/signs/hearth.webp';
    }
    return sheet.naturalWidth===768&&sheet.naturalHeight===512?sheet:null;
  }
  let repaint=0;
  // A number belongs to a physical die face only. On the shop signs,
  // purchase panel and animations away from the die use the plain artwork.
  function url(id,face){
    const base=window.FK_ENCH_ICONS[id];
    if(!base)return null;
    if(face===1||face===5||(id==='quicksilver'&&[2,3,4,6].includes(face)))
      return 'assets/fark/signs/numbered/'+id+'-'+face+'.webp';
    return base;
  }
  const sets=new Map();
  function faces(ench){
    if(!ench)return null;
    const {t:id,face}=ench;
    if(id!=='quicksilver')return face?get(id,face):null;
    // Numbered wings for all six results. A Jade wild still shows '?'.
    if(sets.has(id))return sets.get(id);
    const byValue=[0,1,2,3,4,5,6].map(n=>get(id,n));
    if(byValue.some(im=>!im))return null;
    const set={src:id,byValue};
    sets.set(id,set);return set;
  }
  function get(id,face){
    const src=url(id,face);
    if(!src||typeof Image==='undefined')return null;
    let im=images.get(src);
    if(!im){
      im=new Image();
      images.set(src,im);
      im.onload=()=>{
        if(window.D3X&&!repaint)repaint=requestAnimationFrame(()=>{
          repaint=0;
          // A preview print can finish while a rolling table is still on
          // screen. Only re-ink a live body waiting for its own number.
          const stage=window.D3X;
          let changed=false;
          for(const d of stage?.dice||[]){
            const e=stage._deckEnch(d.chip);
            if(!e||!faces(e))continue;
            let waiting=false;
            d.obj?.traverse(o=>{if(o.material?.userData?.awaitingInk)waiting=true});
            if(waiting){stage._rebrand(d);changed=true;}
          }
          if(changed)stage.frame();
          // A CSS die can have been painted before the print decoded.
          if(typeof D3!=='undefined')for(const d of D3.list||[]){
            if(d._waitingPrint&&d.slot?.isConnected)D3._paint(d);
          }
        });
      };
      im.onerror=()=>images.delete(src);
      im.src=src;
    }
    return im.complete&&im.naturalWidth?im:null;
  }
  // Unlike the live row, a reward tray is a one-off render. Repaint it
  // once if the player opens it before the artwork is in the browser.
  function whenReady(marks,paint){
    const pending=new Set();
    for(const e of marks){
      if(!e||faces(e))continue;
      const nums=e.t==='quicksilver'?[0,1,2,3,4,5,6]:[e.face];
      for(const n of nums){
        const im=images.get(url(e.t,n));
        if(im&&!im.complete)pending.add(im);
      }
    }
    if(!pending.size)return;
    let left=pending.size,failed=false;
    function done(ev){
      if(ev.type==='error')failed=true;
      if(!--left&&!failed)paint();
    }
    for(const im of pending){
      // Remove both listeners on either outcome. Decoded prints stay
      // cached, but they should never hold a closed tray or its handlers.
      const finish=ev=>{
        im.removeEventListener('error',finish);
        im.removeEventListener('load',finish);
        done(ev);
      };
      im.addEventListener('error',finish);
      im.addEventListener('load',finish);
    }
  }
  // The mark drops onto the chosen bay just as the actual mesh is inked.
  // Only paint this small patch of the tray, never across the shop copy.
  function inscribe(panel,chip,id,face){
    const print=get(id,face);
    if(!panel||!chip||!print)return;
    const u=chip.getBoundingClientRect().width;
    if(!u)return;
    const canvas=document.createElement('canvas');
    const ratio=Math.min(2,Math.max(1.5,window.devicePixelRatio||1));
    const w=u*2.4,h=u*3.45;
    canvas.width=Math.ceil(w*ratio);canvas.height=Math.ceil(h*ratio);
    canvas.setAttribute('aria-hidden','true');
    canvas.style.cssText='position:absolute;pointer-events:none;z-index:61;width:'+w+'px;height:'+h+'px';
    const c=canvas.getContext('2d');if(!c)return;
    c.scale(ratio,ratio);c.imageSmoothingQuality='high';
    // The 3D tray is a sibling of the focus panel. Give the stamp the
    // same coordinate space so it passes over the face during contact.
    const root=panel.parentElement;
    if(!root)return;
    canvas.className='st-inscription';root.appendChild(canvas);
    const {sin,cos,PI}=Math,cl=n=>Math.max(0,Math.min(1,n));
    const air=id==='quicksilver',smoke=id==='snuff'||id==='fog';
    if(smoke)hearth();
    const dir=Number(chip.dataset.slot)<3?1:-1;
    function soften(a,b,t){
      const f=cl((t-a)/(b-a));return f*f*(3-2*f);
    }
    return (t,die)=>{
      if(t>=1||!chip.isConnected||!panel.isConnected){canvas.remove();return;}
      if(t>.87)return;
      const bay=chip.getBoundingClientRect(),b=root.getBoundingClientRect();
      const x=w*.5,y=h-u*.85;
      canvas.style.left=bay.left+bay.width/2-b.left-x+'px';
      canvas.style.top=bay.top+bay.height/2-b.top-y+'px';
      c.clearRect(0,0,w,h);
      const q=soften(.145,.42,t),fall=q*q;
      const stamp=soften(.015,.13,t)*(1-soften(.42,.565,t));
      const s=bay.width,turn=id==='trade'?.78:air?.31:.145;
      // Follow the visible face for brands. Quicksilver fills
      // every face, so it arrives over the wing on the forward face.
      let dx=0,dy=air?.10*s:.21*s;
      if(!air&&die?.obj&&die.top&&window.THREE){
        const normal=window.D3X.FACE[die.top][2];
        const top=new THREE.Vector3(...normal).applyQuaternion(die.obj.quaternion);
        dx=.4*s*top.x;dy=-.4*s*top.y;
      }
      if(stamp>0){
        const arc=sin(PI*q),chord=id==='snare'?.25:.12;
        const size=s*(.94+.15*arc-.28*fall);
        const squeeze=id==='tithe'?1-.68*arc:1;
        c.save();c.globalAlpha=stamp;
        c.translate(x+dx*fall+dir*arc*chord*s,y+dy-(1.17+.24*arc)*u*(1-fall));
        c.rotate(dir*(turn*arc-.1*(1-q)));
        c.scale(squeeze,1-(air?.12:.16)*fall);
        c.drawImage(print,-size/2,-size/2,size,size);c.restore();
      }
      const p=cl((t-.42)/.44),lift=1-(1-p)**2;
      if(!p||p>=1)return;
      const sheet=smoke&&hearth();
      if(sheet){
        const size=s*(.32+.53*lift);
        c.save();c.globalAlpha=.78*sin(p*PI);
        c.translate(x+dx-dir*lift*.06*u,y+dy-lift*.57*u);
        c.drawImage(sheet,id==='fog'?0:512,256,256,256,-size/2,-size/2,size,size);
        c.restore();
        return;
      }
      // Tiny, uneven brush dabs at the two corners of the struck face.
      // Restrict the brighter flash to the instant the engraving takes.
      const silver=air||id==='ward'||id==='trade';
      for(const side of [-1,1]){
        for(let j=0;j<2;j++){
          const f=soften(.07*j,.73+.26*j,p),a=sin(PI*f);
          const dist=(.26+.28*lift)*s;
          const tilt=(j?.43:1.05)+(side<0?.09:0);
          const m=(j?.14:.22)*s*a;
          c.save();c.globalAlpha=a;
          c.translate(x+dx+side*dist*cos(tilt),y+dy-dist*sin(tilt)+.13*s*f*f);
          c.rotate(side*(PI/2-tilt));
          c.fillStyle=j?(silver?'#e0ede4':'#ffcf78'):'#fff1c7';
          c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-m*.34,-m*.54,m*.05,-m);
          c.quadraticCurveTo(m*.14,-m*.23,0,0);c.fill();c.restore();
        }
      }
    };
  }
  return {get,url,faces,whenReady,inscribe,hearth};
})();
