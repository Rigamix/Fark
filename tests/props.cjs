'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {layout,signatures}=require('../assets/fark/props.js');
const w={};
vm.runInNewContext(fs.readFileSync('assets/prop_templates.js','utf8'),{window:w});
const templates=w.FK_PROP_TEMPLATES;
const aspect=vm.runInNewContext('('+fs.readFileSync('fark_proto.html','utf8').match(/var ASPECT=({bag:[^;]+);/)[1]+')');
let checked=0;
const unique=new Set();
for(const ratio of [.45,.5,.56,.66,.72]){
  for(const hands of [{near:12,far:9},{near:24,far:19},{near:34.5,far:27}]){
    for(let i=0;i<160;i++){
      const boss=i<80?Object.keys(signatures)[i%8]:'',seed=i*412987+27;
      const {id,placed}=layout(templates,aspect,seed,null,boss,ratio,null,hands);
      if(i%13===0)assert.deepEqual(placed,layout(templates,aspect,seed,id,boss,ratio,null,hands).placed);
      const has=re=>placed.some(q=>re.test(q.n));
      if(has(/^(bottle|jug)/))assert(has(/^mug/));
      if(has(/^pouch/))assert(has(/^(coins|singleCoin)/));
      assert(placed.length);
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
assert(unique.size>checked*.9);
const pinned=templates[0];
assert.deepEqual(layout(templates,aspect,1,null,'',.5,pinned.name).placed,pinned.props.map(q=>({rot:0,...q})));
console.log({checked,unique:unique.size});
