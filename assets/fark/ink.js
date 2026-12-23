/* Short tapered strokes, broken edges and dry bristles in table coordinates.
   Seeds belong to a mark, so a held frame doesn't boil and dice rolls never change. */
const FarkInk=(()=>{
  const {sin,cos,PI}=Math,cl=x=>Math.max(0,Math.min(1,x));
  function noise(n){const v=sin(78.233*n+41.17)*43758.545;return v-Math.floor(v);}
  function stroke(c,points,width,color,seed=1){
    if(points.length<2)return;
    c.save();c.fillStyle=color;c.beginPath();
    for(const side of [1,-1]){
      for(let i=0;i<points.length;i++){
        const j=side===1?i:points.length-1-i,pt=points[j],a=points[Math.max(0,j-1)],b=points[Math.min(points.length-1,j+1)];
        const theta=Math.atan2(b[1]-a[1],b[0]-a[0])+PI/2;
        const k=cl(sin(PI*j/(points.length-1)));
        const pressure=(.08+.92*Math.sqrt(k))*(.63+.52*noise(seed+j*2+side));
        const r=side*width*.55*pressure+width*.21*(noise(j+seed)-.5);
        c.lineTo(pt[0]+cos(theta)*r,pt[1]+sin(theta)*r);
      }
    }
    c.closePath();c.fill();c.restore();
  }
  function slash(c,x,y,dx,dy,w,col,seed,bow=0){
    const pts=Array.from({length:11},(_,i)=>{
      const f=i/10,s=sin(f*PI)*(bow+(noise(i+seed)-.5)*w*.36);
      return [x+dx*f-s*dy/Math.max(1,Math.hypot(dx,dy)),y+dy*f+s*dx/Math.max(1,Math.hypot(dx,dy))];
    });
    stroke(c,pts,w,col,seed);
  }
  function glint(c,x,y,r,a,seed,fill='#fff3bc'){
    c.save();c.translate(x,y);c.rotate(a);
    c.beginPath();
    const path=[[0,-1],[.14,-.2],[.69,.03],[.14,.17],[-.05,1.22],[-.16,.17],[-.84,-.04],[-.14,-.17]];
    for(const [i,[u,v]] of path.entries()){
      const k=r*(.89+.28*noise(i+seed));c.lineTo(k*u,k*v);
    }
    c.closePath();c.fillStyle=fill;c.fill();c.restore();
  }
  function halo(c,box,p,seed,green,still){
    const x=box.left+box.width*.5,y=box.top+box.height*.55;
    const color=green?'#98e5ab':'#ffc255',edge=green?'#33693f':'#9c4117';
    const r=(box.width+box.height)*.285;
    c.save();c.translate(x,y);c.scale(r/30,r/30);c.rotate((noise(seed)-.5)*.52);
    const f=still ? .5:p,alpha=cl(Math.min(f*9,(1-f)*3.6));
    c.globalAlpha*=alpha;
    for(let i=0;i<4;i++){
      const from=PI*(i*.5+.02)+f*.7,arc=PI*(.27+noise(i+seed)*.25);
      const pts=Array.from({length:18},(_,j)=>{
        const a=from+arc*j/17;
        const k=31+1.3*sin(a*4+seed)+noise(j+seed)*1.4+1.6*f;
        return [k*cos(a),k*.95*sin(a)];
      });
      c.shadowColor=color;c.shadowBlur=7;
      stroke(c,pts,4,edge,seed+i);c.shadowBlur=0;
      stroke(c,pts,3.3,color,seed+i);
      stroke(c,pts.slice(3,14),1.3,'#fff3c6',seed+i*2);
    }
    for(let j=0;j<10;j++){
      const a=noise(seed*13+j)*2*PI,r=31+noise(j+seed)*10+10*f;
      const w=1+4*noise(j*3+seed);
      glint(c,r*cos(a),r*sin(a)-f*6,w*(.45+sin(PI*cl(f*1.55-j*.057))),a*.18,j,j%2?color:'#fff6cf');
    }
    c.restore();
  }
  function cloud(c,x,y,r,seed,f){
    c.save();c.translate(x,y);c.rotate((noise(seed)-.5)*1.2+f*.53);
    const pts=Array.from({length:46},(_,i)=>{
      const a=i*PI*2/45,k=r*(.87+.09*sin(a*4+seed)+.11*sin(a*6+seed)+.06*noise(i+seed));
      return [k*cos(a),k*.76*sin(a)];
    });
    c.globalAlpha*=cl(1-f*f);c.fillStyle='#ba8753';c.beginPath();pts.forEach(p=>c.lineTo(...p));c.fill();
    stroke(c,pts,1.9,'#552b18',seed);
    stroke(c,pts.slice(23,42),2.7,'#f7cc8a',seed);
    for(let i=0;i<5;i++)slash(c,-r*.67+i*3,r*.45,4,-r*.31,.8,'#6b4027',i);
    c.restore();
  }
  function impact(c,t,seed=13){
    if(t<0||t>1000)return;
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      for(let i=0;i<12;i++){
        const j=seed+i+side*20,f=cl((t-67*noise(j))/(320+noise(j*2)*580));
        if(!f||f>=1)continue;
        const x=79+(i%4)*17+f*(50+noise(j)*83),y=13+55*f*f-(15+noise(j+4)*129)*f;
        const k=sin(PI*f);
        if(i<6)cloud(c,x,y,(10+17*noise(j+18))*k,j,f);
        else{
          c.save();c.translate(x,y);c.rotate(f*8+i*1.8);c.globalAlpha*=cl(k*2);
          slash(c,-11*k,0,24*k,0,6,'#502512',j);
          slash(c,-10*k,-1,19*k,0,3,'#e6ad61',j);
          c.restore();
        }
      }
      for(let i=0;i<5;i++){
        const f=cl((t-i*9)/370),a=(i-2)*.37+(noise(seed+i+side)-.5)*.21;
        const k=sin(f*PI);if(k<=.01)continue;
        c.save();c.rotate(a);const x=83+f*31,len=(24+noise(i+seed)*56)*k;
        slash(c,x,0,len,0,8*k,'#532511',i,2);slash(c,x,-1,len*.97,0,5*k,'#ffcd76',i,2);
        slash(c,x+7,5,len*.69,2,1.5*k,'#441f13',i*2,2);c.restore();
      }
      c.restore();
    }
  }
  function fire(c,x,y,h,w,seed,f){
    if(h<.5)return;
    const curl=sin(seed+f*7),pts=[[0,0],[-.7,-.06],[-1,-.22],[-.74,-.51],[-.47,-.36],[-.32,-.59],[.36*curl,-.77],[.9*curl,-1.1],[.53+.52*curl,-.82],[.61,-.48],[.94,-.61],[.81,-.33],[1,-.18],[.65,-.035],[0,0]];
    c.save();c.translate(x,y);c.rotate(.18*curl);
    for(const [k,col] of [[1,'#a33914'],[.87,'#f76a1a'],[.64,'#ffb93c'],[.39,'#fff1a1']]){
      const outline=pts.map(([a,b],i)=>[w*(a*k+.12*noise(seed+i)),h*b*k+(noise(i*3+seed)-.5)*1.5]);
      c.fillStyle=col;c.beginPath();outline.forEach(p=>c.lineTo(...p));c.closePath();c.fill();
      if(k===1)stroke(c,outline,1.6,'#712711',seed);
      if(k===.87)stroke(c,outline.slice(1,5),1.2,'#ffb44e',seed);
    }
    c.restore();
  }
  function hearth(c,t,width){
    // Separate, uneven clumps of flame travel across the two words.
    const tufts=[[-.91,33,14],[-.72,62,18],[-.56,23,9],[-.35,41,14],[-.27,21,9],
                 [.16,30,11],[.29,51,18],[.46,26,10],[.71,65,19],[.87,32,14]];
    tufts.forEach(([at,height,w],j)=>{
      const f=cl((t-85*noise(j)-j*21)/(625+noise(j+5)*190));
      if(!f||f>=1)return;
      const k=sin(f*PI),x=at*width;
      const y=-14-5*noise(j+1)+3*sin(j+f*7);
      fire(c,x,y,k*height*(.88+.12*sin(f*13+j)),w*(.38+.69*k),j*3,f);
      if(j%2===0)fire(c,x+10,y,k*17,8,j,f+.3);
    });
    for(let i=0;i<38;i++){
      const f=cl((t-370*noise(i+5))/(410+noise(31+i)*420));
      if(!f||f>=1)continue;
      const a=sin(f*PI),x=(noise(i+1)-.5)*width*2.1+sin(i+f*6)*11,y=-21-f*(45+noise(i*11)*76);
      slash(c,x,y,5*sin(i+6*f),-a*(4+12*noise(i)),a*3.6,i%2?'#ffe798':'#ff8723',i,1.6);
    }
  }
  // A single calligraphic mark tapers behind the card's departing spark.
  function flourish(c,x,y,u,v,p){
    if(p<=0||p>=1.55)return;
    const bend=Math.min(48,Math.hypot(u-x,v-y)*.23);
    const point=s=>[x+(u-x)*s+bend*sin(PI*s),y+(v-y)*s-bend*.55*sin(PI*s)];
    const start=Math.max(0,p-.55),end=cl(p);
    const trail=Array.from({length:21},(_,i)=>point(start+(end-start)*i/20));
    c.save();c.globalAlpha*=cl((1.55-p)*2);
    stroke(c,trail,10,'#2d673f',22);
    stroke(c,trail,7,'#89e79e',19);
    stroke(c,trail,3.2,'#fff6c4',17);
    for(let j=0;j<9;j++){
      const f=p-j*.107;if(f<0||f>.65)continue;
      const [a,b]=point(j*.107);
      glint(c,a+f*52*sin(j*88),b+f*24,8*sin(f*4.8),f,j);
    }
    glint(c,...point(end),14,1-p,27);c.restore();
  }
  return Object.freeze({stroke,flourish,slash,glint,halo,impact,hearth,noise,fire});
})();
