'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const base=path.join(__dirname,'..');
const D=require('../assets/fark/dares.js');
const ids=['round','forge','mark','ferry','purse','shot','refund','favour','volley','duel','race','clean'];
const names=['Grog','Dunstan','Finnick','Mudge','Nell','Thorne','Corvus','Whisper','Brutus','Ferrand','Regis','Mabel'];
for(const [i,id] of ids.entries()){
  assert.equal(D.assignment(names[i]),id);
  assert.equal(D.chance(id),i<9 ? .5 : .25);
  for(const tier of [0,1,2,3,4,5,6]){
    let paid=0;
    for(const risk of [500,750,1000,1500,2500,4000]){
      const amount=D.price(id,tier,risk,2,10);
      assert(Number.isInteger(amount)&&amount>=paid);
      assert.equal(amount%25,0);
      paid=amount;
      const d={id,who:names[i],unit:id==='favour'?'charge':'gold',amount,first:amount/3,low:25,goal:1000,
        rune:'Gold',count:2,face:1,cardName:'Steady Hand',stage:'offer'};
      const line=D.line(d);
      assert(!/undefined|NaN|null/.test(line),line);
      if(id==='favour')assert(line.includes(d.cardName));
      else assert(line.includes((id==='ferry'?d.first:amount).toLocaleString('en-US')),line);
    }
  }
}
assert.equal(D.assignment('Aldric'),null);
assert.equal(D.assignment('Stranger'),null);
assert.equal(new Set(Object.values(D.sleeves)).size,32);
for(const [who,src] of Object.entries(D.sleeves)){
  assert(ids.includes(D.assignment(who)),who);
  const data=fs.readFileSync(path.join(base,src));
  assert.equal(data.toString('ascii',8,12),'WEBP');
}
assert.equal(D.price('round',0,1000,2),150);
assert.equal(D.price('round',6,1000,2),375);
assert.equal(D.price('round',6,1000,1),575);
for(let tier=0;tier<7;tier++)for(const risk of [400,500,1000,1500,2500]){
  assert.equal(D.price('shot',tier,risk,1),D.price('round',tier,risk,1)*2);
  assert.equal(D.points('shot',risk,1),D.points('round',risk,1)*2);
}
assert.equal(D.price('mark',2,100,4),450);
assert.equal(D.price('mark',2,1000,3),500);
assert.equal(D.price('mark',2,8000,3),650);
assert.equal(D.price('refund',3,500,2,125),375);
assert.equal(D.price('ferry',3,1000,3),375);
assert.equal(D.points('round',1000,1),800);
assert.equal(D.points('round',1000,2),600);
assert.equal(D.points('round',1000,3),300);

// The runtime below uses the real seed functions but no page or storage.
// Actual deals, die selection, movement and browser saves are tested in
// tools/dare-smoke.cjs with the real interface.
const html=fs.readFileSync(path.join(base,'fark_proto.html'),'utf8');
const rng=html.slice(html.indexOf('function _seedText('),html.indexOf('function _copyMatchRandom('));
const offers=[],results=[],holds=[];
const ctx={S:{run:{}},window:{},document:{getElementById:()=>null},Ferrand:{active:false},
  FarkRegulars:{identity:g=>g.rung.name},_bossKey:r=>r.name.toLowerCase(),
  FarkDareMotion:{cleanup(){},warm(){},preview:v=>ctx.light=v,show:v=>offers.push(v),hold:v=>holds.push(v),resolve:(k,v)=>results.push({k,v})},
  _mendGate:()=>({}),_drillCap:()=>({}),_activeTurn:()=>({}),_legalKeeps:()=>ctx.choices,
  _ruleActive:id=>id===ctx.rule,
  _applyCommitBonuses:(_,value)=>value,effectiveCards:()=>[],_bankInput:(_,n)=>({base:n}),_splitIcons:x=>x,
  FarkBank:{quote:(_,input)=>ctx.quote||{bankTotal:input.base}},_bankAPI:()=>({}),
  _iconLive:x=>x.ench?.face===x.val&&!x.spent,_enchDef:()=>({name:'Gold'}),
  famDef:id=>({kind:'active',name:id,epic:id==='royal_heist'}),famRenderRow(){}};
ctx._dieIsIcon=ctx._iconLive;
vm.createContext(ctx);
vm.runInContext(rng+fs.readFileSync(path.join(base,'assets/fark/dares.js'),'utf8'),ctx);
const game=ctx.window.FarkDares;
const row=(...values)=>values.map((val,lane)=>({val,lane}));
function match(id,opts={}){
  const who=names[ids.indexOf(id)];
  const g={pool:row(1,1,1,2,3,4),kept:[],pF:[],rung:{name:who},_random:ctx._newMatchRandom(123),
    _dare:{id,who,stage:'waiting',seed:345},turnRollCount:2,...opts};
  ctx.S.run={tier:3,gold:250};
  ctx.choices=[{sel:g.pool.slice(0,3),pts:1000,left:3}];
  ctx.quote=null;
  return g;
}
const fresh=match('round');
const rnd=structuredClone(fresh._random);
assert.equal(game.patron({...fresh,_dare:null}),'Grog');
assert.equal(game.patron({...fresh,_isBoss:true,rung:{name:'FINNICK'}}),'Finnick');
assert.equal(game.patron({...fresh,_isBoss:true,rung:{name:'ALDRIC'}}),null);
for(const extra of [{_practice:true},{_isGauntlet:true},{rung:{name:'Grog',_bar:true}}]){
  assert.equal(game.patron({...fresh,...extra}),null);
  assert.equal(game.plan({...fresh,...extra}),null);
}
ctx.Ferrand.active=true;
assert.equal(game.plan(fresh),null);
ctx.Ferrand.active=false;
for(let i=0;i<20;i++)assert.deepEqual(game.plan(fresh),game.plan(fresh));
assert.deepEqual(structuredClone(fresh._random),rnd,'deal changed a match stream');
game.deal(fresh,{});
assert.equal(fresh._dare,null,'older saves get no new invitation');
const duel=match('duel');
game.start(duel);
assert(ctx.S.run._dareRest);
game.bank(duel,'p',1200);
game.endTurn(duel);
game.bank(duel,'p',9999);
assert.equal(duel._dare.pBank,1200,'extra turn replaced first bank');
game.bank(duel,'o',1200);
assert.equal(duel._dare.outcome,'tie');
game.bank(duel,'o',250);
assert.equal(ctx.S.run.gold,250);
game.deal(duel,null);
assert.equal(duel._dare,null,'breather');
assert(!ctx.S.run._dareRest);
const race=match('race');
game.start(race);
assert.equal(race._dare.goal,1500);
game.bank(race,'p',1499);
assert.equal(holds.at(-1).id,'race');
race.pTurns=1;
const heard=offers.length;
game.restore(race);
assert.equal(offers.length,heard,'race repeated the greeting after the first turn');
game.bank(race,'o',1500);
game.bank(race,'p',2000);
assert.equal(race._dare.outcome,'lost');
assert.equal(ctx.S.run.gold,250);
const clean=match('clean');
game.start(clean);game.played(clean);game.bank(clean,'p',3000);
assert.equal(clean._dare.outcome,'pass');
assert.equal(ctx.S.run.gold,250);
for(const quote of [{held:true},{wouldWin:true},{refused:true},{blocked:true}]){
  const g=match('round');ctx.quote=quote;game.landed(g,g.pool);
  assert.equal(g._dare.stage,'waiting');
  assert(!ctx.S.run._dareRest);
}
for(const field of ['_wardArmed','_bustImmuneTurn','_rollLocked','_famPeekVals']){
  const g=match('round',{[field]:[1]});game.landed(g,g.pool);
  assert.equal(g._dare.stage,'waiting');
}
const hot=match('round');ctx.choices.push({sel:hot.pool,pts:600,left:0});
game.landed(hot,hot.pool);
assert.equal(hot._dare.stage,'waiting');
const hidden=match('shot');
hidden.pool[5]._fogged=true;
ctx.choices=[{sel:hidden.pool.slice(0,4),pts:1100,left:1}];
game.landed(hidden,hidden.pool.slice(0,5));
assert.equal(hidden._dare.stage,'waiting');
const stop=match('round');
stop.pool[0].ench={face:1,t:'tithe'};
ctx.rule='zero_hour';game.landed(stop,stop.pool);ctx.rule=null;
assert.equal(stop._dare.stage,'waiting');
const blind=match('purse');
blind._dare.seed=24;game.landed(blind,blind.pool);
assert.equal(blind._dare.count,3);
assert(offers.at(-1).copy.includes('25 or 375 gold'));
game.press(blind,blind.pool.slice(0,3));game.landed(blind,row(1,4,6));game.landed(blind,row(1,4,6));
assert.equal(ctx.S.run.gold,275,'blind purse paid twice or changed on retry');
const wrong=match('round');
game.landed(wrong,wrong.pool);
for(const [n,legal,expected] of [[0,false,null],[1,true,false],[3,true,true],[3,false,false]]){
  game.preview(wrong,wrong.pool.slice(0,n),legal);
  assert.equal(ctx.light,expected);assert.equal(wrong._dare.stage,'offer');
}
game.press(wrong,[wrong.pool[1]]);game.landed(wrong,row(1,1,1,1,1));
assert.equal(wrong._dare.outcome,'pass');
assert.equal(ctx.S.run.gold,250);
const ferry=match('ferry');
game.landed(ferry,ferry.pool);game.press(ferry,ferry.pool.slice(0,3));
ferry.kept=[{pts:1000}];ferry.pool=row(5,5,6);
ctx.choices=[{sel:ferry.pool.slice(0,2),pts:100,left:1}];
game.landed(ferry,ferry.pool);
assert.equal(ferry._dare.stage,'return');
assert.equal(ferry._dare.amount,ferry._dare.first*4);
assert.equal(ctx.S.run.gold,250);
game.press(ferry,ferry.pool.slice(0,2));game.miss(ferry);
game.landed(ferry,row(1));
assert.equal(ferry._dare.outcome,'lost','a rescue rewarded a failed throw');
assert.equal(ctx.S.run.gold,250);
for(const mode of ['same','other','spent','wrong','pressed','stolen']){
  const g=match('mark');
  const die=g.pool[0];die.ench={face:1,t:'tithe'};
  ctx.choices.push({sel:[g.pool[2]],pts:100,left:5});
  game.landed(g,g.pool);
  assert.equal(g._dare.lane,0);
  assert.equal(g._dare.rune,'Gold');
  assert(offers.at(-1).copy.includes('on that die'));
  game.press(g,mode==='pressed'?[die]:[g.pool[2]]);
  // The original die moves, and another identical one takes its lane.
  const other={val:1,lane:0,ench:{face:1,t:'tithe'}};
  die.lane=4;g.pool=[other,die];
  if(mode==='other')die.val=5;
  if(mode==='spent')die.spent=true;
  if(mode==='wrong')die.ench.t='ward';
  game.beforePalm(g);
  if(mode==='stolen')g.pool.pop();
  game.landed(g,g.pool);
  const win=mode==='same'||mode==='stolen';
  assert.equal(g._dare.outcome,win?'won':mode==='pressed'?'pass':'lost',mode);
  assert.equal(ctx.S.run.gold,win?875:250,mode);
}
const last=match('round');ctx.S.run.tier=7;
game.landed(last,last.pool);game.press(last,last.pool.slice(0,3));game.landed(last,row(5,3,2));
assert.equal(ctx.S.run.gold,250);assert.equal(last._dareBonus,300);
game.endTurn(last);assert.equal(last._dareBonus,0);
assert.equal(offers.length>0&&results.length>0&&holds.length>0,true);
console.log('Patron dares, wager ownership, payouts and invitation spacing passed.');
