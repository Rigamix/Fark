// Exercise the shipped scene's solver and its release projection without WebGL.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const THREE=require('../assets/vendor/three.min.js'),CANNON=require('../assets/vendor/cannon.min.js');
const html=fs.readFileSync('fark_proto.html','utf8');
function section(a,b){
  const i=html.indexOf(a),j=html.indexOf(b,i);
  assert(i>=0&&j>i);
  return html.slice(i,j);
}
const math=Object.create(Math);
let seed=173;
math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const d=vm.runInNewContext('({'+section('  PHYS:{','  _tbl:null')+
  section('  FACE:{','},')+'},'+section('  _throwPose:function','  _airTint:function')+'})',
  {THREE,CANNON,Math:math});
const tilt=d.TABLE.tilt*Math.PI/180,c=Math.cos(tilt),s=Math.sin(tilt);
let checked=0,landings=0;
for(const side of [-1,1]){
  const depths=[],offsets=[],times=[];
  for(let j=0;j<120;j++){
    const pitch=[1.62,1.82,2,1.95][j%4],limit=pitch*2.5+.1;
    const slots=Array.from({length:6},(_,i)=>(i-2.5)*pitch);
    const held=j%5===0?slots.splice(1,4).map(x=>({x,y:.48,z:.18})): [];
    const before=JSON.stringify(held);
    const table=j%6===0;
    const faces=slots.map((x,i)=>(i+j)%6+1);
    const sol=d._physSolve(slots,faces,held,limit,pitch,side<0,table);
    sol.side=side;sol.onTable=table;sol.reachFactor=[1,.42,.78][j%3];
    sol.lens={inv:.05,eye:.36};
    assert.equal(JSON.stringify(held),before);
    const last=sol.frames.at(-1);
    times.push(sol.frames.length);
    for(const [i,home] of slots.entries()){
      const end=last[i],r=sol.rest[i],touch=sol.contact[i];
      const rot=r.flat.clone().multiply(new THREE.Quaternion(end.qx,end.qy,end.qz,end.qw)).multiply(r.fix);
      assert.equal(d._upAxis(new CANNON.Quaternion(rot.x,rot.y,rot.z,rot.w)),faces[i]);
      assert(touch>0&&sol.taps[i].every(hit=>hit.at>=touch));
      assert(Math.abs(end.y-.48)<1e-6&&Math.abs(end.x)<=limit+.0001);
      assert(Math.abs(end.x-home)<pitch/2&&Math.abs(end.z)<1);
      for(const other of held.concat(last))if(other!==end)assert(Math.abs(other.x-end.x)>=1.31);
      depths.push(end.z);offsets.push(end.x-home);
      let prev;
      for(const frame of sol.frames){
        const a={...frame[i],frame:frame.sourceFrame};
        const p=d._throwPose({roll:{sol,i}},a);
        if(table||a.frame>=touch)assert.equal(p,a);
        const project=v=>{
          const depth=s*v.y+c*v.z;
          return (s*v.z-c*v.y+sol.lens.eye*depth)/(1-depth*sol.lens.inv);
        };
        const screenY=project(p);
        if(!table&&prev==null){
          const hit=sol.frames[touch][i];
          const travel=(screenY-project(hit))*side;
          assert(travel>.26*sol.reachFactor&&travel<2.46*sol.reachFactor);
          const zoom=(1+d.PHYS.airSwell*d._airRamp(p.lightHeight))/(1-sol.lens.inv*(s*p.y+c*p.z));
          assert(zoom>1.86&&zoom<2.82);
          assert(p.lightHeight>5);
          const lip=p.x/(1-sol.lens.inv*(s*p.y+c*p.z));
          assert(Math.abs(lip-home*.65)<.24);
          for(let j=0;j<i;j++){
            const b=d._throwPose({roll:{sol,i:j}},{...frame[j],frame:0});
            assert(Math.hypot(b.x-p.x,b.y-p.y,b.z-p.z)>2.02,'release spacing');
          }
        }
        if(!table&&prev!=null&&a.frame<=touch)assert((screenY-prev)*side<1e-6);
        prev=screenY;
      }
      landings++;
    }
    checked++;
  }
  const span=v=>Math.max(...v)-Math.min(...v);
  assert(span(depths)>1.2&&span(offsets)>.45);
  assert(times.sort((a,b)=>a-b)[114]<155);
}
// The fog waits at the same spot for either throw direction. Changing
// a hidden result cannot change the visible path on the way into it.
for(const far of [false,true]){
  const slots=[-5,-3,-1,1,3,5],initial=seed;
  const homes=[null,{x:-.1,z:.49},null,null,{x:.075,z:-.41},null];
  const send=(marks,faces=[1,2,3,4,5,6])=>{
    seed=initial;
    return d._physSolve(slots,faces,[],5.1,2,far,false,marks);
  };
  const plain=send(),mist=send(homes),other=send(homes,[1,5,3,4,2,6]);
  assert.deepEqual(mist.frames,other.frames,'A hidden value influenced the throw');
  assert.deepEqual(mist.contact,plain.contact,'Fog changed the landing time');
  for(const [i,mark] of homes.entries()){
    if(!mark){
      assert.deepEqual(mist.frames.map(f=>f[i]),plain.frames.map(f=>f[i]),'Fog moved a neighbouring die');
      continue;
    }
    const end=mist.frames.at(-1)[i];
    assert(Math.abs(end.x-slots[i]-mark.x)<1e-5&&Math.abs(end.z-mark.z)<1e-5,'Missed the waiting fog');
    for(const sol of [mist,other]){
      const r=sol.rest[i],q=r.flat.clone().multiply(new THREE.Quaternion(end.qx,end.qy,end.qz,end.qw)).multiply(r.fix);
      assert.equal(d._upAxis(new CANNON.Quaternion(q.x,q.y,q.z,q.w)),sol===mist?i+1:6-i);
    }
  }
}
console.log({checked,landings});
