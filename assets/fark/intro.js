// The Last Table. All distances in metres. The front door is z = 0.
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
  const art = 'Art/Assets/', files = {
    wood:'assets/Environment_ART/match.png',
    street:art+'Homescreen/optimized/bg_opt.webp',
    shelves:art+'Store/optimized/Store_back_opt.webp',
    keeper:art+'Store/optimized/Store_char_opt.webp',
    wall:art+'Backgrounds/MAIN/MABEL/optimized/Mabel_env_BG_opt.webp',
    oak:'assets/Environment_ART/table_commoner.webp',
    north:art+'Backgrounds/MAIN/AMBROSE/optimized/Ambrose_env_BG_opt.webp',
    west:art+'Backgrounds/MAIN/ALDRIC/optimized/Aldric_env_BG_opt.webp',
    blue:art+'Backgrounds/MAIN/FINNICK/optimized/Finnick_env_BG_opt.webp',
    panel:'assets/Night_Art/plate_room.png',
    alcove:art+'Backgrounds/MAIN/WHISPER/optimized/Whisper_env_BG_opt.webp'
  };
  ['Mudge','Rilla','Roan'].forEach(name=>{files[name]=art+'Frames/Patrons/Characters/optimized/'+name+'_opt.webp'});
  ['Grog','Mabel','Finnick','Corvus','Brutus','Aldric','Whisper','Ambrose'].forEach(name=>{
    files[name]=art+'Backgrounds/MAIN/'+name.toUpperCase()+'/optimized/'+name+'_env_Foreground_ready_opt.webp';
  });
  const kitchen=['lantern','candle','bottle01','coins','mug01','bread','bowl_full','jug','towel01','wine','bottle02','loaf','cheese','pouch02','key','singleCoin'];
  kitchen.forEach(name=>{
    files[name]=art+'Match/Commoner/Props/optimized/'+name+'_opt.webp';
  });
  const images={};
  await Promise.all(Object.entries(files).map(async ([name,path])=>{
    const img=new Image(); img.src=path; images[name]=img; await img.decode();
  }));
  await document.fonts.ready;
  const T=window.THREE, renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true,alpha:false});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(48,1,.045,50);
  scene.background=new T.Color(0x1c121a);
  scene.fog=new T.FogExp2(0x523539,.063);
  const rectangle=new T.PlaneGeometry(), block=new T.BoxGeometry();
  function painted(w,h,draw) {
    const surface=document.createElement('canvas'); surface.width=w; surface.height=h;
    draw(surface.getContext('2d'),w,h);
    return new T.CanvasTexture(surface);
  }
  function cut(name,x=0,y=0,w=1,h=1,width=640) {
    const im=images[name], sw=im.width*w, sh=im.height*h;
    const wide=Math.min(width,Math.round(sw));
    return painted(wide, Math.round(wide*sh/sw), (c,a,b)=>{
      c.drawImage(im,im.width*x,im.height*y,sw,sh,0,0,a,b);
    });
  }
  function group(x,y,z,parent=scene) {
    const g=new T.Group(); parent.add(g); g.position.set(x,y,z); return g;
  }
  function mesh(geo,material,x,y,z,w,h,d,parent){
    const o=new T.Mesh(geo,material);
    parent.add(o); o.scale.set(w,h,d); o.position.set(x,y,z); return o;
  }
  function panel(map,x,y,z,w,h,color=0xffffff,parent=scene,transparent=false){
    const mat=new T.MeshBasicMaterial({map,color,side:T.DoubleSide,alphaTest:transparent ? .001 : .45,transparent,depthWrite:!transparent});
    return mesh(rectangle,mat,x,y,z,w,h,1,parent);
  }
  // Board grain, seams and sunken nail heads. Orient each beam's grain
  // along its long axis and shade the faces separately.
  function timber(tall,boards){
    return painted(tall?192:896,tall?896:384,(c,w,h)=>{
      if(tall){c.drawImage(images.wood,238,0,249,1880,0,0,w,h)}
      else { c.save();c.translate(w,0);c.rotate(tau/4);c.drawImage(images.wood,0,0,1080,1920,0,0,h,w);c.restore(); }
      c.fillStyle='#56302253';c.fillRect(0,0,w,h);
      if(tall){c.translate(w,0);c.rotate(tau/4);[w,h]=[h,w]}
      for(let j=0;j<boards;j++){
        const y=Math.floor(j*h/boards),height=Math.round(h/boards);
        const grad=c.createLinearGradient(0,y,0,y+height);
        grad.addColorStop(0,'#180d10da');grad.addColorStop(.034,'#df9e5669');grad.addColorStop(.28,'#d4944d16');
        grad.addColorStop(.87,'#210c1236');grad.addColorStop(1,'#130b0cbd');
        c.fillStyle=grad;c.fillRect(0,y,w,height);
        for(let i=0;i<32;i++){
          const a=random()*w,b=y+height*random(),l=20+random()*208;
          c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(a+l*.6,b+random()*9-4,a+l,b+2);
          c.lineTo(a+l*.31,b+random()*5);c.closePath();
          c.fillStyle=random()<.66?'#230c1157':'#fac97a38';c.fill();
        }
        for(const x of [31,w-32]) {
          c.fillStyle='#3a1c18';c.beginPath();c.arc(x,y+.5*height,6,0,tau);c.fill();
          c.fillStyle='#916b4c';c.beginPath();c.arc(x-1,y+.5*height+1,3,0,tau);c.fill();
        }
      }
      const shade=c.createLinearGradient(0,0,w,0);
      shade.addColorStop(0,'#160e1685');shade.addColorStop(.42,'#fff0a300');shade.addColorStop(1,'#1c0d1042');
      c.fillStyle=shade;c.fillRect(0,0,w,h);
    });
  }
  const postGrain=timber(true,1),planks=timber(false,4),trim=timber(false,1);
  const materials=new Map();
  function beam(x,y,z,w,h,d,color=0x5d4444,parent=scene){
    const tall=h>Math.max(w,d),wide=w>h&&w>d, key=[color,tall,wide,h>.41].join('/');
    if(!materials.has(key)){
      const m=(map,s)=>new T.MeshBasicMaterial({map,color:new T.Color(color).multiplyScalar(s)});
      const side=m(tall?postGrain:trim,.67), face=m(tall?postGrain:h>.41?planks:trim,1.05);
      materials.set(key,[side,side,m(planks,1.23),m(trim,.49),face,face]);
    }
    return mesh(block,materials.get(key),x,y,z,w,h,d,parent);
  }

  // Upright game sprites, always facing the eye in their own parent's
  // coordinates. A rounded relief gives their edges shade. The footline
  // stays in the same place when the camera passes a seat.
  const mobile=[],localEye=new T.Vector3();
  const relief=new T.PlaneGeometry(1,1,24,16);
  const p=relief.attributes.position, shade=[];
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)*2,v=p.getY(i)*2, curve=(1-u*u)*(1-v*v);
    p.setZ(i,curve);
    const k=.82+.19*curve+.067*v;
    shade.push(k*1.032,k,k*.974);
  }
  relief.setAttribute('color',new T.Float32BufferAttribute(shade,3));
  function upright(o,depth=.08,tilt=0){
    o.geometry=relief;o.scale.z=Math.abs(o.scale.x)*depth;
    o.material.vertexColors=true;
    o.rotation.order='YXZ';o.rotation.x=-tilt;
    mobile.push(o);return o;
  }
  function faceEye(){
    for(const o of mobile){
      o.parent.worldToLocal(localEye.copy(camera.position));
      localEye.sub(o.position);
      o.rotation.y=Math.atan2(localEye.x,localEye.z);
    }
  }
  const contact=painted(128,128,c=>{
    const g=c.createRadialGradient(64,64,8,64,64,64);
    g.addColorStop(0,'#18080bfa');g.addColorStop(.56,'#1a080aa4');g.addColorStop(1,'#14080900');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  function shadow(parent,x,y,z,w,d){
    const o=panel(contact,x,y,z,w,d,0xffffff,parent,true);
    o.rotation.x=-tau/4;
    return o;
  }
  const bloom=painted(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#fff4b8'); g.addColorStop(.12,'#ffb34ba0');
    g.addColorStop(.36,'#ff7e2855'); g.addColorStop(1,'#ff6d2200'); c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  const flames=[];
  function shine(x,y,z,size,power,parent=scene){
    const o=panel(bloom,x,y,z,size,size,0xffffff,parent,true);
    o.material.blending=T.AdditiveBlending; o.material.fog=false;
    flames.push({o,power,phase:random()*tau});return o;
  }
  const props={};for(const n of kitchen)props[n]=cut(n);
  function prop(n,x,y,z,width,parent=scene) {
    // Food is seen at a slant from above. A mug or jug is upright.
    const incline=['cheese','bowl_full','coins','singleCoin','key'].includes(n) ? .91 : n==='bread' ? .52 : 0;
    const h=width*props[n].image.height/props[n].image.width;
    const foot=n==='lantern'||n==='towel01' ? y : y+.002;
    const o=panel(props[n],x,foot+h*.5*Math.cos(incline),z,width,h,0xffffff,parent);
    if(n!=='towel01')upright(o,n==='lantern' ? .032 : .12,incline);
    if(n!=='lantern'&&n!=='towel01'){
      shadow(parent,x,foot+.018,z+.017,width*1.6,width*1.32);
      shadow(parent,x,foot+.015,z+.017,width*1.04,width*.66);
    }
    if(n==='lantern'||n==='candle')shine(x,y+h*(n==='lantern' ? .33 : .83),z+.055,width*(n==='lantern'?4.6:3.44),.73,parent);
    if(n==='candle')shine(x,y+.23*h,z,.94,.26,parent).rotation.x=-tau/4;
    return o;
  }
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
  shine(1.025,2.41,.03,1.5,.48,front);
  shine(-1.96,1.85,.02,3.1,.32,front);
  const spill=shine(0,1.55,-.14,2.9,.82);
  const shelves=cut('shelves',0,.05,1,.425,1024);
  const hearth=cut('wall',0,0,1,.51,960);

  // A back room opened up behind the original counter. Keep the low
  // rafters and let each bay borrow its colour from its own painting.
  const north=cut('north',0,.015,1,.439,960);
  const west=cut('west',0,0,1,.442,944);
  const blue=cut('blue',0,.036,1,.439,920);
  const store=cut('panel',.43,.1,.55,.46,512);
  const floor=cut('wood',0,0,1,1,840);
  beam(.39,3.49,-5.1,10.48,.21,10.43,0x614754);
  for(let i=0;i<5;i++)panel(floor,-3.59+i*2.04,0,-5.1,2.06,10.28,0x785449).rotation.x=-tau/4;
  for(const x of [-4.33,-2.41,-.4,1.47,3.3,5.23])beam(x,3.28,-5.08,.153,.19,10.2,0x704d41);
  function bay(map,x,z,width,yaw,tint){
    const bay=group(x,0,z);bay.rotation.y=yaw;
    panel(map,0,1.67,0,width,3.52,tint,bay);
    beam(0,.23,.075,width,.45,.16,0x926048,bay);
    beam(0,.473,.09,width,.065,.184,0x875638,bay);
    beam(-width*.5,1.68,.084,.216,3.46,.2,0x86604a,bay);
    return bay;
  }
  bay(cut('alcove',0,.02,1,.42,928),-1.37,-10.2,4.51,0,0xfff1e2);
  bay(north,3.034,-10.2,4.97,0,0xffefda);
  bay(hearth,5.47,-2.54,5.18,-tau/4,0xffe4c8);
  bay(blue,5.47,-7.65,5.14,-tau/4,0xffedd4);
  bay(store,-4.59,-2.51,5.12,tau/4,0xb59383);
  bay(west,-4.59,-7.65,5.24,tau/4,0xb0918c);
  bay(store,2.98,-.025,5.08,tau/2,0xb3907d);
  bay(store,-2.58,-.025,4.34,tau/2,0x927563);
  for(const z of [-1.24,-4.93,-8.07]){
    beam(.38,3.11,z,10.11,.24,.24,0x885745);
    for(const side of [-1,1]){
      const x=.38+side*4.81;
      beam(x,1.58,z,.235,3.22,.277,0x845844);
      beam(x-side*.457,2.62,z,.156,1.44,.181,0x875641).rotation.z=-side*.78;
    }
  }
  function hang(x,z,h){
    beam(x,(h+3.59)*.5,z,.021,3.1-h,.023,0x352129);
    prop('lantern',x,h,z,.239);
  }
  hang(.5,-4.94,2.27);hang(3.95,-4.93,2.314);hang(-1.92,-8.07,2.2);
  const post=group(.759,0,-8.05);
  beam(0,1.55,0,.214,3.1,.235,0x846249,post);
  beam(-.394,2.64,0,.18,1.21,.193,0xa67356,post).rotation.z=.76;
  beam(0,.225,0,.28,.45,.31,0x866347,post);
  beam(.125,2.28,0,.37,.08,.11,0x906248,post);
  prop('lantern',.251,1.76,.091,.243,post);
  const windowGlow=shine(5.26,1.86,-1.22,3.45,.34);
  windowGlow.rotation.y=-tau/4;windowGlow.material.color.setHex(0x2979d4);
  const fireplace=shine(5.18,.89,-4.37,3.51,.61);
  fireplace.rotation.y=-tau/4;
  const counter=group(-1.965,0,-3.26);counter.rotation.y=.55;
  panel(shelves,0,1.61,-.93,4.14,3.29,0xffdeba,counter);
  for(const x of [-1.93,1.91])beam(x,1.61,-.817,.216,3.26,.196,0x91603e,counter);
  beam(0,3.066,-.8,4.21,.187,.25,0xbb8a58,counter);
  beam(-1.446,2.619,-.8,.156,1.28,.198,0x956644,counter).rotation.z=-.869;

  // An innkeeper at work, a family likeness and an overfull supper counter.
  const bar=counter;
  const inn=panel(cut('keeper',.17,.07,.72,.38),.13,1.484,-.29,1.37,1.286,0xffffff,bar);
  beam(0,.476,0,2.97,.95,.62,0xbb8260,bar);
  beam(0,.975,0,3.09,.111,.746,0xe5a262,bar);
  beam(0,.93,.368,3.093,.075,.047,0xac6d50,bar);
  beam(0,.16,.326,2.99,.065,.052,0xa77858,bar);
  for(const x of [-1.39,-.45,.45,1.39])beam(x,.48,.328,.071,.91,.048,0x90674d,bar);
  prop('wine',-1.123,1.029,-.139,.54,bar);
  prop('jug',-.849,1.029,.112,.254,bar);
  prop('cheese',-.393,1.028,.145,.35,bar);
  prop('towel01',-.055,.791,.409,.25,bar);
  prop('candle',.443,1.028,.162,.228,bar);
  prop('bottle02',.863,1.024,-.064,.196,bar);
  prop('mug01',1.132,1.023,.158,.232,bar);
  beam(-.81,2.64,-.21,.023,.8,.02,0x382626,bar);
  prop('lantern',-.81,1.93,-.2,.231,bar);
  shine(.08,1.46,-.38,2.33,.57,bar);

  const portrait=painted(440,348,(c,w,h)=>{
    c.fillStyle='#7f482f';c.fillRect(0,0,w,h);
    c.drawImage(images.keeper,195,112,686,724,7,17,285,320);
    c.drawImage(images.Mudge,213,134,203,203);
    c.fillStyle='#e4995536';c.fillRect(0,0,w,h);
    for(const [n,col] of [[65,'#301712'],[52,'#994f29'],[40,'#68361c'],[22,'#c78946'],[10,'#442016']]){
      c.lineWidth=n;c.strokeStyle=col;c.strokeRect(0,0,w,h);
    }
  });
  panel(portrait,.57,2.51,-.876,.688,.545,0xffffff,bar).rotation.z=.071;

  // Elliptical edges come from real round tabletops, seen from eye height.
  const top=painted(768,768,(c,w,h)=>{
    c.drawImage(images.oak,0,331,1080,1110,0,0,w,h);
    c.globalAlpha=.19;c.drawImage(planks.image,0,0,w,h);c.globalAlpha=1;
    const grad=c.createRadialGradient(384,384,105,384,384,384);
    grad.addColorStop(0,'#eb993e26');grad.addColorStop(.93,'#14060b72');grad.addColorStop(1,'#f2ad5566');
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    for(let i=0;i<30;i++){
      const a=i*tau/30;
      c.fillStyle='#43231b';c.beginPath();c.arc(384+Math.cos(a)*362,384+Math.sin(a)*362,4,0,tau);c.fill();
    }
  });
  const disk=new T.CylinderGeometry(1,1,1,48);
  const skirt=cut('wood',.04,.28,.917,.25,632);
  skirt.wrapS=T.RepeatWrapping;skirt.repeat.x=5;
  // Ink the lower edge and cast the tabletop's shadow down the spindle.
  const spindle=painted(384,512,c=>{
    c.drawImage(images.wood,0,0,384,512);
    const shadow=c.createLinearGradient(0,0,0,512);
    for(const [p,col] of [[0,'#0f0712f5'],[.49,'#210b1596'],[.76,'#46211e44'],[1,'#1c1015cc']]){
      shadow.addColorStop(p,col);
    }
    c.fillStyle=shadow;c.fillRect(0,0,384,512);
  });
  const pedestal=new T.MeshBasicMaterial({map:spindle,color:0x946856});
  const rim=new T.MeshBasicMaterial({map:trim,color:0xda995c});
  const foot=new T.MeshBasicMaterial({map:trim,color:0x6f4337});
  const collar=new T.MeshBasicMaterial({map:trim,color:0x4d312d});
  const oakBand=new T.MeshBasicMaterial({map:skirt,color:0xaf7754});
  const oakTop=new T.MeshBasicMaterial({map:top,color:0xffd999});
  function round(parent,x,y,z,r) {
    shadow(parent,x,.011,z,r*3.12,r*2.61);
    mesh(disk,[oakBand,oakTop,oakBand],x,y-.047,z,r,.094,r,parent);
    mesh(disk,pedestal,x,y*.47,z,r*.166,y*.88,r*.166,parent);
    if(r>.5){
      mesh(disk,collar,x,y-.138,z,r*.756,.091,r*.756,parent);
      mesh(disk,foot,x,.134,z,r*.223,.091,r*.223,parent);
    }
    mesh(disk,foot,x,.053,z,r*.397,.084,r*.397,parent);
    mesh(disk,rim,x,y-.021,z,r*1.003,.017,r*1.01,parent);
  }
  function stool(parent,x,z){
    round(parent,x,.48,z,.26);
  }
  stool(bar,-.51,.818); stool(bar,.49,.746);
  const supper=group(-1.43,0,-4.939);supper.rotation.y=.885;
  round(supper,0,.804,0,.744);
  stool(supper,.25,.872);
  const pals=[];
  function patron(n,x,y,z,w,parent,flip){
    const portrait=cut(n);
    const o=panel(portrait,x,y,z,w,w*portrait.image.height/portrait.image.width,0xffffff,parent);
    if(flip)o.scale.x*=-1;
    pals.push({o,x,y});return o;
  }
  patron('Mudge',-.374,1.15,-.461,.742,supper);
  patron('Rilla',.34,1.115,-.534,.746,supper);
  prop('bowl_full',.23,.809,.11,.374,supper);
  prop('bread',-.11,.805,-.027,.298,supper);
  prop('mug01',-.446,.805,-.096,.21,supper);
  prop('candle',-.247,.805,.422,.185,supper);

  // Seven guests, four different tables. Crop at the painted cloth line,
  // then meet that edge with a real tabletop so the camera can pass it.
  // Curved bench under each guest. The dark coat, seat and two feet
  // continue below the portrait rather than ending at the table rim.
  const coats={Grog:0x3b3431,Mabel:0x512f25,Finnick:0x252524,Corvus:0x251e37,
    Brutus:0x1b2626,Aldric:0x141e29,Whisper:0x21162c,Mudge:0x362d20,Rilla:0x492330};
  const leg=new T.CylinderGeometry(.89,1,1,9),boot=new T.SphereGeometry(1,10,7);
  const leather=new T.MeshBasicMaterial({color:0x150e13});
  function seat(g,n,x,z){
    const chair=group(x,0,z-.065,g);
    chair.rotation.y=-x*.69;
    const body=new T.MeshBasicMaterial({map:postGrain,color:new T.Color(coats[n]).multiplyScalar(.67)});
    shadow(chair,0,.016,.096,1.13,.851);
    mesh(disk,oakBand,0,.452,-.032,.318,.084,.298,chair);
    mesh(disk,body,0,.625,-.033,.33,.37,.251,chair);
    mesh(disk,body,0,.421,.055,.354,.226,.29,chair);
    shadow(chair,0,.019,.16,1.74,1.25);
    for(const side of [-1,1]){
      beam(side*.204,.26,-.154,.072,.52,.07,0x744d3a,chair);
      mesh(leg,body,side*.147,.303,.103,.091,.404,.102,chair).rotation.x=-.38;
      mesh(boot,leather,side*.151,.095,.256,.097,.081,.209,chair).rotation.y=side*.62;
    }
  }
  // Hand-inked cloth roundels on just the gaming tables.
  function cloth(g,r,bg,thread,count){
    const mat=painted(512,512,c=>{
      c.translate(256,256);
      c.fillStyle=bg;c.fillRect(-256,-256,512,512);
      c.globalAlpha=.14;c.drawImage(images.wood,0,400,1030,1020,-256,-256,512,512);
      c.globalAlpha=.84;c.strokeStyle=thread;
      for(const rad of [225,232,252]){
        c.lineWidth=rad===232?4:2;c.beginPath();
        for(let i=0;i<=120;i++){
          const a=tau*i/120,d=rad+random()*1.6;
          c.lineTo(Math.cos(a)*d,Math.sin(a)*d);
        }
        c.closePath();c.stroke();
      }
      for(let i=0;i<count;i++){
        c.rotate(tau/count);
        c.fillStyle=thread;c.beginPath();c.moveTo(-10,204);c.lineTo(0,185);c.lineTo(9,204);c.lineTo(0,218);c.fill();
        c.rotate(Math.PI/count);c.beginPath();c.arc(0,209,4,0,tau);c.fill();c.rotate(-Math.PI/count);
      }
      const shade=c.createLinearGradient(0,-250,0,260);
      shade.addColorStop(0,'#16081199');shade.addColorStop(.54,'#bd813003');shade.addColorStop(1,'#23162255');
      c.fillStyle=shade;c.fillRect(-256,-256,512,512);
    });
    mesh(new T.CircleGeometry(r,56),new T.MeshBasicMaterial({map:mat}),0,.812,0,1,1,1,g).rotation.x=-tau/4;
  }
  seat(supper,'Mudge',-.374,-.461);
  seat(supper,'Rilla',.34,-.534);
  const guests=[];
  function booth(x,z,angle,r){
    const g=group(x,0,z);g.rotation.y=angle;
    round(g,0,.81,0,r);
    shadow(g,0,.813,-.378,r*1.87,.841);
    return g;
  }
  function guest(parent,n,x,z,left,top,right,bottom,width,flip=false){
    const h=width*(bottom-top)*16/(9*(right-left)),y=.793+h/2;
    const portrait=cut(n,left,top,right-left,bottom-top,768);
    // Tuck coat hems into the seat. A camera-facing sleeve can extend
    // past the edge of the table when the camera passes a booth.
    const canvas=portrait.image,ink=canvas.getContext('2d');
    ink.save();ink.scale(canvas.width,canvas.height);
    ink.globalCompositeOperation='destination-in';
    ink.fill(new Path2D('M0 0H1V.76 Q1 .96 .81 .977 Q.5 1.016 .2 .977 Q0 .955 0 .76Z'));
    ink.restore();
    if(n==='Finnick'){
      const k=canvas.width/(1080*(right-left));
      ink.clearRect((173-left*1080)*k,(556-top*1920)*k,72*k,91*k);
    }
    const o=upright(panel(portrait,x,y,z,width,h,0xffffff,parent),.052);
    shadow(parent,x,.815,z+.146,width*.77,.371);
    if(flip)o.scale.x*=-1;
    seat(parent,n,x,z);
    guests.push({o,x,y,n});
    return o;
  }
  const toast=booth(3.86,-2.948,-1.146,.956);
  guest(toast,'Grog',-.517,-.513,0,.176,.91,.544,1.483,true);
  guest(toast,'Mabel',.581,-.678,.094,.144,.971,.563,1.238);
  prop('cheese',-.14,.814,-.073,.253,toast);
  prop('bottle01',-.758,.815,.082,.174,toast);
  prop('candle',.043,.816,.447,.16,toast);
  prop('bowl_full',.465,.813,-.1,.29,toast);
  prop('mug01',.778,.814,.285,.19,toast);
  stool(toast,.618,.961);
  shine(.02,1.37,-.807,3.65,.44,toast);
  const hustle=booth(3.94,-6.32,-.756,.96);
  cloth(hustle,.719,'#1c5350','#c58c48',16);
  const fox=guest(hustle,'Finnick',-.547,-.473,.026,.151,.956,.549,1.399,true);
  // The coin on the source painting is already airborne. Give it
  // thickness and spin about its own diameter between catches.
  const florin=cut('Finnick',174/1080,557/1920,69/1080,89/1920);
  const gold=new T.MeshBasicMaterial({map:florin,alphaTest:.37});
  const coin=mesh(new T.CylinderGeometry(1,1,1,24),[
    new T.MeshBasicMaterial({color:0xc88a36}),gold,gold],0,0,0,.043,.009,.043,hustle);
  const glint=shine(0,0,0,.169,0,hustle);
  function toss(t){
    const flight=clamp((t-10.62)/.89),arc=4*flight*(1-flight);
    coin.position.set(fox.position.x+.455,fox.position.y+.025+.332*arc,-.427);
    coin.rotation.set(.794+tau*flight*2,.482,.18+.245*arc);
    glint.position.copy(coin.position);glint.position.y+=.018;glint.position.z+=.041;
    glint.material.opacity=.88*Math.pow(arc,16);
  }
  guest(hustle,'Corvus',.548,-.62,.172,.135,.86,.508,1.188);
  prop('coins',-.116,.815,.096,.187,hustle);
  prop('candle',-.714,.815,.182,.191,hustle);
  prop('pouch02',.31,.815,-.149,.178,hustle);
  prop('singleCoin',.13,.813,.229,.061,hustle);
  stool(hustle,-.974,.654);
  shine(-.178,1.31,-.832,2.6,.427,hustle);
  const watch=booth(-1.87,-7.103,1.027,.978);
  guest(watch,'Brutus',-.514,-.425,.034,.136,.926,.511,1.525,true);
  guest(watch,'Aldric',.595,-.625,.194,.09,.86,.594,1.053);
  prop('jug',-.73,.816,.069,.22,watch);
  prop('candle',.102,.813,.24,.171,watch);
  prop('mug01',-.406,.813,-.216,.206,watch);
  prop('key',.507,.815,.084,.175,watch);
  stool(watch,.903,.66);
  const velvet=booth(-.251,-9.07,.33,.72);
  cloth(velvet,.58,'#502645','#ad7656',12);
  guest(velvet,'Whisper',0,-.365,.161,.153,.769,.565,1.012);
  prop('candle',-.402,.814,.26,.205,velvet);
  prop('bottle02',.566,.814,-.143,.181,velvet);
  prop('coins',.172,.815,.045,.127,velvet);
  shine(.21,1.476,-.873,2.29,.38,velvet).material.color.setHex(0xa688f8);

  const nook=group(3.57,0,-9.169);
  nook.rotation.y=-.715;
  nook.scale.setScalar(.75);
  const hero=panel(cut('Ambrose',0,0,1,.8,1024),0,1.163,0,2.8,3.982,0xffffff,nook);
  // Reproject the bottom of the owl painting onto the actual round table.
  // UVs match the seated camera. The dice land on the same surface.
  const tabletop=.746, radius=1.489;
  renderer.localClippingEnabled=true;
  hero.material.clippingPlanes=[new T.Plane(new T.Vector3(0,1,0),-tabletop*nook.scale.y)];
  round(nook,0,tabletop-.005,0,radius);
  const cap=new T.RingGeometry(0,radius,64,12);
  const xy=cap.attributes.position;
  for(let i=0;i<xy.count;i++){
    const x=xy.getX(i),z=-xy.getY(i);
    const projection=3.75/(3.75-z);
    const h=1.505+(tabletop-1.505)*projection;
    const offset=x*projection/2.8;
    const edge=Math.max(0,Math.abs(offset)-.3);
    const ux=edge===0 ? offset : Math.sign(offset)*(.3+.193*Math.tanh(edge/.193));
    cap.attributes.uv.setXY(i,.5+ux,1-(3.154-h)/3.982);
  }
  const paintedOak=new T.MeshBasicMaterial({map:hero.material.map,color:0xf6f0ee});
  mesh(cap,paintedOak,0,tabletop,0,1,1,1,nook).rotation.x=-tau/4;
  prop('candle',1.2,tabletop,.56,.234,nook);
  shine(-1.245,1.97,-.43,3.29,.35,nook);

  // Roan carries a tray from the back kitchen. His tabard and hands
  // overlap the tray edge so that the walking figure reads as one pose.
  const server=group(0,0,-2.035);
  const apron=painted(352,512,(c,w,h)=>{
    c.lineWidth=6;c.strokeStyle='#21141a';
    const coat=new Path2D('M45 0 Q35 82 4 412 L101 429 L156 342 L180 419 L343 406 L290 0Z');
    c.fillStyle='#504438';c.fill(coat);c.stroke(coat);
    c.fillStyle='#382e2a';c.fillRect(48,8,234,356);
    c.fillStyle='#90673d';c.fillRect(46,65,235,18);
    c.drawImage(images.towel01,23,62,260,322);
    c.fillStyle='#2b1c20';c.fillRect(48,410,85,104);c.fillRect(218,401,84,111);
  });
  upright(panel(apron,.06,.44,-.007,.663,.945,0xf1bf93,server));
  const roan=patron('Roan',.066,1.235,0,.765,server,true);
  beam(0,.905,.164,.773,.067,.34,0xba8457,server);
  beam(0,.951,.326,.792,.05,.034,0xcf965e,server);
  shadow(server,.142,.943,.195,.404,.268);
  const paw=painted(176,150,c=>{
    c.lineWidth=4;c.strokeStyle='#231718';c.fillStyle='#635444';
    const palm=new Path2D('M30 55 Q75 22 122 57 C139 97 107 120 73 116 Q26 115 30 55Z');
    c.fill(palm);c.stroke(palm);
    for(const x of [48,79,110]){
      const y=41+Math.abs(x-79)*.22;
      c.fillStyle='#967d65';c.beginPath();c.ellipse(x,y,18,25,-.15,0,tau);c.fill();c.stroke();
      c.fillStyle='#dfc49c';c.beginPath();c.ellipse(x-2,y-7,10,8,0,0,tau);c.fill();c.stroke();
    }
    c.strokeStyle='#463425';c.lineWidth=3;c.beginPath();c.moveTo(54,77);c.quadraticCurveTo(76,85,104,75);c.stroke();
  });
  const sleeves=new T.MeshBasicMaterial({map:postGrain,color:0xa87553});
  for(const side of [-1,1]){
    const hand=panel(paw,side*.234,.927,.352,.185,.155,0xffefdf,server);
    hand.scale.x*=-side;
    const sleeve=new T.CatmullRomCurve3([
      new T.Vector3(.023+side*.214,.884,.009),
      new T.Vector3(.021+side*.249,.776,.054),
      new T.Vector3(side*.234,.766,.235),
      new T.Vector3(side*.233,.913,.301)
    ]);
    server.add(new T.Mesh(new T.TubeGeometry(sleeve,10,.065,9,false),sleeves));
    mesh(boot,sleeves,side*.237,.836,.249,.067,.096,.072,server);
  }
  prop('jug',-.215,.948,.146,.186,server);
  prop('loaf',.159,.949,.166,.216,server);
  // A pair of bone dice pitched from the near edge toward Ambrose.
  // Each impact shortens the next flight and takes energy out of the spin.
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
  for(const [i,[x,z,yaw]] of [[-.27,.296,.332],[.218,-.043,-.51],[.379,.13,.34]].entries()){
    mesh(shell,ivory,x,.859,z,.092,.092,.092,watch).rotation.set(i?0:tau/4,yaw,i===2?tau/4:0,'YXZ');
    shadow(watch,x+.009,.818,z+.004,.171,.167);
  }
  const bones=[-1,1].map(side=>{
    const die=mesh(shell,ivory,0,0,0,.108,.108,.108,nook);
    const shade=panel(contact,0,.693,0,.373,.265,0x120814,nook,true);
    shade.rotation.x=-tau/4;
    return t=>{
      const age=t-18.64-side*.085;
      die.visible=shade.visible=age>=0;
      if(age<0)return;
      let dt=age, height=0;
      for(const flight of [.615,.282,.131,.062]){
        if(dt<flight){height=4.905*dt*(flight-dt);break}
        dt-=flight;
      }
      const spin=Math.pow(1-clamp(age/1.21),1.6),roll=1-Math.pow(1-clamp(age/1.28),1.9);
      const x=side*(.13+.18*(1-roll))-.09,z=3.6-roll*(3.18+side*.079);
      const y=tabletop+.055+height+.018*Math.min(1,spin*20);
      die.position.set(x,y,z);
      die.rotation.set(11*spin+.15*spin+(side>0?tau/4:0),side*(.42+spin*7),side*.065*spin+4*spin,'YXZ');
      shade.position.set(x+.015,.753,z);
      shade.material.opacity=.97-height;
    };
  });
  const dust=new T.BufferGeometry(), coords=[];
  for(let i=0;i<640;i++)coords.push(random()*10-4.6,random()*3.16,-random()*10);
  dust.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  const motes=new T.Points(dust,new T.PointsMaterial({color:0xffcf79,size:.038,map:bloom,transparent:true,opacity:.86,blending:T.AdditiveBlending,depthWrite:false}));
  scene.add(motes);

  // Hide the lower edge under each tabletop; keep their painted hands free.
  for(const seated of [inn,hero,...pals.map(p=>p.o)])upright(seated,seated===hero ? .012 : .075);
  // All the source images have now been cropped into smaller textures.
  for(const key in images)delete images[key];
  const logo=$('#logo'), captions=[...$('#captions').children];
  const duration=22;
  function render(t){
    const narrow=1-ease(.5,1.4,camera.aspect);
    const start=Math.max(2.55,Math.min(6.74,6.05/camera.aspect));
    const route=[
      // seconds, x, eye height, z, pan, tilt
      [0,-.33,2.25,start,.013,.048],
      [1.56,-.283,1.828,start*.775,.023,.021],
      [3.28,-.044,1.484,1.045,.036,-.043],
      [4.05,-.008,1.416,-.024,.18,-.043],
      [5.08,.087,1.351,-.55,.61,-.017],
      [5.56,.147,1.331,-.715,.614,-.011],
      [7.36,.545,1.473,-1.296,-1.036,-.073],
      [7.98,.815,1.391,-1.502,-1.121,-.028],
      [8.78,1.046,1.336,-1.867,-1.187,-.009],
      [10.11,1.209,1.497,-3.082,-.673,-.092],
      [11.24,1.293,1.404,-3.707,-.757,-.044],
      [11.61,1.317,1.38,-4.066,-.804,-.029],
      [13.61,1.327,1.466,-5.227,1.04,-.018],
      [14.11,1.263,1.466,-5.585,1.106,.009],
      [14.82,1.196,1.438,-5.788,1.152,.018],
      [16.08,.986,1.368,-6.323,.48,-.069],
      [16.91,.858,1.338,-6.702,.368,-.059],
      [18.72,1.019,1.19,-6.872,-.843,-.051],
      [20.98,1.73,1.129,-7.049,-.715,-.038-.01*(1-narrow)],
      [22,1.75,1.129,-7.069,-.715,-.038-.01*(1-narrow)]
    ];
    let k=0;while(k<route.length-2&&t>route[k+1][0])k++;
    const a=route[Math.max(0,k-1)],b=route[k],c=route[k+1],d=route[Math.min(k+2,route.length-1)];
    const dt=c[0]-b[0],u=(t-b[0])/dt;
    const [,x,y,z,yaw,pitch]=b.map((v,i)=>v+(c[i]-v)*u*u*(3-2*u)
      +dt*u*(1-u)*((1-u)*(c[i]-a[i])/(c[0]-a[0])-u*(d[i]-v)/(d[0]-b[0])));
    camera.fov=48+narrow*(15-8*ease(0,3,t)+7*ease(4,7,t)-13*ease(14.8,20.4,t))+Math.max(0,.5-camera.aspect)*28;
    camera.updateProjectionMatrix();
    const walk=ease(1,3.2,t)*(1-ease(17.35,20.4,t));
    camera.position.set(x,y+.009*walk*Math.sin(7*t),z);
    camera.rotation.set(pitch-.036*ease(590,360,innerHeight)*ease(18,21,t),yaw,.004*walk*Math.sin(t*3.65),'YXZ');
    hinge.rotation.y=1.86*ease(1.26,3.35,t);
    front.visible=z>-.045;
    spill.material.opacity=.914*ease(1.45,2.163,t)*(1-ease(2.18,3.93,t));
    for(const f of flames)if(f.o!==spill)f.o.material.opacity=f.power*(1+.08*Math.sin(t*7+f.phase)+.045*Math.sin(t*16+f.phase));
    // In conversation, one leans in while their neighbour listens.
    // On the reverse angle the camera has passed these tables. Cull
    // before the sprites could turn to present their backs as faces.
    supper.visible=t<9.5;
    hustle.visible=t<14;
    toast.visible=t<14;
    FarkBone.update(t*1000);
    toss(t);
    // A small lean towards the wager follows the second impact.
    const lean=ease(19.36,20.32,t)*(1-ease(20.46,21.85,t));
    hero.position.y=1.163+.008*Math.sin(t*2)*(1-ease(18,20,t))-.032*lean;
    hero.rotation.z=-.026*lean;
    inn.rotation.z=.027*Math.sin(2.6*t);
    inn.position.x=.13+.054*Math.sin(2.6*t);
    for(const [i,{o,x,y,n}] of guests.entries()){
      const beat=[7.66,8.25,11.14,11.5,13.54,14.2,16.54][i];
      const nod=ease(beat-.33,beat,t)*(1-ease(beat,beat+.54,t));
      const side=i%2?-1:1;
      o.position.y=y+.007*Math.sin(t*2.86+i)-nod*.023;
      o.position.x=x+side*(.009*Math.sin(t*1.81+i)+nod*.018);
      o.rotation.z=-side*(.012*Math.sin(t*2.29+i)+nod*(n==='Grog'?.068:.029));
    }
    for(const [i,{o,x,y}] of pals.entries()){
      if(o===roan)continue;
      o.position.y=y+.009*Math.sin(t*4+i);
      o.position.x=x+.023*Math.sin(2*t+i);
      o.rotation.z=.05*Math.sin(2*t+i)+(i?-.074:.042);
    }
    server.visible=t>4.2&&t<9.74;
    server.position.set(1.34*(6.47-t),.021*Math.abs(Math.sin(6*t)),-3.42-.07*(t-6.47));
    roan.rotation.z=.036*Math.cos(t*6);
    server.rotation.y=Math.atan2(x-server.position.x,z-server.position.z);
    hero.material.color.setScalar(.41+.59*ease(17.41,18.84,t));
    paintedOak.color.copy(hero.material.color).multiplyScalar(.953);
    bones.forEach(update=>update(t));
    motes.position.set(.15*Math.sin(.7*t),.067*t,0);
    logo.style.opacity=1-ease(1.1,2.15,t);
    [[0,3.26],[3.74,6.77],[7.31,11.98],[15.17,18.12]].forEach(([a,b],i)=>{
      const k=ease(a-.06,a+.46,t);
      captions[i].style.opacity=k*(1-ease(b-.47,b,t));
      captions[i].style.transform='translateY('+(1-k)*14+'px)';
    });
    end.hidden=t<19.6;
    end.style.opacity=ease(19.6,20.69,t);
    transport.hidden=t>=19.6;
    faceEye();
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
    pause.textContent=stop?'▶':'Ⅱ';
    if(!stop&&elapsed<duration&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function finish(){playback(true);elapsed=duration;render(elapsed)}
  $('#skip').onclick=finish;
  $('#replay').onclick=()=>{elapsed=0;render(0);playback(false);pause.focus()};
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
