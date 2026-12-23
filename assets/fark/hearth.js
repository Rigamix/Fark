// Heat belongs to the ink. Sample the contour once when the word is built.
// The flame roots then travel with the same lift and tilt as each glyph.
const FarkHearth=(()=>{
  'use strict';
  const {sin,cos,PI}=Math,cl=x=>Math.max(0,Math.min(1,x));
  function sheet(w,h){
    const el=document.createElement('canvas');
    el.width=w;el.height=h;return el;
  }
  const size=76,mid=50,base=79;
  function glyph(char,font,index){
    const mask=sheet(200,210),ink=mask.getContext('2d',{willReadFrequently:true});
    ink.scale(2,2);ink.font=size+'px '+font;ink.textAlign='center';ink.lineJoin='round';
    ink.fillStyle='#fff';ink.fillText(char,mid,base);
    const a=ink.getImageData(0,0,200,210).data;
    const edge=[];let top=100,bottom=0;
    for(let x=0;x<200;x+=2){
      let first=-1,count=0;
      for(let y=0;y<210;y+=2)if(a[(y*200+x)*4+3]>130){
        if(first<0)first=y/2;
        count++;bottom=Math.max(bottom,y/2);
      }
      if(count>=4){edge.push({x:x/2,y:first});top=Math.min(first,top);}
    }
    if(!edge.length)throw Error('Missing glyph '+char);
    const width=ink.measureText(char).width;
    const roots=edge.filter(p=>p.y<top+(bottom-top)*.30);
    const at=f=>roots[Math.floor((roots.length-1)*f)];
    const tips=[at([.2,.63,.38,.24,.6,.82,.75][index%7])];
    if(width>29&&[0,4].includes(index))tips.push(at(tips[0].x<mid?.85:.12));
    return {width,tips,top,bottom,edge,index,...bake(a,index,top,bottom)};
  }
  // Bake the pigment, rim and chipped outline once. Only the heat front moves.
  const ramp=['#230e13','#401419','#6c1b14','#922016','#c32e12','#fb5014',
    '#ff8213','#ffad22','#ffd33d','#ffec78','#fff5a2','#fffac8','#fffde4']
    .map(s=>[1,3,5].map(k=>parseInt(s.slice(k,k+2),16)));
  function bake(mask,index,top,bottom){
    const n=FarkInk.noise,field=new Float32Array(200*210);
    for(let i=0;i<field.length;i++)field[i]=n(i+index*8919)-.5;
    const fieldAt=(x,y,s)=>{
      const i=Math.floor(x/s)+Math.floor(y/s)*200,u=x%s/s,v=y%s/s;
      return (1-v)*(field[i]*(1-u)+field[i+1]*u)+v*(field[i+200]*(1-u)+field[i+201]*u);
    };
    const points=[],rim=sheet(200,210),out=rim.getContext('2d'),o=out.createImageData(200,210);
    const a=(x,y)=>mask[4*(x+200*y)+3]>120;
    for(let y=top*2-8;y<=bottom*2+9;y++)for(let x=mid*2-75;x<mid*2+75;x++){
      const i=x+y*200,k=4*i,grain=field[i],fleck=fieldAt(x,y,4),patch=fieldAt(x,y,13);
      const inside=a(x,y);
      let d=0;
      for(let j=1;j<=6;j++){
        if(a(x+j,y)!==inside||a(x-j,y)!==inside||a(x,y+j)!==inside||a(x,y-j)!==inside||
           a(x+j*.75|0,y+j*.75|0)!==inside||a(x-j*.75|0,y-j*.75|0)!==inside||
           a(x-j*.75|0,y+j*.75|0)!==inside||a(x+j*.75|0,y-j*.75|0)!==inside){d=j;break;}
      }
      const chip=grain*.55+fleck*1.6+patch*1.9;
      if(!inside&&(!d||d>3.6+chip))continue;
      const glow=(!inside&&d<1.5+chip&&patch>-.09);
      o.data.set(glow?[250,142,37,255]:[62+chip*12,19+chip*5,13,255],k);
      if(!inside||d===1&&chip<-.6)continue;
      const z=(y/2-top)/(bottom-top);
      const edge=d&&d<3?1:0;
      points.push(k,x*.24,y*.059,z*10.8+fleck*2.7+grain*.78+patch*3.2+edge*1.55,
        (grain*20+fleck*18+patch*16));
    }
    out.putImageData(o,0,0);
    return {rim,points:new Float32Array(points),buffer:out.createImageData(200,210)};
  }
  function fire(g,phase,heat,p){
    const a=g.points,b=g.buffer.data;
    for(let i=0;i<a.length;i+=5){
      const k=a[i],x=a[i+1],y=a[i+2];
      const curl=sin(x*.62+sin(y+phase)+phase)+.52*sin(x*1.6-y+phase*1.3);
      const v=Math.min(11.999,Math.max(0,a[i+3]+curl*1.36+heat*9-8.68));
      const j=v|0,t=v-j,l=ramp[j],r=ramp[j+1];
      for(let ch=0;ch<3;ch++)b[k+ch]=l[ch]+(r[ch]-l[ch])*t+a[i+4];
      b[k+3]=255;
    }
    p.putImageData(g.buffer,0,0);
  }
  // Two curves on either side of a flickering S. The yellow core shares
  // the foot of the flame so a curl never drifts free of its serif.
  function tongue(c,x,y,h,w,phase,outer){
    const bow=sin(phase)*h*.22,tip=h*(.24*sin(phase+2.3));
    function shape(k,color,line){
      const a=w*k,b=h*k;
      c.beginPath();c.moveTo(x-a,y-2);
      c.bezierCurveTo(x-a*1.45,y-b*.47,x+bow*k+a*.24,y-b*.36,x+bow*k-a*.35,y-b*.69);
      c.quadraticCurveTo(x+bow*k-a*.53,y-b*.8,x+tip*k,y-b);
      c.bezierCurveTo(x+(tip-.3*w)*k,y-b*.75,x+(bow+.68*w)*k,y-b*.78,x+(bow+.7*w)*k,y-b*.55);
      c.bezierCurveTo(x+1.2*a,y-b*.3,x+1.36*a,y-b*.17,x+a,y-2);c.quadraticCurveTo(x,y+a*.48,x-a,y-2);
      if(line){c.strokeStyle='#a4320b';c.lineWidth=1.3;c.stroke();}
      c.fillStyle=color;c.fill();
    }
    shape(1,'#df4211',outer);shape(.85,'#ff8515');shape(.66,'#ffca39');shape(.49,'#fff18b');
    if(outer)shape(.25,'#fffad0');
  }
  function paintLetter(c,g,t,i,scratch){
    const f=cl((t-i*26)/180),phase=t*.0095+i*3.9;
    if(!f)return;
    const heat=cl((t-i*26)/245)*cl((1260-t+i*7)/370);
    const {top,bottom,edge}=g,h=bottom-top;
    c.save();c.globalAlpha=cl(f*2.6);
    c.translate(0,(1-f)*15-sin(f*PI)*6+sin(phase*.65)*1.4);
    c.rotate([-.035,.04,-.018,.024,-.048,.045,-.035][i]);
    c.scale(1+.08*sin(f*PI),.82+.18*f+.17*sin(f*PI));
    c.translate(-mid,-(top+bottom)/2);
    c.save();c.globalAlpha*=.74;c.drawImage(g.rim,1.4,3.5,100,105);c.restore();
    c.drawImage(g.rim,0,0,100,105);
    fire(g,phase,heat,scratch.getContext('2d'));
    c.drawImage(scratch,0,0,100,105);
    g.tips.forEach(({x,y},j)=>{
      const b=phase+j*3,flame=heat*(.82+.18*sin(b)+.09*cos(b*1.73));
      if(flame<.08)return;
      const H=(j?15:[36,25,50,32,41,27,43][i])*flame;
      tongue(c,x,y+.6,H,Math.min(8,H*.30),b,true);
      if(!j)tongue(c,x+3,y,H*.51,3,b+.9,false);
    });
    c.restore();
  }
  function warmth(c,x,y,w,h,amount){
    c.save();c.translate(x,y);c.scale(w,h);
    const pool=c.createRadialGradient(0,0,0,0,0,1);
    pool.addColorStop(0,'#ffb942');pool.addColorStop(.33,'#ff922695');
    pool.addColorStop(.72,'#ff420b35');pool.addColorStop(1,'#ff320000');
    c.globalAlpha=amount;c.globalCompositeOperation='lighter';c.fillStyle=pool;c.fillRect(-1,-1,2,2);c.restore();
  }
  let cached;
  function warm(){
    const word=document.querySelector('.hot-word');
    if(!word||cached||!document.fonts)return;
    const font=getComputedStyle(word).fontFamily;
    const label=(word.getAttribute('aria-label')||word.textContent).replace(/\s/g,'');
    document.fonts.load(size+'px '+font,label).then(()=>{
      const letters=[];
      const next=()=>{
        if(cached||!word.isConnected)return;
        if(letters.length===label.length){cached={letters,label,font};return;}
        letters.push(glyph(label[letters.length],font,letters.length));
        queue();
      };
      const queue=()=>window.requestIdleCallback?window.requestIdleCallback(next):setTimeout(next,66);
      queue();
    }).catch(()=>{});
  }
  window.addEventListener('load',warm,{once:true});
  function start(game,word,duration){
    const table=document.getElementById('matchDark'),host=word.parentElement;
    const font=getComputedStyle(word).fontFamily;
    const label=word.getAttribute('aria-label').replace(/\s/g,'');
    if(!cached||cached.font!==font||cached.label!==label){
      cached={font,label,letters:Array.from(label,(ch,i)=>glyph(ch,font,i))};
    }
    const letters=cached.letters;
    const width=letters.reduce((a,g)=>a+g.width+4.7,16);
    const layer=sheet(780,540),c=layer.getContext('2d'),scratch=sheet(200,210);
    layer.setAttribute('aria-hidden','true');
    layer.style.cssText='position:absolute;pointer-events:none;transform:translate(-50%,-50%);z-index:2';
    const plate=document.getElementById("matchPlate"),air=sheet(780,460),w=air.getContext('2d');
    air.style.cssText='position:absolute;pointer-events:none;z-index:0;left:0;width:100%';
    host.appendChild(layer);table.after(air);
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
      const a=y-box.top-142*s;
      air.style.top=a/box.height*100+'%';air.style.height=230*s/box.height*100+'%';
      w.setTransform(2,0,0,2,0,0);w.clearRect(0,0,390,230);air.style.opacity=heat;
      if(plate?.naturalWidth&&window._mLight?.on){
        const fit=Math.max(box.width/plate.naturalWidth,box.height/plate.naturalHeight);
        const sx=(plate.naturalWidth-box.width/fit)/2,sy=(plate.naturalHeight-box.height/fit)/2;
        for(let j=0;j<230;j+=2){
          const bend=heat*cl((165-j)/60)*sin(j/230*PI)*(1.67*sin(j*.13+t*.015)+.8*cos(j*.2+t*.009));
          w.drawImage(plate,sx,sy+(a+j*s)/fit,box.width/fit,2.1*s/fit,bend,j,390,2.1);
        }
        w.globalCompositeOperation='color-dodge';w.globalAlpha=.77*flicker;
        w.fillStyle=pool;w.fillRect(0,0,390,230);
        w.globalAlpha=1;w.globalCompositeOperation='destination-in';
        w.fillStyle=fade;w.fillRect(0,0,390,230);
        w.fillStyle=mask;w.fillRect(0,0,390,230);w.globalCompositeOperation='source-over';
      }
      c.setTransform(2,0,0,2,390,270);c.clearRect(-195,-135,390,270);
      warmth(c,0,0,195,123,heat*.19*flicker);
      const scale=Math.min(1,304/width);
      c.scale(scale,scale);let x=-width/2;
      for(const [i,g] of letters.entries()){
        if(i===3)x+=15;
        const px=x+g.width/2;
        warmth(c,px,6,50,61,.36*flicker*cl((t-i*26)/160)*cl((duration-t)/300));
        c.save();c.translate(px,0);paintLetter(c,g,t,i,scratch);c.restore();
        x+=g.width+4.7;
      }
      for(let i=0;i<32;i++){
        const seed=FarkInk.noise(i+12),f=cl((t-140-510*seed)/(430+300*FarkInk.noise(i+2)));
        if(f===0||f===1)continue;
        const x=(FarkInk.noise(i*7)-.5)*width+10*sin(6*f+i),y=-12-f*(43+69*seed);
        c.save();c.translate(x,y);c.rotate(.5*sin(i+6*f));c.globalAlpha=sin(f*PI);
        c.fillStyle=i%3?'#ffb626':'#fff4ad';c.beginPath();c.moveTo(0,-5);c.lineTo(1.7,0);
        c.lineTo(-.5,2.6);c.lineTo(-1.5,-1);c.fill();c.restore();
      }
      word.style.opacity='0';
    }
    const fade=w.createLinearGradient(0,0,0,230);fade.addColorStop(0,"transparent");fade.addColorStop(.37,"black");fade.addColorStop(.71,"black");fade.addColorStop(1,"transparent");
    const pool=w.createRadialGradient(195,150,28,195,150,198);
    pool.addColorStop(0,'#ff964c');pool.addColorStop(.72,'#dc7021');pool.addColorStop(1,'#520d00');
    const mask=w.createRadialGradient(195,135,36,195,135,194);
    mask.addColorStop(0,'black');mask.addColorStop(.55,'#000a');mask.addColorStop(1,'transparent');
    _cues.play({key:'hearth',duration,paint,valid:()=>game===G&&host.classList.contains('flash'),
      cleanup(){layer.remove();air.remove();word.style.opacity='';}});
  }
  return Object.freeze({start});
})();
