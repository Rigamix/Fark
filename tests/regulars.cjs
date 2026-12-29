'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const api=require('../assets/fark/regulars.js');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'fark_proto.html'),'utf8');
const pool=html.match(/var PT_ART_POOL=\[([^\]]+)/)[1].replaceAll("'","").split(',');
const styles=['aggro','ones','hoard','triples','straights','combo'];
let seed=20;
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const state=()=>({run:{tier:0}});
const guest=(s,a)=>{
  const rung={_art:a,persona:api.persona(s,a),agg:.65,lucky:{name:'Bess'},
    dice:['lucky','silver','amber','jade','starstone','obsidian']};
  api.dress(s,rung);
  return {rung,pPts:2600,oPts:2200};
};
function settle(s,g,win,buy=10){
  s.run.night={roster:[g.rung]};
  for(let i=0;i<2;i++)api.finish(s,g,{seatIdx:0,win},buy);
}
assert.equal(pool.length,30);
{
  const s=state(),g=guest(s,'Twill');
  g._bestHotChain=2;settle(s,g,true);
  s.run={tier:0};
  const again=guest(s,'Twill');
  const memory=api.line(s,again,'MATCH_START');
  assert.match(memory,/cleared the table twice/);
  assert.equal(api.line(s,again,'MATCH_START'),memory);
  api.heard(s,again,memory);
  assert.notEqual(api.line(s,again,'MATCH_START'),memory);
}
{
  const s=state(),g=guest(s,'Fenn');
  g._sixOfAKind=true;g._bestHotChain=2;
  settle(s,g,true);
  assert.equal(s.run.night.news.kind,'six');
  s.run={tier:0};
  const again=guest(s,'Fenn');
  const memory=api.line(s,again,'MATCH_START');
  assert.match(memory,/Six of a kind/);
  assert.equal(api.line(s,again,'MATCH_START'),memory);
  api.heard(s,again,memory);
  assert(!s.regulars.people.Fenn.storyBeat);
}
{
  const answers=new Set(),modes=new Set();
  for(const a of pool){
    const s=state(),g=guest(s,a);
    g.oPts=g.pPts-100;
    settle(s,g,true);
    const v=guest(s,a).rung._visit,t={turn:1,roll:1,left:4,pot:350};
    const reply=api.rematch(a,v,t);
    assert(reply?.line&&!answers.has(reply.line),a);
    answers.add(reply.line);modes.add(reply.bank);
    assert(!api.rematch(a,v,{...t,turn:2}));
    assert(!api.rematch(a,v,{...t,left:2}));
    assert(!api.rematch(a,{...v,close:false},t));
  }
  assert.equal(modes.size,2);
}
const lines=new Set(),results=new Set(),signatures=new Set();
for(const a of pool){
  const s=state(),g=guest(s,a);
  assert(styles.slice(0,3).includes(g.rung.persona));
  const first=api.line(s,g,'MATCH_START');
  assert(first&&!lines.has(first));
  lines.add(first);
  for(const won of [true,false]){
    const reply=api.outcome(a,won);
    assert(reply&&reply.length<=56&&!results.has(reply),a);
    results.add(reply);
  }
  for(const cat of ['OPP_BUST','OPP_BIG_BANK']){
    const t=api.reaction(g,cat);
    assert(t&&!signatures.has(t),a);
    signatures.add(t);
  }
  const sheet=fs.readFileSync(path.join(root,'assets/fark/regulars',a+'.webp'));
  assert.equal(sheet.toString('ascii',8,12),'WEBP');
  assert.equal(sheet.readUIntLE(24,3)+1,540);
  assert.equal(sheet.readUIntLE(27,3)+1,180);
  assert(api.table(a,5).startsWith('patron_'));
  settle(s,g,false,5);
  assert.equal(s.regulars.people[a].games,1);
  const names=api.roster(s,pool,4,rng);
  assert(names.includes(a));
  const next=guest(s,a);
  assert.equal(api.bonus(next.rung),5);
  assert.match(api.hint(next.rung),/5g/);
  assert.notEqual(api.line(s,next,'MATCH_START'),first);
  settle(s,next,true,20);
  assert.equal(api.bonus(guest(s,a).rung),0);
  api.claim(s,next,'silver');
  const rival=guest(s,a);
  assert(rival.rung.grudge&&rival.rung.agg>.65);
  assert.equal(guest(s,a==='Pell'?'Twill':'Pell').rung.grudge,undefined);
  settle(s,rival,true);
  assert(!guest(s,a).rung.grudge);
  api.learn(s,rival,'slow_cook');
  const pupil=guest(s,a);
  api.used(pupil,'o','slow_cook');api.used(pupil,'p','retort');
  assert(!pupil._lessonDue);
  api.used(pupil,'p','slow_cook');
  const cue=api.line(s,pupil,'OPP_TURN_START');
  assert(cue&&pupil._lessonDue&&!pupil._lessonSaid);
  assert.equal(api.outcome(a,true,pupil,s),cue);
  assert.equal(api.outcome(a,false,pupil,s),api.outcome(a,false));
  api.heard(s,pupil,cue);
  assert(pupil._lessonSaid);
  assert.equal(api.outcome(a,true,pupil,s),api.outcome(a,true));
  s.run={tier:4};
  const later=guest(s,a);
  assert(styles.includes(later.rung.persona));
  assert.equal(later.rung._visit.byname,g.rung.persona);
  assert.equal(later.rung._visit.games,3);
  assert(!later.rung._visit.lesson&&!later.rung.grudge&&!api.bonus(later.rung));
  s.run.fcards=[{id:'slow_cook'}];
  const reunion=guest(s,a);
  assert.equal(reunion.rung._visit.lesson,'slow_cook');
  api.used(reunion,'p','slow_cook');
  const reply=api.line(s,reunion,'OPP_TURN_START');
  assert(reply&&reunion._lessonDue);
  api.heard(s,reunion,reply);
  assert(reunion._lessonSaid&&!reunion._lessonDue);
  s.run.fcards=[{id:'retort'}];
  assert(!guest(s,a).rung._visit.lesson);
}
const s=state(),maid=guest(s,'Twill'),herald=guest(s,'Regis');
assert.equal(api.stake(maid.rung,100,500,false),5);
assert.equal(api.stake(maid.rung,100,500,true),10);
assert.equal(api.stake(maid.rung,100,3,true),3);
assert.equal(api.stake(herald.rung,100,500,true),200);
assert.equal(api.stake({},100,500,true),200);
assert.equal(maid.rung.dice.filter(d=>['iron','bone'].includes(d)).length,4);
assert.deepEqual(herald.rung.dice,['lucky','silver','amber','jade','starstone','obsidian']);
for(const flag of ['_isBoss','_practice','_fled'])settle(s,{...maid,[flag]:true},false);
assert(!s.regulars);
const rules=html.match(/var _SEAL_POOL=\[([^\]]+)/)[1].replaceAll("'","").split(',');
assert(!rules.includes('kindred'));
assert.match(api.tell({id:'kindred'}),/Gold, Ward, Snare, Fog and Snuff/);
for(const id of rules){
  const short=api.tell({id}),detail=api.tell({id},true,true);
  assert(short&&detail.startsWith(short)&&detail.length>short.length,id);
  assert(!/undefined|NaN|both hands|target a rival/i.test(detail));
}
assert.equal(api.tell({id:'first_strike',perRoll:7}).replace(/\s/g,' '),'Each roll costs you 7 gold.');
assert.match(api.tell({id:'first_strike'},true),/empty you roll for free/);
assert.match(api.tell({id:'last_call',minBank:650}),/650/);
// Only live invitations need a visual hint. Departed seats stay quiet.
{
  const render=Function(html.slice(html.indexOf('function _ptLetter('),html.indexOf('function _ptDrawText('))+
    'return _ptLetter')();
  const pat={_visit:{invite:{from:'Nix'}}};
  assert.equal(render({gone:true,pat}),'');
  assert.match(render({gone:false,pat}),/seat-letter/);
  assert.equal(render({gone:false,pat:{}}),'');
}
// Check every possible pattern of departures in the two scrolling rooms.
{
  const start=Function(html.slice(html.indexOf('function _ptRowStart('),html.indexOf('const _browseArrow='))+
    'return _ptRowStart')();
  for(const size of [5,6])for(let mask=0;mask<1<<size;mask++){
    const seats=Array.from({length:size},(_,i)=>({gone:!!(mask&(1<<i))}));
    const remaining=i=>seats.slice(i,i+3).filter(p=>!p.gone).length;
    const counts=seats.slice(2).map((_,i)=>remaining(i));
    for(let offset=0;offset<counts.length;offset++){
      const first=start(seats,offset);
      assert.equal(remaining(first),Math.max(...counts));
      if(!mask||mask===(1<<size)-1)assert.equal(first,offset);
    }
  }
}
// All introductions work in either direction, including already-seated friends.
const visits=new Set();
for(const a of pool){
  let s=state();
  const g=guest(s,a),room=pool.map(name=>guest(s,name).rung);
  s.run.night={roster:room,seatsPlayed:pool.map(name=>name===a)};
  api.finish(s,g,{seatIdx:pool.indexOf(a),win:pool.indexOf(a)%2===0},5);
  const b=api.destination(s);
  assert(pool.includes(b)&&b!==a);
  visits.add(b);
  assert.equal(room.filter(p=>p._visit.invite).length,1);
  const friend=room[pool.indexOf(b)];
  assert.equal(api.hint(friend),a+' sent you');
  assert(api.stake(friend,10,100,false)>0);
  const meet={rung:friend};
  assert(api.line(s,meet,'MATCH_START').includes(a));
  assert(api.line(s,meet,'PLAYER_IDLE').includes(a));
  settle(s,{rung:friend,_fled:true},false);
  assert.equal(api.destination(s),b);
  s=JSON.parse(JSON.stringify(s));
  s.run={tier:0};
  s.lastBarGuests=[b]; // An invitation outranks the ordinary break after the bar.
  const party=api.roster(s,pool,4,rng);
  assert(party.includes(b));
  api.seat(s,party);
  assert(!api.roster(s,pool,4,rng).includes(b));
  settle(s,guest(s,b),false);
  assert.equal(api.destination(s),a);
  s.run={tier:0};
  assert(api.roster(s,pool,4,rng).includes(a));
  const paid=guest(s,a);
  assert.equal(api.hint(paid.rung),'On the house');
  assert.equal(api.stake(paid.rung,10,100,true),0);
  assert(api.line(s,paid,'MATCH_START'));
  assert.equal(api.destination(s),a);
  api.sit(s,paid.rung);
  assert.equal(api.destination(s),null);
  assert.equal(api.stake(paid.rung,10,100,false),0);
  settle(s,paid,true,0);
  s.run={tier:0};
  assert(guest(s,a).rung._visit.friend);
  assert(guest(s,b).rung._visit.friend);
  assert(!guest(s,pool.find(n=>n!==a&&n!==b)).rung._visit.friend);
  assert(api.stake(guest(s,a).rung,10,100,false)>0);
  settle(s,guest(s,b),true);
  assert.equal(api.destination(s),null);
}
assert.equal(visits.size,pool.length);
const heard=new Set();
for(let i=0;i<39;i++){
 const g=guest(s,'Twill'),text=api.line(s,g,'PLAYER_IDLE');
 assert(text&&!heard.has(text));heard.add(text);
 assert.equal(api.line(s,g,'OPP_TURN_START'),text);
 api.heard(s,g,text);
 assert.equal(api.line(s,g,'OPP_TURN_START'),null);
}
for(let i=0;i<500;i++){
 const n=4+i%3,room=api.roster(s,pool,n,rng);
 assert.equal(new Set(room).size,n);
 api.seat(s,room);
 settle(s,guest(s,room[0]),rng()>.5);
}
console.log('30 distinct regulars, 90 poses, 30 introductions, 39 room beats, 500 rosters and rematch checks passed');
