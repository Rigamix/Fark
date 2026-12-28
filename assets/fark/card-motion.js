// A card has its own moving print. This is its footprint on the table.
// Use the host of the chosen die, never the index of the next free die.
// Geometry is in units of a 390-wide board, independent of DPR.
const FarkCardMotion=(()=>{
  'use strict';
  const {PI,sin,cos}=Math,cl=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
  const phase=(t,a,b)=>cl((t-a)/(b-a)),smooth=t=>t*t*(3-2*t),step=(t,a,b)=>smooth(phase(t,a,b));
  const bell=(t,a,b)=>{const f=phase(t,a,b);return 4*f*(1-f);};
  const ink='#411e16',ivory='#fff2bf',gold='#ffbf49',teal='#abefc8',ice='#bee0fc';
  const times=Object.freeze({
    steady_hand:860,transmute:518,counterfeit:692,newtons_cradle:693,magnet:840,lucky_dip:959,
    juggler:920,domino:760,sleight:824,powder_keg:950,encore:920,sacrifice:775,
    divine_grace:1020,grogs_flask:980,dead_mans_wager:510,tar_pit:612,plant_sleight:595,fools_gold_f:917,last_chance:880,
    short_fuse:720,vanguard_f:733,cultivate:860,slow_cook:770,
    honeytrap:713,preserve:748,stargazer:709,ill_omen:754,
    second_sunrise:969,royal_ransom:1080,royal_heist:779,
    frozen_die:745,alchemists_chisel:802,gamblers_eye:620,loan:742,the_pyre:820,
    double_down:450,falling_star:770,double_or_nothing:570,tamper:700
  });
  // Lateral motion is deliberately a fraction of a die. An edge lane
  // can never be pulled across a neighbour or leave its own slot.
  function lift(id,i,n,dir,sign){
    const center=i-(n-1)*.5;
    switch(id){
      case 'steady_hand':return {x:(dir||0)*.24,y:.71,z:-.1};
      case 'newtons_cradle':return {x:dir*.32,y:.11,z:.08*sign};
      case 'domino':return {x:.17,y:.3,z:-.14};
      case 'magnet':return {x:Math.sign(dir)*.21,y:.5,z:-.22};
      case 'juggler':return {x:.12*center,y:.6+.47*(i%2),z:-.28};
      case 'lucky_dip':return {x:-.3*center,y:i?.22:.76,z:-.12};
      case 'sleight':return {x:sign*.21,y:.59,z:.26};
      case 'powder_keg':return {x:.105*center,y:1.13-.24*Math.abs(center),z:sign*.14};
      case 'encore':return {x:-.095*center,y:.48,z:-sign*.34};
      case 'grogs_flask':return {x:sign*.15,y:.35,z:-.1};
      case 'last_chance':return {x:0,y:1.04,z:0};
      case 'fools_gold_f':return {x:.06*center,y:.31,z:-.11};
      case 'divine_grace':return {x:0,y:.89,z:-.18};
    }
  }
  function create({stamp,stroke,oval,at,seq,light,beat,ease,flecks,toss,line,path,hash,box,surface,tradeDie,paletteFor,prints}){
    const launches=new WeakMap();
    function launch(chip){
      const a=launches.get(chip);
      if(!a)return;
      launches.delete(chip);
      const elapsed=_cues.now()-a.start;
      if(elapsed>=0&&elapsed<350&&a.valid())return a;
    }
    function stage(actor,id,dice,opts,root,start){
      const life=opts.signature?760:id==='last_chance'&&opts.stay?335:times[id];
      if(!life)return null;
      const sign=actor==='o'?-1:1;
      const seats=dice.map(d=>{
        const el=d?.el||d,b=el&&box(el,root);
        if(!b?.w)return null;
        const body=window.D3X?._byChip?.(el);
        const s=id==='counterfeit'?surface(body,b,el,root):null;
        return {el,b,lane:d.lane,mat:d.mat,val:d.val,s};
      }).filter(Boolean);
      const target=opts.target&&box(opts.target,root);
      if(!seats.length&&!target)return null;
      if((id==='transmute'||id==='counterfeit'||id==='lucky_dip'||id==='alchemists_chisel')&&seats.length!==2)return null;
      const mean=seats.reduce((s,p)=>s+p.b.x,0)/Math.max(seats.length,1);
      const focus=seats.find(a=>a.el===opts.focus?.el);
      const table=_tableValid(),scope=_activeTurn(G),ticket=scope?.roll;
      const valid=()=>table()&&scope?.roll===ticket;
      if(!opts.stay)seats.forEach((p,i)=>{
        const direction=id==='magnet'?(focus?.b.x??mean)-p.b.x:opts.dir;
        const impulse=lift(id,i,seats.length,direction,sign);
        if(impulse){
          p.impulse={...impulse,start,valid,id};
          launches.set(p.el,p.impulse);
        }
      });
      const card=opts.card||_liveCard(actor,id==='plant_sleight'?'sleight':id);
      const source=opts.origin||(card&&box(card,root));
      const next=opts.next?.el&&box(opts.next.el,root);
      const scene={actor,id,sign,source,next,target,life,seats,start,opts,mean,focus,
        valid:()=>opts.committed||!ticket||scope.roll===ticket};
      if(id==='royal_heist'){
        // The old print left with the rival's rebuilt row. Show it once,
        // in flight, and hand visibility back even if interrupted midair.
        if(!source||!target||!opts.art?.naturalWidth||!opts.target?.isConnected)return null;
        source.w=opts.width||source.w;
        target.w=opts.target.offsetWidth/root.clientWidth;
        const card=opts.target;
        const prev=card.style.opacity;
        scene.valid=()=>card.isConnected&&(!ticket||scope.roll===ticket)&&!card.matches('.focus,.spent,.fcv-drag');
        scene.begin=()=>{card.style.opacity='0';};
        scene.finish=()=>{card.style.opacity=prev;scene.finish=null;};
      }
      return scene;
    }
    function xy(b,H){
      if(!b)return;
      return {x:b.x*390,y:b.y*H,w:b.w*390,h:b.h*H};
    }
    // Sample only the dice involved. The shadow, dust and fallen objects
    // belong to the wood, even as the mesh spins on top of them.
    function place(p,root,H,now,track){
      const start=xy(p.b,H),el=p.el;
      const m=el?.isConnected&&window.D3X?._byChip?.(el);
      const live=el?.isConnected&&(!m||m.obj?.visible);
      const b=live&&(track?box(el,root):p.b),pos=xy(b,H)||start;
      const a=p.impulse,rolling=!!(m?.roll||(!m&&el?._d3?.phase==='roll'));
      let strike=-1,wood=start;
      if(a?.contact&&m){
        strike=now-a.touchdown;
        if(strike<285){
          if(!a.wood||a.wood.H!==H){
            const sys=window.D3X,r=root.getBoundingClientRect();
            const q=sys._mistPoint(sys._rowMid(sys._rowKey(m)),sys._homeOf(m).y,m.w0*sys.MSCALE,a.contact);
            if(q)a.wood={x:390*(q.x-r.left)/r.width,y:H*(q.y-r.top)/r.height,H};
          }
          wood=a.wood||start;
        }
      }else if(!m&&a){
        strike=now-a.start-290;
        if(!rolling)wood=pos;
      }
      return {...pos,b,el,m,start,wood,live,rolling,strike,mat:p.mat,val:p.val,s:p.s,lane:p.lane};
    }
    function local(c,p,root,draw){
      if(!p.live||!p.b||p.rolling)return;
      const s=surface(p.m,p.b,p.el,root);
      if(!s?.hull?.length)return;
      at(c,p.x,p.y,0,p.w/48,()=>draw(s));
    }
    function fade(c,opacity,draw){
      if(opacity<=.001)return;
      c.save();c.globalAlpha*=cl(opacity);draw();c.restore();
    }
    function shadow(c,x,y,w,h=4,f=1){
      c.save();c.translate(x,y);c.scale(w,h);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'#1e0c09a8');g.addColorStop(.56,'#1e0c0970');g.addColorStop(1,'#1e0c0900');
      c.globalAlpha*=cl(f);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    }
    function splash(c,x,y,f,col,seed,n=6,speed=1){
      if(f<0||f>1)return;
      for(let j=0;j<n;j++){
        const side=j%2?1:-1,k=j+seed,v=hash(k+22),t=phase(f,v*.16,.72+v*.28);
        const r=(2+v*2.8)*beat(t)**.65;
        const dx=side*(5+speed*(14+hash(k)*17)*ease(t));
        const h=(15+24*v)*speed*bell(t,0,.74)+5*bell(t,.74,1);
        const u=x+dx,z=y+11*cos(k*.9)*t;
        if(r<.1)continue;
        shadow(c,u,z,r*1.8,1.6,cl(r)*.85);
        oval(c,u,z-h,r*.72,r,col,ink,side*(.37+1.46*t));
        oval(c,u-.23*r,z-h-r*.5,r*.45,r*.24,ivory,null,.31);
      }
    }
    function scratch(c,x,y,dx,dy,w,col,seed=0,bow=0){
      if(w<.05)return;
      FarkInk.slash(c,x,y,dx,dy,w,col,seed,bow);
    }
    function rays(c,x,y,f,col=gold,reach=12){
      if(f<=0||f>=1)return;
      for(let j=0;j<5;j++){
        const a=-PI+.23+j*.68,k=reach*(.93+.31*sin(j*4))*beat(f);
        const u=x+(3+f*reach)*cos(a),v=y+(4+f*reach)*sin(a);
        scratch(c,u,v,k*cos(a),k*sin(a),4.4*beat(f),ink,j);
        scratch(c,u,v,k*cos(a),k*sin(a),2.4*beat(f),col,j);
      }
    }
    function flash(c,x,y,f,col=gold,size=11){
      if(f<=0||f>=1)return;
      const a=beat(f);
      FarkInk.glint(c,x,y,size*a*1.25,.35*f,108,ink);
      FarkInk.glint(c,x,y,size*a,.35*f,108,col);
      FarkInk.glint(c,x,y,.65*size*a,.35*f,108,ivory);
    }
    function rim(c,p,root,f,col){
      if(f<=0||f>=1)return;
      local(c,p,root,s=>{
        const hull=s.hull,w=beat(f),count=hull.length;
        let start=0;for(let i=1;i<count;i++)if(hull[i][1]>hull[start][1])start=i;
        for(const dir of [-1,1]){
          const edge=[];
          for(let j=0;j<=17;j++){
            const k=(start+dir*Math.round(j/17*count*.51*ease(f))+count)%count;
            edge.push(hull[k].map(v=>v*(1.025+.12*f)));
          }
          stroke(c,edge,'#35180f',4*w,dir+7);
          stroke(c,edge,col,2.3*w,dir+7);
        }
      });
    }
    function land(c,p,col,seed){
      const f=p.strike/285;
      if(f<0||f>=1||!p.live)return;
      const {x,y}=p.wood;
      for(const side of [-1,1]){
        const k=side*(13+ease(f)*10);
        const b=y+12+3*sin(seed);
        scratch(c,x+k,b,side*16,-11,4*beat(f),'#461d0e',50+seed,1);
        scratch(c,x+k,b-1,side*15,-12,2.7*beat(f),col,50+seed,1);
        scratch(c,x+k,b+2,side*10,1,1.9*beat(f),ivory,seed,1);
      }
    }
    function dust(c,x,y,t,seed=1){
      if(t<=0||t>=1)return;
      const k=beat(t);
      for(const side of [-1,1])fade(c,k*.77,()=>{
        stamp(c,45,x+side*(12+16*ease(t)),y-7*t,(12+4*hash(seed))*Math.sqrt(k),-.23*side,side);
      });
    }
    function pathPoint(a,b,t,h){
      return [mix(a.x,b.x,t),mix(a.y,b.y,t)-4*t*(1-t)*h];
    }
    // Draw only the travelling part of a brush stroke. The trail tapers
    // away rather than leaving a ruler-straight line across other lanes.
    function trail(c,a,b,t,h,col,w=4){
      if(t<=0||t>=1)return;
      const pts=seq(14,u=>pathPoint(a,b,cl(t-u*.29),h));
      stroke(c,pts,ink,(w+1.7)*beat(t),18);stroke(c,pts,col,w*beat(t),18);
    }
    function hand(c,p,t,sign){
      // The heel of the palm enters at the edge of this lane. The real
      // die lifts clear of the fingers and bounces beyond the empty hand.
      const f=phase(t,0,.5),u=bell(t,0,.5),k=step(f,0,.3)*(1-step(f,.57,1));
      if(!k)return;
      const side=p.start.x<195?1:-1;
      const x=p.start.x-side*(19-16*k),y=p.start.y+sign*(19-9*bell(f,.17,.61)+10*f);
      shadow(c,x,y+14,26*k,5,k);
      fade(c,k,()=>{
        stamp(c,34,x,y,29+5*u,-side*(.25-.68*f)*sign,side);
        rays(c,p.start.x,p.start.y+6,phase(f,.07,.73),ivory,11);
      });
    }
    function plate(p){
      const {x,y,w,h}=p.start,k=w/48;
      const {o,axes}=p.s||{o:[0,-6],axes:[.79,0,0,.71]};
      // A stamp is symmetric over half a turn. Avoid spinning it the
      // long way (or turning it edge-on) on a different facing.
      const a=Math.atan2(axes[1],axes[0]);
      const sign=Math.abs(a)>PI*.5?-1:1;
      return {x:x+k*o[0],y:y+k*o[1],axes:axes.map(v=>v*k*sign)};
    }
    function copyFace(c,p,q,t,root){
      const move=step(t,.067,.47),flight=sin(PI*move);
      const a=plate(p),b=plate(q),arch=Math.min(75,Math.abs(a.x-b.x)*.34+18);
      const [x,y]=pathPoint(a,b,move,arch);
      const pal=paletteFor(p.mat),k=step(t,0,.079)*(1-step(t,.47,.59));
      if(k){
        shadow(c,x,y+22+arch*4*move*(1-move),24,6,k*.83*flight);
        trail(c,a,b,move,arch,pal[2],5.6);
        const turn=a.axes[0]*b.axes[0]+a.axes[1]*b.axes[1]<0?-1:1;
        const plane=a.axes.map((v,i)=>mix(v,turn*b.axes[i],move));
        fade(c,k,()=>at(c,x,y,flight*.18*(b.x>a.x?1:-1),1+.18*flight,()=>{
          c.transform(...plane,0,0);
          // An inked tracing, with a wash of the borrowed material and
          // light coming through the middle. Copy the pips, not a brand.
          const contour=seq(43,u=>{
            const z=2*PI*u+.02;
            return [21.5*Math.sign(cos(z))*Math.abs(cos(z))**.29,21.5*Math.sign(sin(z))*Math.abs(sin(z))**.29];
          });
          fade(c,.84,()=>path(c,contour,p.mat==='bone'?'#e6c497':pal[1],ink,2.4));
          stroke(c,contour.slice(18,35),pal[2],3.1);
          const pip=window.D3X?.PIP;
          for(const [i,j] of pip?.LAY[p.val]||[]){
            const u=(pip.GRID[i]-.5)*42.8,v=(pip.GRID[j]-.5)*42.8;
            oval(c,u,v,3.4,3.45,/^(bone|amber|silver|lucky|brass)$/.test(p.mat)?ink:ivory);
          }
          flash(c,12,-15,phase(t,.07,.38),ivory,8);
        }));
      }
      splash(c,b.x,b.y+10,phase(t,.45,.99),pal[1],15,6,.75);
      rim(c,q,root,phase(t,.46,.94),pal[2]);
    }
    function collision(c,ps,t,root){
      // The contact point and donor are sampled at impact, not calculated
      // from the lane indices. Only the recipient wears the new ink.
      const [p,q]=ps,a=p.start,b=q.start,dir=Math.sign(b.x-a.x);
      const x=(a.x+dir*a.w*.46+b.x-dir*b.w*.46)/2,y=(a.y+b.y)*.5;
      light(c,x,y,31,'#99dfaf',.21*bell(t,0,.48));
      flash(c,x,y,phase(t,0,.42),teal,21);
      splash(c,x,y+12,phase(t,0,.94),'#5abe90',13,7,1.16);
      local(c,q,root,s=>{
        const j=phase(t,.02,.64);
        if(j>0&&j<1){
          c.save();path(c,s.hull,null,null);c.clip();
          const u=dir*(j*71-36);
          scratch(c,u-6*dir,-28,12*dir,60,16*beat(j),'#aaffd6a8',14,-4);
          scratch(c,u-3*dir,-30,11*dir,60,3*beat(j),ivory,19,-3);
          c.restore();
        }
        for(const [u,v] of s.pips)flash(c,u-2,v-1,phase(t,.19,.88),teal,5);
      });
      rim(c,q,root,phase(t,.08,.88),teal);
    }
    function relay(c,p,next,t,scene){
      const {id,opts}=scene,dir=opts.dir||1,ms=t*scene.life;
      const a=p.start,k=phase(ms,0,opts.interval||100);
      const knock=cl(ms/280);
      if(id==='domino'){
        // One little ivory tile falls *toward* the next scoring lane.
        // With no continuation it falls flat where the chain ended.
        const h=next?Math.min(39,(next.x-a.x)*.55):22;
        const x=a.x+(next?h*.36:1),y=a.y+19;
        const turn=step(k,0,1),v=bell(ms,0,405);
        shadow(c,x+turn*h*.44,y+2,15*v,4,v);
        fade(c,v,()=>{
          at(c,x,y,.13+turn*1.33,1,()=>{
            path(c,[[-8,1],[-8,-h+3],[-6,-h],[6,-h],[9,-h+3],[9,1]],'#a96735',ink,1.6);
            path(c,[[-8,0],[-8,-h+2],[-6,-h],[5,-h],[6,-h+2],[6,0]],'#f6dfb0',ink,1.3);
            stroke(c,[[-8,-h/2],[6,-h/2]],ink,1);
            for(const j of [-1,1])oval(c,j*3-1,-h*.73+2*j,1.7,1.7,ink);
            oval(c,-1,-h*.26,2,2,ink);
          });
        });
        if(next)rays(c,x+h,y-3,phase(ms,opts.interval-20,opts.interval+145),ivory,8);
      }else{
        // Two short streaks pass the impulse in the chosen direction.
        // They never extend into a held seat or jump across an empty one.
        const b=next||{x:a.x+dir*28,y:a.y};
        const edge=a.x+dir*a.w*.23;
        for(let j=0;j<2;j++){
          const z=bell(ms,0,240)*(.86-j*.25);
          const y=a.y+16+j*6;
          scratch(c,edge,y,(b.x-edge)*.8*k,(b.y-a.y)*.65*k,6*z,'#763c1d',11+j,3);
          scratch(c,edge,y-1,(b.x-edge)*.8*k,(b.y-a.y)*.65*k,3.3*z,ivory,11+j,3);
        }
        rays(c,a.x-dir*12,a.y+8,knock,gold,10);
        dust(c,a.x,a.y+13,phase(ms,0,389),p.lane);
      }
    }
    function magnet(c,ps,t,scene){
      const k=step(t,0,.13)*(1-step(t,.33,.61));
      if(!k)return;
      const x=Math.max(28,Math.min(362,(scene.focus?.b.x??scene.mean)*390)),y=Math.min(...ps.map(p=>p.start.y))-61-21*bell(t,.02,.54);
      fade(c,k,()=>{
        for(const [i,p] of ps.entries()){
          const a=p.start,dir=Math.sign(x-a.x)||1;
          // Filings lift from either side of the matching face. A
          // non-matching die between them should never seem to roll.
          for(let j=0;j<6;j++){
            const f=phase(t,.018*j,.31+.029*j),v=beat(f);
            if(v<.02)continue;
            const side=j%2?-1:1;
            const u=mix(a.x+17*side+v*dir*6,x+side*12,f*f),dy=mix(a.y-6,y+10,f)+j*1.1-7*v;
            scratch(c,u,dy,dir*3,-7,3*v,ink,i+j);
            scratch(c,u,dy-.7,dir*3,-7,1.4*v,'#b7d0d1',i+j);
          }
        }
        at(c,x,y,.14*sin(15*t),.86*k,()=>{
          const loop=[[-14,10],...seq(25,u=>[-14*cos(PI*u),-4-14*sin(PI*u)]),[14,10]];
          line(c,loop,ink,15);
          line(c,loop,'#8d281e',11.5);
          line(c,loop.map(([u,v])=>[u-.4,v-1.4]),'#d3532e',8.3);
          stroke(c,loop.slice(1,16).map(([u,v])=>[u-1,v-3]),'#fca76b',3.1,10);
          for(const j of [-1,1]){
            const a=j*14;
            path(c,[[a-6,6],[a+6,6],[a+6,17],[a-6,17]],'#b2bab5',ink,1.8);
            scratch(c,a-4,8,1,8,2.3,ivory,20);
            flash(c,a,18,phase(t,.08,.38),ice,7);
          }
        });
      });
    }
    function juggle(c,ps,t,root,stay){
      for(const [i,p] of ps.entries()){
        const f=phase(t,.063*i,.64+.063*i),u=beat(f);
        if(!u)continue;
        const {x,y}=p.start,dir=i===1?-1:1; // stagger the three arcs
        const k=stay?.58:1;
        const a={x:x-17*dir,y:y+12},b={x:x+17*dir,y:y+6};
        const [u1,v1]=pathPoint(a,b,f,k*(i===1?78:60));
        trail(c,a,b,f,k*(i===1?78:60),ice,4*k);
        stamp(c,46,u1,v1,15*u,4*f);
        if(stay)rim(c,p,root,f,ice);
      }
    }
    function dip(c,ps,t,root){
      const [one,other]=ps;
      const a=one.start,b=other.start,u=phase(t,0,.43),k=bell(u,0,1);
      const x=(a.x+b.x)/2,y=(a.y+b.y)/2+14;
      shadow(c,x,y+16,26*k,6,k);
      stamp(c,42,x,y,32*k,-.23+.45*u);
      // The lucky draw is always the first result. Don't award the
      // second die a second crown if it naturally happens to roll a 1.
      const f=phase(t,.11,.53),dest={x:one.x,y:one.y-23};
      const [cx,cy]=pathPoint({x,y},dest,f,51);
      if(f>0&&f<1)toss(c,cx,cy,f,20*bell(f,0,1));
      const r=phase(t,.36,.83);
      if(r>0&&r<1)stamp(c,7,one.x,one.y-one.h*.47-6*beat(r),25*beat(r)**.48,-.34+.62*r);
      rim(c,one,root,phase(t,.39,.97),gold);
    }
    function keg(c,p,t,i,count){
      const u=(i-(count-1)/2)*.024,k=phase(t,Math.abs(u),.92);
      const {x,y}=p.start,seed=23+p.lane;
      // Char stays put at the takeoff point. In front, two short plumes
      // part on either side of the airborne die and drift off the wood.
      const f=cl(k*1.75),a=beat(k);
      shadow(c,x,y+7,23*ease(k*7),10,a);
      for(const j of [-1,1]){
        const v=hash(seed+j),dir=Math.sign(u)||j;
        const h=bell(f,.01,.79);
        const dx=j*(9+12*ease(k*2)),z=y+12+v*4;
        FarkInk.fire(c,x+dx,z,21*h,5*h,seed+j,k);
        const s=phase(k,.06,.95);
        if(s>0&&s<1)fade(c,beat(s)**.7*.87,()=>{
          stamp(c,24,x+dx+dir*13*s,z-31*s,beat(s)**.52*(17+v*17),j*(.35+1.4*s),j);
        });
        if(k<.6)scratch(c,x+dx,y+3,3*j,-19*ease(k*3),3.2*beat(f),'#ffe7a0',seed+j);
      }
      flecks(c,x,y+5,cl(k*1.4),gold,seed,6,31);
      light(c,x,y,33,'#f79d3e',.28*bell(k,.01,.48));
    }
    function orbit(c,p,i,t,sign){
      const k=phase(t,.022*i,.68+.022*i);
      if(!k||k===1)return;
      const {x,y}=p.start;
      const pos=u=>[x+25*sin(u*5.1-1.13),y+sign*19*cos(u*5.1-1.13)-27*u];
      const seq1=seq(20,u=>pos(k*(.52+.48*u)));
      stroke(c,seq1,'#452f51',6*beat(k));stroke(c,seq1,ice,4*beat(k));
      stroke(c,seq1,ivory,1.4*beat(k));
      stamp(c,46,...pos(k),16*beat(k)**.42,4*k);
    }
    function surprise(c,p,t){
      const a=p.start;
      for(const j of [-1,1]){
        const k=phase(t,j===1?.025:0,j===1?.59:.53),u=beat(k);
        const x=a.x+j*u*19,y=a.y+22-23*k-12*u;
        shadow(c,x,y+13*u+6,17*u,5,u);
        stamp(c,j<0?20:21,x,y,30*u,j*(.21+1.65*k),.6+Math.abs(cos(PI*k))*.33);
        flash(c,x+7*j,y-11,k,ivory,5);
      }
    }
    function offering(c,p,source,t){
      if(!source)return;
      // The chips from the break become embers travelling back into
      // the offering bowl. Nothing is credited to the bank here.
      const a=p.start;
      for(let i=0;i<5;i++){
        const f=phase(t,.07+i*.056,.75+i*.056);
        if(!f||f>=1)continue;
        const v=sin(i*14.4)*23,curve=u=>{
          const [x,y]=pathPoint(a,source,u,53+sin(i)*15);
          return [x+v*beat(u),y-19*beat(u)*cos(i)];
        };
        const [x,y]=curve(f),pts=seq(9,u=>curve(cl(f-.18*u)));
        stroke(c,pts,'#993819',6*beat(f),31);stroke(c,pts,gold,3*beat(f),31);
        stamp(c,40,x,y,12*beat(f),i+f*4);
      }
      flash(c,source.x,source.y,phase(t,.64,1),gold,13);
    }
    function wings(c,p,t,i,halo=false){
      const u=phase(t,i*.026,.68+i*.026),f=beat(u)**.67;
      if(f<.01)return;
      const fold=sin(u*PI*3),x=p.start.x,y=p.start.y+12;
      for(const j of [-1,1]){
        const h=f*(halo?20:33),r=j*(.38+.57*fold);
        const a=x+j*11,b=y-11*f;
        if(!prints?.cut(c,'abbey',3,a,b,h,r,-j,.94,.84))stamp(c,14,a,b,h,r,j);
        flash(c,x+j*16,y-26,phase(u,.24,.85),ivory,6);
      }
      if(halo){
        const v=phase(t,.34,.88);
        if(v>0&&v<1){
          prints?.cut(c,'abbey',6,p.x,p.y-p.h*.5-3,14*beat(v),-.05);
          flash(c,p.x+7,p.y-p.h*.5-7,v,ivory,6);
        }
      }
    }
    function splashAle(c,p,t,i){
      const a=p.start,dir=a.x<195?-1:1,k=phase(t,0,.5);
      fade(c,bell(k,0,1),()=>{
        if(!prints?.cut(c,'house',0,a.x+dir*18,a.y-16,42*beat(k)**.58,-dir*1.04*k,dir))stamp(c,47,a.x+dir*20,a.y-10,34,-dir*.8*k,dir);
      });
      splash(c,a.x,a.y+11,phase(t,.1,.81),'#eba03d',i+13,7,.9);
      dust(c,a.x,a.y+5,phase(t,.15,.59),i);
    }
    // Committed dice own these positions even if the free lanes have
    // already begun another roll. A fuse burns once along the kept set.
    function burn(c,ps,t){
      if(ps.length>1){
        // Never draw through a die outside the scoring set. Start a new
        // short length of fuse beyond each empty or unscored lane.
        const groups=[];
        for(const die of ps){
          const row=groups.at(-1),last=row?.at(-1);
          if(!last||die.lane!==last.lane+1||die.x-last.x>86)groups.push([die]);
          else row.push(die);
        }
        if(groups.length>1){
          const stagger=.40/(groups.length-1);
          return groups.forEach((row,i)=>burn(c,row,phase(t,i*stagger,.60+i*stagger)));
        }
      }
      if(t<=0||t>=1)return;
      const pts=[],stops=[];
      const add=(x,y)=>pts.push([x,y]);
      for(const p of ps){
        const x=p.start.x,y=p.start.y+p.h*.4+3,w=p.w*.48;
        const prev=pts.at(-1);
        if(prev){
          const [u,v]=prev;
          for(let j=1;j<=6;j++){
            const f=j/7;
            add(mix(u,x-w,f),mix(v,y-6,f)+Math.min(21,(x-w-u)*.46)*sin(PI*f));
          }
        }
        for(let j=-6;j<=6;j++)add(x+w*j/6,y+2-8*(j/6)**2);
        stops.push(pts.length-7);
      }
      if(!pts.length)return;
      const l=pts.length-1,fire=phase(t,.065,.68)*l;
      const gas=phase(t,.10,.84);
      const a=pts[Math.floor(fire)],b=pts[Math.ceil(fire)];
      const x=mix(a[0],b[0],fire%1),y=mix(a[1],b[1],fire%1);
      const wick=[[x,y],...pts.slice(Math.floor(fire)+1,Math.ceil(phase(t,0,.23)*l)+1)];
      if(wick.length>1){
        stroke(c,wick,ink,4.6,18);
        stroke(c,wick,'#bf8346',2.4,18);
        for(let j=Math.ceil(fire/2)*2;j<pts.length&&j<phase(t,0,.23)*l;j+=2){
          scratch(c,pts[j][0],pts[j][1]+1,2,-2,1.3,'#ffde9c',j);
        }
      }
      fade(c,step(t,0,.09)*(1-step(t,.68,.77)),()=>{
        const tail=[...pts.slice(Math.max(0,Math.floor(fire)-6),Math.floor(fire)+1),[x,y]];
        if(fire>1){stroke(c,tail,'#783521',4.3,9);stroke(c,tail,'#ff952a',2.4,9);}
        flash(c,x,y,.45+.1*sin(27*t),gold,6);
        for(let k=0;k<5;k++){
          const u=(gas*5+k*.2)%1;
          scratch(c,x-14*u,y-(4+k)*sin(u*PI),3,-2,2.7*(1-u),k%2?ivory:gold,k);
        }
      });
      for(const [i,j] of stops.entries()){
        const f=(t-.065-.615*j/l)/.30;
        if(f<=0||f>=1)continue;
        const [sx,sy]=pts[j],k=beat(f);
        fade(c,k,()=>{
          shadow(c,sx,sy,19,4);
          for(let m=-1;m<2;m++){
            const h=(m?12:20)*Math.sqrt(k);
            const u=sx+m*10,v=sy+3-4*Math.abs(m);
            const dx=m*3+3*sin(f*6);
            scratch(c,u,v,dx,-h,7*k,'#a63a16',m+7,2);
            scratch(c,u,v,dx*.7,-h*.82,5*k,'#ff9b22',m+7,2);
            scratch(c,u,v,dx*.3,-h*.58,3*k,ivory,m+7,1);
          }
          splash(c,sx,sy,f,'#fa8a28',i+7,4,.65);
        });
      }
    }
    function shoots(c,ps,t,opts){
      for(const [i,p] of ps.entries()){
        const x=p.x,y=p.y+p.h*.44;
        const f=phase(t,.07*i,.88+.04*i),k=step(f,0,.31)*(1-step(f,.72,1));
        if(k<=.001)continue;
        if(opts.grow?.includes(p.lane)){
          shadow(c,x,y+5,k*18,4);
          for(const side of [-1,1]){
            const b=step(f,side>0?0:.12,side>0?.31:.46);
            stamp(c,0,x+side*2,y+6,(15+5*b)*k*b,(.35+.21*sin(f*7))*side,side,.14,.86);
          }
          flash(c,x,y-9,phase(f,.18,.82),teal,6);
        }
        if(opts.earned?.includes(p.lane))for(const side of [-1,1]){
          const u=phase(f,side<0?.15:.02,side<0?1:.87),s=beat(u);
          const X=x+side*(p.w*.42+10*s),Y=y-p.h*1.24*u;
          stamp(c,0,X,Y,13*s,.6*sin(5*u)+u*side,side);
          flash(c,X-4,Y+5,u,gold,4);
        }
      }
    }
    function raise(c,p,t){
      if(!p)return;
      const side=p.x<324?1:-1,x=p.x+side*.24*p.w,y=p.y-.39*p.h;
      const f=step(t,0,.19)*(1-step(t,.70,1)),b=bell(t,.19,.45);
      const base=y-30*(1-step(t,0,.22))+1.6*b;
      shadow(c,x,y,12*f,3);
      stamp(c,44,x,base,34*f*(1+.085*b),side*.10*cos(t*11),side*(.90+.13*sin(t*14)),.13,.96);
      rays(c,x,base,phase(t,.19,.71),gold,10);
    }
    function scoop(c,p,t){
      const f=phase(t,0,.61),v=step(f,0,.25)*(1-step(f,.55,1));
      if(v>.001){
        const x=p.start.x,y=p.start.y+8-15*f;
        shadow(c,x,y+18,v*27,6);
        stamp(c,30,x,y,(36+21*f)*v,.4*sin(f*PI*2),1);
        rays(c,x,y-9,phase(f,.18,.82),gold,15);
      }
      if(p.strike>=0)flash(c,p.wood.x,p.wood.y-11,p.strike/250,ivory,12);
    }
    function simmer(c,pot,ps,t,sign){
      if(!pot||!ps.length)return;
      const p=ps.reduce((a,b)=>Math.abs(a.x-pot.x)<=Math.abs(b.x-pot.x)?a:b);
      const a={x:p.x,y:p.y+sign*p.h*.41},b={x:pot.x,y:pot.y-sign*.19*pot.h};
      // A hot coal dives under the lid. Steam escapes from the rim.
      const f=phase(t,0,.48);
      if(f<1){
        const [x,y]=pathPoint(a,b,f,14);
        trail(c,a,b,f,14,'#ed8d40',2.9);flash(c,x,y,f,gold,7);
      }
      for(let i=-1;i<=1;i++){
        const u=phase(t,.39+(i+1)*.05,.92+.04*i),k=beat(u);
        if(!k)continue;
        fade(c,.86*k,()=>stamp(c,25,b.x+sin(u*6+i)*4+8*i,b.y-9-u*24,22*Math.sqrt(k),-.21*i,i===1?-1:1));
      }
      flash(c,b.x,b.y,phase(t,.35,.71),gold,6);
    }
    function bees(c,ps,t,land,root){
      const [p,q]=ps;
      if(!p)return;
      if(land){
        const x=p.x,y=p.y-p.h*.43,f=step(t,.04,.47),k=step(t,.03,.16)*(1-step(t,.40,.54));
        if(k>0)stamp(c,2,x+5*(1-f),y-42*(1-f),16*k,-.11);
        splash(c,x,y+1,phase(t,.37,.97),gold,9,5,.63);
        rim(c,p,root,phase(t,.36,1),'#ffce61');
        flash(c,x,y,phase(t,.40,.96),ivory,7);
        return;
      }
      if(!q)return;
      const sign=Math.sign(q.x-p.x)||1;
      const a={x:p.x,y:p.y-p.h*.5-8},b={x:q.x,y:q.y-q.h*.5-8};
      const f=step(t,.12,.82),wind=Math.min(62,Math.abs(a.x-b.x)*.15+21);
      const [x,y]=pathPoint(a,b,f,wind),k=step(t,0,.16)*(1-step(t,.82,1));
      for(let j=1;j<7;j++){
        const u=f-.057*j;
        if(u<0)continue;
        const [x,y]=pathPoint(a,b,u,wind);
        flash(c,x,y+6,cl(j/7),gold,(5-j*.4)*k);
      }
      if(k>0)stamp(c,35,x,y-8-2*sin(43*t),k*(23+2*sin(64*t)),sign*(.23-.5*f),sign);
      for(const [i,d] of ps.entries()){
        flash(c,d.x,d.y-d.h*.44,phase(t,.55*i,.42+.55*i),ivory,6);
      }
    }
    function coat(c,p,t,release,root){
      if(!p)return;
      const d=p.start;
      if(release){
        const u=phase(t,0,.76),x=d.x,y=d.y+d.h*.33;
        for(const s of [-1,1]){
          const k=step(u,0,.19)*(1-step(u,.58,1));
          const at=x+s*d.w*.43;
          shadow(c,at,y+6,10*k,2.8);
          stamp(c,2,at,y+4-17*(1-u),12*k,.29*s);
        }
        splash(c,x,y+3,u,'#f4ae38',20,6,.7);
        flash(c,x-d.w*.22,y-d.h*.75,phase(t,.15,.75),gold,8);
        return;
      }
      const side=d.x<285?1:-1,f=step(t,.08,.33)*(1-step(t,.53,.79));
      const y=d.y-d.h*.42,x=d.x+side*(19-6*f),h=y-38+3*f;
      if(f>.01){
        const drip=step(t,.22,.47),pull=step(t,.52,.72);
        if(drip>.001&&pull<1){
          const line=seq(9,u=>{
            const r=mix(pull,Math.max(pull,drip),u);
            return [d.x+side*3.5*(1-r),mix(h+4,y+5,r)];
          });
          stroke(c,line,'#8c4919',6,1);stroke(c,line,'#ee971c',4.6,1);
          stroke(c,line,ivory,1.2,1);
        }
        stamp(c,47,x,h,29*f,-side*1.2*f,side);
      }
      splash(c,d.x,y+3,phase(t,.42,.98),'#ffb838',9,5,.63);
      rim(c,p,root,phase(t,.31,1),'#efb84d');
    }
    function stars(c,ps,t,land){
      for(const [i,p] of ps.entries()){
        const u=phase(t,.058*i,.69+.058*i);
        if(u===0||u===1)continue;
        const k=beat(u),x=p.x,y=p.y+p.h*.43;
        if(land){
          flash(c,x-p.w*.31,y-p.h*.83,u,ice,8);
          flash(c,x+p.w*.42,y-3,phase(u,.23,1),ivory,5);
          continue;
        }
        const next=ps[i+1];
        if(next){
          const a={x,y:y+4},b={x:next.x,y:next.y+next.h*.43+4};
          trail(c,a,b,phase(u,0,.83),-6,ice,1.6);
        }
        stamp(c,6,x,y+6,15*k,.46*sin(u*4));shadow(c,x,y+11,k*9,2);
      }
    }
    function omen(c,a,b,t,sign){
      if(!b)return;
      a=a||{x:b.x+sign*60,y:b.y+76};
      const f=step(t,.03,.84),x=mix(a.x,b.x,f)+sign*52*sin(PI*f),y=mix(a.y,b.y,f);
      const k=step(t,0,.16)*(1-step(t,.74,.91));
      for(let j=0;j<8;j++){
        const u=f-.02*(1+j),s=1-j/9;if(u<=0)continue;
        const dx=mix(a.x,b.x,u)+sign*52*sin(PI*u),dy=mix(a.y,b.y,u);
        flash(c,dx+6*sin(4*j),dy,.25+.3*u,j%3?ice:gold,5*k*s);
      }
      if(k>0)stamp(c,17,x,y,(21+9*sin(PI*f))*k,sign*(-1.4+f*1.4),sign);
      rays(c,b.x,b.y,phase(t,.69,1),ivory,8);
    }
    // Follow the held die through the rest of the throw. The face stays
    // readable inside the closing lids or the ice growing from the wood.
    function hold(c,p,t,i,eye,root){
      const f=phase(t,.034*i,.84+.03*i),a=beat(f);
      const {x,y,w,h}=p;
      rim(c,p,root,f,eye?gold:ice);
      if(a<.01)return;
      const base=y+h*.42;
      if(eye){
        const reach=w*.68*step(f,0,.33),rise=mix(1.5,h*.65,step(f,.06,.4))*(1-step(f,.72,1));
        for(const dir of [-1,1]){
          const lid=seq(19,u=>[x+(2*u-1)*reach,y+dir*rise*sin(PI*u)**.8-2*u]);
          stroke(c,lid,ink,4.6*a,10+dir);
          stroke(c,lid,dir<0?gold:ivory,2.3*a,10+dir);
        }
        flash(c,x+reach,y-2,phase(f,.25,.95),gold,9);
      }else{
        for(let j=0;j<6;j++){
          const dir=j%2?1:-1,k=Math.floor(j/2);
          const v=phase(f,k*.127,.93+.014*j),z=step(v,0,.26)*(1-step(v,.62,1));
          if(z<=.01)continue;
          const bx=x+dir*w*(.35+.047*k),by=base-h*(.03+.203*k);
          shadow(c,bx,base+2,11*z,3,.67);
          stamp(c,5,bx,by,(19-3*k)*z,dir*.23-.61,dir,.46,.86);
          flash(c,bx+dir*4,by-11,phase(v,.17,.94),ice,6);
        }
      }
    }
    function chisel(c,d,s,t,root){
      if(!s)return;
      const [dark,col,pale]=paletteFor(s.mat);
      const a={x:s.x-5,y:s.y-s.h*.32},b={x:d.x+4,y:d.y-d.h*.29};
      const f=step(t,.07,.51),k=beat(f);
      rim(c,s,root,phase(t,0,.48),pale);
      if(k>.002){
        trail(c,a,b,f,32,col,5);
        const [x,y]=pathPoint(a,b,f,32);
        at(c,x,y,-PI*f,.62+.38*k,()=>{
          const chip=[[-5,-5],[4,-8],[7,2],[1,8],[-6,3]];
          c.beginPath();for(const [u,v] of chip)c.lineTo(u,v);c.closePath();
          c.fillStyle=col;c.fill();c.lineWidth=1.6;c.strokeStyle=dark;c.stroke();
          scratch(c,-4,-5,8,-1,3,pale,7);
        });
      }
      const tip=step(t,.22,.55),bounce=bell(t,.55,.87),size=step(t,.035,.25)*(1-step(t,.6,.89));
      if(size>.001)stamp(c,37,b.x+17,b.y-23-13*bounce,36*size,.21-2.55*tip+.36*bounce,1,.5,.88);
      rim(c,d,root,phase(t,.46,.99),pale);
      rays(c,b.x,b.y,phase(t,.5,.99),pale,14);
      splash(c,b.x,b.y+15,phase(t,.51,1),col,13,5,.69);
    }
    function doubled(c,d,t,i,root){
      const f=phase(t,.027*i,.88+.02*i);
      rim(c,d,root,f,gold);
      const k=beat(f);
      if(k<.003)return;
      for(const dir of [-1,1]){
        const x=d.x+dir*(3+10*ease(f)),y=d.y-6*f-21*k;
        shadow(c,x,d.y+d.h*.42,9*k,3,.72*k);
        toss(c,x,y,f,17*Math.sqrt(k));
      }
    }
    function pyre(c,card,t){
      if(!card)return;
      const {x,y,w,h}=card;
      const f=step(t,0,.28)*(1-step(t,.49,.89));
      if(f>.03){
        shadow(c,x,y+h*.36,w*.64,6,f);
        if(!prints?.cut(c,'night',2,x,y+h*.19-5*f,Math.min(62,h*.77)*f,-.08))
          stamp(c,36,x,y,36*f);
      }
      for(let i=0;i<8;i++){
        const u=phase(t,.071*i,.58+.057*i),k=beat(u);
        const bx=x+(hash(i+5)-.5)*w*.9+4*sin(i+6*u),by=y+h*(.27-u*.91);
        scratch(c,bx,by,1.7,-6*k,3.6*k,i%3?'#ed7627':ivory,i,1.4);
        if(i%3===0&&k>.04)stamp(c,24,bx,by-6,16*k,-.15*i);
      }
    }

    // Route payments around the outside of the hand, away from action text.
    function payment(c,card,flag,t,repay,sign){
      if(!flag)return;
      const a=card||{x:flag.x+sign*31,y:flag.y+68},b=flag;
      const rail=flag.x>195?367:23;
      for(let i=0;i<(repay?1:3);i++){
        const f=phase(t,i*.087,.81+i*.08),k=beat(f);
        if(k<.002)continue;
        const u=repay?1-f:f;
        const x=mix(mix(a.x,rail,step(u,0,.37)),b.x,step(u,.72,1));
        const y=mix(a.y,b.y,u)-17*k;
        const z=step(f,0,.1)*(1-step(f,.88,1));
        shadow(c,x,y+11+k*11,10*z,3,z*.52);
        toss(c,x,y,f,19*Math.sqrt(z));
      }
      const b2=repay?a:b;
      flash(c,b2.x,b2.y,phase(t,.66,1),gold,12);
    }
    function starTurn(c,a,b,t,sign){
      if(!b)return;
      const end={x:b.x-sign*23,y:b.y+19};
      const from=a||{x:b.x-110*sign,y:b.y+82};
      const f=phase(t,0,.7),k=beat(f);
      if(k>.001){
        const [x,y]=pathPoint(from,end,f,37);
        trail(c,from,end,f,37,'#ffb453',7);
        trail(c,from,end,f,37,ivory,3);
        if(!prints?.cut(c,'night',4,x,y,29*Math.sqrt(k),-.43+k*.9))stamp(c,6,x,y,25*Math.sqrt(k),-.26+k*.65);
      }
      rays(c,end.x,end.y,phase(t,.62,.99),gold,17);
      flash(c,end.x,end.y,phase(t,.57,1),ivory,13);
    }
    function bet(c,d,t,burn){
      if(!d)return;
      const {x,y,h}=d;
      const f=phase(t,0,.8),k=beat(f),v=step(f,0,.11)*(1-step(f,.82,1));
      const bx=x+(burn?23:8)*f,by=y+h*.17+(burn?h*.45:0)*f;
      if(k>.001){
        shadow(c,bx,by+4,18*v,4,.74*v);
        toss(c,bx,by-(burn?13:42)*k,t*.82,(23-8*f)*v);
      }
      if(burn){
        splash(c,bx,by,phase(t,.56,1),'#d98242',7,5,.45);
        for(let i=0;i<2;i++){
          const u=phase(t,.59+.07*i,1);
          if(u>0)fade(c,.78*beat(u),()=>stamp(c,24,bx-7*i,by-24*u,15+7*u,.4*u));
        }
      }else flash(c,bx,by-4,phase(t,.62,1),gold,13);
    }
    function tear(c,d,t){
      if(!d)return;
      const {x,y,w,h}=d;
      const f=step(t,.04,.43),a=step(t,.016,.26)*(1-step(t,.49,.69));
      const dx=w*.75,dy=h*.74;
      const u=x+dx*(f-.5),v=y+dy*(f-.5);
      if(a>.001){
        scratch(c,x-dx*.5,y-dy*.5,dx*f,dy*f,6*a,ink,305,3);
        scratch(c,x-dx*.5,y-dy*.5,dx*f,dy*f,2.3*a,ivory,305,3);
        flash(c,u,v,phase(t,0,.44),ivory,9);
      }
      for(let j=0;j<6;j++){
        const s=phase(t,.036+j*.058,.76+j*.04),k=beat(s),dir=j%2?1:-1;
        const cx=x+(j/6-.5)*dx+dir*21*ease(s),cy=y+(j/6-.5)*dy;
        if(k>.01){
          const down=y+h*(.46+.19*hash(j)),r=step(s,0,.18)*(1-step(s,.73,1));
          shadow(c,cx,down,6*r,2,r*.71);
          at(c,cx,mix(cy,down,s)-15*k,dir*(s*4+j),r,()=>
            path(c,[[-4,-5],[3,-2],[4,3],[1,2],[-2,5]],j%2?'#cb944d':'#ecc98c',ink,.8));
        }
      }
    }

    // Match HUD contains scores only. Return a heart to its owner,
    // but collect new gold in a purse on the wood, never on the score.
    function sunrise(c,start,end,t,art){
      if(!start||!end)return;
      const u=step(t,.12,.84),z=beat(u);
      const x=mix(mix(start.x,362,step(u,0,.4)),end.x,step(u,.75,1));
      const y=mix(start.y-start.h*.48,end.y,u)-28*z;
      const k=step(t,.04,.32)*(1-step(t,.81,1));
      const w=38*k*(1+.15*bell(t,.29,.44)+.25*bell(t,.72,.89));
      if(w>1&&art?.naturalWidth){
        at(c,x,y,-.25*z,1,()=>{
          const h=w*art.naturalHeight/art.naturalWidth;
          c.drawImage(art,-w*.5,-h*.5,w,h);
        });
      }
      rays(c,x,y-8,phase(t,.74,1),'#ffbe80',19);
    }
    function ransom(c,d,t){
      if(!d)return;
      // Keep the purse on the spent slot’s side of the fan. The
      // remaining playable cards close ranks towards the centre.
      const dir=d.x<195?-1:1;
      const x=Math.max(31,Math.min(359,d.x+dir*Math.min(d.w,66))),y=d.y+13;
      const k=step(t,0,.28)*(1-step(t,.8,1)),a={x:d.x,y:d.y-d.h*.52};
      const b={x,y:y-18};
      shadow(c,x,y+10,26*k,6,k);
      if(k>.001)stamp(c,42,x,y-6+(t>.5?2*sin(13*PI*t):0),45*k,.07*sin(t*17));
      for(let i=0;i<5;i++){
        const f=phase(t,.12+i*.081,.48+i*.081);
        if(f<=0||f>=1)continue;
        const [u,v]=pathPoint(a,b,f,35-5*(i%3));
        toss(c,u,v,f,23*beat(f)**.29);
      }
      flash(c,x+8,y-17,phase(t,.56,.99),gold,14);
    }
    function theft(c,scene,a,b,t){
      if(!a||!b)return;
      const {art,angle,startAngle}=scene.opts;
      if(!art?.naturalWidth)return;
      const u=step(t,0,.92),k=beat(u),side=b.x<195?-1:1;
      const x=mix(a.x,b.x,u)+k*side*Math.min(61,Math.min(a.x,b.x,390-a.x,390-b.x)*.66);
      const y=mix(a.y,b.y,u)-k*16;
      const tilt=mix(startAngle,angle,u)+k*.26*side;
      const w=mix(a.w,b.w,u)*(1+.12*k),h=w*1298/911;
      shadow(c,x,y+22+k*39,w*.68,8+5*k,.6*k);
      if(t<.92)at(c,x,y,tilt,1,()=>c.drawImage(art,-w*.5,-h*.5,w,h));
      flash(c,x+w*.36,y-h*.36,phase(t,.71,1),gold,11);
      if(t>=.92)scene.finish?.();
    }

    // The same lane anchors as the traps, even when no die is present.
    // A transfer is a picture of a material, never a second playable die.
    function exchange(c,d,card,t,opts,sign){
      if(!d)return;
      const {loss,replace,pinch}=opts;
      const dest=card||{x:d.x,y:d.y+sign*115};
      const reduce=replace&&opts.mode==='downgrade_best';
      const from=d.y;
      for(const [i,mat] of loss.entries()){
        const f=phase(t,.08*i,.92+.08*i),lane=opts.lanes[i];
        const x=Math.max(23,Math.min(367,195+(lane-(opts.count-1)*.5)*65.52));
        const y=from+sign*6;
        const a={x,y},b={x:dest.x,y:dest.y-sign*(dest.h*.29)};
        const send=step(f,.19,.94),take=step(f,.04,.79);
        const strength=step(f,.01,.22)*(1-step(f,.73,1));
        if(strength<.005)continue;
        shadow(c,x,y+14,18*strength,6);
        const chip=(m,x,y,r,s)=>at(c,x,y,r,s,()=>tradeDie(c,paletteFor(m)));
        if(reduce){
          const breakAt=step(f,.31,.48);
          chip(mat,x,y,.16*sin(f*28),(1-breakAt)*strength*1.38);
          if(breakAt>.1)chip('bone',x,y-6*bell(f,.42,.7),-.1,breakAt*strength*1.51);
          splash(c,x,y+6,phase(f,.34,1),paletteFor(mat)[1],6+i,6,.75);
          rays(c,x,y-7,phase(f,.29,.82),ivory,14);
          if(f<.44)stamp(c,41,x,y-16-54*(1-step(f,0,.34)),30*strength,-.12);
        }else{
          const rise=beat(send);
          const skew=x<61?1:-1;
          const vx=mix(x,b.x,send)+skew*25*rise,vy=mix(y,b.y,send)-11*rise;
          if(pinch||opts.mode==='take_best'){
            stamp(c,34,vx,vy+10,25*strength,-.23-.2*rise,x>195?-1:1);
          }else trail(c,a,b,send,15,paletteFor(mat)[2],2.6);
          chip(mat,vx,vy,-.11+3.4*rise,1.37*strength);
          if(replace){
            const q=beat(take),dx=mix(b.x,x,take)-skew*q*25,dy=mix(b.y,y,take)-q*19;
            chip(replace,dx,dy,.1-q*2.6,strength*1.29);
            flash(c,x+10,y-8,phase(f,.64,.99),ivory,10);
          }
        }
      }
    }
    function restrain(c,ps,t,sermon){
      for(const [i,d] of ps.entries()){
        const f=phase(t,.063*i,.83+.052*i),k=step(f,0,.32)*(1-step(f,.65,1));
        if(k<.005)continue;
        const y=d.y-.22*d.h;
        if(sermon){
          const h=Math.min(38,d.w*.52)*k;
          if(!prints?.cut(c,'abbey',7,d.x,y,h,-.13+.25*k))stamp(c,28,d.x,y,h);
        }else{
          for(const j of [-1,1])stamp(c,16,d.x+4*j,y,31*k,j*(.14+.73*k));
        }
        if(i<2)flash(c,d.x-7,y-8,phase(f,.19,.77),ivory,8);
      }
    }
    // A bonus, a deduction and an interception are different transactions.
    // Anchor strokes beside the number. Intercept coins before they reach a
    // score, and never imply a credit for a simple penalty.
    function signature(c,d,s,t,o,sign,id){
      if(!d)return;
      const {gain,take,cut,icon}=o;
      const x=d.x,y=d.y,stage=s||{x:x+sign*50,y:y+32};
      const lead=step(t,.06,.35)*(1-step(t,.67,.93));
      const side=x>195?-1:1;
      const home={x:x+side*7,y:y};
      const a={x:stage.x,y:stage.y-sign*(stage.h||0)*.29};
      if(o.opening){
        if(!s)return;
        const f=phase(t,.06,.74),k=beat(f);
        const [px,py]=pathPoint(a,home,f,-19);
        if(k>.001){
          trail(c,a,home,f,-19,ivory,2.5);
          const size=23*k**.38;
          if(icon===8)toss(c,px,py,f,size);
          else if(Array.isArray(icon)){
            if(!prints?.cut(c,icon[0],icon[1],px,py,size,-.32+.58*f))stamp(c,6,px,py,size);
          }else stamp(c,icon,px,py,size,(f-.5)*.8);
        }
        flash(c,x,y-2,phase(t,.57,.98),gold);
        return;
      }
      const mark=(key,i,fallback,u,v,h,r=0)=>{
        if(h>.1&&!prints?.cut(c,key,i,u,v,h,r))stamp(c,fallback,u,v,h,r);
      };
      if(o.guard){
        if(id==='family_crest')mark('house',2,9,x,y,31*lead,.08);
        else mark('abbey',4,6,x,y,31*lead,t*.43);
        flash(c,x+6*side,y-11,phase(t,.16,.93),gold,8);
      }else if(take){
        const f=phase(t,.11,.83),k=beat(f);
        const src={x:195+sign*32,y:y+72};
        const [px,py]=pathPoint(src,home,f,-12);
        if(id==='iron_gate_npc')mark('house',6,9,x,y-11+11*step(t,.39,.65),38*lead);
        else if(id==='the_lords_seal'||id==='the_oath_npc')mark('abbey',7,28,x,y,30*lead,.35*(1-lead));
        else if(id==='the_quiet_decree')mark('house',1,27,x,y-5,27*lead);
        else if(lead>.001)stamp(c,34,x,y+7,21*lead,.21*side,side);
        if(k>.001){
          trail(c,src,home,f,-12,gold,2);
          toss(c,px,py,f,21*k**.28);
        }
        flash(c,x,y-4,phase(t,.65,1),gold,8);
      }else if(cut){
        if(id==='steady_hands'||id==='the_verdict_npc'||id==='judgment_npc'){
          const hit=step(t,.015,.42);
          if(lead>.01)stamp(c,37,x-3*side,y-14*(1-hit)-5,32*lead,side*(-1.35+1.41*hit));
          splash(c,x,y+1,phase(t,.37,.89),'#cc874c',5,4,.58);
        }else if(id==='interest_due'){
          const f=phase(t,.16,.84);
          if(f>0&&f<1)toss(c,x+side*10*f,y+f*f*49-12*beat(f),f,21*beat(f)**.43);
        }else{
          if(lead>.01)stamp(c,27,x,y,27*lead,-.41);
          const f=phase(t,.19,.59);
          scratch(c,x-12,y+9,24*f,-21*f,5*lead,ink,7);
          scratch(c,x-12,y+9,24*f,-21*f,2.3*lead,'#f7a286',7);
        }
      }else if(gain){
        if(id==='measure_twice'){
          mark('house',5,22,x,y,30*lead,-.63+.69*lead);
          for(const j of [-1,1])flash(c,x+14*j,y-11,phase(t,.36,.95),gold,7);
        }else{
          if(id==='old_partners_badge')mark('house',2,9,x,y,28*lead);
          else if(id==='the_audit')mark('abbey',5,22,x,y,31*lead,.24*sin(9*t));
          else if(lead>.01)stamp(c,17,x,y-4*lead,27*lead,-.29+lead*.42);
          flash(c,x-side*9,y-6,phase(t,.41,.99),gold,8);
        }
      }
    }

    function paint(c,scene,t,now,w,h,root){
      const {actor,id,sign,seats,opts}=scene,H=390*h/w;
      c.scale(w/390,w/390);c.lineCap=c.lineJoin='round';
      c.globalAlpha*=cl((1-t)*7);
      const track=id==='transmute'||id==='counterfeit'||id==='lucky_dip'||id==='juggler'||id==='divine_grace';
      const ps=seats.map(p=>place(p,root,H,now,track));
      const source=xy(scene.source,H),target=xy(scene.target,H);
      const [p,q]=ps,next=xy(scene.next,H);
      if(opts.signature){
        if(opts.hidden){
          for(const [i,d] of ps.entries()){
            const u=phase(t,.05*i,.84+.05*i);
            if(u>0&&u<1)fade(c,beat(u)*.88,()=>{
              for(const j of [-1,1])stamp(c,45,d.x+j*13*beat(u),d.y+17-34*u+4*j,22*beat(u)**.35,.23*j,j);
            });
          }
        }else if(opts.loss)exchange(c,target,source,t,opts,sign);
        else if(opts.block)restrain(c,ps,t,id==='the_sermon');
        else signature(c,target,source,t,opts,sign,id);
        return;
      }
      switch(id){
        case 'plant_sleight':case 'tar_pit':if(target){
          const tar=id==='tar_pit',b=target,a=source||{x:b.x+12,y:b.y+45*sign};
          for(const j of tar?[1]:[-1,1]){
            const f=phase(t,j===1?.055:0,j===1?.485:.443);
            const k=beat(f),d={x:b.x+(tar?0:j*5),y:b.y+(tar?4:j*1.5)};
            if(f>0&&f<1){
              const [x,y]=pathPoint(a,d,f,28);
              shadow(c,x,y+21+22*k,14,4,.65);
              trail(c,a,d,f,28,tar?'#685373':'#fff1bc',tar?6:2.4);
              if(tar){
                oval(c,x,y,7+2*k,10,'#211923',ink,-.34);
                oval(c,x-3,y-4,2,3,'#b29cae',null,.42);
              }else stamp(c,j<0?20:21,x,y,21+6*k,j*(.25+.74*k));
            }
          }
          if(tar)splash(c,b.x,b.y+6,phase(t,.43,1),'#493952',6,7,.57);
          else rays(c,b.x,b.y-11,phase(t,.43,1),gold,8);
        }break;
        case 'dead_mans_wager':if(target){
          const {x,y,w}=target;
          const col=opts.value===6?'#f08d6e':opts.value===1?gold:ivory;
          for(const dir of [-1,1]){
            const j=cl(t*1.8);
            const start=x+dir*w*.24;
            scratch(c,start,y+w*.2,19*dir*j,6*j,3*beat(j),col,23);
            if(opts.value===1)flash(c,start+dir*6,y-w*.15,t,gold,11);
          }
          if(opts.value===6)stamp(c,10,x+w*.28,y-w*.17-9*t,26*beat(t)**.47,.13);
          else if(opts.value===1)rays(c,x,y-w*.26,t,gold,17);
        }break;
        case 'frozen_die':case 'gamblers_eye':ps.forEach((d,i)=>hold(c,d,t,i,id==='gamblers_eye',root));break;
        case 'alchemists_chisel':chisel(c,p,q,t,root);break;
        case 'double_down':ps.forEach((d,i)=>doubled(c,d,t,i,root));break;
        case 'loan':payment(c,source,target,t,opts.repay,sign);break;
        case 'the_pyre':pyre(c,target,t);break;
        case 'tamper':tear(c,target,t);break;
        case 'double_or_nothing':bet(c,target,t,opts.burn);break;
        case 'falling_star':starTurn(c,source,target,t,sign);break;
        case 'second_sunrise':sunrise(c,source,target,t,opts.art);break;
        case 'royal_ransom':ransom(c,source||target,t);break;
        case 'royal_heist':theft(c,scene,source,target,t);break;
        case 'steady_hand':hand(c,p,t,sign);break;
        case 'honeytrap':bees(c,ps,t,opts.land,root);break;
        case 'preserve':coat(c,p,t,opts.release,root);break;
        case 'stargazer':stars(c,ps,t,opts.land);break;
        case 'ill_omen':omen(c,source,target,t,sign);break;
        case 'transmute':collision(c,ps,t,root);break;
        case 'counterfeit':copyFace(c,p,q,t,root);break;
        case 'domino':case 'newtons_cradle':relay(c,p,next,t,scene);break;
        case 'juggler':juggle(c,ps,t,root,opts.stay);break;
        case 'magnet':magnet(c,ps,t,scene);break;
        case 'lucky_dip':dip(c,ps,t,root);break;
        case 'sleight':surprise(c,p,t);break;
        case 'sacrifice':offering(c,p,source,t);break;
        case 'last_chance':
          if(opts.stay)rim(c,p,root,t,gold);
          else scoop(c,p,t);
          break;
        case 'short_fuse':burn(c,ps,t);break;
        case 'cultivate':shoots(c,ps,t,opts);break;
        case 'vanguard_f':raise(c,p,t);break;
        case 'slow_cook':simmer(c,source,ps,t,sign);break;
        case 'grogs_flask':ps.forEach((d,i)=>splashAle(c,d,t,i));break;
        case 'powder_keg':ps.forEach((d,i)=>keg(c,d,t,i,ps.length));break;
        case 'encore':ps.forEach((d,i)=>orbit(c,d,i,t,sign));break;
        case 'divine_grace':ps.forEach((d,i)=>wings(c,d,t,i,true));break;
        case 'fools_gold_f':
          for(const [i,p] of ps.entries()){
            const u=phase(t,.023*i,.57+.023*i);
            const x=p.start.x,y=p.start.y+14;
            const k=beat(u);
            shadow(c,x,y+6,15*k,5,k);
            if(k>.01)toss(c,x+12*sin(2*PI*u+i),y-35*k,u,22*Math.sqrt(k));
          }
          break;
      }
      for(const [i,p] of ps.entries())land(c,p,id==='encore'||id==='magnet'?ice:ivory,i+2);
    }
    return {stage,paint,launch};
  }
  return Object.freeze({create,lift,times});
})();
if(typeof module!=='undefined')module.exports=FarkCardMotion;
