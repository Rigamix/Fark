// ElevenLabs v3 one-shots, cut from 48 kHz masters, plus the existing row jingle.
// The lossless effects share offsets with the fallback. The existing jingle stays on the legacy reel.
// A short gap between slices keeps MP3 padding away from the next attack.
const SFX=(()=>{
  const clips={"oak1": [0, 181], "oak2": [255, 133], "oak3": [462, 108], "oak4": [644, 116], "oak5": [834, 215], "hide1": [1123, 100], "hide2": [1297, 101], "hide3": [1472, 54], "hide4": [1600, 57], "hide5": [1731, 65], "one": [1870, 93], "body": [2037, 69], "suede": [2180, 425], "suede2": [2679, 379], "suede3": [3132, 379], "press": [3585, 118], "touch": [3777, 91], "drop": [3942, 343], "paper": [4359, 225], "slide": [4658, 262], "flip": [4994, 477], "sap": [5545, 288], "brew": [5907, 534], "leaf": [6515, 367], "coins": [6956, 923], "ping": [7953, 864], "purse": [8891, 514], "clink": [9479, 261], "stone": [9814, 1223], "spark": [11111, 829], "boom": [12014, 475], "wind": [12563, 603], "ding": [13240, 884], "fire": [14198, 969], "spill": [15241, 596], "few": [15911, 382], "tock": [16367, 117], "charm": [16558, 852], "lute": [17484, 1800]};
  // WAV-only cuts [start ms, length ms, fallback key]. Offsets past the shared reel
  // must never be read from the MP3 (its row chime starts there).
  const takes={"pearl": [17544, 330, "body"], "deposit": [17934, 822, "ping"], "flare": [18816, 1495, "ding"], "sigh": [20371, 1258, "wind"], "dust": [21689, 1445, "spark"], "fracture": [23194, 575, "stone"], "toss1": [23829, 78, "body"], "toss2": [23967, 83, "one"], "page": [24110, 409, "paper"]};
  const legacyURL='assets/Audio/tavern-foley.mp3?v=4';
  const mix=.38;
  const url='assets/Audio/soft-touch.wav?v=3';
  const playing=new Set(),last=Object.create(null);
  let ctx,bus,seed=(Date.now()^0x536f6674)>>>0;
  const on=()=>S?.settings?.sfx!==false;
  // Do not consume any roll RNG for variation.
  const drift=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return .947+.106*seed/4294967296;};
  // Fetch without requesting audio output, so unlocking audio remains a user gesture.
  const effects={url},legacy={url:legacyURL};
  function load(b){
    if(b.audio||b.busy||performance.now()<b.retry||location.protocol==='file:')return;
    if(!b.bytes)b.bytes=fetch(b.url).then(r=>{
      if(!r.ok)throw Error('foley');
      return r.arrayBuffer();
    }).catch(()=>null);
    if(!ctx)return;
    b.busy=true;
    b.bytes.then(bytes=>bytes&&ctx.decodeAudioData(bytes)).then(audio=>{
      if(!audio)throw Error('decode');
      b.audio=audio;
    }).catch(()=>{b.retry=performance.now()+15000;}).finally(()=>{b.bytes=null;b.busy=false;});
  }
  window.addEventListener('load',()=>{if(on())load(effects);},{once:true});
  function get(){
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
        bus=ctx.createGain();bus.gain.value=on() ? mix:0;
        // Round the bright edge of rarer effects. Only catch exceptional peaks.
        const shelf=ctx.createBiquadFilter();
        shelf.type='highshelf';shelf.frequency.value=2350;shelf.gain.value=-5;
        const limiter=ctx.createDynamicsCompressor();
        limiter.threshold.value=-3;limiter.knee.value=3;limiter.ratio.value=6;
        limiter.attack.value=.002;limiter.release.value=.095;
        bus.connect(shelf);shelf.connect(limiter);limiter.connect(ctx.destination);
      }
      if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
      if(on()){load(effects);load(legacy);}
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
    if(!on()||document.hidden||playing.size>=20||(!clips[key]&&!takes[key]))return;
    try{
      if(!get())return;
      const take=effects.audio&&takes[key];
      if(!take&&takes[key])key=takes[key][2];
      const source=(key!=='lute'&&effects.audio)||legacy.audio;
      if(!source)return;
      const [at,length]=take||clips[key],dur=Math.min(trim,length/1000);
      const t=ctx.currentTime+delay,end=t+dur/rate;
      const o=ctx.createBufferSource(),g=ctx.createGain();
      o.buffer=source;o.playbackRate.value=rate;
      g.gain.setValueAtTime(v,t);g.gain.setValueAtTime(v,Math.max(t,end-Math.min(.075,dur*.35)));
      g.gain.linearRampToValueAtTime(0,end);o.connect(g);g.connect(bus);track(o,g);
      o.start(t,at/1000,dur);
    }catch(e){/* Audio is optional and can never break a turn. */}
  }
  // Keep the meaning fixed. Vary texture and intensity independently of game RNG.
  const recent=(key,ms)=>performance.now()-last[key]<ms;
  function nav(){
    if(!allow('nav',80)||recent('fire',140)||recent('bank',120))return;
    if(!recent('select',90))hit('pearl',.125,.67*drift(),0,.21);
  }
  function select(n=1){
    const i=Math.max(0,Math.min(5,n-1));
    // One tactile sample per tap. Even very fast taps keep an unambiguous pitch order.
    last.select=performance.now();
    hit('pearl',.175+.009*i,.8+.073*i);
  }
  function complete(){
    if(!allow('row',1550))return;
    hit('lute',.2,1,.107);
  }
  function coins(){
    if(recent('ending',2100)||recent('stone',1250)||!allow('coins',280))return;
    if(!recent('bank',650))hit('ping',.09,.82*drift(),0,.32);
  }
  function bell(v=.23,p=1,t=0){hit('ding',v*.62,p*.79,t,.62);}
  function bank(){
    if(!allow('bank',240))return;
    // Only the arrival speaks. Chip movement has no duplicate tick track.
    if(recent('ending',1900)||recent('tails',100))return;
    const quiet=recent('row',1100)||recent('stone',950)||recent('heads',100);
    hit('deposit',quiet ? .145:.235,.86*drift());
  }
  function bust(){
    if(!allow('bust',420))return;
    hit('boom',.52,.93*drift());hit('wind',.18,.7*drift(),.055);
  }
  // Release only. The first knock must wait for a real surface contact.
  function cup(n,far){
    if(!n)return;
    hit(pick(cups),(far ? .046:.071)*(.46+.09*n),1.12*drift(),0,.16+.029*n);
  }
  // Separate variation histories keep a change of surface from resetting the others.
  const woods=['toss1','toss2','oak4'],pads=['oak4','toss2','toss1'];
  const cups=['suede','suede2','suede3'],previous=new Map();
  function pick(pool){
    const lastIndex=previous.get(pool);
    const count=pool.length-(lastIndex==null?0:1);
    let index=Math.floor((drift()-.947)*count/.106);
    if(index>=lastIndex)index++;
    previous.set(pool,index);
    return pool[index];
  }
  function land(i,n,far,table,group={},speed=12,bounce=1){
    if(!on()||document.hidden)return;
    const now=performance.now(),force=Math.min(1,speed/20);
    if(bounce>2&&speed<4.5)return;
    const soft=bounce>1||speed<9;
    // Nearby impacts share headroom. Only attenuate collisions, never
    // move a hit to another frame to make room in the mix.
    if(now-group.peakAt>38||group.peakAt==null){group.peakAt=now;group.hits=0;}
    const layer=group.hits++;
    if(layer>=3||(soft&&layer>=2))return;
    const key=pick(soft?pads:woods);
    const v=(far ? .74:1)*(table ? .92:1)/Math.sqrt(1+.14*(n-1));
    const gain=v*(.031+.414*Math.pow(force,.94))*(soft ? .69:1)/(1+layer*.65);
    const rate=(soft ? .84:.9)*(.94+.115*force)*drift()*drift();
    hit(key,gain*(soft ? .56:.635),rate*(key==='oak4' ? .97:1.145));
  }
  function roll(n=6,far=false){
    // No collision track in the flat renderer.
    if((window.D3X?.PHYS?.on&&!D3X.fail)||!n)return;
    cup(n,far);
  }
  // Shared materials, separate gestures. Offsets are seconds from the painted beat.
  const cards={
    steady_hand:[['pearl',.2,.87],['wind',.13,1.18,.026]],
    transmute:[['spark',.26,.8],['sap',.5,1.23,.07]],
    fools_gold_f:[['purse',.28,1.18],['ping',.35,.79,.12]],
    cultivate:[['leaf',.19,.81],['sap',.37,1.06,.12]],
    bloom:[['sap',.37,1.35],['spark',.26,1.1,.095]],
    preserve:[['sap',.52,.68],['touch',.27,.74,.12]],
    honeytrap:[['sap',.49,.9],['few',.25,1.18,.12]],
    slow_cook:[['brew',.36,.86],['fire',.14,1.24,.11]],
    retort:[['wind',.24,1.24],['ping',.34,.68,.08]],
    reprisal:[['purse',.28,.85],['boom',.26,1.17,.09]],
    powder_keg:[['boom',.46,1.16],['fire',.33,1.22,.02]],
    short_fuse:[['leaf',.2,1.21],['fire',.27,1.55,.042]],
    sacrifice:[['wind',.32,.75],['boom',.3,.72,.12]],
    encore:[['flip',.21,1.38],['spark',.21,.84,.07]],
    stargazer:[['charm',.2,.7],['ding',.15,1.02,.1]],
    ill_omen:[['wind',.34,.52],['ding',.22,.46,.085]],
    falling_star:[['spark',.29,1.1],['stone',.17,1.34,.045]],
    sleight:[['flip',.24,1.27],['slide',.18,1.13,.099]],
    pickpocket:[['purse',.31,1.31],['clink',.23,.87,.075]],
    tamper:[['slide',.3,1.29],['leaf',.31,1.16,.08]],
    vanguard_f:[['tock',.31,.86],['wind',.23,.79,.048]],
    double_stakes:[['coins',.31,.81],['ping',.19,1.05,.12]],
    high_table:[['charm',.18,.8],['purse',.17,1.18,.085]],
    marked_table:[['wind',.26,.56],['spark',.18,.61,.11]],
    the_tab:[['paper',.26,.82],['coins',.3,.84,.13]],
    hair_of_the_dog:[['sap',.4,.76],['purse',.25,.98,.07]],
    for_keeps:[['one',.36,.79],['ping',.23,.85,.078]]
  };
  function motif(list,v,delay){
    const pitch=drift();
    for(const [k,g,r,t=0] of list)hit(k==='coins'?'ping':k,v*g*.82,r*pitch,delay+t);
  }
  function cardFire(id,far=false,passive=false){
    if(!on()||document.hidden)return;
    if(id==='anchor_f'||id==='bookends_f')id='vanguard_f';
    const key=(far?'far:':'near:')+id;
    // The animated coin owns the toss and the reveal. Its passive card
    // repaint can happen on a different frame and should stay silent.
    if(id==='double_or_nothing'){
      if(!passive){last.fire=performance.now();hit('ding',far ? .115:.16,1.14,0,.25);}
      return;
    }
    if(passive&&recent(key,460))return;
    last[key]=last.fire=performance.now();
    const v=(far ? .74:1)*(passive ? .77:1);
    if(!passive)hit('page',.156*v,1.17*drift());
    const stack=passive&&!allow('print',80);
    const list=cards[id]||[['flip',.23,1.15]];
    motif(stack?list.slice(0,1):list,stack ? .46*v:.83*v,passive?0:.086);
  }
  function cardFlip(){if(allow('flip',90))hit('page',.14,1.31*drift());}
  // Per-material articulation. Repeating dice of one kind share a single accent.
  const timbres={
    glass:['spark',.24,.79],skull:['boom',.32,.73],snuff:['wind',.25,.69],
    rope:['slide',.26,.69],shield:['ping',.29,.61],brace:['tock',.32,.8],
    coin:['ping',.18,1.04],mercury:['ping',.29,1.23],sprout:['leaf',.29,1.03],
    set:['touch',.33,1],chime:['ping',.28,1],thud:['boom',.34,1.1],
    shimmer:['spark',.19,1.03],bell:['charm',.16,1],drum:['boom',.29,.92],
    scratch:['paper',.23,1.17],mist:['slide',.2,.64],crack:['leaf',.25,1.04],
    polish:['ping',.24,.87],bloom:['sap',.38,1.38],prism:['spark',.25,1.12],
    sky:['ding',.16,1.32],hook:['clink',.21,.9],stitch:['paper',.26,1.43],
    fang:['one',.3,.88],riposte:['ping',.26,.78],iron:['clink',.22,.65],
    flint:['leaf',.23,1.28],lead:['tock',.38,.59],trellis:['leaf',.26,.74],
    honey:['sap',.4,.81],stride:['few',.21,.93],debt:['purse',.19,.88],
    luck:['one',.26,1.15],palm:['slide',.24,1.23],ledger:['paper',.21,.76],
    square:['one',.27,1.06],scales:['ping',.16,.72],swap:['flip',.2,.98],
    seed:['sap',.32,1.13],sap:['sap',.32,.93],anvil:['boom',.24,1.03],
    net:['slide',.2,.9],parry:['ping',.28,.82],pennant:['flip',.22,.86]
  };
  function accent(kind,rank=0,volume=1){
    if(!allow('ink:'+kind,155)||!allow('accent',42))return;
    const [key,v,p]=timbres[kind]||['touch',.27,.9];
    const duck=recent('stone',790)||recent('row',920) ? .48:recent('fire',145) ? .72:1;
    hit(key,v*volume*duck/(1+Math.min(5,rank)*.12),p*drift());
  }
  function win(){
    last.ending=performance.now();
    hit('flare',.36,.915,.038);
  }
  function lose(){
    last.ending=performance.now();
    hit('boom',.23,.77);
    hit('sigh',.245,.72,.048);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  // Only controls with no bespoke action need the soft button cue.
  document.addEventListener('click',e=>{
    if(!e.target.closest?.('button,.hsBtn,.hsIcon,.go-btn,.menu-btn,.tab-btn,.sbtn,.gm-btn,#matchPause,#setSheet .row,[role=button]')||
       e.target.closest('.fcv,.die,.cft-play,.disabled,:disabled,#btnRoll,#btnBank,[aria-disabled=true]'))return;
    nav();
  });
  return {
    get _ctx(){return ctx;},get ready(){return !!(effects.audio||legacy.audio);},_get:get,_sfxOn:on,sync,nav,roll,cup,land,cardFlip,cardFire,complete,accent,bank,bust,win,coins,
    _tone(f,type,v,a,d,t=0){hit(f>600?'ping':'one',Math.min(.23,v*3),drift(),t);},
    select,commitAt:select,commit(){hit('pearl',.16,.85*drift());},release(){last.select=performance.now();hit('pearl',.125,.64*drift(),0,.16);},
    posCard(){hit('flip',.18,1.16,.038);},
    coinToss(far){hit('ping',far ? .19:.27,1.04*drift(),0,.66);},
    coinLand(won,far){
      const v=far ? .74:1;
      last[won?'heads':'tails']=performance.now();
      hit('clink',.21*v,won ? .96:.71);
      if(won)hit('ding',.12*v,.92,.016,.48);
    },
    coinScatter(n=4){coins();if(n>4&&!recent('ending',2100))hit('purse',.1,.91,.16);},
    deadAir(){hit('wind',.25,.61);},
    heartLose(){hit('boom',.32,.85);hit('leaf',.29,.69,.052);},
    heartGain(){hit('sap',.33,.96);bell(.24,1.21,.084);},
    synergy(){hit('wind',.21,1.08);bell(.22,1.36,.075);},
    shield(){hit('ping',.26,.75);bell(.25,.72,.066);},
    sand(){hit('slide',.25,.73);},lastCallFail(){hit('boom',.38,.76);hit('tock',.28,.68,.105);},
    hotDice(){if(allow('hot',620)){hit('fire',recent('row',820) ? .36:.51,1.16);hit('leaf',.093,1.37,.085);}},
    perfectStraight(){if(!recent('row',900))complete();},angelChoir(){bell(.27,.91);},
    cardTrigger(id,far){if(cards[id]||id==='double_or_nothing')cardFire(id,far,true);else if(!recent('fire',170))cardFlip();},
    pop(){hit('pearl',.14,.91*drift());},lose,
    err(){if(allow('err',160))hit('touch',.28,.5);},
    combo(){if(!recent('select',180)&&!recent('row',900))hit('one',.22,1.13,.052);},
    crit(){if(!recent('row',1100))bell(.24,1.13,.045);},
    split(glass){
      if(glass){
        if(!allow('stone',115))return;
        hit('fracture',.265,.8*drift());
        hit('dust',.21,.79,.01);
        hit('ding',.215,.79,.045);
      }
      else{hit('one',.33,.73);hit('leaf',.26,.74,.045);}
    }
  };
})();
