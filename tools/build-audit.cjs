'use strict';
// Repeatable counterfactual tests. Holding preferences fixed is different from
// holding the resulting inventory fixed, so also test a single opening match.
const {X,run,start,stream,match,policies}=require('./run-audit.cjs');
const materials=Object.keys(X.FARK_STARTERS);
const pair=policies.pairPress, guard=policies.guardPress;
const repeatWing={...policies.push,enchants:['quicksilver'],repeatMarks:true,aimMarks:true};
const variants={
  wing:{...policies.push,enchants:['quicksilver']},
  repeatWing,
  repeatBreak:{...repeatWing,enchants:['break']},
  repeatSnuff:{...repeatWing,enchants:['snuff']},
  dryWing:{...repeatWing,house:'bone'},
  blindTrade:{...policies.push,enchants:['trade']},
  aimedTrade:{...policies.push,enchants:['trade'],planTrade:true},
  lanes:{...policies.push,enchants:['trade','quicksilver','snuff','ward','break'],aimMarks:true,planTrade:true},
  informedRestock:{...policies.pushRestock,preview:true},
  ...Object.fromEntries(materials.map(prefer=>['shop-'+prefer,{...policies.pressEnchants,prefer}])),
  ...Object.fromEntries(materials.map(starter=>['start-'+starter,{...policies.pressEnchants,starter}])),
  // Protect a single copy on both the prize and the shop screen. Keep buying and card priorities identical.
  ...Object.fromEntries(materials.map(starter=>['keep-'+starter,{...policies.pressEnchants,starter,retain:true}])),
  // Separate keeping a card from the cost of holding its original die.
  ...Object.fromEntries(materials.map(starter=>['card-'+starter,{...policies.pressEnchants,starter,keepCard:true}])),
  // Test loyalty without fixing the later offers or dealing free upgrades.
  // Keep a copy of the starter die. Protect its card in the ordinary draft.
  ...Object.fromEntries(materials.map(starter=>['bundle-'+starter,{...policies.pressEnchants,starter,retain:true,keepCard:true}])),
  ...Object.fromEntries(materials.map(starter=>['pivot-'+starter,{...policies.pivotMarks,starter}])),
  ...Object.fromEntries(materials.map(starter=>['mark-'+starter,{...policies.pressEnchants,starter,retain:true,stampStarter:true}])),
  'bet-obsidian':{...policies.pressEnchants,starter:'obsidian',retain:true,keepCard:true,bet:'selective'},
  'press-obsidian':{...policies.riskMarks,starter:'obsidian',retain:true,keepCard:true},
  'aim-obsidian':{...policies.pressEnchants,starter:'obsidian',retain:true,keepCard:true,aimMarks:true,stampStarter:true,planTrade:true},
  pairMarks:{...pair,markLimit:6},
  pairCards:{...pair,favorites:null},pairTrophies:{...pair,trophyList:[],trophies:false},
  pairPure:{...pair,mix:false},pairSeats:{...pair,scout:false},
  pairSilver:{...pair,mix:false,prefer:'silver'},guardAmber:{...guard,prefer:'amber'},
  pairHands:{...pair,markLimit:6,favorites:null},guardHands:{...guard,favorites:null},
  pairNoBloom:{...pair,favorites:['transmute','steady_hand']},
};
function opening(n,offset){
  const out={};
  for(let i=offset;i<n+offset;i++){
    const initial=start(i,'bone');
    X.Math.random=stream('trial/'+i);
    X._ensureNight();
    const room=initial.run.night,seat=room.roster.findIndex((_,j)=>j!==room.handicapSeat);
    for(const m of ['bone',...materials])for(const type of m==='bone'?['plain']:['die','card','both']){
      const row=out[type+'-'+m]??={win:0,points:0};
      const s=structuredClone(initial),r=s.run;
      if(type!=='plain')r.starter=m;
      if(type==='die'||type==='both')r.dice[m==='vagabond'?0:5]=m;
      if(type==='card'||type==='both')r.fcards=[{id:X.FARK_STARTERS[m].card,tier:1}];
      X.set(s,null);
      const g=match(s,r.night.roster[seat],null,{act:true,...policies.push},'trial/'+i+'/match',row);
      row.win+=+g.win;row.points+=g.pPts;
    }
  }
  return out;
}
function compare(name,n,offset){
  if(name==='opening')return opening(n,offset);
  if(variants[name])policies[name]=variants[name];
  return run(n,name,offset);
}
if(require.main===module){
  const [name,n='100',offset='0',file]=process.argv.slice(2);
  // A one-process price experiment. It never changes game assets or defaults.
  if(process.env.FARK_WING_PRICE!==undefined){
    const price=Number(process.env.FARK_WING_PRICE);
    if(!Number.isSafeInteger(price)||price<1)throw Error('Invalid Reroll price');
    X._enchDef('quicksilver').price=price;
  }
  const result=compare(name,+n,+offset);
  if(file)require('node:fs').writeFileSync(file,JSON.stringify(result));
  if(result.nights)console.log(name,n,result.nights.at(-1).clear||0);
  else console.table(Object.entries(result).map(([id,x])=>({id,wins:x.win,avg:Math.round(x.points/n),bust:Math.round(100*x.bust/x.turns)})));
}
module.exports={compare,opening};
