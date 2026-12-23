// Cut the actual die in its local space. Each cell owns the original UVs
// on the outside and a newly exposed mineral face along every cut.
const FarkFracture=(()=>{
  'use strict';
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
  const sub=(a,b)=>add(a,mul(b,-1));
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const avg=ps=>mul(ps.reduce(add),1/ps.length);
  const unit=a=>mul(a,1/(Math.hypot(...a)||1));
  const cl=x=>Math.max(0,Math.min(1,x));
  const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
  function clip(faces,n,h){
    const out=[],cut=[];
    for(const face of faces){
      const ps=[];
      let a=face.ps.at(-1),ad=dot(a,n)-h;
      for(const b of face.ps){
        const bd=dot(b,n)-h;
        if((ad<=0)!==(bd<=0)){
          const p=mix(a,b,ad/(ad-bd));
          ps.push(p);
          if(!cut.some(q=>Math.hypot(...sub(p,q))<1e-7))cut.push(p);
        }
        if(bd<=0)ps.push(b);
        a=b;ad=bd;
      }
      if(ps.length>=3)out.push({...face,ps});
    }
    if(cut.length>=3){
      const mid=avg(cut),x=unit(sub(cut[0],mid)),y=cross(n,x);
      const angle=p=>Math.atan2(dot(sub(p,mid),y),dot(sub(p,mid),x));
      out.push({n,ps:cut.sort((a,b)=>angle(a)-angle(b))});
    }
    return out;
  }
  function split(basis,seed){
    function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    const cube=Object.entries(basis).map(([id,[u,v,n]])=>({id:+id,u,v,n,
      ps:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>mul(add(n,add(mul(u,i),mul(v,j))),.5))}));
    const sites=Array.from({length:9},(_,i)=>[1,2,4].map(j=>i===8?.2*rnd()-.1:
      (i&j?1:-1)*(.075+.39*rnd())));
    // A skewed fracture avoids the four-square seams of an octant grid.
    const tilt=.32+.34*rnd();
    for(const p of sites){
      const [x,y,z]=p;
      p[0]=x*.78-y*tilt*.55;p[1]=y*.78-z*tilt*.55;p[2]=z*.78+x*tilt*.55;
    }
    return sites.map((p,i)=>{
      let faces=cube;
      for(const q of sites)if(q!==p){
        const n=unit(sub(q,p));
        faces=clip(faces,n,dot(n,avg([p,q])));
      }
      const center=avg(faces.flatMap(f=>f.ps));
      return {faces,center,axis:unit([rnd()-.5,rnd()-.5,rnd()-.5]),
        spin:(rnd()>.5?1:-1)*(1.8+5*rnd()),lift:.37+.6*rnd(),speed:1.41+1.69*rnd(),
        lag:.066+.085*rnd(),flight:.32+.26*rnd(),twist:(rnd()-.5)*.67,idx:i};
    });
  }
  function capture(sys,d,material,b){
    const rect=sys.mount.getBoundingClientRect();
    if(!(rect.width*b.w>0)||!d.obj.visible)return null;
    d.obj.updateWorldMatrix(true,false);
    const project=p=>new THREE.Vector3(...p).applyMatrix4(d.obj.matrixWorld).project(sys.cam);
    const center=project([0,0,0]),scale=24/(rect.width*b.w);
    const axes=[[1,0,0],[0,1,0],[0,0,1]].map(p=>project(p).sub(center));
    const x=axes.map(a=>a.x*rect.width*scale),y=axes.map(a=>a.y*rect.height*scale);
    const z=mul(unit(cross(x,y)),(Math.hypot(...x)+Math.hypot(...y))*.5);
    if(!(Math.hypot(...z)>1))return null;
    const view=p=>[dot(x,p),dot(y,p),dot(z,p)];
    let image;
    d.obj.traverse(o=>{if(o.material?.userData?.baseMap)image=o.material.map?.image;});
    const seed=Math.floor(713*b.x+3117*b.y+_cues.now());
    const pieces=split(sys.FACE,seed);
    // Split long edges at the roundover so the cut follows the same shoulder
    // as the live mesh. Leave the face bases alone for UV projection.
    for(const part of pieces)for(const face of part.faces){
      const points=face.ps;
      face.ps=points.flatMap((p,i)=>{
        const q=points[(i+1)%points.length];
        const steps=Math.ceil(Math.hypot(...sub(p,q))*11);
        return Array.from({length:steps},(_,k)=>FarkBone.rounded(mix(p,q,k/steps)));
      });
    }
    return {pieces,view,image,material,seed,
      cx:((center.x+1)*.5-b.x)*48/b.w,cy:((1-center.y)*.5-b.y)*rect.height*scale*2,
      left:48*b.x/b.w,right:48*(1-b.x)/b.w};
  }
  function poly(c,points){
    c.beginPath();for(const p of points)c.lineTo(p[0],-p[1]);c.closePath();
  }
  function tint(c,color,a){
    const alpha=c.globalAlpha;c.globalAlpha*=cl(a);c.fillStyle=color;c.fill();c.globalAlpha=alpha;
  }
  function facet(c,f,points,n,project,art,palette,open){
    const dark=art.material==='obsidian',edge=dark?'#100e18':'#371e18';
    const light=cl(.5*n[1]-.33*n[0]+.19*n[2]+.24);
    poly(c,points);
    c.fillStyle=dark?'#191820':palette[0];c.fill();
    if(f.id&&art.image?.width){
      const corner=mul(sub(sub(f.n,f.u),f.v),.5),a=project(corner);
      const u=sub(project(add(corner,f.u)),a);
      const v=sub(project(add(corner,f.v)),a);
      const w=art.image.width/3,h=art.image.height/2,m=1/64;
      c.save();c.clip();
      c.transform(u[0],-u[1],-v[0],v[1],a[0]+v[0],-a[1]-v[1]);
      c.drawImage(art.image,((f.id-1)%3+m)*w,(Math.floor((f.id-1)/3)+m)*h,w*(1-2*m),h*(1-2*m),0,0,1,1);
      c.restore();
      tint(c,'#130f1a',.56*(1-light));
      tint(c,dark?'#bfb4dd':'#fff4bf',.22*light*open);
    }else{
      tint(c,dark?'#b582ce':palette[2],.16+.72*light);
      tint(c,dark?'#e8a5ff':'#ffd388',.74*(1-open));
    }
    const mid=avg(points);
    // Broad facets and a broken sliver of polished edge.
    c.save();c.clip();
    poly(c,[points[0],mid,...points.slice(Math.ceil(points.length*.32))]);
    tint(c,'#150f1e',.28*open);
    const a=points[0],b=points[Math.floor(points.length*.23)],rim=dark?'#ffe6ff':'#fff5cc';
    poly(c,[a,b,mix(b,mid,.18),mix(a,mid,.42)]);
    tint(c,rim,open*(.12+.59*light));
    c.restore();
    poly(c,points);
    c.strokeStyle=edge;c.lineWidth=.22+1.19*open;c.stroke();
    if(open<.94){
      const alpha=c.globalAlpha;c.globalAlpha*=Math.sin(Math.PI*open);
      c.strokeStyle=dark?'#ecc2ff':'#fff6c6';c.lineWidth=1.06;c.stroke();c.globalAlpha=alpha;
    }
  }
  function paint(c,art,t,palette){
    const {view,pieces,cx,cy,seed}=art;
    const open=cl((t+.009)*3.24),alpha=c.globalAlpha;
    c.translate(cx,cy);c.lineJoin='round';
    const draws=[];
    for(const part of pieces){
      const {center,axis,lag,flight,idx}=part,base=view(center);
      const f=Math.max(0,t-lag)/flight;
      const u=Math.min(1,f/1.58),travel=1-(1-u)**2;
      const jump=f<1?4*f*(1-f):f<1.44?3.2*(f-1)*(1.44-f):0;
      const fade=cl((1.69-f)*3.3)*cl((1-t)*6);
      if(!fade)continue;
      const size=(1+.23*Math.sin(Math.PI*cl(f*1.35)))*Math.sqrt(fade);
      const angle=(travel+.06*jump)*part.spin,co=Math.cos(angle),si=Math.sin(angle);
      const turn=p=>view(add(add(mul(p,co),mul(cross(axis,p),si)),mul(axis,dot(axis,p)*(1-co))));
      const dx=base[0]*part.speed+part.twist*41;
      const x=base[0]+travel*Math.max(-art.left+11-cx-base[0],Math.min(art.right-11-cx-base[0],dx));
      const floor=(15-base[1]*1.65+base[2]*1.72);
      const y=base[1]*(1-travel)-floor*travel+part.lift*jump*43;
      const project=p=>add([x,y,base[2]*(1+travel)],mul(turn(sub(p,center)),size));
      c.globalAlpha=alpha*fade*(.30-.19*jump);
      c.fillStyle='#220e0b';c.beginPath();c.ellipse(x+2,19+(floor-12)*travel,12*size,4.2*size,.13,0,Math.PI*2);c.fill();
      for(const face of part.faces){
        const normal=unit(turn(face.n));if(normal[2]<.009)continue;
        const points=face.ps.map(project);
        draws.push({face,normal,points,project,fade,z:avg(points)[2]});
      }
    }
    for(const d of draws.sort((a,b)=>a.z-b.z)){
      c.globalAlpha=alpha*d.fade;
      facet(c,d.face,d.points,d.normal,d.project,art,palette,open);
    }
    for(let i=0;i<22;i++){
      const f=cl((t-.08)/(.33+(i%7)*.066));if(!f||f>=1)continue;
      const a=seed+2.4*i,r=(15+i%5*7)*(1+f),s=(i%3?2:4)*(1-f*f);
      c.globalAlpha=alpha*cl(f*7);c.save();
      c.translate(Math.cos(a)*r,Math.sin(a)*r*.7-95*f*(1-f)+24*f*f);
      c.rotate(a+f*5);c.fillStyle=i%3?'#ffcd67':palette[0];
      c.beginPath();c.moveTo(-s,-s);c.lineTo(.7*s,-.6*s);c.lineTo(.3*s,1.8*s);c.fill();
      c.restore();
    }
  }
  return Object.freeze({capture,paint,split});
})();
if(typeof module!=='undefined')module.exports=FarkFracture;
