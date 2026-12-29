// Match artwork only. Resolve the event before calling the painter.
// Geometry is local to a 48 unit die. Card prints and die faces each own their own local coordinates.
const FarkMarks=(()=>{
  'use strict';
  const {sin,cos,PI}=Math,tau=PI*2,cl=t=>Math.max(0,Math.min(1,t));
  const ink='#3a2016',cream='#fff1b0',butter='#ffca50',iron='#303039';
  const hash=n=>{const v=sin(3.11+n*91.31)*3791.33;return v-Math.floor(v);};
  const cards=Object.freeze({
    newtons_cradle:'cradle',magnet:'magnet',lucky_dip:'dip',domino:'domino',
    juggler:'juggle',counterfeit:'copy',dead_mans_wager:'death',tar_pit:'pitch',
    steady_hand:'steady',transmute:'change',fools_gold_f:'fool',cultivate:'sprout',bloom:'bloom',
    preserve:'honey',honeytrap:'honeycomb',slow_cook:'steam',retort:'riposte',reprisal:'reclaim',
    powder_keg:'blast',short_fuse:'fuse',sacrifice:'sacrifice',double_or_nothing:'coin',
    encore:'orbit',stargazer:'scroll',ill_omen:'eclipse',falling_star:'meteor',
    sleight:'shuffle',pickpocket:'purse',tamper:'tear',vanguard_f:'pennant'
  });
  const bosses=typeof FarkPrints==='undefined'?{}:FarkPrints.bosses;
  const deals=typeof FarkPrints==='undefined'?{}:FarkPrints.deals;
  const brands=Object.freeze({tithe:'coin',ward:'shield',snare:'rope',break:'skull',trade:'swap',
    fog:'mist',snuff:'snuff',quicksilver:'mercury'});
  const materials=Object.freeze({iron:'iron',flint:'flint',lead:'lead',obsidian:'glass',jade:'sprout',jade2:'trellis',jade3:'trellis',amber:'honey',
    starstone:'sky',vagabond:'stride',crystal:'prism',silver:'polish',brass:'debt',lucky:'luck',
    grogs_tooth:'glass',mabels_thimble:'stitch',finnicks_palm:'palm',corvus_ledger_d:'ledger',
    brutus_shield:'shield',aldrics_square:'square',whispers_fang:'fang',ambrose_weight:'scales'});
  // Scorer indices include the held numbers underneath live enchantments.
  function awards(dice,result,effect){
    const seen=new Map();
    for(const e of result?.effects||[]){
      const die=dice[e.idx];
      if(!die)continue;
      if(e.type==='triple_bonus'){
        const ids=result.hand?.patterns?.filter(p=>p.type==='kind').flatMap(p=>p.indices)||[e.idx];
        for(const i of ids)if(dice[i]&&effect(dice[i])?.mechanic==='triple_bonus')seen.set(dice[i],materials[dice[i].mat]||'honey');
      }else if(e.type==='single1_bonus'||e.type==='single5_bonus')seen.set(die,'prism');
    }
    for(const i of result?.hand?.wildIndices||[]){
      const die=dice[i];
      if(die&&effect(die))seen.set(die,materials[die.mat]||'sprout');
    }
    for(const d of dice){
      if(effect(d)?.mechanic==='starstone_bonus')seen.set(d,materials[d.mat]||'sky');
      else if(d.mat==='iron'&&d.val===5||d.mat==='flint'&&d.val===4&&result.singleAwards?.some(a=>dice[a.index]===d)||d.mat==='lead'&&d.val===1)seen.set(d,materials[d.mat]);
      else if(d.mat==='silver'&&!(typeof _famHushed==='function'&&_famHushed(d))&&(d.val===1||d.val===5))seen.set(d,'polish');
      else if(d.mat==='lucky'&&d.val===5)seen.set(d,'luck');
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
  // Three painted sheets, sampled by silhouette. Keep the line drawings as
  // fallbacks if the connection is slow. Lock the choice for a whole cue.
  const brush=typeof Image==='undefined'?null:new Image();
  const detail=typeof Image==='undefined'?null:new Image();
  const props=typeof Image==='undefined'?null:new Image();
  function prepare(){
    if(typeof window!=='undefined')window.FarkSigns?.hearth?.();
    if(!brush||brush.src)return;
    brush.src='assets/fark/brush.webp?v=2';
    detail.src='assets/fark/bristles.webp?v=2';
    props.src='assets/fark/actions.webp?v=1';
  }
  function ready(){
    prepare();
    return [brush,detail].every(img=>img?.naturalWidth===1024&&img.naturalHeight===1024);
  }
  const cells=[
    [26,18,212,231],[16,20,225,218],[41,21,167,222],[18,19,216,222],
    [45,17,151,226],[30,21,192,218],[25,19,201,220],[28,33,194,209],
    [16,34,222,187],[22,17,201,218],[10,16,223,216],[5,39,237,182],
    [18,11,215,226],[33,4,184,233],[17,17,209,210],[22,18,214,208],
    [40,18,177,236],[24,29,203,218],[32,31,187,211],[25,42,194,197],
    [38,24,181,213],[27,26,192,215],[15,16,215,226],[16,21,209,222],
    [18,16,199,226],[35,14,167,229],[20,14,203,229],[5,35,240,186],
    [16,30,228,205],[15,21,227,201],[16,21,219,217],[21,28,194,191],
    [21,60,221,172],[27,67,205,142],[8,66,234,147],[35,41,185,180],
    [28,59,202,161],[49,21,155,215],[16,51,226,173],[49,35,152,195],
    [44,31,157,197],[31,21,191,209],[5,33,224,198],[-2,69,250,136],
    [26,23,216,208],[12,57,238,141],[18,19,212,211],[15,27,207,202]
  ];
  const ease=t=>1-(1-cl(t))**3,beat=t=>sin(PI*cl(t));
  const spring=t=>1-Math.exp(-6*t)*cos(t*10);
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1),i));
  // Keep a downsampled copy once per sheet. Drawing a 180px
  // illustration directly into a 12px shape loses strokes on mobile.
  const small=new WeakMap();
  function sample(sheet){
    if(typeof document==='undefined')return sheet;
    if(small.has(sheet))return small.get(sheet);
    let src=sheet;
    for(const size of [512,256]){
      const tile=document.createElement('canvas');tile.width=tile.height=size;
      const g=tile.getContext('2d');
      if(!g)return sheet;
      g.imageSmoothingQuality='high';g.drawImage(src,0,0,size,size);src=tile;
    }
    small.set(sheet,src);return src;
  }
  function stamp(c,id,x,y,h,r=0,sx=1,px=.5,py=.5,print=false){
    if(h<.1)return;
    const [l,t,w,b]=cells[id],s=h/b;
    c.save();c.translate(x,y);c.rotate(r);c.scale(s*sx,s);
    const sheet=id<16?brush:id<32?detail:props;
    const tex=!print&&h<54?sample(sheet):sheet,k=tex===sheet?1:.25;
    const pad=id===43?2:Math.min(4,l,t,256-l-w,256-t-b),sw=w+pad*2,sh=b+pad*2;
    c.drawImage(tex,(id%4*256+l-pad)*k,(((id%16)>>2)*256+t-pad)*k,sw*k,sh*k,-px*w-pad,-py*b-pad,sw,sh);
    c.restore();
  }
  function stroke(c,pts,color,w,seed=0){
    if(typeof FarkInk!=='undefined'&&FarkInk.stroke)FarkInk.stroke(c,pts,w,color,seed);
    else line(c,pts,color,w);
  }
  function flecks(c,x,y,t,col,seed,n=7,r=23){
    for(let i=0;i<n;i++){
      const f=cl(t-hash(i+seed)*.14),a=i*2.4+seed,v=hash(i+seed+9);
      if(!f||f===1)continue;
      const d=(.45+.55*v)*ease(f)*r;
      at(c,x+d*cos(a),y+d*sin(a)*.76+f*f*10,a+.4*f,beat(f),()=>{
        path(c,[[0,-1],[4+5*v,.4],[1,1.7],[-2,.7]],col,'#602d16',.64);
      });
    }
  }
  function toss(c,x,y,t,h){
    const k=cos(t*9.4),a=.13-.34*sin(t*5);
    at(c,x,y,a,1,()=>{
      oval(c,-1,1,h*(.08+.41*Math.abs(k)),h*.48,'#96541b','#532715');
      stamp(c,8,0,0,h,0,.09+.91*Math.abs(k));
    });
  }
  function garden(c,t,kind,seed){
    const rose=kind==='bloom',tall=kind==='trellis';
    for(const side of [-1,1]){
      const p=cl((t-(side>0?.08:0))*1.78),k=ease(p),bend=sin(t*6+seed+side);
      const vine=u=>[side*(5+14*sin(1.98*u)+3*sin(6*u+t*3)*u),20-(side<0?46:53)*u+3*bend*u];
      if(!p)continue;
      const stem=seq(22,f=>vine(f*k));
      line(c,stem,'#30351a',3.3);stroke(c,stem,'#b2c353',2.5,seed);
      for(let i=0;i<4;i++){
        const u=.23+i*.205,s=spring(cl((k-u)*2.8)),[x,y]=vine(u);
        stamp(c,0,x,y,(15+i)*s,side*(i%2?-.92:.39)+.13*sin(9*t+i+side),side,.09,.9);
      }
      const [x,y]=vine(k);
      if(rose||tall){
        const f=cl((p-.53)*2.1);
        stamp(c,1,x,y,(rose?22:15)*spring(f),side*(1-f)*.8+.11*bend);
        if(rose)flecks(c,x,y,(t-.39)*1.9,cream,seed+side,4,15);
      }else stamp(c,0,x,y,15*k,side*(-.2+.27*bend),side,.15,.85);
    }
  }
  function syrup(c,t,comb){
    const k=ease(t*3.5);
    if(comb)stamp(c,3,0,-9-11*k+1.6*sin(t*9),39*spring(cl(3*t)),.24-.42*k);
    else{
      const lip=seq(29,f=>[-23+46*k*f,7+7*sin(f*k*PI)+1.1*sin(10*f*k+4*t)]);
      line(c,lip,'#6d350f',6);line(c,lip,'#e99218',4.2);
      stroke(c,lip.map(([x,y])=>[x,y-1.3]),'#fff1a2',1.7);
    }
    for(let i=0;i<3;i++){
      const u=cl((t-.12-.10*i)*1.63),hang=cl(u/.72),fall=cl((u-.69)/.31);
      if(!u||u===1)continue;
      const x=(i-1)*(comb?10:15),y=comb?-6:(i===1?14:10);
      const d=(i===1?15:10)*hang+fall*fall*15;
      const w=5*beat(hang)**.6;
      if(w>.1){
        const thread=seq(10,f=>[x+.5*sin(PI*f),y+f*d]);
        line(c,thread,'#924609',w);line(c,thread,'#ffa820',w*.72);
      }
      stamp(c,2,x,y+d,17*cl(u*4)*cl((1-u)*5),.045,1-.32*hang);
    }
  }
  function quick(c,t){
    // A thick leading meniscus, thinning first at the tail. The back
    // disappears under the cube, only the near half crosses the face.
    const a=ease(t*2.75),tail=ease((t-.55)*2.22),u=beat(t);
    const curve=f=>{const b=-.88+f*4.82;return [(25+5*u)*cos(b),-2+17*sin(b)+2*sin(9*f-8*t)]};
    at(c,0,2,-.32+.24*sin(t*6),1,()=>{
      const band=seq(44,f=>curve(tail+(a-tail)*f));
      line(c,band,'#303849',6.8);line(c,band,'#738399',4.9);
      stroke(c,band.map(([x,y])=>[x,y-1]),'#e9fbff',3.5);
      for(const f of [0,.32,.73]){
        const [x,y]=curve(tail+(a-tail)*f);
        stamp(c,4,x,y,11*u,PI/2+f*4.7,1.06);
      }
      const [x,y]=curve(a);
      stamp(c,4,x,y,17*cl(u*4),1.55+a*4.6,1.24);
      star(c,x-4,y-3,7*beat(t*1.7),'#ffffff');
    });
    for(let i=0;i<7;i++){
      const f=cl((t-.055*i)*1.6),s=i%2?1:-1;
      const x=s*(15+beat(f)*(13+i%3*3)),y=14-31*f-(i%3+1)*8*beat(f);
      stamp(c,4,x,y,(7+i%3*3)*beat(f)**.7,s*(2.1+f*2.4),1.23);
    }
  }
  function prism(c,t){
    for(let i=-1;i<=1;i++){
      const f=cl((t-.09*Math.abs(i))*1.5),a=.61*i;
      const r=ease(f)*(i?31:39),x=r*sin(a),y=-r*cos(a);
      const ray=seq(12,v=>[x*v,y*v]);
      stroke(c,ray,['#74efee','#fff9e9','#ecadff'][i+1],6*beat(f));
      stamp(c,5,x,y,beat(f)**.65*(i?22:31),a-.38+.08*sin(12*t+i));
      star(c,x+4,y-7,8*beat((f-.26)*2),'#fffaff');
    }
  }
  function omen(c,t,kind){
    const p=ease(t*2.6),u=beat(t),y=2-25*p+3*sin(10*t);
    if(kind==='luck'){
      stamp(c,7,0,y,34*spring(cl(2*t)),.7*(1-p)+.19*sin(9*t));
      for(const s of [-1,1])stamp(c,0,s*19*u,4-10*sin(t*5),13*u,s*t*4);
    }else if(kind==='pennant'){
      stamp(c,15,-1,y,37*spring(cl(t*3)),-.17+.17*beat(t*3),.91+.1*cos(18*t));
    }else if(kind==='shield'){
      const hit=beat((t-.24)*3.2);
      stamp(c,9,0,y+6*hit,43*spring(cl(t*3.5)),.55*(1-p)-.1*hit);
      flecks(c,0,y,(t-.23)*2.1,butter,3,8,32);
      star(c,-10+18*ease((t-.33)*2),y-8,10*beat((t-.3)*2.1),'#fff9cc');
    }else{
      const snap=beat((t-.35)*4);
      stamp(c,10,0,y+12*snap,37*spring(cl(3*t)),.22*cos(11*t));
      flecks(c,0,y+11,(t-.35)*2,cream,9);
    }
  }
  function change(c,t){
    const k=cl(t*1.7),f=beat(k);
    for(let j=0;j<2;j++){
      const s=j?1:-1;
      const a=seq(21,v=>[s*(16-32*k+v*15),s*(12-24*k-6*beat(v))]);
      stroke(c,a,j?'#96e790':'#fffbd4',5*f);
      at(c,16*s*cos(PI*k),-12*s*cos(PI*k)-9*f,k*PI+s*.14,1,()=>{
        path(c,[[-10,-11],[8,-10],[11,-7],[10,9],[-9,10]],j?'#5c944c':'#ffedbe',ink,2);
        for(let i=-j;i<=j;i++)oval(c,i*5,i*5,2.3,2.2,j?cream:ink);
      });
    }
    flecks(c,0,-6,(t-.28)*2.6,'#d6ffad',1,8,30);
  }
  function snuffer(c,t){
    const drop=cl((t-.12)*4),lift=ease((t-.56)*2.5);
    const y=6-24*drop;
    path(c,[[-6,12],[-7,-10],[-4,-13],[6,-12],[5,11]],'#ffd791');
    line(c,[[-2,-8],[-3,6]],'#fff4cc',2);
    line(c,[[0,-10],[1,-17]],ink,2);
    if(drop<1)at(c,0,-15,sin(t*32)*.25,1-drop**5,()=>{
      path(c,[[0,1],[-5,-3],[-5,-8],[3,-20],[2,-10],[6,-5],[4,0]],'#ffa217','#873118');
      path(c,[[0,0],[-2,-6],[2,-11],[2,-3]],cream,null);
    });
    stamp(c,11,14*lift,-43-y+drop*10-lift*29,29,-.32*(1-drop)+.7*lift,1,.32,.8);
    if(lift)for(let i=0;i<2;i++){
      const pts=seq(24,f=>[i*3+5*sin(8*f-5*t)*f,-14-f*31*lift]);
      stroke(c,pts,i?'#7c7372':'#e9e1cb',4);
    }
  }
  function hook(c,t){
    const k=ease(t*1.45);
    const tip=seq(23,f=>[-20+33*k*f,-1-22*sin(PI*k*f)+5*sin(k*f*11)]);
    const [u,v]=tip.at(-1);
    line(c,tip,'#452515',4.1);
    stroke(c,tip,'#dea44f',2.3);
    const tail=seq(16,f=>[u+(19-f*19)*1.1,v+9*f+6*sin(f*4)]);
    stroke(c,tail,'#ff902b',3.7);
    light(c,u,v,15,'#ff7518',.5);
    star(c,u,v,6+2*sin(35*t));flecks(c,u,v,(t*3)%1,'#ffb736',9,5,13);
  }
  function comet(c,t){
    const p=cl(t*1.67),r=p*p;
    const point=f=>[-30+39*f,-48+46*f*f];
    for(let i=-1;i<=1;i++)stroke(c,seq(18,f=>{
      const [x,y]=point(r*(.1+.9*f));return [x+i*4*(1-f),y+3*i*(1-f)];
    }),['#7bb2ff','#ffefc3','#a6d9ff'][1+i],i?3.6:7);
    const [x,y]=point(r);
    stamp(c,6,x,y,28*cl(t*8)*cl((.83-t)*5),r+.25);
    light(c,x,y,28,'#8abbff',.46*beat(t));
    flecks(c,x,y,(t-.55)*2.7,'#c4ebff',2,9,33);
  }
  function exchange(c,t){
    const k=ease((t-.09)*1.54);
    for(const s of [-1,1])at(c,0,0,s<0?PI:0,1,()=>{
      const col=s<0?'#8dd1b1':'#ffd681',a=PI*.1+PI*.78*k;
      const tail=seq(24,f=>{const u=a-.1-f*.95;return [23*cos(u),25*sin(u)];});
      line(c,tail,ink,5);stroke(c,tail,col,5);
      at(c,23*cos(a),25*sin(a),a,1,()=>path(c,[[-8,-4],[0,10],[8,-5],[0,-2]],col));
    });
  }
  function brace(c,t){
    const k=ease(4*t),tap=beat((t-.23)*4);
    for(const s of [-1,1])at(c,s*(36-14*k+3*tap),0,s>0?0:PI,1,()=>{
      path(c,[[-6,-16],[3,-15],[5,-10],[4,12],[1,16],[-5,16],[0,8],[0,-9]],'#93512a',ink,2);
      line(c,[[-5,-15],[2,-13],[2,-8]],'#ffd685',1.6);
      for(const y of [-11,11])oval(c,1,y,1.8,2,'#cea562',ink);
      for(let i=-1;i<=1;i++)stroke(c,seq(8,f=>[6+11*f,i*(5+6*f)]),'#ffde9d',tap*3);
    });
  }
  function clash(c,t,reclaim){
    const swing=cl((t-.04)*4.3),recoil=beat((t-.275)*4),split=cl((t-.54)*2.8);
    const strike=ease(swing*swing),open=1-strike+.16*recoil+(reclaim?.46:.14)*split;
    for(const s of [-1,1]){
      const x=s*(17+4*open),angle=-s*(.79-1.31*open);
      const w=beat(swing);
      if(w>.02){
        const fan=seq(16,u=>[x+sin(angle+s*u*1.16)*44,11-cos(angle+s*u*1.16)*44]);
        stroke(c,fan,'#623622',6*w);stroke(c,fan,'#ffeabd',4*w);
      }
      stamp(c,16,x,11,50*spring(cl(t*5)),angle,1,.50,.89);
    }
    const f=beat((t-.245)*2.55);
    if(f){light(c,0,-6,31,'#ffaf52',.44*f);star(c,0,-7,16*f);}
    flecks(c,0,-7,(t-.26)*2.15,butter,11,9,38);
    if(reclaim&&split)toss(c,0,-7-24*beat(split),t,22*cl(split*4));
  }
  function smokeWash(c,t,warm){
    for(let j=0;j<(warm?2:4);j++){
      const p=cl((t-j*.072)*1.23);
      if(!p||p===1)continue;
      const f=beat(p),s=j%2?1:-1;
      const x=warm?s*(6+4*sin(6*p)):(j-1.5)*10+5*sin(p*4+j);
      const y=warm?9-48*p:7-28*p+6*sin(j*2);
      c.save();c.globalAlpha*=.86*f**.48;
      stamp(c,warm?25:24,x,y,(warm?39:34)*f**.54,.2*sin(p*7+j),s*(warm?.81:1.2));
      c.restore();
    }
    if(!warm){
      for(const s of [-1,1]){
        const wind=seq(24,u=>[s*(u*48-23),-17*t+9*s+3*sin(u*7+t*5)]);
        stroke(c,wind,'#e8ecdd',2*beat(t),s+3);
      }
    }
  }
  function omenMoon(c,t){
    const f=beat(t),r=ease(t*3),y=-7-11*r+2*sin(t*8);
    light(c,0,y,34,'#9c7abf',.37*f);
    stamp(c,17,0,y,39*spring(cl(t*2.7)),.7-.95*r);
    for(let i=0;i<3;i++){
      const a=t*3+i*2;
      star(c,17*cos(a),y+16*sin(a),6*beat(t)**.52,cream);
    }
    const p=cl((t-.24)*1.6);
    if(p>0)at(c,7,y,.15*sin(t*6),beat(p)**.52,()=>{
      path(c,[[-11,1],[-4,-5],[4,-5],[10,0],[4,5],[-4,5]],'#ffdaa2','#392039');
      oval(c,1,0,2.4,5,'#341727');
    });
  }
  function bind(c,t){
    const pull=ease(t*2.45),k=beat((t-.34)*3),r=32-10*pull-2*k;
    const strand=seq(55,f=>{
      const a=f*tau,x=r*cos(a);
      return [x,3+13*sin(a)-.26*x+sin(a*2+t*6)*1.7];
    });
    line(c,strand,'#492714',6.6);line(c,strand,'#ad6437',4.1);
    for(let i=0;i<54;i+=2){
      const [x,y]=strand[i];line(c,[[x-1,y-1.5],[x+1,y+1.2]],'#fad185',1.55);
    }
    const x=r-4,y=9-8*pull;
    const tail=seq(18,f=>[x+f*10,y-31*f*pull+sin(f*5-t*8)*3*f]);
    line(c,tail,'#50220c',4.5);stroke(c,tail,'#ebb668',3.3);
    stamp(c,28,x,y,19+3*k,-.4+.45*pull);
    flecks(c,x,y,(t-.33)*3,'#efac57',1,4,13);
  }
  function run(c,t){
    for(let i=0;i<2;i++){
      const p=cl((t-.18*i)*1.36),rise=beat(cl(p*1.6)),x=28*p-18+9*i,y=11-22*rise-8*i;
      if(!p||p===1)continue;
      stamp(c,29,x,y,19*cl(9*p)*cl(6*(1-p)),.2-.73*rise);
      for(let j=0;j<2;j++){
        const trail=seq(9,f=>[x-5-f*(8+6*j),y+4*j+4*f]);
        stroke(c,trail,'#f9d596',2.4*rise);
      }
      flecks(c,x-8,16-8*i,(p-.59)*2.6,'#c39658',4,5,13);
    }
  }
  function patina(c,t,kind,seed){
    const u=ease(t*3);
    switch(kind){
      case 'mist':case 'steam':smokeWash(c,t,kind==='steam');break;
      case 'eclipse':omenMoon(c,t);break;
      case 'rope':bind(c,t);break;
      case 'stride':run(c,t);break;
      case 'riposte':case 'reclaim':clash(c,t,kind==='reclaim');break;
      case 'fang':{
        const bite=beat((t-.23)*2.6);
        for(const s of [-1,1])stamp(c,18,12*s,-11-8*u+16*bite,28*u,-.3*s,s);
        if(t>.36)for(const s of [-1,1]){
          const wound=seq(12,p=>[s*11+3-p*8,1+16*p*ease((t-.36)*4)]);
          stroke(c,wound,'#69281c',4);stroke(c,wound,'#e9653c',2);
        }
        break;
      }
      case 'shuffle':{
        const f=beat(t),p=cl((t-.06)*1.35),a=PI*(.05+p*1.08);
        for(const s of [-1,1])at(c,0,-10*f,0,1,()=>{
          const trail=seq(20,v=>[s*30*cos(a-v),s*14*sin(a-v)]);
          stroke(c,trail,'#673c27',5);stroke(c,trail,'#ffe3ac',2.8);
          stamp(c,s>0?20:21,19*s*cos(a),s*11*sin(a),36*spring(cl(t*4))*(1+s*.15*sin(a)),s*(.46-.9*p));
        });
        break;
      }
      case 'scales':{
        const a=sin(11*t)*.56*(1-t);
        at(c,0,-14,0,u,()=>{
          line(c,[[0,19],[0,-6]],ink,5);line(c,[[0,18],[0,-5]],butter,2);
          line(c,[[-18,-18*sin(a)],[18,18*sin(a)]],ink,4);
          line(c,[[-18,-18*sin(a)],[18,18*sin(a)]],butter,2);
          for(const s of [-1,1])stamp(c,22,s*17,17*s*sin(a),26,.15*sin(16*t)*(1-t),1,.5,.06);
          oval(c,0,0,4,4,cream,ink);
        });
        break;
      }
      case 'change':{
        const k=ease(t*2.45),turn=cl((t-.34)*2.9);
        stamp(c,23,-15,-6-12*k,30*spring(cl(4*t)),1.53*k-.6*turn);
        const arc=seq(19,p=>[-6+17*p*k,-19+18*p*p*k]);
        if(t>.2&&t<.55)stroke(c,arc,'#aeff91',5*beat((t-.2)*2.86));
        if(t>.24)stamp(c,19,11,3-19*beat(turn),26*spring(cl((t-.24)*4)),turn*1.57);
        flecks(c,9,0,(t-.29)*1.95,'#ccff89',3,7,22);
        break;
      }
      case 'polish':{
        const p=cl(t*1.34),x=-25+50*p;
        const rim=seq(28,v=>[x+8-17*v,-19+33*v]);
        stroke(c,rim,'#b0c6de',6*beat(p));stroke(c,rim,'#fefbef',2.5*beat(p));
        star(c,x+3,-12+6*p,11*beat(p),'#fffdf2');
        star(c,x-8,7,6*beat((t-.18)*1.56),'#e0f6ff');
        break;
      }
      case 'stitch':
        relic(c,t,kind);
        stamp(c,31,20*ease(1.45*t)-15,-16-4*Math.abs(sin(t*21)),20*u,.3*sin(t*21));break;
      case 'square':
        relic(c,t,kind);
        for(let i=0;i<4;i++)at(c,0,0,i*PI/2,1,()=>{
          stamp(c,0,-19,-19,15*beat(t),-1.62);
        });break;
      case 'scroll':
        skyScroll(c,t);
        stamp(c,27,-22+3*sin(7*t),0,24*u,-.46-.6*u);
        break;
      case 'tear':{
        const k=cl(t*2.8);
        blade(c,t,kind);
        if(t<.54)stamp(c,16,-14+37*k,-46+45*k,42*cl(t*14)*cl((.54-t)*6),-.79);
        flecks(c,0,0,(t-.22)*2,'#f9e4bd',seed,9,30);break;
      }
      case 'sacrifice':
        if(t<.34)stamp(c,19,0,-11*ease(t*4),34*cl(t*10),-.24+.43*t);
        if(t>.21)glass(c,cl((t-.21)*1.26),kind);break;
      default:return false;
    }
    return true;
  }
  function illuminated(c,kind,t,seed,card){
    switch(kind){
      case 'sprout':case 'bloom':case 'trellis':garden(c,t,kind,seed);break;
      case 'mercury':quick(c,t);break;
      case 'honey':case 'honeycomb':syrup(c,t,kind==='honeycomb');break;
      case 'prism':prism(c,t);break;
      case 'luck':case 'shield':case 'skull':case 'pennant':omen(c,t,kind);break;
      case 'snuff':snuffer(c,t);break;
      case 'meteor':comet(c,t);break;
      case 'ledger':{
        relic(c,t,kind);
        const pos=Math.min(t*3,2.999),row=Math.floor(pos);
        stamp(c,14,-6+13*(pos-row),-16-13*beat(t)+row*6,32*cl(pos),
          -.2+.11*sin(t*27),1,.07,.94);break;
      }
      case 'purse':{
        const p=cl((t-.19)*1.4),f=beat(t*1.52),x=-5+29*p;
        oval(c,-5,14,17,4,'#30170a57');
        stamp(c,12,-6,-4-9*f,41*spring(cl(t*4)),-.19-.31*f,1+.12*sin(13*t));
        if(p>0){toss(c,x,-13-32*beat(p)+20*p,p,21*cl(9*p));star(c,x-4,-21-32*beat(p)+20*p,6*beat(p));}
        break;
      }
      case 'fool':{
        const k=spring(cl(t*4)),p=ease((t-.32)*1.87),y=-3-13*beat(t);
        for(const s of [-1,1])at(c,s*12*p,y+11*p*p,s*p*.65,k,()=>{
          const seam=[[0,-21],[-4,-8],[3,-6],[-3,1],[4,5],[-2,10],[0,20]];
          path(c,[...seam,[21*s,20],[21*s,-21]],null,null);
          c.clip();stamp(c,8,0,0,34);
          if(p)line(c,seam,s>0?cream:'#733916',2.5);
        });
        flecks(c,0,y,(t-.32)*1.78,butter,seed,8,29);break;
      }
      case 'blast':
        if(!card)return false;
        if(t<.38){
          stamp(c,13,0,0,47*spring(cl(t*5)),-.16+.06*sin(48*t));
          star(c,10,-21,5+2*sin(56*t));
        }
        if(t>.27)keg(c,cl((t-.27)/.73),seed);
        break;
      case 'coin':case 'palm':case 'debt':{
        const loss=kind==='debt',n=loss?3:2;
        for(let i=0;i<n;i++){
          const f=cl((t-.095*i)*1.27);
          if(!f||f>=1)continue;
          const s=i-(n-1)/2,x=s*(8+(loss?14:29)*ease(f));
          const y=loss?39*f*f-6:-8-(kind==='palm'?17:33)*beat(f)-5*f;
          oval(c,x,16,6,1.7,'#32170957');
          toss(c,x,y,f+i*.21,21*cl(9*f)*cl((1-f)*5));
          if(!loss)star(c,x-5,y-7,5*beat(f));
        }
        break;
      }
      case 'sky':case 'orbit':{
        let a;
        for(let i=0;i<5;i++){
          const f=cl((t-i*.06)*1.36),b=i*tau/5+(kind==='sky'?-.21+t*.4:4*t);
          const x=cos(b)*25,y=kind==='sky'?-29+sin(b)*11-6*ease(f):-9+sin(b)*15;
          if(a&&kind==='sky'&&f>0)stroke(c,[a,[(a[0]+x)/2,(a[1]+y)/2],[x,y]],'#ffde8c',1.65);
          stamp(c,6,x,y,(i%2?12:19)*beat(f)**.55,b/3);
          a=[x,y];
        }break;
      }
      default:return false;
    }
    return true;
  }
  // Loaded faces get a small physical accent only when scored.
  function weight(c,kind,t){
    const hit=beat(t*1.85),p=ease(t*1.38);
    if(kind==='iron'){
      for(const s of [-1,1])at(c,s*21,4,s*.15,1,()=>{
        for(let j=0;j<3;j++){
          const a=seq(10,v=>[s*(2+v*9*hit),-8+j*7+v*(j-1)*7]);
          stroke(c,a,j===1?'#d8e0d8':'#818485',3*hit);
        }
      });
    }else if(kind==='flint'){
      flecks(c,0,10,t*1.27,'#ed9a40',13,9,35);
      for(const s of [-1,1])at(c,s*16,11,.12,1,()=>{
        const a=seq(9,v=>[s*(9*v*hit),-17*v*hit]);
        stroke(c,a,cream,2.8*hit);
      });
    }else{
      for(const s of [-1,1]){
        const skid=seq(12,v=>[s*(6+24*v*p),18+3*sin(PI*v)-v]);
        stroke(c,skid,'#522b1b',5*beat(t));
        for(let i=0;i<3;i++){
          const f=cl(t*1.45-i*.13);
          if(f===0||f===1)continue;
          oval(c,s*(14+ease(f)*12),17-7*beat(f)+i*2,5*beat(f),3*beat(f),'#ba8755','#653e27');
        }
      }
    }
  }
  const gestures=typeof FarkGestures==='undefined'||typeof FarkInk==='undefined'||!FarkInk.fire?null:
    FarkGestures.create({stamp,stroke,oval,at,seq,light,star,beat,ease,spring,flecks,toss,line,path,hash});
  function complete(){prepare();return !!gestures&&props?.naturalWidth===1024&&props.naturalHeight===1024;}
  function paint(c,kind,t,still,palette,seed=0,painted=ready(),card=false,info,full=complete()){
    c.lineJoin='round';c.lineCap='round';
    if(!still)c.globalAlpha*=cl(t*11)*cl((1-t)*4.6);
    if(painted&&full&&gestures.paint(c,kind,t,card,info))return;
    if(painted&&(patina(c,t,kind,seed)||illuminated(c,kind,t,seed,card)))return;
    switch(kind){
      case 'iron':case 'lead':case 'flint':return weight(c,kind,t);
      case 'cradle':case 'magnet':case 'dip':case 'juggle':case 'domino':case 'copy':case 'pitch':case 'death':{
        if(painted&&prints?.picture)return prints.picture(c,kind,t,1);
        if(kind==='death')return crest(c,t,'skull');
        if(kind==='pitch')return fluid(c,t,'honey');
        if(kind==='copy')return exchange(c,t);
        return brace(c,t);
      }
      case 'change':return change(c,t);
      case 'trellis':return grow(c,t,true);
      case 'luck':return shine(c,t,'orbit');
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
      case 'fuse':return hook(c,t);
      case 'meteor':{
        const x=-32+t*61,y=-36+35*t*t;
        const tail=Array.from({length:14},(_,i)=>[x-i*2.7,y-i*2+.05*i*i+sin(i+t*12)]);
        line(c,tail,'#6886bc',3.3);line(c,tail,butter,1.4);
        light(c,x,y,17,'#b2ceff',.86);star(c,x,y,11);return;
      }
      case 'steady':return brace(c,t);
      case 'riposte':case 'reclaim':return duel(c,t,kind==='reclaim');
      case 'swap':return exchange(c,t);
      case 'tear':case 'stride':return blade(c,t,kind);
      default:throw new Error('Unknown table artwork '+kind);
    }
  }
  // Use one transparent surface. Freeze a payout at its origin when the keep
  // removes the die, follow a rolling mesh or a rebuilt card when requested.
  const chips={
    obsidian:['#231b30','#615271','#baa0c9'],jade:['#1e472c','#559451','#bade88'],
    silver:['#384352','#82909c','#e9eff9'],amber:['#87360f','#cf6b13','#ffd261'],
    brass:['#734516','#b9792a','#ffcb62'],crystal:['#30646a','#72c0c6','#dbfaf7'],
    vagabond:['#752924','#b74232','#ff9169'],lucky:['#855611','#ebae41','#fff19e'],
    iron:['#38414c','#737e85','#b1c8d7'],lead:['#31303d','#5f6172','#a9abba'],
    flint:['#4c3832','#876b5d','#d2ae83'],grogs_tooth:['#5d3520','#ac805a','#f9e6c0'],
    mabels_thimble:['#653714','#ae702d','#ffcd83'],finnicks_palm:['#813e31','#ed916a','#ffc69d'],
    corvus_ledger_d:['#111d39','#2b4a8f','#88abec'],brutus_shield:['#394050','#6e7d8c','#ccd9ed'],
    aldrics_square:['#0b392e','#287e57','#90d6a8'],whispers_fang:['#431320','#9b2226','#ef9382'],
    ambrose_weight:['#654324','#b89a3c','#ffe095'],
    starstone:['#222939','#365786','#a9cfef'],bone:['#6a4331','#d7a76b','#ffeac0']
  };
  function paletteFor(mat){
    return chips[mat]||chips[/^jade/.test(mat)?'jade':'bone'];
  }
  // Reflected light belongs to the chip, outside saved state and game rules.
  const bounce=new WeakMap();
  const gels={honey:[.17,.03,-.18],honeycomb:[.19,.03,-.17],sky:[-.08,.12,.36],
    sprout:[-.12,.14,-.12],bloom:[-.02,.18,-.1],trellis:[-.08,.16,-.11],
    prism:[-.18,.18,.45],mercury:[-.09,.13,.36],blast:[.35,.04,-.2],
    polish:[.02,.08,.19],shield:[.17,.06,-.09],mist:[-.26,-.15,.03]};
  function unlight(item){
    if(item.chip&&bounce.get(item.chip)===item)bounce.delete(item.chip);
  }
  function reflected(chip){return bounce.get(chip)?.rgb;}
  function wash(c,item){
    const g=gels[item.kind],t=item.t;
    if(!g||item.card)return;
    const f=beat(t)**.7*(.89+.11*sin(13*t));
    if(item.chip){
      item.rgb[0]=g[0]*f;item.rgb[1]=g[1]*f;item.rgb[2]=g[2]*f;
      bounce.set(item.chip,item);
    }
    if(item.kind==='mist')return;
    c.save();c.scale(1,.58);
    light(c,0,17,39,g[2]>.1?'#69b7ea':g[1]>.1?'#9bb347':'#ff9736',.135*f);
    c.restore();
  }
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
  const prints=typeof FarkPrints==='undefined'?null:FarkPrints.create({
    // A print can be the animated playing card or its larger focus image.
    // Its logical brush size is unrelated to the destination pixel count.
    stamp:(c,id,x,y,h,r,sx,px,py)=>stamp(c,id,x,y,h,r,sx,px,py,true),
    stroke,oval,at,seq,light,star,flecks,line,path
  });
  // Trade reuses the little painted die from the bristles sheet. Preserve
  // its flat ink and brush texture. Cache only the materials actually traded.
  const trades=new Map();
  function tradeDie(c,palette){
    if(!palette||palette===chips.bone||typeof document==='undefined'){
      stamp(c,19,0,0,24);return;
    }
    let die=trades.get(palette);
    if(!die){
      die=document.createElement('canvas');die.width=die.height=96;
      const brush=die.getContext('2d');
      if(!brush){stamp(c,19,0,0,24);return;}
      stamp(brush,19,48,48,91);
      const pixels=brush.getImageData(0,0,96,96),data=pixels.data;
      const ramp=['#281813',...palette].map(rgb=>[1,3,5].map(n=>parseInt(rgb.slice(n,n+2),16)));
      for(let i=0;i<data.length;i+=4){
        if(!data[i+3])continue;
        const lum=(data[i]*3+data[i+1]*5+data[i+2]*2)/10;
        const f=Math.max(0,Math.min(3,(lum-38)/63)),j=Math.min(2,Math.floor(f));
        for(let k=0;k<3;k++)data[i+k]=ramp[j][k]+(ramp[j+1][k]-ramp[j][k])*(f-j);
      }
      brush.putImageData(pixels,0,0);
      trades.set(palette,die);
    }
    c.drawImage(die,-12.6,-12.6,25.2,25.2);
  }
  const inlays=typeof FarkInlays==='undefined'?null:FarkInlays.create({
    stamp,stroke,oval,at,seq,light,star,beat,ease,spring,flecks,toss,line,path,tradeDie
  });
  const motion=typeof FarkCardMotion==='undefined'?null:FarkCardMotion.create({
    stamp,stroke,oval,at,seq,light,beat,ease,flecks,toss,line,path,hash,
    box,surface,tradeDie,paletteFor,prints
  });
  // A play has a single set of contacts, independent of the source print.
  // The print never adds a second contact, bank trail or handoff delay.
  function action(actor,id,dice=[],opts={}){
    const drawn=paintAction(actor,id,dice,opts);
    if(!drawn&&typeof SFX!=='undefined'&&typeof G!=='undefined'&&G&&!G._endMatchFired&&_currentScreen==='match'&&
        (opts.signature||opts.target||opts.burn||dice.some(d=>d&&(d.el||d).isConnected!==false)))
      SFX.fallback?.(id,actor,opts);
    return drawn;
  }
  function paintAction(actor,id,dice,opts){
    try{
      if(!motion||!G||G._endMatchFired||_currentScreen!=='match'||_quietMotion()||window.FKFX?.on===false)return false;
      const root=document.getElementById('screen-match');
      if(!root?.clientWidth||!ready()||!complete())return false;
      const start=_cues.now()+(opts.delay||0);
      const scene=motion.stage(actor,id,dice,opts,root,start);
      if(!scene)return false;
      mount(root);
      if(!layer)return false;
      const valid=_tableValid();
      scene.begin?.();
      active.add({kind:'contact',scene,actor,id,start,end:start+scene.life,valid:()=>valid()&&scene.valid()});
      return true;
    }catch(e){console.warn('Card contact',id,e);return false;}
  }
  const starts=Object.freeze({
    her_lucky_coin:8,worn_thimble:['house',3],beginners_luck:7,severance_npc:27,
    campaign_veteran:['house',2],fathers_die:19,the_royal_purse:['house',7],communion_wine:['abbey',0]
  });
  const cuts=new Set(['fine_print','corvus_writ','interest_due','steady_hands','the_verdict_npc','judgment_npc']);
  const claims=new Set(['the_skim','the_lords_seal','the_oath_npc','the_quiet_decree','iron_gate_npc']);
  const gains=new Set(['measure_twice','the_nightshift','the_audit','old_partners_badge']);
  // Feed only resolved cards into this layer. It doesn't inspect possible
  // rolls, roll for an attack, or attempt to infer an effect from a label.
  function signature(actor,id,options={}){
    if(!bosses[id]||!G)return false;
    const opts={...options,signature:true,committed:true},other=actor==='p'?'o':'p';
    if(opts.loss){
      opts.target=document.getElementById('throwLine');
    }else if(opts.block||opts.hidden){
      const row=document.getElementById(opts.hidden||actor==='p'?'famRowO':'famRowP');
      const targets=Array.from(row?.querySelectorAll('.fcv')||[]).filter(el=>{
        if(opts.hidden)return el.classList.contains('facedown');
        const c=G[other+'F']?.find(v=>v.id===el.dataset.cid);
        return (c&&!c.broken&&c.charges>0&&famDef(c.id)?.kind==='active')||
          (el.classList.contains('trophy')&&G.activeCardState?.usedCards?.[el.dataset.cid]>0);
      });
      if(!targets.length)return false;
      return action(actor,id,targets,opts);
    }else{
      opts.opening=!!starts[id];opts.icon=starts[id];
      opts.take=claims.has(id)&&G.houseRule?.id!=='high';
      opts.cut=cuts.has(id)||(!opts.take&&claims.has(id)&&!opts.bust);
      opts.gain=gains.has(id);
      if(!(opts.opening||opts.take||opts.cut||opts.gain||opts.guard))return false;
      opts.target=document.getElementById((opts.cut?other:actor)+'Score');
    }
    return action(actor,id,[],opts);
  }
  function launch(chip){return motion?.launch(chip);}
  function icon(c,id){
    return !!(ready()&&inlays&&brands[id]&&inlays.icon(c,brands[id]));
  }
  function surface(d,b,host,root){
    if(!inlays)return;
    try{
      if(d)return FarkInlays.project(window.D3X,d,b);
      if(host)return FarkInlays.fallback(window.D3,host,b,root);
    }catch(e){return null;}
  }
  function bankExit(){
    try{
      if(inlays&&layer&&!_quietMotion()&&!_cues.busy('center')){
        // Keep ordinary contributors under a thread for exactly the life
        // of its effect. A tile carries no score, sound or extra delay.
        const items=batch(),known=new Set(items.map(i=>i.chip)),peers=[];
        function hold(host,b,owner){
          if(!b||!host?.isConnected)return;
          const d=window.D3X?._dieOfChip?.(host);
          if(!d?.chip||known.has(d.chip))return;
          const pose=surface(d,b);
          if(!pose)return;
          known.add(d.chip);
          peers.push({support:true,valid:owner.valid,chip:d.chip,b,surface:pose,
            start:owner.start,end:owner.end});
        }
        for(const owner of items)for(const {host,b} of owner.info?.links||[])hold(host,b,owner);
        // Keep the winning throw under its first flecks of light. These
        // snapshots share one draw with the inks and cannot be selected.
        const note=pace(document.getElementById('pScore'),G.pPts);
        if(note?.hold){
          const owner={valid:note.valid,start:note.start,end:note.start+note.span*.68};
          for(const {host,b} of note.hold)hold(host,b,owner);
          delete note.hold;
        }
        FarkInlays.bank(window.D3X,layer.parentNode,items.concat(peers));
        for(const peer of peers)if(peer.tile)active.add(peer);
      }
    }catch(e){console.warn('Bank exit',e);}
  }
  function face(c,id,t,broken,tier=1){
    const family=bosses[id]||deals[id];
    if(family)return !!(prints?.ready()&&complete()&&ready()&&
      prints.draw(c,id,family,FAMILIES[family].color,t,broken,1));
    const def=famDef(id);
    return !!(cards[id]&&def&&prints?.ready()&&complete()&&ready()&&
      prints.draw(c,cards[id],def.fam,FAMILIES[def.fam].color,t,broken,tier));
  }
  function release(item){
    item.scene?.finish?.();
    unlight(item);item.tile=null;
    item.cover?.remove();item.cover=null;
    item.number?.remove();item.number=null;
    if(item.print)item.print.style.visibility=item.prev;
    item.anchor?.classList?.remove('playing-print');item.anchor=null;
    item.print=null;
  }
  function animatePrint(item,anchor){
    const host=anchor.querySelector('.fcvIn');
    if(item.cover&&item.cover.parentNode!==host)release(item);
    if(!host||item.still||!item.full||!item.painted||!prints?.ready())return;
    const id=anchor.dataset.cid;
    if(!cards[id]&&!bosses[id])return;
    const el=item.cover||document.createElement('canvas');
    if(!item.cover){el.width=252;el.height=360;}
    const c=el.getContext('2d');
    if(!c||!face(c,id,item.t,item.kind==='tear'&&(!item.id||cards[id]!=='tear'),Number(anchor.dataset.tier)||1))return;
    if(item.cover)return;
    el.className='live-print';el.setAttribute('aria-hidden','true');
    el.style.cssText='position:absolute;pointer-events:none;inset:0;width:100%;height:100%;z-index:1';
    item.anchor=anchor;anchor.classList?.add('playing-print');
    item.cover=el;item.print=host.querySelector('img');
    if(item.print){item.prev=item.print.style.visibility;item.print.style.visibility='hidden';}
    host.appendChild(el);
  }
  function receipt(root,item,w,h){
    if(!item.amount)return;
    const t=item.t;
    if(t<.17||t>.97){item.number?.remove();item.number=null;return;}
    let el=item.number;
    if(!el){
      el=item.number=document.createElement('div');
      el.className='card-trig-label payout';
      el.textContent=typeof item.amount==='number'?'+'+item.amount:item.amount;
      root.appendChild(el);
      FarkScoreInk.accent(el,item.id||item.kind,parseFloat(item.amount)||0,true);
    }
    const {x,y,h:bh}=item.b;
    const side=item.card&&item.actor==='o'?1:-1;
    const lift=item.still?0:Math.min(8,(t-.17)*20);
    const dy=item.card?bh*h*.49+10:35;
    el.style.animation='none';el.style.transform='translate(-50%,-50%)';
    el.style.left=Math.max(24,Math.min(w-24,x*w))+'px';
    el.style.top=y*h+side*(dy+lift)+'px';
    el.style.opacity=Math.min(1,(t-.17)*10,(.97-t)*6);
  }
  // A throw can be drawn after the cue clock on a slow frame. Reproject
  // moving attachments after WebGL presents, without advancing their clocks.
  function syncDice(){
    if(!layer||!active.size||_cues.paused())return;
    const root=layer.parentNode;
    if(!root)return;
    for(const item of active){
      if(!item.follow||item.card||item.tile||!item.chip?.isConnected||item.t==null)continue;
      const b=box(item.chip,root);
      if(b&&['x','y','w','h'].some(k=>Math.abs(b[k]-item.b[k])>.0001)){
        render(root,true);return;
      }
    }
  }
  function hasHost(item,now){
    if(item.tile){
      const owner=item.tile.owner;
      return !!owner.tile&&now<owner.end;
    }
    if(!item.host)return true;
    if(!item.host.isConnected)return false;
    if(item.chip!==item.host)return true;
    return Boolean(window.D3X?._dieOfChip?.(item.chip)?.obj?.visible);
  }
  function tileAlpha(item){
    const fade=cl(((item.tile.owner.t||0)-.70)/.29);
    return 1-fade*fade;
  }
  function render(root,repose=false){
    if(!layer||!active.size)return;
    const w=root.clientWidth,h=root.clientHeight;
    if(!w||!h)return;
    const now=_cues.now();
    const centerBusy=root.classList.contains('coin-reading')||
      root.querySelector('#hot-ov.flash,#bust-ov.flash');
    let dirty=repose;
    for(const item of active){
      if(repose&&item.t==null)continue;
      if(!item.valid()||now>=item.end||!hasHost(item,now)){release(item);active.delete(item);dirty=true;continue;}
      if(item.reply?.row){
        item.reply.boxes=replyBoxes(item,root);
        if(!item.reply.boxes.length){release(item);active.delete(item);dirty=true;continue;}
      }
      if(now<item.start){if(item.tile||item.info?.loop)dirty=true;continue;}
      let anchor;
      if(item.follow&&!item.tile){
        anchor=item.follow();
        if(!anchor?.isConnected){release(item);active.delete(item);dirty=true;continue;}
        const b=box(anchor,root);
        if(b&&(b.x!==item.b.x||b.y!==item.b.y||b.w!==item.b.w||b.h!==item.b.h)){
          item.b=b;dirty=true;
        }
      }
      if(item.kind==='mercury'&&item.surface&&!item.tile){
        // The start pose belongs to the old face. Project the landing once,
        // before the moving mesh can carry the wings out of this lane.
        if(!item.landing&&!item.still){
          const at=window.D3X?._mistHome?.(item.chip||item.host);
          if(at){
            const r=root.getBoundingClientRect(),k=48/(item.b.w*r.width);
            item.landing={x:(at.x-r.left-item.b.x*r.width)*k,y:(at.y-r.top-item.b.y*r.height)*k};
          }
        }
      }else if(item.surface&&item.chip?.isConnected&&!item.tile&&!item.still){
        const d=window.D3X?._dieOfChip?.(item.chip);
        const b=anchor===item.chip?item.b:d&&box(item.chip,root);
        const pose=b&&surface(d,b);
        if(pose){item.surface=pose;item.b=b;}
      }else if(item.surface&&!item.chip&&item.host?._d3&&!item.still){
        const pose=surface(null,item.b,item.host,root);
        if(pose)item.surface=pose;
      }
      if(!repose&&(item.t==null||!item.still)){
        const u=(now-item.start)/(item.end-item.start);
        // Keep the attack and release quick, linger on the illustrated pose.
        item.t=item.still ? .45 : item.surface&&!item.fracture ? u+.042*sin(2*PI*u) : u;
        // Advance only with the painted motion. A paused or re-laid-out
        // table cannot repeat a contact or save one for after an overlay.
        try{
          if(item.scene||item.reply||item.sound&&(item.enchant||item.kind==='mercury'||item.card&&item.id==='bloom')){
            const visible=!centerBusy||(item.scene?item.scene.opts.burn:item.reply?!item.reply.row:!item.tile);
            SFX.playFrame?.(item,!!visible);
          }else if(item.sound){
            const sound=item.sound;item.sound=null;
            if(item.card)SFX.cardFire(item.id,item.actor==='o',true);
            else SFX.accent(sound,item.rank||0);
          }
        }catch{}
        dirty=true;
      }
      if(!repose&&item.card&&anchor){
        try{animatePrint(item,anchor);}catch(e){release(item);item.full=false;}
      }
    }
    const dpr=Math.min(2,Math.max(1.5,window.devicePixelRatio||1));
    if(layer.width!==Math.round(w*dpr)||layer.height!==Math.round(h*dpr)){
      layer.width=Math.round(w*dpr);layer.height=Math.round(h*dpr);dirty=true;
    }
    if(!dirty)return;
    const c=ctx;c.imageSmoothingQuality="high";c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
    // Hold all departing dice from the very first frame, including those
    // waiting for a stagger. A turn change drops the tiles with their cues.
    if(!centerBusy)for(const item of active){
      if(!item.tile||item.tile.owner!==item)continue;
      const k=tileAlpha(item);
      if(!k)continue;
      const b=item.b,x=b.x*w,y=b.y*h,bw=b.w*w,bh=b.h*h;
      c.save();c.globalAlpha*=k;
      oval(c,x+bw*.06,y+bh*.36,bw*.44,bh*.17,'#230f0c48');
      oval(c,x,y+bh*.36,bw*.32,bh*.12,'#210f0b44');
      const tile=item.tile;
      c.drawImage(tile.canvas,tile.x*w,tile.y*h,tile.w*w,tile.h*h);
      c.restore();
    }
    if(!centerBusy)for(const item of active){
      if(item.info?.links&&item.t!=null)joinKeep(c,item,w,h);
    }
    for(const item of active){
      if(item.t==null){
        if((item.tile||item.info?.loop)&&item.enchant&&item.painted&&item.surface&&!centerBusy){
          const b=item.b;
          c.save();c.translate(b.x*w,b.y*h);c.scale(b.w*w/48,b.w*w/48);
          inlays.paint(c,{...item,t:0},item.surface);c.restore();
        }
        continue;
      }
      if(item.kind==='strike')continue;
      if(item.scene){
        if(centerBusy&&!item.scene.opts.burn){
          if(item.scene.finish){item.scene.finish();item.end=now;}
        }else{
          c.save();
          try{motion.paint(c,item.scene,item.t,now,w,h,root);}
          catch(e){console.warn('Card paint',item.id,e);item.end=now;}
          finally{c.restore();}
        }
        continue;
      }
      if(item.reply){
        if(!centerBusy||!item.reply.row)drawReply(c,item,w,h);
        continue;
      }
      if(!centerBusy||item.card){if(!repose)receipt(root,item,w,h);}
      else if(item.number)item.number.style.opacity=0;
      if(item.card||item.support)continue;
      if(item.tile&&centerBusy){unlight(item);continue;}
      if(item.flight){if(!centerBusy)collect(c,item.flight,item.t,w,h);continue;}
      const b=item.b;
      const size=Math.min(w/325,Math.max(.64*w/390,b.w*w/50));
      const strength=item.kind==='blast' ? .78 : 1;
      const x=b.x*w,y=b.y*h;
      const s=strength*Math.min(size,Math.max(.64*size,(Math.min(x,w-x)-1)/38));
      c.save();
      try{
        if(item.tile)c.globalAlpha*=tileAlpha(item);
        if(centerBusy&&b.y>.22&&b.y<.78){
          // Leave the word or toss in charge at the centre of the table.
          const fade=cl((item.t-.06)*5);
          c.globalAlpha*=1-.97*fade;
        }
        c.translate(x,y);
        if(item.fracture){
          const k=b.w*w/48;
          c.scale(k,k);
          if(!item.still){
            const hit=cl((item.t-.12)*2.45);
            if(hit>0&&hit<1){
              c.save();c.globalAlpha*=1-hit;
              oval(c,1,13,16+19*hit,7+6*hit,'#2e100c55');
              for(const dir of [-1,1])for(let j=0;j<3;j++){
                const x=dir*(13+hit*(24+8*j)),y=12+j*4-12*hit;
                path(c,[[x,y],[x+dir*(8-j),y-4+j],[x+dir*3,y+2]],j===0?'#ffcd72':'#b27742',ink,.8);
              }
              c.restore();
            }
          }
          FarkFracture.paint(c,item.fracture,item.t,item.palette||chips.bone);
          if(item.full&&item.tooth&&!item.still)gestures.tooth(c,item.t);
          continue;
        }
        if(item.info?.impact&&!item.surface)continue;
        if(item.surface&&item.painted&&inlays){
          c.save();
          c.scale(b.w*w/48,b.w*w/48);
          if(!centerBusy)wash(c,item);else unlight(item);
          const attached=inlays.paint(c,item,item.surface);
          c.restore();
          if(attached)continue;
        }
        const reach=34*s;
        c.translate(Math.max(-4,Math.min(4,Math.max(reach-x,Math.min(0,w-x-reach)))),0);
        c.scale(s,s);
        if(!item.surface||!item.painted){
          if(!centerBusy)wash(c,item);else unlight(item);
        }
        paint(c,item.kind,item.t,item.still,item.palette,item.seed,item.painted,false,item.info,item.full);
      }finally{c.restore();}
    }
    // A new fracture is issued at contact. The splitting seal should
    // still be on top of those fragments for the last quarter second.
    if(!centerBusy)for(const item of active){
      if(item.kind==='strike'&&item.t!=null)skullStrike(c,item,w,h);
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
      cleanup(){layer?.remove();layer=ctx=owner=null;active.forEach(release);active.clear();}});
  }
  function capture(el){
    try{return box(el,document.getElementById('screen-match'));}catch(e){return null;}
  }
  function play(kind,el,opts={}){
    try{
      if(!G||window.FKFX?.on===false||G._endMatchFired||!kind||!el||_currentScreen!=='match')return false;
      const root=document.getElementById('screen-match'),origin=opts.origin||box(el,root);
      if(!origin)return false;
      // The AI chooses its victim before announcing the cast. Its single
      // skull has already left the source on this frame.
      if(kind==='skull'&&opts.enchant)for(const i of active){
        if(i.kind==='strike'&&i.info.source===el&&i.valid())return true;
      }
      // Re-selecting an end die reinforces its flag without stacking two.
      if(kind==='pennant'&&!opts.card)for(const item of active){
        if(item.flag===el&&item.valid())return true;
      }
      if(opts.reply||opts.info?.impact){for(const i of active){
        if(i.valid()&&i.kind===kind&&i.queued===_cues.now()&&((opts.reply&&i.actor===opts.actor)||(opts.info?.impact&&i.host===el)))return true;
      }}
      if(active.size>=16)return false;
      if(opts.card)for(const item of active){
        if(item.card&&item.actor===opts.actor&&Math.abs(item.b.x-origin.x)<.02&&item.valid()){
          if(item.kind===kind&&_cues.now()-item.start<360)return true;
          release(item);active.delete(item);
        }
      }
      const still=_quietMotion(),start=_cues.now()+(still?0:opts.delay||0);
      const ms={steam:1290,steady:1030,ledger:1170,scales:1180,scroll:1260,orbit:1110,
        fuse:1050,skull:1160,shield:1130,iron:780,flint:720,lead:810,swap:1060,rope:1030,mercury:1050,bloom:1170,honey:1120,honeycomb:1150,snuff:1320,blast:1100,change:890};
      const end=start+(still?560:opts.duration||Math.max(opts.card?980:1000,ms[kind]||0));
      mount(root);
      if(!layer)return false;
      const palette=opts.material&&paletteFor(opts.material);
      const fromRival=opts.actor==='o';
      const info=opts.trade?{...opts.info,fromRival,reach:Math.min(76,Math.max(42,(fromRival?.78-origin.y:origin.y-.19)*root.clientHeight*48/(root.clientWidth*origin.w))),
        outgoing:paletteFor(fromRival?opts.trade.theirs:opts.trade.mine),incoming:paletteFor(fromRival?opts.trade.mine:opts.trade.theirs)}:opts.info;
      // Fragments replace the die. Other die art needs a live host or
      // its captured bank tile. Trade stays attached to the same chip.
      const host=kind!=='strike'&&!opts.reply&&!opts.card&&!opts.fracture&&!opts.fragments&&el.matches?.('.die,.d3chip')?(opts.replacement||el):null;
      const d=host&&window.D3X?._dieOfChip?.(host);
      const chip=d?.chip,pose=surface(d,origin,opts.enchant||kind==='mercury'?host:null,root);
      if(typeof window!=='undefined')window.DLG?.action?.(end-_cues.now());
      active.add({kind,reply:opts.reply,host,chip,info,
        sound:opts.silent||opts.info?.impact||opts.fracture||opts.fragments?null:
          opts.info?.caught?(kind==='rope'?'caught':'veiled'):kind,
        surface:pose,enchant:!!opts.enchant,id:opts.id,amount:opts.amount,queued:_cues.now(),full:complete(),tooth:opts.material==='grogs_tooth',rgb:[0,0,0],painted:ready(),fracture:opts.fracture,seed:Math.floor(origin.x*120),actor:opts.actor,card:opts.card,b:origin,still,start,end,
        flag:kind==='pennant'&&!opts.card?el:null,follow:opts.follow||(opts.card?()=>el:null),valid:_tableValid(),palette});
      return true;
    }catch(e){console.warn('Table effect',kind,e);return false;}
  }
  // A Palm pays only the kept neighbour(s), never a vacant or unselected lane.
  function playRelic(source,die,row,kept,amount){
    const kind=materials[source];
    if(kind!=='palm')return play(kind,die.el,{amount});
    const i=row.indexOf(die),neighbors=[-1,1].filter(s=>row[i+s]&&kept.includes(row[i+s]));
    if(i<0||!neighbors.length)return false;
    const origin=capture(die.el),reach={},targets={};
    const rect=document.getElementById('screen-match')?.getBoundingClientRect();
    for(const s of neighbors){
      const b=capture(row[i+s].el);
      if(b&&origin?.w){
        reach[s]=Math.min(52,Math.max(22,Math.abs(b.x-origin.x)*39/origin.w));
        if(rect?.width)targets[s]=[(b.x-origin.x)*48/origin.w,(b.y-origin.y-b.h*.16)*48*rect.height/(rect.width*origin.w)];
      }
    }
    return play(kind,die.el,{origin,amount,info:{neighbors,reach,targets}});
  }
  function card(actor,id,slot,amount,silent=false){
    const kind=cards[id]||(bosses[id]&&id);
    if(!kind)return false;
    const find=()=>_liveCard(actor,id,slot);
    try{return play(kind,find(),{actor,id,amount,card:true,silent,follow:find});}catch(e){return false;}
  }
  // One response per resolved event. Row gestures use the outside edges of
  // the dice that were actually saved. A banked rescue belongs to the flag.
  const responses={
    ward:'brace',warded:'parry',aegis:'brace',safety_net:'net',thick_skin:'hide',
    mabels_stitch:'sew',second_wind:'wind',iron_stomach:'pot',brutus_grit:'anvil',
    martyr:'plume',loose_thread:'sew',jade:'seed',amber:'sap',fools_gold_f:'flip',encore:'again',
    one_more_round:'round',the_last_stitch_npc:'sew',hold_the_line:'brace',sundays_rest:'rest',
    pickpocket:'pluck',reprisal:'hook',ill_omen:'eclipse',retort:'riposte'
  };
  function reaction(c,kind,t,L,R,boost){
    const span=R-L,hit=beat((t-.34)*4),u=cl((t-.075)/.77),arc=beat(u);
    const grow=ease(t*4)*(1-cl((t-.74)*4)**2);
    const x=L+span*u,y=5-9*arc;
    c.save();c.lineCap=c.lineJoin='round';
    c.globalAlpha*=cl(t*8)*cl((1-t)*6);
    const mark=(id,a,b,h,r=0,s=1)=>stamp(c,id,a,b,h*grow,r,s);
    const ribbon=(pts,tone,width)=>{
      stroke(c,pts,ink,width+1.5);stroke(c,pts,tone,width);
    };
    if(kind==='sew'||kind==='net'){
      // One continuous thread. The needle alternates under and over the seam.
      const stitch=kind==='sew',n=Math.max(3,Math.round(span/17));
      const point=p=>[L+span*p,3+4*sin(p*PI*n)+3*sin(p*PI)];
      for(let j=0;j<n*u;j++){
        const a=j/n,b=Math.min((j+1)/n,u);
        ribbon(seq(7,v=>point(a+(b-a)*v)),j%2?'#bf7240':cream,2.4);
        if(!stitch)ribbon(seq(7,v=>{const [p,q]=point(a+(b-a)*v);return [p,7-q];}),butter,1.65);
      }
      const [a,b]=point(u);
      if(stitch){
        const r=.38*cos(u*n*PI);
        at(c,a,b,r,grow,()=>{
          path(c,[[-11,0],[-8,-2],[15,0],[-8,2]],'#dce5d7',ink,1.15);
          oval(c,-7,0,1.7,.87,ink);
        });
        mark(31,a-6,b-12-4*arc,18,.23*sin(21*t));
      }else mark(28,a,b,18,.5*u);
    }else if(kind==='wind'||kind==='plume'||kind==='sap'||kind==='flip'){
      for(let j=0;j<2;j++){
        const f=cl(t*1.3-.085*j);
        if(!f||f>=1)continue;
        const tail=seq(18,v=>{
          const p=Math.max(0,u-(.12+.11*j)*v);
          return [L+span*p,6-9*beat(p)+j*4+3*sin(p*10+j)];
        });
        stroke(c,tail,j?'#e5a456':cream,beat(f)*(j?1.5:2.8));
      }
      if(kind==='flip')toss(c,x,y-8*beat(2*u%1),u*2,22*grow);
      else if(kind==='sap'){
        for(let i=1;i<=3;i++)mark(2,x-7*i,y+5*sin(i*2+11*t),14-i*3,.9);
        mark(3,x,y,23,.37*sin(9*t));
      }else{
        mark(14,x,y-2,30,.28+.58*sin(8*t));
        if(kind==='wind')for(let i=0;i<3;i++){
          const z=cl((t-.09-i*.18)*2.45);
          if(z>0&&z<1)stamp(c,25,L+span*(.18+i*.29),3-13*z,16*beat(z),1.1+z);
        }
      }
    }else if(kind==='anvil'||kind==='pot'){
      const fall=ease(t/.35),lift=beat((t-.35)*2);
      mark(kind==='pot'?32:38,0,5+4*hit,30,-.1*hit);
      if(kind==='pot')mark(33,0,-6-24*(1-fall)-11*lift,16,-.49*lift);
      else mark(37,4,-14-27*(1-fall)-12*lift,28,-1.3+1.6*fall-1.17*lift);
      flecks(c,0,-3,(t-.345)*2.2,butter,3,6,19);
    }else if(kind==='pluck'||kind==='hook'||kind==='eclipse'){
      const reach=ease(t*3.1)-ease((t-.48)*2.4),a=-17*reach;
      if(kind==='pluck')mark(34,a+7,5,19,.14,-1);
      else if(kind==='hook')mark(16,a+7,0,26,-1.5+1.45*reach);
      else mark(17,a+5,1,27,t*3);
      toss(c,a-3,2-12*hit,t,15*grow);
    }else if(kind==='riposte'){
      for(const side of [-1,1])mark(16,side*(15-9*ease(t*3)+6*hit),1,31,side*(.25-1.25*ease(t*3)+.45*hit));
      flecks(c,0,-3,(t-.31)*2.1,cream,1,5,17);
    }else if(kind==='seed'){
      for(const side of [-1,1]){
        const a=side*(7+(.23*span)*arc);
        mark(0,a,5-17*arc,23,.7*side-.3*sin(t*10),side);
      }
      mark(1,0,-5-11*arc,26*ease(t*3),-.5+.65*ease(t*3));
    }else if(kind==='round'){
      // Grog tips the actual tankard above the dice he got back.
      mark(19,0,5-11*arc,19,-.65+1.3*u);
      for(const side of [-1,1]){
        const travel=side*(15+Math.min(45,span*.27)*(1-ease(t*3.1)) + 7*hit);
        if(!prints?.cut(c,'house',0,travel,-9-5*hit,31*grow,side*(.16-.64*hit),-side))
          mark(23,travel,-9,29,side*(.35-.68*hit));
      }
      flecks(c,0,-19,(t-.28)*2,cream,7,4,18);
    }else if(kind==='rest'){
      for(const side of [-1,1])mark(45,side*(7+11*arc),5-7*arc,17,.14*side);
      mark(17,-3,-1-14*arc,26,.2-.41*arc);
    }else if(kind==='again'){
      for(let i=0;i<2;i++)mark(19,(i-.5)*17,3-13*beat(cl(u*1.65-.4*i)),19,5*u+i);
      mark(30,0,8,21,PI);
    }else{
      const brace=kind==='brace'||kind==='parry',f=ease(t*3.3);
      const n=boost?2:1;
      if(span>65)for(const side of [-1,1]){
        const ps=seq(14,v=>[side*v*f*span*.48,6-9*v*v+hit*4*(1-v)]);
        ribbon(ps,brace?'#86ada7':'#c07445',3);
      }
      if(kind==='hide')mark(29,-7,-13-16*(1-f)-7*hit,26,.22-hit*.3);
      if(kind==='parry')mark(16,16+15*(1-f)+8*hit,-13-13*hit,26,-2.14+hit);
      if(kind==='brace'){
        // The blow lands on the shield. The two fragments fall away
        // outside the brace, leaving the saved dice untouched.
        const incoming=cl(t/.34),away=cl((t-.34)*2.55);
        if(t<.34)mark(10,12*(1-incoming),-43+37*incoming*incoming,19,.48-.67*incoming);
        else if(away<1)for(const side of [-1,1]){
          const x=side*(6+24*away),y=-8-15*beat(away)+16*away*away;
          c.save();c.translate(x,y);c.rotate(side*away*2.2);
          c.beginPath();c.rect(side<0?-13:-1,-12,14,24);c.clip();
          mark(10,-side*5,0,19*(1-away*away),-.2);c.restore();
        }
      }
      for(let j=0;j<n;j++)mark(9,(j-(n-1)/2)*13,3+13*(1-f)+3*hit,30,.21*(j-.5)-.24*hit);
      if(hit)flecks(c,0,-6,(t-.34)*3,cream,4,4,18);
    }
    c.restore();
  }
  function respond(actor,id,opts={}){
    try{
      if(!complete()||!ready())return false;
      const kind=responses[id]||(opts.half?'hide':'again');
      const flag=!!opts.flag;
      const row=flag?[]:(opts.dice||(actor==='p'?G.pool:G.oppDice)||[])
        .filter(d=>!d.kept&&!d.committed&&d.el?.isConnected).map(d=>d.el);
      const el=row[0]||document.getElementById(actor==='p'?'pScore':'oScore');
      if(!el)return false;
      const target=row.length?row:null;
      if(!target&&!flag&&opts.dice)return false;
      const delay=_quietMotion()?0:opts.delay||0,duration=opts.duration||(opts.launch?490:1060);
      const reply={row:target,boost:opts.boost,delay,duration,id,launch:opts.launch};
      // Counterattacks land on the other flag. The moving response owns the hit.
      reply.flagHit=['retort','reprisal','pickpocket','ill_omen'].includes(id);
      const played=play(kind,el,{actor,reply,delay,silent:true,duration:Math.max(380,duration-delay),follow:target?null:()=>el});
      if(played&&!target)arrangeFlags(actor);
      return played;
    }catch(e){return false;}
  }
  // All sources at one tally share its existing window. The swipe gets
  // there before the answering swords, even if the card row is reversed.
  function arrangeFlags(actor){
    const now=_cues.now();
    const row=[...active].filter(i=>i.reply&&!i.reply.row&&i.actor===actor&&
      i.queued===now&&i.t==null&&i.valid());
    if(row.length<2)return;
    row.sort((a,b)=>a.reply.delay-b.reply.delay);
    const span=Math.max(...row.map(i=>i.reply.duration));
    const gap=Math.min(282,Math.round(span*.46/(row.length-1)));
    row.forEach((i,n)=>{
      i.reply.count=row.length;
      i.reply.column=n-(row.length-1)*.5;
      if(i.still)return;
      i.start=now+Math.max(i.reply.delay,n*gap);
      i.end=Math.min(now+span,i.start+Math.round(span*.62));
    });
  }
  function replyBoxes(item,root){
    const boxes=[];
    for(const el of item.reply.row){
      if(!el?.isConnected)continue;
      const d=window.D3X?._dieOfChip?.(el);
      if(d&&(!d.obj.visible||d.roll||d.kick))continue;
      const b=box(el,root);
      if(b?.w)boxes.push(b);
    }
    return boxes.sort((a,b)=>a.x-b.x);
  }
  function drawReply(c,item,w,h){
    const row=item.reply.boxes,scale=Math.min(w/360,1.32);
    let x=item.b.x*w,y=item.b.y*h,span=35;
    if(row){
      const l=row[0],r=row.at(-1);
      x=(l.x+r.x)*w*.5;
      y=Math.min(...row.map(b=>b.y*h-b.w*w*.54))-17*scale;
      span=Math.max(35,(r.x-l.x)*w/scale);
      span=Math.min(span,Math.max(0,2*(Math.min(x,w-x)/scale-20)));
    }
    if(!row&&item.reply.column!=null){
      x+=(item.reply.column*35+(x<w/2?1:-1)*(item.reply.count-1)*13)*scale;
      y=Math.max(y,29*scale);
    }
    c.save();c.translate(x,y);
    const k=item.reply.column!=null?scale*.81:scale;
    c.scale(!row&&x<w/2?-k:k,k);
    const t=item.reply.launch&&!item.still?Math.min(1,item.t*1.38):item.t;
    reaction(c,item.kind,t,-span/2,span/2,item.reply.boost);
    c.restore();
    // Only theft moves points between players. The cut from Retort stops
    // at the attacked pennant. Keep the flight below the turn counter.
    if(!row&&!item.still&&(item.kind==='pluck'||item.kind==='hook'||item.kind==='eclipse')){
      const f=cl((t-.28)/.7),z=beat(f);
      if(z>.001){
        const u=f*f*(3-2*f),to=w*(x>w/2?.213:.787);
        const dx=x+(to-x)*u,dy=y+29*scale*beat(u);
        toss(c,dx,dy,f,18*scale*Math.sqrt(z));
      }
    }
  }
  // Read the real last impact, including fast-rival and Kindred timing.
  // Only a caught die can move the score reveal or protect its reading time.
  function trapTime(handoff){
    let contact=0;
    for(const item of batch()){
      if(!item.info?.caught)continue;
      const u=item.kind==='rope'?(item.info.boost ? .57:.42):.36;
      contact=Math.max(contact,Math.round(item.start-item.queued+u*(item.end-item.start)));
    }
    return handoff==null?contact:contact?Math.max(handoff,contact+380):handoff;
  }
  // One label per physical card. Preserve the ledger and first hit order.
  function bankLabels(notices){
    const lines=[],amounts=new Map();
    for(const [id,label,mine] of notices){
      if(!/^[+−-][0-9]+$/.test(label)){lines.push([id,label,mine]);continue;}
      const key=(mine?'p:':'o:')+id;
      if(!amounts.has(key)){
        const line=[id,0,mine];
        amounts.set(key,line);
        lines.push(line);
      }
      amounts.get(key)[1]+=Number(label.replace('−','-'));
    }
    for(const line of amounts.values())line[1]=(line[1]>0?'+':'')+line[1];
    return lines;
  }
  function breakStrike(src,target){
    try{
      if(_quietMotion()||!ready()||!complete())return 0;
      const from=capture(src?.el),to=capture(target?.el);
      if(!from||!to)return 0;
      const cast=[...active].find(i=>i.kind==='skull'&&i.host===src.el&&i.enchant&&i.valid());
      if(cast?.skull){
        const root=document.getElementById('screen-match');
        const k=from.w/48;
        from.x+=cast.skull.x*k;from.y+=cast.skull.y*k*root.clientWidth/root.clientHeight;
        from.size=cast.skull.size*k;
      }
      const lead=Math.round(165+115*Math.abs(from.x-to.x));
      const duration=lead+250;
      if(!play('strike',target.el,{silent:true,origin:to,duration,
          info:{from,source:src.el,contact:lead/duration}}))return 0;
      if(cast){
        release(cast);active.delete(cast);
      }
      return lead;
    }catch(e){return 0;}
  }
  function skullStrike(c,item,w,h){
    const {from,contact}=item.info,to=item.b,p=cl(item.t/contact),k=w/390;
    const hitSize=46*k;
    if(item.t>=contact){
      const split=(item.t-contact)/(1-contact);
      if(inlays?.splitSeal){
        c.save();c.translate(to.x*w,to.y*h);c.scale(k,k);c.globalAlpha*=cl((1-split)*2);
        inlays.splitSeal(c,split,hitSize/k);c.restore();
      }
      return;
    }
    const point=u=>[(from.x+(to.x-from.x)*u)*w,(from.y+(to.y-from.y)*u)*h-(from.size?26:42)*k*sin(PI*u)];
    const [x,y]=point(p),lift=beat(p),dir=Math.sign(to.x-from.x);
    const trail=seq(13,s=>point(cl(p-.24*(1-s))));
    c.save();c.translate(x,(from.y+(to.y-from.y)*p)*h+13*k);
    oval(c,2,2,13*k*(1-.5*lift),4*k,'#2a110858');c.restore();
    if(lift>.02){
      stroke(c,trail,'#361c17a6',6*k*lift);
      stroke(c,trail,'#d3a472b5',2.3*k*lift,5);
    }
    const size=(from.size?from.size*w:32*k)*(1-p)+hitSize*p+13*k*lift;
    const angle=dir*(-.045*(1-p)-.19*lift);
    if(!inlays?.artwork(c,'skull',x,y,size,angle))stamp(c,10,x,y,size*.87,angle);
  }
  function strikeTimes(count,quiet=false){
    const gap=quiet?0:Math.min(238,Math.floor(366/Math.max(1,count-1)));
    return Array.from({length:count},(_,i)=>({at:i*gap,contact:i*gap+(quiet?0:176)}));
  }
  // The normal bank and handback windows already contain most replies.
  // Only protect the short fast-rival window for a real exchange.
  function bankWindow(ms){
    if(_quietMotion()||window.FKFX?.on===false)return ms;
    const n=[...active].filter(i=>i.reply&&!i.reply.row&&i.queued===_cues.now()&&i.valid()).length;
    return Math.max(ms,n>1?805:n?595:0);
  }
  function impact(kind,dice){
    try{
      if(!ready()||!complete()||_quietMotion())return;
      const live=dice.map(d=>d.el).filter(el=>el?.isConnected).sort((a,b)=>(capture(a)?.x||0)-(capture(b)?.x||0));
      live.forEach((el,i)=>{
        const delay=live.length<2?0:Math.round(66*i/(live.length-1));
        play(kind,el,{follow:()=>el,delay,duration:695-delay,info:{impact:true,direction:i%2?-1:1}});
      });
    }catch(e){}
  }
  function catchLane(kind,el,boost=false){
    if(!el)return false;
    const ms=Math.max(730,_oppDelay(kind==='mist'?1240:1130));
    const others=batch().filter(i=>i.info?.caught);
    const afterFog=kind==='rope'&&others.some(i=>i.kind==='mist');
    const delay=Math.min(ms*.32,(afterFog?Math.min(202,ms*.23):0)+others.filter(i=>i.kind===kind).length*82);
    const info={caught:true,boost};
    const actor=el.closest?.('#oppDiceRow')?'p':'o';
    const ok=play(kind,el,{enchant:true,actor,follow:()=>el,info,delay,duration:ms-delay});
    if(ok&&kind==='rope'&&typeof FarkPlay!=='undefined')info.loop=FarkPlay.takeSnare?.(el);
    return ok;
  }
  // Ordinary banks and motion-reduced play keep the original handoff.
  function depositDelay(items=rewards()){
    let delay=0;
    for(const i of items)if(i.sound)delay=Math.max(delay,i.start-i.queued+245);
    return Math.min(540,delay);
  }
  function bankTime(win,paid){
    const base=win?700:900;
    if(!paid||!G||_quietMotion()||window.FKFX?.on===false||_cues.busy('center'))return base;
    const n=rewards().length;
    return n>1?1220:n?1080:base;
  }
  // Siblings in a single clock tick use one timeline. Sort by the actual
  // projected position, including after an enchant swaps two lanes.
  function choreography(list,ms,amount,quiet=false,moment=''){
    const ordered=list.slice().sort((a,b)=>a.b.x-b.b.x);
    const groups=new Map(),cards=[],flags=[];
    for(const item of ordered){
      if(item.card){cards.push(item);continue;}
      if(item.b.y<.21){flags.push(item);continue;}
      if(!groups.has(item.kind))groups.set(item.kind,[]);
      groups.get(item.kind).push(item);
    }
    const scoring=list.filter(m=>!m.enchant).length;
    const rich=!quiet&&ms>=590&&(!!moment||scoring>=3||amount>=1000||scoring>=2&&amount>=500);
    const slots=[],span=Math.max(1,Math.min(ms-36,1180));
    let i=0;
    // Group scoring twins. Enchants read left to right, even twin seals.
    const chain=ordered.filter(item=>item.enchant&&!item.card&&item.b.y>=.21);
    // Short casts still ripple even when the bank is too small for a flight.
    // Leave the second half of the beat for Kindred's common answer.
    const wave=!quiet&&chain.length>1&&ms>=590;
    const spread=Math.min(280,span*.245,(chain.length-1)*148);
    for(const group of groups.values()){
      const beat=groups.size<2?0:i++/(groups.size-1);
      for(const item of group)slots.push({item,at:beat*.205,length:.795});
    }
    // The whole row answers first. Cards are staggered in reading order,
    // never queued end-to-end. Leave a clear beat at the flag.
    cards.forEach((item,j)=>slots.push({item,at:(groups.size ? .125:0)+.065*j,length:.81}));
    flags.forEach((item,j)=>slots.push({item,at:.19+.09*j,length:.74}));
    for(const slot of slots){
      const lane=chain.indexOf(slot.item);
      if(wave&&lane>=0){
        slot.at=Math.round(spread*lane/(chain.length-1));
        slot.length=Math.min(span-slot.at,Math.round(span*.87));
      }else{
        slot.at=rich?Math.round(Math.min(.30,slot.at)*span):0;
        slot.length=rich?Math.min(span-slot.at,Math.round(span*slot.length)):span;
      }
    }
    // A kept mark also paid its number. Follow that die once, even
    // when its material and its mark both animated on the same bank.
    // Keep the fanfare threshold independent of how many seals fired.
    const sources=[];
    if(rich){
      const used=new Set();
      for(const item of ordered){
        if(item.card||item.info?.caught||item.b.y<=.21)continue;
        const die=item.host||item.b;
        if(!used.has(die)){used.add(die);sources.push(item.b);}
      }
    }
    return {slots,rich,span,sources,land:rich?Math.round(span*.77):0};
  }
  const payouts=new WeakMap();
  function pace(el,to){
    const p=payouts.get(el);
    return p&&p.value===to&&p.valid()&&_cues.now()<=p.start+p.span?p:null;
  }
  // Incoming traps have their own beat at impact, even if a score is
  // committed in the same tick. Never count them twice as a bank reward.
  function rewards(){return batch().filter(i=>!i.info?.caught);}
  function batch(){
    const now=_cues.now();
    return [...active].filter(item=>!item.scene&&!item.reply&&item.kind!=='strike'&&!item.info?.impact&&item.queued===now&&item.t==null&&!item.flight&&!item.still&&item.valid()&&!item.fracture);
  }
  // Sample the scheduled cast, including a chain's stagger and compressed
  // turn. No extra timers or waits. Missing artwork pays out immediately.
  function reached(kind,host,portion){
    for(const i of active)if(i.enchant&&i.kind===kind&&i.host===host&&i.valid()&&!i.still)
      return _cues.now()>=i.start+portion*(i.end-i.start);
    return true;
  }
  function sweepLead(){
    const marks=rewards().filter(i=>i.enchant);
    if(!marks.length)return 0;
    const lead=marks.length>1?460:345;
    for(const i of marks){
      i.start=i.queued+Math.round((i.start-i.queued)*.53);
      i.end=i.queued+lead+215;
    }
    return lead;
  }
  function ripple(){
    if(_quietMotion())return;
    const items=rewards();
    if(items.length<2)return;
    const {slots}=choreography(items,1220,1000);
    for(const {item,at} of slots){
      const span=item.end-item.start;
      item.rank=Math.min(5,Math.round(at/70));
      item.start=item.queued+at;
      item.end=item.start+Math.min(Math.max(span,990),1210-at);
    }
  }
  function cash(actor,total,ms,moment=''){
    try{return payout(actor,total,ms,moment);}catch(e){console.warn('Bank sequence',e);return null;}
  }
  function payout(actor,total,ms,moment){
    if(!G||_quietMotion()||window.FKFX?.on===false||_cues.busy('center'))return null;
    const items=rewards(),plan=choreography(items,ms,total,false,moment);
    const flags=[...active].filter(i=>i.reply&&!i.reply.row&&i.valid()&&i.queued===_cues.now());
    // A counter has to answer the original card, even on a small bank.
    // This doesn't turn it into a celebration or invent a points trail.
    if(!plan.rich&&!flags.length)return null;
    const el=document.getElementById(actor==='p'?'pScore':'oScore');
    const root=document.getElementById('screen-match');
    if(!el||!root)return null;
    const times=new Map(),start=_cues.now(),valid=_tableValid();
    for(const {item,at,length} of plan.slots){
      const reply=item.card&&flags.find(f=>f.reply.id===item.id&&f.actor!==item.actor);
      const strike=reply&&item.id==='retort';
      const offset=reply?Math.max(0,Math.min(plan.span*.36,reply.start-start)-(strike?134:0)):at;
      item.rank=Math.min(5,Math.round(offset/70));
      item.start=start+offset;item.end=start+Math.min(plan.span,offset+length);
      if(item.card)times.set(item.actor+':'+item.id,offset);
    }
    const {span,land}=plan;
    if(!plan.rich)return {times,span,labelsOnly:true};
    const note={value:actor==='p'?G.pPts:G.oPts,start,span,land,valid,times};
    payouts.set(el,note);
    // The trail is decoration. Targets and values always come from the
    // committed bank, and a pause or a handoff cancels its sound and light.
    const origins=plan.sources;
    // At the bank we still have the same die objects. Exclude the empty
    // spaces left by Break, spent sweeps and anything never selected.
    if(moment&&actor==='p'){
      const add=!origins.length;note.hold=[];
      for(const d of G.pool||[]){
        if(!(d.sel||d.committed)||!d.el?.isConnected||d._shattered)continue;
        const source=box(d.el,root);
        if(!source||!(source.w>0&&source.y>.21&&source.y<.84))continue;
        note.hold.push({host:d.el,b:source});
        if(add)origins.push(source);
      }
    }
    const target=box(el,root),bounds=_effectBounds(el),rect=root.getBoundingClientRect();
    if(target&&bounds&&rect.width){
      target.x=(bounds.left+bounds.width/2-rect.left)/rect.width;
      const from=origins.length?origins:[{x:.5,y:.56}];
      const pick=from.length<3?from:[from[0],from[Math.floor(from.length/2)],from.at(-1)];
      mount(root);
      if(layer)active.add({valid,start,end:start+span,flight:{pick,target,prize:total>=3000||!!moment,moment},b:target});
    }
    const sound=actor==='p'&&total>0&&G.pPts<G.target;
    _cues.later(land,()=>{
      FarkScoreInk.accent(el,'gold',total);
      if(sound)SFX.bank(total,moment);
      if(actor==='p')Haptic.bank();
    },valid);
    return note;
  }
  function collect(c,{pick,target,prize,moment},t,w,h){
    const endX=target.x*w,endY=target.y*h;
    const sign=endX<w/2?-1:1;
    // On a comeback, the candlelight gathers around the scoring dice
    // before the final coins lift. A chain answers in throw order.
    if(moment&&t<.56){
      pick.forEach((b,i)=>{
        const u=cl((t-.028*i)/.46),k=sin(PI*u);
        if(k<=.001)return;
        const fire=moment==='HOT STREAK'||moment.startsWith('HOT DICE ×');
        const x=b.x*w,y=b.y*h,r=Math.min(46,w*.106);
        light(c,x,y,r*(.65+.55*k),fire?'#ff7e2c':'#ffd271',k*.27);
        for(const side of [-1,1]){
          const dx=side*(.45+.29*u)*r,dy=(.21-u*.9)*r;
          star(c,x+dx,y+dy,r*k*(side<0?.066:.098),fire?butter:cream);
        }
      });
    }
    // Spin along short curved paths, bending round the status line.
    for(const [i,b] of pick.entries()){
      const p=cl((t-.405-.035*i)/.33);
      if(!p||p>=1)continue;
      const curve=u=>{
        const v=1-u;
        // Rise off the scoring die first, then sweep above the other faces.
        const x=b.x*w,y=b.y*h,high=y-Math.min(105,Math.abs(endY-y)*.64);
        return [v*v*(1+2*u)*x+3*u*u*v*(endX+sign*19)+u*u*u*endX,
          v*v*v*y+3*u*v*v*high+3*u*u*v*(endY+24)+u*u*u*endY];
      };
      const [x,y]=curve(p),fade=Math.min(1,p*6,(1-p)*6);
      const trail=seq(12,f=>curve(Math.max(0,p-f*.135)));
      c.save();c.globalAlpha*=fade;
      stroke(c,trail,'#c5752d',4.5,i);stroke(c,trail,cream,2.3,i);
      toss(c,x,y,p,Math.min(22,w*.054)*(.82+.18*sin(p*PI)));
      c.restore();
    }
    // On a landmark payment, a fan of small gold leaves follows the last
    // coin. Aim inwards from the flag and keep the score itself readable.
    if(prize&&t>.57){
      const size=Math.min(1.4,w/380);
      for(let i=0;i<7;i++){
        const u=cl((t-.57-.013*i)/.35);
        if(u<=0||u>=1)continue;
        const a=-1.08+i*.34+.08*sin(i*7),r=(15+(23+9*cos(i*3))*(1-(1-u)**3))*size;
        const x=endX+sign*r*cos(a),y=endY+r*sin(a)+10*u*u*size;
        const k=sin(PI*Math.pow(u,.76))*size;
        if(i%3===1)star(c,x,y,k*5);
        else at(c,x,y,a*sign+u*.38,k,()=>path(c,[[-5,0],[1,-2.1],[4,-.6],[1,1.7]],i%2?butter:cream,'#934418',.65));
      }
    }
    if(t>.72){
      const f=cl((t-.72)/.28);
      light(c,endX,endY,38,'#ffbe43',.28*beat(f));
      for(const side of [-1,1])star(c,endX+side*(17+9*f),endY+side*9-10*f,6*beat(f));
    }
  }
  // Fit only the rest of the performance into the existing handover. Keep
  // the pose continuous and compress the stagger on cues still waiting.
  function fit(ms){
    if(!active.size||!Number.isFinite(ms)||ms<240||_cues.busy('center'))return;
    const now=_cues.now(),until=now+ms-32;
    for(const item of active){
      if(item.still||item.flight||item.kind==='strike'||item.end<=until||!item.valid())continue;
      if(item.start>=now)item.start=now+Math.min((ms-32)*.32,item.start-now);
      else item.start=now-(now-item.start)*(until-now)/(item.end-now);
      item.end=until;
    }
  }
  // Keep the scoring indices in the resolver's space. Branded faces
  // don't participate and must never become a point of the constellation.
  function contributors(kind,index,hand,count){
    if(kind==='honey')return hand?.patterns?.find(p=>p.type==='kind'&&p.indices.includes(index))?.indices||[];
    if(kind==='sky')return Array.from(hand?.usedIndices||Array.from({length:count},(_,j)=>j));
    return [];
  }
  function joinKeep(c,item,w,h){
    const {links}=item.info,t=item.t,stars=item.kind==='sky';
    const k=w/390,p=cl((t-.06)*2),fade=cl((1-t)*4);
    if(!p||!fade||item.still)return;
    const pts=[];
    for(const {host,b} of links){
      if(!b||(!item.tile&&!host?.isConnected))return;
      if(item.tile&&![...active].some(i=>i.chip===host&&i.tile&&tileAlpha(i)>.08))return;
      pts.push([w*b.x,h*b.y+(stars?-1:1)*(b.h*h*.43+4*k)]);
    }
    pts.sort((a,b)=>a[0]-b[0]);
    c.save();c.globalAlpha*=fade*(item.tile?tileAlpha(item):1);
    for(let i=1;i<pts.length;i++){
      const [x,y]=pts[i-1],[u,v]=pts[i],q=cl(p*(pts.length-1)-i+1);
      if(!q)break;
      const sag=stars?-3:5+7*sin(PI*t);
      const cord=seq(14,n=>[x+(u-x)*q*n,y+(v-y)*q*n+sag*k*sin(PI*q*n)]);
      stroke(c,cord,stars?'#25314a':'#723720',k*(stars?2.7:4.8));
      stroke(c,cord,stars?'#a9d6ec':'#f3a127',k*(stars?1.25:3.1));
      if(!stars&&q>.52){
        const a=(x+u)*.5,b=(y+v)*.5+k*sag;
        oval(c,a,b+k,k*2.35,k*(1.7+3*sin(PI*t)),'#e98619','#8e451c');
        oval(c,a-k*.6,b,k*.7,k*1.5,cream);
      }
    }
    if(stars)pts.forEach(([x,y],i)=>{
      const r=k*cl(1+p*(pts.length-1)-i)*(3.7+1.6*sin(13*t+i));
      if(r>.1)path(c,[[x,y-r*1.5],[x+r*.32,y-r*.3],[x+r,y],[x+r*.24,y+r*.28],[x,y+r*1.4],[x-r*.33,y+r*.25],[x-r,y],[x-r*.29,y-r*.3]],cream,'#2e3443',1);
    });
    c.restore();
  }
  function commit(ev){
    if(ev.preview)return;
    try{
      const dice=ev.resolved.dice||ev.sel;
      const effects=awards(dice,ev.resolved,_dieEffect);
      const bloom=ev._bsEffects.some(e=>e.source==='bloom'&&e.amount>0);
      const seen=new Map(effects);
      if(bloom)for(const d of ev.jade)seen.set(d,'bloom');
      const joined=new Set();
      for(const [i,[d,kind]] of [...seen].entries()){
        const indices=contributors(kind,dice.indexOf(d),ev.resolved.hand,dice.length);
        const key=kind+indices.join(',');
        let info;
        if(indices.length>1&&!joined.has(key)&&!_quietMotion()){
          joined.add(key);
          info={links:indices.map(j=>({host:dice[j]?.el,b:capture(dice[j]?.el)}))};
        }
        // Starstone pays on bank. Bloom is already voiced by the source card.
        play(kind,d.el,{delay:i*48,info,silent:kind==='sky'||kind==='ledger'||kind==='bloom'});
      }
      const ids=new Set(ev._bsEffects.map(e=>e.source));
      if(ev.wildJade.length&&(ev.actor==='p'?G.pF:G.oF)?.some(c=>c.id==='cultivate'&&!c.broken))ids.add('cultivate');
      const kept=ev.resolved.hand.usedIndices.map(i=>dice[i]).filter(Boolean).sort((a,b)=>a.lane-b.lane);
      for(const id of ids){
        if(id==='short_fuse'&&kept.length)action(ev.actor,id,kept,{committed:true});
        if(id==='vanguard_f'&&ev.hitFirst)action(ev.actor,id,[ev.firstDie||kept[0]],{committed:true});
        if(id==='cultivate'){
          const grow=ev.wildJade.map(d=>d.lane),earned=ev.paidGrowth||[];
          action(ev.actor,id,ev.scoredJade.filter(d=>grow.includes(d.lane)||earned.includes(d.lane)),
            {grow,earned,paired:!!bloom,committed:true,delay:bloom?124:0});
        }
        const ops=ev._bsEffects.filter(op=>op.source===id&&op.amount);
        const mul=ops.some(op=>op.op==='multiply');
        const n=ops.reduce((v,op)=>mul?v*op.amount:v+op.amount,mul?1:0);
        const contact=id==='short_fuse'&&kept.length||id==='vanguard_f'&&ev.hitFirst||id==='cultivate'&&ev.scoredJade.length;
        card(ev.actor,id,undefined,n?(mul?'×'+n:'+'+n):null,!!contact);
      }
      ripple();
      FarkScoreInk.commit(ev,seen);
    }catch(e){console.warn('Keep effects',e);}
  }
  // The offline printer awaits every sheet before drawing the first frame.
  function layers(id,tier){
    prepare();
    return [...prints.layers(bosses[id]||deals[id]?id:cards[id],tier),brush,detail,props].filter(Boolean);
  }
  return Object.freeze({prepare,action,signature,launch,cards,bosses,deals,brands,materials,awards,contributors,icon,inlays,catchLane,reaction,respond,impact,breakStrike,trapTime,strikeTimes,bankLabels,bankWindow,bankTime,depositDelay,bankExit,syncDice,reflected,fit,reached,pace,ripple,sweepLead,cash,choreography,relic:playRelic,capture,play,card,commit,paint,face,layers});
})();
if(typeof module!=='undefined')module.exports=FarkMarks;
