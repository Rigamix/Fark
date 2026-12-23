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
  function create({stamp,stroke,oval,at,seq,light,star,flecks,line,path}){
    function picture(c,k,t){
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
          // Draw the ironwork at print resolution. The lid can lift clear
          // of the rim, revealing the soup beneath it.
          at(c,0,2*kick,.025*a*sin(31*t),1,()=>{
            const iron='#533533',coal='#38262b',copper='#c57632';
            for(const d of [-1,1]){
              oval(c,21*d,8,6,6.6,iron,ink,d*.4);
              oval(c,22*d,8,2.6,3.35,'#b6552a',ink,d*.4);
              path(c,[[12*d,24],[17*d,24],[19*d,32],[15*d,32]],coal,ink,1.1);
            }
            c.beginPath();c.moveTo(-16,-6);
            c.bezierCurveTo(-16,2,-26,9,-20,21);
            c.bezierCurveTo(-15,33,13,34,20,22);
            c.bezierCurveTo(26,11,16,3,16,-6);
            c.closePath();c.fillStyle=iron;c.fill();c.lineWidth=1.35;c.strokeStyle=ink;c.stroke();
            c.save();c.clip();
            c.beginPath();c.moveTo(-15,-1);
            c.bezierCurveTo(-29,25,5,30,23,17);
            c.lineTo(22,34);c.lineTo(-23,34);c.lineTo(-23,-2);c.fillStyle=coal;c.fill();
            path(c,[[13,0],[16,1],[20,9],[21,15],[19,18],[18,12]],'#ac6033',null);
            line(c,[[-11,26],[-6,28],[2,29],[8,28]],'#ad532b',.85);
            for(let i=-1;i<=1;i++){
              const x=i*8,y=9-i*i;
              path(c,[[x-2.5,y+6],[x-.25,y],[x+2.55,y+6.2]],'#e6a144','#3a2426',.75);
              line(c,[[x-1.8,y+5],[x-.25,y+.8]],'#ffcd73',.55);
            }
            c.restore();
            oval(c,0,-5,19,5.4,'#80503b',ink);
            oval(c,0,-6.5,19,5.15,coal,ink);
            oval(c,0,-5.5,15.8,3.15,copper);
            oval(c,6,-5,5,1,'#f9b548');
            at(c,lift*.14,-6.6-lift,.018*lift,1,()=>{
              oval(c,0,-1,18.8,5.3,iron,ink);
              oval(c,0,-3.4,16.8,6.3,coal,ink);
              oval(c,0,-5,14.5,4.9,'#68423a');
              line(c,[[9,-8],[13,-6.6],[15,-4.8]],'#d58c41',1.4);
              oval(c,0,-8.6,4.6,1.6,coal);
              oval(c,0,-11.5,3.8,3.2,copper,ink);
              oval(c,1,-12.7,1.7,.88,gold,null,.16);
            });
          });
          sparks(0,-9,(t-.7)*4);break;
        }
        case 'steady':{
          const h=jump(t,.12,.62),b=jump(t,.62,.82);
          const dip=4*jump(t,0,.16)+6*jump(t,.62,.77);
          const x=-3-4*a*sin(t*tau),y=15+dip-6*jump(t,.12,.28);
          for(const d of [-1,1])star(c,d*21,-26-5*d,4-2*s);
          star(c,3,40,4+2*s);
          stamp(c,34,x,y,39,-.09+.17*s*sin(12*t));
          oval(c,x+2,y-6,11-7*h,2.6,'#592a1a70');
          stamp(c,19,x+3+5*a,y-19-27*h-6*b,27,-.11+tau*step(t,.12,.62));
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
          stroke(c,trail,'#f79631',8);stroke(c,trail,cream,4);
          light(c,x,y,31,'#ffc148',.3+.37*s);
          stamp(c,falling?6:46,x,y,36-8*squash,(falling ? .45:-.15)+tau*r,1+.2*squash);
          sparks(0,14,(t-hit)*2.9);break;
        }
        case 'scroll':{
          sky();
          const open=1-.99*jump(t,.43,.57)-.91*jump(t,.8,.9);
          const x=-12*step(t,.04,.23)+25*step(t,.28,.57)-13*step(t,.63,.85);
          stamp(c,46,0,-27,17+5*s,tau*r);
          const edge=d=>seq(26,u=>[-29+58*u,6+d*open*16*sin(PI*u)]);
          const upper=edge(-1);
          c.save();path(c,upper.concat(edge(1).reverse()),cream,ink,3);c.clip();
          oval(c,x,6,13,16,'#5388a1',ink);
          oval(c,x,6,7,11,'#201924');oval(c,x-4,0,3,4,cream);c.restore();
          line(c,upper,ink,3);
          for(let i=4;i<=22;i+=3){
            const [u,v]=upper[i];line(c,[[u,v],[u+(i-13)*.48,v-7]],ink,2.2);
          }
          for(let j=-1;j<=1;j++)star(c,j*12,31-3*Math.abs(j),4+j+2*s);
          break;
        }
        case 'honeycomb':case 'honey':{
          const bee=k==='honeycomb',dip=jump(t,.22,.62);
          light(c,0,5,37,'#ffc928',.21+.24*s);
          if(bee){
            const p=tau*r,x=11*cos(p)-11*sin(p),y=-24+21*dip-6*sin(p);
            stamp(c,35,x,y,22+2*a*sin(30*t),.24*a*sin(17*t),-1);
            stamp(c,2,x,y+12+12*step(t,.55,.91),11*jump(t,.5,.94));
          }else{
            stamp(c,3,0,-21,30,-.13);
            stamp(c,19,0,5+4*s,33,.17+.4*s);
          }
          shade(0,35,22);
          if(bee)stamp(c,47,0,13+3*dip,45,-.06+.13*dip);
          else{
            c.save();c.globalAlpha*=.48+.32*s;stamp(c,2,0,10,52+7*s,.08+.18*s);c.restore();
            shine(14,9,s);
          }
          break;
        }
        case 'pennant':{
          const hit=jump(t,.43,.6),y=34-20*jump(t,.08,.44)+3*hit;
          shade(-17,34,13);stamp(c,44,-18,y,65,.025+.12*a*sin(11*t),.76+.1*a*sin(20*t),.08,.97);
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
          stamp(c,42,-2,12+4*jump(t,.65,.8),47,-.08+s*.13,1+.08*s);
          shine(15,-18,h);break;
        }
        case 'fuse':case 'blast':case 'sacrifice':{
          const offering=k==='sacrifice',wick=k==='fuse',h=jump(t,.32,.8),bang=jump(t,.46,.69);
          shade(1,34,22);
          if(offering){
            stamp(c,19,0,-19+26*h,25*(1-h),r*tau);
            stamp(c,36,0,16,31,-.02);
            for(let j=-1;j<=1;j++)fire(j*9,5,h*(j?22:35),j);
          }else if(wick){
            stamp(c,13,1,20,34,-.1);
            const cord=u=>[6-24*u+11*sin(u*7),6-38*u];
            const w=1-.96*(step(t,0,.62)-step(t,.7,1));
            const pts=seq(31,f=>cord(w*f));line(c,pts,ink,8);line(c,pts,'#cc9153',5);
            for(let j=1;j<30;j+=3){const [x,y]=pts[j];line(c,[[x-2,y],[x+2,y-2]],ink,1.45);}
            const [x,y]=cord(w);fire(x,y,11+4*a*sin(t*24),1);shine(x,y,.8);
          }else{
            stamp(c,13,0,3-9*h,56*(1-.56*bang),.08+.19*sin(38*t)*a);
            shine(8,-24,.86-.8*bang);
            for(let i=0;i<6;i++)stamp(c,24,19*bang*cos(i),19*bang*sin(i),27*bang,i);
          }
          const t0=wick ? .61:.47;shine(0,0,jump(t,t0,t0+.19));sparks(0,0,(t-t0)*3);break;
        }
        case 'sprout':case 'bloom':{
          const flower=k==='bloom',tip=-14-9*s;
          shade(0,33,19);
          const stem=seq(19,u=>[6*sin(u*5+.8*s),32+(tip-32)*u]);
          line(c,stem,ink,5);line(c,stem,'#77913f',2);
          for(const d of [-1,1]){
            const [x,y]=stem[d<0?6:10];
            stamp(c,0,x,y,flower?23:27,.09*d+.38*s,d,.05,.93);
          }
          if(flower)stamp(c,1,-5,tip,41+9*s,.18+.62*s);
          else stamp(c,0,-5,tip+7,34,.08-.38*s,1,.06,.94);
          for(let i=0;i<3;i++)stamp(c,2,11+7*i,-34+9*i+24*jump(t,i*.12,.7+i*.1),10-2*i,.29);
          sparks(-4,-14,(t-.33)*1.7);break;
        }
        case 'change':{
          const pour=step(t,.12,.36)-step(t,.6,.9);
          stamp(c,23,-9,-16-6*pour,36,.3+1.76*pour);
          const h=jump(t,.28,.69);
          if(h)stroke(c,seq(10,u=>[7+6*sin(u*2),-16+33*u*h]),'#d6ef67',5*h);
          shade(4,34,17);
          stamp(c,19,6,16-7*snap,34,-.12+tau*step(t,.4,.86));
          shine(6,10,snap);break;
        }
        case 'coin':case 'fool':{
          const fool=k==='fool',y=-20*s;
          shade(0,33,23-9*s);
          if(fool){
            stamp(c,7,0,17+6*s,33,-.12);
            for(const d of [-1,1])at(c,10*d*s,y,0,1,()=>{
              const seam=[[-3,-25],[4,-11],[-4,-6],[3,1],[-3,10],[3,25]];
              path(c,[...seam,[d*32,27],[d*32,-28]],null,null);c.clip();
              stamp(c,8,0,-2,42,-.27);
              if(s>.01)line(c,seam,ink,2*s);
            });
          }else{
            for(const d of [-1,1])stamp(c,8,d*(13+6*s),15-21*s+9*d,34,.3*d);
            stamp(c,8,0,-9+y,45,.24+.23*a,.11+.89*Math.abs(cos(r*PI*4)));
          }
          shine(-16,-17,s);sparks(0,-11,(t-.37)*2);break;
        }
        case 'riposte':case 'reclaim':{
          const twin=k==='reclaim',hit=jump(t,.11,.66);
          if(!twin)stamp(c,9,-5,10+5*snap,48,-.19);
          for(const d of twin?[-1,1]:[1])
            stamp(c,16,19*d,30,67,d*(-.7+.38*s+.62*a*sin(r*tau)),1,.5,.88);
          shine(1,-7,hit);sparks(0,-6,(t-.41)*2);break;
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
            for(const d of [-1,1])stamp(c,20+(d===1?1:0),d*11*cos(tau*f),d*(6+19*sin(tau*f)),47,d*.32+tau*f);
          }
          sparks(0,0,(t-.42)*2);break;
        }
        case 'eclipse':{
          sky();stamp(c,17,-5,-13,45,-.25+1.5*s);
          stamp(c,24,-6+11*s,12-18*s,33,-.1-.25*s);
          stamp(c,24,13-8*s,22-12*s,24,.13,-1);
          break;
        }
      }
    }
    // Crop the colour fields clear of their decorative edges. All six
    // families use the same plain rim, keyed to the game palette.
    function draw(c,kind,family,color,t,broken=false){
      const cell=fields[family];
      if(!ready()||cell==null)return false;
      const w=c.canvas.width,h=c.canvas.height;
      c.save();
      try{
        c.clearRect(0,0,w,h);c.scale(w/84,h/120);
        c.lineJoin='round';c.lineCap='round';c.imageSmoothingQuality='high';
        c.beginPath();c.roundRect(1,1,82,118,6);c.fillStyle=color;c.fill();
        c.strokeStyle='#281711';c.lineWidth=2;c.stroke();
        c.beginPath();c.roundRect(4.5,4.5,75,111,3);c.clip();
        const sx=[28,394,716][cell%3],sy=[76,74,72,569,575,572][cell];
        // Bleed into the rim. Keep the stone ledge and its dark seam off red cards.
        c.drawImage(stage,sx,sy,cell===1?245:272,cell===1?360:cell===5?363:398,3,3,78,114);
        c.strokeStyle='#351d1a8c';c.lineWidth=2;c.stroke();
        c.translate(42,60);
        if(t<=0||t>=1)t=0;
        const a=sin(t*PI);
        if(a)light(c,0,0,54,'#ffcd73',a*.23);
        at(c,0,0,0,1+.036*a,()=>picture(c,kind,broken?0:t));
        if(broken&&a)stroke(c,seq(24,u=>[sin(u*21)*6,-53+106*u*step(t,0,.45)]),'#22121c',5*a);
        return true;
      }finally{c.restore();}
    }
    return {draw,ready};
  }
  return {create};
})();
