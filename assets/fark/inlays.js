// A die's illustration is anchored in the same local axes as its UV island.
// Screen coordinates here are 48 units across the projected die, y down.
const FarkInlays=(()=>{
  'use strict';
  const {sin,cos,PI}=Math,cl=t=>Math.max(0,Math.min(1,t));
  const smooth=t=>cl(t)**2*(3-2*cl(t)),mix=(a,b,t)=>a+(b-a)*t;
  const step=(t,a,b)=>smooth((t-a)/(b-a));
  const ink='#482318',gold='#ffbd3b',ivory='#fff0ad';
  function project(sys,d,b){
    if(!d?.match||!d.obj?.visible||!sys.mount||!b?.w)return;
    const rect=sys.mount.getBoundingClientRect(),k=48/b.w;
    if(!(rect.width&&rect.height))return;
    d.obj.updateWorldMatrix(true,false);
    const screen=(x,y,z)=>{
      const p=new THREE.Vector3(x,y,z).applyMatrix4(d.obj.matrixWorld).project(sys.cam);
      return [((1+p.x)/2-b.x)*k,((1-p.y)/2-b.y)*k*rect.height/rect.width];
    };
    const value=d.phys?.v||d.chip._trueVal||d.val,face=sys.FACE[value];
    if(!face)return;
    const [u,v,n]=face;
    const pos=(x,y,z=.5)=>screen(...n.map((a,i)=>a*z+u[i]*x-v[i]*y));
    const hull=sys._hullOf(d,rect,1).map(([x,y])=>[(x/rect.width-b.x)*k,(y/rect.height-b.y)*k*rect.height/rect.width]);
    return localSurface(d.chip,value,pos,hull,b,sys.PIP);
  }
  // CSS dice are orthographic. Project the same local axes used by the six
  // face transforms before fitting the effect. The host can include jitter.
  function fallback(sys,chip,b,root){
    const d=chip?._d3;
    if(!d||d._d3xOwned||d.group!=='match'||!sys?.rotv||!b?.w)return;
    const r=d.die.getBoundingClientRect(),area=root.getBoundingClientRect();
    const value=d.result||chip._trueVal,face=sys.PLACE.find(f=>f.img+1===value);
    if(!face||!area.width||!r.width)return;
    const k=48/(b.w*area.width);
    const cx=(r.left+r.width/2-area.left-b.x*area.width)*k;
    const cy=(r.top+r.height/2-area.top-b.y*area.height)*k;
    const pos=(x,y,z=.5)=>{
      const pt=sys.rotv([x,y,z],face.rx,face.ry,0,0,0);
      const [u,v]=sys.rotv(pt,d.pitch,d.yaw,d.spin,d.turn,d.tilt);
      return [cx+u*r.width*k,cy+v*r.height*k];
    };
    const pts=[];
    for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5])pts.push(pos(x,y,z));
    pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    function chain(points){
      const h=[];
      for(const p of points){
        while(h.length>1){
          const a=h[h.length-2],b=h[h.length-1];
          if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>1e-5)break;
          h.pop();
        }
        h.push(p);
      }
      h.pop();
      return h;
    }
    const hull=chain(pts).concat(chain(pts.reverse()));
    return localSurface(chip,value,pos,hull,b,window.D3X.PIP);
  }
  function localSurface(chip,value,pos,hull,b,P){
    const o=pos(0,0),right=pos(.5,0),down=pos(0,.5);
    const axes=[(right[0]-o[0])/24,(right[1]-o[1])/24,(down[0]-o[0])/24,(down[1]-o[1])/24];
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>pos(.44*x,.44*y));
    let j=0;
    for(let i=1;i<4;i++)if(corners[i][1]+corners[(i+1)%4][1]>corners[j][1]+corners[(j+1)%4][1])j=i;
    const edge=[corners[j],corners[(j+1)%4]].sort((a,b)=>a[0]-b[0]);
    const marked=chip?._ench?.t==='quicksilver'||chip?._ench?.face===value;
    const wing=marked&&typeof FarkBone!=='undefined'&&FarkBone.layout(P,value,true);
    const pip=i=>(P.GRID[i]-.5)*(221/256)/.96875;
    const pips=wing?wing.pips.map(([u,v])=>pos((u-.5)/.96875,(v-.5)/.96875)):
      (P.LAY[value]||[]).map(([x,y])=>pos(pip(x),pip(y)));
    const room=Math.min(b.x,1-b.x)*48/b.w;
    const feather=wing?pos((wing.wing[0]-.5)/.96875,(wing.wing[1]-.5)/.96875):null;
    return {o,edge,hull,pips,axes,corners,value,room,feather,printScale:wing?wing.wing[2]/.806:1};
  }
  // A bank retires the actual row immediately. Retain the final WebGL pixels
  // for its short exit only. No extra scene, readPixels, or permanent buffer.
  function bank(sys,root,items){
    if(!sys?._matchOn||sys.mount!==root||!items.length)return;
    const canvas=sys.renderer.domElement;
    if(!canvas?.width||!canvas.height)return;
    const live=items.filter(i=>i.surface&&i.chip&&i.b.w>0&&!i.still&&!i.fracture);
    if(!live.length)return;
    const tiles=new Map();
    // As the mark lifts, leave the number visible on the retiring die.
    for(const item of live)if(item.enchant)sys._spentLook(sys._dieOfChip(item.chip),true);
    sys.renderer.render(sys.scene,sys.cam);
    for(const item of live){
      // Two cues on one die must share both the pixels and the fade.
      const prior=tiles.get(item.chip);
      if(prior){item.tile=prior.tile;continue;}
      const b=item.b,x=Math.floor((b.x-b.w*.5)*canvas.width),y=Math.floor((b.y-b.h*.5)*canvas.height);
      const w=Math.ceil(b.w*canvas.width)+1,h=Math.ceil(b.h*canvas.height)+1;
      if(w<2||h<2||w>canvas.width||h>canvas.height)continue;
      const tile=document.createElement('canvas');tile.width=w;tile.height=h;
      const g=tile.getContext('2d');if(!g)continue;
      // The projection is width-based, the WebGL backing store may have
      // a different aspect after a viewport change. Scale the mask to
      // the same pixels we sample before returning it to board space.
      const sx=b.w*canvas.width/48,sy=b.w*canvas.height/48*root.clientWidth/root.clientHeight;
      g.beginPath();
      for(const p of item.surface.hull)g.lineTo(p[0]*sx+b.x*canvas.width-x,p[1]*sy+b.y*canvas.height-y);
      g.closePath();g.clip();g.drawImage(canvas,x,y,w,h,0,0,w,h);
      tiles.set(item.chip,item);
      item.tile={owner:item,canvas:tile,x:x/canvas.width,y:y/canvas.height,w:w/canvas.width,h:h/canvas.height};
    }
  }
  function wardRim(hull,gap){
    let bottom=0,top=0;
    for(let i=1;i<hull.length;i++){
      if(hull[i][1]>hull[bottom][1])bottom=i;
      if(hull[i][1]<hull[top][1])top=i;
    }
    const outline=hull.map(([x,y])=>{
      const k=1+gap/(Math.hypot(x,y)||1);
      return [x*k,y*k];
    });
    return [-1,1].map(dir=>{
      const pts=[outline[bottom]],ds=[0];
      let total=0;
      for(let i=bottom;i!==top;){
        i=(i+dir+outline.length)%outline.length;
        const [x,y]=outline[i],[a,b]=pts.at(-1);
        total+=Math.hypot(x-a,y-b);ds.push(total);pts.push(outline[i]);
      }
      let j=1;
      if(pts.length===1)return [pts[0],pts[0]];
      return Array.from({length:42},(_,index)=>{
        const d=total*index/41;
        while(j<ds.length-1&&ds[j]<d)j++;
        const k=(d-ds[j-1])/(ds[j]-ds[j-1]||1);
        return [mix(pts[j-1][0],pts[j][0],k),mix(pts[j-1][1],pts[j][1],k)];
      });
    });
  }
  function create({stamp,stroke,oval,at,seq,light,star,beat,ease,spring,flecks,toss,line,path,tradeDie}){
    const brand={coin:8,shield:9,skull:10,rope:28,mist:24,snuff:11,mercury:4};
    const markId={coin:'tithe',shield:'ward',skull:'break',rope:'snare',mist:'fog',snuff:'snuff',swap:'trade',mercury:'quicksilver'};
    function artwork(c,kind,x=0,y=0,size=38.7,r=0,sx=1){
      const im=typeof window!=='undefined'&&window.FarkSigns?.get(markId[kind]);
      if(!im)return false;
      if(size<=.01)return true;
      c.save();c.translate(x,y);c.rotate(r);c.scale(sx,1);
      c.drawImage(im,-size/2,-size/2,size,size);c.restore();
      return true;
    }
    function arrows(c){
      for(const s of [-1,1])at(c,0,0,s>0?0:PI,1,()=>{
        path(c,[[-17,-5],[-6,-5],[-4,-10],[5,-10],[5,-16],[17,-7],[6,1],[6,-4],[-4,-4],[-7,0],[-17,0]],s>0?'#eeb150':'#77b8ae',ink,2);
        line(c,[[-12,-3],[-7,-3],[-5,-8],[4,-8]],s>0?ivory:'#bae5ca',1.4);
      });
    }
    // Used to bake all eight translucent faces and to lift the exact print.
    function icon(c,kind){
      c.lineJoin='round';c.lineCap='round';
      if(artwork(c,kind))return true;
      if(kind==='swap')arrows(c);
      else if(kind==='snuff')stamp(c,11,0,0,26,0,1,.5,.5,true);
      else if(kind==='coin')stamp(c,8,0,0,30,0,1,.5,.5,true);
      else if(kind==='mercury')stamp(c,4,0,0,36,0,1,.5,.5,true);
      else if(brand[kind]!=null)stamp(c,brand[kind],0,0,34,0,1,.5,.5,true);
      else return false;
      return true;
    }
    function flare(c,x,y,t,r=9){
      const p=beat(t);
      if(p<.005)return;
      for(let i=-1;i<=1;i++){
        const a=-.85+.51*i,d=9+5*cl(t);
        stroke(c,seq(6,f=>[x+cos(a)*(d+r*f*p),y+sin(a)*(d+r*f*p)]),gold,3*p,i+1);
      }
    }
    function stem(c,curve,t,col='#90ac4c'){
      const s=seq(16,f=>curve(f*t));
      line(c,s,ink,4.2);line(c,s,col,2.45);
    }
    function garden(c,t,k,{o:[x,y],hull},seed){
      const q=ease((t-.02)*2.74),f=step(t,.72,1),p=q*(1-f);
      if(!p)return;
      const bend=sin(t*7+seed)*4;
      // Leave room for the wild-face hint above the die.
      const vine=u=>[x+u*bend+4*u-4*sin(3*u),y-u*(k==='trellis'?38:k==='luck'?32:18)];
      oval(c,x,y,6*q,2.8*q,'#28211588');
      if(hull?.length&&k!=='luck'){
        const lx=Math.min(...hull.map(a=>a[0])),rx=Math.max(...hull.map(a=>a[0]));
        const wrap=u=>[mix(lx-1,rx+1,u),y+4+11*sin(u*PI)+2*sin(u*7+t*4)];
        const reach=step(t,.02,.42)*(1-f);
        if(reach>.01){
          stem(c,wrap,reach);
          for(const a of [.17,.68])if(reach>a)stamp(c,0,...wrap(a),14*spring(cl((reach-a)*4)),a<.4?-1.3:.35);
        }
      }
      stem(c,vine,p);
      for(let i=0;i<(k==='trellis'?4:2);i++){
        const side=i%2?1:-1,u=.22+.19*i,pt=vine(u);
        const size=spring(cl((p-u)*3.1));
        stamp(c,0,...pt,17*size,side*(.75-.6*size+.16*cos(t*9+i)),side*1.08,.1,.87);
      }
      const [a,b]=vine(p),open=spring(cl((p-.63)*3.1));
      stamp(c,k==='luck'?7:1,a,b,(k==='bloom'?23:20)*open,.22*sin(t*9)+.86*(1-open));
      if(k==='bloom'||k==='trellis')for(const s of [-1,1]){
        const v=step(t,.23,.54)*(1-f);
        if(v){const side=u=>[x+15*s*u,y-6-13*u+3*sin(u*PI)];
          stem(c,side,v);stamp(c,1,...side(v),14*v,.25*s);}
      }
      flare(c,a,b,(t-.21)*2.5);
    }
    function syrup(c,t,{edge:[a,b]}){
      const fill=ease(3.8*t),dry=step(t,.71,1),base=u=>[mix(a[0],b[0],u),mix(a[1],b[1],u)-1];
      const lip=seq(28,f=>base(mix(.46,.04+f*.92,fill))),w=6.5*fill*(1-dry);
      if(w>.02){
        line(c,lip,'#79360d',w+1.8);line(c,lip,'#f19715',w);
        stroke(c,lip.map(([x,y])=>[x,y-1.6]),ivory,1.55*fill);
      }
      for(const [i,u] of [.21,.53,.81].entries()){
        const [x,y]=base(u),s=cl((t-i*.058-.06)*1.31),q=step(s,0,.65),drop=cl((s-.63)/.37);
        if(!s||s===1)continue;
        const l=[8,17,11][i],tip=y+q*l+16*drop*drop;
        const r=(1-step(s,.61,.87))*q*6;
        if(r>.08){
          const thread=seq(8,v=>[x+.48*sin(v*PI),y+v*l*q*(1-step(s,.62,.87))]);
          line(c,thread,'#7a370a',r+1.6);line(c,thread,'#ed8809',r);
          stroke(c,thread.map(([x,y])=>[x-1,y]),'#ffcf3b',r*.38);
        }
        stamp(c,2,x,tip,13*step(s,0,.32)*(1-step(s,.85,1)),.06,.85);
        if(drop>.84)oval(c,x,y+l+16,8*(1-s)*17,1.8,'#fbab1e',ink);
      }
    }
    function sky(c,t,{pips,o},crystal){
      const points=[...pips].sort((a,b)=>a[0]-b[0]),count=crystal?3:points.length;
      let prev;
      for(let i=0;i<count;i++){
        const p=cl((t-i*.048)*1.34);if(!p||p>=1)continue;
        const k=count===1?0:2*i/(count-1)-1;
        const [x,y]=crystal?o:points[i],dx=o[0]+17*k,dy=o[1]-31-9*(crystal?-Math.abs(k):cos(i*2.3));
        const q=ease(1.6*p),root=step(p,.42,.85);
        const curve=u=>[mix(x,dx,u)+sin(u*PI)*5*(k||1),mix(y,dy,u)-4*sin(PI*u)];
        const here=curve(q);
        const tail=seq(14,u=>curve(q*mix(root,1,u)));
        const sz=beat(p)**.38;
        stroke(c,tail,crystal?['#9ffaff','#fffdf1','#f5bafb'][i]:gold,sz*(crystal?4:2.5));
        if(prev&&!crystal)stroke(c,seq(9,f=>[mix(prev[0],here[0],f),mix(prev[1],here[1],f)+4*sin(PI*f)]),'#ffce65',1.9*sz);
        stamp(c,crystal?5:6,...here,(crystal?21:count===1?25:18)*sz,.45*k+.27*sin(9*p));
        star(c,here[0]-2,here[1]-3,6*beat((p-.29)*2.65),ivory);
        prev=here;
      }
    }
    function polish(c,t,s){
      const a=ease(t*1.32),x=-35+67*a;
      c.save();path(c,s.hull,null,null);c.clip();
      const stripe=seq(22,v=>[x+13-25*v,-29+58*v]);
      stroke(c,stripe,'#cddffe9b',12*beat(t));stroke(c,stripe,'#fffdf6',3.4*beat(t));
      stroke(c,stripe.map(([x,y])=>[x-9,y]),'#fffde5a8',2.4*beat(t));
      c.restore();
      s.pips.forEach(([u,v],i)=>star(c,u-3,v-2,7*beat((t-.12-.06*i)*2.6),'#fffdf7'));
    }
    // Both the waiting trap and its payoff use the actual painted noose.
    // Split at the sides, cutting only the far arc against the mesh.
    function catchDie(c,s,t,loop={x:0,y:10,w:65,h:34}){
      const pull=step(t,.02,.37),snap=beat((t-.31)*4.2),release=step(t,.66,1);
      const x=loop.x*(1-pull),y=mix(loop.y,4,pull)+2*snap+10*release;
      const w=mix(loop.w,54,pull)-3*snap+11*release,h=mix(loop.h,34,pull)-4*snap-8*release;
      const draw=()=>{
        c.save();c.translate(x,y);c.scale(1,h/w);
        if(!artwork(c,'rope',0,0,w))stamp(c,28,0,0,w);
        c.restore();
      };
      c.save();c.beginPath();
      c.rect(-64,-64,128,128);c.moveTo(...s.hull[0]);
      for(const p of s.hull)c.lineTo(...p);
      c.closePath();c.clip('evenodd');
      c.beginPath();c.rect(-64,-64,128,64+y-.11*h);c.clip();draw();c.restore();
      c.save();c.beginPath();c.rect(-64,y-.11*h,128,68);c.clip();draw();c.restore();
      if(snap)for(const side of [-1,1]){
        const u=side*w*.39;
        stroke(c,[[u,y+5],[u+side*6*snap,y+6+3*snap]],ivory,2.2*snap);
        stroke(c,[[u-3*side,y+9],[u+side*snap,y+10+4*snap]],gold,1.45*snap);
      }
    }
    // Paints authored on transparent paper. Each cell's anchor is the part
    // touching the world (wick, mouth of the brass bell, base of the flame).
    const cut={
      wax:[0,0,134,108,161],bell:[1,0,120,216,136],flame:[2,0,118,237,203],
      drift:[0,1,128,143,242],haze:[1,1,128,139,242],wisp:[2,1,105,225,201]
    };
    function dab(c,id,x,y,width,alpha=1,turn=0,flip=1){
      if(width<=.01||alpha<=.005)return;
      const atlas=typeof window!=='undefined'&&window.FarkSigns?.hearth?.();
      if(!atlas){
        // Older offline packs still have the original painted sheet.
        const i={bell:11,flame:3,wax:25,wisp:25,drift:24,haze:24}[id];
        c.save();c.globalAlpha*=alpha;stamp(c,i,x,y,width*.68,turn,flip);c.restore();
        return;
      }
      const [u,v,px,py,measure]=cut[id],k=width/measure;
      c.save();c.globalAlpha*=alpha;c.translate(x,y);c.rotate(turn);c.scale(k*flip,k);
      c.drawImage(atlas,u*256,v*256,256,256,-px,-py,256,256);c.restore();
    }
    function veil(c,s,t){
      // The lane already owns the rolling bank. A single thin curl is the
      // last bit of motion from the landing, never a second cloud.
      const p=step(t,0,.45),[x,y]=s.o;
      dab(c,'haze',x-9+13*p,y+16-12*p,32+17*p,.31*sin(PI*p),-.16+.14*p,-1);
    }
    function rope(c,t,s){
      // Cast the knot off the printed face. The victim's loop is on
      // their side of the table, never around the casting die.
      const cast=step(t,.27,.8),tug=beat((t-.2)*3.2),end=step(t,.64,.96);
      rise(c,s,t,'rope',-4*sin(PI*cast),-18-24*cast+3*tug,
        -.13+.18*tug+.18*cast,(.97+.16*tug-.29*cast)*(1-end));
    }
    function metal(c,t,s,landing){
      // Lift the silver bead from the printed wing. Frame it in the lane
      // while the die turns, rather than making it grow with the throw.
      const [u,v]=s.feather||s.o;
      const p=step(t,0,.31),glide=step(t,.17,.72),ease=step(t,.55,.91);
      const dx=(landing?.x||0)*glide,dy=(landing?.y||0)*glide;
      const width=Math.min(25,(s.room||34)-4);
      const x=mix(u,dx,p),y=mix(v,dy-38,p)-3*sin(t*PI)+7*ease;
      const end=step(t,.58,.88);
      const size=(17+27*p+3*beat(t*2))*(1-.46*end);
      for(const sign of [-1,1]){
        const head=step(t,.17,.78),tail=step(t,.27,.96);
        if(head<=tail)continue;
        const arc=a=>[dx+sign*(9+(width-9)*sin(PI*a)),dy-36+55*a+sign*3*sin(PI*a)];
        const ps=seq(14,f=>arc(mix(tail,head,f))),w=sin(PI*(head+tail)*.5);
        stroke(c,ps,'#39251e9e',3.8*w,25);
        stroke(c,ps,'#c4c1bf',2.6*w,26);
        const [a,b]=arc(head);
        stamp(c,4,a,b,8*w,sign*.45);
      }
      c.save();c.globalAlpha*=1-end;
      if(!artwork(c,'mercury',x,y,size,.08*sin(9*t)))stamp(c,4,x,y,size*.76);
      c.restore();
      const flash=beat((t-.52)*3);
      if(flash)star(c,dx+10,dy-39,5*flash,'#fffde2');
    }
    // Lift out of the real, foreshortened UV island. The printed symbol on
    // the spent face goes dim independently, even when effects are disabled.
    function rise(c,s,t,k,x,y,r,scale=1){
      const q=step(t,0,.35),a=s.axes,cs=cos(r)*scale,sn=sin(r)*scale;
      const turn=Math.atan2(a[1],a[0]),det=a[0]*a[3]-a[1]*a[2];
      const angle=turn+Math.atan2(sin(r-turn),cos(r-turn))*q;
      const ca=cos(angle),sa=sin(angle);
      const w=Math.hypot(a[0],a[1])||1,v=det/w,sk=(a[0]*a[2]+a[1]*a[3])/w*(1-q);
      c.save();
      if(q===1)c.transform(cs,sn,-sn,cs,x,y);
      else c.transform(ca*mix(w,scale,q),sa*mix(w,scale,q),ca*sk-sa*mix(v,scale,q),sa*sk+ca*mix(v,scale,q),mix(s.o[0],x,q),mix(s.o[1],y,q));
      icon(c,k);c.restore();
    }
    function breakSeal(c,t,s,item){
      // Wait over the source for a target. Selecting immediately picks up
      // this exact pose. A slow decision lets it settle back on the print.
      const size=Math.max(47,Math.min(57,(s.room||34)*1.88));
      const f=Math.min(t,1-t),u=step(f,0,.35);
      const y=-34-2*beat(t*1.4);
      rise(c,s,f,'skull',0,y,-.045,size/38.7);
      item.skull={x:mix(s.o[0],0,u),y:mix(s.o[1],y,u),size:mix(32,size,u)};
    }
    // Only split at the chosen die. The painted halves share the
    // silhouette and position of the airborne skull on the impact frame.
    function splitSeal(c,p,size){
      const hit=beat(p*2.5),angle=0,y=0;
      const crack=[[.18,-.55],[.16,-.4],[.07,-.32],[.11,-.26],[.015,-.15],
        [-.012,-.025],[.035,.033],[-.039,.135],[.01,.21],[-.02,.32],[.01,.54]];
      for(const side of [-1,1]){
        const open=step(p,0,.59),k=1-.42*p*p;
        c.save();c.translate(side*(6*open+6*p),y-9*beat(p)+23*p*p);
        c.rotate(angle+side*(.2*open+.46*p*p));c.scale(k,k);
        c.beginPath();c.moveTo(side*size,-size);
        for(const [x,y] of crack)c.lineTo(size*x,size*y);
        c.lineTo(side*size,size);c.closePath();c.clip();
        if(!artwork(c,'skull',0,0,size))stamp(c,10,0,0,size*.87);
        c.restore();
      }
      if(hit>0){
        stroke(c,crack.slice(1,10).map(([a,b])=>[size*a,size*b+y]),'#4a281c',2.5*hit,29);
        stroke(c,crack.slice(1,9).map(([a,b])=>[size*a+1,size*b+y]),ivory,1.3*hit,34);
      }
      flecks(c,0,y+1,p,'#f3d2a7',8,5,19);
    }
    function guard(c,t,s){
      // Follow the projected bevel from the lowest point, stopping at the
      // crest. Each half is walked by distance so the turn at a corner is
      // as fast as a straight edge, even for skewed/rotated dice.
      const draw=step(t,.035,.39),hit=beat((t-.41)*4.2),release=step(t,.72,.99);
      const a=step(t,.015,.22)*(1-release);
      const path=wardRim(s.hull,3.5+1.3*hit+2*release);
      const crest=path[0].at(-1);
      if(a>0)for(const [i,points] of path.entries()){
        const end=Math.max(2,Math.round(points.length*draw));
        const ps=points.slice(0,end);
        c.save();c.globalAlpha*=a;
        stroke(c,ps,'#38201ae6',5,57+i);
        stroke(c,ps,'#3b5148',3.7,58+i);
        stroke(c,ps.map(([x,y])=>[x+(i?.55:-.55),y-.4]),'#e5ae5e',1.84,60+i);
        const j=Math.floor((1-step(t,.4,.79))*ps.length);
        if(t>.4&&t<.79)stroke(c,ps.slice(Math.max(0,j-6),j+6),ivory,2.7,57);
        c.restore();
      }
      const room=Math.max(0,(s.room||40)-22);
      const x=Math.max(-room,Math.min(room,crest[0]*.57));
      const y=crest[1]-10+3*hit-7*release;
      rise(c,s,t,'shield',x,y,-.035-.09*hit,1.16-.075*hit-.22*release);
      // The two lengths of brass meet at the foot of the shield.
      // Use their real intersection, including on a steeply turned die.
      const spark=beat((t-.365)*5.1);
      if(spark)star(c,crest[0],crest[1],7.4*spark);
      flecks(c,crest[0],crest[1]-1,(t-.395)*2.9,'#f3d29a',12,4,13);
    }
    function smoke(c,t,s){
      // The printed swirl stays on the face. The mist spills down both
      // shoulders, then trails off across the wood below the die.
      const [x,y]=s.o;
      const roll=step(t,.02,.73),curl=step(t,.12,.95);
      const body=step(t,0,.2)*(1-step(t,.43,.94));
      const lip=step(t,.09,.32)*(1-step(t,.61,1));
      dab(c,'drift',x+3-9*roll,y-3+10*roll,25+35*roll,.81*body,-.18+.27*roll);
      dab(c,'haze',x-5+14*curl,y+3+15*curl,18+39*curl,.77*lip,.19-.32*curl,-1);
      dab(c,'drift',x+12-22*curl,y+16+7*curl,30+23*curl,.49*lip,.14*curl,-1);
    }
    function snuff(c,t,s){
      // Coordinates in the atlas track the tip of the wick, the flame's
      // base and the open mouth of the bell. All three meet on this point.
      const [x,y]=s.o,h=step(t,0,.16),closed=step(t,.265,.452),exit=step(t,.55,.81);
      const show=step(t,0,.08)*(1-step(t,.81,1));
      const wick=y-20.4*h,fire=1-step(t,.355,.45);
      c.save();c.globalAlpha*=show;
      // A wax puddle pools on the tilted upper face before the candle
      // rises. It covers the original snuffer print, even on a bank tile.
      const flow=step(t,0,.135);
      if(flow>0){
        c.save();c.transform(...s.axes,x,y);c.scale(flow,flow);
        const pool=seq(43,u=>{
          const a=2*PI*u,r=19.65+1.1*sin(5*a)+1.4*cos(7*a+.8)+.9*sin(3*a);
          return [r*cos(a),r*sin(a)];
        });
        path(c,pool.map(([a,b])=>[a,b+1.6]),'#ab6125','#55331e',1.5);
        path(c,pool,'#e5a953','#734223',1.1);
        // Sample the edge of the same candle for warm, brushed dabs on
        // the puddle. A soft contact shadow ties the upright wax to it.
        const sheet=typeof window!=='undefined'&&window.FarkSigns?.hearth?.();
        if(sheet){
          c.save();c.clip();c.globalAlpha*=.54;
          c.drawImage(sheet,80,177,77,30,-23,-23,46,46);c.restore();
        }
        stroke(c,pool.slice(3,15),'#ffde9c',2.6,44);
        stroke(c,pool.slice(19,28),'#ffedbb',2,49);
        stroke(c,pool.slice(35,42),'#b96526',2.2,45);
        c.restore();
        const shadow=c.createRadialGradient(x,y,1,x,y+1,17);
        shadow.addColorStop(0,'#542408b8');shadow.addColorStop(1,'#762d0400');
        c.fillStyle=shadow;c.fillRect(x-18,y-18,36,37);
      }
      if(h&&fire>0)light(c,x,wick-7,18*h,'#fbb646',.28*fire);
      dab(c,'wax',x,wick,27.5*h);
      if(fire>0){
        const height=(17+1.6*sin(23*t))*h*fire;
        dab(c,'flame',x,wick+1,height,1,-.14+.1*sin(t*23));
      }
      // Hold the lit candle for a beat. Let the brass descend on an arc,
      // seal the wick and tilt away. The last curl outlives the brass.
      const appear=step(t,.095,.246),p=1-closed;
      const side=x<=0?1:-1;
      const bellX=x+side*(p*(3+9*(1-appear))+exit*16);
      const bellY=wick+2.5-p*(26+3*appear)-exit*24-3*sin(PI*exit);
      const w=step(t,.57,.95);
      // Smoke escapes under the brass rim as it lifts. It must stay behind
      // the bell even at a low frame rate or during a shortened bank.
      if(w>0)dab(c,'wisp',x-4*w*side,wick+1-9*w,7+23*w,step(t,.57,.75),-.08-.16*w,side);
      dab(c,'bell',bellX,bellY,22.8,appear*(1-exit*exit),side*(.21*p+.31*exit),side);
      c.restore();
    }
    function tithe(c,t,s,actor){
      // One die, one coin. Bring its painted rim edge-on once and let it
      // join the receipt as that leaves for the correct purse.
      const dir=actor==='o'?-1:1;
      if(t<=.35){rise(c,s,t,'coin',0,-30,-dir*.12,1.05);return;}
      const p=step(t,.35,.93),turn=Math.cos(PI*p),jump=beat(p);
      const x=dir*12*p,y=-30-9*p-9*jump;
      const width=.13+.87*Math.abs(turn);
      const size=40.64*(1-.44*p);
      c.save();c.globalAlpha*=1-step(t,.65,.95);
      if(!artwork(c,'coin',x,y,size,dir*(.38*p-.12),width))toss(c,x,y,p,size*.86);
      if(jump>.3)star(c,x+.5,y-.31*size,6*jump**5,ivory);
      c.restore();
    }
    function load(c,t,s,k){
      const drop=step(t,.06,.37),hit=beat((t-.37)*5),lift=beat((t-.37)*2.7);
      const [x,y]=s.o,show=step(t,.02,.2)*(1-step(t,.68,.99));
      const [a,b]=k==='flint'?s.pips.slice(-1)[0]:[x,y];
      if(k==='iron'){
        // Centre pip is the rivet. The hammer pivots on its wooden grip.
        stamp(c,37,a-18,b+14,38*show,-.63+1.38*drop-.63*lift,1,.5,.92);
      }else if(k==='flint'){
        const sweep=step(t,.11,.53);
        const u=mix(s.edge[0][0],s.edge[1][0],sweep),v=mix(s.edge[0][1],s.edge[1][1],sweep);
        stamp(c,40,u-6,v-9,21*show,.31-1.33*sweep);
        stroke(c,seq(9,f=>[u-f*18,v+f*7]),gold,3.7*hit);
        flecks(c,u,v,(t-.3)*1.6,gold,14,10,32);star(c,u,v,11*hit);
        return;
      }else{
        oval(c,x,y,11*drop,4*drop,'#2414126e');
        stamp(c,41,x,y-37*(1-drop)-5*lift,29*show,.24*(1-drop),1,.5,.93);
        for(const i of [-1,1]){
          const q=step(t,.35,.8);
          stamp(c,45,x+i*(9+12*q),y-3*hit,12*beat(q),i*.17,i);
        }
        return;
      }
      star(c,a,b,13*hit);flecks(c,a,b,(t-.35)*1.85,gold,3,8,27);
      for(const [px,py] of s.pips){
        const q=beat((t-.37-Math.hypot(px-x,py-y)*.008)*3.8);
        if(q)oval(c,px,py,3.5*q,2.9*q,ivory);
      }
    }
    function stitch(c,t,s){
      const [a,b]=s.edge,p=step(t,.08,.78),n=5;
      for(let i=0;i<n;i++){
        const u=i/n,v=u+Math.min(.126,Math.max(0,p-u));
        if(v<=u)break;
        const a1=[mix(a[0],b[0],u),mix(a[1],b[1],u)+2],b1=[mix(a[0],b[0],v),mix(a[1],b[1],v)-3];
        line(c,[a1,b1],ink,3.8);line(c,[a1,b1],ivory,2.2);
      }
      const x=mix(a[0],b[0],p),y=mix(a[1],b[1],p),up=sin(p*n*PI)**2;
      const h=step(t,0,.19)*(1-step(t,.76,1));
      line(c,[[x-1,y+1],[x+3,y-10-up*5]],ink,h*3.3+.01);
      line(c,[[x-1,y+1],[x+3,y-10-up*5]],'#d4e8ed',h*1.85+.01);
      stroke(c,seq(12,f=>[x+3-17*f,y-10-5*up-6*sin(f*PI)]),gold,h*2.6);
      stamp(c,31,x+4,y-16-6*up,21*h,.2*up);
      flare(c,...b,(t-.69)*3.5);
    }
    function square(c,t,s){
      for(let j=0;j<4;j++){
        const a=s.corners[j],q=step(t,j*.063,.32+j*.063);
        if(!q)continue;
        const edge=i=>{const b=s.corners[(j+i)%4];return [mix(a[0],b[0],.46*q),mix(a[1],b[1],.46*q)];};
        const angle=PI/2*j+.8*sin(PI*q);
        line(c,[edge(3),a,edge(1)],'#373422',5*q);
        line(c,[edge(3),a,edge(1)],'#ffce60',3*q);
        stamp(c,0,...a,13*q,angle);
      }
      star(c,...s.o,14*beat((t-.3)*2.4));
    }
    function fang(c,t,s){
      const q=step(t,.14,.37),up=beat((t-.37)*1.9),k=step(t,.01,.18)*(1-step(t,.62,.97));
      for(const side of [-1,1]){
        const x=s.o[0]+9*side,y=s.o[1]+2;
        stamp(c,18,x,y-25*(1-q)-15*up,26*k,-.42*side,side,.13,.9);
        if(t>.35){
          const pts=seq(9,u=>[x+u*5,y-7+u*14*ease((t-.35)*4)]);
          stroke(c,pts,ink,5);stroke(c,pts,'#f26841',2.6);
        }
      }
      flecks(c,...s.o,(t-.36)*2,ivory,7,5,19);
    }
    function barter(c,t,s,info){
      const p=step(t,.185,.795),spin=sin(PI*p),dir=info.fromRival?-1:1;
      const reach=dir*Math.min(69,info.reach||69);
      c.save();c.globalAlpha*=1-step(t,.18,.4);
      rise(c,s,t,'swap',0,-reach*.44,dir*.18,.94);c.restore();
      // Both stamps pass on their own side of a single lane. Follow the
      // outgoing and incoming paints all the way to their resting places.
      for(const side of [-1,1]){
        const outward=side>0;
        const path=q=>[s.o[0]*(1-(outward?q:1-q))+
          side*dir*Math.min(16,(s.room||34)-13)*sin(PI*q),
          s.o[1]-reach*(outward?q:1-q)-4*sin(PI*q)];
        const [x,y]=path(p),depth=outward?p:1-p;
        const gather=step(t,outward?.115:.195,outward?.31:.36);
        const land=1-step(t,outward?.71:.82,outward?.91:1);
        const size=(1.56-.4*depth)*gather*land*(1+.12*beat((t-.76)*5.6));
        if(size<.03)continue;
        if(spin>.03){
          const tail=seq(13,f=>path(cl(p-.17*(1-f))));
          stroke(c,tail,ink,3.7*spin);
          stroke(c,tail,outward?'#edac50':'#94c9af',1.95*spin);
        }
        const paint=side>0?info.outgoing:info.incoming;
        at(c,x,y,dir*side*(-.10+spin*.44),size,()=>{
          if(tradeDie)tradeDie(c,paint);else stamp(c,19,0,0,24);
        });
      }
    }
    function ledger(c,t,s){
      const [x,y]=s.o,q=step(t,0,.26),open=step(t,.06,.32);
      const p=cl((t-.18)*1.67),row=Math.min(2,Math.floor(p*3)),f=p*3-row;
      const by=y-16*q;
      stamp(c,43,x,by,26*q,-.04,.24+.76*open);
      if(t<.18)return;
      for(let i=0;i<=row;i++)line(c,[[x+2,by-5+i*4],[x+2+12*(i===row?f:1),by-4+i*4]],ink,1.7);
      stamp(c,14,x+2+12*f,by-5+row*4-4*beat(f),23*beat(p)**.38,.18*sin(t*31),1,.05,.94);
      if(t>.58)toss(c,x-10,by-17*beat((t-.58)*2.4),t,16*beat((t-.58)*2.4));
    }
    function hand(c,t,s,info){
      for(const side of info.neighbors){
        const [x,y]=s.o,[dx,dy]=info.targets[side]||[side*42,-6];
        const f=step(t,.15,.76),flip=beat((t-.12)*1.52);
        const lift=step(t,0,.24)*(1-step(t,.61,.96));
        stamp(c,34,x+side*9*lift,y-4*lift,21*lift,-side*.45*flip,.85*side);
        const px=mix(x+side*10,dx,f),py=mix(y-9,dy,f)-20*flip;
        if(f>0)toss(c,px,py,f,16*step(t,.15,.26)*(1-step(t,.76,.91)));
        star(c,dx,dy,10*beat((t-.69)*3.4));
      }
    }
    function stride(c,t,s,dir){
      const y=Math.max(...s.hull.map(p=>p[1]));
      for(let i=0;i<2;i++){
        const q=cl((t-.22*i)*1.34),f=beat(q);
        if(f<.01)continue;
        const x=dir*(-13+i*15+8*q);
        stamp(c,29,x,y-14*f+2,16*f**.48,dir*(.6*q-.37),dir);
        const dust=beat((q-.53)*2.3);
        stamp(c,45,x-11*dir,y,9*dust,0,-dir);
        stroke(c,seq(9,u=>[x-9*dir-13*u*dir,y-11*f+u*4]),'#e7bb78',2.5*f);
      }
    }
    function debt(c,t,s){
      const [x,y]=s.o,p=step(t,0,.22)*(1-step(t,.8,1));
      for(let i=-1;i<2;i++){
        const q=cl((t-.1*(i+1))*1.86);
        if(q>0&&q<1)toss(c,x+i*12*(1-q),y-20-13*sin(q*PI)+17*q*q,q,17*beat(q)**.37);
      }
      const hit=beat((t-.57)*4.6);
      stamp(c,42,x,y-4*hit,31*p,.12*sin(t*14),1+.19*hit);
      flecks(c,x,y-8,(t-.58)*2.8,gold,4,5,14);
    }
    // A stronger mark answers its own first accent. No second game event.
    function answer(c,k,t,caught){
      const p=cl((t-.47)*2.12),f=beat(p);
      if(p<=0||p>=1)return;
      if(k==='coin')toss(c,-12+20*p,-25-18*f,p,18*f**.52);
      if(k==='shield')flare(c,12*f-6,-38+12*p,p,7);
      if(k==='rope'){
        // Kindred gives the knot a second tug without drawing a second sign.
        const y=caught?11:-32;
        for(const dir of [-1,1])stroke(c,[[dir*18,y],[dir*(18+6*f),y-5*f]],ivory,2*f);
      }
      if(k==='mist')dab(c,'haze',16-26*p,4-17*p,31*f,.8,-.4*f);
      if(k==='snuff')dab(c,'wisp',8*f,-15-22*p,23*f,.72,.54*f);
    }
    function impact(c,k,t,s,direction){
      const dir=direction||1,x=s.o[0],y=s.o[1]-18;
      const swing=step(t,.01,.25),out=step(t,.34,.96),hit=beat((t-.235)*4.2);
      const a=x+dir*(23-19*swing+11*out),b=y-15+17*swing-10*out;
      const h=step(t,0,.135)*(1-out);
      // Pull a single brush behind the tool, with a short recoil on contact.
      const follow=beat(cl(t/.54)),side=dir*(k==='slip'?-1:1);
      if(follow>.01&&k!=='flask'){
        const trail=seq(13,u=>[a+side*(u*12+2),b-2-11*u+7*u*u-6*hit]);
        stroke(c,trail,ink,3*follow);
        stroke(c,trail,k==='recast'?'#92c5c3':ivory,1.7*follow);
      }
      if(k==='nudge')stamp(c,34,a,b,28*h,dir*(.74-.72*swing),-dir);
      if(k==='bump')stamp(c,37,a,b,35*h,dir*(1.12-1.7*swing+.71*out),-dir,.5,.8);
      if(k==='slip')stamp(c,29,a,b,27*h,dir*(.14-.94*swing),-dir);
      if(k==='flask')stamp(c,23,a,b-8,29*h,dir*(-.25-1.69*swing+1.4*out),dir);
      if(k==='recast')stamp(c,14,a,b,28*h,-dir*1.3*swing,dir);
      if(hit)for(let j=0;j<3;j++){
        const v=j-.9;
        stroke(c,[[x-5*dir,y+3+v*3],[x-(7+hit*(7-j))*dir,y+3+v*(4+6*hit)]],j?ivory:gold,1.95*hit);
      }
      if(k==='flask')for(let i=0;i<3;i++){
        const u=cl((t-.19-i*.067)*2.6),f=beat(u);
        stamp(c,2,x+dir*(i-1)*7*f,y-5+17*u-7*f,(13-i*2)*f,dir*(i-1)*.42);
      }
    }
    function paint(c,item,s){
      const {kind:k,t}=item;
      // Start in the actual printed patch, then lift into the full-size
      // gesture. The surrounding shield and fog still use the whole hull.
      if(item.enchant&&s.feather&&k!=='mercury'&&!item.info?.caught)
        s={...s,o:s.feather,axes:s.axes.map(a=>a*s.printScale)};
      c.lineCap=c.lineJoin='round';
      c.globalAlpha*=cl((1-t)*5);
      if(item.info?.impact)impact(c,k,t,s,item.info.direction);
      else if(k==='sprout'||k==='bloom'||k==='trellis'||k==='luck')garden(c,t,k,s,item.seed);
      else if(k==='honey')syrup(c,t,s);
      else if(k==='sky'||k==='prism')sky(c,t,s,k==='prism');
      else if(k==='polish')polish(c,t,s);
      else if(k==='rope'&&item.info?.caught)catchDie(c,s,t,item.info.loop);
      else if(k==='mist'&&item.info?.caught){
        if(!item.host?.classList||item.host.classList.contains('fp-fogged'))veil(c,s,t);
      }
      else if(k==='rope')rope(c,t,s);
      else if(k==='mercury')metal(c,t,s,item.landing);
      else if(item.enchant&&k==='skull')breakSeal(c,t,s,item);
      else if(item.enchant&&k==='shield')guard(c,t,s);
      else if(item.enchant&&k==='coin')tithe(c,t,s,item.actor);
      else if(k==='mist')smoke(c,t,s);
      else if(k==='snuff')snuff(c,t,s);
      else if(k==='iron'||k==='flint'||k==='lead')load(c,t,s,k);
      else if(k==='stitch')stitch(c,t,s);
      else if(k==='square')square(c,t,s);
      else if(k==='fang')fang(c,t,s);
      else if(k==='ledger')ledger(c,t,s);
      else if(k==='palm'&&item.info?.targets)hand(c,t,s,item.info);
      else if(k==='stride')stride(c,t,s,item.info?.direction||1);
      else if(k==='debt')debt(c,t,s);
      else if(k==='swap'&&item.info?.outgoing&&item.info?.incoming)barter(c,t,s,item.info);
      else return false;
      if(item.info?.boost&&!item.still)answer(c,k,t,item.info.caught);
      return true;
    }
    return {icon,paint,artwork,splitSeal};
  }
  return {create,project,fallback,bank,wardRim};
})();
