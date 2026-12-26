// Geometry has to follow rendered dice, including uneven rows and held dice.
const assert=require('node:assert/strict');
const {nearest}=require('../assets/fark/aim.js');
const lanes=[{x:40,y:204,legal:true},{x:96,y:200,legal:false},{x:152,y:226,legal:true}]
  .map((e,lane)=>({...e,width:46,height:54,die:{lane,val:1}}));
for(const entries of [lanes,[...lanes].reverse()]){
  for(const die of lanes) assert.equal(nearest(entries,die.x,die.y),die);
  // Both neighbours are in reach. The locked die must keep its own area.
  assert.equal(nearest(entries,121,210),lanes[1]);
  assert.equal(nearest(entries,125,219),lanes[2]);
  // Pressing near the foot of the card extends reach below the row only.
  assert.equal(nearest(entries,40,274),null);
  assert.equal(nearest(entries,40,274,14),lanes[0]);
  assert.equal(nearest(entries,40,146,30),null);
  assert.equal(nearest(entries,190,224,30),null);
  assert.equal(nearest(entries,40,378,30),null);
}
assert.equal(nearest([lanes[0],lanes[2]],96,210),null);
assert.equal(nearest([],40,204),null);
console.log('Die targeting follows position, gesture and blocked lanes.');
