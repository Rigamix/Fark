'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const X=require('../tools/run-rules.cjs')();
const html=fs.readFileSync('fark_proto.html','utf8');
function slice(a,b){
  const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i);return html.slice(i,j);
}
const make=new Function('S','G','RUNGS','TIERS','_bossKey','FarkRegulars',`
function save(){}
function _checkRenownPerks(){}
function _tableRival(){return G.rung.name}
function _isTrophy(id){return !!id}
function toTitleCase(s){return s}
`+slice('const FEAT_ART=','function getPouchCapacity')+
  slice('const FEAT_BEST=','function _getCurrentTier(')+
  slice('var _BOSS_BADGE_ART=', 'function _curseEye(')+
  slice('const BOSS_RELICS=','function _buildShelf(')+
  'return {feats:FEATS,check:evaluateFeats,read:()=>_shelfItems(S)}');
const state={run:{dice:Array(6).fill('bone'),coins:3,tier:0,tells:[],bossesBeaten:[],night:{results:['won']}}};
const g={rung:X.RUNGS[0],_featMaxBank:2800,_practice:true};
const app=make(state,g,X.RUNGS,X.TIERS,X._bossKey,X.FarkRegulars);
assert.deepEqual(app.check(),[]);assert.equal(app.read().next.id,'high_roller');
state.run.coins=1;assert.equal(app.read().next.id,'last_man_sitting');
g._practice=false;g._isBoss=true;state.run.dice[1]='silver';
app.check();const paid=state.renown;
assert(state.featsDone.last_man_sitting);assert(!state.featsDone.bare_hands);
assert.equal(state.featStories.high_roller.best,2800);
g._featMaxBank=3700;g.rung=X.RUNGS[1];
state.featsFresh={};
assert.deepEqual(app.check(),[]);assert.equal(state.renown,paid);
assert.deepEqual(state.featsFresh,{});
assert.equal(state.featStories.high_roller.best,3700);
assert.equal(state.featStories.high_roller.rival,g.rung.name);
g._featMaxBank=2600;g._featTrophy=1;g._featHotDiceCount=2;g._featSticky=150;
state.run.dice[1]='bone';app.check();
assert.equal(state.featStories.high_roller.best,3700);
for(const id of ['bare_hands','his_own_medicine','own_reckoning','sticky_fingers'])assert(state.featsDone[id]);
state.npcLedger={[X.RUNGS[0].key]:{w:2,l:1,bestBank:3600}};
state.run.tells=[X.RUNGS[0].tell.id];assert.equal(app.read().badges.length,1);
state.run.tells=[];assert.equal(app.read().badges.length,1);
state.featsDone=Object.fromEntries(app.feats.map(f=>[f.id,1]));
const {charms}=app.read();assert.equal(charms.length,app.feats.length);
for(const item of charms)assert(fs.existsSync(decodeURIComponent(item.src)),item.src);
const r=X.FarkRescues;
const bet=()=>({id:'double_or_nothing',charges:0,state:{armed:true}});
const game={pF:[bet()],oF:[bet()]};
assert(r.expireBet(game,'p'));assert.equal(game.pF[0].charges,0);assert(!game.pF[0].state.armed);
assert(!r.expireBet(game,'p'));assert(game.oF[0].state.armed);
assert(r.expireBet(game,'o'));assert(!game.oF[0].state.armed);
console.log('Shelf, records, prize art and both bets passed',charms.length);
