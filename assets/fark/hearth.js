// Painted lettering with a travelling wash of heat, projected light on the
// table and rising embers. The ink silhouette stays intact throughout.
const FarkHearth=(()=>{
  'use strict';
  const {sin,cos,PI}=Math,cl=x=>Math.max(0,Math.min(1,x));
  const sprite=new Image();
  function prepare(){if(!sprite.src)sprite.src='assets/fark/hot-ink.png?v=1';}
  function sheet(w,h){
    const el=document.createElement('canvas');
    el.width=w;el.height=h;return el;
  }
  // Positions along the painted serifs in the source artwork, followed by
  // peak height, width at ignition and lean. There is no fire in hot-ink.png.
  const vents=[
    [103,320,25,9,-1],[229,303,39,11,1],[384,289,16,10,-1],
    [516,280,44,12,1],[603,282,16,9,-1],[802,275,31,9,-1],
    [866,279,14,10,1],[1036,291,26,8,1],[1182,270,46,13,1],
    [1346,270,17,9,-1],[1405,277,33,8,1]
  ];
  // Advect narrower strokes upwards through the same centreline. At the
  // neck, the rising column pinches off and leaves a moving tip behind.
  function fire(c,t,duration,top,k){
    let light=0;
    for(let i=0;i<vents.length;i++){
      const [sx,sy,height,width,lean]=vents[i],seed=i*31.73;
      const a=cl((t-42-sx*.083)/156)*cl((duration-t-74-38*sin(seed))/254);
      if(a<=0)continue;
      const p=t*(.011+i%3*.0018)+seed,beat=sin(p)+.54*sin(2.24*p+seed);
      const h=height*a*(.82+.21*beat),b=width*(.82+.09*cos(p*1.25))*Math.sqrt(a);
      light+=a*h/height;
      const x=sx*k-313/2,y=top+sy*k;
      const l=c.createRadialGradient(x,y,0,x,y,b*1.85);
      l.addColorStop(0,'#ffab3077');l.addColorStop(1,'#f9660a00');
      c.fillStyle=l;c.fillRect(x-b*2,y-b*2,b*4,b*4);
      const bend=(s)=>lean*h*s*(.12+.17*sin(7.4*s-p)+.055*sin(14*s-p*1.54));
      const taper=s=>Math.pow(1-s,.78)*(.91+.26*sin(10*s-p*1.38)+.095*cos(17*s-p*.77));
      function stroke(offset,reach,span,colour,drift){
        const H=h*reach;
        c.beginPath();
        for(let j=0;j<=36;j++){
          const f=j<=18?j/18:2-j/18,s=f*reach;
          const ripple=.09*b*sin(j*.85+seed-p*1.25)*sin(f*PI);
          const center=x+offset*b*(1-f)+bend(s)+drift*h*f;
          const half=b*span*taper(f)*(1+.12*sin(4*s+p));
          c.lineTo(center+(j<=18?-half:half)+ripple,y+3*a-f*H);
        }
        c.closePath();c.fillStyle=colour;c.fill();
      }
      stroke(0,1,1.08,'#a63612',0);
      stroke(0,.96,.99,'#ea5416',0);
      stroke(.02,.83,.93,'#ff9522',0);
      const fork=.43+.19*cos(p*1.14+2);
      stroke(-.54*lean,fork,.5,'#fb7b17',-.19*lean);
      stroke(.02,.64+.12*sin(p),.81,'#ffcc3a',0);
      stroke(-.31*lean,fork*.67,.48,'#ffe579',-.17*lean);
      stroke(.1,.4+.15*sin(1.38*p+2),.64,'#fff4a0',.015);
      const lift=(t/(310+17*i)+.37*i)%1;
      if(lift>.36&&h>14){
        c.save();c.translate(x+bend(1)+lean*4*sin(p),y-h-12*lift);
        c.rotate(.48*sin(p));c.globalAlpha*=sin((lift-.36)*PI/.64)*a;
        c.beginPath();c.moveTo(0,3);c.quadraticCurveTo(-3,1,1,-5);c.quadraticCurveTo(.4,-2,0,3);
        c.fillStyle='#ffa632';c.fill();c.restore();
      }
    }
    return light/vents.length;
  }
  function spill(c,t,top,k,light){
    // Allow the same light to catch the ink across the join, especially
    // where the moving flame forks across the shoulder of a letter.
    c.save();c.globalCompositeOperation='source-atop';
    for(const [sx,sy,,w] of vents){
      const x=sx*k-313/2,y=top+sy*k;
      const g=c.createRadialGradient(x,y,0,x,y,w*(1.24+.16*sin(t*.019+sx)));
      g.addColorStop(0,'#fff299');g.addColorStop(.38,'#ff9f24cb');g.addColorStop(1,'#f8501200');
      c.globalAlpha=cl(light*.94);c.fillStyle=g;c.fillRect(x-w*2,y-w*2,w*4,w*4);
    }
    c.restore();
  }
  function title(c,t,duration,chain){
    const arrive=cl(t/285),u=1-(1-arrive)**3,release=cl((t-duration+215)/215);
    const scale=.68+.32*u+.09*sin(PI*arrive)-.07*release*release;
    const w=313+Math.min(3,chain-1)*12,h=w*sprite.naturalHeight/sprite.naturalWidth;
    c.save();c.translate(0,(1-u)*12+release*4);c.rotate(-.045*(1-u));
    c.scale(scale,scale);c.globalAlpha=cl(t/94);
    const top=-h*.64;
    c.save();c.globalAlpha*=.62;c.shadowColor='#3b160c';c.shadowOffsetY=5;c.shadowBlur=6;
    c.drawImage(sprite,-w/2,top,w,h);c.restore();
    const light=fire(c,t,duration,top,w/sprite.naturalWidth);
    if(window.D3X)D3X.hearth=cl(light*1.12);
    c.drawImage(sprite,-w/2,top,w,h);
    spill(c,t,top,w/sprite.naturalWidth,light);
    // Light moves up through the painted strokes. Source-atop preserves
    // the transparent holes, narrow curls and the soft antialiased edge.
    c.globalCompositeOperation='source-atop';
    const heat=c.createLinearGradient(-12,32,8,-73);
    const a=.38+.25*sin(t*.009);
    heat.addColorStop(0,'#ff990000');heat.addColorStop(a*.68,'#ffbe1309');
    heat.addColorStop(a,'#ffab1d4b');heat.addColorStop(a+.13,'#fff7b462');
    heat.addColorStop(.99,'#ff772200');
    c.fillStyle=heat;c.fillRect(-w/2,top,w,h);
    c.globalCompositeOperation='source-over';c.restore();
    // Successive sweeps throw a pair of embers out from each end of the word.
    // Their arcs stay inside the original cue and leave the dice readable.
    for(let wave=1;wave<Math.min(chain,4);wave++){
      for(const dir of [-1,1])for(let i=0;i<6;i++){
        const u=cl((t-105*wave-37*i)/670);
        if(!u||u===1)continue;
        const x=dir*(80+6*i+(69-i*2)*u),y=-6-(36+13*wave+3*i)*Math.sin(u*2.2);
        c.save();c.translate(x,y);c.rotate(dir*(.36+u*1.7));
        c.globalAlpha=sin(PI*u);c.fillStyle=i%2?'#ffae47':'#ffe89c';
        c.beginPath();c.moveTo(0,-4);c.lineTo(1.9,0);c.lineTo(-.6,7);c.lineTo(-1.5,.3);c.fill();c.restore();
      }
    }
    for(let i=0;i<23;i++){
      const seed=FarkInk.noise(i+12),f=cl((t-110-660*seed)/(420+290*FarkInk.noise(i+2)));
      if(f===0||f===1)continue;
      const x=(FarkInk.noise(i*7)-.5)*292+8*sin(6*f+i),y=-14-f*(32+62*seed);
      c.save();c.translate(x,y);c.rotate(.65*sin(i+6*f));c.globalAlpha=sin(f*PI);
      c.fillStyle=i%3?'#ffb626':'#fff4ad';c.beginPath();c.moveTo(0,-3.5);c.lineTo(1.5,0);
      c.lineTo(-.5,2);c.lineTo(-1.1,-1);c.fill();c.restore();
    }
  }
  function start(game,word,duration){
    prepare();
    const table=document.getElementById('matchDark'),host=word.parentElement;
    const root=document.getElementById('screen-match');
    // If the art isn't ready, keep the existing accessible word for this cue.
    if(!sprite.complete||!sprite.naturalWidth)return;
    const layer=sheet(780,540),c=layer.getContext('2d');
    layer.setAttribute('aria-hidden','true');
    layer.style.cssText='position:absolute;pointer-events:none;transform:translate(-50%,-50%);z-index:2';
    const air=sheet(780,460),w=air.getContext('2d');
    air.style.cssText='position:absolute;pointer-events:none;z-index:0;left:0;width:100%';
    host.appendChild(layer);table.after(air);
    root.classList.add('hot-table');
    function paint(t){
      const box=table.getBoundingClientRect(),anchor=word.getBoundingClientRect(),r=host.getBoundingClientRect();
      if(!box.width||!r.width)return false;
      const s=Math.min(box.width/390,box.height/550,1.42),y=anchor.top+anchor.height/2;
      layer.style.left=(box.left+box.width/2-r.left)/r.width*100+'%';
      layer.style.top=(y-r.top)/r.height*100+'%';
      layer.style.width=390*s/r.width*100+'%';
      const heat=cl(t/220)*cl((duration-t)/370),flicker=.92+.055*sin(t*.034)+.025*cos(t*.069);
      // #matchDark is transparent in the candle pool. Refract the lit
      // painting beneath it, keeping the same object-fit crop and grain.
      root.style.setProperty('--hot-mute',String(1-.94*heat));
      root.style.setProperty('--hot-props',String(1-.53*heat));

      const a=y-box.top-142*s;
      air.style.top=a/box.height*100+'%';air.style.height=230*s/box.height*100+'%';
      w.setTransform(2,0,0,2,0,0);w.clearRect(0,0,390,230);air.style.opacity=heat*.72;
      const plate=window._tblImg,canvas=plate?.tagName==='CANVAS';
      const pw=canvas?plate.width:plate?.naturalWidth,ph=canvas?plate.height:plate?.naturalHeight;
      if(pw&&window._mLight?.on){
        const fit=window._mLight.bw/pw;
        const sx=(pw-box.width/fit)/2,sy=(box.top-window._mLight.oy)/fit;
        for(let j=0;j<230;j+=2){
          const bend=heat*cl((165-j)/60)*sin(j/230*PI)*(1.67*sin(j*.13+t*.015)+.8*cos(j*.2+t*.009));
          w.drawImage(plate,sx,sy+(a+j*s)/fit,box.width/fit,2.1*s/fit,bend,j,390,2.1);
        }
        w.globalCompositeOperation='color-dodge';w.globalAlpha=.4*flicker;
        w.fillStyle=pool;w.fillRect(0,0,390,230);
        w.globalAlpha=1;w.globalCompositeOperation='destination-in';
        w.fillStyle=fade;w.fillRect(0,0,390,230);
        w.fillStyle=mask;w.fillRect(0,0,390,230);w.globalCompositeOperation='source-over';
      }
      c.setTransform(2,0,0,2,390,270);c.clearRect(-195,-135,390,270);
      title(c,t,duration,game._hotChain||1);
      word.style.opacity='0';
    }
    const fade=w.createLinearGradient(0,0,0,230);fade.addColorStop(0,"transparent");fade.addColorStop(.37,"black");fade.addColorStop(.71,"black");fade.addColorStop(1,"transparent");
    const pool=w.createRadialGradient(195,150,28,195,150,198);
    pool.addColorStop(0,'#ff964c');pool.addColorStop(.72,'#dc7021');pool.addColorStop(1,'#520d00');
    const mask=w.createRadialGradient(195,135,36,195,135,194);
    mask.addColorStop(0,'black');mask.addColorStop(.55,'#000a');mask.addColorStop(1,'transparent');
    _cues.play({key:'hearth',duration,paint,valid:()=>game===G&&host.classList.contains('flash'),
      cleanup(){layer.remove();air.remove();word.style.opacity='';root.classList.remove('hot-table');root.style.removeProperty('--hot-mute');root.style.removeProperty('--hot-props');if(window.D3X)D3X.hearth=0;}});
  }
  return Object.freeze({prepare,start});
})();
