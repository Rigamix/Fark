'use strict';
const assert=require('node:assert/strict');
const P=require('../assets/fark/regulars.js');
const {favours}=require('../assets/fark/props.js');
function room(){
  const roster=['Nell','Tuck','Tam'].map(_art=>({_art}));
  return {regulars:{people:{}},run:{tier:0,night:{roster,seatsPlayed:[true,false,false]}}};
}
for(const [a,item] of Object.entries(favours)){
  const s=room(),g={rung:{_art:a}};
  P.dress(s,g.rung);
  assert.equal(P.setting(a,g.rung._visit),null);
  s.regulars.people[a]={games:1,wins:0};
  P.dress(s,g.rung);
  assert.equal(P.setting(a,g.rung._visit),a);
  assert.equal(P.gesture(g),null);
  g._placeSetting=item;
  const line=P.gesture(g);
  assert.ok(line&&line.length<70,a);
  assert.equal(P.line(s,g,'MATCH_START'),line);
  const visit=g.rung._visit;
  for(const key of ['invite','round','treat','claim','stake','rematchCard']){
    visit[key]=true;
    assert.equal(P.gesture(g),null);
    delete visit[key];
  }
  P.heard(s,g,line);
  assert.equal(P.line(s,g,'PLAYER_IDLE'),null);
  assert.notEqual(P.line(s,g,'REMATCH_START'),line);
  assert.equal(P.gesture(g),null);
  assert.equal(P.setting(a,{games:2}),null);
  assert.equal(P.setting(a,{games:2,friend:true}),a);
}
const report={_featMaxBank:2350};
for(const [kind,changes,win] of [
  ['tripleHot',{_bestHotChain:3,_featHotDiceCount:3},true],
  ['lastThrow',{pPts:3050,_endReason:'cap'},true],
  ['lastThrow',{pPts:2950,_endReason:'cap'},false],
  ['stone',{_featShatterBanked:true},true],
  ['comeback',{_featMaxDeficit:1200},true],
  ['close',{pPts:2900},false],
  ['hot',{_featHotDiceCount:2},true],
  ['bank',report,false]
]){
  const s=room(),n=s.run.night;
  const g={rung:n.roster[0],pPts:win?3400:2200,oPts:3000,...changes};
  P.finish(s,g,{win,seatIdx:0},10,10);
  assert.equal(n.news.kind,kind);
  P.dress(s,n.roster[1]);
  assert.ok(n.news);
  const next=structuredClone(n.roster[1]);
  P.sit(s,next);
  assert.equal(n.news,undefined);
  assert.equal(n.roster[1]._news,undefined);
  const guest=JSON.parse(JSON.stringify({rung:next,pPts:3000,oPts:1250,...report}));
  const line=P.line(s,guest,'MATCH_START');
  assert.ok(line);
  if(kind==='lastThrow')assert.match(line,/50/);
  if(kind==='tripleHot')assert.match(line,/third/);
  if(kind==='bank')assert.match(line,/2,350.*pie/);
  if(kind==='close')assert.match(line,/100.*Nell/);
  assert.equal(n.reported,undefined);
  P.heard(s,guest,line);
  assert.equal(n.reported,true);
  assert.equal(P.line(s,guest,'PLAYER_IDLE'),null);
  P.finish(s,guest,{win:true,seatIdx:1},10,10);
  assert.equal(n.news,undefined);
}
for(const won of [false,true]){
  const state=room(),g={rung:state.run.night.roster[0],pPts:won?3050:2950,oPts:3000,_endReason:'cap'};
  P.finish(state,g,{win:won,seatIdx:0},10,10);
  const s=JSON.parse(JSON.stringify(state)),seat={_art:'Nell'};
  s.run.regulars={};
  P.dress(s,seat);
  const move={turn:1,left:4,pot:350,roll:1};
  assert.equal(P.rematch('Nell',seat._visit,move).bank,won);
  const match={rung:seat},beat=s.regulars.people.Nell.storyBeat;
  assert.match(beat,/50/);
  assert.equal(P.line(s,match,'MATCH_START'),beat);
  P.heard(s,match,beat);
  assert.equal(s.regulars.people.Nell.storyBeat,undefined);
  const follow={rung:{_art:'Nell'},pPts:3050,oPts:3000};
  P.finish(s,follow,{win:true,seatIdx:0},10,10);
  assert.equal(s.regulars.people.Nell.lastThrow,undefined);
  assert.equal(s.run.night.news.kind,'close');
}
for(const flags of [{},{_practice:true},{_isBoss:true},{_fled:true}]){
  const s=room(),n=s.run.night;
  const g={rung:n.roster[0],pPts:750,oPts:2800,...(Object.keys(flags).length?report:{}),...flags};
  P.finish(s,g,{win:false,seatIdx:0},10,10);
  assert.equal(n.news,undefined);
}
console.log('Checked personal settings, guest priorities and one-night stories.');
