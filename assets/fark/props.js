// Table dimensions below are expressed in hundredths of the table WIDTH.
// Convert to CSS percentages only at the exit. Never displace one half of a pair.
const FarkProps=(()=>{
  'use strict';
  const widths={bowl_full:29,cheese:30,olives:26,loaf:24,bread:21,spoon:13,knife:5.7,
    bottle01:11.8,bottle02:11.8,jug:19,mug01:14,mug_empty:15,pouch:14,pouch02:17,pouch03:13.5,
    bag:25,package:21,coins:8,singleCoin_02:3.6,key:7.9,towel:19,towel01:18,candle:17};
  const signatures={grog:['jug','mug01','bread','knife','coins'],
    mabel:['bowl_full','spoon','towel01','pouch','coins'],
    finnick:['loaf','knife','mug_empty','pouch03','coins'],
    corvus:['package','key','pouch02','coins','singleCoin_02'],
    brutus:['bread','knife','jug','mug_empty','key'],
    aldric:['bottle02','mug01','cheese','knife','key'],
    whisper:['bottle01','mug_empty','pouch03','singleCoin_02','candle'],
    ambrose:['candle','olives','pouch','coins','key']};
  const groupOf=n=>/^(jug|bottle|mug)/.test(n)?'drink':/^(coins|pouch|singleCoin)/.test(n)?'purse':
    /^(knife|spoon|bread|cheese|loaf|bowl|olives)/.test(n)?'meal':n;
  function layout(templates,aspect,seed,id,boss,ratio,pin,hands={}){
    function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
    const pick=items=>items[Math.floor(rand()*items.length)];
    const fixed=pin&&templates.find(t=>t.name===pin);
    if(fixed)return {id:fixed.name,placed:fixed.props.map(q=>({rot:0,...q}))};
    const patrons=templates.filter(t=>t.patronSet);
    const fallback=pick(patrons);
    const tpl=patrons.find(t=>t.name===id)||fallback;
    const signature=signatures[boss];
    if(!signature&&!tpl)return {id:null,placed:[]};
    const names=signature||tpl.props.map(q=>q.n);
    const groups={};
    for(const n of names)(groups[groupOf(n)]??=[]).push(n);
    const H=100/ratio,placed=[];
    const scale=Math.min(1,H/185)*(hands.far>=24?.88:1);
    const zones=[{near:false,min:H*.151,max:H*.337,gap:Math.min(38,Math.max(8,hands.far??16))},
      {near:true,min:H*.62,max:H*.786,gap:Math.min(39,Math.max(12,hands.near??23))}];
    const keys=Object.keys(groups);
    const priority=k=>({drink:50,meal:45,purse:42}[k]||widths[k]||15);
    keys.sort((a,b)=>priority(b)-priority(a));
    const mirror=rand()<.5?-1:1;
    function prop(n,x,y,rot,cluster){
      const [W,L]=aspect[n]||[1,1],r=rot*Math.PI/180;
      const w=scale*(widths[n]||16)*(.77+.49*y/H),h=w*L/W;
      const rx=(Math.abs(w*Math.cos(r))+Math.abs(h*Math.sin(r)))/2,
            ry=(Math.abs(w*Math.sin(r))+Math.abs(h*Math.cos(r)))/2;
      return {n,x:x-w/2,y:(y-h/2)/H*100,w,rot,cluster,x0:x-rx,x1:x+rx,y0:y-ry,y1:y+ry,depth:y+ry};
    }
    function hits(a,b){
      return a.x0<b.x1+1.3&&a.x1+1.3>b.x0&&a.y0<b.y1+1.3&&a.y1+1.3>b.y0;
    }
    for(const k of keys){
      const order=groups[k].sort((a,b)=>(widths[b]||0)-(widths[a]||0));
      if(k==='drink')order.sort((a,b)=>Number(a.startsWith('mug'))-Number(b.startsWith('mug')));
      const main=order[0],prefNear=k==='purse'||(k!=='drink'&&rand()<.33);
      const side=mirror*(rand()>.45?1:-1);
      let best=null,high=-Infinity;
      for(let i=0;i<184;i++){
        const zone=zones[i%2],dir=i%4<2?side:-side;
        const ry=rand(),rx=rand();
        // Flatware can sit just below the cards if there is wood to spare.
        const y=zone.min+ry*(zone.max-zone.min),x=50-dir*(zone.gap+rx*(54-zone.gap));
        const items=[prop(main,x,y,Math.round((rand()-.5)*(k==='drink'?9:25)),k)];
        const anchor=items[0];
        for(const n of order.slice(1)){
          const next=prop(n,0,y,Math.round((rand()-.5)*32),k);
          const right=(rand()<.76?dir:-dir)===1;
          const stack=i%5===0||zone.gap>=24&&i%3===0;
          const cx=stack?x+dir*(rand()*9-2):right?anchor.x1+next.x1+1.7+rand()*2:anchor.x0-next.x1-1.7-rand()*2;
          const cy=stack?(y<(zone.min+zone.max)/2?anchor.y1+next.y1-y+1.8:anchor.y0-next.y1+y-1.8):y+(rand()-.32)*(zone.max-zone.min)*.64;
          items.push(prop(n,cx,cy,next.rot,k));
        }
        if(items.some((p,j)=>p.y0<zone.min||p.y1>zone.max||
          (zone.near&&p.x1>36&&p.x0<64&&p.y0<H*.676)||
          p.x0<-.41*p.w||p.x1>100+.41*p.w||
          (p.x1>50-zone.gap&&p.x0<50+zone.gap&&!(zone.near===false&&p.y0>27+H*.12&&p.x0>=0&&p.x1<=100))||
          placed.some(q=>hits(p,q))||items.slice(0,j).some(q=>hits(p,q))))continue;
        const score=rand()*2+(zone.near===prefNear?1.3:0)+(dir===side?.6:0)
          +(placed.some(q=>(q.depth>H*.5)===zone.near)?0:1.85)
          +(anchor.x0<0||anchor.x1>100?-.26:0);
        if(score>high){high=score;best=items;}
      }
      if(best)placed.push(...best);
    }
    placed.sort((a,b)=>a.depth-b.depth);
    return {id:signature?'boss_'+boss:tpl.name,placed};
  }
  return Object.freeze({layout,signatures});
})();
if(typeof module!=='undefined')module.exports=FarkProps;
