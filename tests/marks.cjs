'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const M=require('../assets/fark/marks.js');
const S=require('../assets/fark/score.js');
const html=fs.readFileSync('fark_proto.html','utf8');
const names=s=>Array.from(s.matchAll(/'(\w+)'/g),m=>m[1]);
const brands=names(html.match(/var ENCH_GRID=\[.*?\]/)[0]);
assert.deepEqual(Object.keys(M.brands).sort(),brands.sort());
assert.equal(new Set(Object.values(M.brands)).size,brands.length);
const live=new Set([
  ...Array.from(html.match(/var FAM_LIVE=\{[\s\S]*?\};/)[0].matchAll(/(\w+):1/g),m=>m[1]),
  ...names(html.match(/^\[.*?\.forEach\(function\(id\)\{FAM_LIVE\[id\]=1;/m)[0]),
  ...Array.from(html.matchAll(/FAM_LIVE\.(\w+)=1/g),m=>m[1])
]);
const elsewhere=['anchor_f','bookends_f','for_keeps','double_stakes','the_tab','hair_of_the_dog','marked_table','high_table'];
assert.deepEqual([...live].filter(id=>!elsewhere.includes(id)).sort(),Object.keys(M.cards).sort());
const types=html.match(/const DICE_TYPES=\[[\s\S]*?\n\];/)[0];
const mats=Array.from(types.matchAll(/\{id:'(\w+)'/g),m=>m[1]);
assert.deepEqual(mats.filter(m=>!M.materials[m]).sort(),['bone','flint','iron','lead','ruby']);
const effects={amber:{mechanic:'triple_bonus',amount:200},mabels_thimble:{mechanic:'triple_bonus',amount:400},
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
M.commit({preview:true}); // No DOM, selected dice or game required for a quote.
const styles=new Set([...Object.values(M.cards),...Object.values(M.brands),...Object.values(M.materials)]);
let depth=0,draws=0;
const ctx=new Proxy({
  save(){depth++;},restore(){assert.ok(--depth>=0);},
  createRadialGradient(){return {addColorStop(){}};}
},{get:(target,key)=>key in target?target[key]:(...args)=>{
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
console.log({styles:styles.size,cards:Object.keys(M.cards).length,brands:brands.length,materials:Object.keys(M.materials).length,pass:true});
