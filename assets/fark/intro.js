(function () {
  'use strict';
  const embedded=parent!==window&&location.hash==='#in-game';
  let entered=false,release;
  function enter(){
    if(entered)return;
    entered=true;
    // Free the film before the table can request a drawing buffer. In
    // particular, removing the iframe alone needn't free WebKit canvases.
    release?.();
    embedded?parent.postMessage('fark:intro-finished','*'):location.replace('fark_proto.html#from-tavern');
  }
  async function play(){
  const $ = s => document.querySelector(s);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return enter();
  const stage = $('main'), transport = $('#transport'), pause = $('#pause');
  const clamp = n => Math.max(0, Math.min(1, n));
  const ease = (a,b,x) => { const u=clamp((x-a)/(b-a)); return u*u*(3-2*u); };
  const tau = 2*Math.PI;
  let seed=742;
  const random = () => (seed=seed*16807%2147483647)/2147483647;

  const art='Art/Assets/',inn='assets/fark/inn/';
  const files={
    shelves:inn+'shelves.webp',
    alcove:art+'Backgrounds/MAIN/AMBROSE/optimized/Ambrose_env_BG_opt.webp',
    penny:art+'Icons/optimized/coin_opt.webp',
    lantern:art+'Match/Commoner/Props/optimized/lantern_opt.webp',
    deck:art+'Match/Commoner/optimized/Table_new_opt.webp',
  };
  for(const key of ['entry','supper','bet','watch','veil','exterior','interior','counter','owl','flick'])files[key]=inn+key+'.webp';
  for(const key of ['mug01','bread','pouch','bottle01','jug'])
    files[key]=art+'Match/Commoner/Props/optimized/'+key+'_opt.webp';
  const T=window.THREE;
  const compact=matchMedia("(max-width: 600px)").matches;
  const renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true,alpha:false});
  const surfaces=[];
  release=()=>{
    if(!release)return;
    release=null;
    renderer.domElement.removeEventListener('webglcontextlost',enter);
    try{renderer.dispose();renderer.forceContextLoss();}catch{}
    for(const canvas of surfaces)canvas.width=canvas.height=0;
    surfaces.length=0;
  };
  addEventListener('pagehide',e=>{if(!e.persisted)release?.();});
  renderer.domElement.addEventListener('webglcontextlost',enter,{once:true});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.006,16);
  scene.background=new T.Color(0x160f15);
  const rectangle=new T.PlaneGeometry();
  function group(x=0,y=0,z=0,parent=scene){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  function mesh(geo,material,x,y,z,w,h,d,parent){
    const o=new T.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;
  }
  function panel(map,x,y,z,w,h,parent,transparent=false){
    const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:transparent ? .002 : .35,transparent,depthWrite:!transparent});
    return mesh(rectangle,mat,x,y,z,w,h,1,parent);
  }
  function painted(w,h,draw){
    const c=document.createElement('canvas');surfaces.push(c);
    c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
    return new T.CanvasTexture(c);
  }
  // Share decoded artwork across the separate character and prop meshes.
  const maps={};
  async function load([name,path]){
    const im=new Image();im.src=path;await im.decode();
    if(!release)return;
    const limit=compact&&name!=="penny"?name==="exterior"?2560:name==="entry"?2048:1536:name==='exterior'?3440:name==='entry'?2450:name==='penny'?128:1800;
    const k=Math.min(1,limit/Math.max(im.width,im.height));
    if(name==='deck'){
      maps.deck=painted(640,1024,(c,w,h)=>c.drawImage(im,.22*im.width,.29*im.height,.56*im.width,.44*im.height,0,0,w,h));
      return;
    }
    const map=k===1 ? new T.Texture(im) : painted(Math.round(im.width*k),Math.round(im.height*k),
      (c,w,h)=>c.drawImage(im,0,0,w,h));
    map.needsUpdate=true;maps[name]=map;
  }
  // Bound simultaneous full-size decodes on phones.
  const queue=Object.entries(files);
  await Promise.all((compact?[0,1]:[0,1,2]).map(async()=>{while(queue.length&&release)await load(queue.shift())}));
  await document.fonts.ready;
  if(!release)return;
  const ratio=key=>maps[key].image.width/maps[key].image.height;
  const bloom=painted(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#fff0ac');g.addColorStop(.13,'#ffa33894');g.addColorStop(.5,'#f568201c');g.addColorStop(1,'#fb552000');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  const pad=painted(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#14070bed');g.addColorStop(.52,'#1a0c10aa');g.addColorStop(1,'#10061200');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  function painting(root,key,x,y,z,h,light=1){
    const image=panel(maps[key],x,y,z,ratio(key)*h,h,root);
    image.material.color.setScalar(light);
    return image;
  }
  function glow(root,x,y,z,diameter,opacity){
    const o=panel(bloom,x,y,z,diameter,diameter,root,true);
    o.material.blending=T.AdditiveBlending;
    o.material.opacity=opacity;
    return o;
  }
  const outside=group(0,0,.667);
  const floorY=-.255;
  // The source illustrations use 600-wide registration. The lower contour
  // of each cut follows the elbows, dishes and cuffs at the back of the desk.
  // Coordinates are used for geometry and UVs, never to stretch a sprite.
  const seats={
    counter:{h:449,line:282,parts:[
      [[125,0],[431,0],[431,260],[411,277],[389,280],[322,281],[320,285],[308,280],[160,283],[125,267]]]},
    supper:{h:801,line:540,parts:[
      [[0,0],[297,0],[297,332],[282,356],[282,461],[267,490],[259,514],[250,517],[254,536],[227,536],[231,515],[222,516],[188,521],[159,530],[134,530],[114,537],[94,554],[84,580],[0,595]],
      [[297,0],[600,0],[600,584],[524,571],[484,551],[456,550],[412,541],[368,543],[321,535],[310,527],[303,506],[301,521],[284,520],[264,515],[259,490],[282,462],[282,356],[297,332]]]},
    bet:{h:801,line:498,parts:[
      [[0,0],[307,0],[307,460],[278,471],[275,482],[248,497],[222,491],[198,498],[160,503],[149,507],[143,478],[136,472],[124,500],[98,511],[78,531],[75,558],[0,572]],
      [[307,0],[600,0],[600,560],[547,554],[511,527],[465,511],[449,500],[410,497],[399,503],[390,502],[388,497],[372,501],[380,483],[363,479],[359,486],[339,481],[313,486],[307,477]]]},
    watch:{h:801,line:503,parts:[
      [[0,0],[294,0],[294,304],[302,355],[294,421],[310,451],[310,477],[280,481],[264,477],[260,489],[232,503],[210,505],[177,500],[177,467],[160,463],[142,466],[139,474],[125,471],[125,496],[95,498],[88,533],[0,544]],
      [[294,0],[600,0],[600,542],[517,523],[509,505],[476,491],[455,504],[430,512],[398,497],[365,490],[339,488],[330,482],[330,455],[310,451],[294,421],[302,355],[294,304]]]},
    veil:{h:801,line:487,parts:[
      [[106,0],[540,0],[540,454],[418,471],[401,485],[384,481],[362,478],[260,488],[213,492],[190,465],[178,469],[171,435],[156,412],[117,397],[106,377]]]},
    owl:{h:801,line:319,parts:[
      [[0,0],[600,0],[600,315],[544,315],[477,301],[436,309],[435,295],[427,279],[421,279],[414,302],[412,320],[376,323],[341,317],[323,308],[322,301],[168,301],[187,315],[172,322],[142,322],[125,317],[90,318],[48,319],[0,317]]]}
  };
  // The original chair and clothed knees continue down from each sitter.
  // Follow the underside of the painted lip, keeping it out of the cut.
  const seated={
    supper:[
      [[0,475],[44,476],[90,526],[88,570],[100,609],[169,633],[249,646],[249,730],[180,790],[0,790]],
      [[600,471],[546,500],[482,548],[477,590],[451,613],[390,633],[323,645],[321,719],[379,762],[600,780]]],
    bet:[
      [[0,452],[65,453],[76,530],[86,563],[127,587],[245,607],[254,693],[208,770],[0,778]],
      [[600,437],[545,450],[514,531],[510,558],[478,583],[341,606],[329,696],[382,764],[600,763]]],
    watch:[
      [[0,436],[61,461],[95,512],[105,537],[157,556],[256,570],[266,706],[208,742],[0,754]],
      [[600,420],[538,457],[513,521],[478,548],[437,558],[351,571],[348,691],[395,749],[600,758]]],
    veil:[
      [[120,560],[251,575],[259,691],[215,737],[211,760],[120,760]],
      [[341,574],[490,562],[563,750],[432,775],[401,750],[347,714]]],
    owl:[
      [[45,408],[235,437],[247,633],[158,683],[111,701]],
      [[361,439],[544,410],[486,665],[421,687],[357,623]]]
  };
  function lowerHalf(s){
    const {key,r,root,floor}=s;
    const height={supper:758,bet:755,watch:750,veil:772,owl:680}[key];
    const line=seats[key].line;
    seated[key].forEach((path,i)=>{
      const px=i?435:165;
      const chair=cutout(root,key,path,801,px,line,-r*.53-1);
      // Seat the feet on the floor with uniform scale.
      const k=Math.min(1.05,(-floor-2)/(height-line));
      chair.scale.setScalar(k);
      chair.position.y=floor+(height-line)*k;
      // A dark, inset return closes the hidden lap behind the apron
      // when the camera looks across the table from the aisle.
      const underlap=key==='owl'||key==='veil';
      const inset=underlap?90:165;
      const lap=drum(root,outline,i?inset:-inset,-52,-r*.67,underlap?83:53,96);
      lap.scale.z=32;
      track(s,chair,.06);
      shade(root,px-300,floor+2,-r*.51,264,138,.94);
    });
  }
  const lamps=[],tables=[];
  const timberGeo=new T.BoxGeometry();
  const plankMaterial=tint=>new T.MeshBasicMaterial({map:maps.deck,color:tint});
  const dark=plankMaterial(0x77514a),wood=plankMaterial(0xc19172),edgeWood=plankMaterial(0xffd594);
  const outline=new T.MeshBasicMaterial({color:0x211317});
  const turned=new T.CylinderGeometry(1,1,1,16);
  const disk=new T.CircleGeometry(1,64);
  function box(root,mat,x,y,z,w,h,d){return mesh(timberGeo,mat,x,y,z,w,h,d,root)}
  function drum(root,mat,x,y,z,r,h){return mesh(turned,mat,x,y,z,r,h,r,root)}
  function shade(root,x,y,z,w,d,alpha=1){
    const o=panel(pad,x,y,z,w,d,root,true);
    o.rotation.x=-Math.PI/2;o.material.opacity=alpha;o.renderOrder=-1;
  }
  function light(s,x,y,size,power,z=.004){
    const lamp=glow(s.root,x,y,z,size,power);
    lamps.push({lamp,power,phase:random()*tau});
  }
  function cutout(parent,key,outline,h,px,py,pz){
    const poly=outline.map(([x,y])=>new T.Vector2(x,y));
    const geo=new T.BufferGeometry(),v=[],uv=[];
    for(const [x,y] of outline){v.push(x-px,py-y,0);uv.push(x/600,1-y/h)}
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(T.ShapeUtils.triangulateShape(poly,[]).flat());
    const mat=new T.MeshBasicMaterial({map:maps[key],alphaTest:.44,side:T.DoubleSide});
    return mesh(geo,mat,px-300,0,pz,1,1,1,parent);
  }
  function track(s,o,turn=0){
    const mat=o.material,defocus={value:0};
    mat.onBeforeCompile=shader=>{
      shader.uniforms.defocus=defocus;
      shader.fragmentShader='uniform float defocus;\n'+shader.fragmentShader.replace('#include <map_fragment>',
        'diffuseColor *= texture2D(map,vUv,defocus);');
    };
    s.layers.push({o,defocus,turn});
    return o;
  }
  function prop(s,key,x,z,h,w=h){
    const o=painting(s.root,key,x,h*.445,z,h);
    shade(s.root,x,1,z,w*1.45,w*.8);
    track(s,o,.28);
  }
  function table(key,x,z,angle,unit,r,y=-.086){
    const root=group(x,y,z);root.scale.setScalar(unit);root.rotation.y=angle;
    const s={root,key,angle,layers:[],floor:(floorY-y)/unit,r};
    tables.push(s);
    const {parts,h,line}=seats[key];
    s.people=parts.map((path,i)=>{
      const cx=parts.length===1?300:(i===0?165:435);
      const actor=cutout(root,key,path,h,cx,line,-r*.53);
      track(s,actor,parts.length===1 ? .14 : .075);
      shade(root,cx-300,1,-r*.50,parts.length===1?460:274,115,.8);
      return actor;
    });
    shade(root,0,s.floor+2,0,key==='counter'?2100:r*3.6,key==='counter'?760:r*2.8);
    return s;
  }
  const keeper=table('counter',-.568,-.534,.865,.00077,164,-.047);
  const supper=table('supper',.228,-.633,-.68,.00067,212);
  const bet=table('bet',.213,-1.225,-.63,.000655,225);
  const watch=table('watch',-.221,-1.682,.72,.000676,217);
  const veil=table('veil',-.242,-2.267,.755,.00058,231);
  const final=table('owl',.10,-2.894,0,.000621,291,-.004);
  const duration=16.85;
  // A single ribbon of end-grain wraps around the vertical lip.
  const rimMap=painted(1536,84,(c,w,h)=>{
    c.drawImage(maps.deck.image,0,0,w,h);
    const light=c.createLinearGradient(0,0,0,h);
    for(const [at,color] of [[0,'#321916'],[.04,'#e3a354'],[.10,'#bc71444a'],[.26,'#2d141335'],[.86,'#1309189a'],[1,'#21101b']])
      light.addColorStop(at,color);
    c.fillStyle=light;c.fillRect(0,0,w,h);
    for(let i=0;i<14;i++){
      const x=i*w/14;
      c.fillStyle='#1e0d12';c.beginPath();c.moveTo(x-7,0);c.lineTo(x+7,0);
      c.lineTo(x+2,14);c.lineTo(x+10,h);c.lineTo(x+3,h);c.lineTo(x-3,12);c.fill();
      c.fillStyle='#d68b53';c.fillRect(x+5,6,2,27);
      for(let j=0;j<7;j++){
        const u=x+12+random()*77,v=16+random()*56;
        c.fillStyle=j%2?'#34131199':'#cd8b525c';c.beginPath();
        c.moveTo(u,v);c.lineTo(u+4,v-3);c.lineTo(u+random()*27,v+3);c.fill();
      }
    }
  });
  const rimMat=new T.MeshBasicMaterial({map:rimMap});
  // Painted grain and contact light sit on a horizontal surface. The bevel,
  // underside and pedestal are solid, so the near lip always occludes knees.
  function tabletop(s){
    const {root,r,floor,key}=s;
    const top=painted(896,896,(c,w)=>{
      c.drawImage(maps.deck.image,0,0,w,w);
      c.fillStyle='#6a341b40';c.fillRect(0,0,w,w);
      for(const x of [118,281,464,618,777]){
        c.strokeStyle='#321811dc';c.lineWidth=4;c.beginPath();c.moveTo(x,0);c.lineTo(x+4,w);c.stroke();
        c.strokeStyle='#e5a26180';c.lineWidth=2;c.beginPath();c.moveTo(x+4,0);c.lineTo(x+8,w);c.stroke();
      }
      const ring=(r,fill)=>{c.fillStyle=fill;c.beginPath();c.arc(448,448,r,0,tau);c.fill()};
      if(key==='bet'){
        ring(396,'#3c2017');ring(391,'#cda45d');ring(386,'#326066');
        c.globalCompositeOperation='soft-light';c.drawImage(maps.deck.image,0,0,w,w);c.globalCompositeOperation='source-over';
      }
      const x=key==='owl'?665:key==='watch'?490:key==='supper'?344:162;
      const g=c.createRadialGradient(x,480,8,x,480,690);
      g.addColorStop(0,'#ffe49fa0');g.addColorStop(.24,'#ffb84f3d');g.addColorStop(.75,'#3e152825');g.addColorStop(1,'#1e091955');
      c.fillStyle=g;c.fillRect(0,0,w,w);
      c.strokeStyle='#dba262';c.lineWidth=4;c.beginPath();c.arc(448,448,438,.74,2.74);c.stroke();
      c.strokeStyle='#4c251d';c.lineWidth=6;c.beginPath();c.arc(448,448,445,0,tau);c.stroke();
    });
    top.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);
    const face=mesh(disk,new T.MeshBasicMaterial({map:top}),0,0,0,r,r,1,root);
    face.rotation.x=-Math.PI/2;face.rotation.z=key==='watch'?-.15:.09;
    const rim=(radius,y,height,mat)=>mesh(ringGeo,mat,0,y,0,radius,height,radius,root);
    rim(r,-13,26,rimMat);rim(r,-26,3,outline);rim(r*.93,-34,15,dark);
    const base=floor*.5;
    drum(root,dark,0,base,0,40,-floor-5);
    for(const [y,radius,h] of [[-51,64,21],[-70,48,12],[floor+44,54,17],[floor+22,71,27]])
      drum(root,wood,0,y,0,radius,h);
    for(let i=0;i<3;i++){
      const foot=group(0,floor+12,0,root);foot.rotation.y=i*tau/3+.31;
      box(foot,dark,0,0,63,43,24,121);
    }
    lowerHalf(s);
  }
  const ringGeo=new T.CylinderGeometry(1,1,1,64,1,true);
  for(const s of [supper,bet,watch,veil,final])tabletop(s);

  // The serving rail runs across the corner with a clear route from the door.
  const bar=keeper.root,barFloor=keeper.floor;
  box(bar,dark,0,barFloor*.5,-4,1450,-barFloor-5,279);
  for(let i=-8;i<=8;i++){
    box(bar,i%3===0?dark:wood,i*84,barFloor*.5,140,81,-barFloor-22,15);
  }
  box(bar,dark,0,barFloor+23,145,1456,40,24);
  box(bar,wood,0,-25,0,1490,46,326);
  box(bar,edgeWood,0,-5,0,1492,10,327);
  panel(rimMap,0,-23,164,1490,43,bar);
  box(bar,outline,0,-46,0,1494,6,329);
  for(const x of [-652,-270,236,642]){
    for(const y of [-69,barFloor+56]){
      drum(bar,outline,x,y,186,9,6).rotation.x=Math.PI/2;
      drum(bar,edgeWood,x,y+2,190,6,4).rotation.x=Math.PI/2;
    }
  }
  for(let i=-1;i<=1;i++)box(bar,wood,0,-1,108*i,1493,2,106);
  for(const x of [-652,-270,236,642]){
    box(bar,dark,x,barFloor*.5,158,51,-barFloor-76,42);
    box(bar,wood,x,-76,159,73,54,50);
  }
  for(const x of [-240,319]){
    drum(bar,dark,x,barFloor+71,254,24,142);
    drum(bar,wood,x,barFloor+145,254,71,21);
    drum(bar,dark,x,barFloor+130,254,61,10);
    drum(bar,wood,x,barFloor+107,254,32,9);
    drum(bar,wood,x,barFloor+38,254,32,18);
    drum(bar,dark,x,barFloor+10,254,56,19);
    shade(bar,x,barFloor+1,254,210,152);
  }
  prop(keeper,'bottle01',-441,-59,158,75);
  prop(keeper,'jug',-514,10,112);
  prop(keeper,'mug01',-343,50,76);
  prop(keeper,'pouch',172,-35,78);
  prop(keeper,'bottle01',559,-78,166,73);
  prop(keeper,'bread',478,28,75,103);

  for(const [s,x,z,h] of [[keeper,-169,-44,82],[bet,-161,-82,69],[veil,-159,14,69],[final,124,-128,70]]){
    const flame=cutout(s.root,'veil',[[107,467],[113,466],[113,444],[117,439],[121,421],
      [127,420],[130,436],[136,443],[138,458],[137,467],[145,470],[146,477],[139,483],
      [108,483],[100,479],[98,474]],801,125,483,z);
    const scale=h/69;
    flame.position.x=x;flame.position.y=2;
    flame.scale.setScalar(scale);
    track(s,flame,.27);
    drum(s.root,outline,x,2,z,20*scale,4);
    shade(s.root,x,1,z,94,81);
    light(s,x,h*.80,h*2.65,.54,z+5);
  }
  // Preserve the candlelight painted into the bear's knuckles and
  // Grog's cuff. Each wick and its dish sit together at the back rail.
  const wick=cutout(watch.root,'watch',[[302,480],[308,473],[308,454],[313,444],[315,426],[320,421],[327,438],[332,448],[331,465],[339,479],[331,485],[308,485]],801,320,503,-watch.r*.53+4);
  track(watch,wick);
  for(const [s,x,y] of [[watch,20,70],[supper,-58,43]]){
    const z=-s.r*.53+5;
    drum(s.root,outline,x,2,z,23,4);
    if(s===watch){
      drum(s.root,wood,x,12,z,12,18);
      drum(s.root,dark,x,19,z,17,5);
    }
    shade(s.root,x,1,z,74,63);
    light(s,x,y,157,.53,z+5);
  }
  function extract(s,path,x,y,z,cx){
    const o=cutout(s.root,s.key,path,seats[s.key].h,cx,y,z);
    o.position.x=x;
    track(s,o,.29);shade(s.root,x,1,z,116,48);
  }
  extract(supper,[[130,566],[129,555],[141,540],[158,534],[181,531],[202,537],[212,545],[217,555],[199,565],[221,561],[238,565],[238,580],[211,587],[198,585],[197,579],[170,582],[138,577]],-94,585,36,176);
  extract(veil,[[145,480],[146,449],[153,441],[153,421],[165,421],[165,441],[174,452],[175,479]],-118,481,-76,160);
  extract(watch,[[126,479],[139,476],[141,468],[159,464],[177,466],[182,517],[169,523],[139,522],[135,516],[136,510],[127,506]],-143,521,-90,154);
  extract(final,[[435,312],[509,301],[547,315],[549,331],[490,345],[433,334]],191,338,-95,493);
  // The deck and a short fan share the star motif of her raised cards.
  const back=painted(128,176,(c,w,h)=>{
    c.fillStyle='#cea367';c.fillRect(0,0,w,h);
    c.fillStyle='#302539';c.fillRect(5,5,w-10,h-10);
    c.strokeStyle='#a5784b';c.lineWidth=2;c.strokeRect(11,12,w-22,h-24);
    for(const [x,y,r] of [[64,88,32],[25,27,6],[103,27,6],[25,149,6],[103,149,6]]){
      c.fillStyle='#e0b670';c.beginPath();
      for(let j=0;j<8;j++){const a=j*tau/8,k=j%2?r*.28:r;c.lineTo(x+k*Math.cos(a),y+k*Math.sin(a))}
      c.closePath();c.fill();
    }
  });
  for(const [x,z,a,h] of [[93,14,-.21,10],[-39,41,.4,2],[-18,42,.03,4],[3,40,-.35,6]]){
    const card=group(x,0,z,veil.root);card.rotation.y=a;
    box(card,edgeWood,0,h*.5,0,45,h,64);
    panel(back,0,h+.3,0,45,64,card).rotation.x=-Math.PI/2;
    shade(card,4,1,4,88,97);
  }
  // A flat ledger in perspective under the raven's quill.
  const page=new T.MeshBasicMaterial({color:0xe7c795});
  const ledger=group(74,1,-86,bet.root);ledger.rotation.y=.19;
  box(ledger,dark,0,2,0,158,6,126);
  shade(bet.root,78,1,-72,228,166);
  for(const side of [-1,1]){
    box(ledger,page,side*38,6,0,74,4,119);
    const notes=painted(128,192,(c,w,h)=>{
      c.fillStyle='#e7c795';c.fillRect(0,0,w,h);
      c.fillStyle='#913d24';c.fillRect(12,16,80,5);
      c.strokeStyle='#774323';c.lineWidth=2;
      for(let i=0;i<10;i++){
        c.beginPath();c.moveTo(12,36+14*i);
        for(let j=0;j<16;j++)c.lineTo(12+4*j,36+14*i-6*random());
        c.stroke();c.fillStyle='#58342c';c.fillRect(86,35+14*i,8+19*random(),2);
      }
    });
    panel(notes,side*38,8.25,0,73,118,ledger).rotation.x=-Math.PI/2;
  }
  for(const [x,z] of [[-77,18],[-47,23]]){
    mesh(disk,new T.MeshBasicMaterial({map:maps.penny}),x,3,z,12,12,1,bet.root).rotation.x=-Math.PI/2;
    drum(bet.root,wood,x,1,z,12,3);
  }

  // One continuous floor. The back and side walls meet at the same grade.
  const board=maps.deck.clone();
  board.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);
  board.repeat.set(3.4,3.2);board.wrapS=board.wrapT=T.MirroredRepeatWrapping;board.needsUpdate=true;
  // Merge the boards into the shaded edges of the painted walls. Candle
  // pools are computed once in world space and stay under their tables.
  const spillMap=painted(768,1152,(c,w,h)=>{
    c.fillStyle='#4d4347';c.fillRect(0,0,w,h);
    for(const {root} of tables){
      const u=(.5+root.position.x/3.5)*w,v=(.5+(root.position.z+1.88)/5.0)*h;
      const pool=c.createRadialGradient(u,v,0,u,v,145);
      pool.addColorStop(0,'#e7bf92');pool.addColorStop(.28,'#ac8666');
      pool.addColorStop(.76,'#80604544');pool.addColorStop(1,'#70564400');
      c.fillStyle=pool;c.fillRect(u-150,v-150,300,300);
    }
  });
  const boards=panel(board,0,floorY,-1.88,3.5,5.0,scene);
  boards.material.onBeforeCompile=shader=>{
    shader.uniforms.pools={value:spillMap};
    shader.vertexShader='varying vec2 deckUV;\n'+shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\n deckUV=uv;');
    shader.fragmentShader='uniform sampler2D pools; varying vec2 deckUV;\n'+shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb*=texture2D(pools,deckUV).rgb;');
  };
  boards.rotation.x=-Math.PI/2;

  const rafters=panel(board,0,.775,-1.68,3.5,5.3,scene);
  rafters.rotation.x=Math.PI/2;rafters.material.color.setRGB(.14,.14,.18);
  const beamWood=maps.deck.clone();
  beamWood.rotation=Math.PI/2;beamWood.center.set(.5,.5);beamWood.needsUpdate=true;
  const grain=(map,color)=>new T.MeshBasicMaterial({map,color});
  const fascia=grain(beamWood,0x88665a),under=grain(beamWood,0x47373e),upright=grain(maps.deck,0x967865);
  const ceiling=new T.BoxGeometry(2.72,.087,.087);
  for(const z of [.43,-.51,-1.55,-2.44,-3.32]){
    mesh(ceiling,[under,under,under,under,fascia,fascia],0,.702,z,1.05,1,1,scene);
  }
  function wall(key,x,z,h,turn,light){
    const o=painting(scene,key,x,floorY+h*.5-.078,z,h,light);
    if(key!=='shelves'){
      o.material.transparent=true;
      o.material.alphaTest=0;
      o.material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
          '#include <map_fragment>\n diffuseColor.a*=smoothstep(.05,.23,vUv.y);');
      };
      o.renderOrder=-5;
    }
    o.rotation.y=turn;
  }
  wall('interior',.32,-3.78,1.39,0,.64);
  wall('entry',1.27,-.32,1.84,-Math.PI/2,.58);
  // Meet the ends of the side murals behind the posts. An offset in
  // depth prevents the overlapping paint from flickering at grazing angles.
  wall('interior',1.276,-2.735,1.12,-Math.PI/2,.53);
  wall('shelves',-1.07,-.28,1.21,Math.PI/2,.8);
  wall('entry',-1.078,-2.66,1.51,Math.PI/2,.56);
  // The last booth is recessed into the far wall, behind its own arch.
  const recess=painting(scene,'alcove',.10,-.115,-3.31,1.64,.98);
  recess.material.transparent=true;
  recess.material.alphaTest=0;
  recess.material.depthWrite=false;
  recess.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.a*=smoothstep(.417,.566,vUv.y);');
  };
  recess.renderOrder=-4;
  shade(scene,.10,floorY+.001,-3.10,1.47,.62,.90);
  for(const side of [-1,1]){
    const x=.10+side*.46;
    shade(scene,x,floorY+.002,-3.25,.19,.28);
    box(scene,upright,x,.174,-3.30,.063,.86,.078);
    box(scene,under,x,-.186,-3.30,.083,.138,.089);
    box(scene,fascia,x,.513,-3.30,.086,.05,.10);
    const brace=box(scene,fascia,x-side*.084,.498,-3.29,.042,.27,.055);
    brace.rotation.z=side*.88;
    shade(scene,x,floorY+.002,-3.30,.23,.19);
  }
  box(scene,under,.10,.578,-3.31,.982,.081,.094);
  // Shelves behind the corner bar.
  wall('shelves',-1.61,-.68,1.16,.62,.73);
  // Close the end of the shelving with a return under the ceiling.
  mesh(ceiling,fascia,-1.16,.714,-.94,.61,.92,1.1,scene).rotation.y=.62;
  // Supporting posts leave a free passage through the centre.
  const post=new T.BoxGeometry(.084,1.08,.078);
  for(const [x,z] of [[-.515,-1.444],[.585,-.166],[1.224,-1.549],[-1.01,-3.586],[-1.005,-1.69],[1.18,-3.59]]){
    shade(scene,x,floorY+.001,z,.38,.33);
    mesh(post,[fascia,under,under,under,upright,under],x,.276,z,1,1,1,scene);
    mesh(post,fascia,x,.572,z,1.31,.058,1.25,scene);
    mesh(post,upright,x,-.18,z,1.26,.14,1.22,scene);
  }

  for(const [x,z,height] of [[.37,-.63,.361],[-.475,-1.91,.425],[-.372,-2.782,.228],[.36,-2.953,.425]]){
    const fixture=group(x,height,z);
    const stem=new T.MeshBasicMaterial({color:0x231820});
    const length=.69-height-.072;
    mesh(new T.CylinderGeometry(.0027,.0027,length,5),stem,0,.075+length*.5,0,1,1,1,fixture);
    painting(fixture,'lantern',0,0,0,.17);
    light({root:fixture},0,-.03,.267,.66);
  }

  // Build the inn against a 1200-unit elevation.
  const sizePx=.00131;
  function point(u,v,d){
    const f=1-d;
    return new T.Vector3((u-595)*sizePx*f,.071+(456-v)*sizePx*f,d);
  }
  const ink=tint=>new T.MeshBasicMaterial({color:tint,side:T.DoubleSide});
  const outer=new T.MeshBasicMaterial({map:maps.exterior,side:T.DoubleSide});
  function shape(loop,d,material=outer,parent=outside,holes=[]){
    const flat=l=>l.map(([u,v])=>new T.Vector2(u,v));
    const triangles=T.ShapeUtils.triangulateShape(flat(loop),holes.map(flat));
    const geo=new T.BufferGeometry(),verts=[],tex=[];
    for(const [u,v,z=d] of loop.concat(...holes)){
      verts.push(...point(u,v,z).toArray());tex.push(u/1200,1-v/898.4);
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
    geo.setIndex(triangles.flat());
    return mesh(geo,material,0,0,0,1,1,1,parent);
  }
  function edge(a,b,material,parent=outside,closed=true){
    const pos=[],ids=[];
    for(let i=0;i<a.length;i++){
      pos.push(...point(...a[i]).toArray(),...point(...b[i]).toArray());
      if(!closed&&i===a.length-1)continue;
      const j=2*i,k=(j+2)%(2*a.length);
      ids.push(j,j+1,k,k,j+1,k+1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setIndex(ids);mesh(geo,material,0,0,0,1,1,1,parent);
  }
  function volume(loop,z,depth,side,parent=outside){
    shape(loop,z,outer,parent);
    edge(loop.map(p=>[...p,z]),loop.map(p=>[...p,z-depth]),ink(side),parent);
  }
  function arch(r,bottom,z){
    const outline=[[595-r,bottom,z]];
    for(let i=0;i<=40;i++){
      const angle=Math.PI*i/40;
      outline.push([595-r*Math.cos(angle),420-r*Math.sin(angle),z]);
    }
    outline.push([595+r,bottom,z]);return outline;
  }
  const jamb=arch(100,701,0),stone=arch(167,710,.043);
  shape([[0,0],[1200,0],[1200,780],[0,780]],0,outer,outside,[jamb]);
  // A ring of thick voussoirs with a splayed inner reveal.
  for(let i=1;i<stone.length;i++){
    const a=stone[i-1],b=stone[i],c=jamb[i],d=jamb[i-1];
    shape([a,b,[...c.slice(0,2),.034],[...d.slice(0,2),.034]],0);
  }
  edge(stone,arch(167,710,0),ink(0x211720),outside,false);
  edge(arch(100,701,.034),arch(101,702,-.044),ink(0x452719),outside,false);
  // Rectangular lintels and overhanging corbels have real thickness.
  for(const [x0,x1] of [[326,406],[784,870]]){
    volume([[x0,160],[x1,160],[x1,664],[x0,664]],.057,.071,0x362020);
    volume([[x0-11,659],[x1+7,659],[x1+25,786],[x0-28,786]],.076,.077,0x2c2325);
  }
  volume([[266,74],[937,74],[936,134],[904,177],[295,177],[263,129]],.119,.122,0x25151c);
  for(const x0 of [298,446,580,712,840]){
    const large=x0<340||x0>820;
    const bottom=large?287:201;
    volume([[x0,131],[x0+(large?62:45),131],[x0+(large?74:46),bottom],[x0+7,bottom]],.142,.102,0x38221b);
  }
  volume([[221,271],[248,253],[293,278],[293,379],[277,389],[222,361]],.085,.086,0x160e12);
  volume([[914,337],[951,302],[991,336],[977,402],[951,416],[926,401]],.089,.085,0x60321a);
  const streetLight=glow(outside,...point(951,369,.103).toArray(),.371,.52);
  // Pivot on the inside face of the right jamb. The planks are constructed
  // in local units with parallel sides, independent of the facade projection.
  const unit=sizePx*1.018;
  const door=group(98*unit,.071-(701-456)*unit,-.048,outside);
  const leaf=group(-98*unit,0,0,door);
  leaf.scale.setScalar(unit);
  const timber=ink(0x51291b),darkOak=ink(0x321811),iron=ink(0x271d20);
  const lamplight=ink(0x95532c);
  function solid(path,z,depth,front,side,bevel=.8){
    const geo=new T.ExtrudeGeometry(path,{steps:1,depth,bevelEnabled:true,bevelThickness:bevel,
      bevelSize:bevel,bevelSegments:1,curveSegments:16});
    const {position,uv}=geo.attributes;
    for(let i=0;i<position.count;i++)uv.setXY(i,(595+position.getX(i))/1200,1-(701-position.getY(i))/898.4);
    return mesh(geo,[front,side],0,0,z,1,1,1,leaf);
  }
  for(const [a,b] of [[-96,-51],[-48.5,1],[3.5,47],[49.5,96]]){
    const plank=new T.Shape();plank.moveTo(a,6);plank.lineTo(b,6);
    for(let j=0;j<=16;j++){
      const u=b+(a-b)*j/16;
      plank.lineTo(u,281+Math.sqrt(96*96-u*u));
    }
    plank.closePath();
    solid(plank,0,28,outer,timber,1);
  }
  const block=new T.BoxGeometry();
  const beam=(mat,x,y,z,w,h,d)=>mesh(block,mat,x,y,z,w,h,d,leaf);
  beam(darkOak,0,153,3,186,291,5);
  const curved=new T.Shape();curved.moveTo(-91,281);curved.absarc(0,281,91,Math.PI,0,true);curved.closePath();
  solid(curved,0,5,outer,darkOak);
  const rivet=new T.SphereGeometry(1,10,7);
  for(const y of [69,290]){
    const batten=new T.Shape();
    batten.moveTo(-94,y-12);batten.lineTo(92,y-12);batten.lineTo(92,y+12);
    batten.lineTo(-94,y+12);batten.closePath();
    solid(batten,29,9,outer,darkOak,1.3);
    beam(timber,0,y,-5,184,23,11);
    beam(lamplight,0,y+12,38,184,1,1);
  }
  for(const y of [69,257]){
    const strap=new T.Shape();
    strap.moveTo(97,y-6);strap.lineTo(33,y-8);strap.lineTo(23,y);strap.lineTo(33,y+8);strap.lineTo(97,y+6);
    solid(strap,y===69?39:30,4,outer,iron);
    for(const x of [-74,-43,52,81]){
      const z=y===69?(x>0?43:39):(x>0?35:39);
      mesh(rivet,iron,x,x<0&&y>200?290:y,z,3.8,3.8,2.7,leaf);
      mesh(rivet,ink(0xb7763a),x+1,(x<0&&y>200?290:y)+1.1,z+2.3,1.24,.8,.66,leaf);
    }
    const barrel=new T.CylinderGeometry(5,5,35,10);
    mesh(barrel,iron,98,y,0,1,1,1,leaf);
  }
  const plate=new T.Shape();
  for(const [i,[u,v]] of [[-86,136],[-76,129],[-66,136],[-66,185],[-76,194],[-86,185]].entries())
    i?plate.lineTo(u,v):plate.moveTo(u,v);
  solid(plate,29,5,outer,iron);
  const knob=mesh(new T.CylinderGeometry(8,8,14,12),iron,-76,171,40,1,1,1,leaf);
  knob.rotation.x=Math.PI/2;
  beam(iron,-60,171,47,39,8,8);
  // The lever casts a fixed occlusion patch on the panel behind it.
  beam(darkOak,-56,169,29,32,10,1);
  mesh(rivet,ink(0x9d6744),-40,173,51,2.2,1.2,.9,leaf);
  beam(ink(0xa86c35),-60,175,48,37,1.2,5);
  mesh(rivet,iron,-41,171,47,5.7,5.7,5.7,leaf);
  // Warm reflected light on the exposed latch edge.
  beam(ink(0x713815),-97,148,13,1.3,276,23);
  beam(ink(0xfdb451),-97,148,2,1.45,276,1.5);
  // Horizontal ground and two separate risers. The grade at the back of
  // each step exactly meets the next stone face.
  const tread=(v0,v1,z0,z1)=>shape([[0,v0,z0],[1200,v0,z0],[1200,v1,z1],[0,v1,z1]],0);
  const topZ=.127,baseZ=.183;
  shape([[406,701,-.017],[784,701,-.017],[806,734,topZ],[388,734,topZ]],0);
  shape([[388,734],[806,734],[808,772],[387,772]],topZ);
  shape([[387,772,topZ],[808,772,topZ],[843,794,baseZ],[351,794,baseZ]],0);
  shape([[351,794],[843,794],[841,833],[348,833]],baseZ);
  shape([[0,779],[1200,779],[1200,898],[0,898]],-.002);
  tread(772,899,0,.287);
  // Continue the cobbled street toward the camera under the opening title.
  const street=shape([[0,899,.287],[1200,899,.287],[2040,1430,.68],[-840,1430,.68]],0);
  street.geometry.attributes.uv.setXY(2,1,.059);
  street.geometry.attributes.uv.setXY(3,0,.059);
  const spill=glow(outside,0,.005,-.064,.596,0);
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

  // Throw a pair of bone dice into the clear patch below Ambrose's hands.
  // Roll along the tabletop in the same local units as the dice atlas.
  const diceRoot=group(0,0,0,final.root);
  diceRoot.scale.setScalar(801);
  const felt=0;
  const bones=[-1,1].map(side=>{
    const die=mesh(shell,ivory,0,0,0,.031,.031,.031,diceRoot);
    const shadow=panel(pad,0,0,0,.089,.062,diceRoot,true);
    shadow.rotation.x=-Math.PI/2;
    return age=>{
      age-=.138+side*.049;
      die.visible=shadow.visible=age>=0;
      if(age<0)return;
      let dt=age,lift=0;
      for(const span of [.458,.23,.116,.059]){
        if(dt<span){lift=1.872*dt*(span-dt);break}
        dt-=span;
      }
      const spin=Math.pow(1-clamp(age/.904),1.58),roll=1-Math.pow(1-clamp(age/.921),2);
      const x=side*(.052+.014*(1-roll))-.008,z=.328-roll*(.217+.017*side);
      die.position.set(x,felt+.0156+lift+.006*clamp(spin*21),z);
      die.rotation.set(0,side*(.413+spin*6.45),0);
      die.rotateX(8.6*spin+(side>0?tau/4:0));die.rotateZ(5*spin);
      shadow.position.set(x+.004,felt+.0006,z+.001);
      shadow.material.opacity=clamp(.94-6.3*lift);
    };
  });
  for(const [s,x,z,a] of [[supper,67,57,.4],[supper,94,77,-.1],[supper,98,41,.55],[watch,-13,27,.3],[watch,25,18,-.23],[keeper,-84,54,.5],[keeper,-55,81,.25],[keeper,-40,49,-.3]]){
    const die=mesh(shell,ivory,x,9,z,18,18,18,s.root);
    die.rotation.y=a;
    die.rotateX(Math.round(a*4)*tau/4);
    shade(s.root,x+4,.8,z+3,46,44);
  }
  // Local to the wrist so camera motion cannot displace the catch.
  const paw=bet.people[0];
  const heads=new T.MeshBasicMaterial({map:maps.penny,alphaTest:.37});
  const coin=mesh(new T.CylinderGeometry(1,1,1,36),[ink(0xd28936),heads,heads],0,0,0,13,2.6,13,paw);
  const glint=glow(paw,0,0,0,139,.5);
  const palmShadow=panel(pad,0,0,2,36,9,paw,true);
  function toss(age){
    const u=clamp((age-.236)/1.117), arc=4*u*(1-u);
    paw.material.map=u<.376 ? maps.flick : maps.bet;
    const x=246+11*u+67*arc,y=367+44*u-175*arc;
    coin.position.set(x-165,498-y,5+31*arc);
    coin.rotation.set(.32+tau*2*u+.79*arc,.316,.071+.384*arc);
    glint.position.copy(coin.position);glint.position.y+=6;glint.position.z+=16;
    glint.material.opacity=.806*Math.pow(arc,13);
    palmShadow.position.set(257-165,498-416,2);
    palmShadow.material.opacity=.91*ease(.765,1,u);
  }
  const points=new T.BufferGeometry(),coords=[];
  for(let i=0;i<226;i++)coords.push(random()*2-.99,random()*1.19-.585,random()*3.9-3.5);
  points.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  const dust=new T.Points(points,new T.PointsMaterial({color:0xffcf87,map:bloom,transparent:true,depthWrite:false,size:.009,opacity:.6,blending:T.AdditiveBlending}));
  scene.add(dust);

  const logo=$('#logo'),captions=[...$('#captions').children];
  // Time, eye xyz and heading in degrees. Non-uniform Hermite interpolation
  // keeps velocity continuous, including at the doorway and the coin toss.
  const path=[
    [0,    -.135, .052,2.12,  -5],
    [1.18, -.072, .042,1.49, -4.2],
    [2.35, -.028, .018,.878, -1.7],
    [3.05, -.008, .005,.584,  3],
    [3.66,  .026, .022,.39,  28],
    [4.48,  .046, .056,.158, 41],
    [5.31,  .020, .056,.018, 47],
    [5.94, -.029, .052,-.069,11],
    [6.56, -.071, .051,-.17,-30],
    [7.04, -.09, .049,-.296,-36],
    [7.92, -.093, .049,-.595,-24],
    [8.88, -.065, .060,-.80,-32],
    [9.46, -.041, .053,-.912,-31],
    [10.21, .050, .049,-1.080,18],
    [10.75, .101, .052,-1.226,35],
    [11.40, .111, .052,-1.403,44],
    [11.95, .090, .041,-1.550,39],
    [12.35, .071, .039,-1.696,29],
    [13.12, .054, .045,-1.902,41],
    [13.63, .054, .053,-2.012,45],
    [14.48, .073, .086,-2.276,-2],
    [15.4,  .089, .088,-2.427,-1],
    [16.85, .10,  .078,-2.50, 0]
  ];
  function travel(t){
    let i=0;while(i<path.length-2&&path[i+1][0]<t)i++;
    const a=path[i],b=path[i+1],prev=path[i-1]||a,next=path[i+2]||b;
    const span=b[0]-a[0],u=clamp((t-a[0])/span);
    function value(k){
      const m=span*(b[k]-prev[k])/(b[0]-prev[0]);
      const n=next===b?0:span*(next[k]-a[k])/(next[0]-a[0]);
      return a[k]+(b[k]-a[k])*u*u*(3-2*u)+u*(1-u)*(m*(1-u)-n*u);
    }
    return [value(1),value(2),value(3),value(4)*Math.PI/180];
  }
  function render(t){
    const [x,y,z,yaw]=travel(t),land=ease(.52,1.45,camera.aspect);
    const shop=ease(2.93,4.16,t)*(1-ease(5.2,6.58,t));
    const half=.412-.048*shop+.043*ease(2.6,3.8,t)+.006*ease(13.65,15.55,t)-.038*land*(1-ease(13.8,16,t))+.042*land*ease(13.9,16,t);
    const opening=Math.min(.399,.465/camera.aspect);
    camera.fov=2*Math.atan(opening+(half-opening)*ease(.92,2.85,t))*180/Math.PI;
    camera.position.set(x,y-.003*land*ease(14,16,t),z);
    // Tilt into the room instead of pushing the furniture up the screen.
    const tilt=.068*ease(3,4.3,t)+.051*ease(5,6.55,t)+.013*ease(12.8,15.2,t);
    camera.rotation.set(-tilt,yaw,0,'YXZ');
    camera.updateProjectionMatrix();
    outside.visible=z>.38;
    door.rotation.y=-1.54*ease(.51,2.43,t);
    streetLight.material.opacity=.48+.048*Math.sin(12*t);
    spill.material.opacity=.28*ease(.56,1.36,t)*(1-ease(1.42,2.61,t));
    for(const s of tables){
      const pos=s.root.position;
      const depth=(z-pos.z)*Math.cos(yaw)+(x-pos.x)*Math.sin(yaw);
      const near=1-ease(.20,.42,depth);
      const view=Math.atan2(x-pos.x,z-pos.z)-s.angle;
      // Let the player glimpse a silhouette across the room. Reveal the
      // host's eyes in candlelight only on the final turn into his alcove.
      const shadow=s===final?1-ease(14.12,14.86,t):0;
      const distanceShade=(1-.36*near-.48*ease(.88,2.75,depth))*(1-.68*shadow);
      // Furniture never turns. Faces follow the viewer by a few degrees
      // around each actor's resting elbow, independent of camera panning.
      for(const {o,defocus,turn} of s.layers){
        o.rotation.y=turn*Math.tanh(view);
        defocus.value=3.05*near+.84*ease(1.12,2.8,depth)+1.12*shadow;
        o.material.color.setScalar(distanceShade);
      }
    }
    for(const {lamp,power,phase} of lamps){
      const flutter=.94+.091*Math.sin(7*t+phase)+.047*Math.sin(16*t+phase);
      lamp.material.opacity=power*flutter;
      lamp.scale.y=lamp.scale.x*flutter;
    }
    toss(t-7.81);
    bones.forEach(update=>update(t-14.52));FarkBone.update(t*1000);
    dust.position.y=t*.004-.04;
    dust.visible=t>1.66;
    dust.material.opacity=.54*ease(1.66,2.65,t);
    logo.style.opacity=1-ease(.49,1.39,t);
    [[-.246,1.94],[1.94,3.77],[3.77,5.92],[5.92,10.36]].forEach(([start,b],j)=>{
      const fade=Math.min(.24,(b-start)*.102);
      const k=ease(start,start+fade,t);
      captions[j].style.opacity=k*(1-ease(b-fade,b,t));
      captions[j].style.transform='translateY('+(1-k)*9+'px)';
    });
    transport.style.opacity=1-ease(13.65,14.2,t);
    transport.hidden=t>=14.2;
    stage.style.opacity=1-ease(16.12,duration,t);
    renderer.render(scene,camera);
  }

  let elapsed=0, last=0, frame=0, paused=false, pulse=0, fading=false;
  let reduced=false, samples=0, slow=0, pixelRatio=0;
  function size(){
    if(leaving||!innerWidth||!innerHeight)return;
    const w=innerWidth,h=innerHeight;
    pixelRatio=Math.min(devicePixelRatio,reduced?1.35:2,Math.sqrt((reduced?1300000:2300000)/(w*h)));
    renderer.setDrawingBufferSize(w,h,pixelRatio);
    camera.aspect=w/h;
    slow=samples=0;
    render(elapsed);
  }
  // Only real playback crosses these contacts. Resize redraws, pausing,
  // background time and skipping must never replay or queue them.
  const contacts=[[.56,'latch'],[7.81+.236,'flick'],[7.81+.236+1.117,'palm']];
  for(const side of [-1,1]){
    const landing=14.52+.138+side*.049+.458;
    contacts.push([landing,'land'],[landing+.23,'bounce']);
  }
  contacts.sort((a,b)=>a[0]-b[0]);
  let nextContact=0;
  function tick(now){
    const dt=last?Math.max(0,now-last):0;
    // A single downshift only after sustained slow frames. Ignore startup,
    // pauses and OS stalls. Text and controls retain their native resolution.
    if(!reduced&&pixelRatio>1.35&&elapsed>.55&&elapsed<13.8&&dt>0&&dt<180){
      if(dt>42)slow++;
      if(++samples===24){
        if(slow>=15){
          reduced=true;
          pixelRatio=Math.min(1.35,Math.sqrt(1300000/(innerWidth*innerHeight)));
          renderer.setPixelRatio(pixelRatio);
        }
        slow=samples=0;
      }
    }
    elapsed=Math.min(duration,elapsed+Math.min(dt/1000,.12));
    last=now;
    if(embedded&&!fading){
      if(elapsed>=16.12){fading=true;parent.postMessage('fark:intro-fading','*');}
      else if(now-pulse>1000){pulse=now;parent.postMessage('fark:intro-playing','*');}
    }
    try{render(elapsed);}catch(e){console.error(e);enter();return;}
    if(embedded&&!document.hidden){
      while(nextContact<contacts.length&&contacts[nextContact][0]<=elapsed){
        const [,name]=contacts[nextContact++];
        parent.postMessage('fark:intro-sfx:'+name,'*');
      }
    }
    if(elapsed<duration)frame=requestAnimationFrame(tick);
    else finish();
  }
  function playback(stop){
    cancelAnimationFrame(frame); last=0; slow=samples=0; paused=stop;
    if(embedded&&!leaving)parent.postMessage(stop?'fark:intro-paused':'fark:intro-playing','*');
    pause.title=stop?'Resume':'Pause';pause.setAttribute('aria-label',pause.title);
    pause.toggleAttribute('data-paused',stop);
    if(!leaving&&!stop&&elapsed<duration&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  let leaving=false;
  function finish(){
    if(leaving)return;
    leaving=true;
    playback(true);
    removeEventListener('resize',size);
    const skip=elapsed<duration;
    elapsed=duration;
    transport.hidden=true;
    if(skip)stage.style.transition='opacity .22s ease';
    stage.style.opacity=0;
    // Notify immediately on a natural ending, before the fully transparent
    // child frame can be suspended. The host already holds the last fade.
    if(embedded&&!skip)enter();else setTimeout(enter,skip?230:90);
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
  if(embedded)parent.postMessage('fark:intro-ready','*');
  playback(false);
  }
  play().catch(e=>{console.error(e);enter();});
})();
