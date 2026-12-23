// Worn bone, shared between the match, tray and inspect view. Same unit cube,
// face bases and atlas islands as the other dice. Simulation stays independent.
const FarkBone=(()=>{
  'use strict';
  let mesh;
  // One profile for the shell, its outline and the fractured surface.
  function rounded(p){
    const q=p.map(a=>Math.min(.36,Math.max(-.36,a)));
    const d=p.map((a,k)=>a-q[k]),len=Math.hypot(...d);
    if(len<=.14)return p;
    const N=d.map(a=>a/len);
    const r=.14-Math.abs(N[0]*N[1]*N[2])*(.12+.018*Math.sin(8*p[0]-3*p[1]+6*p[2]));
    return q.map((a,k)=>a+r*N[k]);
  }
  function geometry(T,faces){
    if(mesh)return mesh;
    const g=new T.BufferGeometry(),pos=[],norm=[],uv=[],index=[];
    const knots=[-.5,-.47,-.438,-.397,-.36,-.18,0,.18,.36,.397,.438,.47,.5],n=knots.length;
    for(const [id,[u,v,w]] of Object.entries(faces)){
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const p=w.map((a,k)=>a*.5+knots[i]*u[k]+knots[j]*v[k]);
        const q=p.map(a=>Math.min(.36,Math.max(-.36,a)));
        const d=p.map((a,k)=>a-q[k]),len=Math.hypot(...d);
        const N=d.map(a=>a/len);
        const P=rounded(p);
        const V=N.map((a,k)=>a+.24*P[k]);
        const vl=Math.hypot(...V);
        const a=pos.length/3;
        pos.push(...P);norm.push(...V.map(t=>t/vl));
        const coord=dir=>dir.reduce((s,t,k)=>s+t*P[k],0)*.96875;
        uv.push(((id-1)%3+.5+coord(u))/3,(Math.floor((id-1)/3)+.5-coord(v))/2);
        if(i&&j)index.push(a-n-1,a-n,a,a-n-1,a,a-1);
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
    g.computeBoundingSphere();mesh=g;return g;
  }
  function pip(c,x,y,r,angle){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
    function oval(a,b,w,h,color){
      c.beginPath();c.ellipse(a,b,w,h,.02,0,6.284);c.fillStyle=color;c.fill();
    }
    oval(0,.089,1.07,1.05,'#fff5cf');
    oval(-.015,-.018,1.04,1.015,'#8b6441');
    oval(0,0,1,.98,'#342117');
    oval(.02,.12,.87,.8,'#503725');
    oval(.03,.32,.79,.55,'#321f15');
    c.beginPath();c.moveTo(-.75,.44);c.bezierCurveTo(-.51,-.1,.55,-.04,.76,.41);
    c.bezierCurveTo(.55,1.05,-.36,1.11,-.75,.44);c.fillStyle='#816644';c.fill();
    c.beginPath();c.moveTo(-.62,.41);c.quadraticCurveTo(-.29,.09,.36,.25);
    c.quadraticCurveTo(-.37,.22,-.62,.41);c.fillStyle='#ae8a59';c.fill();
    oval(-.5,-.48,.085,.054,'#aa886877');
    c.restore();
  }
  function face(c,x,y,w,h,value,variant,P){
    c.save();c.translate(x,y);c.scale(w/256,h/256);
    let seed=37849*value+variant*17913;
    function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    // Keep the grain of the original painting under the cream glaze.
    c.fillStyle='#e7cfacb0';c.fillRect(0,0,256,256);
    const cream=c.createRadialGradient(104,99,22,128,128,150);
    cream.addColorStop(0,'#f4e6cc85');cream.addColorStop(.77,'#ead9ba6a');
    cream.addColorStop(1,'#bf955d42');c.fillStyle=cream;c.fillRect(0,0,256,256);
    const glaze=c.createLinearGradient(0,0,0,256);
    glaze.addColorStop(0,'#fff4d5a6');glaze.addColorStop(.22,'#fffbe000');glaze.addColorStop(.84,'#e9c88b00');glaze.addColorStop(1,'#7d532d35');
    c.fillStyle=glaze;c.fillRect(0,0,256,256);
    // Dry, tapered brush marks and worn corners stay attached to their face.
    for(let i=0;i<46;i++){
      const a=rand()*216+20,b=rand()*208+24,s=6+rand()*29;
      c.save();c.translate(a,b);c.rotate(-.38+.57*rand());
      c.beginPath();c.moveTo(-s*.5,0);c.quadraticCurveTo(-.25*s,-.22*s,s*.6,-s*.09);
      c.lineTo(s*.14,s*.04);c.lineTo(s*.31,s*.09);c.lineTo(-s*.36,s*.14);
      c.fillStyle=i%3?'#87644427':'#fffde43d';c.fill();c.restore();
    }
    for(let i=0;i<160;i++){
      const a=10+rand()*236,b=10+rand()*236,s=i<13?2+rand()*9:.4+rand()*1.8;
      c.fillStyle=i<13?'#95684255':i%4?'#71482759':'#fff8e5aa';
      c.beginPath();c.moveTo(a-s,b);c.lineTo(a-s*.2,b-s*.46);c.lineTo(a+s,b-s*.19);
      c.lineTo(a+s*.4,b+s*.41);c.lineTo(a,b+s*.34);c.fill();
    }
    for(let j=0;j<4;j++){
      c.save();c.translate(128,128);c.rotate(Math.PI*.5*j);c.translate(-128,-128);
      for(let i=0;i<5;i++){
        const a=25+rand()*176,b=9+rand()*13,s=5+rand()*29;
        c.fillStyle=i%2?'#fff6dca3':'#7a513870';
        c.beginPath();c.moveTo(a,b+4);c.quadraticCurveTo(a+6,b-2,a+s,b);
        c.quadraticCurveTo(a+5,b+1,a,b+4);c.fill();
      }
      c.beginPath();c.moveTo(15,65);c.quadraticCurveTo(18,10,68,16);
      c.quadraticCurveTo(22,17,15,65);c.fillStyle='#663e297e';c.fill();
      c.beginPath();c.moveTo(17,68);c.quadraticCurveTo(24,9,110,18);
      c.quadraticCurveTo(30,17,17,68);c.fillStyle='#fffbe1df';c.fill();
      c.restore();
    }
    // Keep pip rims inside the flatter part of the rounded face.
    c.fillStyle='#53362243';c.fillRect(0,0,256,256);
    const center=i=>128+(P.GRID[i]-.5)*221;
    for(const [i,j] of P.LAY[value])pip(c,center(i),center(j),256*P.R*.935,(rand()-.5)*.47);
    c.restore();
  }
  return {geometry,face,rounded};
})();
if(typeof module!=='undefined')module.exports=FarkBone;
