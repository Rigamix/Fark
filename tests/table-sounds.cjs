'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const audio=require('../assets/fark/table-sounds.js');
const motion=require('../assets/fark/card-motion.js');
const marks=require('../assets/fark/marks.js');
const {RUNGS,PT_ART_POOL,FAM_CARDS}=require('../tools/run-rules.cjs')();
const html=fs.readFileSync(require.resolve('../fark_proto.html'),'utf8');
const script=key=>fs.readFileSync(require.resolve('../assets/fark/'+key+'.js'),'utf8');
const prints=vm.runInNewContext(script('prints')+';FarkPrints');
const pcm=fs.readFileSync(require.resolve('../assets/Audio/small-hours.wav'));
assert.equal(pcm.toString('ascii',0,4),'RIFF');
assert.equal(pcm.readUInt16LE(22),1);
assert.equal(pcm.readUInt32LE(24),48000);
assert.equal(pcm.readUInt16LE(34),16);
const index=html.indexOf('src="assets/fark/table-sounds.js?');
assert(index!==-1&&index<html.indexOf('src="assets/fark/foley.js?'));
let previous=-16;
for(const [key,[at,size]] of Object.entries(audio.cuts)){
  assert.ok(at>=previous+16&&size>0&&size<=1100,key+' padding');
  previous=at+size;
  const end=44+previous*96;
  assert(end<=pcm.length,key+' outside the reel');
  let peak=0;
  for(let i=44+at*96;i<end;i+=2)peak=Math.max(peak,Math.abs(pcm.readInt16LE(i)));
  assert(peak>1000&&peak<32000,key+' silent or too hot');
}
function check(id,list){
  assert(list?.length,id+' has no contact');
  let t=-1;
  for(const [f,name,vol,speed,limit] of list){
    assert(f>=t&&f>=0&&f<1,id+' wrong order');
    assert(audio.cuts[name]&&audio.fallback[name],id+' unknown material '+name);
    assert(vol>0&&vol<=.20&&speed>.5&&speed<=1.8,id+' level or speed');
    if(limit)assert(limit>0&&limit<=audio.cuts[name][1]/1000,id+' bad trim');
    t=f;
  }
}
for(const name of ['plays','prints','inlays','leads','reactions','strike']){
  for(const [id,cues] of Object.entries(audio[name]))if(cues.length)check(id,cues);
}
for(const kind of Object.values(marks.brands))check(kind,audio.inlays[kind]);
for(const id of new Set([...FAM_CARDS.map(c=>c.id),...Object.keys(marks.cards),
  ...Object.keys(motion.times),...Object.keys(prints.deals)])){
  const list=audio.scene(id);
  check(id,list.length?list:audio.leads[id]||audio.prints[id]||audio.reactions[audio.answers[id]]);
}
for(const [id,key] of Object.entries(audio.answers))check(id,audio.reactions[key]);
// A single contact for each route, whichever side paid or lost.
const routes={
  opening:'her_lucky_coin worn_thimble beginners_luck severance_npc campaign_veteran fathers_die the_royal_purse communion_wine',
  loss:'mabels_pinch sticky_fingers_die collateral_die royal_seizure blessed_confiscation',
  take:'the_skim the_lords_seal the_oath_npc the_quiet_decree iron_gate_npc',
  gain:'measure_twice the_nightshift the_audit old_partners_badge',
  cut:'fine_print corvus_writ interest_due steady_hands the_verdict_npc judgment_npc',
  guard:'family_crest never_saw_a_robe',hidden:'old_roads',block:'the_sermon point_of_order'
};
const strike={grogs_bump:'bump',quick_hands:'nudge',crown_authority:'recast',blessed_dice:'recast'};
for(const id of Object.keys(prints.bosses)){
  const route=Object.keys(routes).find(k=>routes[k].split(' ').includes(id));
  check(id,route?audio.scene(id,{signature:true,[route]:true}):
    audio.strike[strike[id]]||audio.reactions[audio.answers[id]]||audio.scene(id));
}
for(const id of ['domino','newtons_cradle']){
  const beats=Array.from({length:6},(_,step)=>audio.scene(id,{step})[0]);
  for(let i=1;i<6;i++){
    assert(beats[i][2]<beats[i-1][2]&&beats[i][3]>beats[i-1][3]);
    assert.notEqual(beats[i][1],beats[i-1][1]);
  }
}
assert.notEqual(audio.scene('dead_mans_wager',{multiplier:2})[0][3],audio.scene('dead_mans_wager',{multiplier:3})[0][3]);
assert.notEqual(audio.scene('dead_mans_wager',{multiplier:2})[0][1],audio.scene('dead_mans_wager',{multiplier:0})[0][1]);
assert.notEqual(audio.scene('preserve')[0][1],audio.scene('preserve',{release:true})[0][1]);
assert.notEqual(audio.scene('double_or_nothing')[0][1],audio.scene('double_or_nothing',{burn:true})[0][1]);
// A pause revisits the same fraction. A dropped frame can pass multiple
// accents. A hidden die should never save a sound for the next frame.
const cast={scene:{opts:{}},id:'counterfeit',t:.455};
assert.equal(audio.advance(cast),undefined);
cast.t=.456;
assert.equal(audio.advance(cast)[1],'stamp');
assert.equal(audio.advance(cast),undefined);
cast.t=.48;
assert.equal(audio.advance(cast,false),undefined);
assert.equal(audio.advance(cast,true),undefined);
const caught={enchant:true,sound:'caught',t:.8};
assert.deepEqual(audio.advance(caught),audio.strongest(audio.inlays.caught));
assert.equal(audio.advance(caught),undefined);
const still={enchant:true,sound:'snuff',t:0,still:true};
assert.equal(audio.advance(still)[1],'lid');
assert.equal(audio.advance(still),undefined);
const reply={reply:{launch:true},kind:'flip',t:.08};
assert.equal(audio.advance(reply),undefined);
reply.t=.10;
assert.equal(audio.advance(reply)[1],'flipEdge');
// Only a substantial bank, an exceptional hand, or an owner's own card.
for(const event of ['BIG_BANK','OPP_BIG_BANK']){
  for(const [target,min] of [[2800,1000],[3700,1000],[7500,1500],[12500,2000]]){
    assert(!audio.bigReaction(event,min-1,target));
    assert(audio.bigReaction(event,min,target));
  }
}
for(const id of ['PLAYER_SIX_KIND','PLAYER_HOT_DICE','HEIST','PRIZE'])assert(audio.bigReaction(id));
for(const id of ['MATCH_START','TELL','PLAYER_IDLE','PLAYER_BUST','RISKY_REROLL','CARD_FIRE','GRUDGE_TAKEN','EARLY_BANK','PLAYER_TAKES_LEAD'])assert(!audio.bigReaction(id,4000,3000));
for(const name of [...PT_ART_POOL,...RUNGS.map(r=>r.name)]){
  const v=audio.voices[name.toLowerCase()];
  if(name==='Golgoth'){assert(!v);continue;}
  assert(v,name);
  const [clips,rate,gain=1]=v;
  assert.equal(new Set(clips).size,2);
  assert(gain<=1);
  for(const key of clips)assert(audio.cuts[key]?.[1]/rate<600,name+' call is too long or missing');
}
console.log('Frame timing, table materials, coverage and reaction thresholds passed');
