// The Last Table. The projection reference camera is at (0,0,1).
// This preview is independent of the game and never touches the save.
(async function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const end = $('#end'), transport = $('#transport'), pause = $('#pause');
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = (a,b,x) => { const u=clamp((x-a)/(b-a)); return u*u*(3-2*u); };
  const tau = 2*Math.PI;
  let seed=742;
  const random = () => (seed=seed*16807%2147483647)/2147483647;
  const art='Art/Assets/',files={
    street:art+'Homescreen/optimized/bg_opt.webp',
    innkeeper:art+'Store/optimized/Store_char_opt.webp',
    bar:art+'Store/optimized/Store_mid_opt.webp',
    shelves:art+'Store/optimized/Store_back_opt.webp',
    vault:art+'Backgrounds/MAIN/AMBROSE/optimized/Ambrose_env_BG_opt.webp',
    owl:art+'Backgrounds/MAIN/AMBROSE/optimized/Ambrose_env_Foreground_ready_opt.webp',
    penny:art+'Icons/optimized/coin_opt.webp',
    lamp:art+'Match/Commoner/Props/optimized/lantern_opt.webp'
  };
  for(const key of ['entry','supper','bet','watch','veil'])files[key]='assets/fark/inn/'+key+'.webp';
  for(const name of ['Mabel','Corvus','Aldric','Whisper']){
    files[name]=art+'Backgrounds/MAIN/'+name.toUpperCase()+'/optimized/'+name+'_env_BG_opt.webp';
  }
  const images={};
  await Promise.all(Object.entries(files).map(async([name,url])=>{
    const im=new Image();im.src=url;await im.decode();images[name]=im;
  }));
  await document.fonts.ready;
  const T=window.THREE,renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true,alpha:false});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.012,12);
  scene.background=new T.Color(0x100c11);
  const rectangle=new T.PlaneGeometry();
  function group(x=0,y=0,z=0,parent=scene){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  function mesh(geo,material,x,y,z,w,h,d,parent){
    const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;
  }
  function panel(map,x,y,z,w,h,color=0xffffff,parent=scene,transparent=false){
    const mat=new T.MeshBasicMaterial({map,color,side:T.DoubleSide,alphaTest:transparent?.001:.39,transparent,depthWrite:!transparent});
    return mesh(rectangle,mat,x,y,z,w,h,1,parent);
  }
  function painted(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
    return new T.CanvasTexture(c);
  }
  const maps={};
  for(const [name,im] of Object.entries(images)){
    if(name==='street')continue;
    maps[name]=new T.Texture(im);maps[name].needsUpdate=true;
  }
  // Camera projection. At the registration point (0,0,1) each surface
  // matches its painting. After projection the vertices stay fixed.
  // The floor, tables and alcoves have different vanishing depths.
  const shots=[];
  function stage(name,w,h){
    const root=group(),a=w/h;
    function at(u,v,d=1){return [(u/w-.5)*a*d,(.5-v/h)*d,1-d]}
    function surface(key,depth,tint=0xffffff){
      const geo=new T.PlaneGeometry(1,1,152,150),uv=geo.attributes.uv,xyz=geo.attributes.position;
      for(let i=0;i<uv.count;i++){
        const u=w*uv.getX(i),v=h*(1-uv.getY(i));
        xyz.setXYZ(i,...at(u,v,depth(u,v)));
      }
      return mesh(geo,new T.MeshBasicMaterial({map:maps[key],color:tint,alphaTest:.41,side:T.DoubleSide}),0,0,0,1,1,1,root);
    }
    const s={root,at,surface,a,name,lights:[],w,h};
    shots.push(s);return s;
  }
  const bloom=painted(192,192,(c,w,h)=>{
    const g=c.createRadialGradient(96,96,0,96,96,96);
    g.addColorStop(0,'#fff0ac');g.addColorStop(.14,'#ffa33894');g.addColorStop(.56,'#f568201c');g.addColorStop(1,'#fb552000');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  function lamp(s,x,y,d,r,power){
    const k=r/s.h*d;
    const obj=panel(bloom,...s.at(x,y,d),k,k,0xffffff,s.root,true);
    obj.material.blending=T.AdditiveBlending;
    s.lights.push({obj,power,phase:random()*tau});
    return obj;
  }
  const pad=painted(160,160,c=>{
    const g=c.createRadialGradient(80,80,0,80,80,79);
    g.addColorStop(0,'#140a0beb');g.addColorStop(.42,'#190c10af');g.addColorStop(1,'#10061200');
    c.fillStyle=g;c.fillRect(0,0,160,160);
  });
  // Each room has its own vanishing point. Continue the shadowed edges
  // out into the wings on wide monitors, keeping the art at its native ratio.
  function wings(s,key,width,height,cy,z,tint=0xffffff){
    const img=maps[key],mat=new T.ShaderMaterial({
      uniforms:{sheet:{value:img},tint:{value:new T.Color(tint)}},
      vertexShader:`varying vec2 st;
        void main(){st=(uv-.5)*vec2(5.,2.)+.5;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 st;uniform sampler2D sheet;uniform vec3 tint;
        void main(){
          vec2 outside=max(abs(st-.5)-.5,vec2(0.));
          vec2 limit=clamp(st,0.,1.);
          vec2 p=limit-sign(st-.5)*min(outside,vec2(.045));
          float fall=smoothstep(.41,.552,max(abs(st.x-.5),abs(st.y-.5)));
          vec3 col=texture2D(sheet,p).rgb*tint;
          gl_FragColor=vec4(mix(col,vec3(.046,.026,.04),fall),1.);
        }`
    });
    mesh(rectangle,mat,0,cy,z,width*5,height*2,1,s.root);
  }
  const hall=stage('entry',721,540);
  wings(hall,'entry',2.31,1.73,0,-.73);
  hall.surface('entry',(x,y)=>{
    const floor=1.57/(1+Math.max(0,y-315)*.007);
    const wall=1.13+.46*ease(165,327,x)*ease(626,466,x);
    const arch=ease(152,260,y),right=ease(387,452,x)*arch,left=ease(321,245,x)*arch;
    return 1+.34*(Math.min(floor,wall-right*(wall-.855)-left*(wall-.99),.62+ease(0,122,Math.min(x,721-x)))-1);
  });
  lamp(hall,96,235,.785,106,.43);lamp(hall,654,233,.802,86,.53);
  lamp(hall,335,286,1.08,136,.43);lamp(hall,402,277,1.11,60,.36);
  const keeper=stage('bar',270,480);
  wings(keeper,'shelves',.86625,1.54,0,-.54);
  keeper.surface('innkeeper',()=>1);
  // The two original shop and boss paintings are phone format. Feather
  // their outer edges into the same shadow as the wings when viewed wide.
  function booth(s,key,depth,offset){
    const piece=s.surface(key,depth);
    piece.position.y=offset;
    const {uv}=piece.geometry.attributes,colors=[];
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),edge=ease(.004,.134,Math.min(u,1-u));
      colors.push(edge,edge,edge);
    }
    piece.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    piece.material.vertexColors=true;
    piece.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
        'diffuseColor.rgb=mix(vec3(.046,.026,.04),diffuseColor.rgb,vColor.r);');
    };
    // Back the dark edges with shadow, leaving the room visible above.
    const mask=painted(128,128,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);
      g.addColorStop(0,'#0c070a00');g.addColorStop(.225,'#0c070afe');
      c.fillStyle=g;c.fillRect(0,0,w,h);
    });
    panel(mask,0,-.343,-.14,4,1.05,0xffffff,s.root,true);
  }
  booth(keeper,'bar',(x,y)=>.9/(1+.006*Math.max(0,y-210)),.024);
  lamp(keeper,10,160,.805,97,.085);
  function corner(key,wall,rim,cx,cy,feet){
    const s=stage(key,404,540);
    wings(s,wall,1.865,3.316,-.19,-.66);
    // The far lip is at the players' wrists. The tabletop inclines toward
    // the camera, while the legs below its apron stay at a fixed depth.
    const depth=(x,y)=>1/(1+.0034*Math.min(65,Math.max(0,y-rim)));
    s.surface(key,depth);
    const d=depth(cx,cy)-.045;
    lamp(s,cx,cy,d,98,.48);lamp(s,cx,cy,d-.01,263,.112);
    for(const [x,y,w,h] of [[202,feet,1.3,.36],[202,feet+24,.48,.086],[106,feet-6,.4,.081],[306,feet-8,.44,.094]]){
      const shade=panel(pad,...s.at(x,y,1.026),w,h,0xffffff,s.root,true);
      shade.material.opacity=.95;
    }
    return s;
  }
  const supper=corner('supper','Mabel',350,162,334,491);
  const bet=corner('bet','Corvus',327,94,322,493);
  const watch=corner('watch','Aldric',319,215,294,491);
  const veil=corner('veil','Whisper',320,85,291,487);
  const final=stage('owl',360,640);
  wings(final,'vault',.98,1.74,.025,-.55);
  const oak=y=>.997/(1+Math.max(0,y-288)*.0056);
  booth(final,'owl',(x,y)=>oak(y),0);
  lamp(final,11,289,.85,117,.16);
  lamp(final,337,470,.45,224,.46);
  lamp(final,329,145,1.22,137,.345);
  // Solve y on the same tilted plane used by the painted tabletop.
  const floorY=z=>(.05*(1-z)-(z-.003)/(.0056*640));
  // Open the actual arched door from the menu painting. These coordinates
  // are the edges of its stone jamb in the original 1080 x 1920 canvas.
  const doorway=new Path2D('M530 1095 Q534 1018 574 993 Q629 990 640 1076 L651 1358 L632 1385 L633 1473 L561 1479 L561 1454 L546 1451 L546 1398 L536 1392 Z');
  const facade=painted(1080,1920,c=>{
    c.drawImage(images.street,0,0,1080,1920);
    c.globalCompositeOperation='destination-out'; c.fill(doorway);
  });
  const leaf=painted(144,512,c=>{
    c.translate(-520,-980);c.clip(doorway);c.drawImage(images.street,0,0,1080,1920);
  });
  const front=group(0,0,0);
  panel(facade,-.36,2.59,0,7.776,9.6,0xffffff,front).material.fog=false;
  const hinge=group(.432,0,-.002,front);
  panel(leaf,-.418,1.21,0,1.037,2.56,0xffffff,hinge).material.fog=false;
  front.scale.setScalar(.224);
  front.position.set(0,-1.21*.224,.72);
  const spill=panel(bloom,0,.015,.704,.49,.61,0xffffff,scene,true);
  spill.material.blending=T.AdditiveBlending;
  const streetLight=panel(bloom,1.025,2.41,.038,1.84,1.84,0xffffff,front,true);
  streetLight.material.blending=T.AdditiveBlending;
  // The moving lantern and chain sit much closer than the inn.
  const chain=painted(16,256,(c,w,h)=>{
    for(let y=0;y<h;y+=16){
      c.strokeStyle='#211317';c.lineWidth=4;c.beginPath();
      c.ellipse(8,y+7,y%32?2:5,10,0,0,tau);c.stroke();
    }
  });
  function hanging(s,x,y,z,h){
    const g=group(x,y,z,s.root),w=h*.431;
    panel(chain,0,h*1.47,0,.039*h,2.04*h,0xffffff,g);
    panel(maps.lamp,0,0,0,w,h,0xc9a078,g);
    const flame=panel(bloom,0,-h*.137,.001,h*1.16,h*1.16,0xffffff,g,true);
    flame.material.blending=T.AdditiveBlending;
    s.lights.push({obj:flame,power:.55,phase:random()*tau});
    return g;
  }
  const fixtures=[hanging(hall,.178,.133,.365,.132),hanging(supper,-.244,.235,.36,.163),
    hanging(watch,.224,.258,.315,.13),hanging(veil,-.244,.228,.341,.182)];
  const bases={1:[[0,-1,0],[0,0,1],[-1,0,0]],
        2:[[-1,0,0],[0,0,1],[0,1,0]],
        3:[[0,-1,0],[-1,0,0],[0,0,-1]],
        4:[[0,-1,0],[1,0,0],[0,0,1]],
        5:[[-1,0,0],[0,0,-1],[0,-1,0]],
        6:[[0,-1,0],[0,0,-1],[1,0,0]]};
  const pips={GRID:[.225,.5,.775],R:.104,LAY:{1:[[1,1]],2:[[0,0],[2,2]],3:[[0,0],[1,1],[2,2]],
         4:[[0,0],[2,0],[0,2],[2,2]],5:[[0,0],[2,0],[1,1],[0,2],[2,2]],
         6:[[0,0],[2,0],[0,1],[2,1],[0,2],[2,2]]}};
  const atlas=painted(768,512,c=>{
    for(let i=0;i<6;i++)FarkBone.face(c,i%3*256,(i<3?0:1)*256,256,256,i+1,i,pips);
  });
  atlas.flipY=false;
  const ivory=FarkBone.material(T,'bone',atlas);
  const shell=FarkBone.geometry(T,bases);
  // Independent rigid-body ballistic arcs, with energy lost after each
  // contact and just enough clearance to rest on a bevel.
  const bones=[-1,1].map(side=>{
    const die=mesh(shell,ivory,0,0,0,.038,.038,.038,final.root);
    const shade=panel(pad,0,0,0,.094,.102,0xffffff,final.root,true);
    shade.rotation.x=-Math.PI/2+Math.atan(.328);
    return t=>{
      const age=t-18.61-side*.076;
      die.visible=shade.visible=age>=0;
      if(age<0)return;
      let dt=age,h=0;
      for(const flight of [.574,.271,.142,.053]){
        if(dt<flight){h=1.497*dt*(flight-dt);break}
        dt-=flight;
      }
      const spin=Math.pow(1-clamp(age/1.12),1.52),roll=1-Math.pow(1-clamp(age/1.18),2.2);
      const x=side*(.045+.072*(1-roll))-.006,z=.675-roll*(.424+side*.032);
      const base=floorY(z);
      die.position.set(x,base+.0198+h+.007*Math.min(1,spin*18),z);
      die.rotation.set(.317,0,0);
      die.rotateY(side*(.37+spin*6.1));
      die.rotateX(9*spin+(side>0?tau/4:0));die.rotateZ(4*spin);
      shade.position.set(x+.006,base+.0015,z);
      shade.material.opacity=.96-4*h;
    };
  });
  const heads=new T.MeshBasicMaterial({map:maps.penny,alphaTest:.37});
  const coin=mesh(new T.CylinderGeometry(1,1,1,42),[new T.MeshBasicMaterial({color:0xcd8631}),heads,heads],0,0,0,.014,.003,.014,bet.root);
  const glint=lamp(bet,210,260,.8,99,0);
  function toss(t){
    const phase=clamp((t-10.43)/1.21),arc=4*phase*(1-phase);
    coin.position.set(...bet.at(172+phase*11+28*arc,264-85*arc,.93));
    coin.rotation.set(.998+tau*phase*2,.453,.13+.327*arc);
    glint.position.copy(coin.position);glint.position.y+=.009;glint.position.z+=.021;
    glint.material.opacity=.86*Math.pow(arc,13);
  }
  const points=new T.BufferGeometry(),coords=[];
  for(let i=0;i<245;i++)coords.push(random()*1.62-.81,random()*1.18-.59,random()*.85-.29);
  points.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  const dust=new T.Points(points,new T.PointsMaterial({color:0xf6c077,map:bloom,transparent:true,depthWrite:false,size:.008,opacity:.74,blending:T.AdditiveBlending}));
  scene.add(dust);
  const logo=$('#logo'),captions=[...$('#captions').children],duration=22;
  const edits=[0,5.82,8.02,10.26,12.6,15.04,17.53,duration];
  // At these two cuts pass behind a timber upright on the way to
  // the next table. Keep the other exchanges quick and unobstructed.
  const post=painted(512,64,(c,w,h)=>{
    const ink=c.createLinearGradient(0,0,w,0);
    for(const [p,col] of [[0,'#220e0900'],[.062,'#5a3020a9'],[.095,'#2c1514'],[.146,'#160c11'],
      [.4,'#0d080c'],[.82,'#0d080c'],[.9,'#180d10'],[.935,'#2b1812c2'],[1,'#26120f00']])ink.addColorStop(p,col);
    c.fillStyle=ink;c.fillRect(0,0,w,h);
  });
  const cross=panel(post,0,0,0,1,1,0xffffff,scene,true);
  cross.renderOrder=55;cross.material.depthTest=false;
  function render(t){
    const a=camera.aspect,land=ease(.6,1.5,a);
    let n=0;
    while(n<shots.length-1 && t>=edits[n+1])n++;
    const s=shots[n],u=clamp((t-edits[n])/(edits[n+1]-edits[n])),f=ease(0,1,u);
    for(const k of shots)k.root.visible=k===s;
    let z=1,x=0,y=0,height=1;
    if(s===hall){
      const approach=ease(.15,4.51,t),turn=ease(3.55,6.1,t);
      z=1.98-.32*land-approach*(1.238-.32*land)-.085*turn;
      const lens=.98-.266*land;
      x=(-.081+.03*land)*(1-approach)-.137*turn*turn;
      y=(.246-.106*land)*(1-approach)-.022*turn;
      height=z*lens;
      hinge.rotation.y=-1.75*ease(1.23,3.47,t);
      streetLight.material.opacity=.42+.045*Math.sin(9*t);
      spill.material.opacity=.75*ease(1.36,2.72,t)*(1-ease(2.85,4.14,t));
    }else if(s===keeper){
      z=1.09-.107*u;
      height=Math.max(.565,.493/a)*z;
      x=.03-.035*u;y=.217-.018*u;
    }else if(s===final){
      const close=ease(17.53,20.7,t);
      z=1.07-.082*close;
      height=Math.max(.907,.626/a)*z;
      y=.081-.022*close-.029*land;
      x=.032*(1-close);
    }else{
      const move=.53*u+.47*f;
      const dir=n%2?1:-1;
      z=1.134-.159*move;
      height=z*Math.max((s===supper?.842:.954)+.076*(1-move),(s===veil?.737:.868)/a);
      // Horizontal movement is small at the table and amplified by the
      // distant wall and hanging lanterns, preserving faces and hands.
      x=dir*(move-.5)*(.038+.161*land);
      y=(s===supper?-.144:-.089)-.012*(1-f)-.032*(1-land);
    }
    camera.position.set(x,y,z);
    camera.fov=2*Math.atan(height/(2*z))*180/Math.PI;
    camera.updateProjectionMatrix();
    front.visible=spill.visible=n===0 && z>.761;
    const cut=Math.abs(t-edits[1])<.46?t-edits[1]:edits[6]-t;
    cross.visible=Math.abs(cut)<.36;
    if(cross.visible){
      const h=height*.04/z;
      cross.scale.set(a*h*1.36,h*1.1,1);
      cross.position.set(x+a*h*cut*4.4,y,z-.04);
    }
    for(const {obj,power,phase} of s.lights){
      obj.material.opacity=power*(.92+.083*Math.sin(6.71*t+phase)+.062*Math.sin(14.6*t+2*phase));
    }
    fixtures.forEach((g,i)=>g.rotation.z=.037*Math.sin(t*1.63+i));
    toss(t);
    if(n===shots.length-1){
      bones.forEach(update=>update(t));FarkBone.update(t*1000);
    }
    dust.position.set(.014*Math.sin(t),t*.009-.075,0);
    dust.visible=t>2.9;
    dust.material.opacity=.61*ease(2.9,4.25,t);
    logo.style.opacity=1-ease(1.1,2.15,t);
    [[.11,3.2],[3.26,5.74],[5.85,8.01],[8.15,12.55],[14.3,17.41]].forEach(([start,b],i)=>{
      const fade=Math.min(.47,(b-start)*.13);
      const k=ease(start,start+fade,t);
      captions[i].style.opacity=k*(1-ease(b-fade,b,t));
      captions[i].style.transform='translateY('+(1-k)*12+'px)';
    });
    end.hidden=t<19.6;
    end.style.opacity=ease(19.6,20.69,t);
    transport.hidden=t>=19.6;
    renderer.render(scene,camera);
  }
  let elapsed=0, last=0, frame=0, paused=false;
  function size(){
    const w=innerWidth,h=innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2300000/(w*h))));
    renderer.setSize(w,h,false); camera.aspect=w/h;

    render(elapsed);
  }
  function tick(now){
    elapsed=Math.min(duration,elapsed+(last?Math.min((now-last)/1000,.12):0));
    last=now;render(elapsed);
    if(elapsed<duration)frame=requestAnimationFrame(tick);
  }
  function playback(stop){
    cancelAnimationFrame(frame); last=0; paused=stop;
    pause.title=stop?'Resume':'Pause';pause.setAttribute('aria-label',pause.title);
    pause.firstElementChild.textContent=pause.title;
    if(!stop&&elapsed<duration&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function finish(){
    const hadFocus=transport.contains(document.activeElement);
    playback(true);elapsed=duration;render(elapsed);
    if(hadFocus)$('#end a').focus({preventScroll:true});
  }
  $('#skip').onclick=finish;
  pause.onclick=()=>playback(!paused);
  addEventListener('keydown',e=>{
    if(e.key==='Escape')finish();
    if(e.code==='Space'&&e.target===document.body&&elapsed<duration){e.preventDefault();pause.click()}
  });
  document.addEventListener('visibilitychange',()=>playback(paused));
  addEventListener('resize',size);
  size();
  $('#load').hidden=true;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();else playback(false);
})().catch(e=>{
  console.error(e);
  document.querySelector('#load').innerHTML='<p>The tavern couldn’t open.</p><a href="fark_proto.html">Play Fark!</a>';
  document.querySelector('#load').style.pointerEvents='auto';
});
