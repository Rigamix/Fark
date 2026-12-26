'use strict';
const assert=require('node:assert/strict');
const {samePainting}=require('../tools/phone-art.cjs');

// The old score sign put its icons under the score. Moving them only changes
// a few percent of the picture, so whole-frame comparisons missed the update.
const paper=Buffer.alloc(64*64*3,180);
function icon(x,y){
  const p=Buffer.from(paper);
  for(let i=0;i<5;i++)p.fill(60,((y+i)*64+x)*3,((y+i)*64+x+5)*3);
  return p;
}
const before=icon(13,37),after=icon(13,29);
assert.equal(samePainting(before,after),false);
assert.equal(samePainting(before,before.map((n,i)=>n+i%7-3)),true);
assert.equal(samePainting(paper,icon(59,59)),false);
assert.equal(samePainting(paper,Buffer.alloc(paper.length,170)),false);
assert.equal(samePainting(before,after.subarray(0,-3)),false);
console.log('Phone art preserves localized redraws and tolerates compression noise.');
