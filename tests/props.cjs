'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {layout,signatures,favours}=require('../assets/fark/props.js');
const w={};
vm.runInNewContext(fs.readFileSync('assets/prop_templates.js','utf8'),{window:w});
const templates=w.FK_PROP_TEMPLATES;
const aspect=vm.runInNewContext('('+fs.readFileSync('fark_proto.html','utf8').match(/var ASPECT=({bag:[^;]+);/)[1]+')');
let checked=0,comparisons=0;
const unique=new Set();
for(const ratio of [.45,.5,.56,.66,.72]){
  for(const hands of [{near:12,far:9},{near:24,far:19},{near:34.5,far:27}]){
    for(let i=0;i<160;i++){
      const boss=i<80?Object.keys(signatures)[i%8]:'',seed=i*412987+27;
      const {id,placed}=layout(templates,aspect,seed,null,boss,ratio,null,hands);
      if(i%13===0)assert.deepEqual(placed,layout(templates,aspect,seed,id,boss,ratio,null,hands).placed);
      if(boss){
        assert.equal(id,'boss_'+boss);
        assert(fs.existsSync(signatures[boss]));
        assert.deepEqual(placed,[]);
        continue;
      }
      const has=re=>placed.some(q=>re.test(q.n));
      if(has(/^(bottle|jug)/))assert(has(/^mug/));
      if(has(/^pouch/))assert(has(/^(coins|singleCoin)/));
      assert(placed.length);
      const purse=placed.find(p=>p.n.startsWith('pouch')&&p.y0*ratio>=64);
      const cup=placed.find(p=>p.n.startsWith('mug')&&p.y1*ratio<33);
      if(purse&&cup){
        const visible=p=>Math.min(p.x+p.w,100)-Math.max(p.x,0);
        assert(visible(purse)>visible(cup)*1.2);
        comparisons++;
      }
      placed.forEach((q,j)=>{
        assert(aspect[q.n]);
        assert(q.y1*ratio<=33.71||q.y0*ratio>=61.99);
        if(j)assert(placed[j-1].depth<=q.depth);
        for(const p of placed.slice(0,j))assert(q.x0>p.x1||q.x1<p.x0||q.y0>p.y1||q.y1<p.y0);
      });
      unique.add(JSON.stringify(placed));checked++;
    }
  }
}
assert(comparisons>0);
assert(unique.size>checked*.9);
const pinned=templates[0];
assert.deepEqual(layout(templates,aspect,1,null,'',.5,pinned.name).placed,pinned.props.map(q=>({rot:0,...q})));
// The fans, score flags, menu and the full dice corridor keep their
// breathing room even when the table has to leave a place setting out.
const found=new Set();
let scenes=0;
for(const regular of Object.keys(favours)){
 for(const ratio of [.45,.5,.56,.66,.72]){
  const H=100/ratio;
  for(const gap of [18,30,41,50]){
    const boxes=[[50-gap,H-68,50+gap,H-27],[50-gap,20,50+gap,63],
      [0,0,20,43],[80,0,100,43],[3,H-56,25,H-28]];
    const hands={boxes,regular},seed=1231+scenes++;
    const {placed,id}=layout(templates,aspect,seed,null,'',ratio,null,hands);
    assert.deepEqual(placed,layout(templates,aspect,seed,id,'',ratio,null,hands).placed);
    assert(placed.length<=4);
    for(const p of placed){
      assert(p.y1*ratio<=32.21||p.y0*ratio>=64.09);
      if(p.gift){
        assert.equal(p.n,favours[regular]);assert.equal(p.gift,regular);
        assert(p.y0*ratio>=64.09);
        found.add(regular);
      }
      for(const [x,y,r,b] of boxes)assert(p.x1<=x||p.x0>=r||p.y1<=y||p.y0>=b);
      if(p.n==='knife')assert(p.w*aspect.knife[1]/aspect.knife[0]>12);
    }
    assert(!layout(templates,aspect,seed,null,'grog',ratio,null,hands).placed.some(p=>p.gift));
  }
 }
}
assert.equal(found.size,30,JSON.stringify(Object.keys(favours).filter(a=>!found.has(a))));
console.log({checked,comparisons,unique:unique.size,scenes,favours:found.size});
