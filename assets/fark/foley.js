// A single decoded mono reel. Times in milliseconds, including each natural tail.
// A short gap between slices keeps MP3 padding away from the next attack.
const SFX=(()=>{
  const clips={"drop": [0, 520], "lute": [592, 1800], "stone": [2464, 2097], "spark": [4633, 335], "hand": [5040, 1085], "one": [6197, 153], "few": [6422, 465], "touch": [6959, 292], "press": [7323, 279], "paper": [7674, 359], "slide": [8104, 371], "flip": [8548, 592], "sap": [9212, 393], "leaf": [9676, 495], "coins": [10243, 1048], "ping": [11363, 377], "purse": [11812, 893], "boom": [12777, 243], "wind": [13092, 155], "ding": [13319, 1170], "fire": [14561, 1321], "spill": [15954, 882], "tock": [16908, 197], "clink": [17177, 197], "gold": [17446, 318], "oak1": [17836, 138], "oak2": [18046, 112], "oak3": [18230, 161], "hide1": [18463, 77], "hide2": [18612, 121], "suede": [18806, 430], "suede2": [19308, 390]};
  const url='assets/Audio/tavern-foley.mp3?v=3';
  const mix=.47;
  const playing=new Set(),last=Object.create(null);
  let ctx,bus,buffer,loading=false,retry=0,seed=(Date.now()^0x536f6674)>>>0;
  const on=()=>S?.settings?.sfx!==false;
  // Do not consume any roll RNG for variation.
  const drift=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return .947+.106*seed/4294967296;};
  // Fetch without requesting audio output, so unlocking audio remains a user gesture.
  let pending=null;
  function fetchBank(){
    if(!pending)pending=fetch(url).then(r=>{if(!r.ok)throw Error('foley');return r.arrayBuffer();});
    return pending;
  }
  window.addEventListener('load',()=>{
    if(on()&&location.protocol!=='file:')fetchBank().catch(()=>{pending=null;});
  },{once:true});
  function get(){
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
        bus=ctx.createGain();bus.gain.value=on() ? mix:0;
        const limiter=ctx.createDynamicsCompressor();
        limiter.threshold.value=-9;limiter.knee.value=6;limiter.ratio.value=6;
        limiter.attack.value=.002;limiter.release.value=.095;
        bus.connect(limiter);limiter.connect(ctx.destination);
      }
      if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
      if(!buffer&&!loading&&on()&&performance.now()>retry&&location.protocol!=='file:'){
        loading=true;
        fetchBank()
          .then(b=>ctx.decodeAudioData(b)).then(b=>{buffer=b;})
          .catch(()=>{retry=performance.now()+15000;}).finally(()=>{pending=null;loading=false;});
      }
      return ctx;
    }catch(e){return null;}
  }
  function stop(){
    for(const voice of playing)try{voice.stop();}catch(e){}
    playing.clear();
  }
  function sync(){
    if(!on())stop();else get();
    if(bus)bus.gain.value=on() ? mix:0;
  }
  function allow(key,ms){
    const t=performance.now();
    if(!on()||document.hidden||t-last[key]<ms)return false;
    last[key]=t;return true;
  }
  function track(o,g){
    playing.add(o);o.onended=()=>{playing.delete(o);o.disconnect();g.disconnect();};
  }
  function hit(key,v=.55,rate=1,delay=0,trim=Infinity){
    if(!on()||document.hidden||playing.size>=20||!clips[key])return;
    try{
      if(!get())return;
      if(!buffer)return;
      const [at,length]=clips[key],dur=Math.min(trim,length/1000);
      const t=ctx.currentTime+delay,end=t+dur/rate;
      const o=ctx.createBufferSource(),g=ctx.createGain();
      o.buffer=buffer;o.playbackRate.value=rate;
      g.gain.setValueAtTime(v,t);g.gain.setValueAtTime(v,Math.max(t,end-Math.min(.075,dur*.35)));
      g.gain.linearRampToValueAtTime(0,end);o.connect(g);g.connect(bus);track(o,g);
      o.start(t,at/1000,dur);
    }catch(e){/* Audio is optional and can never break a turn. */}
  }
  // Keep the meaning fixed. Vary texture and intensity independently of game RNG.
  const recent=(key,ms)=>performance.now()-last[key]<ms;
  function nav(){
    if(!allow('nav',80)||recent('fire',140)||recent('bank',120))return;
    hit(drift()>1?'press':'touch',.34,.74*drift());
  }
  function select(n=1){
    const i=Math.max(0,Math.min(5,n-1));
    // One tactile sample per tap. Even very fast taps keep an unambiguous pitch order.
    hit('drop',(.49+.035*i)*drift(),.61+.105*i);
    hit('touch',.18,.65*drift());
  }
  function complete(){
    if(!allow('row',1550))return;
    hit('lute',.54,1,.088);
  }
  function coins(){if(allow('coins',120))hit('coins',.33,.81*drift());}
  function bell(v=.23,p=1,t=0){hit('ding',v*.62,p*.79,t,.62);}
  function bank(){
    if(!allow('bank',240))return;
    const loud=recent('row',920) ? .28:.46;
    hit('touch',.41,.68);hit('coins',loud,.92*drift(),.04);
    if(G?.pPts>=G?.target*.8&&!recent('row',1200))bell(.26,1.05,.23);
  }
  function bust(){
    if(!allow('bust',420))return;
    hit('boom',.64,.81);hit('spill',.34,.77*drift(),.069);
  }
  // Release only. The first knock must wait for a real surface contact.
  function cup(n,far){
    hit(drift()>1?'suede':'suede2',(far ? .056:.089)*(.62+.064*n),.92*drift());
  }
  const woods=['oak1','oak2','oak3'],pads=['hide1','hide2'];
  let previous='';
  function land(i,n,far,table,group={},speed=12,bounce=1){
    if(!on()||document.hidden)return;
    const now=performance.now(),force=Math.min(1,speed/20);
    if(bounce>2&&speed<3.4)return;
    const soft=bounce>1||speed<9;
    // Nearby impacts share headroom. Only attenuate collisions, never
    // move a hit to another frame to make room in the mix.
    if(now-group.peakAt>38||group.peakAt==null){group.peakAt=now;group.hits=0;}
    const layer=group.hits++;
    if(layer>=4||(soft&&layer>=2))return;
    const choice=soft&&drift()>.99?pads:woods;
    let index=Math.floor(((drift()-.947)/.106)*choice.length)%choice.length;
    if(previous===choice[index])index=(index+1)%choice.length;
    const key=previous=choice[index];
    const v=(far ? .74:1)*(table ? .92:1)/Math.sqrt(1+.14*(n-1));
    const gain=v*(.043+.47*Math.pow(force,.88))*(bounce>1 ? .82:1)/(1+layer*.65);
    const rate=(choice===woods ? 1.03:.91)*(.94+.14*force)*drift()*drift();
    hit(key,gain,rate);
    // A harder arrival has a little bone at its leading edge, then
    // only the table resonance. No delayed second strike.
    if(!soft&&layer<2)hit('one',gain*.31,.81*drift(),0,.069);
  }
  function roll(n=6,far=false){
    // No collision track in the flat renderer.
    if((window.D3X?.PHYS?.on&&!D3X.fail)||!n)return;
    cup(n,far);
  }
  // Shared materials, separate gestures. Offsets are seconds from the painted beat.
  const cards={
    steady_hand:[['hide1',.3,.87],['wind',.13,1.18,.026]],
    transmute:[['spark',.26,.8],['sap',.5,1.23,.07]],
    fools_gold_f:[['purse',.28,1.18],['ping',.35,.79,.12]],
    cultivate:[['leaf',.38,.81],['sap',.37,1.06,.12]],
    bloom:[['sap',.37,1.35],['spark',.26,1.1,.095]],
    preserve:[['sap',.52,.68],['touch',.27,.74,.12]],
    honeytrap:[['sap',.49,.9],['few',.25,1.18,.12]],
    slow_cook:[['sap',.46,.79],['leaf',.2,.72,.08]],
    retort:[['wind',.24,1.24],['ping',.34,.68,.08]],
    reprisal:[['purse',.28,.85],['boom',.26,1.17,.09]],
    powder_keg:[['boom',.46,1.16],['fire',.33,1.22,.02]],
    short_fuse:[['leaf',.2,1.21],['fire',.27,1.55,.042]],
    sacrifice:[['wind',.32,.75],['boom',.3,.72,.12]],
    double_or_nothing:[['ping',.42,.96],['purse',.2,1.29,.075]],
    encore:[['flip',.21,1.38],['spark',.21,.84,.07]],
    stargazer:[['spark',.24,.66],['ding',.15,1.02,.1]],
    ill_omen:[['wind',.34,.52],['ding',.22,.46,.085]],
    falling_star:[['spark',.29,1.1],['stone',.17,1.34,.045]],
    sleight:[['flip',.24,1.27],['slide',.18,1.13,.099]],
    pickpocket:[['purse',.31,1.31],['clink',.23,.87,.075]],
    tamper:[['slide',.3,1.29],['leaf',.31,1.16,.08]],
    vanguard_f:[['tock',.31,.86],['wind',.23,.79,.048]],
    double_stakes:[['coins',.31,.81],['ping',.19,1.05,.12]],
    high_table:[['ding',.16,.83],['purse',.17,1.18,.085]],
    marked_table:[['wind',.26,.56],['spark',.18,.61,.11]],
    the_tab:[['paper',.26,.82],['coins',.3,.84,.13]],
    hair_of_the_dog:[['sap',.4,.76],['purse',.25,.98,.07]],
    for_keeps:[['one',.36,.79],['ping',.23,.85,.078]]
  };
  function motif(list,v,delay){
    const pitch=drift();
    for(const [k,g,r,t=0] of list)hit(k,v*g,r*pitch,delay+t);
  }
  function cardFire(id,far=false,passive=false){
    if(!on()||document.hidden)return;
    if(id==='anchor_f'||id==='bookends_f')id='vanguard_f';
    const key=(far?'far:':'near:')+id;
    if(passive&&recent(key,460))return;
    last[key]=last.fire=performance.now();
    const v=(far ? .74:1)*(passive ? .77:1);
    if(!passive)hit(drift()>1?'paper':'slide',.31*v,1.26*drift(),0,.25);
    const stack=passive&&!allow('print',80);
    const list=cards[id]||[['flip',.23,1.15]];
    motif(stack?list.slice(0,1):list,stack ? .52*v:v,passive?0:.061);
  }
  function cardFlip(){if(allow('flip',90))hit('slide',.22,1.4*drift());}
  // Per-material articulation. Repeating dice of one kind share a single accent.
  const timbres={
    glass:['spark',.24,.79],skull:['boom',.32,.73],snuff:['wind',.25,.69],
    rope:['slide',.26,.69],shield:['ping',.29,.61],brace:['tock',.32,.8],
    coin:['coins',.28,1.17],mercury:['ping',.29,1.23],sprout:['leaf',.29,1.03],
    set:['touch',.33,1],chime:['ping',.28,1],thud:['boom',.34,1.1],
    shimmer:['spark',.19,1.03],bell:['ding',.16,1],drum:['boom',.29,.92],
    scratch:['paper',.23,1.17],mist:['slide',.2,.64],crack:['leaf',.25,1.04],
    polish:['ping',.24,.87],bloom:['sap',.38,1.38],prism:['spark',.25,1.12],
    sky:['ding',.16,1.32],hook:['clink',.21,.9],stitch:['paper',.26,1.43],
    fang:['one',.3,.88],riposte:['ping',.26,.78],iron:['clink',.22,.65],
    flint:['leaf',.23,1.28],lead:['tock',.38,.59],trellis:['leaf',.26,.74],
    honey:['sap',.4,.81],stride:['few',.21,.93],debt:['purse',.19,.88],
    luck:['drop',.26,1.25],palm:['slide',.24,1.23],ledger:['paper',.21,.76],
    square:['one',.27,1.06],scales:['coins',.21,.72],swap:['flip',.2,.98],
    seed:['sap',.32,1.13],sap:['sap',.32,.93],anvil:['boom',.24,1.03],
    net:['slide',.2,.9],parry:['ping',.28,.82],pennant:['flip',.22,.86]
  };
  function accent(kind,rank=0,volume=1){
    if(!allow('ink:'+kind,155)||!allow('accent',42))return;
    const [key,v,p]=timbres[kind]||['touch',.27,.9];
    const duck=recent('stone',790)||recent('row',920) ? .48:recent('fire',145) ? .72:1;
    hit(key,v*volume*duck/(1+Math.min(5,rank)*.12),p*drift());
  }
  const win=()=>{hit('coins',.49,.85);if(!recent('row',1350))hit('lute',.54,1,.14);};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  // Only controls with no bespoke action need the soft button cue.
  document.addEventListener('click',e=>{
    if(!e.target.closest?.('button,.hsBtn,.hsIcon,.go-btn,.menu-btn,.tab-btn,.sbtn,.gm-btn,#matchPause,#setSheet .row,[role=button]')||
       e.target.closest('.fcv,.die,.cft-play,.disabled,:disabled,#btnRoll,#btnBank,[aria-disabled=true]'))return;
    nav();
  });
  return {
    get _ctx(){return ctx;},get ready(){return !!buffer;},_get:get,_sfxOn:on,sync,nav,roll,cup,land,cardFlip,cardFire,complete,accent,bank,bust,win,coins,
    _tone(f,type,v,a,d,t=0){hit(f>600?'ping':'one',Math.min(.23,v*3),drift(),t);},
    select,commitAt:select,commit(){hit('touch',.28,.78*drift());},release(){hit('press',.23,.61*drift());},
    posCard(){hit('flip',.18,1.16,.038);},
    coinLand(){hit('tock',.27,.83);hit('ping',.33,drift(),.018);},
    coinExplode(){hit('spark',.24,.98);hit('coins',.34,1.1,.06);},
    coinScatter(n=4){coins();if(n>4)hit('purse',.2,.91,.16);},
    deadAir(){hit('wind',.25,.61);},
    heartLose(){hit('boom',.44,.8);hit('slide',.21,.69,.062);},
    heartGain(){hit('sap',.33,.96);bell(.24,1.21,.084);},
    synergy(){hit('wind',.21,1.08);bell(.22,1.36,.075);},
    shield(){hit('ping',.26,.75);bell(.25,.72,.066);},
    sand(){hit('slide',.25,.73);},lastCallFail(){hit('boom',.38,.76);hit('tock',.28,.68,.105);},
    hotDice(){if(allow('hot',620))hit('fire',recent('row',820) ? .32:.56,1.04);},
    perfectStraight(){if(!recent('row',900))complete();},angelChoir(){bell(.27,.91);},
    cardTrigger(id,far){if(cards[id])cardFire(id,far,true);else if(!recent('fire',170))cardFlip();},
    pop(){hit('press',.34,1.12);},lose(){hit('boom',.45,.72);hit('spill',.22,.66,.095);},
    err(){if(allow('err',160))hit('touch',.28,.5);},
    combo(){if(!recent('row',900))hit('spark',.16,.78,.052);},
    crit(){if(!recent('row',1100))bell(.24,1.13,.045);},
    split(glass){
      if(glass){last.stone=performance.now();hit('drop',.36,.76);hit('stone',.48,.86*drift());}
      else{hit('one',.33,.73);hit('leaf',.26,.74,.045);}
    }
  };
})();
