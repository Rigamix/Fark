// Table dimensions below are expressed in hundredths of the table WIDTH.
// Convert to CSS percentages only at the exit. Never displace one half of a pair.
const FarkProps=(()=>{
  'use strict';
  // A resting die is about nine units across. The rim and handle of a
  // mug span a little over two dice at mid-table. Compare cutlery by
  // length and include the spill painted into the open coin bag.
  const widths={bowl_full:36,cheese:36,olives:30,loaf:31,bread:32,spoon:23,knife:14,
    bottle01:15.2,bottle02:15,jug:25,mug01:19,mug_empty:19.1,pouch:21,pouch02:23.5,pouch03:18.7,
    bag:35,package:30,coins:11,singleCoin_02:4.8,key:11,towel:26,towel01:23,towel02:23,
    candle:21,fork:12,grapes:23,plateWood:35,plateMetal:34,cork:4};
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
  // Each boss owns a complete illustration including the cast shadows.
  const signatures=Object.freeze(Object.fromEntries(
    ['grog','mabel','finnick','corvus','brutus','aldric','whisper','ambrose']
      .map(id=>[id,'assets/fark/tables/'+id+'.webp'])));
  // First clear row below the far objects and their shadows in each painting.
  // Keep the same crop on the underlying image if the canvas is unavailable.
  const clearRow={grog:.38,mabel:.35,finnick:.32,corvus:.30,brutus:.32,aldric:.32,whisper:.30,ambrose:.34};
  function dressPlate(img,host,stake){
    const crop=stake&&clearRow[host]||0;
    img.dataset.host=host||'';
    img.dataset.crop=String(crop);
    img.style.height=crop?100/(1-crop)+'%':'';
  }
  // The dice are sized by table width. Keep the FULL painted width at
  // that scale on every phone. Extra height belongs to the empty cloth
  // between the two still lifes and the quiet areas behind the controls.
  function framing(aspect,ratio,crop=0){
    // Pin the two place settings on either side of the roll. Compact
    // screens have less vacant tabletop between them. Where the board
    // is even shorter (wide window), crop only the outer margins.
    const k=aspect/ratio,extra=k-1;
    const top=Math.min(.073,extra*.438+.025);
    const bottom=top+Math.max(-.15,Math.min(.095,extra*.30-.077));
    const start=Math.min(0,top),end=Math.max(1,(1+bottom)/k);
    // On dare tables extend only the empty tabletop up to the score rail.
    // The player's place setting keeps its original scale and position.
    const far=crop?[[crop,0]]:[[0,start/k],[.044,(.044+top)/k],[.37,(.37+top)/k]];
    return [...far,[.61,(.61+bottom)/k],[.92,(.92+bottom)/k],[1,end]];
  }
  // The bar is already a full counter. Use the image directly. The extra
  // fit on later tables moves edge props out of the throw lanes. Keep the
  // source visible underneath it even after a silent canvas eviction.
  function frameImage(img,area){
    const prev=img._fitted;
    function useSource(){
      if(prev){prev.remove();img._fitted=null;}
      return img;
    }
    if(!img.dataset.host||img.dataset.host==='innkeeper'||img._decoding||!img.complete||
       !img.naturalWidth||!area.width||!area.height)return useSource();
    const w=img.naturalWidth,h=img.naturalHeight,H=Math.round(w*area.height/area.width);
    const plate=prev||document.createElement('canvas');
    try{
      const c=plate.getContext('2d');
      if(!c||c.isContextLost?.())return useSource();
      const crop=img.dataset.crop||'0';
      if(prev&&prev.height===H&&prev.width===w&&prev.dataset.host===img.dataset.host&&prev.dataset.crop===crop)return prev;
      plate.setAttribute('aria-hidden','true');plate.id='matchCloth';
      plate.dataset.host=img.dataset.host;
      plate.dataset.crop=crop;
      plate.width=w;plate.height=H;
      const points=framing(H/w,h/w,Number(crop));
      for(let i=1;i<points.length;i++){
        const [y,v]=points[i-1], [end,stop]=points[i];
        const a=Math.round(v*H),b=Math.round(stop*H);
        c.drawImage(img,0,y*h,w,(end-y)*h,0,a,w,b-a);
      }
      if(!prev){
        plate.addEventListener?.('contextrestored',()=>{
          if(img._fitted!==plate)return;
          plate.dataset.host='';
          frameImage(img,plate.getBoundingClientRect());
        });
        img.after(plate);
      }
      img._fitted=plate;
      return plate;
    }catch{return useSource();}
  }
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
    if(Object.hasOwn(signatures,boss))return {id:'boss_'+boss,placed:[]};
    if(!tpl)return {id:null,placed:[]};
    const H=100/ratio,placed=[],boxes=hands.boxes||[];
    // Reserve the whole approach from the right of the fan down to the
    // dice, including the extra coins on the second crossing.
    const occupied=hands.stake?[[50,0,100,H/2],...boxes]:boxes;
    const gift=favours[hands.regular];
    const names=tpl.props.map(q=>q.n);
    const scene=pick(settings[tpl.name]||[[null,null]]);
    // One small still life at either end. No independent scatter of filler items.
    const fit=!hands.boxes;
    const far=fit?Math.max(16,hands.far||0)+4:15,near=fit?Math.max(19,hands.near||0)+2:18;
    const zones=[
      {min:Math.max(H*.145,hands.rail||0),max:H*.322,gap:far},
      {min:H*.641,max:Math.min(H*.844,H-(hands.controls||29)),gap:near}
    ];
    const mirror=rand()<.5?-1:1;
    // The two place settings sit on opposite sides of the roll. Keep each
    // group at one depth, independent of the screen height or hand size.
    // Large pieces can run off the rim. Keep handles and loose change whole.
    const rim=n=>/^(knife|fork|spoon|key|coins|singleCoin)/.test(n)?.025:
      n==='pouch03'?.265:n==='pouch'?.34:n==='pouch02'?.385:/^(mug|jug|bottle)/.test(n)?.29:.49;
    function prop(n,x,y,rot,cluster){
      const [W,L]=aspect[n]||[1,1],r=rot*Math.PI/180;
      const scale=y<H*.5 ? .8 : 1.37;
      const w=widths[n]*scale,h=w*L/W;
      const rx=(Math.abs(w*Math.cos(r))+Math.abs(h*Math.sin(r)))/2,
            ry=(Math.abs(w*Math.sin(r))+Math.abs(h*Math.cos(r)))/2;
      return {n,x:x-w/2,y:(y-h/2)/H*100,w,rot,cluster,x0:x-rx,x1:x+rx,y0:y-ry,y1:y+ry,depth:y+ry};
    }
    function fits(p,z,side){
      const lip=rim(p.n);
      return p.y0>=z.min&&p.y1<=z.max&&p.x0>=-lip*p.w&&p.x1<=100+lip*p.w&&
        (side===1?p.x1<50-z.gap:p.x0>50+z.gap)&&
        !occupied.some(([x,y,r,b])=>p.x0<r&&p.x1>x&&p.y0<b&&p.y1>y);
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
        const angle=pair[0]==='spoon'?82+rand()*15:(rand()-.5)*(spill?6:/^(jug|bottle|mug)/.test(pair[0])?9:23);
        const tilt=side*(i>=40&&pair[0]!=='spoon'?angle*.1:angle);
        // Choose a feasible centre from the rotated footprint. Sampling
        // first and rejecting made tall pieces almost disappear.
        const mid=(z.min+z.max)*.5;
        const edge=prop(pair[0],0,mid,tilt,cluster);
        const slack=z.max-z.min-(edge.y1-edge.y0);
        if(slack<0)continue;
        const y=mid+(rand()-(spill?.66:.5))*slack*.92;
        const crop=rim(edge.n);
        const inset=edge.x1-edge.w*crop*(.28+rand()*.72);
        const x=(side===1?0:100)+side*inset;
        const a=prop(pair[0],x,y,tilt,cluster);
        if(!fits(a,z,side))continue;
        const set=[a];
        if(pair[1]){
          // One loose coin fits alongside a full pouch where a pile cannot.
          const n=spill&&i%3!==0?'singleCoin_02':pair[1];
          const rot=side*(/^(knife|fork)/.test(n)?2+rand()*7:n==='spoon'?48+rand()*18:(rand()-.5)*18);
          // Put the cup by the foot of the jug, and line up the handles
          // of cutlery rather than floating a tiny knife by the bread.
          const cy=spill?y+a.w*(.17+rand()*.24):/^mug/.test(n)?
            a.y1-(prop(n,0,y,rot,cluster).y1-y)-.35-rand()*.55:y+(rand()-.5)*.19*(z.max-z.min);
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
        const score=rand()+(side===preferred ? 1.18:0)-Math.max(0,-a.x0,a.x1-100)/a.w;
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
    return {id:tpl.name,placed};
  }
  return Object.freeze({layout,signatures,favours,framing,dressPlate,frameImage});
})();
if(typeof module!=='undefined')module.exports=FarkProps;
