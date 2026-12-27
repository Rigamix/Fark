// Cards are printed with draw(..., 0). The live surface uses the same
// geometry, brush atlas, and animation endpoints as that print.
const FarkPrints=(()=>{
  'use strict';
  const {sin,cos,PI}=Math,tau=2*PI;
  const stage=typeof Image==='undefined'?null:new Image();
  if(stage)stage.src='assets/fark/stages.webp?v=1';
  // Boss signatures have a single print. Only the illustration moves.
  const bosses=Object.freeze({
    grogs_flask:'amber',second_wind:'vagabond',gamblers_eye:'jade',loan:'obsidian',
    frozen_die:'silver',alchemists_chisel:'jade',double_down:'starstone',the_pyre:'obsidian',
    her_lucky_coin:'obsidian',one_more_round:'amber',grogs_bump:'obsidian',
    the_last_stitch_npc:'silver',measure_twice:'jade',worn_thimble:'starstone',the_nightshift:'starstone',mabels_pinch:'jade',
    quick_hands:'vagabond',the_skim:'jade',beginners_luck:'amber',the_lords_seal:'vagabond',sticky_fingers_die:'jade',
    interest_due:'vagabond',fine_print:'starstone',severance_npc:'jade',the_audit:'silver',collateral_die:'vagabond',corvus_writ:'jade',
    hold_the_line:'obsidian',iron_gate_npc:'silver',campaign_veteran:'obsidian',steady_hands:'silver',old_partners_badge:'amber',
    the_verdict_npc:'obsidian',point_of_order:'silver',fathers_die:'jade',the_oath_npc:'vagabond',family_crest:'starstone',
    royal_seizure:'vagabond',crown_authority:'starstone',the_quiet_decree:'jade',sundays_rest:'starstone',old_roads:'jade',the_royal_purse:'vagabond',
    blessed_confiscation:'starstone',blessed_dice:'jade',the_sermon:'obsidian',judgment_npc:'silver',never_saw_a_robe:'starstone',communion_wine:'vagabond'
  });
  // Run cards use individual painted grounds and one warm tavern rim.
  const deals=Object.freeze({
    the_tab:'amber',hair_of_the_dog:'obsidian',double_stakes:'jade',
    high_table:'silver',marked_table:'vagabond',for_keeps:'starstone'
  });
  // Frame treatment belongs to the deck, never to the boss card's rules.
  const abbey=new Set(['blessed_confiscation','blessed_dice','the_sermon','judgment_npc','never_saw_a_robe','communion_wine']);
  const court=new Set(['royal_seizure','crown_authority','the_quiet_decree','sundays_rest','old_roads','the_royal_purse']);
  const guild=new Set(['quick_hands','the_skim','beginners_luck','the_lords_seal','sticky_fingers_die',
    'interest_due','fine_print','severance_npc','the_audit','collateral_die','corvus_writ',
    'hold_the_line','iron_gate_npc','campaign_veteran','steady_hands','old_partners_badge']);
  const finish=id=>abbey.has(id)||court.has(id)?3:guild.has(id)?2:1;
  const fields={amber:0,silver:1,starstone:2,jade:3,vagabond:4,obsidian:5};
  const ready=()=>stage?.naturalWidth===1024&&stage.naturalHeight===1024;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const step=(t,a,b)=>{const p=clamp((t-a)/(b-a));return p*p*(3-2*p);};
  const jump=(t,a,b)=>{const p=clamp((t-a)/(b-a));return 4*p*(1-p);};
  const ink='#352025',gold='#ffce60',cream='#ffedbc';
  // Coordinates refer to the trimmed transparent pieces in each atlas.
  const boxes={
    house:[[63,41,335,355],[447,75,359,288],[879,36,329,364],
      [74,472,270,307],[465,440,325,358],[853,451,355,336],
      [32,844,355,372],[439,832,358,398],[840,831,393,391]],
    abbey:[[ 68,42,298,350],[448,28,350,375],[844,67,393,324],
      [42,429,324,389],[433,431,390,383],[843,434,392,381],
      [26,942,374,177],[473,843,291,391],[854,847,363,373]],
    parry:[[73,84,497,644],[620,88,492,642],[1164,85,516,645],[1745,84,120,622]],
    grip:[[36,112,441,315],[547,112,442,317],[1048,112,454,318],[120,615,285,299],[632,615,285,299],[1144,615,286,299]],
    night:[[60,46,196,259],[364,38,213,267],[656,28,252,275],[986,62,224,228],[40,345,239,255],[328,325,285,289],[637,390,294,182],[977,342,240,255],[29,669,278,239],[392,664,172,248],[645,705,273,163],[987,657,215,251],[27,966,268,257],[334,957,272,269],[670,955,241,276],[974,946,252,287]],
    guild:[[63,66,190,229],[352,43,236,260],[669,75,229,221],[974,24,233,277],[25,355,265,256],[355,361,245,237],[676,374,204,188],[976,361,255,222],[38,665,244,243],[331,659,280,251],[642,660,279,244],[957,664,281,239],[81,954,166,288],[377,950,188,292],[661,966,239,268],[963,961,258,281]]
  };
  const trims=['silver','amber','jade','obsidian','starstone','vagabond'];
  const sheets={};
  function sheet(key){
    if(!sheets[key]&&typeof Image!=='undefined'){
      const img=sheets[key]=new Image();
      img.src='assets/fark/tiers/'+key+'.webp?v=1';
    }
    return sheets[key];
  }
  function layers(kind,tier){
    if(deals[kind])return ['hair_of_the_dog','double_stakes','high_table'].includes(kind)?[sheet('house')]:[];
    if(bosses[kind]){
      const keys=finish(kind)>1?['rims']:[];
      keys.push(abbey.has(kind)?'abbey':'house');
      if(['quick_hands','mabels_pinch','sticky_fingers_die','collateral_die','royal_seizure'].includes(kind))keys.push('grip');
      return keys.map(sheet);
    }
    const keys=tier>1?['rims']:[];
    if(kind==='steady')keys.push('grip');
    else if(kind==='riposte')keys.push('parry');
    else if(tier>1)keys.push(['change','fool','bloom','honey','honeycomb','steam','reclaim'].includes(kind)?'guild':'night');
    return keys.map(sheet);
  }
  function piece(c,key,id,x,y,h,r=0,sx=1,px=.5,py=.5){
    if(h<.1)return;
    const [l,t,w,b]=boxes[key][id],s=h/b;
    c.save();c.translate(x,y);c.rotate(r);c.scale(s*sx,s);
    c.drawImage(sheet(key),l,t,w,b,-px*w,-py*b,w,b);
    c.restore();
  }
  function create({stamp,stroke,oval,at,seq,light,star,flecks,line,path}){
    function bossPicture(c,k,t){
      const a=sin(PI*t),lift=a*a,hit=jump(t,.29,.68),tip=sin(t*tau)*a;
      const art=(...args)=>stamp(c,...args);
      const gleam=(x,y,j=0)=>star(c,x,y,2.7+3*jump(t,.24+j,.57+j));
      const shadow=(y,w)=>oval(c,0,y,w*(1-.18*lift),3.7,'#27131c55',null,-.06);
      const gold=(x,y,h,r=0)=>art(8,x,y,h,r+.36*tip,1-.87*hit);
      const die=(x,y,h,sign=1)=>art(19,x,y-10*lift,h,.18*sign+sign*tau*step(t,.12,.87));
      const cross=(x,y,h)=>{art(16,x,y,h,-.8+.37*tip);art(16,x,y,h,.8-.37*tip)};
      const house=(...args)=>piece(c,'house',...args);
      const crown=(x,y,r=0)=>house(1,x,y-6*lift,31,r+.2*tip);
      const mug=(x,y,r,s)=>house(0,x,y,61*s,r);
      const thread=(x,y,n)=>{
        const points=seq(42,u=>[x+u*n,y+6*sin(u*7+tip*1.8)+2*lift]);
        line(c,points,ink,3.7);line(c,points,'#dc5037',1.95);
      };
      const seal=(x,y,h)=>at(c,x,y-6*hit,-.18+tip*.28,h/34,()=>{
        for(const d of [-1,1])path(c,[[0,7],[d*12,4],[d*16,25],[d*8,20],[d*5,26]],'#a53724');
        oval(c,0,0,16,16,'#be4228',ink);oval(c,0,1,12,12,'#832028','#ec8251');
        star(c,0,1,7);
      });
      const quill=(x,y)=>art(14,x+6*tip,y+6*hit,45,-.2+.34*tip);
      switch(k){
        case 'grogs_flask':
          shadow(34,24);mug(-8,7-10*lift,-.24+.69*hit,.96);
          die(11+6*tip,-25+8*hit,23);die(19-4*tip,22,19,-1);break;
        case 'second_wind':
          thread(-29,19,56);art(31,-10,-3,43,-.22+.18*tip);
          at(c,11,-8+13*hit,.35+.34*tip,1,()=>{
            path(c,[[-2,-30],[2,-30],[0,31]],'#f4eccd');
            oval(c,0,-28,3,6,'#fbebb4',ink);thread(-24,-28,24);
          });die(13,23,20);gleam(-21,-27);break;
        case 'gamblers_eye':
          for(const d of [-1,1])die(16*d,21+3*d,24,d);
          path(c,[[-30,-13],[-16,-26],[0,-30],[16,-26],[30,-13],[14,-2],[1,2],[-14,-2]],cream);
          oval(c,6*tip,-14,12,13,'#cd7c2b',ink);
          oval(c,6*tip,-14,5,10,ink);gleam(-3+6*tip,-20);break;
        case 'loan':
          art(43,-5,4,42,-.27);quill(10,-19);gold(-10,18-6*hit,28);gold(12,25-14*lift,19);break;
        case 'frozen_die':
          shadow(33,24);
          for(let i=0;i<6;i++){
            const r=tau*i/6+.2+.26*tip;
            at(c,0,0,r,1,()=>path(c,[[-6,-18],[0,-31-6*lift],[6,-18],[1,-14]],'#a0e0ea','#3c505d'));
          }
          art(19,0,0,37,.13+.05*tip);gleam(15,-16);gleam(-15,15,.22);break;
        case 'alchemists_chisel':
          shadow(31,24);art(38,-1,15,35);
          art(16,4+12*tip,-10-7*lift,61,-.89-.28*tip);
          gleam(-13,5);gleam(-22,1,.06);break;
        case 'double_down':
          art(17,1,-16,44,.23+.4*tip);
          for(const d of [-1,1])die(d*(14+4*hit),12+d*7,27,d);
          gleam(19,-24);gleam(-24,-9,.21);break;
        case 'the_pyre':
          art(43,0,24,24,.03);
          for(const d of [-1,1,0])at(c,d*13,16,0,1,()=>{
            const h=(d?32:55)+lift*(8-3*d);
            path(c,[[-9,0],[-12,-h*.43],[-5+tip*6,-h*.71],[-4*d+9*tip,-h],[10,-h*.5],[10,0]],'#f57123');
            path(c,[[-6,0],[-1+5*tip,-h*.6],[7,0]],'#ffe284',null);
          });gleam(19,-24);break;
        case 'her_lucky_coin':
          shadow(28,22);gold(0,-1-17*lift,50,-.13);gleam(-24,-26);gleam(20,17,.2);break;
        case 'one_more_round':
          shadow(34,25);mug(-3,-1-9*a,-.18-.43*hit,1.06);
          for(let i=0;i<3;i++)oval(c,15+i*5,-25+i*4-20*lift,2.7,3.4,cream,ink);
          break;
        case 'grogs_bump':
          for(const d of [-1,1]){c.save();c.scale(d,1);mug(17-3*hit,-11-3*hit,.13-.36*hit,.58);c.restore();}
          die(0,27+4*hit,23);gleam(0,-35);break;
        case 'the_last_stitch_npc':
          house(4,2-6*hit,-5+15*hit,62,.19*tip);
          art(28,12,23,25,.19);gleam(-23,25,.16);break;
        case 'measure_twice':
          // Divide the two arms through the pin and close the joint to measure.
          for(const d of [1,-1]){
            c.save();c.translate(-22,1);c.rotate(-d*hit*.26+tip*.06);
            c.beginPath();c.moveTo(-10,0);c.lineTo(64,-3);c.lineTo(64,d*41);c.lineTo(-10,d*41);c.closePath();c.clip();
            house(5,22,-1,56);
            c.restore();
          }
          gleam(-22,1);break;
        case 'worn_thimble':
          shadow(28,21);thread(-26,20,50);house(3,0,-4-11*lift,54,.51*tip);gleam(-21,-25);break;
        case 'the_nightshift':
          art(17,8,-19,38,-.25+.4*tip);art(43,0,18-4*a,28,.08);quill(-9,2);gleam(-23,-30);break;
        case 'mabels_pinch':case 'quick_hands':case 'sticky_fingers_die':case 'royal_seizure':{
          const royal=k==='royal_seizure',two=k==='sticky_fingers_die';
          if(royal)crown(0,-25);
          if(two)art(5,-13-8*tip,-16,25,-.25);
          die((two?12:0)+13*tip,royal?2:-8,two||royal?23:31);
          piece(c,'grip',0,0+7*tip,20-5*a,38,.1-.18*tip);
          if(k==='mabels_pinch')thread(-28,24,32);
          if(k==='quick_hands')for(const d of [0,1,2])line(c,[[-29+d*2,2-d*6],[-15+6*hit,4-d*6]],cream,1.8);
          break;
        }
        case 'the_skim':case 'interest_due':case 'the_quiet_decree':
          if(k==='interest_due')art(43,1,18,29,-.08);
          else if(k==='the_quiet_decree')house(8,1,11,45,.2+.3*tip);
          else art(42,0,16,38,-.12+.28*tip);
          for(const d of [-1,1])gold(12*d, -19+d*6-12*lift,21,-.45*d);
          gleam(-26,0);break;
        case 'beginners_luck':art(7,5,-11-9*lift,50,.25*tip);gold(-8,18,29);gleam(24,17);break;
        case 'the_lords_seal':case 'corvus_writ':
          house(k==='the_lords_seal'?7:8,-3,-5,53,-.2+.18*tip);if(k==='corvus_writ')seal(9,10+10*lift,25);gleam(-25,-30);break;
        case 'fine_print':case 'the_oath_npc':
          if(k==='the_oath_npc')art(16,0,-10-7*lift,60,.15*tip);
          art(43,0,13-4*lift,31,-.05+.1*tip);
          if(k==='fine_print')quill(5,-13);
          if(k==='the_oath_npc')seal(10,19,21);
          gleam(-24,-21);break;
        case 'severance_npc':art(27,-6,-8-7*a,43,-.6+tip*.2);gold(10,15,32);gleam(-24,4);break;
        case 'the_audit':art(43,0,20,30,.08);art(22,0,-10-9*lift,44,.3*tip);break;
        case 'collateral_die':piece(c,'grip',1,0,16,40,.09);die(9,-7,30);gold(-15,-17,20);break;
        case 'hold_the_line':
          for(const d of [-1,1])house(2,d*(16-5*hit),-8,36,.12*d);
          house(2,0,10-8*hit,46,-.09);gleam(0,-28);break;
        case 'iron_gate_npc':
          gold(0,4+16*lift,35);house(6,0,-10+17*hit,58);break;
        case 'campaign_veteran':cross(0,-7,60);house(2,0,13-9*a,38,.09);gleam(-24,-26);break;
        case 'steady_hands':art(38,0,19,38);art(37,5+7*tip,-17+13*hit,40,-.58-1.05*hit);gleam(-13,2);break;
        case 'old_partners_badge':
          for(const d of [-1,1])path(c,[[d*4,5],[d*19,0],[d*23,34],[d*13,29],[d*6,36]],'#a22d28');
          house(2,0,-6-8*lift,46,.32*tip);gleam(-18,-22);break;
        case 'the_verdict_npc':shadow(31,22);art(37,-2,-5+12*hit,56,-.38-1.11*hit);gleam(-23,18);break;
        case 'point_of_order':art(43,0,17,32,.02);art(16,0,-8-7*a,55,PI+.16*tip);break;
        case 'fathers_die':shadow(30,18);die(-2,3,48);gleam(-22,-24);gleam(20,19,.23);break;
        case 'family_crest':art(15,4,-8,57,.22*tip);house(2,-7,11-6*a,40,-.1);break;
        case 'crown_authority':crown(0,-19);for(const d of [-1,1])die(14*d,18+6*d,25,d);break;
        case 'sundays_rest':art(17,2,-10,48,.12+.27*tip);art(45,3+9*tip,17,23);gleam(21,-18);break;
        case 'old_roads':
          for(let i=0;i<2;i++)stroke(c,seq(38,u=>[11*sin(8*u+tip)-3,43-82*u]),i?'#dda453':ink,i?7:10,2);
          art(45,9-11*tip,-24,24);art(45,-9+9*tip,16,25);break;
        case 'the_royal_purse':house(7,0,11,51,-.06+.24*tip);crown(0,-17,-.1);break;
        case 'blessed_confiscation':
          shadow(34,26);
          die(0,-15+23*hit,28-10*hit);
          piece(c,'abbey',8,0,11-4*hit,50,-.06+.13*tip);
          gleam(-22,-17);gleam(19,-25,.16);break;
        case 'blessed_dice':
          shadow(27,17);
          for(const d of [-1,1])piece(c,'abbey',3,13*d,7-6*lift,27,d*(.13+Math.sin(t*tau*2)*a*.51),-d,.88,.82);
          die(0,3,32);
          piece(c,'abbey',6,0,-22-12*lift,16,.12*tip);
          gleam(22,-24);break;
        case 'the_sermon':
          piece(c,'abbey',4,0,-17-8*a,34+6*lift,.58*tip);
          piece(c,'abbey',2,0,10+4*hit,46,.08*tip);
          gleam(-24,-26);gleam(22,-11,.19);break;
        case 'judgment_npc':
          piece(c,'abbey',5,0,-5-4*a,55,.29*tip);
          piece(c,'abbey',7,7,18-26*jump(t,0,.49)+6*hit,27+7*hit,-.17+.35*tip);
          gleam(-21,10);gleam(21,9,.18);break;
        case 'never_saw_a_robe':
          shadow(33,20);
          piece(c,'abbey',1,0,-2-7*lift,59,.15*tip);
          piece(c,'abbey',4,1,-13-7*lift,14+15*hit,.7*tip);
          gleam(-23,18);gleam(22,-22,.17);break;
        case 'communion_wine':
          shadow(32,19);
          piece(c,'abbey',0,0,-3-6*a,57,.23*tip);
          for(const d of [-1,1])gold(d*(17+7*a),17-22*a+4*d,16,.24*d);
          gleam(20,-25);gleam(-16,6,.21);break;
      }
    }
    // The six side deals have one face each, shared by the print and focus view.
    function dealPicture(c,k,t){
      const a=sin(PI*t),rise=a*a,sway=sin(t*tau),glint=jump(t,.17,.65);
      const art=(...args)=>stamp(c,...args);
      const house=(...args)=>piece(c,'house',...args);
      const spark=(x,y,r=3)=>star(c,x,y,r+2.3*glint);
      const shade=(y,w)=>oval(c,0,y,w*(1-.16*rise),3.6,'#21112359',null,-.04);
      switch(k){
        case 'the_tab':
          shade(33,25);
          at(c,-3,-5-3*a,-.14+.065*sway,1,()=>{
            // A chalk tally in a pegged, bevelled wooden frame.
            for(const [inset,col] of [[0,ink],[1.3,'#99512a'],[2.2,'#e89c46'],[4,ink],[5.1,'#303031']]){
              c.beginPath();c.roundRect(-27+inset,-24+inset,54-2*inset,48-2*inset,2.4);
              c.fillStyle=col;c.fill();
            }
            for(const x of [-24,24])for(const y of [-21,21])oval(c,x,y,1,1,'#673418');
            for(const y of [-14,1]){
              for(let i=0;i<(y<0?4:3);i++)line(c,[[-15+6*i,y],[-14.3+6*i,y+10-i%2]],cream,1.85);
              if(y<0)line(c,[[-18,y+9],[7,y+1]],cream,2.1);
            }
          });
          art(14,14-5*rise,4-9*a,41,-.22+.17*sway);
          art(8,-10,22-4*rise,22,-.14);
          art(8,9,26-9*rise,16,.19);spark(-16,14);break;
        case 'hair_of_the_dog':
          shade(34,23);
          house(0,0,1-6*a,62,-.18+.25*sway);
          for(const d of [-1,1])art(2,d*(21+4*a),-29+4*d-7*a,7+d,-d*.52);
          spark(21,20,3.5);spark(-20,-18,2.4);break;
        case 'double_stakes':
          shade(33,28);
          art(12,-13,-6-7*a,41,-.3-.1*sway);
          house(7,11,3-5*rise,43,.2+.12*sway);
          art(8,-15,20-7*rise,19,-.4);
          art(8,4,26-11*a,17,.12);
          spark(22,-23);spark(-21,8,2.3);break;
        case 'high_table':
          shade(33,23);
          for(let i=0;i<3;i++)art(8,1-i,20-i*(6+2*rise),25,.18+.03*i);
          house(1,0,-13-7*a,42,-.13+.13*sway);
          spark(-24,9);spark(26,-30,3.5);break;
        case 'marked_table':
          shade(34,21);
          art(24,16,-13-6*a,34,.47+.15*sway);
          art(16,-6,-5-6*a,71,-2.58+.11*sway,.69);
          art(10,9,11+2*sway,37,.19-.13*sway);
          light(c,15,10+2*sway,7,'#fb705a',.63+.37*a);
          spark(-24,-9,3.3);break;
        case 'for_keeps':
          for(const d of [-1,1]){
            art(34,d*(18.6+.75*sway),24-4*a,22.5,d*(.74+.14*a),-d);
            spark(d*24,-13-8*d,3.4);
          }
          light(c,0,-8-11*a,32,'#ffbe50',.32+.2*a);
          art(19,0,-8-11*a,38,-.21+.17*sway+tau*step(t,.2,.82));
          spark(-9,-32-9*a,2.8);break;
      }
    }
    const pitchPaths=new Map();
    function picture(c,k,t,tier){
      if(deals[k])return dealPicture(c,k,t);
      if(bosses[k])return bossPicture(c,k,t);
      const rich=tier>1,master=tier===3;
      const guild=(i,...args)=>piece(c,'guild',i,...args);
      const night=(i,...args)=>piece(c,'night',i,...args);
      const a=sin(PI*t),s=a*a,r=step(t,.07,.91),snap=jump(t,.54,.72);
      function shade(x,y,w){
        oval(c,x,y,w,3.7,'#25162044',null,-.07);
        oval(c,x,y-.6,w*.65,2.5,'#20122348',null,.035);
      }
      function shine(x,y,v){if(v>.01){light(c,x,y,20,'#ffae39',v*.39);star(c,x,y,7*v);}}
      function sparks(x,y,t){if(t>0&&t<1)flecks(c,x,y,t,gold,12,7,24);}
      function sky(){
        for(let i=0;i<7;i++){
          const x=[-25,-10,23,27,-26,17,9][i],y=[-37,-28,-32,10,17,35,-40][i];
          star(c,x,y,2.8+1.8*a*sin(i+t*12),cream);
        }
      }
      function fire(x,y,h,j){FarkInk.fire(c,x,y,h,7,j,tau*t*2/7);}
      switch(k){
        case 'cradle':{
          shade(0,28,26);
          for(const [w,col] of [[5,ink],[3,gold],[1,cream]])stroke(c,[[-27,-25],[26,-25]],col,w);
          for(let i=-1;i<=1;i++){
            const x=i*16,tip=i<0?-.44*cos(PI*r)**4:i>0?.44*s**3:0;
            const dx=x+31*sin(tip),y=31*cos(tip)-18;
            for(const h of [-5,5])stroke(c,[[x+h,-23],[dx,y]],rich?gold:ink,1.2);
            stamp(c,19,dx,y,18,tip*.8);
          }
          if(master)sky();if(rich)shine(0,-25,.7+.3*s);break;
        }
        case 'magnet':{
          shade(-3,32,21);
          c.save();c.rotate(.58-.2*s);
          const horseshoe=[[-16,-10],...seq(25,u=>[-16*cos(PI*u),10+16*sin(PI*u)]),[16,-10]];
          for(const [w,col] of [[15,ink],[12,'#98281c'],[8,'#db4728'],[2,'#ff9158']])stroke(c,horseshoe,col,w);
          for(const j of [-1,1]){
            path(c,[[-7+j*16,-16],[7+j*16,-16],[7+j*16,-4],[-7+j*16,-4]],rich?gold:'#d8e1e2',ink,1.4);
            star(c,j*16,-21,master?5:3,cream);
          }
          stamp(c,19,-2,-30+13*s,21,-.28+tau*r);c.restore();if(master)sky();break;
        }
        case 'dip':case 'juggle':{
          const jug=k==='juggle';
          shade(0,32,23);
          if(jug||master)sky();
          if(jug){
            for(let j=0;j<3;j++){
              const theta=j*tau/3+tau*r;
              const arc=seq(14,u=>[20*sin(theta-.29-u*.92),-24*cos(theta-.29-u*.92)]);
              stroke(c,arc,rich?gold:cream,master?2.5:1.2);
              stamp(c,19,20*sin(theta),-24*cos(theta),rich?24:21,theta+.15);
            }
            star(c,0,0,4+2*tier+2*s,gold);
          }else{
            stamp(c,42,0,14+3*s,46,.06-.2*s);
            for(const j of [-1,1])stamp(c,19,j*(11+4*s),-15+6*j-15*s,24,.35*j+tau*r);
            if(rich)stamp(c,8,0,12,19,.15);
          }
          break;
        }
        case 'domino':{
          shade(0,26,29);
          for(let i=2;i>=0;i--){
            const fall=jump(t,.06+.17*i,.57+.17*i);
            c.save();c.translate(15*i-18,11*i-3);c.rotate(.23+i*.14+.65*fall);
            path(c,[[-10,0],[-10,-34],[8,-34],[8,0]],cream,ink,1.6);
            stroke(c,[[-9,-17],[7,-17]],'#ab7041',1);
            for(const j of [-1,1]){
              oval(c,-1+j*4,-25+j*4,2,2,ink);
              if(i>0)oval(c,-1-j*4,-25+j*4,2,2,ink);
              if(i>1)oval(c,-1+j*4,-8+j*4,2,2,ink);
            }
            oval(c,-1,-8,2,2,ink);c.restore();
          }
          if(rich)shine(17,-25,.8);if(master)sky();break;
        }
        case 'copy':{
          shade(0,36,19);
          for(const j of [-1,1]){
            const y=j*(18+7*s);
            if(j===1)c.globalAlpha=.72;
            stamp(c,19,0,y,32,j*(.19+tau*r),j);
            c.globalAlpha=1;
            if(rich)star(c,22*j,y,4,gold);
          }
          stroke(c,[[-27,3],[27,-3]],cream,1.3);shine(1,0,.7+.3*s);if(master)sky();break;
        }
        case 'death':{
          shade(0,32,21);
          if(master)sky();
          const y=-12-6*s;
          oval(c,0,y,19,17,cream,ink);
          path(c,[[-10,y+10],[-10,y+21],[10,y+21],[10,y+10]],cream,ink,1.5,false);
          for(const j of [-1,1]){
            oval(c,j*8,y+1,5,6,ink,null,-.24*j);
            stroke(c,[[j*4,y+16],[j*4,y+21]],ink,1.5);
            if(rich)star(c,j*8,y+1,3+1.3*s,gold);
          }
          path(c,[[0,y+6],[-2,y+11],[2,y+11]],ink);
          stamp(c,19,0,22-6*s,25,.3+tau*r);break;
        }
        case 'pitch':{
          // The die sinks behind the curled front lip of the pool.
          const edge='#160e17',tar='#181822',cool='#484653',glint='#b8b3ac';
          const inked=(d,fill,w=0,col=edge)=>{
            if(!pitchPaths.has(d))pitchPaths.set(d,new Path2D(d));
            const form=pitchPaths.get(d);
            c.fillStyle=fill;c.fill(form);
            if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke(form);}
          };
          c.save();c.lineJoin='round';c.lineCap='round';
          if(master)sky();
          c.translate(0,-2);
          const pool='M-32 17 Q-34 13 -26 10 C-16 7 -24 5 -14 4 Q-3 2 13 4 C31 3 21 9 30 12 C37 14 35 19 27 21 C18 23 31 27 12 28 Q5 28 3 31 C-4 34 -23 31 -22 27 C-19 23 -29 24 -32 20 Z';
          inked(pool,tar,rich?3:2,rich?'#ebb25b':edge);
          if(rich)inked(pool,tar,1.3);
          inked('M-31 17 Q-30 12 -21 11 Q-26 14 -23 16 Q-20 20 -15 21 Q-29 21 -31 17 M22 11 Q33 14 31 17 Q29 19 23 19 Q30 15 22 11',cool);
          stamp(c,19,0,-3+8*s,48,-.29+.21*s);
          inked('M-31 18 Q-28 21 -20 21 Q-28 23 -31 18 M-17 28 Q-10 30 -4 28 Q-8 32 -17 28 M25 17 Q32 16 27 13 Q35 17 25 17',cool);
          inked('M-26 15 C-20 14 -20 0 -15 2 C-11 5 -15 11 -10 11 C-5 12 -4 19 3 14 Q9 10 14 10 C21 9 14 -5 20 -6 C25 -7 20 5 24 10 Q29 16 21 20 Q0 31 -23 20Z',tar,1.25);
          inked('M-24 16 Q-20 15 -18 7 C-16 0 -15 6 -16 10 C-15 13 -10 11 -7 16 Q-16 14 -12 19 Q-19 18 -18 13Z M-10 21 Q5 19 10 14 Q13 12 17 12 Q21 11 19 4 Q23 14 19 14 Q15 14 10 18 Q4 22 -10 21 M-17 25 Q-2 28 8 24 Q1 29 -17 25',cool);
          inked('M-28 15 Q-26 12 -23 12 L-27 15Z M-17 8 Q-16 2 -15 6L-16 9Z M-9 20 Q-2 20 3 18 Q-1 21 -9 20 M11 14 Q12 12 17 12 Q16 14 11 14 M20 -4 Q21 -6 21 -2 Q19 1 20 -4',glint);
          for(const [x,y,h] of [[-29,0,2.7],[27,-13,2.5],[-23,-16,1.6],[13,24,2.1],[24,29,1.6]]){
            const b=y<0?y-5*s:y;
            oval(c,x,b,h,h*1.27,tar,edge,x*.015);
            oval(c,x-h*.3,b-h*.4,h*.48,h*.26,glint,null,-.48);
          }
          if(rich){shine(-16,-21,.74+.26*s);shine(17,10,.55+.4*s);}
          if(master)shine(17,-13,.78-.28*s);
          c.restore();break;
        }
        case 'steam':{
          const lift=4*jump(t,.06,.2)+7*jump(t,.2,.34)+23*jump(t,.34,.72)+3*jump(t,.72,.84);
          const kick=jump(t,.71,.83);
          shade(1,33,28);
          light(c,0,28,40,'#ffac26',.19+.26*s);
          for(const d of [-1,1]){
            const f=step(t,d<0 ? .13:.29,.91);
            stamp(c,25,d*(15+6*f),-22-11*f,19*(1-f),.22*d+.25*a,d);
            stamp(c,25,d*(15+3*a),-12-10*f,19*f,.22*d-.18*d*a,d);
            fire(11*d,35,11+7*s*sin(19*t+d),d);
          }
          if(rich){
            guild(master?11:10,0,12+2*kick,46-kick,.025*a*sin(31*t));
            for(let j=0;j<tier;j++)stamp(c,2,(j-1)*10,-7-lift*(j===1 ? .76:.45),8*s,.3*sin(j+t*9));
          }else stamp(c,32,0,12+2*kick,43-kick,.025*a*sin(31*t));
          stamp(c,33,lift*.14,-7-lift+2*kick,23,.018*lift,1.07,.5,.88);
          sparks(0,-9,(t-.7)*4);break;
        }
        case 'steady':{
          const h=jump(t,.12,.62),b=jump(t,.62,.82);
          const dip=4*jump(t,0,.16)+6*jump(t,.62,.77);
          const x=-3-2*a*sin(t*tau),y=15+dip-6*jump(t,.12,.28);
          if(master){
            oval(c,0,-17,20,20,'#c6e6ffb3');
            for(const d of [-1,1]){
              const gust=seq(20,u=>[d*(26-9*u+4*sin(5*u)),6-22*u-8*h]);
              stroke(c,gust,'#cbe6fa',1.6,d+3);
            }
          }
          for(const d of [-1,1])star(c,d*23,-26-5*d,4-2*s);
          star(c,10,38,4+2*s);
          piece(c,'grip',tier-1,x+3,y+1,45,.15*s*sin(12*t));
          oval(c,x+2,y-10,11-7*h,2.2,'#592a1a63');
          piece(c,'grip',tier+2,x+4+5*a,y-28-16*h-6*b,29,tau*step(t,.12,.62));
          shine(18,1,snap);break;
        }
        case 'orbit':case 'meteor':{
          sky();
          const falling=k==='meteor',hit=falling ? .61:.36;
          const f=step(t,.03,hit)-step(t,hit+.05,.97);
          const lift=falling?0:jump(t,.42,.91);
          const x=(falling?13:-5)*(1-f)+9*lift,y=-14+31*f-12*lift-8*(falling?1:0);
          const squash=jump(t,hit-.04,hit+.08);
          for(const d of [-1,1])stamp(c,45,d*(12+6*f),21+4*d-4*a,16+2*s,.13*d*a,d);
          const dir=falling?-1:-1+2*lift;
          const len=falling?23:19;
          const trail=seq(17,u=>[x+dir*(falling?-12:7)*u,y+(falling?-1:1)*len*u]);
          for(let j=trail.length-1;!rich&&j>=0;j-=3){
            const [dx,dy]=trail[j];
            stamp(c,6,dx,dy,(12-j*.57)*(.87+.11*sin(j+t*tau)),.28*j);
          }
          light(c,x,y,31,'#ffc148',.24+.37*s);
          if(rich&&falling){
            if(master)for(const d of [-1,1])night(8,-17*d-5*f,-23+19*f+6*d,14,.15*d);
            night(8,2-9*f,-9+17*f,master?49:40,.06+.12*f);
          }else if(rich){
            const cy=-9+19*f-7*lift;
            oval(c,0,cy,30,11,'transparent','#ffc56c',-.27);
            night(master?5:4,0,cy,master?49:40,master ? .26*sin(6*t)*a:tau*r);
            for(const d of [-1,1])stamp(c,6,d*28*cos(tau*r),cy+d*(11*sin(tau*r)-6*cos(tau*r)),9,.2+r*tau);
          }else stamp(c,falling?6:46,x,y,43-8*squash,(falling ? .45:-.15)+tau*r,1+.2*squash);
          sparks(0,14,(t-hit)*2.9);break;
        }
        case 'scroll':{
          sky();
          // A painted almanac. Three stars lift off the page and return
          // to the same constellation without a separate vector eye.
          const lift=step(t,.05,.45)-step(t,.71,.98);
          shade(1,31,28);
          if(rich)night(6,0,16+2*s,39,-.04+.08*s);
          else stamp(c,43,0,15+2*s,32,-.05+.08*s);
          if(master)night(10,-20*cos(tau*r),-24+10*sin(tau*r),15,.22*sin(tau*r));
          else if(rich)line(c,[[-19,-9],[-13,-23],[8,-16],[23,-23]],'#ffdc87',.6);
          for(const d of [-1,1]){
            const f=jump(t,d<0 ? .09:.25,d<0 ? .68:.88);
            stamp(c,6,d*(19+5*f),-9-13*f+4*d,13+4*f,.2*d+tau*r);
          }
          light(c,0,-19,24,'#ffd987',.21+.25*s);
          stamp(c,46,-1+sin(tau*t)*4,-21-6*lift,(rich?20:30)+6*lift,.18+tau*r);
          sparks(0,-9,(t-.43)*2.3);
          break;
        }
        case 'honeycomb':case 'honey':{
          const bee=k==='honeycomb',dip=jump(t,.22,.62);
          light(c,0,5,37,'#ffc928',.21+.24*s);
          if(bee){
            const p=tau*r,x=11*cos(p)-11*sin(p),y=-24+21*dip-6*sin(p);
            if(rich){
              guild(master?7:6,x-5,y-3,master?31:23,.19*a*sin(16*t));
              if(!master)guild(6,-x-8,-21-8*dip,18,.14*a*sin(24*t),-1);
            }else stamp(c,35,x,y,27+2*a*sin(30*t),.24*a*sin(17*t),-1);
            stamp(c,2,x,y+12+12*step(t,.55,.91),11*jump(t,.5,.94));
          }else{
            if(master){
              guild(14,0,0,65,-.08+.27*s);
              for(const d of [-1,1])guild(6,d*22*cos(t*tau),d*(25+6*sin(t*tau)),14,.24*d,d);
              shine(14,9,s);break;
            }
            stamp(c,3,0,-21,35,-.13);
            stamp(c,19,0,5+4*s,39,.17+.4*s);
            if(rich)for(let j=0;j<5;j++)stamp(c,2,26*cos(j*1.25+tau*r),4+19*sin(j*1.25+tau*r),10,j+tau*r);
          }
          shade(0,35,22);
          if(bee&&rich)guild(master?9:8,0,13+3*dip,49,-.06+.13*dip);
          else if(bee)stamp(c,47,0,10+3*dip,51,-.06+.13*dip);
          else{
            c.save();c.globalAlpha*=.30+.40*s;stamp(c,2,0,10,52+7*s,.08+.18*s);c.restore();
            shine(14,9,s);
          }
          break;
        }
        case 'pennant':{
          const hit=jump(t,.43,.6),y=34-13*jump(t,.08,.44)+3*hit;
          shade(-17,34,13);
          if(rich){
            for(const d of [-1,1])star(c,22,17*d-6*s,2+2*a);
            night(master?15:14,-23,y,71,.025+.085*a*sin(11*t),.88+.06*a*sin(20*t),.08,.97);
          }else stamp(c,44,-21,y,72,.025+.12*a*sin(11*t),.76+.1*a*sin(20*t),.08,.97);
          sparks(-14,30,(t-.43)*2.4);break;
        }
        case 'purse':{
          const p=step(t,.12,.8),h=jump(t,.12,.8);
          shade(-3,33,23);
          for(let i=-1;i<=1;i++){
            const y=-13+7*i*i;
            stamp(c,8,13*i*(1-h)+14*h,y-24*h+24*p,18*(1-p**5),1.2*i+tau*p);
          }
          for(let i=-1;i<=1;i++)stamp(c,8,13*i,-13+7*i*i-22*(1-p),18*p,1.2*i);
          if(rich){
            night(master?13:12,0,8+4*jump(t,.65,.8),55,-.08+s*.13,1+.08*s);
            if(master)for(const d of [-1,1])stamp(c,8,d*(25-8*s),24-47*h,11,.4*d+tau*r);
          }else stamp(c,42,-2,10+4*jump(t,.65,.8),54,-.08+s*.13,1+.08*s);
          shine(15,-18,h);break;
        }
        case 'fuse':{
          // Follow the actual bend in each painted wick. A small flash hides
          // the reset, so the resting print never shrinks or jumps at loop end.
          const burn=step(t,.06,.58),pop=jump(t,.51,.7),kick=jump(t,.56,.77);
          const h=rich?64:70, tip=master?10:15, root=master?-1:0;
          const x=root+(tip-root)*(1-burn)*(1-burn);
          const y=-h/2+4+(rich?12:13)*burn*burn;
          shade(1,35,26-4*kick);
          at(c,rich?0:-2,(rich?8:1)-5*kick,-.13+.08*burn*(1-step(t,.61,.94))-.07*kick,1,()=>{
            c.save();
            // Only clip the free end of the rope, leaving the hoops intact.
            if(t<.612){
              const rim=-h/2+(rich?13:14);
              c.beginPath();c.rect(-33,rim,66,h);
              c.rect(-12,Math.min(rim,y-3),x+15,Math.max(0,rim-y+3));c.clip();
            }
            if(rich)night(master?1:0,0,0,h);
            else stamp(c,13,0,0,h);
            c.restore();
            const flame=1-step(t,.57,.66)+step(t,.91,1);
            const px=t<.612?x:tip,py=t<.612?y:-h/2+4;
            light(c,px,py,13,'#ffc461',flame*(.46+.21*a));
            FarkInk.fire(c,px,py+2,(9+3*a*sin(25*t))*flame,4*flame,1,tau*t*2/7);
            star(c,px,py,flame*(2+2*a));
            if(pop>0){
              light(c,0,-17,27,'#ffaf35',pop*.8);
              star(c,0,-17,14*pop);
            }
            sparks(0,-17,(t-.54)/.41);
            const puff=jump(t,.59,.95);
            if(puff>0)stamp(c,24,-5-8*step(t,.6,.96),-17-16*step(t,.6,.96),17*puff,-.25);
          });
          break;
        }
        case 'blast':case 'sacrifice':{
          const offering=k==='sacrifice',h=jump(t,.32,.8),bang=jump(t,.46,.69);
          shade(1,35,23);
          if(offering){
            if(master)night(3,0,-19+29*h,30*(1-h),r*tau);
            else stamp(c,19,0,-21+29*h,32*(1-h),r*tau);
            if(rich)night(2,0,13,55,-.02);
            else stamp(c,36,0,16,39,-.02);
            for(let j=-1;j<=1;j++)fire(j*9,5,h*(j?22:35),j);
          }else if(rich){
            const recoil=jump(t,.33,.51);
            function barrel(x,y,size,angle){
              at(c,x,y,angle,size/60,()=>{
                night(master?1:0,0,0,60);
                fire(8,-27,12+6*s+2*sin(tau*t*3),2);
                if(master)stamp(c,24,14+5*s,-39-3*s,12-5*s,.3);
              });
            }
            {
              for(const d of [-1,1])barrel(14*d,-5+5*d-6*recoil,43*(1-.84*bang),.14*d+.09*a);
              barrel(-3,16-9*h,47*(1-.83*bang),-.06+.19*sin(38*t)*a);
              for(let i=0;i<6;i++)stamp(c,24,18*bang*cos(i),18*bang*sin(i),24*bang,i);
            }
          }else{
            const jolt=jump(t,.34,.54);
            for(const d of [-1,1])stamp(c,13,d*14,-10+7*d-6*jolt,43*(1-.84*bang),.17*d+.09*a);
            stamp(c,13,-3,14-9*h,50*(1-.83*bang),-.06+.19*sin(38*t)*a);
            shine(8,-24,.86-.8*bang);
            for(let i=0;i<6;i++)stamp(c,24,19*bang*cos(i),19*bang*sin(i),27*bang,i);
          }
          const t0=.47;shine(0,0,jump(t,t0,t0+.19));sparks(0,0,(t-t0)*3);break;
        }
        case 'sprout':case 'bloom':{
          const flower=k==='bloom',tip=-14-9*s;
          shade(0,33,19);
          const stem=seq(19,u=>[6*sin(u*5+.8*s),32+(tip-32)*u]);
          stroke(c,stem,'#3e3524',4.1);stroke(c,stem,'#868849',2.2);
          for(const d of [-1,1]){
            const [x,y]=stem[d<0?6:10];
            stamp(c,0,x,y,flower?23:27,.09*d+.38*s,d,.05,.93);
          }
          if(flower&&rich){
            guild(15,0,0,65+4*s,.11*sin(t*tau));
            if(master)guild(5,10,10-5*jump(t,.2,.8),30+4*s,.16+.84*s);
          }else if(flower)stamp(c,1,-5,tip,41+9*s,.18+.62*s);
          else stamp(c,0,-5,tip+7,34,.08-.38*s,1,.06,.94);
          for(let i=0;i<3;i++)stamp(c,2,11+7*i,-34+9*i+24*jump(t,i*.12,.7+i*.1),10-2*i,.29);
          sparks(-4,-14,(t-.33)*1.7);break;
        }
        case 'change':{
          const pour=step(t,.12,.36)-step(t,.6,.9);
          if(rich)guild(master?1:0,-10,-15-5*pour,39,.45+1.31*pour);
          else stamp(c,23,-9,-16-6*pour,42,.3+1.76*pour);
          const h=jump(t,.28,.69);
          if(h||rich){
            const flow=rich ? .84+.16*h:h;
            const mouth=.45+1.31*pour;
            const mx=rich?-10+15*sin(mouth):5,my=rich?-15-5*pour-15*cos(mouth):-15;
            const stream=seq(20,u=>[mx+(6-mx)*u+10*sin(u*PI),my+(12-my)*flow*u]);
            stroke(c,stream,'#3c5921',6*flow);
            stroke(c,stream,master?'#c5ff92':'#d6ef67',4*flow);
            if(master)for(const d of [-1,1])star(c,5+d*23*cos(tau*r),16+13*sin(tau*r*d),4,'#daff86');
          }
          shade(0,33,24);
          for(const j of [-1,1])stamp(c,19,j*(16-5*snap),16+j*4-7*snap,29,.28*j+tau*step(t,.4,.86));
          star(c,0,6,4+5*snap,gold);
          shine(6,10,snap);break;
        }
        case 'coin':case 'fool':{
          const fool=k==='fool',y=(fool?-10:-20)*s;
          shade(0,33,23-9*s);
          if(fool){
            if(rich)guild(4,0,15+6*s,45,-.12);
            else stamp(c,7,0,15+6*s,39,-.12);
            for(const d of [-1,1])at(c,7*d*s,y,0,.93,()=>{
              const seam=[[-3,-39],[4,-11],[-4,-6],[3,1],[-3,10],[3,30]];
              path(c,[...seam,[d*39,34],[d*39,-39]],null,null);c.clip();
              if(rich)guild(master?3:2,0,-9+7*s,48,-.1);
              else stamp(c,8,0,-5,49,-.27);
              if(s>.01)line(c,[[0,-25],...seam.slice(1,-1),[2,14]],ink,1.4*s);
            });
          }else{
            if(!master)for(const d of [-1,1])stamp(c,8,d*(13+4*s),15-21*s+9*d,31,.3*d);
            if(master)for(let j=0;j<5;j++){
              const v=j*tau/5+.5+tau*r;stamp(c,8,31*cos(v),36*sin(v),11,v);
            }
            stamp(c,8,0,(master?1:-9)+y*.56,rich?49:45,.24+.23*a,.11+.89*Math.abs(cos(r*PI*4)));
          }
          shine(-16,-17,s);sparks(0,-11,(t-.37)*2);break;
        }
        case 'riposte':case 'reclaim':{
          const twin=k==='reclaim',hit=jump(t,.11,.66);
          if(!twin){
            // The arrow comes in tip first, rebounds and spins away.
            const strike=jump(t,.32,.53),inbound=step(t,.04,.36),out=step(t,.38,.81);
            piece(c,'parry',tier-1,-3*strike,7+5*strike,67,-.09-.19*strike+.075*jump(t,.54,.77));
            const reset=step(t,.81,.99);
            const x=8-10*inbound+17*out-7*reset,y=-16+20*inbound-33*out+13*reset;
            piece(c,'parry',3,x,y,34*(1-out+reset),.59-.1*inbound+.1*reset-3*out*(1-step(t,.81,.82)),1.34,.5,1);
            shine(-2,4,strike);sparks(-2,4,(t-.36)*2.4);
          }else{
            for(const d of [-1,1]){
              const rot=d*(-.70+.23*s+.39*a*sin(r*tau));
              if(rich)guild(master?13:12,19*d,30,68,rot,1,.5,.88);
              else stamp(c,16,19*d,30,67,rot,1,.5,.88);
            }
            shine(1,-7,hit);sparks(0,-6,(t-.41)*2);
          }
          break;
        }
        case 'shuffle':case 'tear':{
          const tear=k==='tear',f=step(t,.08,.89),gap=tear?11*s:0;
          if(tear){
            for(const d of [-1,1])at(c,d*gap,8+d*s*5,d*.31*s,1,()=>{
              path(c,[[0,-31],[4,-14],[-4,-6],[3,1],[-3,12],[2,32],[36*d,32],[36*d,-31]],null,null);
              c.clip();stamp(c,20,0,0,53);
            });
            stamp(c,16,3,-13+26*s,52,.98+.63*a);
          }else{
            if(master)for(const d of [-1,1])stamp(c,20,23*d,1+6*sin(tau*f*d),27,d*.43+tau*f);
            for(const d of [-1,1])stamp(c,20+(d===1?1:0),d*(rich?13:11)*cos(tau*f),d*(6+17*sin(tau*f)),rich?38:47,d*.32+tau*f);
            if(rich)night(11,0,-4-7*s,master?38:40,-.12-tau*f);
          }
          sparks(0,0,(t-.42)*2);break;
        }
        case 'eclipse':{
          sky();
          if(master)night(7,-3,-12,57,-.09+.4*s);
          else stamp(c,17,-5,-13,51,-.25+1.5*s);
          if(rich)for(const d of [-1,1]){
            const flash=jump(t,d<0 ? .28:.46,d<0 ? .57:.8);
            night(9,d*13,26+4*flash,16+12*flash,.07*d);
            if(flash)light(c,d*13,26,23,'#ffc55b',flash*.4);
          }
          stamp(c,24,-6+11*s,12-(master?4:18)*s,33,-.1-.25*s);
          stamp(c,24,13-8*s,22-12*s,24,.13,-1);
          break;
        }
      }
    }
    // Base cards retain the tavern fields. The two upper ranks share a frame atlas.
    function draw(c,kind,family,color,t,broken=false,tier=1){
      if(bosses[kind])tier=finish(kind);
      const cell=fields[family];
      if(!ready()||cell==null||layers(kind,tier).some(img=>!img?.naturalWidth))return false;
      const w=c.canvas.width,h=c.canvas.height;
      c.save();
      try{
        c.clearRect(0,0,w,h);c.scale(w/84,h/120);
        c.lineJoin='round';c.lineCap='round';c.imageSmoothingQuality='high';
        const field=(pad,cut=0)=>{
          const sx=[28,394,716][cell%3],sy=[76,74,72,569,575,572][cell];
          c.drawImage(stage,sx,sy,cell===1?245:272,(cell===1?360:cell===5?363:398)-cut,pad,pad,84-2*pad,120-2*pad);
        };
        if(deals[kind]){
          // Stationary oak edge, brass keyline and small corner pins.
          for(const [pad,r,fill] of [[0,10,'#25140e'],[1.3,8.9,'#724522'],[2,8.1,'#ad6c32'],[2.85,7.3,'#844c26'],[5.1,5,'#e2a552'],[5.85,4.3,'#371d15']]){
            c.beginPath();c.roundRect(pad,pad,84-2*pad,120-2*pad,r);
            c.fillStyle=fill;c.fill();
          }
          for(const x of [5.6,78.4])for(const y of [5.6,114.4]){
            oval(c,x,y,1.7,1.7,'#572d19');oval(c,x,y-.35,1.18,1.18,gold);
          }
          c.beginPath();c.roundRect(6.8,6.8,70.4,106.4,3.6);c.clip();
          field(5,kind==='the_tab'||kind==='for_keeps'?74:0);
        }else if(tier>1){
          const x=[2,305,606,909,1211,1513][trims.indexOf(family)];
          c.beginPath();c.roundRect(0,0,84,120,6);c.clip();
          c.drawImage(sheet('rims'),x,tier===2?1:402,300,tier===2?398:460,0,0,84,120);
          c.beginPath();c.roundRect(5,5,74,110,3);c.clip();
        }else{
          c.beginPath();c.roundRect(1,1,82,118,6);c.fillStyle=color;c.fill();
          c.strokeStyle='#281711';c.lineWidth=2;c.stroke();
          c.beginPath();c.roundRect(4.5,4.5,75,111,3);c.clip();
          // Bleed into the rim. Keep the stone ledge and its dark seam off red cards.
          field(3);
          c.strokeStyle='#351d1a8c';c.lineWidth=2;c.stroke();
        }
        c.translate(42,60);
        if(t<=0||t>=1)t=0;
        const a=sin(t*PI);
        if(a)light(c,0,0,54,'#ffcd73',a*.23);
        // Allow room for the crest. The border never moves with the subject.
        at(c,0,tier===3?4:0,0,(tier===3 ? .935:1)+.022*a,()=>picture(c,kind,broken?0:t,tier));
        if(broken&&a)stroke(c,seq(24,u=>[sin(u*21)*6,-53+106*u*step(t,0,.45)]),'#22121c',5*a);
        return true;
      }finally{c.restore();}
    }
    // Only offer decoded pieces to the match painter. Card art can be
    // loading when a resumed match starts in the middle of a turn.
    function cut(c,key,id,...args){
      const image=sheet(key);
      if(!image?.naturalWidth||!boxes[key]?.[id])return false;
      piece(c,key,id,...args);return true;
    }
    return {draw,ready,layers,picture,cut};
  }
  return {create,bosses,deals};
})();
