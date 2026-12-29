// Position a card against the rendered dice, in the same viewport space as a finger.
// Measure the dice once per gesture. Light only changes when a new target is chosen.
const FarkAim=(()=>{
'use strict';
const ns='http://www.w3.org/2000/svg';
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function nearest(entries,x,y,grip=0){
  let best=null,distance=Infinity;
  for(const e of entries){
    const dx=Math.abs(x-e.x),dy=y-e.y;
    if(dx>Math.max(e.width*.76,23)||dy< -e.height*.86||dy>Math.max(40,e.height*1.18)+grip)continue;
    // A covered or locked lane still owns its hit area. Never redirect it to a legal neighbour.
    const score=dx*dx+dy*dy*.32;
    if(score<distance){best=e;distance=score;}
  }
  return best;
}
function el(tag,attrs){
  const node=document.createElementNS(ns,tag);
  for(const k in attrs)node.setAttribute(k,attrs[k]);
  return node;
}
// The card light lives on the painted dice. Keep the inner gold scoring
// rim free, even if a card happens to target a die in the score.
function edge(e,gap=0){
  return 'M'+e.hull.map(([x,y])=>{
    const v=Math.hypot(x-e.x,y-e.y)||1;
    return [(x+gap*(x-e.x)/v).toFixed(1),(y+gap*(y-e.y)/v).toFixed(1)].join(',');
  }).join('L')+'Z';
}
function surface(e,stage,rect){
  if(e.face)return e.face;
  // Existing inlays use a local width of 48, centred on the projected die.
  let s;
  if(rect?.width&&rect.height&&typeof FarkInlays!=='undefined')try{
    const host=e.die.el,mesh=window.D3X?._dieOfChip(host);
    const box={x:(e.x-rect.left)/rect.width,y:(e.y-rect.top)/rect.height,w:e.width/rect.width};
    s=mesh?.obj.visible?FarkInlays.project(D3X,mesh,box):FarkInlays.fallback(D3,host,box,stage);
  }catch{}
  const k=e.width/48;
  const face=s?.corners?.map(([u,v])=>[e.x+u*k,e.y+v*k])||e.hull;
  const corner=face.reduce((a,b)=>b[1]+b[0]*.38<a[1]+a[0]*.38?b:a);
  // Pull the gleam away from the square UV corners of the painted bevel.
  const mix=(a,b)=>a.map((v,i)=>(.83*v+.17*b[i]).toFixed(1)).join(',');
  const path=face.map((p,i)=>(i?'L':'M')+mix(p,face.at(i-1))+'Q'+p.join(',')+' '+
    mix(p,face[(i+1)%face.length])).join('')+'Z';
  return e.face={path,corner};
}
// Reserve the space where the score is printed. One hand follows the
// current card target, even when several other dice have already been kept.
function labelBoxes(){
  return [...document.querySelectorAll('#screen-match :is(.selTag,#keptTotal,#turnExtra,#selTotal,#cardFocusTip)')]
    .filter(n=>getComputedStyle(n).visibility!=='hidden')
    .map(n=>n.getBoundingClientRect()).filter(b=>b.width&&b.height);
}
function point(svg,e,labels,cardTop,quiet){
  // Count the live print, including its rim, rather than the whole lane.
  // A small reduction in width usually clears a total near the middle.
  const top=e.bottom+(e.die.sel?7:5),size=clamp(Math.round(e.width*.74),28,36);
  const floor=Math.min(innerHeight,cardTop-5);
  // Prefer a close pointer, then a position just below the die's score.
  const spots=[top,...labels.filter(b=>b.bottom>top-3&&b.bottom<top+36).map(b=>b.bottom+3)].sort((a,b)=>a-b);
  for(const y of spots){
    for(let h=Math.min(size,Math.floor(floor-y));h>=23;h--){
      const w=h*.75,x=e.x-w/2;
      if(labels.some(b=>b.right>x-2&&b.left<x+w+2&&b.bottom>y-2&&b.top<y+h+4))continue;
      const hand=el('image',{href:glove.src,class:'fp-hand','data-for':e.die.lane,x,y,width:w,height:h});
      svg.append(hand);
      if(!quiet)hand.animate?.([{transform:'translateY(3px)',opacity:.25},
        {transform:'translateY(-1px)',opacity:1,offset:.73},{transform:'translateY(0)'}],
        {duration:180,easing:'ease-out'});
      return;
    }
  }
  // When a lifted card sits immediately below the target, the face light
  // and ink alone are clearer than covering the illustration or the score.
}
let serial=0,glove;
function light(svg,items,stage,card,dest,dragLimit){
  const quiet=_quietMotion()||window.FKFX?.on===false;
  const rect=stage?.getBoundingClientRect(),key='aim'+(++serial);
  const defs=el('defs',{}),shine=el('linearGradient',{id:key+'s',x1:0,y1:0,x2:'.65',y2:'1'});
  for(const [p,col,opacity] of [[0,'#fbebff',.84],[.38,'#deb8ff',.42],[.74,'#8e52be',.04],[1,'#daafec',.36]]){
    shine.append(el('stop',{offset:p,'stop-color':col,'stop-opacity':opacity}));
  }
  const bevel=el('linearGradient',{id:key+'b',x1:0,y1:0,x2:'.38',y2:'1'});
  for(const [p,col] of [[0,'#ffecff'],[.44,'#e0b3fc'],[.79,'#b87fdf'],[1,'#fbddfb']]){
    bevel.append(el('stop',{offset:p,'stop-color':col}));
  }
  defs.append(shine,bevel);svg.replaceChildren(defs);
  const rim='url(#'+key+'b)',glaze='url(#'+key+'s)';
  for(const {e,style} of items){
    const available=style==='available',bad=style==='blocked';
    const group=el('g',{'data-lane':e.die.lane,'data-blocked':bad,'data-aim':style,
      'stroke-linecap':'round','stroke-linejoin':'round'});
    const stroke=(d,color,width,opacity)=>group.append(el('path',{d,fill:'none',stroke:color,'stroke-width':width,opacity}));
    const fill=(d,color,opacity)=>group.append(el('path',{d,fill:color,opacity}));
    const shape=edge(e),face=surface(e,stage,rect);
    if(bad){
      stroke(shape,'#4d201e',3.4,.87);stroke(shape,'#de8064',1.8,.9);
      fill(shape,'#8f2e20',.32);
      const x=e.x,y=e.y,r=e.width*.16;
      const cross='M'+(x-r)+' '+(y-r)+'l'+2*r+' '+2*r+'m0 '+(-2*r)+'l'+(-2*r)+' '+2*r;
      stroke(cross,'#52201d',5,1);stroke(cross,'#ffd9ae',2.4,1);
    }else{
      // Diffuse coloured light gathers just inside the bevel. The face
      // catches more than the shaded sides. Nothing sits above the number.
      if(available){
        // A reflection on the face is an invitation. No ring until the
        // player points here. The gold outline stays the strongest signal.
        fill(face.path,glaze,quiet?.8:.65);
        stroke(face.path,'#f5daff',quiet?1.05:.72,.5);
        const [x,y]=face.corner;
        fill('M'+x+' '+(y-3.4)+'q.27 3 2.8 3.4q-2.53 .4 -2.8 3.4q-.27 -3 -2.8 -3.4q2.53 -.4 2.8 -3.4Z','#fff8de',.93);
      }else{
        const outline=edge(e,e.die.sel?4.9:2.6);
        stroke(outline,'#a568ed',6,.13);
        stroke(outline,'#5b306c',3.55,.78);
        stroke(outline,rim,2.15,1);
        stroke(outline,'#fff2ff',.75,.8);
        fill(shape,'#af6af0',.13);
        fill(face.path,glaze,.73);
      }
    }
    svg.append(group);
  }
  const active=items.find(m=>m.e.die===dest&&m.style!=='blocked'&&m.style!=='available');
  const rectCard=dragLimit==null&&card?.isConnected&&card.getBoundingClientRect();
  const labels=active?labelBoxes():[];
  if(active)point(svg,active.e,labels,dragLimit??rectCard?.top??innerHeight,quiet);
  return quiet?null:gleam(svg,items,rectCard,active,labels);
}
// One short brush of light. The falling sparks use the same dry ink as
// the card effects. Never queue an action or wait for a flourish to finish.
function gleam(svg,items,reach,lead,avoid){
  if(!items.length||typeof FarkInk==='undefined'||typeof Path2D==='undefined')return;
  const marks=items.filter(m=>m.style!=='blocked');
  if(!marks.length)return;
  const hot=marks.filter(m=>m.style!=='available');
  const run=hot.length?hot:marks;
  const origin=reach?.width?{x:reach.left+reach.width*.5,y:reach.top+reach.height*.09}:null;
  for(const m of run){
    const e=m.e;
    m.shape=new Path2D(e.face.path);
    m.delay=lead?0:Math.min(320,Math.abs(e.x-(origin?.x??innerWidth*.5))*.95);
  }
  const route=origin&&lead&&!svg.hasAttribute('data-card-aim')&&origin.y>lead.e.bottom+42;
  const pad=12;
  const l=Math.floor(Math.min(...run.map(m=>m.e.left),route?origin.x-28:Infinity)-pad);
  const r=Math.ceil(Math.max(...run.map(m=>m.e.right),route?origin.x+28:-Infinity)+pad);
  const top=Math.floor(Math.min(...run.map(m=>m.e.top))-pad);
  const bottom=Math.ceil(Math.max(...run.map(m=>m.e.bottom),route?origin.y:0)+pad);
  const w=r-l,h=bottom-top,k=Math.min(2,devicePixelRatio||1);
  if(w<1||h<1||w>innerWidth+160||h>innerHeight+160)return;
  const sheet=document.createElement('canvas');
  sheet.className='fp-light';sheet.setAttribute('aria-hidden','true');
  sheet.style.cssText='position:fixed;pointer-events:none;left:'+l+'px;top:'+top+'px;width:'+w+'px;height:'+h+'px';
  sheet.width=Math.ceil(w*k);sheet.height=Math.ceil(h*k);
  const c=sheet.getContext('2d');if(!c)return;
  // Leave the ink and the little glove on top of the travelling light.
  svg.before(sheet);
  c.setTransform(k,0,0,k,-l*k,-top*k);
  const {glint,stroke}=FarkInk,pi=Math.PI;
  function star(x,y,sz,alpha,i){
    if(alpha<=0||!sz)return;
    c.save();c.globalAlpha=alpha;
    const bulb=c.createRadialGradient(x,y,0,x,y,sz*2.25);
    bulb.addColorStop(0,'#fadfff');bulb.addColorStop(.35,'#d188ff8c');bulb.addColorStop(1,'#b069fa00');
    c.fillStyle=bulb;c.fillRect(x-sz*2.3,y-sz*2.3,sz*4.6,sz*4.6);
    glint(c,x,y,sz*1.08,.25,i,'#874f9f');glint(c,x,y,sz,.25,i,'#fff5da');
    c.restore();
  }
  function stream(t){
    const e=lead.e,dx=e.x-origin.x,dy=e.bottom-origin.y;
    const side=dx>0?-1:1,arc=side*Math.min(34,Math.abs(dy)*.17);
    const at=(u,bias)=>{
      const f=u*u*(3-2*u),curl=Math.sin(u*pi);
      const x=origin.x+f*dx+curl*(arc*Math.cos(u*pi)+bias);
      return [x,origin.y+dy*u+curl*Math.sin(u*pi*2)*5];
    };
    c.save();
    for(const b of avoid){
      c.beginPath();c.rect(l,top,w,h);c.rect(b.left-3,b.top-2,b.width+6,b.height+4);c.clip('evenodd');
    }
    for(let j=0;j<3;j++){
      const p=clamp((t-j*50)/(310+j*26),0,1),a=Math.sin(pi*p);
      if(a<.01)continue;
      const bend=[0,10,-8][j],pos=at(p,bend);
      if(!j){
        const tail=Array.from({length:12},(_,i)=>at(Math.max(0,p-(11-i)*.026),0));
        stroke(c,tail,7*a,'#cd83fb43',33);
        stroke(c,tail,3.4*a,'#d59bfbaf',35);
        stroke(c,tail,1.7*a,'#ffe6ff',41);
      }
      star(...pos,(j?2.9:5.2)*a,a,14+j);
    }
    c.restore();
  }
  const offset=route?102:0,valid=_tableValid(),vw=innerWidth,vh=innerHeight;
  let released=false,elapsed=0,at=0;
  const stop=_cues.play({key:'aim-light',track:'aim-light',duration:offset+780+Math.max(...run.map(m=>m.delay)),
    valid:()=>sheet.isConnected&&(released||svg.isConnected)&&valid()&&innerWidth===vw&&innerHeight===vh,
    cleanup:()=>sheet.remove(),
    paint(t){
      c.clearRect(l,top,w,h);
      elapsed=t;
      if(released){
        // On a quick tap the card has already fired. Only the last few
        // sparks travel on. Never paint the old face over a moving die.
        const time=at+(t-at)*1.85;
        if(time>=470)return false;
        stream(time);return;
      }
      if(route&&t<470)stream(t);
      for(const {e,shape,delay} of run){
        const f=(t-delay-offset)/760;
        if(f<0||f>1)continue;
        const a=Math.sin(pi*f),s=e.width;
        const x=e.left+s*(-.38+1.76*f),y=e.y-s*.12;
        c.save();c.clip(shape);
        const beam=c.createLinearGradient(x-.31*s,y-.15*s,x+.33*s,y+.17*s);
        beam.addColorStop(0,'#f9dcff00');beam.addColorStop(.32,'#ebccff95');
        beam.addColorStop(.52,'#fff9ebda');beam.addColorStop(.62,'#f8ebff52');
        beam.addColorStop(.8,'#e2abff75');beam.addColorStop(1,'#b777ef00');
        c.fillStyle=beam;c.globalAlpha=a*(lead ? .65 : .55);
        c.fillRect(e.left-1,e.top-1,s+2,e.height+2);
        c.restore();
        const [u,v]=e.face.corner;
        star(u,v,(lead?6:4.2)*a,a,e.die.lane*7);
      }
    }
  });
  return {stop,release(d){
    if(!route||lead.e.die!==d||!sheet.isConnected||elapsed>=355)return false;
    at=elapsed;released=true;
    sheet.style.zIndex='8800';
    document.body.append(sheet);
    return true;
  }};
}
function measure(id,pool,eligible,bounds,card){
  const entries=[];
  for(const die of pool){
    const r=bounds(die.el);
    if(r)entries.push({...r,die,legal:eligible.includes(die),x:r.left+r.width/2,y:r.top+r.height/2});
  }
  if(!entries.length)return null;
  if(!glove){glove=new Image();glove.src='assets/fark/manicule.webp';}
  const stage=document.getElementById('screen-match');
  const base=Math.max(...entries.map(e=>e.bottom));
  const byDie=d=>entries.find(e=>e.die===d);
  let root=null,last=null,fx,previous;
  function clear(){
    fx?.stop();fx=null;previous=null;
    root?.remove();root=last=null;
  }
  function render(svg,items,dest,dragLimit){
    const state=items.map(({e,style})=>e.die.lane+style).join('|')+'@'+(dest?.lane??'');
    if(state===previous)return;
    previous=state;
    fx?.stop();fx=light(svg,items,stage,card,dest,dragLimit);
  }
  function show(e,dragLimit){
    if(last===e)return;
    if(!e){clear();return;}
    if(!root){
      root=el('svg',{'aria-hidden':'true','data-card-aim':id,width:'100%',height:'100%'});
      root.style.cssText='position:fixed;inset:0;z-index:9050;overflow:visible;pointer-events:none';
      document.body.appendChild(root);
    }
    const group=e.legal&&(id==='honeytrap'||id==='magnet');
    const list=group?entries.filter(o=>o.legal&&o.die.val===e.die.val):[e];
    render(root,list.map(o=>({e:o,style:e.legal?'target':'blocked'})),e.die,dragLimit);
    last=e;
  }
  function guides(svg,picked,allowed,over){
    const items=[],group=over&&(id==='magnet'||id==='honeytrap');
    for(const e of entries){
      if(!e.legal)continue;
      const d=e.die;
      if(picked.includes(d))items.push({e,style:'picked'});
      else if(over===d||group&&over.val===d.val)items.push({e,style:'target'});
      else if(allowed(d))items.push({e,style:'available'});
    }
    render(svg,items,over||picked.at(-1));
  }
  function release(d){if(fx?.release(d))fx=null;}
  return {base,byDie,clear,show,guides,release,at:(x,y,grip)=>nearest(entries,x,y,grip)};
}
return Object.freeze({measure,nearest});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=FarkAim;
