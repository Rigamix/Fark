'use strict';
// Compare the offers actually available before each first boss attempt.
// Each purchase goes through the normal checkout in a fresh copy of the
// same run. The real campaign never sees the result of any of these trials.
const {X,run,match,stream}=require('./run-audit.cjs');
const [count='100',offset='761009',dest,policy='push']=process.argv.slice(2);
const order=['bone','vagabond','obsidian','iron','flint','silver','lead','amber','jade','starstone'];
const report={policy,starts:+count,seed:+offset,all:{},rooms:X.TIERS.map(t=>({name:t.boss.name,offers:{}}))};
function add(store,key,win,base,price,gain=0){
  const s=store[key]??={attempts:0,premium:0,turns:0,lost:0,base:0,won:0,gold:0};
  s.attempts++;s.premium+=price;s.gold+=gain;s.turns+=+(win&&!base);s.lost+=+(!win&&base);
  s.base+=+base;s.won+=+win;
}
const real=run(+count,policy,+offset,null,{
  shop(s,index,pol,key){
    const raw=JSON.stringify(s),room=report.rooms[index],tier=X.TIERS[index];
    function load(){
      const copy=JSON.parse(raw);X.set(copy,null);
      X.Math.random=stream(key+'/shop');
      X._shopOfferMats();
      return copy;
    }
    function play(data,plan=pol){return match(data,X._bossFor(tier,data.run),null,plan,key,{}).win}
    const base=play(load());
    const {run:r}=load();
    const slots=r.dice.map((m,i)=>i).sort((i,j)=>order.indexOf(r.dice[i])-order.indexOf(r.dice[j]));
    const record=(label,copy,control=base,plan=pol)=>{
      const cost=r.gold-copy.run.gold;
      if(!(cost>0)||copy.run.gold<0)throw Error(label+' price');
      const gold=copy.run.gold,result=play(copy,plan);
      add(room.offers,label,result,control,cost,copy.run.gold-gold);
      add(report.all,(index<3?'early ':'late ')+label,result,control,cost,copy.run.gold-gold);
    };
    const offers=X._shopOfferMats().slice();
    for(const mat of offers){
      const copy=load(),quote=X._shopQuote(mat);
      if(quote?.stamp&&r.gold>=quote.stamp){
        const slot=r.dice.findIndex((m,i)=>m===mat&&!r.dieEnch[i]);
        if(slot>=0){
          const fitted=load(),q=X._shopQuote(mat);
          if(!X._shopBuyDie(q,slot).ok)throw Error('stamp '+mat);
          record('stamp '+q.mark.t,fitted);
          X.set(copy,null);
        }
      }
      const i=slots[0];
      if(!quote||quote.price>r.gold||order.indexOf(mat)<=order.indexOf(r.dice[i]))continue;
      if(!X._shopBuyDie(quote,i).ok)throw Error('purchase '+mat);
      record((quote.mark?'marked ':'')+mat,copy);
    }
    for(const k of ['ward','quicksilver','snuff','snare','fog','tithe','break','trade']){
      const copy=load(),offer=X._enchantOffer(k,true);
      if(offer.reason)continue;
      const i=slots.find(i=>!r.dieEnch[i]&&offer.eligible[i]);
      if(i==null)continue;
      const f=offer.face;
      X._gbEnchantApply(k,i,f,null,true,offer.quote);
      if(copy.run.dieEnch[i]?.t!==k)throw Error(k);
      const directed=k==='snare'||k==='snuff'||k==='fog'||k==='trade';
      const extra=directed||k==='ward'?JSON.stringify(copy):null;
      record(k,copy);
      if(directed){
        // Keep the bought material constant. Compare both hands after the
        // same pre-match lane swap. Break ties by the leftmost rival.
        const control=load(),both=JSON.parse(extra);
        const dice=X._bossFor(tier,control.run).dice;
        const j=dice.reduce((l,m,a)=>order.indexOf(m)>order.indexOf(dice[l])?a:l,0);
        if(j>=both.run.dice.length)continue;
        for(const h of [control,both])for(const arr of [h.run.dieEnch,h.run.dice]){
          [arr[i],arr[j]]=[arr[j],arr[i]];
        }
        const bare=play(control);
        X.set(both,null);
        record('aimed '+k,both,bare);
      }else if(k==='ward'){
        const both=JSON.parse(extra);
        X.set(both,null);
        record('press ward',both,base,{...pol,trustWard:true});
      }
    }
  }
});
report.clears=real.nights.at(-1).clear;
if(dest)require('node:fs').writeFileSync(dest,JSON.stringify(report));
else console.log(report.all);
