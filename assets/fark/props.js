// Table dimensions below are expressed in hundredths of the table WIDTH.
// Convert to CSS percentages only at the exit. Never displace one half of a pair.
const FarkProps=(()=>{
  'use strict';
  // Painted extents at mid-table. A cup is the reference. Compare
  // cutlery by length, and include the spill on the open coin bag.
  const widths={bowl_full:30,cheese:31,olives:25,loaf:27,bread:26,spoon:21,knife:11.4,
    bottle01:13.8,bottle02:13.6,jug:22,mug01:16.5,mug_empty:16.6,pouch:17.8,pouch02:20.2,pouch03:17,
    bag:29,package:25,coins:9.8,singleCoin_02:5.1,key:9.2,towel:21,towel01:19,towel02:19,
    candle:18,fork:9.8,grapes:19,plateWood:29,plateMetal:28,cork:4};
  // Foreground / opposite place setting. Pick a whole arrangement,
  // then try its smaller alternatives in order if the hand is wide.
  const settings={
    patron_supper:[['pouch03','bowl_full'],['mug01','bowl_full'],['pouch03','bottle02']],
    patron_wine:[['pouch02','bottle01'],['cheese','bottle01'],['pouch02','cheese']],
    patron_traveller:[['bag','jug'],['loaf','jug'],['package','loaf']],
    patron_bread_and_ale:[['pouch','bread'],['bread','jug'],['towel01','jug']],
    patron_late_cup:[['towel','olives'],['olives','mug01'],['mug01','olives']],
    patron_merchant:[['pouch02','package'],['package','bottle02'],['pouch02','bottle02']]
  };
  // Regulars make room for a familiar object on your side of the table.
  const favours={
    Twill:'towel02',Dunstan:'knife',Tam:'loaf',Tuck:'bread',Nell:'spoon',Squib:'fork',
    Nebb:'package',Eira:'package',Osgood:'towel',Rilla:'grapes',Poll:'mug01',Peck:'mug_empty',
    Corbin:'key',Regis:'mug01',Thorne:'knife',Pell:'loaf',Mudge:'mug_empty',Sparr:'package',
    Odo:'towel01',Sil:'mug01',Rask:'mug_empty',Nix:'bread',Golgoth:'fork',Ollis:'plateMetal',
    Vess:'towel02',Remny:'pouch02',Ferrand:'knife',Fenn:'mug01',Krox:'bag',Roan:'mug01'
  };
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
    const H=100/ratio,placed=[],boxes=hands.boxes||[];
    const gift=signature?null:favours[hands.regular];
    const names=signature||tpl.props.map(q=>q.n);
    const scene=signature?[signature[2],signature[0]]:pick(settings[tpl.name]||[[null,null]]);
    // Boss scenes use their own first full group at the far edge.
    if(signature)scene[0]=signature.find(n=>groupOf(n)==='purse'&&n.startsWith('pouch'))||
      signature.find(n=>groupOf(n)!==groupOf(scene[1])&&!/^(key|coins|spoon|fork|knife)$/.test(n));
    // One small still life at either end. No independent scatter of filler items.
    const fit=!hands.boxes;
    const far=fit?Math.max(16,hands.far||0)+4:15,near=fit?Math.max(19,hands.near||0)+4:18;
    const zones=[
      {min:H*.17,max:H*.322,gap:far},
      {min:H*.641,max:H*.796,gap:near}
    ];
    const mirror=rand()<.5?-1:1;
    // Preserve relative sizes across the entire table, including short
    // screens. Never shrink just one piece to squeeze it into a gap.
    const size=Math.min(1,H/184);
    function prop(n,x,y,rot,cluster){
      const [W,L]=aspect[n]||[1,1],r=rot*Math.PI/180;
      const scale=.61+.82*y/H;
      const w=size*widths[n]*scale,h=w*L/W;
      const rx=(Math.abs(w*Math.cos(r))+Math.abs(h*Math.sin(r)))/2,
            ry=(Math.abs(w*Math.sin(r))+Math.abs(h*Math.cos(r)))/2;
      return {n,x:x-w/2,y:(y-h/2)/H*100,w,rot,cluster,x0:x-rx,x1:x+rx,y0:y-ry,y1:y+ry,depth:y+ry};
    }
    function fits(p,z,side){
      // Keep complete silhouettes for vessels and purses. Reject the
      // complete arrangement, never slide one member across the table.
      const lip=p.n.startsWith('pouch')?.12:/^(mug|jug|bottle)/.test(p.n)?.085:
        /^(knife|fork|spoon|key|coins|singleCoin)/.test(p.n)?.025:.24;
      return p.y0>=z.min&&p.y1<=z.max&&p.x0>=-lip*p.w&&p.x1<=100+lip*p.w&&
        (side===1?p.x1<50-z.gap:p.x0>50+z.gap)&&
        !boxes.some(([x,y,r,b])=>p.x0<r&&p.x1>x&&p.y0<b&&p.y1>y);
    }
    function plan(n){
      if(/^(bottle|jug)/.test(n))return [n,names.find(k=>/^mug/.test(k))||'mug01'];
      if(n.startsWith('pouch'))return [n,names.includes('singleCoin_02')?'singleCoin_02':'coins'];
      if(n==='fork'||n==='knife')return ['bread',n];
      if(n==='spoon')return ['mug01',n];
      if(n==='plateMetal')return [n,'fork'];
      if(n==='bowl_full')return [n,'spoon'];
      if(/^(loaf|cheese|bread)/.test(n))return [n,'knife'];
      if(n==='package'||n==='bag')return [n,'key'];
      if(n==='grapes'||n==='olives')return [n,'mug_empty'];
      if(n.startsWith('towel'))return [n,'mug01'];
      return [n];
    }
    function arrange(pair,end,preferred){
      const z=zones[end],cluster=groupOf(pair[0]);
      const spill=cluster==='purse';
      let best=null,high=-Infinity;
      for(let i=0;i<44;i++){
        const side=i%4?preferred:-preferred;
        // Rest the dominant object by the rim. Cups and cutlery go inboard.
        const tilt=side*(rand()-.5)*(spill?10:/^(jug|bottle|mug)/.test(pair[0])?9:23);
        // Choose a feasible centre from the rotated footprint. Sampling
        // first and rejecting made tall pieces almost disappear.
        const mid=(z.min+z.max)*.5;
        const edge=prop(pair[0],0,mid,tilt,cluster);
        const slack=z.max-z.min-(edge.y1-edge.y0);
        if(slack<0)continue;
        const y=mid+(rand()-(spill?.66:.5))*slack*.92;
        const crop=spill?.12:/^(jug|bottle|mug)/.test(pair[0])?.082:.225;
        const inset=edge.x1-edge.w*crop+rand()*(pair[1]?edge.w*crop+2:edge.w*crop+4);
        const x=(side===1?0:100)+side*inset;
        const a=prop(pair[0],x,y,tilt,cluster);
        if(!fits(a,z,side))continue;
        const set=[a];
        if(pair[1]){
          // One loose coin fits alongside a full pouch where a pile cannot.
          const n=spill&&i%3===0?'singleCoin_02':pair[1];
          const rot=side*(/^(knife|fork)/.test(n)?2+rand()*7:n==='spoon'?48+rand()*18:(rand()-.5)*18);
          // Put the cup by the foot of the jug, and line up the handles
          // of cutlery rather than floating a tiny knife by the bread.
          const cy=spill?y+a.w*(.17+rand()*.24):/^mug/.test(n)?
            a.y1-prop(n,0,y,rot,cluster).y1-.35-rand()*.55:y+(rand()-.5)*.19*(z.max-z.min);
          const b=prop(n,0,cy,rot,cluster);
          let cx=(side===1?a.x1:a.x0)+side*(b.x1+(spill?.35:.65)+rand()*.85);
          // A handful of coins can sit at the mouth instead of beside
          // the drawstring. Turn the illustrated opening toward the spill.
          if(spill&&a.n==='pouch02'&&side===1)a.fx=-1;
          if(spill&&b.y0>a.y1+.4)cx-=side*a.w*.23;
          const piece=prop(n,cx,cy,rot,cluster);
          if(!fits(piece,z,side))continue;
          set.push(piece);
        }
        const score=rand()+(side===preferred ? 1.18:0)+(a.x0>0&&a.x1<100 ? .32:0);
        if(score>high){high=score;best=set;}
      }
      return best;
    }
    const groups=[];
    for(const n of names){
      if(!widths[n]||/^(coins|singleCoin|knife|spoon|fork)/.test(n))continue;
      if(groups.some(pair=>pair.includes(n)))continue;
      groups.push(plan(n));
    }
    for(const end of [1,0]){
      const anchor=scene[end?0:1];
      const choices=end&&gift?[plan(gift)]:[...(anchor?[plan(anchor)]:[]),...groups]
        .filter((pair,i,all)=>all.findIndex(p=>p[0]===pair[0])===i)
        .filter(p=>!p.some(n=>placed.some(q=>q.n===n))&&
          !placed.some(q=>q.cluster===groupOf(p[0]))&&
          !(p[0]==='key'||(!end&&groupOf(p[0])==='purse')));
      const side=end?mirror:placed.length?(placed[0].x0<50?-1:1):-mirror;
      let set;
      for(const pair of choices){
        set=arrange(pair,end,side);
        // Keep the intended food or parcel when only its companion
        // fails. A bottle and a purse always need their companions.
        if(!set&&!(end&&gift)&&pair[0]===anchor&&!/^(bottle|jug|pouch)/.test(anchor))set=arrange([anchor],end,side);
        if(set)break;
      }
      // An edge may only fit a single place setting. Keep the plate, cup
      // or folded linen. A personal gift can have a place of its own.
      if(!set&&end&&gift&&/^(spoon|fork|knife)$/.test(gift)){
        // A single place setting may also fit lengthwise down the table.
        set=arrange([gift],end,side);
      }
      if(!set){
        const singles=[...new Set(choices.flat().filter(n=>!/^(bottle|jug|pouch|coins|singleCoin|knife|fork|spoon)/.test(n)))];
        if(end&&gift&&singles.includes(gift))singles.unshift(gift);
        if(!gift||!end)singles.splice(0,singles.length,...singles.filter(n=>n!=='key'));
        for(const n of singles){
          set=arrange([n],end,side);
          if(set)break;
        }
      }
      if(set){
        for(const item of set)if(end&&item.n===gift)item.gift=hands.regular;
        placed.push(...set);
      }
    }
    placed.sort((a,b)=>a.depth-b.depth);
    return {id:signature?'boss_'+boss:tpl.name,placed};
  }
  return Object.freeze({layout,signatures,favours});
})();
if(typeof module!=='undefined')module.exports=FarkProps;
