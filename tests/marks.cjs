'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const M=require('../assets/fark/marks.js');
const S=require('../assets/fark/score.js');
const html=fs.readFileSync('fark_proto.html','utf8');
{
  const rules=require('../assets/fark/rules.js'),cues=require('../assets/fark/cues.js');
  assert.equal(rules.purse(0,'steady',false,false,false,3),23);
  assert.equal(rules.purse(1,'steady',true,true,true,10),202);
  for(const role of ['hoard','triples'])assert.equal(rules.purse(1,role,true,true,true,10),202);
  const ranks={ready:{equipped:true,tier:0,cap:3},owned:{tier:1,cap:2},cap:{tier:2,cap:2},absent:{missing:true,tier:0,cap:1}};
  const lesson=(...ids)=>rules.lesson(ids.map(id=>({id})),id=>ranks[id]);
  assert.equal(lesson('cap','absent','x'),null);
  assert.deepEqual(lesson('owned','ready','ready'),{id:'ready',tier:1,upgrade:false});
  const upgrade=lesson('owned','cap');
  assert.deepEqual(upgrade,{id:'owned',tier:2,upgrade:true});
  const draw=[{id:'ready',upgrade:false},{id:'a',upgrade:true},{id:'tab'}];
  rules.teach(draw,upgrade);
  assert.deepEqual(draw.map(o=>o.id),['ready','owned','tab']);
  assert.equal(draw[1].lesson,true);
  rules.teach(draw,upgrade);
  assert.equal(draw.filter(o=>o.id==='owned').length,1);
  assert.equal(rules.teach([{id:'ready',tier:2}],lesson('ready'))[0].tier,2);
  assert.equal(rules.breakPoints,350);
  const hand={patterns:[{type:'kind',indices:[2,3,5]}],usedIndices:new Set([0,2,3,5])};
  assert.deepEqual(M.contributors('honey',3,hand,6),[2,3,5]);
  assert.deepEqual(M.contributors('honey',4,hand,6),[]);
  assert.deepEqual(M.contributors('sky',0,hand,6),[0,2,3,5]);
  for(const reduced of [true,false]){
    const timing=cues.coinAnswer(reduced,2120,1070);
    assert.equal(timing.at+timing.span,2120);
    assert.ok(timing.at>=1070&&timing.span-timing.counter>=650);
    assert.equal(timing.counter===0,reduced);
  }
}
const names=s=>Array.from(s.matchAll(/'(\w+)'/g),m=>m[1]);
const brands=names(html.match(/var ENCH_GRID=\[.*?\]/)[0]);
assert.deepEqual(Object.keys(M.brands).sort(),brands.sort());
assert.equal(new Set(Object.values(M.brands)).size,brands.length);
const live=new Set([
  ...Array.from(html.match(/var FAM_LIVE=\{[\s\S]*?\};/)[0].matchAll(/(\w+):1/g),m=>m[1]),
  ...names(html.match(/^\[.*?\.forEach\(function\(id\)\{FAM_LIVE\[id\]=1;/m)[0]),
  ...Array.from(html.matchAll(/FAM_LIVE\.(\w+)=1/g),m=>m[1])
]);
const separatePrints=['last_chance','royal_heist','royal_ransom','second_sunrise','divine_grace','last_laugh'];
for(const id of separatePrints){
  assert(fs.statSync('assets/fark/faces/'+id+'.webp').size>1000,id);
  assert(live.has(id));
}
const deals=['for_keeps','double_stakes','the_tab','hair_of_the_dog','marked_table','high_table'];
const elsewhere=[...separatePrints,'anchor_f','bookends_f',...deals];
assert.deepEqual([...live].filter(id=>!elsewhere.includes(id)).sort(),Object.keys(M.cards).sort());
const types=html.match(/const DICE_TYPES=\[[\s\S]*?\n\];/)[0];
const mats=Array.from(types.matchAll(/\{id:'(\w+)'/g),m=>m[1]);
assert.deepEqual(mats.filter(m=>!M.materials[m]).sort(),['bone','ruby']);
const effects={flint:{mechanic:'single4',amount:100},amber:{mechanic:'triple_bonus',amount:200},mabels_thimble:{mechanic:'triple_bonus',amount:400},
  jade:{mechanic:'wild_quad'},crystal:{mechanic:'single1_bonus',amount:50},starstone:{mechanic:'starstone_bonus'}};
const getDie=mat=>({effect:effects[mat]});
const {resolveSelection:resolve}=S.create({getDie,_archCountIn:()=>0,_stillWaters:()=>false,_matFam:()=>null});
function cues(values,materials){
  const dice=values.map((val,i)=>Object.freeze({mat:materials[i],val}));
  const result=resolve(values,[],0,{},materials);
  const before=JSON.stringify(result);
  const list=M.awards(dice,result,d=>effects[d.mat]).map(([d,k])=>[dice.indexOf(d),k]);
  assert.equal(before,JSON.stringify(result));
  return list.sort(([a],[b])=>a-b);
}
assert.deepEqual(cues([2,2,2,3,3,3],['amber','bone','mabels_thimble','amber','bone','bone']),
  [[0,'honey'],[2,'stitch'],[3,'honey']]);
assert.deepEqual(cues([6,3,3,1,5,5],['jade','amber','bone','crystal','starstone','silver']),
  [[0,'sprout'],[1,'honey'],[3,'prism'],[4,'sky'],[5,'polish']]);
assert.deepEqual(cues([1,5,1],['amber','crystal','bone']),[]);
assert.deepEqual(cues([5,1],['lucky','silver']),[[0,'luck'],[1,'polish']]);
assert.equal(new Set(Object.values(M.cards)).size,Object.keys(M.cards).length);
assert.deepEqual(cues([5,1,4,4,4],['iron','lead','flint','bone','bone']),[[0,'iron'],[1,'lead']]);
assert.deepEqual(cues([4],['flint']),[[0,'flint']]);
assert.deepEqual(cues([1,5,1],['iron','lead','flint']),[]);
M.commit({preview:true}); // No DOM, selected dice or game required for a quote.
const styles=new Set([...Object.values(M.cards),...Object.values(M.brands),...Object.values(M.materials)]);
let trace,depth=0,draws=0;
const ctx=new Proxy({
  drawImage(img,x,y,w,h,...rest){
    trace?.push([img.src,x,y,w,h,...rest]);
    if(rest.length)assert.ok(img&&x>=0&&x+w<=(img.naturalWidth||img.width)&&y>=0&&y+h<=(img.naturalHeight||img.height),img?.src);
    else assert.ok(img&&w>0&&h>0&&((x===0&&y===0)||(x===-w/2&&y===-h/2)));
    assert.ok(rest.every(Number.isFinite));draws++;
  },
  save(){depth++;},restore(){assert.ok(--depth>=0);},
  createRadialGradient(){return {addColorStop(){}};}
},{get:(target,key)=>key in target?target[key]:(...args)=>{
  trace?.push([key,...args]);
  if(key==='fill'||key==='stroke')draws++;
  for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),key);
}});
for(const kind of styles){
  for(const t of [0,.015,.2,.45,.73,.98,1]){
    ctx.globalAlpha=1;draws=0;M.paint(ctx,kind,t,t===.45);
    assert.equal(depth,0,kind);
    if(t===.45)assert.ok(draws>0,kind);
  }
}

// The browser runs the same painter with and without its WebP sheets.
// Also check that the animated pose moves and the stack balances throughout.
const sandbox={Path2D:class{
  constructor(path){assert.match(path,/^M[-\d]/);this.path=path;}
},Image:class{
  set src(url){
    this._src=url;
    const bytes=fs.readFileSync(url.split('?')[0]);
    const type=bytes.toString('ascii',12,16);
    assert(['VP8X','VP8 '].includes(type));
    this.naturalWidth=type==='VP8X'?1+bytes.readUIntLE(24,3):bytes.readUInt16LE(26)&16383;
    this.naturalHeight=type==='VP8X'?1+bytes.readUIntLE(27,3):bytes.readUInt16LE(28)&16383;
  }
  get src(){return this._src}
},module:{}};
const runtime=require('node:vm');
runtime.runInNewContext(['ink','gestures','inlays','prints','card-motion','marks'].map(n=>fs.readFileSync('assets/fark/'+n+'.js','utf8')).join('\n'),sandbox);
const painter=sandbox.module.exports;
assert.equal(runtime.runInNewContext('typeof FarkInk.fire+typeof FarkGestures.create',sandbox),'functionfunction');
for(const kind of styles){
  for(const card of [false,true]){
    for(let i=0;i<=60;i++){
      ctx.globalAlpha=1;draws=0;
      painter.paint(ctx,kind,i/60,false,null,13,true,card);
      assert.equal(depth,0,kind);
      if(i===27)assert.ok(draws>0,kind);
    }
  }
}

// Two instants must have different geometry, not just a global fade.
function pose(kind,time,full=true,card=true,info){
  trace=[];ctx.globalAlpha=1;
  painter.paint(ctx,kind,time,false,null,13,true,card,info,full);
  const result=JSON.stringify(trace);
  trace=null;
  assert.equal(depth,0,kind);
  return result;
}
for(const kind of 'steam steady scroll orbit honeycomb fuse sacrifice pennant ledger scales skull shield palm swap purse debt iron flint lead'.split(' ')){
  const a=pose(kind,.23);
  assert.equal(a,pose(kind,.23),kind);
  assert.notEqual(a,pose(kind,.65),kind);
  assert.notEqual(a,pose(kind,.23,false),kind);
  assert.ok(!pose(kind,.5,false).includes('actions.webp'),kind);
}
assert.notEqual(pose('palm',.52,true,false,{neighbors:[1]}),pose('palm',.52,true,false,{neighbors:[-1]}));
assert.notEqual(pose('steady',.42,true,false),pose('steady',.42,true,true));

// Every face has its own moving drawing and returns to its original print.
sandbox.famDef=()=>({fam:'amber'});
sandbox.FAMILIES={amber:{color:'#ba6520'}};
ctx.canvas={width:252,height:360};
function print(id,t,tier=1){
  trace=[];ctx.globalAlpha=1;
  assert.ok(painter.face(ctx,id,t,false,tier),id);
  assert.equal(depth,0);
  const data=JSON.stringify(trace);trace=null;
  return data;
}
for(const id of Object.keys(M.cards)){
  assert.ok(fs.statSync('assets/fark/faces/'+id+'.webp').size>1000,id);
  assert.equal(print(id,0),print(id,1),id);
  assert.notEqual(print(id,.34),print(id,.71),id);
}
// Inspect the full tier matrix with the family and cap from the game.
const defs=runtime.runInNewContext(html.slice(html.indexOf('var FAMILIES={'),html.indexOf('var _FAM_ALIAS='))+';({FAMILIES,FAM_CARDS})');
sandbox.FAMILIES=defs.FAMILIES;
sandbox.famDef=id=>defs.FAM_CARDS.find(d=>d.id===id);
assert.deepEqual(Object.keys(painter.deals).sort(),deals.slice().sort());
const sidePrints=new Set();
for(const id of deals){
  const asset=new sandbox.Image();
  asset.src='assets/fark/faces/'+id+'.webp';
  assert.deepEqual([asset.naturalWidth,asset.naturalHeight],[480,684],id);
  const rest=print(id,0);
  assert.equal(rest,print(id,1),id);
  assert.notEqual(rest,print(id,.09),id+' focus movement');
  assert.equal(rest,print(id,0,3),id+' has one print');
  sidePrints.add(rest);
}
assert.equal(sidePrints.size,deals.length);
for(const id of Object.keys(M.cards)){
  const faces=new Set(),cap=sandbox.famDef(id).maxTier||3;
  for(let rank=1;rank<=cap;rank++){
    const path='assets/fark/faces/'+id+(rank===1?'':'-'+rank)+'.webp';
    assert(fs.statSync(path).size>1000,path);
    const start=print(id,0,rank);
    assert.equal(start,print(id,1,rank),path);
    assert.equal(start.includes('tiers/rims'),rank>1,path);
    assert.notEqual(print(id,.34,rank),print(id,.71,rank),path);
    faces.add(start);
    for(let i=1;i<25;i++)print(id,i/25,rank);
  }
  assert.equal(faces.size,cap,id);
}
// Every signature in the shipped boss decks must render, move and return to its print.
const trophies=["grogs_flask","second_wind","gamblers_eye","loan","frozen_die","alchemists_chisel","double_down","the_pyre"];
const pool=require('../tools/run-rules.cjs')().RUNGS.flatMap(r=>r.cardPool).concat(trophies);
assert.deepEqual(Object.keys(painter.bosses).sort(),[...new Set(pool)].sort());
const signatures=new Set();
for(const id of pool){
  const resting=print(id,0);
  assert.equal(resting,print(id,1),id);
  assert.notEqual(print(id,.31),print(id,.73),id);
  for(let i=1;i<15;i++)print(id,i/15);
  assert(fs.statSync('assets/fark/faces/'+id+'.webp').size>1000,id);
  signatures.add(resting);
}
assert.equal(signatures.size,pool.length);
// Full-size focus prints and live animation must sample the same painted
// originals. A tiny effect atlas looks passable in hand but blurs on tap.
let downscales=0;
sandbox.document={createElement(){downscales++;throw Error('Low resolution card source');}};
try{
  for(const id of [...Object.keys(M.cards),...deals]){
    const sources=(width,height)=>{
      ctx.canvas={width,height};
      return JSON.parse(print(id,0)).filter(p=>String(p[0]).startsWith('assets/fark/'));
    };
    const live=sources(252,360);
    assert.deepEqual(sources(420,600),live,id);
    if(deals.includes(id))assert.deepEqual(sources(480,684),live,id);
    if(id==='slow_cook')assert(live.filter(p=>p[0].includes('actions.webp')&&p[3]>=150).length>=2);
  }
  assert.equal(downscales,0);
}finally{delete sandbox.document;ctx.canvas={width:252,height:360};}
for(const ms of [320,590,700,800,900,2300]){
  for(let n=1;n<=12;n++){
    const items=Array.from({length:n},(_,i)=>({kind:i%3,card:i>=6,b:{x:(n-i)/n,y:.5}}));
    const plan=M.choreography(items,ms,1250);
    assert.equal(plan.slots.length,n);
    assert.equal(plan.rich,ms>=590);
    assert.ok(plan.land<ms);
    for(const s of plan.slots)assert.ok(s.at>=0&&s.length>0&&s.at+s.length<ms);
    assert.equal(M.choreography(items,ms,3000,true).rich,false);
    if(n>3&&plan.rich){
      const slots=plan.slots.filter(s=>s.item.kind===0&&!s.item.card);
      assert.equal(slots[0].at,slots[1].at);
      assert.ok(plan.slots.some(s=>s.at!==slots[0].at));
    }
  }
}
assert.equal(M.choreography([],900,100).rich,false);
assert.equal(M.choreography([],900,100,false,'COMEBACK WIN').rich,true);
assert.equal(M.choreography([],900,100,true,'COMEBACK WIN').rich,false);
assert.equal(M.choreography(Array.from({length:5},()=>({enchant:true,b:{x:.4,y:.5}})),900,100).rich,false);

// A tall phone uses width as the common scale for BOTH projected axes.
// A clipped bank can still leave every score correct, so check the pixels'
// projected bounds separately from the game rules.
{
  const V=class{
    constructor(x,y,z){Object.assign(this,{x,y,z});}
    applyMatrix4(){return this;}
    project(cam){this.x=this.x*96/cam.w;this.y=this.y*96/cam.h;return this;}
  };
  const basis=[[1,0,0],[0,1,0],[0,0,1]];
  const I=runtime.runInNewContext('FarkInlays',sandbox);
  sandbox.THREE={Vector3:V};
  const chip={_trueVal:5},d={match:true,chip,obj:{visible:true,updateWorldMatrix(){}}};
  const env={FACE:{5:basis},PIP:{GRID:[.225,.5,.775],LAY:{5:[[0,0],[2,0],[1,1],[0,2],[2,2]]}}};
  let surface;
  for(const [w,h] of [[375,568],[390,844],[920,520]]){
    const b={x:.5,y:.5,w:48/w,h:48/h},cam={w,h};
    const sys={...env,cam,mount:{getBoundingClientRect:()=>({width:w,height:h})},
      _hullOf:()=>[[24,24],[-24,24],[-24,-24],[24,-24]].map(([x,y])=>[x+w/2,y+h/2])};
    surface=I.project(sys,d,b);
    assert.equal(surface.value,5);
    assert.ok(surface.axes.every((n,i)=>Math.abs(n-[1,0,0,1][i])<1e-6));
    assert.equal(surface.pips.length,5);
    for(const p of surface.hull)for(const z of p)assert.ok(Math.abs(Math.abs(z)-24)<1e-6);
    assert.equal(I.project(sys,{...d,match:false},b),undefined);
    assert.equal(I.project(sys,d,{...b,w:0}),undefined);
  }
  // Ward must close around the entire projected die, including the near
  // side and bottom edge. Opposite windings and uneven bevels both occur.
  for(const angle of [0,.18,.64,Math.PI/4,1.23,2.67]){
    const a=Math.cos(angle),b=Math.sin(angle);
    const hull=[[-20,-27],[21,-27],[21,27],[-20,27]].map(([x,y])=>[a*x-b*y,b*x+a*y]);
    for(const shape of [hull,hull.slice().reverse()]){
      const [left,right]=I.wardRim(shape,3.5);
      for(const i of [0,-1])assert.ok(Math.hypot(left.at(i)[0]-right.at(i)[0],left.at(i)[1]-right.at(i)[1])<1e-6);
      for(const [x,y] of [...left,...right]){
        const u=a*x+b*y,v=-b*x+a*y;
        assert.ok(u<-21||u>22||Math.abs(v)>28,'Ward crossed the die');
      }
    }
  }
  const board={window:{}};
  runtime.runInNewContext(fs.readFileSync('assets/fark/brands.js','utf8'),board);
  assert.deepEqual(Object.keys(board.window.FK_ENCH_ICONS).sort(),brands);
  assert.equal(new Set(Object.values(board.window.FK_ENCH_ICONS)).size,8);
  const styles=new Set([...Object.values(M.brands),...'sprout trellis bloom luck honey prism sky polish iron lead flint square fang stitch ledger palm stride debt'.split(' ')]);
  // Exercise the integrated painter using the production brush functions.
  const m=painter;
  const inlays=m.inlays;
  for(const id of brands)assert.ok(m.icon(ctx,id));
  const info={targets:{1:[55,-12]},neighbors:[1],outgoing:['#001','#002','#003'],incoming:['#004','#005','#006']};
  for(const kind of styles){
    const frames=[];
    for(let i=0;i<=48;i++){
      const item={kind,t:i/48,seed:7,enchant:Object.values(M.brands).includes(kind),info};
      trace=[];ctx.globalAlpha=1;draws=0;
      ctx.save();assert.ok(inlays.paint(ctx,item,surface),kind);ctx.restore();
      assert.equal(depth,0,kind);
      if(i===21)assert.ok(draws,kind);
      frames.push(JSON.stringify(trace));trace=null;
    }
    assert.notEqual(frames[11],frames[23],kind);
  }
  for(const kind of ['mist','rope']){
    const render=(caught,t)=>{
      trace=[];ctx.globalAlpha=1;draws=0;ctx.save();
      assert.ok(inlays.paint(ctx,{kind,t,info:{caught}},surface));
      ctx.restore();assert.equal(depth,0);
      const out=JSON.stringify(trace);trace=null;return out;
    };
    for(let i=0;i<=48;i++)render(true,i/48);
    assert.notEqual(render(true,.4),render(false,.4));
    assert.notEqual(render(true,.3),render(true,.62));
  }
  const replies=new Set();
  for(const kind of ['sew','net','wind','plume','sap','flip','pot','anvil','pluck','hook',
    'eclipse','riposte','again','brace','parry','hide']){
    const snapshots=[];
    for(let i=0;i<=40;i++){
      trace=[];ctx.globalAlpha=1;
      m.reaction(ctx,kind,i/40,-99,99,true);
      snapshots.push(JSON.stringify(trace));trace=null;
      assert.equal(depth,0,kind);
    }
    assert.notEqual(snapshots[11],snapshots[25],kind);
    assert.ok(!replies.has(snapshots[17]),kind);
    replies.add(snapshots[17]);
  }
  for(const kind of ['nudge','slip','bump','flask','recast','rope','mist','coin','shield','snuff']){
    const impact=['nudge','slip','bump','flask','recast'].includes(kind);
    const render=(t,boost)=>{
      trace=[];ctx.globalAlpha=1;ctx.save();
      assert.ok(inlays.paint(ctx,{kind,t,enchant:!impact,info:{impact,boost}},surface));
      ctx.restore();assert.equal(depth,0,kind);
      const result=JSON.stringify(trace);trace=null;return result;
    };
    for(let i=0;i<=40;i++)render(i/40,true);
    assert.notEqual(render(.25,true),render(.55,true),kind);
    if(!impact)assert.notEqual(render(.71,true),render(.71,false),kind);
  }
  const twins=[.88,.46,.63,.09].map(x=>({enchant:true,kind:'rope',b:{x,y:.45}}));
  const chain=M.choreography(twins,1220,1000).slots;
  const host={},paid=[{...twins[2],host},{...twins[2],kind:'honey',enchant:false,host},twins[0],
    {...twins[1],info:{caught:true}},{...twins[3],card:true}];
  assert.deepEqual(M.choreography(paid,1220,1000).sources.map(b=>b.x),[.63,.88]);
  assert.deepEqual(M.choreography(paid,1220,100).sources,[]);
  assert.ok(chain.every(({at,length},i)=>length>=900&&at+length<1220&&(!i||at>chain[i-1].at)));
  const big=M.choreography(Array.from({length:9},(_,i)=>({
    card:i>=6,kind:i,b:{x:(i%6)/6,y:.5}
  })),1220,1250);
  assert.ok(big.rich&&big.land>850&&big.land<1000);
  assert.ok(big.slots.every(s=>s.length>=870&&s.at+s.length<=1180));
  assert.ok(big.slots.filter(s=>s.item.card).every(s=>s.at>100));
  assert.equal(M.depositDelay([]),0);
  assert.equal(M.depositDelay([{sound:null,start:200,queued:100}]),0);
  assert.equal(M.depositDelay([{sound:'coin',start:120,queued:120},{sound:'rope',start:400,queued:120}]),525);
  assert.equal(M.bankTime(true,false),700);
  assert.equal(M.bankTime(false,false),900);
  const group=Array.from({length:5},(_,i)=>({enchant:true,b:{x:i/6,y:.45}}));
  assert.equal(M.choreography(group,900,500).rich,false);
  assert.equal(M.choreography([...group,{b:{x:.9,y:.46}}],900,500).rich,false);
}


// Two thefts answer on the same card. A matching card across the table
// owns a different label, and receipts must remain unchanged.
{
  const notices=[['pickpocket','+100',true],['retort','-400',false],
    ['reprisal','+250',true],['retort','−400',false],['retort','−50',true],
    ['falling_star','ANOTHER TURN',true]];
  assert.deepEqual(M.bankLabels(notices),[notices[0],['retort','-800',false],
    notices[2],['retort','-50',true],notices[5]]);
  assert.equal(notices[1][1],'-400');
}

// A small cast follows physical order without upgrading its score animation.
{
  const dice=[.8,.55,.3,.02,.97,.43].map(x=>({b:{x,y:.48},kind:'coin',enchant:true}));
  const plan=M.choreography(dice,1220,100);
  assert.ok(!plan.rich&&!plan.land);
  assert.deepEqual(plan.slots.map(s=>s.item.b.x),[.02,.3,.43,.55,.8,.97]);
  plan.slots.forEach(({at,length},i)=>{
    assert.ok(at+length<=1180&&length>=900);
    if(i)assert.ok(at-plan.slots[i-1].at>=55);
  });
  assert.ok(M.choreography(dice,1220,1500,true).slots.every(s=>s.at===0));
  for(let n=1;n<=8;n++){
    const beats=M.strikeTimes(n);
    assert.equal(beats[0].at,0);
    assert.ok(beats.at(-1).contact<=545);
    beats.forEach((b,i)=>{
      assert.ok(b.at<b.contact);
      if(i)assert.ok(b.at>beats[i-1].at);
    });
    assert.ok(M.strikeTimes(n,true).every(s=>!s.contact&&!s.at));
  }
}

// Exercise the live counter scheduler with a manually advanced cue clock.
// A stale throw cannot rewrite a die, launch another roll or unlock a turn.
{
  let current,done,steps,hits,faces,settled;
  const sandbox={G:{},_quietMotion:()=>false,window:{},FarkMarks:{strikeTimes:M.strikeTimes,
    impact:(kind,dice)=>hits.push([kind,dice.length])},
    _turns:{ownsRoll:t=>t===current},_activeTurn:()=>({roll:current}),
    _cues:{later:(ms,fn,valid)=>steps.push({ms,fn,valid})},
    reDrawDieFace:(d,o)=>{assert.ok(o.fromRest&&o.tableReroll);faces.push(d.val);},
    _afterRowSettle:(sel,ms,fn)=>{settled++;fn();}};
  const code=html.slice(html.indexOf('const _keptHosts='),html.indexOf('function _afterRollImpl()'));
  runtime.runInNewContext(code,sandbox);
  const a={val:2,el:{isConnected:true}},b={val:3,el:{isConnected:true}};
  for(const cancel of [false,true]){
    current={};steps=[];hits=[];faces=[];settled=done=0;
    const shots=[sandbox._tableStrike('nudge',[a]),sandbox._tableStrike('bump',[b])];
    sandbox._showStrikes('row',shots,120,()=>done++);
    assert.deepEqual(faces,[]);
    if(cancel)current={};
    for(const s of steps.sort((a,b)=>a.ms-b.ms))if(s.valid())s.fn();
    assert.deepEqual(faces,cancel?[]:[2,3]);
    assert.equal(hits.length,cancel?1:2);
    assert.equal(settled,cancel?0:1);assert.equal(done,settled);
  }
}

// A re-render during a bob must restore the old print. A shortened bank
// may compress the remaining flight, but must never jump back a frame.
{
  let now=0, job, live=true, covers=0;
  const face=()=>({querySelector:()=>null,appendChild(el){el.parentNode=this;covers++;}});
  const anchor=()=>({dataset:{cid:'slow_cook'},isConnected:true,querySelector:()=>current});
  let current=face();
  const root={clientWidth:390,clientHeight:780,isConnected:true,
    appendChild(){},querySelector(){},classList:{contains(){return false;}},
    getBoundingClientRect:()=>({width:390,height:780,left:0,top:0,right:390,bottom:780})};
  Object.assign(sandbox,{G:{},window:{},famDef:()=>({fam:'amber'}),FAMILIES:{amber:{color:'#ba6520'}},_currentScreen:'match',
    _quietMotion:()=>false,_tableValid:()=>()=>live,_liveCard:anchor,
    _effectBounds:()=>({width:65,height:91,top:520,left:161}),
    _cues:{play(spec){job=spec;},now:()=>now,busy:()=>false},
    document:{getElementById:()=>root,createElement:tag=>({style:{},setAttribute(){},
      getContext:()=>ctx,remove(){if(this.parentNode){this.parentNode=null;covers--;}}})}});
  const frame=()=>{ctx.globalAlpha=1;trace=[];job.paint();const s=JSON.stringify(trace,(_,v)=>typeof v==='number'?v.toFixed(7):v);trace=null;return s;};
  assert.ok(painter.card('p','slow_cook',0));
  frame();assert.equal(covers,1);
  current=face();now=280;
  frame(); // Warm the reduced-size sheets.
  const before=frame();assert.equal(covers,1);
  painter.fit(530);
  assert.equal(frame(),before);
  now+=510;frame();assert.equal(covers,0);job.cleanup();
  assert.ok(painter.card('o','steady_hand',1));
  frame();assert.equal(covers,1);
  live=false;frame();assert.equal(covers,0);job.cleanup();

  // All three saves survive the original 195 ms cutoff and leave together.
  live=true;
  const tally={id:'pScore',isConnected:true};
  sandbox.document.getElementById=id=>id==='pScore'?tally:root;
  sandbox._oppDelay=ms=>ms*.4;
  assert.equal(painter.bankWindow(320),320);
  for(const id of ['loose_thread','safety_net','aegis'])assert.ok(painter.respond('p',id,{flag:true,duration:980}));
  assert.equal(painter.bankWindow(320),805);
  now+=370;assert.ok(job.paint());
  now+=600;assert.ok(job.paint());
  now+=40;assert.equal(job.paint(),false);job.cleanup();
  const trap={matches:()=>true,isConnected:true};
  assert.ok(painter.catchLane('mist',trap));assert.ok(painter.catchLane('rope',trap,true));
  const reveal=painter.trapTime();
  assert.ok(reveal>400&&reveal<550);
  assert.equal(painter.trapTime(1900),1900);
  assert.equal(painter.trapTime(600),reveal+380);
  assert.equal(painter.sweepLead(),0);
  now+=800;assert.equal(job.paint(),false);job.cleanup();
  assert.equal(painter.trapTime(600),600);

  // Removing a die must also remove any active or delayed illustration.
  // An effect on a replacement belongs to the replacement's lifetime.
  live=true;
  for(const delay of [0,320]){
    const die={matches:()=>true,isConnected:true};
    assert.ok(painter.play('mist',die,{delay}));
    now+=170;job.paint();
    die.isConnected=false;
    assert.equal(job.paint(),false);
    job.cleanup();
  }
  const original={matches:()=>true,isConnected:false},replacement={isConnected:true};
  assert.ok(painter.play('swap',original,{replacement}));
  now+=210;assert.equal(job.paint(),true);
  replacement.isConnected=false;assert.equal(job.paint(),false);job.cleanup();
  const chip={matches:()=>true,isConnected:true},obj={visible:true};
  sandbox.window.D3X={_dieOfChip:()=>({chip,obj})};
  assert.ok(painter.play('mist',chip));
  now+=210;assert.equal(job.paint(),true);
  obj.visible=false;assert.equal(job.paint(),false);job.cleanup();

  // Exercise the live contact layer as well as the prints. A missing
  // projection can fall back to the last seat. Missing targets cannot be
  // substituted by another die, or leave a partially hidden card behind.
  const motion=runtime.runInNewContext('FarkCardMotion',sandbox);
  const turn={roll:{}},art={naturalWidth:96,naturalHeight:128},activeActor={};
  sandbox._activeTurn=()=>turn;
  sandbox._effectBounds=el=>el?.rect;
  sandbox.console={warn:(...args)=>assert.fail(args.join(' '))};
  const el=(x,y,w,h)=>({isConnected:true,matches:()=>false,style:{},offsetWidth:w,
    rect:{left:x-w/2,top:y-h/2,width:w,height:h}});
  const seats=[0,2,5].map((lane,i)=>({lane,mat:'bone',val:5,el:el(33+65*lane,390+13*(i%2),44,46)}));
  const target=el(332,148,49,69);
  target.style.opacity='.76';
  const body={group:'match',result:5};
  for(const d of seats)d.el._d3={...body,die:{getBoundingClientRect:()=>d.el.rect}};
  sandbox.window.D3={rotv:xyz=>xyz,PLACE:[{img:4,rx:0,ry:0}]};
  sandbox.window.D3X={PIP:{GRID:[.23,.5,.77],LAY:{5:[[0,0],[2,0],[1,1],[0,2],[2,2]]}}};
  for(const side of ['p','o'])activeActor[side]=el(174,side==='p'?644:167,59,86);
  sandbox._liveCard=side=>activeActor[side];
  const lens={target,grow:[0],earned:[2],interval:185,dir:1,art,angle:.1,startAngle:-.08,
    value:6,next:seats[1]};
  const opts=id=>['transmute','counterfeit','alchemists_chisel','lucky_dip'].includes(id)?seats.slice(0,2):seats;
  // Every card with a board action should either have a timed scene or
  // an existing separate scoring, counter, or glass resolution.
  for(const id of [...Object.keys(M.cards),...separatePrints]){
    if(['bloom','pickpocket','reprisal','retort','last_laugh'].includes(id))continue;
    assert(motion.times[id],id);
  }
  const panels=['the_sermon','collateral_die','old_roads','the_royal_purse','the_audit'];
  const modes=[{block:true},{loss:['bone'],lanes:[1],count:6,mode:'downgrade_best',replace:true},
    {hidden:true},{opening:true,icon:['house',7]},{gain:true}];
  for(const side of ['o','p']){
    for(const id of [...Object.keys(motion.times),...panels]){
      const signature=panels.indexOf(id);
      const extra=signature>=0?{signature:true,...modes[signature]}:{};
      const start=now;
      assert(painter.action(side,id,opts(id),{...lens,...extra}),id);
      if(id==='royal_heist')assert.equal(target.style.opacity,'0');
      let drawn=0;
      for(const t of [0,.06,.18,.29,.45,.61,.76,.91,.99]){
        now=start+t*(motion.times[id]||760);
        draws=0;frame();assert.equal(depth,0,id);drawn+=draws;
      }
      assert(drawn>0,id);
      now=start+1800;assert.equal(job.paint(),false,id);job.cleanup();
      assert.equal(target.style.opacity,'.76',id);
    }
  }
  assert.equal(painter.action('p','counterfeit',[seats[0],null]),false);
  assert.equal(painter.action('p','steady_hand',[]),false);
  assert.equal(painter.action('p','nonexistent',seats),false);
  sandbox._quietMotion=()=>true;
  assert.equal(painter.action('p','magnet',seats),false);
  sandbox._quietMotion=()=>false;
  assert(painter.action('p','magnet',seats,{focus:seats[1]}));
  const impulses=seats.map(d=>painter.launch(d.el));
  assert.deepEqual(impulses.map(a=>Math.sign(a.x)),[1,0,-1]);
  assert.equal(painter.launch(seats[0].el),undefined,'no second launch');
  turn.roll={};assert.equal(job.paint(),false);job.cleanup();
  // A new roll can start before a queued impulse has reached the physics step.
  assert(painter.action('p','encore',seats));
  turn.roll={};now+=20;
  assert.equal(painter.launch(seats[0].el),undefined,'the new roll has its own trajectory');
  assert.equal(job.paint(),false);job.cleanup();
  assert(painter.action('p','powder_keg',seats));
  now+=365;
  assert.equal(painter.launch(seats[2].el),undefined,'a delayed impulse must expire');
  now+=1200;assert.equal(job.paint(),false);job.cleanup();
  assert(painter.action('o','short_fuse',seats,{committed:true}));
  turn.roll={};now+=133;assert.equal(job.paint(),true);
  live=false;assert.equal(job.paint(),false);job.cleanup();live=true;
  assert(painter.action('p','royal_heist',[],lens));
  turn.roll={};assert.equal(job.paint(),false);job.cleanup();
  assert.equal(target.style.opacity,'.76');
}

// Exercise the actual match adapter on each possible combination of free,
// frozen and kept lanes. A peek is lane-addressed even after a reorder.
const vm=require('node:vm');
// The phone viewport can resize while the remaining scripts are loading.
// No match or G binding exists yet. After boot, the measured table owns it.
{
  const resizes=[],frames=[];
  vm.runInNewContext(fs.readFileSync('assets/fark/play.js','utf8'),{
    window:{addEventListener(type,cb){if(type==='resize')resizes.push(cb);}},
    requestAnimationFrame(cb){frames.push(cb);return frames.length;}
  });
  resizes.forEach(cb=>cb());
  frames.forEach(cb=>cb());
  assert.match(html,/function _layoutTable\(\)\{[^]*?FarkPlay\.paint\(\)/);
}
const forces=html.slice(html.indexOf('function _famStampRollFace('),html.indexOf('function famFoolsGold('));
let forceCases=0,rolls=0,current=true;
const marks=[];
const scene={G:{},_activeTurn:()=>owner,_turnCurrent:()=>current,
  _clearRollForces(onlyPeek){scene.G._famPeekVals=null;if(!onlyPeek)scene.G._famHoneyVal=null;},
  FarkMarks:{play(k,el){marks.push([k,el.lane]);}},
  famLog(){},_rollD(){rolls++;return 2;},
  reDrawDieFace(){throw Error('Unexpected second roll');}};
let owner;
vm.runInNewContext(forces,scene);
function hand(mask,legacy,sleight){
  const pool=[5,0,4,2,1,3].map(lane=>{
    const state=Math.floor(mask/(3**lane))%3;
    return {val:4,lane,mat:'jade',committed:state===1,_frozen:state===2,
      el:{lane,_trueVal:4,children:[],classList:{toggle(key,on){this[key]=on;}}}};
  });
  const free=pool.filter(d=>!d._frozen&&!d.committed);
  const peek=legacy?free.map(d=>1+d.lane):free.map(d=>({lane:d.lane,val:1+d.lane})).reverse();
  owner={actor:'p',roll:{}};marks.length=rolls=0;
  const g=scene.G={pool,_famPeekVals:peek,_famHoneyVal:6,_oSleight:sleight};
  scene.famApplyRollForces(true);
  assert.equal(rolls,sleight?free.length:0);
  assert.equal(marks.length,0);
  assert.equal(g._famPeekVals,null);
  for(const d of pool){
    const expected=!free.includes(d)?4:free[0]===d?6:d.lane+1;
    assert.equal(d.val,expected);
    assert.equal(d.el._trueVal,expected);
    assert.equal(!!d.el.classList['die-wild'],expected===6);
  }
  const before=pool.map(d=>d.val);
  scene.famApplyRollForces(false);
  assert.deepEqual(pool.map(d=>d.val),before);
  assert.equal(rolls,sleight?free.length:0);
  assert.equal(g._famHoneyVal,null);
  assert.deepEqual(marks,free.length?[['honeycomb',free[0].lane]]:[]);
  forceCases++;
}
for(let mask=0;mask<3**6;mask++){
  hand(mask,false,false);
  hand(mask,true,true);
}
hand(0,false,true);
current=false;
scene.G._famPeekVals=[4,4,4,4,4,4];
scene.G._oSleight=true;
scene.famApplyRollForces(true);
assert.equal(rolls,6);
assert.equal(scene.G._famPeekVals.length,6);
assert.equal(scene.G._oSleight,true);

console.log({forceCases,styles:styles.size,cards:Object.keys(M.cards).length,brands:brands.length,materials:Object.keys(M.materials).length,pass:true});
