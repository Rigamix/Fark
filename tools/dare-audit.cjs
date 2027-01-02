'use strict';
// Run "node tools/dare-audit.cjs" for exact local odds. Optional arguments
// "460 821381 out.json pressEnchants" add 460 numbered-table starts.
// At each table's first boss attempt, test each hypothetical purse against
// the same hand, wallet and shop. Preserve equipped marks. Count upgrades
// using the run model's default die order, same-die stamps and new marks.
// This measures buying power, not acceptance, win rate or a gold/points ratio.
// expectedPct includes one silent match after an offer. "banking" counts
// qualifying positions where the bot would normally stop, "thousand" those
// where it risks at least 1,000. Neither is a count of actual acceptances.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { X, start, stream, run } = require('./run-audit.cjs');
const { compare } = require('./banking-audit.cjs');
const root = path.resolve(process.env.FARK_RULES_ROOT||path.join(__dirname,'..'));
const D = require(path.join(root,'assets/fark/dares.js'));

function risk() {
  // One more natural roll, then bank the best legal keep. A six-die
  // refresh, forced moves, marks, cards and bonus rerolls are out of scope.
  const examples = [
    ['bone'], ['bone','bone'], ['silver','starstone'], ['bone','bone','bone'],
    ['bone','bone','bone','bone'], Array(5).fill('bone')
  ];
  return examples.map(dice=>{
    const odds = compare(dice);
    // At the last table a round pays flat points on a successful roll.
    const bonus=dice.length<=3?D.points('round',1000,dice.length):null;
    return {
      dice:dice.join('+'), throws:odds.total, bust:odds.bust,
      swing500:Math.round(odds.gain(500)), swing1000:Math.round(odds.gain(1000)),
      swing2000:Math.round(odds.gain(2000)),bonus,
      finalSwing1000:bonus===null?null:Math.round(odds.gain(1000)+bonus*(1-odds.bust/odds.total))
    };
  });
}

function marks() {
  X.set(start(0,'bone'),{pool:[],oppDice:[],_enchArr:[],pCards:[],oCards:[]});
  // The icon rides one physical number. Count duplicate pips and weighted
  // draws. No gaze, held faces, counterfeits, card throws or post-roll theft.
  return X.DICE_STORE.flatMap(({mat}) => X._iconFaces(mat).map(face=>{
    const table=X._enchFaces(mat,{t:'snare',face});
    return {mat,face,repeat:table.filter(n=>n===face).length,throws:table.length};
  }));
}

// Enumerate the two additional throws at a crossing. Keep the best legal
// combination on the first. A cleared rack ends the dare at its first fare.
function crossing(n) {
  X.set(start(0,'bone'),{pool:[],oppDice:[],_enchArr:[],pCards:[],oCards:[]});
  const faces=X._rollTable('bone',{mat:'bone'}), dice=Array(n).fill('bone');
  const next=dice.map((_,i)=>i?compare(dice.slice(0,i)):null);
  let first=0,hot=0,second=0;
  function visit(values){
    if(values.length<n){
      for(const x of faces)visit([...values,x]);
      return;
    }
    const best=X.score.best(values,[],0,{},dice,dice.map(()=>null));
    if(!best.total)return;
    first++;
    const left=best.used.filter(v=>!v).length;
    if(!left)hot++;
    else second+=1-next[left].bust/next[left].total;
  }
  visit([]);
  const throws=faces.length**n;
  return {dice:n,throws,first,hot,secondPct:+(100*second/throws).toFixed(2)};
}

// Use live personality assignments, prices and legal keeps. Approximate
// the stake with the bot's actual bank quote after effects. A different
// keep, card timing or rescue can change eligibility. No offer alters play.
function reach() {
  const names={},tables={},total={},seen=new WeakMap(),previous=new WeakMap();
  const repeats={};
  const opens=new Set(['clean','race','duel']);
  const bump=(r,k,n=1)=>{r[k]=(r[k]||0)+n;};
  function eligible(state,risk,left,stopping,tolls=0){
    const {id,tier,groups}=state;
    const probability=D.chance(id);
    assert(probability>=0&&probability<=1,id+' probability');
    const top=D.price(id,tier,risk,left,tolls);
    // A scheduled dare that never becomes playable cannot use a cooldown.
    // Integrate over the independent deal rather than drawing new randomness.
    const shown=probability*(1-state.prior);
    previous.set(state.run,shown);
    if(id==='mark'){
      const bucket=risk<500?'<500':risk<1000?'500-999':'1000+';
      const r=repeats[bucket]??={opportunities:0,banking:0,expected:0,repeat:0,top:0};
      r.opportunities++;
      r.banking+=+stopping;
      r.expected+=shown;
      r.repeat+=state.prob;
      r.top+=top;
    }
    for(const r of groups){
      bump(r,'eligible');
      bump(r,'unspaced',probability);
      bump(r,'expected',shown);
      if(opens.has(id))bump(r,'opening');
      else{
        bump(r,'banking',+stopping);
        bump(r,'thousand',+(risk>=1000));
      }
      // Initial prize only. The return crossing can raise its prize later.
      if(top>0&&id!=='favour'&&tier<7){
        assert(Number.isInteger(top),id+' price');
        bump(r,'priced');
        bump(r,'top',top);
      }
    }
    state.done=true;
  }
  function qualifies(s,points,left){
    const {volley,mark,triple,spent}=s;
    switch(s.id){
      case 'mark':return mark;
      case 'forge':return triple&&points>=350;
      case 'ferry':return left>=2&&left<=3&&points>=500;
      case 'shot':return left===1&&points>=400;
      case 'refund':return s.tolls>0&&left<=3&&points>=500;
      case 'favour':return spent&&left<=2&&points>=500;
      case 'volley':return volley&&points>=300;
      case 'round':
      case 'purse':return left<=3&&points>=500;
      default:throw Error('No gate for '+s.id);
    }
  }
  const probe={
    observeMatch(g,r,who,tolls){
      const name=g._isBoss?who[0].toUpperCase()+who.slice(1):who;
      const id=D.assignment(name),tier=r.tier;
      const groups=[total,tables[tier+1]??={},names[id||'none']??={}];
      for(const row of groups)bump(row,'n');
      const prior=previous.get(r)||0;
      previous.set(r,0);
      if(!id||tier===7&&opens.has(id))return;
      const state={groups,id,tier,run:r,paidBefore:tolls,prior};
      seen.set(g,state);
      if(opens.has(id))eligible(state,0,0,false);
    },
    observeKeep(g,roll,visible,tolls,rowSize){
      const s=seen.get(g);
      if(!s||s.done)return;
      s.blocked=visible.length<2||visible.length!==rowSize||visible.some(x=>x._frozen||x._preserved)||
        g._wardArmed||g._bustImmuneTurn||g._famPeekVals?.length||
        g._rollLocked||s.id==='volley'&&roll!==2;
      if(s.blocked)return;
      // The bot ordinarily prefers scoring all live marks. Check other
      // legal keeps too, so Finnick can ask for a currently scoring mark.
      const choices=X._legalKeeps(visible,'p',0,g.pCards,visible);
      if(!choices.length||choices.some(k=>!k.left)){s.blocked=true;return;}
      if(choices[0].sel.some(x=>(g._oSleight>0&&x.lane===g._oSleight-1)||
          X._dieIsIcon(x)&&(x.ench.t==='break'||X._ruleActive('zero_hour','p')))){
        s.blocked=true;return;
      }
      s.left=choices[0].left;
      const free=visible.filter(d=>!d._frozen&&!d._preserved);
      if(s.id==='mark'){
        const d=free.find(x=>X._dieIsIcon(x)&&choices.some(k=>!k.sel.includes(x)));
        s.mark=!!d;
        if(d){
          const table=X._enchFaces(d.mat,d.ench);
          s.prob=table.filter(n=>n===d.ench.face).length/table.length;
        }
      }
      if(s.id==='forge')s.triple=free.some(d=>{
        const set=free.filter(x=>x.val===d.val&&!X._dieIsIcon(x));
        return set.length===3&&choices.some(k=>set.every(x=>k.sel.includes(x)))&&
          choices.some(k=>!k.sel.some(x=>set.includes(x)));
      });
      if(s.id==='volley')s.volley=choices.some(k=>free.filter(x=>!k.sel.includes(x)).length>=4);
      if(s.id==='favour')s.spent=g.pF.some(c=>!c.broken&&c.charges===0&&X.famDef(c.id)?.kind==='active'&&
          !X.famDef(c.id)?.epic&&X.famDef(c.id).fam!=='tavern'&&!['fools_gold_f','last_chance','trophy'].includes(c.id));
      if(s.id==='refund')s.tolls=tolls-s.paidBefore;
    },
    observeBank(g,points,left,stop){
      const s=seen.get(g);
      // The simulation only calls this hook for legal, optional decisions
      // before a winning bank or a final reply. Exclude a fresh six too.
      if(!s||s.done||s.blocked||!left||points<=0||!qualifies(s,points,s.left))return;
      eligible(s,points,s.left,stop,s.tolls);
    }
  };
  function summarize(stats) {
    return Object.entries(stats).map(([group,r])=>{
      const mid=(r.eligible||0)-(r.opening||0);
      return {group,matches:r.n,opportunities:r.eligible||0,
        withoutRestPct:+(100*(r.unspaced||0)/r.n).toFixed(2),
        expectedPct:+(100*(r.expected||0)/r.n).toFixed(2),
        optional:mid,banking:r.banking||0,thousand:r.thousand||0,
        meanTopGold:r.priced?Math.round(r.top/r.priced):null};
    });
  }
  function repeatSummary(){
    return Object.entries(repeats).map(([stake,r])=>({
      stake,opportunities:r.opportunities,banking:r.banking,
      offers:+r.expected.toFixed(1),repeatPct:+(100*r.repeat/r.opportunities).toFixed(1),
      meanGold:Math.round(r.top/r.opportunities)
    }));
  }
  return {probe,result:()=>({byId:summarize({...names,all:total}),byTable:summarize(tables),repeats:repeatSummary()})};
}

function sample(count,seed,policy='pressEnchants') {
  const observer=reach();
  const samples=X.TIERS.map(()=>[]);
  const amounts=[50,150,250,375,600];
  const order=['bone','vagabond','obsidian','iron','flint','silver','lead','amber','jade','starstone'];
  const campaign=run(count,policy,seed,null,{
    ...observer.probe,
    shop(source,index,pol,key){
      // Inspect a fresh copy. The campaign runner restores its original
      // random stream after this probe, so every amount sees the same shelf.
      const copy=JSON.parse(JSON.stringify(source)), r=copy.run;
      X.set(copy,null);
      X.Math.random=stream(key+'/shop');
      const mats=X._shopOfferMats().slice();
      const open=r.dice.map((m,i)=>i).filter(i=>!r.dieEnch[i]);
      const options=[];
      for(const m of mats){
        const quote=X._shopQuote(m);
        if(!quote?.stock)continue;
        if(open.some(i=>order.indexOf(r.dice[i])<order.indexOf(m)))options.push(quote.price);
        if(quote.stamp&&open.some(i=>r.dice[i]===m))options.push(quote.stamp);
      }
      // Inspect prices without letting the current wallet hide an eligible
      // inscription. No quote is bought and no equipped mark is overwritten.
      const gold=r.gold;
      r.gold=100000;
      for(const k of ['tithe','ward','snare','break','trade','snuff','fog','quicksilver']){
        const offer=X._enchantOffer(k,true);
        if(offer.quote&&open.some(i=>offer.eligible[i]))options.push(offer.quote.price);
      }
      samples[index].push({gold,available:!!open.length,above:options.filter(price=>price>gold)});
    }
  });
  // plusX counts positions where X additional gold could buy a previously
  // unaffordable upgrade. premiumX restricts those items to prices >=300g.
  const rows=samples.map((positions,i)=>{
    const gold=positions.map(p=>p.gold).sort((a,b)=>a-b);
    const opened=(g,min)=>positions.filter(p=>p.above.some(price=>price>=min&&price<=p.gold+g)).length;
    const i0=Math.floor(gold.length/2);
    return {
      table:i+1,positions:positions.length,full:positions.filter(p=>!p.available).length,
      medianGold:gold.length?(gold[i0]+gold[Math.floor((gold.length-1)/2)])/2:null,
      ...Object.fromEntries(amounts.map(g=>['plus'+g,opened(g,0)])),
      ...Object.fromEntries(amounts.map(g=>['premium'+g,opened(g,300)]))
    };
  });
  return {policy,count,seed,clears:campaign.nights.at(-1).clear||0,shops:rows,...observer.result()};
}

if(require.main===module){
  const [n='0',seed='821381',output,policy]=process.argv.slice(2);
  const data={risk:risk(),marks:marks(),crossings:[2,3].map(crossing)};
  assert.equal(data.risk[0].swing1000,-642);
  assert.equal(data.risk[1].swing1000,-394);
  assert.deepEqual(data.crossings.map(c=>[c.first,c.hot]),[[20,4],[156,12]]);
  if(+n>0)data.sample=sample(+n,+seed,policy);
  if(output)fs.writeFileSync(output,JSON.stringify(data,null,2));
  else for(const rows of [data.risk,data.marks,data.crossings,data.sample?.byId,data.sample?.byTable,data.sample?.repeats,data.sample?.shops])if(rows)console.table(rows);
}
module.exports={risk,marks,crossing,sample};
