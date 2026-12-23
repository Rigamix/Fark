// Worn bone, shared between the match, tray and inspect view. Same unit cube,
// face bases and atlas islands as the other dice. Simulation stays independent.
const FarkBone=(()=>{
  'use strict';
  let mesh;
  // One profile for the shell, its outline and the fractured surface.
  function rounded(p){
    const q=p.map(a=>Math.min(.36,Math.max(-.36,a)));
    const d=p.map((a,k)=>a-q[k]),len=Math.hypot(...d);
    if(len<=.14)return p;
    const N=d.map(a=>a/len);
    const r=.14-Math.abs(N[0]*N[1]*N[2])*(.12+.018*Math.sin(8*p[0]-3*p[1]+6*p[2]));
    return q.map((a,k)=>a+r*N[k]);
  }
  function geometry(T,faces){
    if(mesh)return mesh;
    const g=new T.BufferGeometry(),pos=[],norm=[],uv=[],index=[];
    const knots=[-.5,-.47,-.438,-.397,-.36,-.18,0,.18,.36,.397,.438,.47,.5],n=knots.length;
    for(const [id,[u,v,w]] of Object.entries(faces)){
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const p=w.map((a,k)=>a*.5+knots[i]*u[k]+knots[j]*v[k]);
        const q=p.map(a=>Math.min(.36,Math.max(-.36,a)));
        const d=p.map((a,k)=>a-q[k]),len=Math.hypot(...d);
        const N=d.map(a=>a/len);
        const P=rounded(p);
        const V=N.map((a,k)=>a+.24*P[k]);
        const vl=Math.hypot(...V);
        const a=pos.length/3;
        pos.push(...P);norm.push(...V.map(t=>t/vl));
        const coord=dir=>dir.reduce((s,t,k)=>s+t*P[k],0)*.96875;
        uv.push(((id-1)%3+.5+coord(u))/3,(Math.floor((id-1)/3)+.5-coord(v))/2);
        if(i&&j)index.push(a-n-1,a-n,a,a-n-1,a,a-1);
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
    g.computeBoundingSphere();mesh=g;return g;
  }
  // Glaze, pale pips, strength of the broad reflected brush stroke.
  // The same underpainting, corner wear and flat pip spacing are used throughout.
  const dyes={
    bone:['',0,.02],silver:['#9cabbe',0,.25],iron:['#697484',1,.11],
    flint:['#aa8463',0,.03],lead:['#646075',1,.04],amber:['#e58931',0,.16],
    jade:['#478577',1,.08],jade2:['#75ab79',0,.10],jade3:['#abc985',0,.11],
    brass:['#be8239',0,.18],crystal:['#b4ced5',0,.17],ruby:['#a53945',1,.15],
    obsidian:['#382b45',1,.09],starstone:['#394f86',1,.10],
    vagabond:['#b54d35',1,.03],lucky:['#edb447',0,.14],
    grogs_tooth:['#d6bf8c',0,.02],mabels_thimble:['#935936',1,.18],
    finnicks_palm:['#d38264',0,.04],corvus_ledger_d:['#34446b',1,.08],
    brutus_shield:['#546978',1,.17],aldrics_square:['#22625c',1,.06],
    whispers_fang:['#7b303a',1,.08],ambrose_weight:['#b79250',0,.15]
  };
  function dye(mat,tint){
    if(dyes[mat])return dyes[mat];
    if(tint==null)return dyes.bone;
    return ['#'+tint.toString(16).padStart(6,'0'),((tint>>8)&255)<110,.04];
  }
  // One Lambert program. Split the light into two broad planes with a
  // feathered edge. A broken, moving brush of window light catches the
  // shoulder, never the dark pip cavities. Keep table light downstream.
  const clock={value:0};
  function update(ms){clock.value=(ms*.001)%(Math.PI*200);}
  function material(T,mat,map,col){
    const m=new T.MeshLambertMaterial({map,color:new T.Color(map?0xffffff:col)});
    const sheen={value:dye(mat,col)[2]};
    m.onBeforeCompile=shader=>{
      shader.uniforms.fkBrush=sheen;shader.uniforms.fkLampTime=clock;
      shader.vertexShader='varying vec3 fkClay;\n'+shader.vertexShader.replace(
        '#include <defaultnormal_vertex>','#include <defaultnormal_vertex>\nfkClay=normalize(transformedNormal);');
      shader.fragmentShader='varying vec3 fkClay;uniform float fkBrush,fkLampTime;\n'+shader.fragmentShader.replace(
        '#include <map_fragment>',`#include <map_fragment>
        vec3 nClay=normalize(fkClay);
        float planeClay=smoothstep(.43,.63,dot(nClay,vec3(-.44,.56,.70)));
        vec3 clay=diffuseColor.rgb;
        float washClay=dot(clay,vec3(.3,.56,.14));
        float lampClay=.19*sin(fkLampTime*1.10)+.055*sin(fkLampTime*1.90);
        float sweepClay=nClay.x-(.44+.12*lampClay)*nClay.y+.40+washClay*.09+lampClay;
        float brushClay=1.-smoothstep(.066,.118,abs(sweepClay));
        diffuseColor.rgb*=mix(vec3(.86,.83,.83),vec3(.985),planeClay);
        diffuseColor.rgb+=fkBrush*brushClay*vec3(1.,.94,.77)*smoothstep(.031,.115,washClay)*(1.-smoothstep(.64,.94,washClay));`);
    };
    m.customProgramCacheKey=()=>'fark-wash-1';
    return m;
  }
  const fallback=new Map();
  function cssFaces(mat,faces,P,tint){
    const key=mat+'|'+(faces||[]).join('');
    if(!fallback.has(key)){
      const c=document.createElement('canvas');c.width=c.height=144;
      const ctx=c.getContext('2d');
      fallback.set(key,Array.from({length:6},(_,i)=>{
        ctx.fillStyle='#e9d4b6';ctx.fillRect(0,0,144,144);
        face(ctx,0,0,144,144,i+1,i,P,mat,tint,(!faces||faces.includes(i+1))&&!(i===5&&/^jade\d?$/.test(mat)));
        return c.toDataURL();
      }));
    }
    return fallback.get(key);
  }
  function pip(c,x,y,r,angle,light){
    c.beginPath();c.ellipse(x,y,r,r*.982,angle,0,Math.PI*2);
    c.fillStyle=light?'#ffedcd':'#2f201c';c.fill();
  }
  function face(c,x,y,w,h,value,variant,P,mat="bone",tint,has=true){
    c.save();c.translate(x,y);c.scale(w/256,h/256);
    let seed=37849*value+variant*17913;
    function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    // Keep the grain of the original painting under the cream glaze.
    c.fillStyle='#e7cfacb0';c.fillRect(0,0,256,256);
    const cream=c.createRadialGradient(104,99,22,128,128,150);
    cream.addColorStop(0,'#f4e6cc85');cream.addColorStop(.77,'#ead9ba6a');
    cream.addColorStop(1,'#bf955d42');c.fillStyle=cream;c.fillRect(0,0,256,256);
    const [colour,light]=dye(mat,tint);
    if(colour){
      // Tint the blank before adding ink so an ivory pip stays ivory.
      c.fillStyle=colour+'eb';c.fillRect(0,0,256,256);
    }
    // Dry, tapered brush marks and worn corners stay attached to their face.
    for(let i=0;i<46;i++){
      const a=rand()*216+20,b=rand()*208+24,s=6+rand()*29;
      c.save();c.translate(a,b);c.rotate(-.38+.57*rand());
      c.beginPath();c.moveTo(-s*.5,0);c.quadraticCurveTo(-.25*s,-.22*s,s*.6,-s*.09);
      c.lineTo(s*.14,s*.04);c.lineTo(s*.31,s*.09);c.lineTo(-s*.36,s*.14);
      c.fillStyle=i%3?'#87644427':'#fffde43d';c.fill();c.restore();
    }
    for(let i=0;i<160;i++){
      const a=10+rand()*236,b=10+rand()*236,s=i<13?2+rand()*9:.4+rand()*1.8;
      c.fillStyle=i<13?'#95684255':i%4?'#71482759':'#fff8e5aa';
      c.beginPath();c.moveTo(a-s,b);c.lineTo(a-s*.2,b-s*.46);c.lineTo(a+s,b-s*.19);
      c.lineTo(a+s*.4,b+s*.41);c.lineTo(a,b+s*.34);c.fill();
    }
    for(let j=0;j<4;j++){
      c.save();c.translate(128,128);c.rotate(Math.PI*.5*j);c.translate(-128,-128);
      for(let i=0;i<5;i++){
        const a=25+rand()*176,b=9+rand()*13,s=5+rand()*29;
        c.fillStyle=i%2?'#fff6dca3':'#7a513870';
        c.beginPath();c.moveTo(a,b+4);c.quadraticCurveTo(a+6,b-2,a+s,b);
        c.quadraticCurveTo(a+5,b+1,a,b+4);c.fill();
      }
      c.beginPath();c.moveTo(15,65);c.quadraticCurveTo(18,10,68,16);
      c.quadraticCurveTo(22,17,15,65);c.fillStyle='#663e297e';c.fill();
      c.restore();
    }
    // Keep flat dots inside the flatter part of the rounded face.
    c.fillStyle=colour?'#4420240a':'#53362243';c.fillRect(0,0,256,256);
    const center=i=>128+(P.GRID[i]-.5)*221;
    if(!has){
      c.fillStyle=light?'#fff1cc':'#382218';c.font='bold 154px Georgia,serif';
      c.textAlign='center';c.textBaseline='middle';c.fillText('?',128,133);
    }else for(const [i,j] of P.LAY[value])pip(c,center(i),center(j),256*P.R*.935,(rand()-.5)*.47,light);
    c.restore();
  }
  return {geometry,face,rounded,material,dye,cssFaces,update};
})();
if(typeof module!=='undefined')module.exports=FarkBone;
