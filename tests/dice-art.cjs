'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const fracture=require('../assets/fark/fracture.js'),bone=require('../assets/fark/bone.js');
const html=fs.readFileSync('fark_proto.html','utf8');
const basis=JSON.parse(html.match(/FACE:(\{1:\[\[.*?\]\]\})/s)[1].replace(/(\d):/g,'"$1":'));
const sum=a=>a.reduce((s,x)=>s+x,0);
const dot=(a,b)=>sum(a.map((x,i)=>x*b[i]));
const minus=(a,b)=>a.map((x,i)=>x-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const area=(a,b,c)=>cross(minus(b,a),minus(c,a));
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b);
const point=p=>p.map(x=>Math.round(x*1e6)).join('/');
for(let seed=0;seed<256;seed++){
  const cells=fracture.split(basis,seed);
  assert.equal(cells.length,9);
  const outside=Array(7).fill(0);
  let volume=0;
  for(const {faces,center} of cells){
    let v=0;
    for(const {ps,n,id} of faces){
      assert(ps.length>=3);
      assert(dot(n,minus(ps[0],center))>0);
      for(let i=1;i+1<ps.length;i++){
        const normal=area(ps[0],ps[i],ps[i+1]);
        assert(dot(normal,n)>=-1e-8);
        v+=dot(normal,minus(ps[0],center))/6;
        if(id)outside[id]+=Math.hypot(...normal)/2;
      }
    }
    assert(v>0);volume+=v;
  }
  near(volume,1);for(const a of outside.slice(1))near(a,1);
}
class Geo{
  setAttribute(key,attr){this[key]=attr;}
  setIndex(i){this.tri=i;}
  computeBoundingSphere(){}
}
class Buffer{
  constructor(a,n){return Array.from({length:a.length/n},(_,i)=>a.slice(i*n,i*n+n));}
}
const model=bone.geometry({BufferGeometry:Geo,Float32BufferAttribute:Buffer},basis);
const edges=new Map();
for(let i=0;i<model.tri.length;i+=3){
  const ids=model.tri.slice(i,i+3),ps=ids.map(k=>model.position[k]);
  assert(dot(area(...ps),ps[0])>0);
  for(const [j,k] of ids.entries()){
    near(Math.hypot(...model.normal[k]),1);
    const edge=[point(ps[j]),point(ps[(j+1)%3])].sort().join('|');
    edges.set(edge,(edges.get(edge)||0)+1);
    const [u,v]=model.uv[k],id=Math.floor(3*u)+3*Math.floor(2*v)+1;
    assert(dot(ps[j],basis[id][2])>.38);
    assert.deepEqual(model.fkPlane[k],basis[id][2]);
  }
}
for(const n of edges.values())assert.equal(n,2);
// Exercise the actual projection on the production mesh. Every visible
// edge should be supported by a real vertex, and enclose the full die.
{
  const src=html.slice(html.indexOf('_hullOf:function'),html.indexOf('/* any die still in the air?'));
  class Matrix4{
    multiplyMatrices(){return this;}
    multiply(m){this.elements=m.slice();return this;}
    equals(m){return this.elements.every((v,i)=>v===m.elements[i]);}
    clone(){return new Matrix4().multiply(this.elements);}
  }
  const system=require('node:vm').runInNewContext('({'+src+'})',{THREE:{Matrix4}});
  const mesh={geometry:{attributes:{position:{count:model.position.length,
    getX:i=>model.position[i][0],getY:i=>model.position[i][1],getZ:i=>model.position[i][2]}}},
    isMesh:true,updateWorldMatrix(){}};
  const die={obj:{userData:{out:{traverse:f=>f(mesh)}}}};
  const screen={left:4,top:17},rect={left:24,top:37,width:390,height:844};
  system.cam={};system.mount={getBoundingClientRect:()=>rect};
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,c=Math.cos(a),s=Math.sin(a);
    mesh.matrixWorld=[.22*c,.08*s,0,.005*s,-.22*s,.08*c,0,0,0,.06,1,.02,.1,-.05,0,1];
    const h=system._hullOf(die,screen,1);
    assert.ok(h.length>12);
    assert.equal(h,system._hullOf(die,screen,1));
    const all=model.position.map(([x,y,z])=>{
      const w=1+.005*x*s+.02*z;
      return [20+195*(1+(.22*(x*c-y*s)+.1)/w),20+422*(1-(.08*(x*s+y*c)+.06*z-.05)/w)];
    });
    for(let j=0;j<h.length;j++){
      const [x,y]=h[j],[u,v]=h[(j+1)%h.length];
      assert.ok(all.some(([a,b])=>Math.hypot(x-a,y-b)<1e-6));
      assert.ok(all.every(([a,b])=>(u-x)*(b-y)-(v-y)*(a-x)>-1e-6));
    }
    const shifted=system._hullOf(die,{left:14,top:17},1);
    near(h[0][0]-shifted[0][0],10);
    assert.notEqual(system._hullOf(die,screen,1.05),h);
  }
}
console.log('256 fracture layouts conserve six faces and volume. Bone mesh closed, UVs and normals checked.');

const allDice=Array.from(html.match(/const DICE_TYPES=\[[\s\S]*?\n\];/)[0].matchAll(/\{id:'(\w+)'/g),m=>m[1]);
// Every visible face has a corresponding entry in the physical face list.
for(const [mat,vals] of Object.entries({
  bone:[1,2,3,4,5,6],lead:[1,1,2,3,4,5],iron:[1,2,4,5,5,6],brass:[1,1,5,5,3,4],
  crystal:[1,1,2,3,5,5],grogs_tooth:[1,3,4,5,6,6],lucky:[1,2,3,4,5,5]
})){
  const printed=bone.faceValues(mat,vals);
  assert.deepEqual(printed.slice().sort(),vals.slice().sort(),mat);
  for(const val of vals)assert.equal(printed[val-1],val);
}
for(const mat of ['jade','jade2','jade3','aldrics_square'])assert.deepEqual(bone.faceValues(mat),[1,2,3,4,5,0]);
const clockKeys=new Set(),programs=new Set();
for(const mat of allDice){
  assert.ok(bone.dye(mat)[0]||mat==='bone',mat);
  const T={Color:class{},MeshLambertMaterial:class{}};
  const faces=mat==='crystal'?[1,1,2,3,5,5]:[1,2,3,4,5,6];
  const m=bone.material(T,mat,{},0xffffff,faces);
  const shader={uniforms:{},vertexShader:'#include <defaultnormal_vertex>',fragmentShader:'#include <map_fragment>'};
  m.onBeforeCompile(shader);
  clockKeys.add(shader.uniforms.fkLampTime);programs.add(m.customProgramCacheKey());
  assert.match(shader.fragmentShader,/sin\(fkLampTime/);
  assert.equal(shader.uniforms.fkMissing.value,mat==='crystal'?40:bone.wild(mat)?32:0);
  const glass=['amber','jade','jade2','jade3','ruby','vagabond','crystal','starstone'].includes(mat);
  assert.equal(m.userData.transmits,glass);
  const alpha=shader.uniforms.fkThrough.value;
  assert.ok(glass?alpha>0&&alpha<.45:alpha===0);
  assert.match(shader.fragmentShader,/paperMask\(fkIsland\)/);
  assert.doesNotMatch(shader.vertexShader,/transformedNormal/);
  const dots=[];
  const c=new Proxy({ellipse(...args){dots.push(args);},createRadialGradient(){return {addColorStop(){}};}},
    {get:(obj,k)=>obj[k]||(()=>{})});
  const P={GRID:[.22,.5,.78],R:.085,LAY:{3:[[0,0],[1,1],[2,2]]}};
  bone.face(c,0,0,256,256,3,2,P,mat);
  assert.equal(dots.length,3,mat);
  assert.equal(dots[1][0],128);near(dots[2][0]-128,.28*221);
}
assert.equal(programs.size,1);assert.equal(clockKeys.size,1);
// Effects refer to the original pip coordinates. The upright numbered
// illustration takes their place on a marked face until the sign lifts.
const P={LAY:JSON.parse(html.match(/LAY:(\{1:\[\[1,1\]\].*?\})/s)[1].replace(/(\d):/g,'"$1":')),
  GRID:[.225,.5,.775],R:.104};
for(let value=1;value<=6;value++){
  const clean=bone.layout(P,value),marked=bone.layout(P,value,true);
  assert.equal(clean.wing,null);
  assert.equal(marked.pips.length,value);
  assert.ok(marked.wing[2]>=.45);
  const positions=marked.pips;
  for(const [i,[x,y]] of positions.entries()){
    assert.ok(Math.min(x,1-x,y,1-y)>marked.r+.08);
    for(const [a,b] of positions.slice(i+1))assert.ok(Math.hypot(x-a,y-b)>marked.r*2+.015);
  }
}
bone.update(555);near([...clockKeys][0].value,.555);
assert.doesNotMatch(html,/FK_DICE_PBR/);
assert.ok(bone.glass.amber[0]>bone.glass.jade[0]&&bone.glass.crystal[0]>bone.glass.amber[0]);
const silence=new Proxy({},{get(){throw Error('unexpected cast light');}});
bone.poolLight(silence,'amber',0,0,40,{height:2},0);
bone.poolLight(silence,'bone',0,0,40,{height:0},0);
console.log(allDice.length+' finishes share a brush shader, flat pips and one clock.');
