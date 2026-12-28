// Position a card against the rendered dice, in the same viewport space as a finger.
// Layout is sampled once per gesture. Only crossing into another lane repaints the ink.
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
// A high bounce on a short phone can leave the die hard against a rule or the rival's hand.
// Try the corners before falling back to a small pointer tucked against the rim.
function point(e,size,avoid){
  const scale=size/24;
  for(const angle of [0,45,-45,90,-90]){
    const theta=angle*Math.PI/180,dx=Math.sin(theta),dy=-Math.cos(theta);
    const reach=Math.max(...e.hull.map(([x,y])=>(x-e.x)*dx+(y-e.y)*dy))+7;
    const x=e.x+reach*dx,y=e.y+reach*dy;
    const cx=x+dx*size/2,cy=y+dy*size/2,b=size*.58;
    if(cx<b||cx>innerWidth-b||cy<b||avoid.some(r=>cx+b>r.left&&cx-b<r.right&&cy+b>r.top&&cy-b<r.bottom))continue;
    return 'translate('+x+' '+y+') rotate('+angle+') scale('+scale+')';
  }
  return 'translate('+e.x+' '+(e.top+2)+') scale('+(scale*.58)+')';
}
function draw(root,e,id,blocked,style){
  const danger=id==='sacrifice',cool=id==='frozen_die';
  const rim=style==='picked'?'#a9f3ce':blocked?'#ef9a75':danger?'#ffb776':cool?'#d7faff':'#ffebac';
  const base=style==='picked'?'#378764':blocked?'#963f32':danger?'#c6532c':cool?'#4998b0':'#dc872d';
  const ink='#382011';
  const group=el('g',{'data-lane':e.die.lane,'data-blocked':blocked});
  const edge='M'+e.hull.map(([x,y])=>{
    const v=Math.hypot(x-e.x,y-e.y)||1;
    return [(x+3.1*(x-e.x)/v).toFixed(1),(y+3.1*(y-e.y)/v).toFixed(1)].join(',');
  }).join('L')+'Z';
  const path=(parent,d,fill,stroke,width)=>parent.appendChild(el('path',{d,fill,stroke,
    'stroke-linejoin':'round','stroke-linecap':'round','stroke-width':width}));
  if(style!=='available'){
    path(group,edge,'none',ink,4.8);
    path(group,edge,'none',rim,2.5);
  }
  if(style==='outline'){root.appendChild(group);return;}
  const mark=el('g',{transform:e.pointer});
  // A squat heraldic point above the finger, with a dark edge against pale and dark tables.
  if(blocked){
    path(mark,'M-6 -15 L6 -3 M6 -15 L-6 -3','none',ink,7);
    path(mark,'M-6 -15 L6 -3 M6 -15 L-6 -3','none',rim,3.5);
  }else{
    path(mark,'M-12 -16 L0 -13 L12 -16 L0 0 Z',base,ink,3);
    path(mark,'M-10 -14 L0 -11 L10 -14 L0 -3 Z',rim,'none',0);
    path(mark,'M0 -11 L10 -14 L0 -3 Z',base,'none',0);
    path(mark,'M-3 -20 L0 -24 L3 -20 L0 -16 Z',rim,ink,1.6);
  }
  if(style==='available')mark.setAttribute('transform',e.pointer+' scale(.72)');
  group.appendChild(mark);root.appendChild(group);
}
function measure(id,pool,eligible,bounds){
  const entries=[];
  for(const die of pool){
    const r=bounds(die.el);
    if(r)entries.push({...r,die,legal:eligible.includes(die),x:r.left+r.width/2,y:r.top+r.height/2});
  }
  if(!entries.length)return null;
  const avoid=[...document.querySelectorAll('#tellBadge,#famRowO .fcv,#turnNum')].map(node=>node.getBoundingClientRect());
  for(const entry of entries){
    entry.pointer=point(entry,clamp(entry.width*.46,18,30),avoid.concat(entries.filter(e=>e!==entry)));
  }
  const base=Math.max(...entries.map(e=>e.bottom));
  const byDie=d=>entries.find(e=>e.die===d);
  let root=null,last=null;
  function clear(){root?.remove();root=last=null;}
  function show(e){
    if(last===e)return;
    if(!e){clear();return;}
    if(!root){
      root=el('svg',{'aria-hidden':'true','data-card-aim':id,width:'100%',height:'100%'});
      root.style.cssText='position:fixed;inset:0;z-index:9050;overflow:visible;pointer-events:none';
      document.body.appendChild(root);
    }
    root.replaceChildren();
    if(e.legal&&id==='honeytrap'){
      for(const mate of entries)if(mate.legal&&mate.die.val===e.die.val)draw(root,mate,id,false);
    }else draw(root,e,id,!e.legal);
    last=e;
  }
  // Draw the projected bevels, not the rectangular touch targets. Reuse
  // the measured row for the entire gesture, including unavailable lanes.
  function guides(svg,picked,allowed,over,arrows){
    svg.replaceChildren();
    for(const e of entries){
      if(!e.legal)continue;
      const d=e.die;
      if(picked.includes(d))draw(svg,e,id,false,arrows?'picked':'outline');
      else if(over===d)draw(svg,e,id,false,arrows?'target':'outline');
      else if(arrows&&allowed(d))draw(svg,e,id,false,'available');
    }
  }
  return {base,byDie,clear,show,guides,at:(x,y,grip)=>nearest(entries,x,y,grip)};
}
return Object.freeze({measure,nearest});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=FarkAim;
