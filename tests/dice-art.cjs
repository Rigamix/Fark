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
  }
}
for(const n of edges.values())assert.equal(n,2);
console.log('256 fracture layouts conserve six faces and volume. Bone mesh closed, UVs and normals checked.');
