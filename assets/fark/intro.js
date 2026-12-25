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
    panel:'assets/Night_Art/plate_room.png',
    fire:'assets/Night_Art/plate_room2.png'
  };
  ['Mudge','Rilla','Roan'].forEach(name=>{files[name]=art+'Frames/Patrons/Characters/optimized/'+name+'_opt.webp'});
  ['Grog','Finnick','Ambrose'].forEach(name=>{
    files[name]=art+'Backgrounds/MAIN/'+name.toUpperCase()+'/optimized/'+name+'_env_Foreground_ready_opt.webp';
  });
  for(let n=1;n<=6;n++)files['bone'+n]=art+'Dice/optimized/bone_'+n+'_opt.webp';
  const kitchen=['lantern','candle','bottle01','coins','mug01','bread','bowl_full','jug','towel01','wine','ustensils','bottle02','loaf','cheese'];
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
  scene.fog=new T.FogExp2(0x573533,.072);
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
    const incline=['cheese','bowl_full','coins'].includes(n) ? .91 : n==='bread' ? .52 : 0;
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
  const wall=cut('panel',.43,.1,.55,.46,512), shelves=cut('shelves',0,.05,1,.425,1024);
  const hearth=cut('wall',0,0,1,.51,960);

  beam(1.35,3.11,-3,8.92,.2,5.94,0x625052);
  for(const x of [-2,-.6,1.78,4.52])beam(x,2.92,-3,.19,.24,5.93,0x96705c);
  beam(1.3,2.8,-2.9,8.4,.22,.24,0x816754);
  const plank=cut('wood',0,0,1,1,840);
  for(let i=0;i<4;i++)panel(plank,-1.86+i*2.14,0,-2.97,2.15,6.08,0x8a685b).rotation.x=-tau/4;
  panel(wall,.45,1.48,-5.93,6.5,3.1,0x826050);
  panel(cut('fire',0,0,.64,.699),3.116,1.44,-.021,4.62,3.1,0x998665).rotation.y=tau/2;
  panel(cut('fire',0,0,.52,.699),5.37,1.46,-1.3,2.46,3.1,0xcaa680).rotation.y=-tau/4;
  beam(5.28,1.49,-.127,.285,3,.273,0x896042);
  beam(2.99,1.49,-.101,.163,3,.186,0x9c7353);
  // The entrance wall returns along the near side, behind the player.
  const inside=panel(wall,2.824,1.43,.012,5.66,3.15,0xb6947b);
  inside.rotation.y=tau/2;inside.material.side=T.FrontSide;
  const nookShelf=group(1.5,2,-5.62);
  beam(0,0,0,1.79,.076,.3,0xc38755,nookShelf);
  prop('jug',-.592,.04,0,.224,nookShelf);
  prop('bottle01',-.32,.04,0,.157,nookShelf);
  prop('ustensils',.486,.04,0,.2,nookShelf);
  prop('candle',.175,.037,0,.18,nookShelf);
  beam(-.68,-.145,0,.065,.3,.11,0xb98b61,nookShelf);
  beam(.68,-.145,0,.065,.3,.11,0xb98b61,nookShelf);
  panel(cut('fire',0,0,1,.74),-2.72,1.45,-2.9,6,3.2,0xffe6bc).rotation.y=tau/4;
  panel(wall,5.43,1.48,-1.625,3.24,3.1,0x866450).rotation.y=-tau/4;
  const corner=group(4.57,1.42,-4.563);corner.rotation.y=-.77;
  panel(hearth,0,0,-.29,4.48,3.3,0xffddc4,corner);
  shine(-1.63,-.48,-.21,3.43,.72,corner);
  shine(-1.62,-.49,-.18,1.16,.69,corner);
  beam(1.775,0,-.068,.172,3.1,.19,0xa78164,corner);
  const windowGlow=shine(1.32,.44,-.2,2.35,.35,corner);
  windowGlow.material.color.setHex(0x117bff);
  for(const x of [-2.45,.43,2.58])beam(x,1.5,-5.69,.195,3,.21);
  panel(shelves,-1.31,1.57,-3.97,3.25,2.91,0xffdfc3);
  panel(wall,-1.27,1.57,-4.03,3.33,3.16,0x8b6559);
  panel(wall,.39,1.49,-4.9,1.88,3,0x6e5652).rotation.y=tau/4;
  beam(.345,1.45,-3.94,.19,3,.28,0x9a775f);
  beam(-1.16,2.78,-3.78,3.31,.2,.21,0xb38867);
  beam(-1.97,2.14,-3.25,.19,1.5,.22,0xb18464).rotation.z=-.59;
  beam(-2.32,1.45,-3.25,.2,3,.23);
  const post=group(2.57,0,-3.78);
  beam(0,1.47,0,.22,3,.23,0xa5755c,post);
  beam(-.31,2.52,0,.14,.98,.16,0x856051,post).rotation.z=.68;
  beam(0,.22,0,.29,.44,.29,0x856352,post);
  beam(-.25,2.13,-.045,.023,.58,.027,0x563d36,post);
  prop('lantern',-.25,1.61,.033,.244,post);

  // An innkeeper at work, a family likeness and an overfull supper counter.
  const bar=group(-1.02,0,-2.95); bar.rotation.y=.114;
  const inn=panel(cut('keeper',.17,.07,.72,.38),.13,1.432,-.29,1.23,1.155,0xffffff,bar);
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
  panel(portrait,-.86,2.334,-3.85,.662,.525).rotation.z=.071;

  // Elliptical edges come from real round tabletops, seen from eye height.
  const top=painted(768,768,(c,w,h)=>{
    c.drawImage(images.oak,0,331,1080,1110,0,0,w,h);
    c.globalAlpha=.61;c.drawImage(planks.image,0,0,w,h);c.globalAlpha=1;
    const grad=c.createRadialGradient(384,384,105,384,384,384);
    grad.addColorStop(0,'#eb993e26');grad.addColorStop(.93,'#14060b72');grad.addColorStop(1,'#f2ad5566');
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    for(let i=0;i<30;i++){

      const a=i*tau/30;
      c.fillStyle='#43231b';c.beginPath();c.arc(384+Math.cos(a)*362,384+Math.sin(a)*362,4,0,tau);c.fill();
    }
  });
  trim.wrapS=T.RepeatWrapping;
  const disk=new T.CylinderGeometry(1,1,1,48);
  const oakBand=new T.MeshBasicMaterial({map:trim,color:0xb27a56});
  const oakTop=new T.MeshBasicMaterial({map:top,color:0xffd999});
  function round(parent,x,y,z,r) {
    shadow(parent,x,.011,z,r*2.23,r*1.82);
    mesh(disk,[oakBand,oakTop,oakBand],x,y-.063,z,r,.126,r,parent);
    mesh(disk,oakBand,x,y*.48,z,r*.25,y*.956,r*.25,parent);
    mesh(disk,oakBand,x,.08,z,r*.57,.13,r*.57,parent);
    mesh(disk,new T.MeshBasicMaterial({map:trim,color:0xe6a976}),x,y-.021,z,r*1.003,.017,r*1.01,parent);
  }
  function stool(parent,x,z){
    round(parent,x,.48,z,.26);
  }
  stool(bar,-.51,.818); stool(bar,.49,.746);
  const supper=group(2.535,0,-.965); supper.rotation.y=-1.276;
  round(supper,0,.849,0,.886);
  stool(supper,-.37,.982); stool(supper,1.07,.47);
  const pals=[];
  function patron(n,x,y,z,w,parent,flip){
    const portrait=cut(n);
    const o=panel(portrait,x,y,z,w,w*portrait.image.height/portrait.image.width,0xffffff,parent);
    if(flip)o.scale.x*=-1;
    pals.push({o,x,y});return o;
  }
  patron('Mudge',-.451,1.197,-.613,.844,supper);
  patron('Rilla',.401,1.16,-.628,.825,supper);
  prop('bowl_full',.25,.855,.197,.409,supper);
  prop('bread',-.15,.849,-.028,.298,supper);
  prop('mug01',-.534,.838,-.095,.23,supper);
  prop('bottle01',.643,.84,-.02,.21,supper);
  prop('candle',-.297,.842,.48,.201,supper);

  const game=group(1.421,0,-4.938);game.rotation.y=-.13;
  round(game,0,.823,0,.969);
  stool(game,.662,.8);
  const grog=panel(cut('Grog',.1,.156,.78,.36),-.498,1.218,-.6,1.12,.941,0xffffff,game);
  grog.scale.x*=-1;
  const fox=panel(cut('Finnick',.126,.113,.79,.397),.482,1.265,-.65,1.133,1.013,0xffffff,game);
  prop('mug01',.445,.806,.116,.229,game);
  prop('coins',-.106,.825,.211,.219,game);
  prop('candle',-.604,.807,.235,.185,game);
  shine(.04,1.214,-.9,2.9,.51,game);

  const nook=group(4.39,0,-4.39);
  nook.rotation.y=-.778;
  nook.scale.setScalar(.672);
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
  prop('candle',1.2,tabletop,.56,.28,nook);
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
  beam(0,.872,.164,1.049,.081,.316,0xe7a66e,server);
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
  const sleeves=new T.MeshLambertMaterial({color:0x655542});
  for(const side of [-1,1]){
    const hand=panel(paw,side*.234,.858,.329,.209,.178,0xffefdf,server);
    hand.scale.x*=-side;
    const sleeve=new T.CatmullRomCurve3([
      new T.Vector3(.023+side*.214,.884,.009),
      new T.Vector3(.021+side*.249,.776,.054),
      new T.Vector3(side*.234,.766,.235),
      new T.Vector3(side*.233,.839,.299)
    ]);
    server.add(new T.Mesh(new T.TubeGeometry(sleeve,10,.066,9,false),sleeves));
  }
  prop('jug',-.253,.913,.146,.25,server);
  prop('loaf',.18,.913,.166,.321,server);
  // A pair of bone dice pitched from the near edge toward Ambrose.
  // Each impact shortens the next flight and takes energy out of the spin.
  const dieMats=[3,4,1,6,5,2].map(n=>new T.MeshLambertMaterial({map:cut('bone'+n)}));
  const key=new T.DirectionalLight(0xffdeb7,1.45);
  key.position.set(-2,4,1);scene.add(key,new T.AmbientLight(0xffd7b7,.94));
  const bones=[-1,1].map(side=>{
    const die=mesh(block,dieMats,0,0,0,.138,.138,.138,nook);
    const shade=panel(contact,0,.693,0,.373,.265,0x120814,nook,true);
    shade.rotation.x=-tau/4;
    return t=>{
      const age=t-11.64-side*.085;
      die.visible=shade.visible=age>=0;
      if(age<0)return;
      let dt=age, height=0;
      for(const flight of [.615,.282,.131,.062]){
        if(dt<flight){height=4.905*dt*(flight-dt);break}
        dt-=flight;
      }
      const spin=Math.pow(1-clamp(age/1.21),1.6),roll=1-Math.pow(1-clamp(age/1.28),1.9);
      const x=side*(.13+.18*(1-roll))-.09,z=3.6-roll*(3.18+side*.079);
      const y=tabletop+.073+height+.036*Math.min(1,spin*20);
      die.position.set(x,y,z);
      die.rotation.set(11*spin+.15+(side>0?tau/4:0),side*(.42+spin*7),side*.065+4*spin,'YXZ');
      shade.position.set(x+.015,.753,z);
      shade.material.opacity=.97-height;
    };
  });
  const dust=new T.BufferGeometry(), coords=[];
  for(let i=0;i<390;i++)coords.push(random()*8-2.5,random()*2.8,-random()*5);
  dust.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  const motes=new T.Points(dust,new T.PointsMaterial({color:0xffcf79,size:.038,map:bloom,transparent:true,opacity:.86,blending:T.AdditiveBlending,depthWrite:false}));
  scene.add(motes);

  // Hide the lower edge under each tabletop; keep their painted hands free.
  for(const seated of [inn,grog,fox,hero,...pals.map(p=>p.o)])upright(seated,seated===hero ? .012 : .075);
  const logo=$('#logo'), captions=[...$('#captions').children];
  const duration=15;
  function render(t){
    const narrow=1-ease(.5,1.4,camera.aspect);
    const start=Math.max(2.85,Math.min(6.74,6.05/camera.aspect));
    const route=[
      // seconds, x, eye height, z, pan, tilt
      [0,-.33,2.25,start,.013,.048],
      [1.55,-.283,1.828,start*.775,.023,.021],
      [3.22,-.061,1.398,1.26,.056,-.022],
      [3.946,-.034,1.323,.145,-.031,-.016],
      [4.991,.021,1.317,-.151,-1.219,-.046],
      [5.728,.081,1.31,-.327,-1.243,-.052],
      [6.52,.16,1.373,-.565,-.286,.006],
      [7.38,.286,1.367,-1.049,.422,.018],
      [8.19,.523,1.332,-1.568,.589,.017],
      [9.35,.913,1.217,-2.038,-.158,.014],
      [10.06,1.252,1.189,-2.354,-.094,-.007],
      [11.59,1.837,1.076,-2.412,-.9,-.051],
      [13.88,2.603,1.011,-2.577,-.779,-.038-.01*(1-narrow)],
      [15,2.632,1.011,-2.607,-.779,-.038-.01*(1-narrow)]
    ];
    let k=0;while(k<route.length-2&&t>route[k+1][0])k++;
    const a=route[Math.max(0,k-1)],b=route[k],c=route[k+1],d=route[Math.min(k+2,route.length-1)];
    const dt=c[0]-b[0],u=(t-b[0])/dt;
    const [,x,y,z,yaw,pitch]=b.map((v,i)=>v+(c[i]-v)*u*u*(3-2*u)
      +dt*u*(1-u)*((1-u)*(c[i]-a[i])/(c[0]-a[0])-u*(d[i]-v)/(d[0]-b[0])));
    camera.fov=48+narrow*(9-8*ease(10,14,t))+Math.max(0,.5-camera.aspect)*28;
    camera.updateProjectionMatrix();
    const walk=ease(1,3.2,t)*(1-ease(10.35,13.4,t));
    camera.position.set(x,y+.015*walk*Math.sin(7*t),z);
    camera.rotation.set(pitch-.046*ease(590,360,innerHeight)*ease(11,14,t),yaw,.009*walk*Math.sin(t*3.65),'YXZ');
    hinge.rotation.y=1.86*ease(1.26,3.35,t);
    front.visible=z>-.045;
    spill.material.opacity=.914*ease(1.45,2.163,t)*(1-ease(2.18,3.93,t));
    for(const f of flames)if(f.o!==spill)f.o.material.opacity=f.power*(1+.08*Math.sin(t*7+f.phase)+.045*Math.sin(t*16+f.phase));
    hero.position.y=1.163+.009*Math.sin(t*2)*(1-ease(11,13,t));
    inn.rotation.z=.045*Math.sin(2.6*t);
    inn.position.x=.13+.06*Math.sin(2.6*t);
    grog.rotation.z=-.07*Math.sin(2*t);
    fox.position.y=1.265+.025*Math.sin(t*5);
    for(const [i,{o,x,y}] of pals.entries()){
      if(o===roan)continue;

      o.position.y=y+.019*Math.sin(t*7+i);
      o.position.x=x+.042*Math.sin(4*t+i);
      o.rotation.z=.095*Math.sin(5*t+i)+(i?-.128:.066);
    }
    server.visible=t>3.3&&t<8.3;
    server.position.x=4.23-3.36*(t-5.344);
    server.position.y=.041*Math.abs(Math.sin(6*t));
    roan.rotation.z=.087*Math.cos(t*6);
    server.rotation.y=Math.atan2(x-server.position.x,z-server.position.z);
    hero.material.color.setScalar(.27+.73*ease(10.2,11.78,t));
    paintedOak.color.copy(hero.material.color).multiplyScalar(.953);
    bones.forEach(update=>update(t));
    motes.position.set(.15*Math.sin(.7*t),.067*t,0);
    logo.style.opacity=1-ease(1.1,2.15,t);
    [[0,3.26],[3.74,6.56],[7.31,10.36],[10.45,12.75]].forEach(([a,b],i)=>{
      const k=ease(a-.06,a+.46,t);
      captions[i].style.opacity=k*(1-ease(b-.47,b,t));
      captions[i].style.transform='translateY('+(1-k)*14+'px)';
    });
    end.hidden=t<12.6;
    end.style.opacity=ease(12.6,13.69,t);
    transport.hidden=t>=12.6;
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
