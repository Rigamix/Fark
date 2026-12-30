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
    const g=new T.BufferGeometry(),pos=[],planes=[],norm=[],uv=[],index=[];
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
        planes.push(...w);pos.push(...P);norm.push(...V.map(t=>t/vl));
        const coord=dir=>dir.reduce((s,t,k)=>s+t*P[k],0)*.96875;
        uv.push(((id-1)%3+.5+coord(u))/3,(Math.floor((id-1)/3)+.5-coord(v))/2);
        if(i&&j)index.push(a-n-1,a-n,a,a-n-1,a,a-1);
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('fkPlane',new T.Float32BufferAttribute(planes,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
    g.computeBoundingSphere();mesh=g;return g;
  }
  // Glaze, pale pips, strength of the broad reflected brush stroke.
  // The same underpainting, corner wear and flat pip spacing are used throughout.
  const dyes={
    bone:['',0,.02],silver:['#9cabbe',0,.19],iron:['#697484',1,.11],
    flint:['#aa8463',0,.03],lead:['#646075',1,.04],amber:['#df7719',0,.16],
    jade:['#48836b',1,.08],jade2:['#75ab79',0,.10],jade3:['#abc985',0,.11],
    brass:['#be8239',0,.18],crystal:['#a2c6d8',0,.17],ruby:['#a53945',1,.15],
    obsidian:['#2b203a',1,.15],starstone:['#394f86',1,.10],
    vagabond:['#af3530',1,.13],lucky:['#edb447',0,.14],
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
  // Transmission, the light scattered back through the material, and
  // the tint it leaves on the table. Pigment and light are independent.
  const glass={
    amber:[.34,[1,.54,.038],'#ffb636'],crystal:[.39,[.53,.94,1],'#8cddff'],
    jade:[.13,[.25,.74,.39],'#8bc878'],jade2:[.15,[.36,.82,.29],'#a4d876'],
    jade3:[.17,[.57,.87,.38],'#c5da72'],ruby:[.23,[1,.115,.085],'#fa623b'],
    vagabond:[.22,[1,.12,.061],'#ff703c'],starstone:[.105,[.13,.35,.82],'#859dda']
  };
  const clock={value:0};
  function update(ms){clock.value=(ms*.001)%(Math.PI*200);}
  // A broad cel tone belongs to each painted plane. The highlight travels
  // across the whole projection in die widths. It never samples the vertex
  // normals, so it cannot trace the bevels or the triangles of a rounded edge.
  const vertex=`
    attribute vec3 fkPlane;
    varying vec3 fkSide;
    varying vec3 fkPaper;
    varying vec2 fkIsland;
  `;
  const contact=`
    #ifdef FK_WAGER
      // Blend across the bevel on the close-up without rounding the flat paintings.
      fkSide=normalize(normalMatrix*normal);
    #else
      fkSide=normalize(normalMatrix*fkPlane);
    #endif
    fkPaper.xy=(mat3(modelViewMatrix)*position).xy/length(modelViewMatrix[0].xyz);
    // One continuous swivel for the whole die, including across a face seam.
    fkPaper.z=normalize(normalMatrix*vec3(.78,-.34,.52)).x;
    fkIsland=uv*vec2(3.,2.);
  `;
  const frag=`
    varying vec3 fkSide;
    varying vec3 fkPaper;
    varying vec2 fkIsland;
    uniform float fkBrush,fkLampTime,fkThrough,fkBrand,fkMissing;
    uniform vec3 fkDye;
    // Protect the flat marks in atlas coordinates, even on pale crystal
    // or a die with a dark body and light dots.
    float paperMask(vec2 uv){
      vec2 cell=floor(uv),p=abs(fract(uv)-.5);
      float face=cell.x+cell.y*3.+1.;
      if(fkBrand<-.5)return smoothstep(.32,.45,max(p.x,p.y));
      if(abs(face-fkBrand)<.1)return smoothstep(.32,.45,max(p.x,p.y));
      if(mod(floor(fkMissing/exp2(face-1.)),2.)>.5)
        return smoothstep(.245,.40,length(p));
      vec2 q=fract(uv)-.5;
      float dist=1.;
      if(face==1.||face==3.||face==5.)dist=length(p);
      if(face>=4.||((face==2.||face==3.)&&q.x*q.y>0.))
        dist=min(dist,length(p-vec2(.2374)));
      if(face==6.)dist=min(dist,length(p-vec2(.2374,0.)));
      return smoothstep(.093,.114,dist);
    }
    // Two broken brushstrokes with a taper and a dry skip.
    float dab(vec2 p,float halfWidth){
      float a=p.x/halfWidth;
      float bend=p.y+.021*a*a-.013*abs(a+.27);
      float w=.029*max(0.,1.-a*a)*(.86+.14*sin(11.*a));
      return (1.-smoothstep(.72,1.02,abs(a)))*(1.-smoothstep(w,w+.015,abs(bend)));
    }
  `;
  const wash=`
    vec2 paper=fkPaper.xy;
    float inkFree=paperMask(fkIsland);
    float t=fkLampTime+fkPaper.z;
    float drift=sin(fkLampTime*1.10+fkPaper.z)*.097+.033*sin(t*1.90)+.146*fkPaper.z;
    vec2 b=mat2(.928,-.372,.372,.928)*paper;
    b-=vec2(-.13+drift,.346+drift*.24+.055*fkPaper.z);
    float glint=dab(b,.181)+.72*dab((b-vec2(.22,-.018))*vec2(1.,1.48),.054)
      +.43*dab((b+vec2(.072,.071))*vec2(1.,2.6),.096);
    float luma=dot(diffuseColor.rgb,vec3(.27,.60,.13));
    float tooth=.72+.28*smoothstep(.04,.5,luma);
    #ifdef FK_WAGER
      float keyWash=smoothstep(-.21,.86,dot(normalize(fkSide),vec3(-.33,.80,.48)));
    #else
      float keyWash=smoothstep(.17,.67,dot(fkSide,vec3(-.42,.72,.55)));
    #endif
    float cover=inkFree*smoothstep(.003,.028,luma);
    vec3 body=diffuseColor.rgb*mix(vec3(.68,.605,.585),vec3(1.105,1.066,1.015),keyWash);
    // The far lower corner fills with colour as the painted material
    // turns. Less light travels through the thick centre.
    float pool=1.-smoothstep(.055,.53,length(paper-vec2(.10+drift,-.48)));
    float band=smoothstep(.29,.34,paper.x*.27-paper.y+drift*.36+.03*sin(17.*paper.x));
    float fleck=dab((paper-vec2(.08+drift,-.44))*vec2(1.,.77),.21);
    float thin=clamp(.52+.37*pool+.11*band,0.,1.);
    float transmit=cover*fkThrough;
    body+=transmit*fkDye*(.043+1.72*pool+.46*band+.80*fleck)*tooth;
    vec3 reflectedInk=vec3(1.,.94,.76)*tooth;
    body+=cover*fkBrush*reflectedInk*(glint*1.34+.78*dab((b-vec2(.035,.015))*vec2(1.,1.65),.092));
    #ifdef FK_TRANSMUTE
      float rim=smoothstep(.23,.63,length(paper));
      float warmth=smoothstep(-.48,.46,paper.y-.38*paper.x);
      vec3 bounce=mix(vec3(.039,.106,.085),vec3(.21,.136,.048),warmth);
      body+=inkFree*(body*.29+bounce*(rim*.92+.21));
    #endif
    diffuseColor.rgb=body;
    diffuseColor.a*=1.-transmit*thin;
  `;
  function material(T,mat,map,col,faces){
    const profile=glass[mat];
    const m=new T.MeshLambertMaterial({map,color:new T.Color(map?0xffffff:col),transparent:!!profile});
    let missing=0;
    for(let i=1;i<=6;i++)if((faces&&!faces.includes(i))||(i===6&&wild(mat)))missing|=1<<(i-1);
    const ink={value:0};
    m.userData=m.userData||{};
    m.userData.fkBrand=ink;
    m.userData.transmits=!!profile;
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{fkLampTime:clock,fkBrush:{value:dye(mat,col)[2]},
        fkThrough:{value:profile?.[0]||0},fkDye:{value:profile?.[1]||[0,0,0]},fkBrand:ink,fkMissing:{value:missing}});
      shader.vertexShader=vertex+shader.vertexShader.replace('#include <defaultnormal_vertex>',
        '#include <defaultnormal_vertex>\n'+contact);
      shader.fragmentShader=frag+shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n'+wash)
        .replace('reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance',
          'diffuseColor.rgb + totalEmissiveRadiance');
    };
    m.customProgramCacheKey=()=>'fark-gouache-4';
    return m;
  }
  function poolLight(ctx,mat,x,y,size,ground,dir){
    const data=glass[mat];
    if(!data||!ground||ground.height>.24||size<2)return;
    const amount=data[0]*(1-ground.height/.24);
    // Short coloured footprint inside the existing contact shadow pass.
    ctx.save();ctx.translate(x+size*.09*dir,y+size*.23);
    ctx.scale(size*.86,size*.42);ctx.rotate(-.14*dir);
    ctx.globalAlpha=amount*.94;
    const stain=ctx.createRadialGradient(0,0,.07,0,0,.48);
    stain.addColorStop(0,data[2]);stain.addColorStop(1,data[2]+'00');
    ctx.fillStyle=stain;ctx.fillRect(-.5,-.5,1,1);
    ctx.fillStyle=data[2];ctx.globalAlpha=amount*.51;
    ctx.beginPath();ctx.moveTo(-.26,.095);ctx.quadraticCurveTo(-.085,.24,.235,.055);
    ctx.quadraticCurveTo(.125,.33,-.26,.095);ctx.fill();ctx.restore();
  }

  const fallback=new Map();
  // Keep each rollable number in its canonical cell so the physics and
  // inscriptions can address it by value. Fill unused cells with the die's
  // extra 1s, 5s, etc. Only an actual wild face gets a question mark.
  const wild=mat=>/^jade\d?$/.test(mat)||mat==='aldrics_square';
  function faceValues(mat,faces){
    const printed=[1,2,3,4,5,6];
    if(faces?.length===6){
      const extra=faces.filter((n,i)=>faces.indexOf(n)!==i);
      for(let i=0;i<6;i++)if(!faces.includes(i+1))printed[i]=extra.shift()||i+1;
    }
    return printed.map(n=>n===6&&wild(mat)?0:n);
  }
  // Use the same painted face for a die in the shop, a tooltip or a
  // non-WebGL match. A Gold five still looks and scores like a five.
  function cssFaces(mat,faces,P,tint,print=null,marked=0){
    const key=mat+'|'+(faces||[]).join('')+(print?'|'+print.src+'|'+marked:'');
    if(!fallback.has(key)){
      const original=print&&marked?cssFaces(mat,faces,P,tint):null;
      const c=document.createElement('canvas');c.width=c.height=144;
      const ctx=c.getContext('2d'),values=faceValues(mat,faces);
      if(!ctx||ctx.isContextLost?.())return null;
      const urls=Array.from({length:6},(_,i)=>{
        if(original&&marked!==values[i])return original[i];
        ctx.fillStyle='#e9d4b6';ctx.fillRect(0,0,144,144);
        face(ctx,0,0,144,144,values[i]||6,i,P,mat,tint,!!values[i],print);
        return c.toDataURL();
      });
      if(ctx.isContextLost?.()||urls.some(url=>!url||url==='data:,'))return null;
      fallback.set(key,urls);
      // The CSS side faces already hold their URLs. Keep just the recent
      // finishes here, even after visiting every merchant and rival.
      if(fallback.size>36)fallback.delete(fallback.keys().next().value);
    }
    return fallback.get(key);
  }
  // Stable, sparse pigment shapes in the underpainting. No painted reflections.
  function pigment(c,mat,rand){
    if(mat==='vagabond')mat='ruby';
    function patch(col,points){
      c.fillStyle=col;c.beginPath();
      for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
      c.closePath();c.fill();
    }
    function seam(col,w,points){
      c.strokeStyle=col;c.lineWidth=w;c.beginPath();
      for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
      c.stroke();
    }
    c.save();c.beginPath();c.rect(0,0,256,256);c.clip();
    c.translate(128,128);c.rotate(Math.floor(rand()*4)*Math.PI/2);c.translate(-128,-128);
    if(/^jade/.test(mat)){
      // Thin cloudy layers that cut across each other, broken by a mineral vein.
      for(let i=0;i<7;i++){
        const x=rand()*255,y=rand()*266;
        const cloud=c.createRadialGradient(x,y,5,x,y,87);
        cloud.addColorStop(0,i%2?'#e9edab90':'#0f454789');
        cloud.addColorStop(1,i%2?'#afdd9700':'#0f454700');
        c.fillStyle=cloud;c.fillRect(0,0,256,256);
      }
      const a=rand()*80;
      const vein=[-5,a+125,30,a+115,68,a+122,93,a+106,103,a+109,141,a+80,150,a+79,190,a+45,228,a+53,266,a+12];
      patch('#184a4060',[...vein,260,a+61,189,a+67,137,a+85,100,a+138,42,a+120,-3,a+165]);
      seam('#224134b0',2.6,vein);seam('#32504299',1.8,[141,a+80,148,a+92,165,a+102,169,a+119]);
      patch('#cce79950',[0,23,55,34,90,6,102,7,137,0,0,0]);
    }else if(mat==='amber'){
      const s=rand()*34;
      patch('#7124277e',[0,0,240,0,220,34+s,189,42,183,54,138,49,85,73+s,40,78+s,0,138]);
      patch('#ffc43169',[0,200,53,189,77,161,72,176,117,149,156,160,256,75,260,256,0,256]);
      patch('#ad311a50',[256,76,218,102,193,185,89,257,256,256]);
      for(let i=0;i<10;i++){
        const x=rand()*202+27,y=rand()*202+27,r=i<3?8+rand()*6:2+rand()*5;
        c.beginPath();c.arc(x,y,r,0,Math.PI*2);
        c.strokeStyle='#783321a9';c.lineWidth=2.7;c.stroke();c.fillStyle='#ffe28977';c.fill();
      }
    }else if(['crystal','ruby','obsidian','starstone'].includes(mat)){
      const colors={
        crystal:['#3e87aa','#e6ffff','#71a1c9','#28557a'],
        ruby:['#83142e','#f35746','#d32c30','#610f2c'],
        obsidian:['#191220','#6d5175','#513358','#14111e'],
        starstone:['#273e75','#5674b3','#334786','#192749']
      }[mat];
      const x=rand()*97+44,y=rand()*62+101;
      patch(colors[0]+'b8',[0,0,88,0,x,y,0,217]);
      patch(colors[1]+'98',[0,48,x,y,219,0,112,0]);
      patch(colors[3]+'93',[x,y,214,173,256,76,241,0]);
      patch(colors[2]+'ba',[x,y,214,173,186,256,0,256]);
      patch(colors[1]+'74',[214,173,256,76,256,140,177,256]);
      patch(colors[3]+'6b',[0,165,x,y,36,220,0,229]);
      seam(colors[3]+'93',2,[13,205,x,y,210,174,255,105]);
      if(mat==='starstone')for(let i=0;i<14;i++){
        const a=rand()*225+10,b=rand()*200+17;
        patch('#e8bb68a0',[a,b,a+6,b-2,a+4,b+6,a-1,b+3]);
      }
    }else{
      const metal=['iron','lead','silver','brass','brutus_shield','mabels_thimble','ambrose_weight'].includes(mat);
      const cut=rand()*53;
      patch(metal?'#39446650':'#7d45262a',[0,0,228,0,110,32+cut,126,17+cut,54,45+cut,0,145]);
      patch(metal?'#4e375d32':'#7c482324',[0,256,256,256,256,118,215,160,120,199,156,176]);
      if(metal)patch('#50576c38',[0,96,196,11,185,42,0,130]);
    }
    // Asymmetric hatching just inside the contour.
    for(let i=0;i<4;i++){
      const x=17+6*i,y=65-9*i;
      patch('#382120a0',[x,y,x+4,y-17,x+11,y-27,x+6,y-14]);
    }
    c.restore();
  }

  function pip(c,x,y,r,angle,light){
    c.beginPath();c.ellipse(x,y,r,r*.982,angle,0,Math.PI*2);
    c.fillStyle=light?'#ffedcd':'#2f201c';c.fill();
  }
  // The printed number is the whole face. There is never a second
  // row of dots under it. Leave just enough space for the bevel.
  function layout(P,value,marked=false){
    const coord=P.GRID.map(v=>.5+(v-.5)*(221/256));
    const pips=(P.LAY[value]||[]).map(([i,j])=>[coord[i],coord[j]]);
    return {pips,r:P.R*.935,wing:marked?[.5,.5,.78]:null};
  }
  function face(c,x,y,w,h,value,variant,P,mat="bone",tint,has=true,wing=null){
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
      c.fillStyle=colour+'f7';c.fillRect(0,0,256,256);
    }
    const closeup=wing?.carvedBone;
    if(closeup)c.globalAlpha=.5;
    pigment(c,mat,rand);
    // Dry, tapered brush marks and worn corners stay attached to their face.
    for(let i=0;i<28;i++){
      const a=rand()*216+20,b=rand()*208+24,s=6+rand()*29;
      c.save();c.translate(a,b);c.rotate(-.38+.57*rand());
      c.beginPath();c.moveTo(-s*.5,0);c.quadraticCurveTo(-.25*s,-.22*s,s*.6,-s*.09);
      c.lineTo(s*.14,s*.04);c.lineTo(s*.31,s*.09);c.lineTo(-s*.36,s*.14);
      c.fillStyle=i%3?'#87644427':'#fffde43d';c.fill();c.restore();
    }
    for(let i=0;i<81;i++){
      const a=10+rand()*236,b=10+rand()*236,s=i<13?2+rand()*9:.4+rand()*1.8;
      c.fillStyle=i<13?'#95684255':i%4?'#71482759':'#fff8e5aa';
      c.beginPath();c.moveTo(a-s,b);c.lineTo(a-s*.2,b-s*.46);c.lineTo(a+s,b-s*.19);
      c.lineTo(a+s*.4,b+s*.41);c.lineTo(a,b+s*.34);c.fill();
    }
    // The little edge hatches read as three disconnected rings on a large die.
    if(closeup)c.globalAlpha=1;
    else for(let j=0;j<4;j++){
      c.save();c.translate(128,128);c.rotate(Math.PI*.5*j);c.translate(-128,-128);
      for(let i=0;i<3;i++){
        const a=25+rand()*176,b=9+rand()*13,s=5+rand()*29;
        c.fillStyle=i%2?'#eed59e49':'#6b433489';
        c.beginPath();c.moveTo(a,b+4);c.quadraticCurveTo(a+6,b-2,a+s,b);
        c.quadraticCurveTo(a+5,b+1,a,b+4);c.fill();
      }
      c.beginPath();c.moveTo(15,65);c.quadraticCurveTo(18,10,68,16);
      c.quadraticCurveTo(22,17,15,65);c.fillStyle='#663e297e';c.fill();
      c.restore();
    }
    // Keep flat dots inside the flatter part of the rounded face.
    c.fillStyle=closeup?'#f2bc6540':colour?'#4420240a':'#5336222c';c.fillRect(0,0,256,256);
    const faceInk=layout(P,value,!!wing);
    if(wing&&has){
      const [u,v,d]=faceInk.wing,print=wing.byValue?wing.byValue[value]:wing;
      c.drawImage(print,(u-d*.5)*256,(v-d*.5)*256,d*256,d*256);
      c.restore();return;
    }
    if(wing&&!has)c.drawImage(wing.byValue?.[0]||wing,70,20,116,116);
    if(!has){
      c.fillStyle=light?'#fff1cc':'#382218';c.font=wing?'bold 126px Georgia,serif':'bold 154px Georgia,serif';
      c.textAlign='center';c.textBaseline='middle';c.fillText('?',128,wing?174:133);
    }else for(const [u,v] of faceInk.pips)pip(c,u*256,v*256,256*faceInk.r,(rand()-.5)*.47,light);
    c.restore();
  }
  return {geometry,face,wild,faceValues,layout,rounded,material,dye,cssFaces,update,poolLight,glass};
})();
if(typeof module!=='undefined')module.exports=FarkBone;
