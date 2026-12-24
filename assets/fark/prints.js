// Cards are printed with draw(..., 0). The live surface uses the same
// geometry, brush atlas, and animation endpoints as that print.
const FarkPrints=(()=>{
  'use strict';
  const {sin,cos,PI}=Math,tau=2*PI;
  const stage=typeof Image==='undefined'?null:new Image();
  if(stage)stage.src='assets/fark/stages.webp?v=1';
  const fields={amber:0,silver:1,starstone:2,jade:3,vagabond:4,obsidian:5};
  const ready=()=>stage?.naturalWidth===1024&&stage.naturalHeight===1024;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const step=(t,a,b)=>{const p=clamp((t-a)/(b-a));return p*p*(3-2*p);};
  const jump=(t,a,b)=>{const p=clamp((t-a)/(b-a));return 4*p*(1-p);};
  const ink='#352025',gold='#ffce60',cream='#ffedbc';
  // Coordinates refer to the trimmed transparent pieces in each atlas.
  const boxes={
    parry:[[73,84,497,644],[620,88,492,642],[1164,85,516,645],[1745,84,120,622]],
    grip:[[36,112,441,315],[547,112,442,317],[1048,112,454,318],[120,615,285,299],[632,615,285,299],[1144,615,286,299]],
    night:[[60,46,196,259],[364,38,213,267],[656,28,252,275],[986,62,224,228],[40,345,239,255],[328,325,285,289],[637,390,294,182],[977,342,240,255],[29,669,278,239],[392,664,172,248],[645,705,273,163],[987,657,215,251],[27,966,268,257],[334,957,272,269],[670,955,241,276],[974,946,252,287]],
    guild:[[63,66,190,229],[352,43,236,260],[669,75,229,221],[974,24,233,277],[25,355,265,256],[355,361,245,237],[676,374,204,188],[976,361,255,222],[38,665,244,243],[331,659,280,251],[642,660,279,244],[957,664,281,239],[81,954,166,288],[377,950,188,292],[661,966,239,268],[963,961,258,281]]
  };
  const trims=['silver','amber','jade','obsidian','starstone','vagabond'];
  const sheets={};
  function sheet(key){
    if(!sheets[key]&&typeof Image!=='undefined'){
      const img=sheets[key]=new Image();
      img.src='assets/fark/tiers/'+key+'.webp?v=1';
    }
    return sheets[key];
  }
  function layers(kind,tier){
    const keys=tier>1?['rims']:[];
    if(kind==='steady')keys.push('grip');
    else if(kind==='riposte')keys.push('parry');
    else if(tier>1)keys.push(['change','fool','bloom','honey','honeycomb','steam','reclaim'].includes(kind)?'guild':'night');
    return keys.map(sheet);
  }
  function piece(c,key,id,x,y,h,r=0,sx=1,px=.5,py=.5){
    if(h<.1)return;
    const [l,t,w,b]=boxes[key][id],s=h/b;
    c.save();c.translate(x,y);c.rotate(r);c.scale(s*sx,s);
    c.drawImage(sheet(key),l,t,w,b,-px*w,-py*b,w,b);
    c.restore();
  }
  function create({stamp,stroke,oval,at,seq,light,star,flecks,line,path}){
    function picture(c,k,t,tier){
      const rich=tier>1,master=tier===3;
      const guild=(i,...args)=>piece(c,'guild',i,...args);
      const night=(i,...args)=>piece(c,'night',i,...args);
      const a=sin(PI*t),s=a*a,r=step(t,.07,.91),snap=jump(t,.54,.72);
      function shade(x,y,w){
        oval(c,x,y,w,3.7,'#25162044',null,-.07);
        oval(c,x,y-.6,w*.65,2.5,'#20122348',null,.035);
      }
      function shine(x,y,v){if(v>.01){light(c,x,y,20,'#ffae39',v*.39);star(c,x,y,7*v);}}
      function sparks(x,y,t){if(t>0&&t<1)flecks(c,x,y,t,gold,12,7,24);}
      function sky(){
        for(let i=0;i<7;i++){
          const x=[-25,-10,23,27,-26,17,9][i],y=[-37,-28,-32,10,17,35,-40][i];
          star(c,x,y,2.8+1.8*a*sin(i+t*12),cream);
        }
      }
      function fire(x,y,h,j){FarkInk.fire(c,x,y,h,7,j,tau*t*2/7);}
      switch(k){
        case 'steam':{
          const lift=4*jump(t,.06,.2)+7*jump(t,.2,.34)+23*jump(t,.34,.72)+3*jump(t,.72,.84);
          const kick=jump(t,.71,.83);
          shade(1,33,28);
          light(c,0,28,40,'#ffac26',.19+.26*s);
          for(const d of [-1,1]){
            const f=step(t,d<0 ? .13:.29,.91);
            stamp(c,25,d*(15+6*f),-22-11*f,19*(1-f),.22*d+.25*a,d);
            stamp(c,25,d*(15+3*a),-12-10*f,19*f,.22*d-.18*d*a,d);
            fire(11*d,35,11+7*s*sin(19*t+d),d);
          }
          if(rich){
            guild(master?11:10,0,12+2*kick,46-kick,.025*a*sin(31*t));
            for(let j=0;j<tier;j++)stamp(c,2,(j-1)*10,-7-lift*(j===1 ? .76:.45),8*s,.3*sin(j+t*9));
          }else stamp(c,32,0,12+2*kick,43-kick,.025*a*sin(31*t));
          stamp(c,33,lift*.14,-7-lift+2*kick,23,.018*lift,1.07,.5,.88);
          sparks(0,-9,(t-.7)*4);break;
        }
        case 'steady':{
          const h=jump(t,.12,.62),b=jump(t,.62,.82);
          const dip=4*jump(t,0,.16)+6*jump(t,.62,.77);
          const x=-3-2*a*sin(t*tau),y=15+dip-6*jump(t,.12,.28);
          if(master){
            oval(c,0,-17,20,20,'#c6e6ffb3');
            for(const d of [-1,1]){
              const gust=seq(20,u=>[d*(26-9*u+4*sin(5*u)),6-22*u-8*h]);
              stroke(c,gust,'#cbe6fa',1.6,d+3);
            }
          }
          for(const d of [-1,1])star(c,d*23,-26-5*d,4-2*s);
          star(c,10,38,4+2*s);
          piece(c,'grip',tier-1,x+3,y+1,45,.15*s*sin(12*t));
          oval(c,x+2,y-10,11-7*h,2.2,'#592a1a63');
          piece(c,'grip',tier+2,x+4+5*a,y-28-16*h-6*b,29,tau*step(t,.12,.62));
          shine(18,1,snap);break;
        }
        case 'orbit':case 'meteor':{
          sky();
          const falling=k==='meteor',hit=falling ? .61:.36;
          const f=step(t,.03,hit)-step(t,hit+.05,.97);
          const lift=falling?0:jump(t,.42,.91);
          const x=(falling?13:-5)*(1-f)+9*lift,y=-14+31*f-12*lift-8*(falling?1:0);
          const squash=jump(t,hit-.04,hit+.08);
          for(const d of [-1,1])stamp(c,45,d*(12+6*f),21+4*d-4*a,16+2*s,.13*d*a,d);
          const dir=falling?-1:-1+2*lift;
          const len=falling?23:19;
          const trail=seq(17,u=>[x+dir*(falling?-12:7)*u,y+(falling?-1:1)*len*u]);
          for(let j=trail.length-1;!rich&&j>=0;j-=3){
            const [dx,dy]=trail[j];
            stamp(c,6,dx,dy,(12-j*.57)*(.87+.11*sin(j+t*tau)),.28*j);
          }
          light(c,x,y,31,'#ffc148',.24+.37*s);
          if(rich&&falling){
            if(master)for(const d of [-1,1])night(8,-17*d-5*f,-23+19*f+6*d,14,.15*d);
            night(8,2-9*f,-9+17*f,master?49:40,.06+.12*f);
          }else if(rich){
            const cy=-9+19*f-7*lift;
            oval(c,0,cy,30,11,'transparent','#ffc56c',-.27);
            night(master?5:4,0,cy,master?49:40,master ? .26*sin(6*t)*a:tau*r);
            for(const d of [-1,1])stamp(c,6,d*28*cos(tau*r),cy+d*(11*sin(tau*r)-6*cos(tau*r)),9,.2+r*tau);
          }else stamp(c,falling?6:46,x,y,43-8*squash,(falling ? .45:-.15)+tau*r,1+.2*squash);
          sparks(0,14,(t-hit)*2.9);break;
        }
        case 'scroll':{
          sky();
          // A painted almanac. Three stars lift off the page and return
          // to the same constellation without a separate vector eye.
          const lift=step(t,.05,.45)-step(t,.71,.98);
          shade(1,31,28);
          if(rich)night(6,0,16+2*s,39,-.04+.08*s);
          else stamp(c,43,0,15+2*s,32,-.05+.08*s);
          if(master)night(10,-20*cos(tau*r),-24+10*sin(tau*r),15,.22*sin(tau*r));
          else if(rich)line(c,[[-19,-9],[-13,-23],[8,-16],[23,-23]],'#ffdc87',.6);
          for(const d of [-1,1]){
            const f=jump(t,d<0 ? .09:.25,d<0 ? .68:.88);
            stamp(c,6,d*(19+5*f),-9-13*f+4*d,13+4*f,.2*d+tau*r);
          }
          light(c,0,-19,24,'#ffd987',.21+.25*s);
          stamp(c,46,-1+sin(tau*t)*4,-21-6*lift,(rich?20:30)+6*lift,.18+tau*r);
          sparks(0,-9,(t-.43)*2.3);
          break;
        }
        case 'honeycomb':case 'honey':{
          const bee=k==='honeycomb',dip=jump(t,.22,.62);
          light(c,0,5,37,'#ffc928',.21+.24*s);
          if(bee){
            const p=tau*r,x=11*cos(p)-11*sin(p),y=-24+21*dip-6*sin(p);
            if(rich){
              guild(master?7:6,x-5,y-3,master?31:23,.19*a*sin(16*t));
              if(!master)guild(6,-x-8,-21-8*dip,18,.14*a*sin(24*t),-1);
            }else stamp(c,35,x,y,27+2*a*sin(30*t),.24*a*sin(17*t),-1);
            stamp(c,2,x,y+12+12*step(t,.55,.91),11*jump(t,.5,.94));
          }else{
            if(master){
              guild(14,0,0,65,-.08+.27*s);
              for(const d of [-1,1])guild(6,d*22*cos(t*tau),d*(25+6*sin(t*tau)),14,.24*d,d);
              shine(14,9,s);break;
            }
            stamp(c,3,0,-21,35,-.13);
            stamp(c,19,0,5+4*s,39,.17+.4*s);
            if(rich)for(let j=0;j<5;j++)stamp(c,2,26*cos(j*1.25+tau*r),4+19*sin(j*1.25+tau*r),10,j+tau*r);
          }
          shade(0,35,22);
          if(bee&&rich)guild(master?9:8,0,13+3*dip,49,-.06+.13*dip);
          else if(bee)stamp(c,47,0,10+3*dip,51,-.06+.13*dip);
          else{
            c.save();c.globalAlpha*=.30+.40*s;stamp(c,2,0,10,52+7*s,.08+.18*s);c.restore();
            shine(14,9,s);
          }
          break;
        }
        case 'pennant':{
          const hit=jump(t,.43,.6),y=34-13*jump(t,.08,.44)+3*hit;
          shade(-17,34,13);
          if(rich){
            for(const d of [-1,1])star(c,22,17*d-6*s,2+2*a);
            night(master?15:14,-23,y,71,.025+.085*a*sin(11*t),.88+.06*a*sin(20*t),.08,.97);
          }else stamp(c,44,-21,y,72,.025+.12*a*sin(11*t),.76+.1*a*sin(20*t),.08,.97);
          sparks(-14,30,(t-.43)*2.4);break;
        }
        case 'purse':{
          const p=step(t,.12,.8),h=jump(t,.12,.8);
          shade(-3,33,23);
          for(let i=-1;i<=1;i++){
            const y=-13+7*i*i;
            stamp(c,8,13*i*(1-h)+14*h,y-24*h+24*p,18*(1-p**5),1.2*i+tau*p);
          }
          for(let i=-1;i<=1;i++)stamp(c,8,13*i,-13+7*i*i-22*(1-p),18*p,1.2*i);
          if(rich){
            night(master?13:12,0,8+4*jump(t,.65,.8),55,-.08+s*.13,1+.08*s);
            if(master)for(const d of [-1,1])stamp(c,8,d*(25-8*s),24-47*h,11,.4*d+tau*r);
          }else stamp(c,42,-2,10+4*jump(t,.65,.8),54,-.08+s*.13,1+.08*s);
          shine(15,-18,h);break;
        }
        case 'fuse':case 'blast':case 'sacrifice':{
          const offering=k==='sacrifice',wick=k==='fuse',h=jump(t,.32,.8),bang=jump(t,.46,.69);
          shade(1,35,wick?26:23);
          if(offering){
            if(master)night(3,0,-19+29*h,30*(1-h),r*tau);
            else stamp(c,19,0,-21+29*h,32*(1-h),r*tau);
            if(rich)night(2,0,13,55,-.02);
            else stamp(c,36,0,16,39,-.02);
            for(let j=-1;j<=1;j++)fire(j*9,5,h*(j?22:35),j);
          }else if(rich){
            const recoil=jump(t,.33,.51);
            function barrel(x,y,size,angle){
              at(c,x,y,angle,size/60,()=>{
                night(master?1:0,0,0,60);
                fire(8,-27,12+6*s+2*sin(tau*t*3),2);
                if(master)stamp(c,24,14+5*s,-39-3*s,12-5*s,.3);
              });
            }
            if(wick)barrel(0,8+4*bang,64-6*bang,-.13+.12*recoil+.06*a*sin(21*t));
            else{
              for(const d of [-1,1])barrel(14*d,-5+5*d-6*recoil,43*(1-.84*bang),.14*d+.09*a);
              barrel(-3,16-9*h,47*(1-.83*bang),-.06+.19*sin(38*t)*a);
              for(let i=0;i<6;i++)stamp(c,24,18*bang*cos(i),18*bang*sin(i),24*bang,i);
            }
          }else if(wick){
            // The painted fuse is part of the barrel. Follow its actual tip
            // down the twist, covering the spent end with the moving flame.
            const burn=step(t,.04,.58)-step(t,.81,.99);
            const kick=jump(t,.62,.79);
            const lean=-.13+.12*burn+.12*kick;
            const height=70+2*a-6*kick;
            at(c,-2,1+3*kick,lean,1,()=>{
              c.save();
              c.beginPath();c.rect(-33,-height/2+burn*13,66,height+3);c.clip();
              stamp(c,13,0,0,height);
              c.restore();
              const x=13-12*burn,y=-height/2+2+burn*13;
              light(c,x,y,18,'#ffad36',.42+.18*a);
              fire(x,y+2,12+4*a*sin(24*t),1);
              for(let i=0;i<5;i++){
                const u=(i*.2+2*r)%1,dx=i%2?-1:1;
                stamp(c,6,x+dx*(6+9*u),y-12*u,4*sin(u*PI),i+u);
              }
            });
          }else{
            const jolt=jump(t,.34,.54);
            for(const d of [-1,1])stamp(c,13,d*14,-10+7*d-6*jolt,43*(1-.84*bang),.17*d+.09*a);
            stamp(c,13,-3,14-9*h,50*(1-.83*bang),-.06+.19*sin(38*t)*a);
            shine(8,-24,.86-.8*bang);
            for(let i=0;i<6;i++)stamp(c,24,19*bang*cos(i),19*bang*sin(i),27*bang,i);
          }
          const t0=wick ? .61:.47;shine(0,0,jump(t,t0,t0+.19));sparks(0,0,(t-t0)*3);break;
        }
        case 'sprout':case 'bloom':{
          const flower=k==='bloom',tip=-14-9*s;
          shade(0,33,19);
          const stem=seq(19,u=>[6*sin(u*5+.8*s),32+(tip-32)*u]);
          stroke(c,stem,'#3e3524',4.1);stroke(c,stem,'#868849',2.2);
          for(const d of [-1,1]){
            const [x,y]=stem[d<0?6:10];
            stamp(c,0,x,y,flower?23:27,.09*d+.38*s,d,.05,.93);
          }
          if(flower&&rich){
            guild(15,0,0,65+4*s,.11*sin(t*tau));
            if(master)guild(5,10,10-5*jump(t,.2,.8),30+4*s,.16+.84*s);
          }else if(flower)stamp(c,1,-5,tip,41+9*s,.18+.62*s);
          else stamp(c,0,-5,tip+7,34,.08-.38*s,1,.06,.94);
          for(let i=0;i<3;i++)stamp(c,2,11+7*i,-34+9*i+24*jump(t,i*.12,.7+i*.1),10-2*i,.29);
          sparks(-4,-14,(t-.33)*1.7);break;
        }
        case 'change':{
          const pour=step(t,.12,.36)-step(t,.6,.9);
          if(rich)guild(master?1:0,-10,-15-5*pour,39,.45+1.31*pour);
          else stamp(c,23,-9,-16-6*pour,42,.3+1.76*pour);
          const h=jump(t,.28,.69);
          if(h||rich){
            const flow=rich ? .84+.16*h:h;
            const mouth=.45+1.31*pour;
            const mx=rich?-10+15*sin(mouth):5,my=rich?-15-5*pour-15*cos(mouth):-15;
            const stream=seq(20,u=>[mx+(6-mx)*u+10*sin(u*PI),my+(12-my)*flow*u]);
            stroke(c,stream,'#3c5921',6*flow);
            stroke(c,stream,master?'#c5ff92':'#d6ef67',4*flow);
            if(master)for(const d of [-1,1])star(c,5+d*23*cos(tau*r),16+13*sin(tau*r*d),4,'#daff86');
          }
          shade(4,34,17);
          stamp(c,19,6,17-7*snap,38,-.12+tau*step(t,.4,.86));
          shine(6,10,snap);break;
        }
        case 'coin':case 'fool':{
          const fool=k==='fool',y=(fool?-10:-20)*s;
          shade(0,33,23-9*s);
          if(fool){
            if(rich)guild(4,0,15+6*s,45,-.12);
            else stamp(c,7,0,15+6*s,39,-.12);
            for(const d of [-1,1])at(c,7*d*s,y,0,.93,()=>{
              const seam=[[-3,-39],[4,-11],[-4,-6],[3,1],[-3,10],[3,30]];
              path(c,[...seam,[d*39,34],[d*39,-39]],null,null);c.clip();
              if(rich)guild(master?3:2,0,-9+7*s,48,-.1);
              else stamp(c,8,0,-5,49,-.27);
              if(s>.01)line(c,[[0,-25],...seam.slice(1,-1),[2,14]],ink,1.4*s);
            });
          }else{
            if(!master)for(const d of [-1,1])stamp(c,8,d*(13+4*s),15-21*s+9*d,31,.3*d);
            if(master)for(let j=0;j<5;j++){
              const v=j*tau/5+.5+tau*r;stamp(c,8,31*cos(v),36*sin(v),11,v);
            }
            stamp(c,8,0,(master?1:-9)+y*.56,rich?49:45,.24+.23*a,.11+.89*Math.abs(cos(r*PI*4)));
          }
          shine(-16,-17,s);sparks(0,-11,(t-.37)*2);break;
        }
        case 'riposte':case 'reclaim':{
          const twin=k==='reclaim',hit=jump(t,.11,.66);
          if(!twin){
            // The arrow comes in tip first, rebounds and spins away.
            const strike=jump(t,.32,.53),inbound=step(t,.04,.36),out=step(t,.38,.81);
            piece(c,'parry',tier-1,-3*strike,7+5*strike,67,-.09-.19*strike+.075*jump(t,.54,.77));
            const reset=step(t,.81,.99);
            const x=8-10*inbound+17*out-7*reset,y=-16+20*inbound-33*out+13*reset;
            piece(c,'parry',3,x,y,34*(1-out+reset),.59-.1*inbound+.1*reset-3*out*(1-step(t,.81,.82)),1.34,.5,1);
            shine(-2,4,strike);sparks(-2,4,(t-.36)*2.4);
          }else{
            for(const d of [-1,1]){
              const rot=d*(-.70+.23*s+.39*a*sin(r*tau));
              if(rich)guild(master?13:12,19*d,30,68,rot,1,.5,.88);
              else stamp(c,16,19*d,30,67,rot,1,.5,.88);
            }
            shine(1,-7,hit);sparks(0,-6,(t-.41)*2);
          }
          break;
        }
        case 'shuffle':case 'tear':{
          const tear=k==='tear',f=step(t,.08,.89),gap=tear?11*s:0;
          if(tear){
            for(const d of [-1,1])at(c,d*gap,8+d*s*5,d*.31*s,1,()=>{
              path(c,[[0,-31],[4,-14],[-4,-6],[3,1],[-3,12],[2,32],[36*d,32],[36*d,-31]],null,null);
              c.clip();stamp(c,20,0,0,53);
            });
            stamp(c,16,3,-13+26*s,52,.98+.63*a);
          }else{
            if(master)for(const d of [-1,1])stamp(c,20,23*d,1+6*sin(tau*f*d),27,d*.43+tau*f);
            for(const d of [-1,1])stamp(c,20+(d===1?1:0),d*(rich?13:11)*cos(tau*f),d*(6+17*sin(tau*f)),rich?38:47,d*.32+tau*f);
            if(rich)night(11,0,-4-7*s,master?38:40,-.12-tau*f);
          }
          sparks(0,0,(t-.42)*2);break;
        }
        case 'eclipse':{
          sky();
          if(master)night(7,-3,-12,57,-.09+.4*s);
          else stamp(c,17,-5,-13,51,-.25+1.5*s);
          if(rich)for(const d of [-1,1]){
            const flash=jump(t,d<0 ? .28:.46,d<0 ? .57:.8);
            night(9,d*13,26+4*flash,16+12*flash,.07*d);
            if(flash)light(c,d*13,26,23,'#ffc55b',flash*.4);
          }
          stamp(c,24,-6+11*s,12-(master?4:18)*s,33,-.1-.25*s);
          stamp(c,24,13-8*s,22-12*s,24,.13,-1);
          break;
        }
      }
    }
    // Base cards retain the tavern fields. The two upper ranks share a frame atlas.
    function draw(c,kind,family,color,t,broken=false,tier=1){
      const cell=fields[family];
      if(!ready()||cell==null||layers(kind,tier).some(img=>!img?.naturalWidth))return false;
      const w=c.canvas.width,h=c.canvas.height;
      c.save();
      try{
        c.clearRect(0,0,w,h);c.scale(w/84,h/120);
        c.lineJoin='round';c.lineCap='round';c.imageSmoothingQuality='high';
        if(tier>1){
          const x=[2,305,606,909,1211,1513][trims.indexOf(family)];
          c.beginPath();c.roundRect(0,0,84,120,6);c.clip();
          c.drawImage(sheet('rims'),x,tier===2?1:402,300,tier===2?398:460,0,0,84,120);
          c.beginPath();c.roundRect(5,5,74,110,3);c.clip();
        }else{
          c.beginPath();c.roundRect(1,1,82,118,6);c.fillStyle=color;c.fill();
          c.strokeStyle='#281711';c.lineWidth=2;c.stroke();
          c.beginPath();c.roundRect(4.5,4.5,75,111,3);c.clip();
          const sx=[28,394,716][cell%3],sy=[76,74,72,569,575,572][cell];
          // Bleed into the rim. Keep the stone ledge and its dark seam off red cards.
          c.drawImage(stage,sx,sy,cell===1?245:272,cell===1?360:cell===5?363:398,3,3,78,114);
          c.strokeStyle='#351d1a8c';c.lineWidth=2;c.stroke();
        }
        c.translate(42,60);
        if(t<=0||t>=1)t=0;
        const a=sin(t*PI);
        if(a)light(c,0,0,54,'#ffcd73',a*.23);
        // Allow room for the crest. The border never moves with the subject.
        at(c,0,tier===3?4:0,0,(tier===3 ? .935:1)+.022*a,()=>picture(c,kind,broken?0:t,tier));
        if(broken&&a)stroke(c,seq(24,u=>[sin(u*21)*6,-53+106*u*step(t,0,.45)]),'#22121c',5*a);
        return true;
      }finally{c.restore();}
    }
    return {draw,ready,layers};
  }
  return {create};
})();
