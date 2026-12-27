// ElevenLabs v3 one-shots, cut from 48 kHz masters, plus the existing row jingle.
// The lossless effects share offsets with the fallback. The existing jingle stays on the legacy reel.
// A short gap between slices keeps MP3 padding away from the next attack.
const SFX=(()=>{
  const clips={"oak1": [0, 181], "oak2": [255, 133], "oak3": [462, 108], "oak4": [644, 116], "oak5": [834, 215], "hide1": [1123, 100], "hide2": [1297, 101], "hide3": [1472, 54], "hide4": [1600, 57], "hide5": [1731, 65], "one": [1870, 93], "body": [2037, 69], "suede": [2180, 425], "suede2": [2679, 379], "suede3": [3132, 379], "press": [3585, 118], "touch": [3777, 91], "drop": [3942, 343], "paper": [4359, 225], "slide": [4658, 262], "flip": [4994, 477], "sap": [5545, 288], "brew": [5907, 534], "leaf": [6515, 367], "coins": [6956, 923], "ping": [7953, 864], "purse": [8891, 514], "clink": [9479, 261], "stone": [9814, 1223], "spark": [11111, 829], "boom": [12014, 475], "wind": [12563, 603], "ding": [13240, 884], "fire": [14198, 969], "spill": [15241, 596], "few": [15911, 382], "tock": [16367, 117], "charm": [16558, 852], "lute": [17484, 1800]};
  // Lossless-only cuts [start ms, length ms, fallback key]. Offsets past the shared reel
  // must never be read from the MP3 (its row chime starts there).
  const takes={"pearl": [17544, 330, "body"], "deposit": [17934, 822, "ping"], "flare": [18816, 1495, "ding"], "sigh": [20371, 1258, "wind"], "dust": [21689, 1445, "spark"], "fracture": [23194, 575, "stone"], "toss1": [23829, 78, "body"], "toss2": [23967, 83, "one"], "page": [24110, 409, "paper"]};
  const legacyURL='assets/Audio/tavern-foley.mp3?v=4';
  const mix=.38;
  const playing=new Set(),last=Object.create(null);
  let ctx,bus,seed=(Date.now()^0x536f6674)>>>0;
  const on=()=>S?.settings?.sfx!==false;
  // Do not consume any roll RNG for variation.
  const drift=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return .947+.106*seed/4294967296;};
  // Fetch without requesting audio output, so unlocking audio remains a user gesture.
  const effects={url:'assets/Audio/soft-touch.flac?v=1',fallback:'assets/Audio/soft-touch.wav?v=3'};
  const outcomes={url:'assets/Audio/turns.flac?v=1',fallback:'assets/Audio/turns.wav'};
  const legacy={url:legacyURL};
  // Isolated performances. Never fall through to the impact reel.
  const turns={kindle:[0,1500],out:[1500,1500],heart:[3230,870]};
  const fetchReel=url=>fetch(url).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  async function decode(bytes){
    try{
      const data=await bytes;
      return data&&await ctx.decodeAudioData(data);
    }catch{return null;}
  }
  function load(b){
    if(b.audio||b.busy||performance.now()<b.retry||location.protocol==='file:')return;
    if(!b.bytes)b.bytes=fetchReel(b.url);
    if(!ctx)return;
    b.busy=true;
    // The compact reel and WAV master have identical PCM and cue offsets.
    // Test the actual decoder. A positive media-element check alone isn't enough.
    decode(b.bytes)
      .then(audio=>audio||(b.fallback?decode(fetchReel(b.fallback)):null))
      .then(audio=>{if(audio)b.audio=audio;else b.retry=performance.now()+15000;})
      .finally(()=>{b.bytes=null;b.busy=false;});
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
      if(on()){load(effects);load(legacy);load(outcomes);}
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
    if(!on()||document.hidden||playing.size>=20||(!clips[key]&&!takes[key]&&!turns[key]))return;
    try{
      if(!get())return;
      const take=turns[key]||(effects.audio&&takes[key]);
      if(!take&&takes[key])key=takes[key][2];
      const source=turns[key]?outcomes.audio:((key!=='lute'&&effects.audio)||legacy.audio);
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
    if(!recent('select',90)&&!recent('accent',96))hit('press',.17,.88*drift());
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
  function bank(amount=0){
    if(!allow('bank',240))return;
    // Only the arrival speaks. Chip movement has no duplicate tick track.
    if(recent('ending',1900)||recent('tails',100))return;
    const quiet=recent('row',1100)||recent('stone',950)||recent('heads',100)||recent('accent',145);
    const lift=amount>=2200 ? .13:amount>=1400 ? .085:amount>=700 ? .04:0;
    hit('deposit',quiet ? .145:.215,(.86+lift)*drift());
  }
  function bust(){
    if(!allow('bust',420))return;
    hit('suede2',.23,.84*drift());hit('wind',.12,.82*drift(),.055);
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
  // Each layer is [cut, gain, rate, delay seconds, optional trim seconds].
  // Use one take for the object, at most one more for the motion it makes.
  const cards={
    royal_heist:[['wind',.12,1.19,0,.24],['fracture',.11,1.26,.16,.24]],
    second_sunrise:[['pearl',.13,.78],['flare',.14,1.09,.14,.9]],
    royal_ransom:[['purse',.14,.92,0,.28],['deposit',.13,1.16,.19,.55]],
    divine_grace:[['fracture',.11,.94,0,.27],['dust',.15,1.25,.18,.81]],
    last_laugh:[['sigh',.12,1.26,0,.35],['pearl',.14,1.08,.22]],
    last_chance:[['wind',.1,1.4,0,.22],['body',.15,1.19,.11]],
    steady_hand:[['body',.19,1.09],['wind',.072,1.68,0,.30]],
    transmute:[['dust',.111,1.38,0,.51],['body',.16,1.12,.235]],
    newtons_cradle:[['body',.14,1.1],['body',.12,1.26,.085]],
    magnet:[['wind',.12,1.14,0,.32],['ding',.073,1.3,.085,.18]],
    lucky_dip:[['purse',.14,1.17],['ding',.10,1.2,.17]],
    domino:[['body',.16,.93],['body',.12,.88,.14]],
    juggler:[['wind',.17,1.33],['dust',.09,1.29,.09,.38]],
    counterfeit:[['dust',.12,.93],['ding',.08,1.17,.12]],
    dead_mans_wager:[['wind',.11,.57],['body',.2,.73,.21]],
    tar_pit:[['sap',.16,.62],['brew',.13,.74,.1,.28]],
    fools_gold_f:[['purse',.16,1.04,0,.21],['wind',.125,1.32,.035]],
    cultivate:[['leaf',.103,.83,0,.24],['sap',.16,1.3,.045,.17]],
    bloom:[['leaf',.1,1.15],['flare',.13,1.23,.046,.64]],
    preserve:[['sap',.181,.63,0,.16],['body',.214,.81,.154]],
    honeytrap:[['sap',.186,1.07,0,.123],['sap',.162,1.19,.103,.121]],
    slow_cook:[['fire',.165,.82,0,.36],['brew',.175,.81,.032,.405]],
    retort:[['wind',.115,1.51,0,.36]],
    reprisal:[['boom',.22,1.18],['purse',.19,.83,.053,.29]],
    powder_keg:[['boom',.47,.76],['fire',.51,1.12,.026,.69]],
    short_fuse:[['leaf',.11,1.16,0,.19],['fire',.36,1.52,.082,.51]],
    sacrifice:[['fire',.28,.69,.064,.53]],
    double_or_nothing:[['ding',.16,1.14,0,.25]],
    encore:[['wind',.157,.91],['dust',.092,1.18,.06,.43]],
    stargazer:[['page',.10,.91,0,.25],['dust',.139,1.21,.053,.82]],
    ill_omen:[['wind',.093,.63,0,.48],['ding',.16,.43,.076,.37]],
    falling_star:[['dust',.114,1.33],['flare',.165,1.14,.068,.78]],
    sleight:[['slide',.18,1.25,0,.19]],
    pickpocket:[['page',.11,1.12,0,.26],['purse',.225,1.21,.062,.225]],
    tamper:[['leaf',.144,.79,0,.23],['paper',.213,.8,.044]],
    vanguard_f:[['wind',.105,1.33,0,.35],['body',.25,.8,.084]],
    double_stakes:[['clink',.149,.88,0,.14],['purse',.165,1.05,.102]],
    high_table:[['boom',.24,1.16],['ping',.16,.79,.066]],
    marked_table:[['wind',.12,.64],['dust',.09,.56,.062]],
    the_tab:[['page',.17,.86],['purse',.17,.98,.14]],
    hair_of_the_dog:[['brew',.14,.73,0,.28],['deposit',.135,.9,.095]],
    for_keeps:[['toss2',.18,.82],['toss1',.136,1.08,.097]]
  };
  const replies={
    // Resolve after the first play, sometimes on the other side of the table.
    sleight:[['wind',.131,1.3],['toss1',.135,.98,.1]],
    preserve:[['fracture',.175,1.24],['sap',.157,1.25,.041,.18]],
    riposte:[['clink',.21,.84,0,.113],['ding',.179,.68,.011,.34]],
    sealed:[['ding',.16,.66,0,.35],['boom',.18,1.15,.023]],
    ward:[['boom',.285,1.12],['ding',.15,.63,.018,.39]],
    second_wind:[['wind',.144,.84],['dust',.09,1.08,.072]],
    safety_net:[['leaf',.116,.77],['body',.223,.72,.12]],
    thick_skin:[['boom',.275,.92]],
    mabels_stitch:[['page',.15,1.13,0,.24],['body',.154,1.28,.14]],
    iron_stomach:[['boom',.25,.88],['brew',.146,.76,.053,.26]],
    brutus_grit:[['boom',.236,.81],['clink',.145,.61,.024,.115]],
    martyr:[['fire',.225,.76],['dust',.121,.75,.081]],
    one_more_round:[['brew',.152,.79,0,.31],['wind',.102,1.1,.058]],
    sundays_rest:[['dust',.102,.77],['ding',.094,.71,.04,.43]],
    jade:[['leaf',.113,.92],['sap',.175,1.17,.04]],
    amber:[['sap',.22,.94],['wind',.096,1.32,.05]],
    // Counterplay lands when a die actually changes face.
    flask:[['brew',.168,1.22,0,.27],['toss1',.15,1.1,.055]],
    bump:[['boom',.32,1.09],['toss2',.124,1.12,.032]],
    nudge:[['toss1',.183,1.1]],
    slip:[['slide',.155,.91,0,.19]],
    recast:[['wind',.142,1.3]],
    caught:[['leaf',.112,.72,0,.24],['body',.21,.77,.077]],
    veiled:[['sigh',.108,.97,0,.53]],
    vacancy:[['ding',.12,.6,0,.24],['wind',.088,1.35]],
    burn:[['fire',.31,.8],['sigh',.092,.82,.045,.56]]
  };
  const materials={
    // A scoring die gets a small accent. Unchanged faces and preview marks are quiet.
    iron:[['clink',.109,.72,0,.11]],
    flint:[['fracture',.135,1.28,0,.13]],
    lead:[['boom',.21,.92,0,.25]],
    luck:[['ding',.118,1.04,0,.21]],
    honey:[['sap',.196,.78,0,.23]],
    honeycomb:[['sap',.183,1.31,0,.2],['body',.14,.99,.068]],
    sprout:[['leaf',.088,.86,0,.15],['sap',.116,1.19,.041,.15]],
    trellis:[['leaf',.096,1.15],['sap',.142,1.37,.065,.21]],
    prism:[['fracture',.124,1.37,0,.19],['ding',.128,1.26,.018,.35]],
    sky:[['dust',.114,1.19,0,.54]],
    polish:[['ding',.118,1.07,0,.34]],
    stride:[['slide',.14,1.22,0,.18],['toss1',.096,1.16,.093]],
    debt:[['purse',.174,.71,0,.29],['boom',.195,.72,.04]],
    stitch:[['page',.12,1.19,0,.2],['ding',.09,1.19,.064,.21]],
    palm:[['body',.2,.98],['toss2',.117,1.1,.076]],
    ledger:[['page',.135,.88,0,.28],['ping',.116,1.06,.074]],
    square:[['body',.21,.86],['tock',.116,.84,.08,.07]],
    fang:[['wind',.092,1.43,0,.29],['fracture',.141,.92,.058,.21]],
    scales:[['clink',.134,.73,0,.13],['body',.147,.87,.092]],
    // Enchantments. Setting a trap and catching a die are different events.
    cut:[['page',.127,1.13,0,.245],['body',.192,.75,.074]],
    tarnish:[['fracture',.18,.79],['body',.16,.68,.065]],
    coin:[['clink',.125,1.09,0,.1],['ping',.17,1.12,.039,.43]],
    shield:[['body',.196,.71],['ding',.165,.77,.029,.39]],
    rope:[['page',.128,.79,0,.24],['leaf',.079,.79,.058,.21]],
    skull:[['boom',.235,.68],['wind',.081,.8,.034,.3]],
    swap:[['slide',.154,1.15,0,.195],['slide',.156,.88,.104,.16]],
    mist:[['wind',.11,.66,0,.42]],
    snuff:[['ding',.176,.72,0,.27],['sigh',.098,1.25,.068,.37]],
    mercury:[['sap',.139,1.32,0,.167],['dust',.139,1.48,.01,.44]],
    set:[['body',.174,1.07]],chime:[['ding',.13,1.08]],
    thud:[['boom',.26,.92]],shimmer:[['dust',.119,1.11,0,.4]],
    bell:[['ding',.139,.93]],drum:[['boom',.245,1.04]],
    scratch:[['page',.13,1.29,0,.25]],crack:[['fracture',.17,1.04]],
    shift:[['fracture',.128,1.4,0,.23],['body',.136,1.1,.01]],
    simmer:[['brew',.137,.96,0,.29]],fuse:cards.short_fuse
  };
  function motif(list,v=1){
    const pitch=drift();
    for(const [k,g,r,t=0,trim] of list)hit(k,v*g,r*pitch,t,trim);
  }
  function cardFire(id,far=false,passive=false){
    if(!on()||document.hidden)return;
    if(id==='anchor_f'||id==='bookends_f')id='vanguard_f';
    if(!id)return;
    // Only the animated coin can dispatch the toss and the landing.
    if(passive&&id==='double_or_nothing')return;
    const list=(passive&&replies[id])||cards[id];
    if(!list)return;
    const key=(far?'far:':'near:')+id;
    if(passive&&!replies[id]&&recent(key,460))return;
    if(passive&&!allow('passive:'+key,180))return;
    last[key]=last.fire=performance.now();
    const crowded=passive&&!allow('printed',110);
    const level=(far ? .76:1)*(passive ? .89:1);
    motif(crowded?list.slice(-1):list,level*(crowded ? .65:1));
  }
  function cardFlip(){if(allow('flip',90))hit('page',.132,1.25*drift());}
  function rescue(id,far=false){
    id=({aegis:'ward',warded:'sealed',hold_the_line:'ward',
      the_last_stitch_npc:'mabels_stitch',loose_thread:'mabels_stitch'})[id]||id;
    const list=replies[id];
    if(list&&allow('rescue:'+id,350))motif(list,far ? .78:1);
  }
  function accent(kind,rank=0,volume=1){
    const list=materials[kind]||replies[kind];
    if(!list||!allow('ink:'+kind,280))return;
    // Keep the counter audible over incidental die bonuses.
    if(kind==='riposte'){motif(list,.87);return;}
    const busy=recent('row',920)||recent('stone',790)||recent('fire',135)||recent('accent',76)||recent('bank',85);
    last.accent=performance.now();
    const level=kind==='sky'&&rank>=2 ? .44 : busy ? .59 : 1;
    motif(busy?list.slice(-1):list,volume*level/(1+Math.min(5,rank)*.12));
  }
  function win(){
    last.ending=performance.now();
    hit('flare',.36,.915,.038);
  }
  function lose(){
    last.ending=performance.now();
    if(outcomes.audio)hit('out',.46,.98);
    else hit('pearl',.18,.63);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  // Only controls with no bespoke action need the soft button cue.
  document.addEventListener('click',e=>{
    if(!e.target.closest?.('button,.hsBtn,.hsIcon,.go-btn,.menu-btn,.tab-btn,.sbtn,.gm-btn,#matchPause,#setSheet .row,[role=button]')||
       e.target.closest('.fcv,.die,.cft-play,.fk-face,.disabled,:disabled,#btnRoll,#btnBank,.fp-pin.wing,[aria-disabled=true]'))return;
    nav();
  });
  return {
    get _ctx(){return ctx;},get ready(){return !!(effects.audio||legacy.audio);},_get:get,_sfxOn:on,sync,nav,roll,cup,land,cardFlip,cardFire,complete,accent,bank,bust,win,coins,
    // Air as the banner opens, then the metal of the chalice as it seats.
    champion(){
      if(!allow('champion',2500))return;
      hit('wind',.15,.84);
      hit('charm',.24,.91,.18);
      hit('ding',.15,1.08,.4);
    },
    rescue,
    transfer(id){
      const kind=({swap_die:'swap',steal_die:'stride',downgrade_die:'tarnish',
        steal_pct:'debt',steal_low_bank:'debt',halve_big_bank:'cut',halve_first_bank:'cut',
        periodic_drain:'debt',reduce_first_roll:'snuff',block_activations:'sealed',
        limit_activations:'sealed',flat_bonus:'ledger'})[id];
      if(kind)accent(kind);
    },
    strike(kind){if(replies[kind]&&allow('strike:'+kind,90))motif(replies[kind]);},
    omen(gained,amount){
      if(!amount)return;
      if(gained)hit('deposit',.156,.76*drift());
      else motif(materials.debt,.9);
    },
    select,commitAt:select,commit(){hit('pearl',.16,.85*drift());},release(){last.select=performance.now();hit('pearl',.125,.64*drift(),0,.16);},
    coinToss(far){hit('ping',far ? .19:.27,1.04*drift(),0,.66);},
    coinLand(won,far){
      const v=far ? .74:1;
      last[won?'heads':'tails']=performance.now();
      hit('clink',.21*v,won ? .96:.71);
      if(won)hit('ding',.12*v,.92,.016,.48);
    },
    coinScatter(n=4){coins();if(n>4&&!recent('ending',2100))hit('purse',.1,.91,.16);},
    deadAir(){hit('wind',.25,.61);},
    heartLose(){if(allow('heart',1300))outcomes.audio?hit('heart',.255,.63):hit('pearl',.17,.58);},
    heartGain(){hit('sap',.33,.96);bell(.24,1.21,.084);},
    synergy(){hit('wind',.21,1.08);bell(.22,1.36,.075);},
    sand(){hit('slide',.25,.73);},lastCallFail(){hit('boom',.38,.76);hit('tock',.28,.68,.105);},
    hotDice(far=false,chain=1){
      if(!allow('hot',620))return;
      const lift=Math.min(3,Math.max(0,chain-1))*.055;
      if(outcomes.audio)hit('kindle',far ? .24 : .44,(far ? .91 : 1)+lift);
      else hit('charm',.31,1.05+lift);
      if(!far&&chain>1)bell(.16,1.03+lift,.15);
    },
    perfectStraight(){if(!recent('row',900))complete();},angelChoir(){bell(.27,.91);},
    pop(){hit('pearl',.14,.91*drift());},lose,
    err(){if(allow('err',160))hit('touch',.28,.5);},
    combo(){if(!recent('select',180)&&!recent('row',900))hit('one',.22,1.13,.052);},
    crit(){if(!recent('row',1100))bell(.24,1.13,.045);},
    split(glass,material){
      if(glass){
        if(!allow('stone',115))return;
        hit('fracture',.265,.8*drift());
        hit('dust',.21,.79,.01);
        hit('ding',.215,.79,.045);
      }
      else if(allow('split',112)){
        const metal=['silver','brass','iron','lead','brutus_shield'].includes(material);
        const gem=['crystal','starstone','obsidian','jade','jade2','jade3','amber'].includes(material);
        hit('boom',.241,.86);
        if(material==='grogs_tooth')hit('stone',.198,.75,0,.36);
        else if(metal)hit('clink',.195,.74,0,.215);
        else if(gem)hit('fracture',.262,.97);
        else hit('leaf',.157,1.57,0,.23);
      }
    }
  };
})();
