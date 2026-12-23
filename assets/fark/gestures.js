// Secondary actions use the same normalized cue time as the card and the
// settled die. No timers or random draws. Coordinates are in 48-unit dice.
const FarkGestures=(()=>{
  'use strict';
  const {PI,sin,cos}=Math;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const phase=(t,a,b)=>clamp((t-a)/(b-a));
  const hop=(t,a,b)=>{const p=phase(t,a,b);return 4*p*(1-p);};
  const gold='#ffcb5c',shine='#fff0b6',oak='#542917';
  function create({stamp,stroke,oval,at,seq,light,star,beat,ease,spring,flecks,toss,line,path,hash}){
    function shadow(c,x,y,w,f=1){
      c.save();c.globalAlpha*=clamp(f);
      oval(c,x+1,y,w,Math.min(5,w*.26),'#28130c66',null,-.08);
      oval(c,x+1,y-1,w*.67,Math.min(3,w*.16),'#28130c66',null,.06);
      c.restore();
    }
    function knock(c,x,y,t,span=18,col=shine){
      const k=beat(t);
      if(k<.01)return;
      for(const side of [-1,1])for(let i=0;i<2;i++){
        const ray=seq(7,u=>[x+side*(span+5*t+u*(10-i*3)),y-i*3-u*(2+i*6)]);
        stroke(c,ray,oak,4.5*k);stroke(c,ray,col,2.6*k);
      }
    }
    function cook(c,t){
      // The lid tips towards the side that is still touching the pot.
      const up=spring(clamp(t*5)),lift=hop(t,.13,.27)*4+hop(t,.27,.42)*7+
        hop(t,.42,.75)*19+hop(t,.75,.86)*4;
      const jolt=hop(t,.75,.83)*2;
      shadow(c,0,15,24,up);
      at(c,0,14+jolt,0,up,()=>{
        light(c,0,-8,31,'#f79522',.24*beat(t));
        stamp(c,32,0,-15,34);
        for(const side of [-1,1]){
          const p=phase(t,side<0?.15:.35,side<0?.84:.99);
          if(!p||p===1)continue;
          c.save();c.globalAlpha*=.85*beat(p)**.52;
          stamp(c,25,side*(10+12*p),-28-30*p,28*beat(p)**.6,side*.38*sin(7*p),side);
          c.restore();
        }
        stamp(c,33,lift*.27,-30-lift,19,lift*.021-.15*hop(t,.27,.42),1.13,.5,.89);
        if(t>.75)knock(c,0,-31,(t-.75)*6,13);
      });
    }
    function hand(c,t,card){
      const p=phase(t,.12,.64),lift=hop(t,.12,.64)*26+hop(t,.64,.81)*5;
      const dip=hop(t,.63,.78)*4,slide=1-ease(t*5);
      const x=-3-21*slide,y=(card?6:22)+dip+slide*5;
      // The card tosses a little die. On the table the real mesh is its catch.
      shadow(c,0,y+10,22,1-slide);
      stamp(c,34,x,y,card?32:26,-.09+.16*slide-.18*hop(t,.04,.25),1);
      if(card)stamp(c,19,x+6*p,y-13-lift,21,-.2+PI*2*p);
      knock(c,0,y-9,card?(t-.63)*4.4:(t-.18)*3.7,18);
    }
    function witness(c,t){
      // The eyelid is the actual clipping path, so the iris looks under it.
      const open=ease(t*4.6)*(1-.97*hop(t,.51,.62))*(1-ease((t-.86)*7));
      const y=6-7*beat(t);
      const edge=sign=>seq(20,f=>[-24+48*f,y+sign*open*12.5*sin(PI*f)+2*f]);
      const upper=edge(-1),lower=edge(1);
      c.save();path(c,upper.concat(lower.reverse()),'#f7d99b',oak,3);c.clip();
      const x=-10+19*ease((t-.18)*4)-9*ease((t-.59)*6);
      oval(c,x,y,11,12,'#406177','#352137');
      oval(c,x,y,6,9,'#19252f');oval(c,x-3,y-4,2.7,3,shine);
      c.restore();line(c,upper,'#402026',2.8);
      for(const i of [4,7,10,13,16]){
        const [a,b]=upper[i];
        stroke(c,seq(6,f=>[a+f*(i-10)*.65,b-6*f]),oak,3.5);
      }
      for(let i=0;i<4;i++){
        const f=phase(t,.13+i*.078,.82+.05*i);
        const x=-19+i*13,y=-16-(i%2?9:17)*beat(f);
        stamp(c,46,x,y,(i%2?11:17)*beat(f)**.55,f+3*i);
      }
    }
    function encore(c,t){
      // A shooting star hits the card, hesitates, then flies back up.
      const fall=phase(t,.03,.32),rise=ease(phase(t,.36,.92)),squash=hop(t,.29,.42);
      const x=-17*(1-fall)+11*rise,y=8-45*(1-fall*fall)-51*rise;
      const trail=seq(13,f=>[x+f*(rise?-6:-9),y+f*(rise?32:-19)]);
      stroke(c,trail,'#ffc459',7*beat(t));stroke(c,trail,shine,3*beat(t));
      for(const s of [-1,1])stamp(c,45,s*(11+14*rise),12-12*rise,15*beat(t)**.6,.1*s,s);
      flecks(c,0,8,(t-.31)*2.7,gold,5,8,29);
      light(c,x,y,22,'#ffc459',.35*beat(t));
      stamp(c,46,x,y,27-10*squash,t*4,1+.4*squash);
    }
    function apiary(c,t,card){
      const pot=card?29:17,y=card?6:13;
      const nod=hop(t,.48,.62);
      shadow(c,0,y+pot*.43,pot*.52);
      stamp(c,card?47:3,0,y+nod*2,pot*spring(clamp(4*t)),nod*.15-.1);
      const point=f=>[23*sin(7*f-3.5),-26+6*cos(12*f)+12*hop(f,.32,.63)];
      const [x,b]=point(t),flip=cos(7*t-3.5)>0?1:-1;
      for(let i=1;i<=5;i++){
        const k=t-i*.031;
        if(k>0)stroke(c,seq(6,f=>point(k-.015*f)),'#fff4ca',1.8);
      }
      const h=(card?19:15)*(.87+.11*sin(t*19));
      stamp(c,35,x,b,h,.12*sin(t*21),flip);
      oval(c,x-3*flip,b-h*.35,2,3+2*sin(81*t),'#ffefc6ba',null,.56*flip);
      const d=phase(t,.48,.9);
      stamp(c,2,x-3*flip,b+h*.39+19*d*d,10*beat(d)**.5);
    }
    function fuse(c,t){
      const point=u=>[17-34*u+7*sin(PI*u),16-46*u+7*sin(6*u)];
      const p=1-phase(t,.06,.95),wick=seq(35,f=>point(f*p)),cold=seq(6,f=>point(p+Math.min(.09,1-p)*f));
      line(c,wick,'#4b291a',7);line(c,wick,'#bf8b49',4.8);
      for(let j=1;j<33;j+=4/Math.max(.01,p)){
        const [x,y]=wick[Math.floor(j)];line(c,[[x-2.2,y+1],[x+2.1,y-1]],'#643514',1.6);
      }
      line(c,cold,'#322322',5);
      const [x,y]=point(p);
      light(c,x,y,21,'#ff6c16',.56+.15*sin(37*t));
      for(let i=0;i<7;i++){
        const u=(t*3.5+hash(i))%1,a=i*2.4;
        const pts=seq(6,f=>[x+(f+u*2)*6*cos(a),y+(f+u*2)*7*sin(a)-8*u]);
        stroke(c,pts,i%2?gold:shine,3*beat(u),i);
      }
      star(c,x,y,7+2*sin(32*t));
    }
    function offer(c,t){
      const drop=phase(t,.1,.46),burn=beat(phase(t,.29,.99))**.6;
      shadow(c,0,16,21);
      stamp(c,36,0,3,28*spring(clamp(5*t)));
      if(drop<1)stamp(c,19,1,-42+33*drop*drop,19*(1-drop**6),drop*2);
      light(c,0,-12,38,'#ff7821',burn*.46);
      for(let i=-1;i<=1;i++){
        const h=burn*(i?19:32)*(1+.16*sin(26*t+5*i));
        FarkInk.fire(c,i*7,-6,h,8,i*4+9,t*2.25);
      }
      flecks(c,0,-12,(t-.4)*2.05,gold,1,6,30);
    }
    function banner(c,t){
      const plant=phase(t,0,.25),p=hop(t,.25,.39);
      const tilt=.16*sin((t-.25)*21)*Math.exp(-6*Math.max(0,t-.25));
      const y=-10-38*(1-plant*plant)+3*p;
      shadow(c,-12,-9,9,plant);
      stamp(c,44,-12,y,41,tilt,.91+.09*sin(17*t),.1,.96);
      knock(c,-12,-10,(t-.25)*4,5);
    }
    function foundry(c,t,kind){
      const p=phase(t,.08,.37),hit=hop(t,.37,.54);
      if(kind==='iron'){
        stamp(c,38,0,10+2*hit,22*spring(clamp(6*t)));
        // Pivot around the grip. The right cheek meets the top of
        // the anvil on frame .37, then the handle kicks back.
        const angle=-.87+1.58*p*p-.52*hop(t,.37,.73);
        stamp(c,37,-17,1+2*hit,35,angle,1,.5,.9);
      }else if(kind==='lead'){
        const y=10-43*(1-p*p)-6*hop(t,.37,.54);
        shadow(c,0,14,17,p);
        stamp(c,41,0,y,31,.4*(1-p)+hit*.12,1,.5,.92);
        for(const s of [-1,1]){
          const u=phase(t,.37,.94);
          stamp(c,45,s*(8+14*ease(u)),13-5*beat(u),12*beat(u),s*.16,s);
        }
        knock(c,0,9,(t-.37)*3,12,'#d2b28a');
        return;
      }else{
        const run=ease(phase(t,.16,.63));
        stamp(c,40,-17+34*run,-11+12*hit,19,-.4-1.2*run);
        stroke(c,seq(10,f=>[15*run-25*f,-5+9*f]),gold,3*hit);
      }
      const y=kind==='iron'?-8:0;
      flecks(c,0,y,(t-.32)*1.85,gold,2,9,35);
      star(c,0,y,11*hit);
    }
    function ledger(c,t){
      const f=phase(t,.14,.74),row=Math.min(2,Math.floor(f*3)),u=f*3-row;
      const y=-18+row*4;
      stamp(c,43,0,-13,24*spring(clamp(4*t)),-.03);
      for(let i=0;i<=row;i++)line(c,[[2,-18+i*4],[2+12*(i===row?u:1),-17+i*4]],oak,1.5);
      stamp(c,14,2+12*u,y+u-6*hop(u,.7,1),25,.18*sin(t*30),1,.05,.94);
      if(t>.65)toss(c,-9,-19-hop(t,.65,1)*17,t,15*hop(t,.65,1));
    }
    function palm(c,t,info){
      const sides=info?.neighbors||[-1,1];
      const p=phase(t,.2,.81);
      for(const s of sides){
        const reach=info?.reach?.[s]??32;
        const k=ease(t*4),x=s*(6+reach*.37*beat(t));
        stamp(c,34,x,7-6*beat(t),17*k,-.35*s*beat(t),s*.89);
        if(p>0){
          const dx=s*(12+(reach-12)*p),y=-3-26*beat(p);
          toss(c,dx,y,p,16*clamp(8*p));
          star(c,dx,y-7,6*beat(p));
        }
      }
    }
    function grudge(c,t){
      const drop=phase(t,.09,.38),kick=hop(t,.38,.7);
      const escape=phase(t,.38,.91);
      stamp(c,10,5+13*escape,-11-20*kick+10*escape,26*spring(clamp(t*5)),.1+1.7*escape);
      stamp(c,37,-19,5,32,-1.17+1.89*drop*drop-.6*kick,1,.5,.89);
      knock(c,0,-9,(t-.38)*3,13,'#ffe1a6');
      flecks(c,0,-11,(t-.38)*2.1,'#fce3bb',6,6,24);
    }
    function tooth(c,t){
      const p=phase(t,.1,.92);
      if(!p||p===1)return;
      shadow(c,6*p,13,9,1-p);
      stamp(c,39,7*sin(p*PI),8-48*hop(p,0,.74)-10*hop(p,.74,1),23*clamp(p*8)*clamp(6*(1-p)),p*7);
      knock(c,5,10,(p-.74)*4,7);
    }
    function scales(c,t){
      // Score weight drops into one pan. Pans swing independently under gravity.
      const k=phase(t,.23,.47),a=.27-.62*k*k+.24*hop(t,.47,.71)-.08*hop(t,.71,.94);
      at(c,0,-14,0,spring(clamp(t*4)),()=>{
        line(c,[[0,-5],[0,21]],oak,5);line(c,[[0,-6],[0,20]],gold,2);
        const v=[18*cos(a),18*sin(a)];
        line(c,[[-v[0],-v[1]],v],oak,4.7);line(c,[[-v[0],-v[1]],v],gold,2);
        for(const s of [-1,1]){
          const x=s*v[0],y=s*v[1];
          if(s<0)stamp(c,41,x,y+10-39*(1-k*k),15,-.55*(1-k));
          stamp(c,22,x,y,23,.21*sin(15*t)*(1-t),1,.5,.05);
        }
        oval(c,0,0,3,3,shine,oak);
        if(t>.47)toss(c,17,-4-18*hop(t,.47,.94),t,15*beat((t-.47)*1.96));
      });
    }
    // The two material colours follow the actual match swap. No value or pips
    // are invented for the opponent, who may not have rolled this lane yet.
    function barter(c,t,info){
      const a=PI*ease(phase(t,.08,.8)),travel=sin(a);
      for(const s of [-1,1]){
        const y=21*s*cos(a),x=17*s*travel;
        const trail=seq(14,f=>[s*17*sin(a*f),s*21*cos(a*f)]);
        stroke(c,trail,s>0?'#ffd68b':'#85c69e',4*travel);
        at(c,x,y,.13*s+.6*travel,spring(clamp(t*5)),()=>{
          const [dark,mid,pale]=s>0?info?.outgoing||['#9b4b28','#dc9351','#f5bd64']:
            info?.incoming||['#36534a','#5e907a','#b6e9be'];
          path(c,[[-10,-6],[2,-10],[10,-5],[10,7],[-2,11],[-10,5]],mid,oak);
          path(c,[[-10,-6],[2,-10],[10,-5],[-2,-1]],pale,oak,1);
          path(c,[[-10,-6],[-2,-1],[-2,11],[-10,5]],dark,oak,1);
          path(c,[[-4,-4],[1,-7],[1,-5],[5,-5],[0,-2],[0,-4]],dark,null);
        });
      }
      knock(c,0,3,(t-.5)*3,18);
    }
    function whisk(c,t,kind){
      const f=phase(t,.1,.73),lift=hop(t,.1,.73),left=kind==='debt';
      const y=left?8:-7,x=left?0:-9;
      shadow(c,x,y+14,17,1-.3*lift);
      function bag(){stamp(c,42,x,y-4*lift,30*spring(clamp(t*4)),.15*sin(12*t),1+.11*hop(t,.66,.83));}
      if(!left)bag();
      if(left){
        for(let j=0;j<3;j++){
          const p=phase(t,.03+j*.09,.53+j*.09);
          if(p>0&&p<1)toss(c,(j-1)*19*(1-p),-29+32*p*p,p,16*clamp(6*p));
        }
        bag();knock(c,0,1,(t-.64)*4,14);
      }else if(f>0){
        const dx=x+34*f,dy=y-9-31*lift+16*f;
        const streak=seq(9,v=>{const u=Math.max(0,f-.18*v);return [x+34*u,y-9-31*hop(u,0,1)+16*u];});
        stroke(c,streak,gold,3.5);
        toss(c,dx,dy,f,21*clamp(7*f));star(c,dx+5,dy-6,8*lift);
        knock(c,dx,dy,(t-.73)*4,6);
      }
    }
    function ward(c,t){
      const p=phase(t,.08,.4),impact=hop(t,.4,.59),f=hop(t,.4,.86);
      shadow(c,0,12,16);
      stamp(c,9,0,-13-4*impact,39*spring(clamp(4*t)),.17-.39*impact);
      const x=31-21*p+25*f,y=-39+23*p-29*f;
      if(t<.86)stamp(c,16,x,y,28*clamp(t*8)*clamp((.86-t)*5),-2.35+f*3);
      flecks(c,6,-15,(t-.4)*2.2,gold,14,6,26);
      star(c,6,-15,12*impact);
    }
    const acts={steam:cook,steady:hand,scroll:witness,orbit:encore,honeycomb:apiary,
      fuse,sacrifice:offer,pennant:banner,ledger,scales,skull:grudge,shield:ward};
    function paint(c,kind,t,card,info){
      if(kind==='sacrifice'&&!card)return false;
      if(kind==='palm')palm(c,t,info);
      else if(kind==='swap')barter(c,t,info);
      else if(kind==='purse'||kind==='debt')whisk(c,t,kind);
      else if(kind==='iron'||kind==='flint'||kind==='lead')foundry(c,t,kind);
      else if(Object.hasOwn(acts,kind))acts[kind](c,t,card);
      else return false;
      return true;
    }
    return {paint,tooth};
  }
  return {create};
})();
