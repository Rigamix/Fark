// Match artwork only. Resolve the event before calling the painter.
// Geometry is local to a 48 unit die. A card takes the same marks at its top edge.
const FarkMarks=(()=>{
  'use strict';
  const {sin,cos,PI}=Math,tau=PI*2,cl=t=>Math.max(0,Math.min(1,t));
  const ink='#3a2016',cream='#fff1b0',butter='#ffca50',iron='#303039';
  const hash=n=>{const v=sin(3.11+n*91.31)*3791.33;return v-Math.floor(v);};
  const cards=Object.freeze({
    steady_hand:'steady',transmute:'sprout',fools_gold_f:'fool',cultivate:'sprout',bloom:'bloom',
    preserve:'honey',honeytrap:'honeycomb',slow_cook:'steam',retort:'riposte',reprisal:'reclaim',
    powder_keg:'blast',short_fuse:'fuse',sacrifice:'sacrifice',double_or_nothing:'coin',
    encore:'orbit',stargazer:'scroll',ill_omen:'eclipse',falling_star:'meteor',
    sleight:'shuffle',pickpocket:'purse',tamper:'tear',vanguard_f:'pennant'
  });
  const brands=Object.freeze({tithe:'coin',ward:'shield',snare:'rope',break:'skull',trade:'swap',
    fog:'mist',snuff:'snuff',quicksilver:'mercury'});
  const materials=Object.freeze({obsidian:'glass',jade:'sprout',jade2:'bloom',jade3:'bloom',amber:'honey',
    starstone:'sky',vagabond:'stride',crystal:'prism',silver:'polish',brass:'debt',lucky:'polish',
    grogs_tooth:'glass',mabels_thimble:'stitch',finnicks_palm:'palm',corvus_ledger_d:'ledger',
    brutus_shield:'shield',aldrics_square:'square',whispers_fang:'fang',ambrose_weight:'scales'});
  // Effects use scorer indices (the score list excludes branded faces).
  function awards(dice,result,effect){
    const seen=new Map();
    for(const e of result?.effects||[]){
      const die=dice[e.idx];
      if(!die)continue;
      if(e.type==='triple_bonus'){
        const ids=result.hand?.patterns?.find(p=>p.type==='kind'&&p.indices.includes(e.idx))?.indices||[e.idx];
        for(const i of ids)if(dice[i]&&effect(dice[i])?.mechanic==='triple_bonus')seen.set(dice[i],materials[dice[i].mat]||'honey');
      }else if(e.type==='single1_bonus'||e.type==='single5_bonus')seen.set(die,'prism');
    }
    for(const i of result?.hand?.wildIndices||[]){
      const die=dice[i];
      if(die&&effect(die))seen.set(die,materials[die.mat]||'sprout');
    }
    for(const d of dice){
      if(effect(d)?.mechanic==='starstone_bonus')seen.set(d,materials[d.mat]||'sky');
      else if(d.mat==='silver'&&(d.val===1||d.val===5))seen.set(d,'polish');
      else if(d.mat==='lucky'&&d.val===5)seen.set(d,'polish');
    }
    return [...seen];
  }
  function path(c,pts,fill,line=ink,width=1.45,close=true){
    c.beginPath();for(const p of pts)c.lineTo(...p);
    if(close)c.closePath();if(fill){c.fillStyle=fill;c.fill();}
    if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke();}
  }
  function line(c,pts,col,width){path(c,pts,null,col,width,false);}
  function oval(c,x,y,w,h,col,edge=null,angle=0){
    c.beginPath();c.ellipse(x,y,Math.abs(w),Math.abs(h),angle,0,tau);c.fillStyle=col;c.fill();
    if(edge){c.strokeStyle=edge;c.lineWidth=1.25;c.stroke();}
  }
  function at(c,x,y,r,s,draw){c.save();c.translate(x,y);c.rotate(r);c.scale(s,s);draw();c.restore();}
  function star(c,x,y,s,col=cream){
    at(c,x,y,-.1,s,()=>path(c,[[0,-1.22],[.19,-.21],[.88,0],[.22,.16],[.05,1.1],[-.19,.2],[-.95,.02],[-.2,-.2]],col,'#b75713',.07));
  }
  function light(c,x,y,r,col,a){
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=cl(a);
    const pool=c.createRadialGradient(x,y,0,x,y,r);
    pool.addColorStop(0,col);pool.addColorStop(1,col+'00');
    c.fillStyle=pool;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
  }
  function arc(c,r,y,k,a,b){
    return Array.from({length:29},(_,i)=>{
      const t=a+(b-a)*i/28;
      return [cos(t)*r,y+sin(t)*r*k+sin(t*2+.42)*1.2];
    });
  }
  function coin(c,x,y,t,r){
    at(c,x,y,-.36+.12*sin(t*8),r,()=>{
      const w=2+6*Math.abs(cos(t*7));
      oval(c,-1,1,w+.5,9,'#985017',ink);oval(c,0,0,w,8.3,'#e29522','#753a12');
      oval(c,0,-.3,w*.8,6.4,'#ffcb51','#a96218');
      c.scale(w/8,1);
      path(c,Array.from({length:10},(_,i)=>{const a=i*PI/5,r=i%2?2.2:5;return [sin(a)*r,-cos(a)*r];}),cream,'#b46712',.95);
      line(c,[[-6,-4],[-3,-7],[1,-7.5]],'#fff3b2',1.45);
    });
  }
  function payday(c,t,kind){
    const loss=kind==='debt',n=kind==='coin'?2:3;
    for(let i=0;i<n;i++){
      const f=cl((t-.1*i)*1.31);if(!f||f>=1)continue;
      const a=i-(n-1)/2,x=a*(9+13*f),y=loss?f*f*35-3:-10-34*sin(f*PI)-10*f;
      c.save();c.globalAlpha*=cl((1-f)*4);
      oval(c,x,14,6,1.8,'#30120766');coin(c,x,y,f+i*.23,.93*cl(f*7));
      if(!loss)star(c,x+5,y-6,4*sin(f*PI));c.restore();
    }
  }
  function glass(c,t,kind,palette){
    const hot=kind==='sacrifice';
    if(hot)light(c,0,1,54,'#ff7425',sin(cl(t*1.7)*PI)*.66);
    for(let i=0;i<12;i++){
      const a=i*2.4,r=hash(i+1),f=cl((t-r*.1)*1.14);if(!f||f===1)continue;
      const dist=(12+34*r)*(1-(1-f)**3),x=cos(a)*dist,z=sin(a)*dist*.59+7;
      const y=z-(34+23*hash(i+3))*Math.abs(sin(f*PI*1.45))*(1-f);
      const k=(.53+.69*hash(i+8))*cl((1-f)*4)*cl(f*12);
      oval(c,x,z+6,6*k,2*k,'#200f0970');
      at(c,x,y,a+f*(i%2?5:-4),k,()=>{
        const gem=i%4!==0;
        const colors=palette||(hot?['#681d16','#ba4531','#ffc784']:['#231b30','#615271','#baa0c9']);
        if(gem){
          path(c,[[-7,0],[-4,-7],[5,-5],[8,2],[1,7]],colors[0],'#190f12',1.8);
          path(c,[[-6,0],[-4,-6],[5,-5],[1,0]],colors[1],null);
          path(c,[[5,-5],[7,2],[1,6],[1,0]],colors[2],null);
          line(c,[[-4,-6],[1,0],[5,-4]],'#ffe6cd',.85);
        }else path(c,[[0,-6],[2,1],[-1,5],[-2,-1]],butter,'#813c15',1);
      });
    }
  }
  function grow(c,t,bloom){
    const k=1-(1-cl(t*1.6))**3;
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      const vine=u=>[12+16*sin(u*2)+3*sin(u*7+t*4)*u,22-53*u];
      const stem=Array.from({length:19},(_,j)=>vine(k*j/18));
      line(c,stem,'#273019',3.4);line(c,stem,'#aec155',1.65);
      for(let j=0;j<5;j++){
        const u=.24+j*.172,s=cl((k-u)*6);
        if(s===0)continue;
        const [x,y]=vine(u);
        at(c,x,y,(j%2?-.87:.85)+.19*sin(t*7+j),s,()=>{
          path(c,[[0,0],[-4,-6],[-3,-10],[2,-15],[4,-8],[3,-3]],j%2?'#84ae54':'#508046','#26371c');
          line(c,[[0,-1],[0,-7],[2,-12]],'#d4dc79',1.2);
        });
      }
      const [x,y]=vine(k);
      if(bloom&&k>.8)at(c,x,y,t*.8,cl(5*k-4),()=>{
        for(let i=0;i<5;i++){c.rotate(tau/5);oval(c,0,-5,3.3,5.6,'#fff2bf','#764419');}
        oval(c,0,0,3,3,'#f6ab29',ink);
      });
      else star(c,x,y,4.5*k);
      c.restore();
    }
  }
  function shine(c,t,kind){
    const prism=kind==='prism',orbit=kind==='orbit',polish=kind==='polish';
    const color=polish?'#ecf6fe':prism?'#a2fbff':cream;
    if(!polish)light(c,0,-15,44,prism?'#72dfff':'#ffd15d',.27*sin(PI*t));
    const points=[];
    for(let i=0;i<(polish?2:5);i++){
      const f=cl(1.38*t-i*.09);
      const a=orbit?i*1.257+4*t:i*1.9+t*.48;
      const x=polish?21-41*f:cos(a)*(19+10*f);
      const y=polish?-19-6*i:-16-27*f+sin(a)*12;
      points.push([x,y]);
      if(f>0&&f<1){
        if(i&&kind==='sky')line(c,points.slice(-2),'#ffdf8a99',.9);
        if(prism)line(c,[[x*.7,y+12],[x,y],[x+2,y-4]],i%2?'#dbbdff':'#84eaff',2);
        if(polish)line(c,[[x-9,y+3],[x,y],[x+9,y-2]],'#cee2ef',2);
        star(c,x,y,(i%2?5:8)*sin(PI*f),color);
      }
    }
  }
  function fluid(c,t,kind){
    const silver=kind==='mercury',f=sin(PI*t);
    const base=silver?'#8796aa':'#d47718',edge=silver?'#303d4c':'#6a3411';
    const h=silver?'#f4ffff':'#ffe593';
    light(c,0,7,34,silver?'#bddaff':'#ff9f20',.3*f);
    c.save();c.rotate(silver?-.28+.22*sin(6*t):.09);
    const curve=Array.from({length:45},(_,i)=>{
      const a=-.58+4.25*i/44;
      return [(26+3*f)*cos(a),3+14*sin(a)+sin(i*.29-10*t)*2];
    });
    const start=Math.floor(39*cl((t-.63)*2.8)),end=3+Math.floor(42*cl(t*4.1));
    const sweep=curve.slice(start,end);
    line(c,sweep,edge,7);line(c,sweep,base,4.8);
    line(c,sweep.map(([x,y])=>[x,y-1]),h,1.45);
    if(silver){
      const [x,y]=sweep.at(-1);
      oval(c,x,y,4.7,4.3,base,edge);oval(c,x-1,y-1,2,1.4,h);
      star(c,x-3,y-2,7*f,'#fff');
    }else{
      for(const i of [10,18,27,33]){
        if(i<=start||i>=end-1)continue;
        const [x,y]=curve[i],d=(7+14*hash(i))*cl(t*2-.21)*f;
        if(d<1)continue;
        line(c,[[x,y+2],[x+.3,y+d]],edge,5);
        oval(c,x,y+d,3.2,4,base,edge);
        line(c,[[x,y+1],[x,y+d]],base,3.1);oval(c,x-1,y+d,1,1.8,h);
      }
    }
    for(const side of [-1,1])for(let j=0;j<3;j++){
      const k=(t+.29*j)%1,x=side*(22+sin(PI*k)*(8+j*2)),y=12-41*k;
      const r=sin(PI*k)*(j===0?4:2.8);
      oval(c,x,y,r,r*1.27,base,edge,.3);oval(c,x-.2*r,y-.4*r,r*.5,r*.34,h);
    }
    c.restore();
  }
  function smoke(c,t,kind){
    const warm=kind==='steam',fog=kind==='mist';
    if(!fog&&!warm){
      path(c,[[-5,8],[-6,-12],[0,-15],[6,-12],[5,8]],'#f3d398');
      line(c,[[0,-13],[1,-19]],ink,2);
      if(t<.4)at(c,1,-19,.35,cl(1-t*2.5),()=>path(c,[[-4,0],[-6,-6],[3,-18],[2,-10],[6,-5],[3,0]],'#ffae23','#a0451e'));
    }
    for(let i=0;i<(fog?7:3);i++){
      const f=cl(t*1.28-i*.042);if(!f||f===1)continue;
      const x=fog?(i-3)*6+sin(i+f*5)*6:7*(i-1)+7*sin(i+f*6);
      const y=fog?-6-20*f+7*sin(i*2):-16-32*f;
      const r=(fog?14:7)*sin(PI*f)**.55;
      c.save();c.globalAlpha*=warm ? .62 : .84;
      if(fog)oval(c,x,y,1.36*r,r,'#8395a2','#3d4652');
      const spiral=Array.from({length:24},(_,i)=>{
        const a=i/23*6.8+2*f,d=r*(1-i/26);return [x+d*cos(a),y+d*sin(a)];
      });
      line(c,spiral,warm?'#f6ddad':'#58606a',3.5);
      line(c,spiral.slice(0,19),warm?'#fff8e4':'#d5d8ce',1.9);c.restore();
    }
  }
  function rope(c,t){
    const k=cl(t*2.2),r=38-17*k+sin(t*19)*2;
    const cord=pts=>{
      line(c,pts,'#441c0d',6);line(c,pts,'#b54221',3.9);
      for(let i=1;i<pts.length;i+=2){
        const [x,y]=pts[i];line(c,[[x-1,y-1.5],[x+1,y+1]],'#ff9e57',1.2);
      }
    };
    c.save();c.rotate(-.22);
    cord(arc(c,r,1,.46,0,tau));
    at(c,r-1,0,.48,.88,()=>{
      cord(arc(c,10,-16,1.47,0,tau));
      cord([[0,0],[2,8],[11,14],[12,20]]);oval(c,0,0,5,4,'#c24421',ink);
    });
    c.restore();
  }
  function blade(c,t,kind){
    const flip=kind==='swap'||kind==='stride',k=cl(t*2.2);
    const torn=kind==='tear';
    if(torn){
      const points=[[-18,-25],[-8,-12],[-13,-10],[1,-2],[-3,3],[11,8],[8,11],[19,21]];
      const cut=points.slice(0,2+Math.floor(6*k));
      line(c,cut,'#491a12',6);line(c,cut,'#ffbe78',2.4);
    }
    for(const side of [-1,1]){
      c.save();c.scale(side,side);
      if(flip){
        const x=28*(k-1),y=kind==='stride'?16:-14;
        path(c,[[x-19,y],[x+7,y-4],[x+5,y-10],[x+23,y-1],[x+8,y+8],[x+8,y+3]],side===1?'#f8d482':'#99bfac');
      }else{
        for(let i=0;i<3;i++){
          const a=.55*(i-1)+.3,r=20+k*6;
          at(c,cos(a)*r,sin(a)*r,a,1,()=>path(c,[[0,0],[5,-2],[17-i*3,0],[6,1.5]],torn?'#d45933':cream,ink,1));
        }
      }
      c.restore();
    }
  }
  // Reuse the shop painter's art. The ink silhouettes work during a cold load.
  const art={};
  function badge(c,id){
    if(typeof Image==='undefined'||typeof ENCH_ICON_DIR==='undefined')return false;
    if(!art[id]){
      art[id]=new Image();
      art[id].src=ENCH_ICON_DIR+id+'.png';
    }
    const img=art[id];
    if(!img.naturalWidth)return false;
    const h=37,w=h*img.naturalWidth/img.naturalHeight;
    c.drawImage(img,-w/2,-h/2,w,h);return true;
  }
  function crest(c,t,kind){
    const k=cl(t*5),f=sin(t*PI);
    at(c,4,-18-12*f,-.26+.3*t,k,()=>{
      if(kind==='shield'){
        if(badge(c,'ward')){
          light(c,9,-10,16,'#ffd978',f*.6);star(c,10,-11,10*f);return;
        }
        const pts=[[-15,-12],[0,-16],[15,-12],[14,1],[11,9],[2,16],[0,17],[-10,10],[-14,2]];
        path(c,pts,'#e1a34a',ink,2);path(c,pts.map(p=>p.map(n=>n*.8)),'#547599','#654019');
        path(c,[[0,-12],[11,-9],[10,0],[7,7],[0,13]],'#32485f',null);
        line(c,[[-9,-1],[0,-10]],'#aed5e6',2);
        light(c,10,-9,18,'#ffe383',f*.55);star(c,10,-9,f*11);
      }else if(kind==='pennant'){
        line(c,[[-8,18],[-8,-16]],ink,4);line(c,[[-8,18],[-8,-16]],'#f4c67b',2);
        path(c,[[-6,-15],[6,-12],[17,-15+4*sin(t*11)],[12,-6],[16,0],[-6,1]],'#a23820');star(c,2,-7,5);
      }else if(kind==='eclipse'){
        oval(c,0,0,15,15,'#d1bded',iron);
        oval(c,6*cos(t*5),-3,12,12,'#32243c');star(c,-13,1,7*f);
      }else if(kind==='skull'){
        if(badge(c,'break'))return;
        oval(c,0,0,11,10,'#ebd7b0',ink);path(c,[[-6,7],[-6,13],[6,13],[6,7]],'#ebd7b0',ink,1.5,false);
        for(const side of [-1,1]){oval(c,side*5,1,3,4,ink);line(c,[[side*2,10],[side*2,13]],ink,1.5);}
        path(c,[[0,4],[-1,6],[1,6]],ink);
      }
    });
  }
  function relic(c,t,kind){
    const k=cl(t*3.6),f=sin(t*PI);
    if(kind==='scales'){
      at(c,0,8,0,k,()=>{
        line(c,[[0,10],[0,-15]],ink,5);line(c,[[0,10],[0,-15]],butter,2);
        at(c,0,-11,sin(t*10)*.54*(1-t),1,()=>{
          line(c,[[-18,0],[18,0]],ink,5);line(c,[[-18,0],[18,0]],butter,2);
          for(const x of [-16,16]){
            line(c,[[x-7,12],[x,0],[x+7,12]],ink,2);
            path(c,[[x-9,11],[x+9,11],[x+4,16],[x-4,16]],butter);
          }
          oval(c,0,0,4,4,cream,ink);
        });
      });
    }else if(kind==='ledger'){
      at(c,0,-9-13*f,-.13,k,()=>{
        path(c,[[-13,-14],[11,-14],[14,13],[-13,16]],'#5b2923');
        path(c,[[-10,-12],[10,-13],[11,11],[-10,13]],'#efcd89');
        for(let i=0;i<3;i++)line(c,[[-6,-6+6*i],[-6+13*cl(t*3-i*.5),-7+6*i]],ink,1.7);
        star(c,11,-9,10*f);
      });
    }else if(kind==='stitch'){
      const x=45*cl(1.45*t)-22;
      for(let i=-20;i<x;i+=6)line(c,[[i,13],[i+4,10]],cream,2.5);
      at(c,x,11+3*sin(t*21),.52,1,()=>{
        path(c,[[-2,0],[-1,-19],[1,-23],[2,-21],[1,0],[0,8]],'#dfebea',iron,1);
        line(c,[[0,-19],[-8,-16],[-13,-10],[-18,-11]],'#ffae46',2.4);
      });
    }else if(kind==='square'){
      for(let i=0;i<4;i++)at(c,0,0,i*PI/2+.4*(1-k),1.3-.3*k,()=>{
        line(c,[[-9,-21],[-21,-20],[-21,-8]],ink,5);
        line(c,[[-9,-21],[-21,-20],[-21,-8]],'#bce29c',2.6);
      });
    }else if(kind==='fang'){
      const y=-23+18*k-6*sin(PI*k);
      for(const side of [-1,1])at(c,11*side,y,.18*side,k,()=>{
        path(c,[[-6,-11],[6,-11],[5,-1],[0,12],[-4,1]],'#fff1d1',ink,2);
        path(c,[[0,12],[-3,3],[2,5]],'#c54823',null);
      });
      if(k===1)line(c,[[-16,12],[6,6],[18,1]],'#9b251b',3*f);
    }else{
      for(const side of [-1,1])coin(c,side*(10+20*k),-7-18*f,t,.8);
    }
  }
  // Stage the first movement on the card illustration. Let the silhouette
  // travel only as far as its neighbours allow on the three-card shelf.
  function cutpurse(c,t){
    const hop=sin(cl(t*1.5)*PI),k=cl(t*7),jump=cl((t-.13)*1.36);
    oval(c,-5,14,19,4,'#29160857');
    at(c,-6,1-hop*7,-.2-.18*hop,k,()=>{
      path(c,[[-5,-8],[-14,-19],[-7,-17],[-3,-20],[3,-16],[12,-19],[6,-8],
        [14,0],[15,8],[11,14],[2,16],[-10,15],[-16,10],[-17,2],[-12,-5]],'#744026',ink,2);
      path(c,[[-5,-7],[-13,1],[-13,9],[-6,13],[1,14],[7,11],[8,3],[3,-6]],'#a56539',null);
      path(c,[[-4,-6],[-10,1],[-11,7],[-7,3]],'#d79952',null);
      line(c,[[4,-6],[9,0],[9,7]],'#61301d',1.4);
      line(c,[[-7,-10],[6,-8],[10,-10],[13,-7],[10,-5],[6,-9],[15,3]],ink,3.5);
      line(c,[[-7,-10],[6,-8],[10,-10],[13,-7],[10,-5],[6,-9],[15,3]],'#edba63',1.7);
      oval(c,15,4,1.9,2.7,'#e79a45',ink);
    });
    if(!jump)return;
    const x=-6+33*jump,y=-13-36*sin(jump*PI)+19*jump;
    const trail=Array.from({length:8},(_,i)=>{
      const f=Math.max(0,jump-i*.015);return [-6+33*f,-13-36*sin(PI*f)+19*f];
    });
    line(c,trail,'#f9d38f',1.4);coin(c,x,y,jump,1.38*cl(jump*8));star(c,x+5,y-6,6*sin(jump*PI));
  }
  function falseGold(c,t){
    const k=cl(t*5),split=cl((t-.31)*3.3),lift=sin(PI*t);
    oval(c,0,13,19-6*lift,4,'#32170b60');
    for(const side of [-1,1])at(c,side*12*split,-5-17*lift+split*split*10,side*split*.49,k,()=>{
      const seam=[[0,-18],[-4,-8],[2,-6],[-3,1],[3,4],[-1,12],[0,18]];
      const rim=Array.from({length:15},(_,i)=>{
        const a=i*PI/14;return [side*17*sin(a),18*cos(a)];
      });
      path(c,seam.concat(rim),'#d37a1b','#582f12',2);
      line(c,rim.slice(1,-1).map(([x,y])=>[x*.88,y*.88]),'#ffd55d',3.4);
      line(c,rim.slice(8,13).map(([x,y])=>[x*.94,y*.94]),'#fff2a0',1.8);
      if(split)line(c,seam,side===1?'#ffe98b':ink,1.9);
      c.scale(side,1);
      line(c,[[3,-5],[6,-8],[9,-6]],'#69300c',2);
      path(c,[[4,2],[10,-1],[6,7],[3,9]],'#743413','#72330c',1);
      line(c,[[5,3],[8,1]],'#ffdf80',1.6);
    });
    for(let i=0;i<5;i++)star(c,(i%2?1:-1)*(18+10*split),-10-i*7,6*sin(split*PI));
  }
  function sleight(c,t){
    const phase=cl((t-.06)*1.35),a=PI*(.05+phase*1.08);
    const k=cl(t*6),lift=12*sin(t*PI);
    oval(c,0,9,25,5,'#160f0945');
    for(const s of [-1,1]){
      const motion=arc(c,32,-lift,.42,a-1.2,a);
      c.save();c.scale(s,1);
      line(c,motion,'#3f241ad9',3.1);
      line(c,motion.slice(5),'#f8d292',1.7);
      line(c,motion.slice(15).map(([x,y])=>[x*1.12,y-2]),'#ffe8c2',1);c.restore();
    }
    for(const s of [-1,1]){
      at(c,18*s*cos(a),-lift+s*11*sin(a),s*(.46-.9*phase),k*(1+s*.13*sin(a)),()=>{
        path(c,[[-10,-15],[8,-15],[11,-13],[10,12],[8,15],[-9,15],[-11,12],[-11,-13]],'#ad7442',ink,2);
        path(c,[[-9,-14],[8,-14],[10,-12],[9,11],[7,13],[-9,13],[-10,10],[-10,-12]],'#ffe4ac',null);
        const color=s>0?'#992f22':'#312123';
        if(s>0)path(c,[[0,-8],[5,0],[0,7],[-6,0]],color,null);
        else{
          path(c,[[0,-8],[-6,0],[-6,3],[-3,5],[0,3],[3,5],[6,3],[6,0]],color,null);
          path(c,[[0,2],[-3,8],[3,8]],color,null);
        }
        for(const j of [-1,1])oval(c,j*7,j*10,1.4,1.5,color);
      });
    }
  }
  function duel(c,t,reclaim){
    const strike=cl((t-.06)*4.7),bounce=sin(PI*cl((t-.27)*4));
    const k=cl(t*6),open=1-strike+.13*bounce;
    oval(c,0,14,19,3,'#23100650');
    for(const s of [-1,1]){
      at(c,s*(17+open*9),7,-s*(.7-1.2*open),k,()=>{
        line(c,[[0,-3],[0,13]],ink,7);line(c,[[0,-3],[0,13]],'#8c4830',4);
        oval(c,0,13,3.2,3.2,'#e6b661',ink);
        path(c,[[-4,-3],[-3,-31],[0,-42],[4,-29],[4,-4]],'#89939d',iron,1.8);
        path(c,[[-3,-4],[-2,-30],[0,-40],[0,-5]],'#fff1cd',null);
        path(c,[[-10,-7],[-6,-4],[6,-4],[10,-7],[9,-1],[2,1],[-8,0]],reclaim?'#ddb067':'#c7d0ce',ink);
      });
    }
    const f=sin(PI*cl((t-.23)*2.25));
    if(reclaim&&t>.47)coin(c,0,-16-17*sin((t-.47)*5),t,cl((t-.47)*7));
    if(f>.01){
      light(c,0,-12,31,'#ffae37',.62*f);star(c,0,-12,15*f);
      for(let i=0;i<6;i++){
        const a=i*2.4,r=12+12*bounce;
        at(c,cos(a)*r,-12+sin(a)*r,a,f,()=>path(c,[[0,0],[7,-2],[13,1],[3,1]],butter,'#973510',.8));
      }
    }
  }
  function keg(c,t,seed){
    const f=cl(t*1.9),flare=sin(PI*f),lift=sin(PI*t);
    oval(c,0,12,25*lift,6*lift,'#23100660');
    if(flare>0){
      light(c,0,-4,44,'#ff9825',.72*flare);
      const points=Array.from({length:18},(_,i)=>{
        const a=i*PI/9,r=(i%2?10:22+12*hash(i+seed))*flare;
        return [cos(a)*r,-3+sin(a)*r];
      });
      path(c,points,'#ee691c','#772b13',1.6);
      path(c,points.map(([x,y])=>[x*.7,y*.7]),'#ffdb60',null);
      star(c,0,-4,14*flare);
    }
    for(let i=0;i<6;i++){
      const h=hash(i+seed),e=cl((t-h*.14)*1.17);
      if(!e||e>=1)continue;
      const a=i*2.4+hash(seed)*2.1,x=cos(a)*(12+24*e),y=sin(a)*(10+15*e)-37*e*e;
      const s=(.6+h*.5)*sin(PI*e)**.7;
      at(c,x,y,a+.75*e,s,()=>{
        path(c,[[-9,0],[-9,-5],[-5,-9],[-1,-8],[3,-11],[8,-8],[8,-3],[11,0],[10,5],[6,8],[1,7],[-4,9],[-9,6],[-11,2]],
          i%2?'#865939':'#704433','#512819',1.3);
        path(c,[[-9,2],[-8,-4],[-4,-7],[0,-6],[3,-9],[7,-6],[7,-3],[4,-4],[2,0],[-2,-2],[-5,2],[-5,6]],
          e<.38?'#f6ae56':'#bd8f62',null);
        line(c,[[-7,-3],[-4,-6],[-1,-5]],'#efce93',1.2);
      });
      const u=cl(e*1.3);
      at(c,cos(a)*u*(26+18*h),12*u-51*sin(PI*u)+sin(a)*26*u,a+u*5,
        cl((1-u)*4)*cl(u*7),()=>path(c,[[0,0],[7,-3],[10,-1],[7,1],[9,3]],i%2?butter:'#b4642e','#68300c',1));
    }
  }
  function skyScroll(c,t){
    const k=1-(1-cl(t*2.2))**3;
    const trail=Array.from({length:35},(_,i)=>{
      const f=k*i/34;
      return [-28+57*f,6-38*f-9*sin(PI*f*1.26)+2*sin(5*t+4*f)];
    });
    if(!k)return;
    line(c,trail,ink,18*k);
    line(c,trail,'#263056',15*k);
    line(c,trail.map(([x,y])=>[x,y-5*k]),'#565a8d',2*k);
    light(c,0,-23,36,'#5f8bfd',.35*sin(t*PI));
    at(c,...trail[0],-.65,k,()=>{
      oval(c,-2,1,5,9,'#4c4872',ink);oval(c,-3,1,2,6,'#171e39');
    });
    let prev;
    for(let i=0;i<6;i++){
      const p=trail[4+i*6],u=cl((t-.036*i)*5);
      const point=[p[0],p[1]+(i%2?4:-2)];
      if(prev&&u)line(c,[prev,point],'#e1d79b',.92);
      star(c,...point,(i%2?4:7)*u*(1+.22*sin(17*t+i*2)),i%2?'#fffcee':cream);
      if(u>.75)oval(c,p[0]-4,p[1]+(i%2?-4:5),.9,1,cream);
      prev=point;
    }
  }
  function paint(c,kind,t,still,palette,seed=0){
    c.lineJoin='round';c.lineCap='round';
    if(!still)c.globalAlpha*=cl(t*11)*cl((1-t)*4.6);
    switch(kind){
      case 'scales':case 'ledger':case 'stitch':case 'square':case 'fang':case 'palm':return relic(c,t,kind);
      case 'blast':return keg(c,t,seed);
      case 'glass':case 'sacrifice':return glass(c,t,kind,palette);
      case 'scroll':return skyScroll(c,t);
      case 'purse':return cutpurse(c,t);
      case 'fool':return falseGold(c,t);
      case 'shuffle':return sleight(c,t);
      case 'sprout':case 'bloom':return grow(c,t,kind==='bloom');
      case 'sky':case 'prism':case 'polish':case 'orbit':return shine(c,t,kind);
      case 'honey':case 'mercury':return fluid(c,t,kind);
      case 'honeycomb':
        for(const s of [-1,0,1]){
          at(c,s*13,-19-6*(s===0)-7*sin(t*PI),.2,cl(t*6),()=>{
            path(c,arc(c,8,0,1,0,tau).filter((_,i)=>i%5===0),'#ef9927','#753506');
            oval(c,-2,-2,2.8,1.6,cream);
          });
        }return;
      case 'debt':case 'coin':return payday(c,t,kind);
      case 'mist':case 'snuff':case 'steam':return smoke(c,t,kind);
      case 'shield':case 'skull':case 'pennant':case 'eclipse':return crest(c,t,kind);
      case 'rope':return rope(c,t);
      case 'meteor':case 'fuse':{
        const x=-32+t*61,y=-36+35*t*t;
        const tail=Array.from({length:14},(_,i)=>[x-i*2.7,y-i*2+.05*i*i+sin(i+t*12)]);
        line(c,tail,kind==='fuse'?ink:'#6886bc',3.3);line(c,tail,butter,1.4);
        light(c,x,y,17,kind==='fuse'?'#ff8327':'#b2ceff',.86);star(c,x,y,kind==='fuse'?6:11);return;
      }
      case 'steady':
        for(const s of [-1,1])at(c,s*(34-10*cl(4*t)),0,s===1?0:PI,1,()=>{
          line(c,[[-4,-14],[2,-14],[3,14],[-4,14]],iron,5);
          line(c,[[-4,-14],[2,-14],[3,14],[-4,14]],'#fff5d9',2.3);
        });return;
      case 'riposte':case 'reclaim':return duel(c,t,kind==='reclaim');
      case 'tear':case 'stride':case 'swap':return blade(c,t,kind);
      default:throw new Error('Unknown table artwork '+kind);
    }
  }
  // Use one transparent surface. Freeze a payout at its origin when the keep
  // removes the die, follow a rolling mesh or a rebuilt card when requested.
  const chips={
    obsidian:['#231b30','#615271','#baa0c9'],jade:['#1e472c','#559451','#bade88'],
    silver:['#384352','#82909c','#e9eff9'],amber:['#87360f','#cf6b13','#ffd261'],
    starstone:['#222939','#365786','#a9cfef'],bone:['#6a4331','#d7a76b','#ffeac0']
  };
  let layer,ctx,owner;
  const active=new Set();
  function box(el,root){
    const r=_effectBounds(el),b=root.getBoundingClientRect();
    if(!r||!b.width||!b.height)return;
    const flag=el.id==='pScore'||el.id==='oScore';
    // Leave the numerals clear, even with a five-digit bank on a tiny screen.
    const x=flag?(el.id==='pScore'?b.right-.213*b.width:b.left+.213*b.width):r.left+r.width/2;
    return {x:(x-b.left)/b.width,y:(r.top+r.height/2-b.top)/b.height,
      w:r.width/b.width,h:r.height/b.height};
  }
  function render(root){
    if(!layer||!active.size)return;
    const w=root.clientWidth,h=root.clientHeight;
    if(!w||!h)return;
    const now=_cues.now();
    let dirty=false;
    for(const item of active){
      if(!item.valid()||now>=item.end){active.delete(item);dirty=true;continue;}
      if(now<item.start)continue;
      if(item.follow){
        const anchor=item.follow();
        if(!anchor?.isConnected){active.delete(item);dirty=true;continue;}
        const b=box(anchor,root);
        if(b&&(b.x!==item.b.x||b.y!==item.b.y||b.w!==item.b.w||b.h!==item.b.h)){
          item.b=b;dirty=true;
        }
      }
      if(item.t==null||!item.still){
        item.t=item.still ? .45 : (now-item.start)/(item.end-item.start);
        dirty=true;
      }
    }
    const dpr=Math.min(2,window.devicePixelRatio||1);
    if(layer.width!==Math.round(w*dpr)||layer.height!==Math.round(h*dpr)){
      layer.width=Math.round(w*dpr);layer.height=Math.round(h*dpr);dirty=true;
    }
    if(!dirty)return;
    const c=ctx;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
    const centerBusy=root.classList.contains('coin-reading')||
      root.querySelector('#hot-ov.flash,#bust-ov.flash');
    for(const item of active){
      if(item.t==null)continue;
      const b=item.b,card=item.card;
      const size=Math.min(w/325,Math.max(.64*w/390,card?b.w*w/77:b.w*w/50));
      const strength=item.kind==='blast'&&!card ? .78 : 1;
      const x=b.x*w,y=b.y*h+(card?(item.actor==='o'?1:-1)*b.h*h*.10:0);
      const s=strength*Math.min(size,Math.max(.6*size,(Math.min(x,w-x)-1)/38));
      c.save();
      try{
        if(centerBusy&&!card&&b.y>.22&&b.y<.78){
          // Leave the word or toss in charge at the centre of the table.
          const fade=cl((item.t-.06)*5);
          c.globalAlpha*=1-.97*fade;
        }
        c.translate(x,y);
        if(item.fracture){
          const k=b.w*w/48;
          c.scale(k,k);FarkFracture.paint(c,item.fracture,item.t,item.palette||chips.bone);continue;
        }
        c.scale(s,s);
        paint(c,item.kind,item.t,item.still,item.palette,item.seed);
      }finally{c.restore();}
    }
  }
  function mount(root){
    if(layer)return;
    layer=document.createElement('canvas');layer.id='tableMarks';layer.setAttribute('aria-hidden','true');
    layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:78;pointer-events:none';
    ctx=layer.getContext('2d');
    if(!ctx){layer=null;return;}
    root.appendChild(layer);owner=G;
    _cues.play({duration:Infinity,valid:()=>G===owner&&!owner?._endMatchFired&&root.isConnected,
      paint(){render(root);return active.size>0;},
      cleanup(){layer?.remove();layer=ctx=owner=null;active.clear();}});
  }
  function capture(el){
    try{return box(el,document.getElementById('screen-match'));}catch(e){return null;}
  }
  function play(kind,el,opts={}){
    try{
      if(!G||window.FKFX?.on===false||G._endMatchFired||!kind||!el||_currentScreen!=='match')return false;
      const root=document.getElementById('screen-match'),origin=opts.origin||box(el,root);
      if(!origin)return false;
      // Re-selecting an end die reinforces its flag without stacking two.
      if(kind==='pennant'&&!opts.card)for(const item of active){
        if(item.flag===el&&item.valid())return true;
      }
      if(active.size>=16)return false;
      if(opts.card)for(const item of active){
        if(item.card&&item.kind===kind&&item.actor===opts.actor&&Math.abs(item.b.x-origin.x)<.02
          &&_cues.now()-item.start<360&&item.valid())return true;
      }
      const still=_quietMotion(),start=_cues.now()+(still?0:opts.delay||0);
      const end=start+(still?560:opts.duration||980);
      mount(root);
      if(!layer)return false;
      const palette=opts.material&&(chips[opts.material]||chips[materials[opts.material]==='bloom'?'jade':'bone']);
      active.add({kind,fracture:opts.fracture,seed:Math.floor(origin.x*120),actor:opts.actor,card:opts.card,b:origin,still,start,end,
        flag:kind==='pennant'&&!opts.card?el:null,follow:opts.follow,valid:_tableValid(),palette});
      return true;
    }catch(e){console.warn('Table effect',kind,e);return false;}
  }
  function card(actor,id,slot){
    const kind=cards[id];
    if(!kind||id==='double_or_nothing')return false;
    const find=()=>_liveCard(actor,id,slot);
    try{return play(kind,find(),{actor,card:true,follow:find});}catch(e){return false;}
  }
  function snuffed(lane){
    // No chip exists for this seat. Use the same projected gap as the lane marker.
    try{
      const table=document.getElementById('screen-match'),rect=table.getBoundingClientRect();
      const b=D3X._seatBounds(lane,rect);
      if(!b||!rect.width||!rect.height)return false;
      // Five dice can spread out to fill six seats. If the gap closed, put
      // the extinguished wick on the rail below its lane, clear of other marks.
      const n=G.matchOppDice?.length||6,step=rect.width/n;
      const x=Math.max(b.w/2,Math.min(rect.width-b.w/2,b.cx));
      const crowded=(G.oppDice||[]).some(d=>{
        const r=_effectBounds(d.el);
        return r&&Math.abs(r.left+r.width/2-rect.left-x)<(r.width+b.w)*.47;
      });
      const size=crowded?Math.min(step*.57,b.w):b.w;
      const y=crowded?b.cy+Math.max(b.h,step*.87):b.cy;
      return play('snuff',table,{origin:{x:(crowded?(lane+.5)*step:x)/rect.width,
        y:Math.min(y,rect.height-size)/rect.height,w:size/rect.width,h:size/rect.height}});
    }catch(e){return false;}
  }
  function commit(ev){
    if(ev.preview)return;
    try{
      const dice=ev.resolved.dice||ev.sel;
      const effects=awards(dice,ev.resolved,_dieEffect);
      const bloom=ev._bsEffects.some(e=>e.source==='bloom'&&e.amount>0);
      const seen=new Map(effects);
      if(bloom)for(const d of ev.jade)seen.set(d,'bloom');
      for(const [i,[d,kind]] of [...seen].entries())play(kind,d.el,{delay:i*48});
      const ids=new Set(ev._bsEffects.map(e=>e.source));
      if(ev.wildJade.length&&(ev.actor==='p'?G.pF:G.oF)?.some(c=>c.id==='cultivate'&&!c.broken))ids.add('cultivate');
      for(const id of ids)card(ev.actor,id);
      FarkScoreInk.commit(ev,seen);
    }catch(e){console.warn('Keep effects',e);}
  }
  return Object.freeze({cards,brands,materials,awards,capture,play,card,snuffed,commit,paint});
})();
if(typeof module!=='undefined')module.exports=FarkMarks;
