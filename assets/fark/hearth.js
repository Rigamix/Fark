// Heat belongs to the ink. Sample the contour once when the word is built.
// The flame roots then travel with the same lift and tilt as each glyph.
const FarkHearth=(()=>{
  'use strict';
  const {sin,cos,PI}=Math,cl=x=>Math.max(0,Math.min(1,x));
  function sheet(w,h){
    const el=document.createElement('canvas');
    el.width=w;el.height=h;return el;
  }
  const size=68,mid=50,base=79;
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
    if(width>29&&char!=='O')tips.push(at(tips[0].x<mid?.85:.12));
    const outline=sheet(200,210),o=outline.getContext('2d');
    o.scale(2,2);o.font=ink.font;o.textAlign='center';o.lineJoin='round';
    o.lineWidth=5;o.strokeStyle='#48160b';o.strokeText(char,mid,base);
    o.lineWidth=2.1;o.strokeStyle='#ed6416';o.strokeText(char,mid,base);
    return {mask,outline,width,tips,top,bottom,edge,index};
  }
  // Two curves on either side of a flickering S. The yellow core shares
  // the foot of the flame so a curl never drifts free of its serif.
  function tongue(c,x,y,h,w,phase,outer){
    const bow=sin(phase)*h*.24,tip=h*(.14+.26*sin(phase+1.7));
    function shape(k,color,line){
      const a=w*k,b=h*k;
      c.beginPath();c.moveTo(x-a,y);
      c.bezierCurveTo(x-a*1.45,y-b*.47,x+bow*k+a*.24,y-b*.36,x+bow*k-a*.35,y-b*.69);
      c.quadraticCurveTo(x+bow*k-a*.53,y-b*.8,x+tip*k,y-b);
      c.bezierCurveTo(x+(tip-.3*w)*k,y-b*.75,x+(bow+.68*w)*k,y-b*.78,x+(bow+.7*w)*k,y-b*.55);
      c.bezierCurveTo(x+1.2*a,y-b*.3,x+1.36*a,y-b*.17,x+a,y);
      if(line){c.strokeStyle='#a4320b';c.lineWidth=1.3;c.stroke();}
      c.fillStyle=color;c.fill();
    }
    shape(1,'#ff6012',outer);shape(.75,'#ffb627');shape(.49,'#fff283');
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
    c.drawImage(g.outline,0,0,100,105);
    const p=scratch.getContext('2d');
    p.setTransform(2,0,0,2,0,0);p.clearRect(0,0,100,105);
    p.drawImage(g.mask,0,0,100,105);p.globalCompositeOperation='source-atop';
    p.fillStyle='#84250d';p.fillRect(0,0,100,105);
    // Broken, climbing bands of pigment inside the font mask.
    for(const [j,col] of ['#df3910','#ff7616','#ffb72a','#ffe363','#fff6ac'].entries()){
      p.fillStyle=col;p.beginPath();p.moveTo(0,105);
      for(let x=20;x<=80;x+=1.6){
        const wave=sin(x*.29+phase)+.54*cos(x*.75-phase*.63)+.33*sin(x*3.2+2*i);
        p.lineTo(x,bottom-h*heat*(.89-j*.15+.085*wave+.09*sin(phase*.7+x*.1)));
      }
      p.lineTo(100,105);p.fill();
    }
    for(let j=0;j<3;j++){
      const pt=edge[Math.floor((j+.45)*edge.length/3)];
      tongue(p,pt.x,bottom-h*.18*heat,heat*h*(.55+.23*cos(phase+j*7)),4+j%3,phase+j,false);
    }
    p.globalCompositeOperation='source-over';
    c.drawImage(scratch,0,0,100,105);
    g.tips.forEach(({x,y},j)=>{
      const b=phase+j*3,flame=heat*(.82+.18*sin(b)+.09*cos(b*1.73));
      if(flame<.08)return;
      const H=(j?21:[40,18,48,29,41,20,44][i])*flame;
      tongue(c,x,y+5,H,Math.min(6,H*.27),b,true);
      if(!j)tongue(c,x+4,y+3,H*.6,3.2,b+2,true);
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
  function start(game,word,duration){
    const table=document.getElementById('matchDark'),host=word.parentElement;
    const font=getComputedStyle(word).fontFamily;
    const letters=Array.from(word.getAttribute('aria-label').replace(/\s/g,''),(ch,i)=>glyph(ch,font,i));
    const width=letters.reduce((a,g)=>a+g.width+2,15);
    const layer=sheet(780,540),c=layer.getContext('2d'),scratch=sheet(200,210);
    layer.setAttribute('aria-hidden','true');
    layer.style.cssText='position:absolute;pointer-events:none;transform:translate(-50%,-50%);z-index:2';
    const air=sheet(390,150),w=air.getContext('2d');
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
      // Refract a small band of the live candlelit surface below the props.
      const a=y-box.top-133*s;
      air.style.top=a/box.height*100+'%';air.style.height=150*s/box.height*100+'%';
      w.clearRect(0,0,390,150);air.style.opacity=heat;
      if(table.width&&table.height){
        for(let j=0;j<150;j+=2){
          w.globalAlpha=cl(j/32)*cl((150-j)/24);
          const dy=(a+j*s)*table.height/box.height;
          const bend=heat*sin(j/150*PI)*(2.4*sin(j*.11+t*.015)+1.4*cos(j*.2+t*.009));
          w.drawImage(table,0,dy,table.width,2.1*s*table.height/box.height,bend,j,390,2.1);
        }
        w.globalAlpha=1;w.globalCompositeOperation='destination-in';
        w.fillStyle=mask;w.fillRect(0,0,390,150);w.globalCompositeOperation='source-over';
      }
      c.setTransform(2,0,0,2,390,270);c.clearRect(-195,-135,390,270);
      warmth(c,0,0,195,123,heat*.44*flicker);
      const scale=Math.min(1,288/width);
      c.scale(scale,scale);let x=-width/2;
      for(const [i,g] of letters.entries()){
        if(i===3)x+=15;
        const px=x+g.width/2;
        warmth(c,px,6,50,61,.47*flicker*cl((t-i*26)/160)*cl((duration-t)/300));
        c.save();c.translate(px,0);paintLetter(c,g,t,i,scratch);c.restore();
        x+=g.width+2;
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
    const mask=w.createRadialGradient(195,90,12,195,90,174);
    mask.addColorStop(0,'black');mask.addColorStop(1,'transparent');
    _cues.play({key:'hearth',duration,paint,valid:()=>game===G&&host.classList.contains('flash'),
      cleanup(){layer.remove();air.remove();word.style.opacity='';}});
  }
  return Object.freeze({start});
})();
