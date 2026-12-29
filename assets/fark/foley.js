// ElevenLabs v3 one-shots, cut from 48 kHz masters, plus the existing row jingle.
// The lossless effects share offsets with the fallback. The existing jingle stays on the legacy reel.
// A short gap between slices keeps MP3 padding away from the next attack.
const SFX=(()=>{
  const sounds=FarkTableSounds;
  const details={url:'assets/Audio/small-hours.flac?v=1',fallback:'assets/Audio/small-hours.wav?v=1'};
  const clips={"oak1": [0, 181], "oak2": [255, 133], "oak3": [462, 108], "oak4": [644, 116], "oak5": [834, 215], "hide1": [1123, 100], "hide2": [1297, 101], "hide3": [1472, 54], "hide4": [1600, 57], "hide5": [1731, 65], "one": [1870, 93], "body": [2037, 69], "suede": [2180, 425], "suede2": [2679, 379], "suede3": [3132, 379], "press": [3585, 118], "touch": [3777, 91], "drop": [3942, 343], "paper": [4359, 225], "slide": [4658, 262], "flip": [4994, 477], "sap": [5545, 288], "brew": [5907, 534], "leaf": [6515, 367], "coins": [6956, 923], "ping": [7953, 864], "purse": [8891, 514], "clink": [9479, 261], "stone": [9814, 1223], "spark": [11111, 829], "boom": [12014, 475], "wind": [12563, 603], "ding": [13240, 884], "fire": [14198, 969], "spill": [15241, 596], "few": [15911, 382], "tock": [16367, 117], "charm": [16558, 852], "lute": [17484, 1800]};
  // Lossless-only cuts [start ms, length ms, fallback key]. Offsets past the shared reel
  // must never be read from the MP3 (its row chime starts there).
  const takes={"pearl": [17544, 330, "body"], "deposit": [17934, 822, "ping"], "flare": [18816, 1495, "ding"], "sigh": [20371, 1258, "wind"], "dust": [21689, 1445, "spark"], "fracture": [23194, 575, "stone"], "toss1": [23829, 78, "body"], "toss2": [23967, 83, "one"], "page": [24110, 409, "paper"]};
  const legacyURL='assets/Audio/tavern-foley.mp3?v=4';
  const mix=.38;
  const playing=new Map(),last=Object.create(null);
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
    b.pending=decode(b.bytes)
      .then(audio=>audio||(b.fallback?decode(fetchReel(b.fallback)):null))
      .then(audio=>{if(audio)b.audio=audio;else b.retry=performance.now()+15000;})
      .finally(()=>{b.bytes=null;b.busy=false;});
  }
  window.addEventListener('load',()=>{if(on()){load(effects);load(details);}},{once:true});
  let waking=null,wokeAt=-Infinity;
  function resume(gesture=false){
    if(!ctx||document.hidden||!['suspended','interrupted'].includes(ctx.state))return;
    const now=performance.now();
    // Pointer, touch, click and up to six impacts can arrive in one frame.
    // A later gesture can still retry a blocked WebKit resume.
    if(waking&&(!gesture||now-wokeAt<330))return;
    wokeAt=now;
    try{
      const ready=waking=Promise.resolve(ctx.resume()).catch(()=>{});
      ready.finally(()=>{if(waking===ready)waking=null;});
    }catch{waking=null;}
  }
  function get(){
    try{
      if(ctx?.state==='closed'){
        stop();ctx=null;bus=null;waking=null;
      }
      if(!ctx){
        const Context=window.AudioContext||window.webkitAudioContext;
        if(!Context)return null;
        ctx=new Context({latencyHint:'interactive'});
        const owner=ctx;
        owner.addEventListener?.('statechange',()=>{
          if(ctx===owner&&owner.state!=='running')stop();
        });
        bus=ctx.createGain();bus.gain.value=on() ? mix:0;
        // Round the bright edge of rarer effects. Only catch exceptional peaks.
        const shelf=ctx.createBiquadFilter();
        shelf.type='highshelf';shelf.frequency.value=2350;shelf.gain.value=-5;
        const limiter=ctx.createDynamicsCompressor();
        limiter.threshold.value=-3;limiter.knee.value=3;limiter.ratio.value=6;
        limiter.attack.value=.002;limiter.release.value=.095;
        bus.connect(shelf);shelf.connect(limiter);limiter.connect(ctx.destination);
      }
      resume();
      if(on()){load(effects);load(legacy);load(outcomes);load(details);}
      return ctx;
    }catch(e){return null;}
  }
  function stop(fade=false){
    waiting=talking=rowNote=null;
    contacts=0;contactAt=-Infinity;struck.clear();
    // Cut queued cues before a halted audio clock can replay them in a burst.
    // During a graphics reset, let audible attacks fall away without a click.
    const t=ctx?.currentTime||0;
    for(const [voice,{g,start}] of playing){
      if(fade&&ctx.state==='running'&&start<t){
        try{
          const gain=g.gain,v=gain.value;
          gain.cancelScheduledValues(t);gain.setValueAtTime(v,t);
          gain.linearRampToValueAtTime(0,t+.015);voice.stop(t+.018);
          continue;
        }catch{}
      }
      try{voice.stop(0);}catch{}
    }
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
  function track(o,g,start,end,priority){
    playing.set(o,{g,start,end,priority});o.onended=()=>{playing.delete(o);if(talking?.o===o)talking=null;if(rowNote?.o===o)rowNote=null;o.disconnect();g.disconnect();};
  }
  // Save four slots for scoring and input even on a busy six-die turn.
  // Shorten older flourishes under important cues. Leave their original
  // attack and the player's rising scale of selection notes intact.
  function foreground(key,v,rate,delay=0){
    return hit(key,v,rate,delay,Infinity,null,true);
  }
  function quietTails(t){
    for(const [o,note] of playing){
      if(note.priority||note.fading||note.start>t-.042||note.end<t+.085)continue;
      const gain=note.g.gain;
      try{
        const v=gain.value;
        gain.cancelScheduledValues(t);gain.setValueAtTime(v,t);
        gain.linearRampToValueAtTime(0,t+.061);o.stop(t+.067);
        note.fading=true;
      }catch{}
    }
  }
  function settleNotes(t){
    for(const [o,note] of playing){
      if(!note.tap||note.fading||note.end<=t+.066||note.start>t-.029)continue;
      try{
        const gain=note.g.gain;
        if(typeof gain.cancelAndHoldAtTime==='function')gain.cancelAndHoldAtTime(t);
        else{const v=gain.value;gain.cancelScheduledValues(t);gain.setValueAtTime(v,t);}
        gain.linearRampToValueAtTime(0,t+.054);o.stop(t+.061);note.fading=true;
      }catch{}
    }
  }
  function hit(key,v=.55,rate=1,delay=0,trim=Infinity,reel,priority=false){
    if(!on()||document.hidden||(!reel&&!clips[key]&&!takes[key]&&!turns[key]))return;
    try{
      if(!get()||ctx.state!=='running'||playing.size>=(priority?20:16))return;
      const take=reel?sounds.cuts[key]:turns[key]||(effects.audio&&takes[key]);
      if(!take&&takes[key])key=takes[key][2];
      const source=reel||(turns[key]?outcomes.audio:(key!=='lute'&&effects.audio)||legacy.audio);
      if(!source)return;
      const [at,length]=take||clips[key],dur=Math.min(trim,length/1000);
      const t=ctx.currentTime+delay,end=t+dur/rate;
      // Keep each new press distinct. During a rapid selection ease only
      // the tails of the preceding taps, never the rising attack itself.
      if(priority&&key==='pearl')settleNotes(t);
      // Preserve the first few attacks. Tuck dense contact tails under them,
      // with no compressor pumping on a quiet single-die throw.
      if(priority&&playing.size>=4)quietTails(ctx.currentTime);
      if(!priority&&playing.size>4)v*=Math.max(.58,Math.sqrt(4/playing.size));
      const o=ctx.createBufferSource(),g=ctx.createGain();
      o.buffer=source;o.playbackRate.value=rate;
      g.gain.setValueAtTime(v,t);g.gain.setValueAtTime(v,Math.max(t,end-Math.min(.075,dur*.35)));
      g.gain.linearRampToValueAtTime(0,end);o.connect(g);g.connect(bus);
      track(o,g,t,end,priority);
      if(priority&&key==='pearl')playing.get(o).tap=true;
      try{o.start(t,at/1000,dur)}catch{ o.onended();return; }
      return {o,g};
    }catch(e){/* Audio is optional and can never break a turn. */}
  }
  // Keep the meaning fixed. Vary texture and intensity independently of game RNG.
  const recent=(key,ms)=>performance.now()-last[key]<ms;
  function nav(){
    if(!allow('nav',80)||recent('fire',140)||recent('bank',120)||recent('flip',130)||recent('speech',170))return;
    if(!recent('select',90)&&!recent('accent',96))hit('press',.17,.88*drift());
  }
  function select(n=1){
    const i=Math.max(0,Math.min(5,n-1));
    // One tactile sample per tap. Even very fast taps keep an unambiguous pitch order.
    last.select=performance.now();
    foreground('pearl',.175+.009*i,.8+.073*i);
  }
  let rowNote;
  function complete(){
    if(!allow('row',1550))return;
    rowNote=foreground('lute',.2,1,.107);
  }
  function endRow(){
    if(!rowNote)return;
    const {o,g}=rowNote;rowNote=null;
    if(!playing.has(o))return;
    try{
      const t=ctx.currentTime;
      const gain=g.gain;
      const v=gain.value;
      gain.cancelScheduledValues(t);
      gain.setValueAtTime(v,t);
      gain.linearRampToValueAtTime(0,t+.132);
      o.stop(t+.14);
    }catch{}
  }
  function coins(){
    if(recent('ending',2100)||recent('stone',1250)||!allow('coins',280))return;
    if(!recent('bank',650))hit('ping',.09,.82*drift(),0,.32);
  }
  function bell(v=.23,p=1,t=0){hit('ding',v*.62,p*.79,t,.62);}
  function bank(amount=0,moment=''){
    hush();
    if(!allow('bank',240))return;
    // Only the arrival speaks. Chip movement has no duplicate tick track.
    if(recent('ending',1900)||recent('tails',100))return;
    const quiet=recent('row',1100)||recent('stone',950)||recent('heads',100)||recent('accent',145);
    const lift=amount>=2200 ? .13:amount>=1400 ? .085:amount>=700 ? .04:0;
    // A rare bank gets one soft response on arrival. Leave a completed
    // row, a shattering die, a flip and the victory flourish their space.
    const special=moment&&!quiet&&!recent('row',1550)&&!recent('stone',1350);
    foreground('deposit',quiet ? .145:special ? .183:.215,(.86+lift)*drift());
    if(special&&allow('bankAnswer',3600)){
      const recovery=moment==='COMEBACK WIN'||moment==='BACK IN FRONT'||moment==='SAVED FROM A BUST';
      if(recovery)hit('charm',.087,.94,.112,.56);
      else if(moment==='HOT STREAK'||moment.startsWith('HOT DICE ×'))hit('spark',.079,.91,.09,.46);
      else hit('pearl',.077,1.19,.102,.26);
    }
  }
  function bust(){
    hush();
    if(!allow('bust',420))return;
    foreground('suede2',.23,.84*drift());hit('wind',.12,.82*drift(),.055);
  }
  // Release only. The first knock must wait for a real surface contact.
  function cup(n,far){
    if(!n)return;
    hush();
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
  function land(i,n,far,table,group={},speed=12,bounce=1,card){
    if(!on()||document.hidden)return;
    // Group collisions by playback time. A mobile audio clock can stop
    // progressing even while animation frames are still being delivered.
    if(!ctx||ctx.state!=='running')return;
    const now=ctx.currentTime*1000,force=Math.min(1,speed/20);
    if(bounce>2&&speed<4.5)return;
    // A relay is already tapping on each die. Leave the first physical
    // landing audible underneath it and skip the tiny after-bounces.
    const relay=card==='domino'||card==='newtons_cradle';
    if(relay&&bounce>1)return;
    const soft=bounce>1||speed<9;
    // Nearby impacts share headroom. Only attenuate collisions, never
    // move a hit to another frame to make room in the mix.
    if(now-group.peakAt>38||now<group.peakAt||group.peakAt==null){group.peakAt=now;group.hits=0;}
    const layer=group.hits++;
    if(layer>=3||(soft&&layer>=2))return;
    const key=pick(soft?pads:woods);
    const v=(far ? .74:1)*(table ? .92:1)/Math.sqrt(1+.14*(n-1));
    const under=relay?.34:card?(bounce>1?.53:.75):1;
    const gain=under*v*(.031+.414*Math.pow(force,.94))*(soft ? .69:1)/(1+layer*.65);
    const rate=(soft ? .84:.9)*(.94+.115*force)*drift()*drift();
    hit(key,gain*(soft ? .56:.635),rate*(key==='oak4' ? .97:1.145));
  }
  function roll(n=6,far=false){
    // No collision track in the flat renderer.
    if((window.D3X?.PHYS?.on&&!D3X.fail)||!n)return;
    cup(n,far);
  }
  // A contact comes from the animation clock or the die physics. Never
  // schedule a second contact in advance on the audio clock.
  let contactAt=-Infinity,contacts=0;
  const struck=new Set();
  function touch(point,scale=1,near=true,group='accent'){
    if(!point||!on()||document.hidden)return;
    const now=performance.now();
    if(now-contactAt>46||now<contactAt){contactAt=now;contacts=0;struck.clear();}
    const [,key,gain,rate,limit]=point;
    if(!near)scale*=.79;
    // Several dice may carry the same mark, or a card and its target
    // may share a sound on the same frame. Do not stack identical attacks.
    if(struck.has(key)||contacts>=3||contacts>=2&&gain<.10&&group!=='fracture')return;
    struck.add(key);
    // Small preparatory gestures should leave space for a real contact.
    const layer=contacts++;
    scale/=1+layer*(gain>=.12?.27:.68);
    if(recent('row',710)||recent('ending',730)||group!=='fracture'&&recent('stone',650))scale*=.57;
    if(recent('bank',175)||recent('hot',350))scale*=.67;
    else if(recent('select',100))scale*=.78;
    if(gain>=.09)hush();
    last[group]=now;
    cut(key,gain*scale,rate*drift(),limit);
  }
  function cut(name,volume,rate,trim){
    if(details.audio)return hit(name,volume,rate,0,trim,details.audio);
    const substitute=sounds.fallback[name];
    if(substitute)return hit(substitute,volume*.87,rate,0,Math.min(trim??.29,.29));
  }
  function instant(list,far=false,gain=1){
    touch(sounds.strongest(list),gain,!far);
  }
  function playFrame(item,visible){
    const cue=sounds.advance(item,visible);
    if(!cue)return;
    const near=item.actor!=='o';
    const i=Math.min(5,item.rank||0);
    // Thumb-sized gestures at the rival's end are a little further away.
    // A moving response uses its owner's side even on the opposite flag.
    touch(cue,1/(1+i*.105),item.reply?.flagHit?!near:near);
  }
  // The print is a receipt for the same play. A die, moving object or
  // counter with its own score supersedes the print's sound.
  function cardFire(id,far=false,passive=false){
    if(!id||!on()||document.hidden)return;
    if(id==='anchor_f'||id==='bookends_f')id='vanguard_f';
    if(id==='double_or_nothing'&&passive)return;
    const key='cast:'+(far?'o:':'p:')+id;
    if(passive&&(recent(key,400)||!allow('print:'+key,160)))return;
    let cue=sounds.prints[id]||sounds.scene(id);
    if(!cue.length)cue=sounds.leads[id]||sounds.reactions[sounds.answers[id]];
    if(!cue?.length)return;
    last[key]=last.fire=performance.now();
    instant(cue,far,passive?.89:1);
  }
  function arm(id,far=false){
    if(!on()||document.hidden)return;
    last.fire=performance.now();
    hush();
    instant(sounds.leads[id],far);
  }
  function fallback(id,actor,opts={}){
    const seq=sounds.scene(id,opts);
    if((id==='domino'||id==='newtons_cradle')&&opts.step)return;
    instant(seq,actor==='o');
  }
  function cardFlip(){if(allow('flip',90))hit('page',.132,1.25*drift());}
  function rescue(id,far=false){
    const list=sounds.reactions[sounds.answers[id]];
    if(list&&allow('rescue:'+id,260))instant(list,far);
  }
  function arrival(hitTar,hitSnuff,far=false){
    if(hitTar)touch([0,'squelch',.086,.67,.26],1,!far);
    if(hitSnuff)touch([0,'smoke',.064,1.03,.31],1,!far);
  }
  // Material and shop cues are single sounds, never a replay of the
  // full enchantment. Ordinary trigger animations use playFrame.
  const taps={
    iron:['crest',.082,.76,.21],flint:['peal',.086,1.31,.157],lead:['smelt',.126,.86],
    luck:['ting',.094,1.11,.28],honey:['dropHoney',.114,.83],honeycomb:['sapSeal',.105,1.05],
    sprout:['bud',.087,1.16],trellis:['bloom',.093,1.21],prism:['peal',.086,1.12],
    sky:['ash',.073,1.16,.45],polish:['ting',.089,1.2,.24],stride:['pull',.077,1.18,.17],
    debt:['coin',.086,.77],stitch:['thread',.067,1.14],palm:['chalk',.124,1.02],
    ledger:['vellum',.089,.86],square:['stamp',.117,.89],fang:['peal',.08,.82,.16],
    scales:['crest',.093,.94,.22],cut:['ruffle',.077,.81],tarnish:['peal',.099,.75],
    set:['stamp',.091,1.11],chime:['ting',.103,1.17,.27],thud:['smelt',.128,.95],
    shimmer:['ash',.066,1.2,.36],bell:['ting',.097,.93],drum:['smelt',.114,.91],
    scratch:['paperSlide',.077,1.14],crack:['peal',.105,1.06],shift:['nick',.123,1.07],
    simmer:['bud',.079,.96],fuse:['wick',.065,1.12,.28],vacancy:['smoke',.05,.96,.31],
    burn:['cinder',.08,.84],sealed:['stamp',.111,.84],meteor:['ting',.097,1.14,.29]
  };
  function accent(kind,rank=0,volume=1){
    const seq=sounds.inlays[kind]||sounds.reactions[kind];
    const cue=seq?sounds.strongest(seq):taps[kind]&&[0,...taps[kind]];
    if(!cue||!allow('ink:'+kind,230))return;
    const busy=recent('accent',82)||recent('fire',100);
    touch(cue,volume*(busy?.65:1)/(1+Math.min(5,rank)*.12));
  }
  // Only major reactions speak. Only allow a late decoder to join
  // the very start of that same line. Never queue a bark behind play.
  const speech=new WeakMap();
  let talking=null,waiting=null;
  function hush(){
    waiting=null;
    if(!talking)return;
    const {g,o}=talking;talking=null;
    try{
      const t=ctx.currentTime,value=g.gain.value;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(value,t);g.gain.linearRampToValueAtTime(0,t+.034);
      o.stop(t+.04);
    }catch{}
  }
  function speak(name,owner,moment,amount=0){
    if(!owner||typeof owner!=='object'||!sounds.bigReaction(moment,amount,owner.target))return;
    const aside=moment==='PRIZE';
    const id=String(name||'').trim().toLowerCase(),v=sounds.voices[id];
    if(!Array.isArray(v)||!on()||document.hidden||!get())return;
    const now=performance.now(),prev=speech.get(owner);
    if(prev&&(aside?prev.aside:prev.n>=3||now-prev.at<10500))return;
    if(recent('speech',2200)||recent('ending',1280)||recent('bank',460)||
       recent('stone',580)||recent('bust',520)||recent('fire',360)||recent('accent',275)||recent('row',760))return;
    const token=waiting={};
    const begin=()=>{
      if(waiting!==token||!on()||document.hidden||performance.now()-now>225||!details.audio)return;
      waiting=null;
      const [pool,pitch,gain=1]=v;
      const k=pick(pool);
      // Brief, rounded calls sit a little behind the nearest die sounds.
      const lift=moment==='OPP_BIG_BANK'?1.055:moment==='HEIST'||aside?1.09:.96;
      const voice=cut(k,(aside?.064:.076)*gain,lift*pitch*drift());
      if(!voice)return;
      talking=voice;last.speech=now;
      speech.set(owner,{at:now,n:(prev?.n||0)+1,aside:aside||prev?.aside});
    };
    if(details.audio)begin();
    else details.pending?.then(begin);
  }
  function win(kind=''){
    hush();
    last.ending=performance.now();
    // A close call leaves one breath after the payment. Use the same
    // familiar phrase for the exceptional hand, a little higher and sooner.
    const close=kind==='close',big=kind==='big';
    const busy=recent('bank',350)||recent('hot',650);
    foreground('flare',busy ? .302 : .36,big ? .99 : close ? .88 : .915,close ? .148 : .038);
  }
  function lose(){
    hush();
    last.ending=performance.now();
    if(outcomes.audio)foreground('out',.46,.98);
    else foreground('pearl',.18,.63);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  // Only controls with no bespoke action need the soft button cue.
  document.addEventListener('click',e=>{
    if(!e.target.closest?.('button,.hsBtn,.hsIcon,.go-btn,.menu-btn,.tab-btn,.sbtn,.gm-btn,#matchPause,#setSheet .row,[role=button]')||
       e.target.closest('.fcv,.die,.cft-play,.fk-face,.prize-fan,.fp-choice .fk-actions button:last-child,.disabled,:disabled,#btnRoll,#btnBank,#stEnchBuy,.fp-pin.wing,[aria-disabled=true]'))return;
    nav();
  });
  return {
    interrupt(){stop(true);},
    get _ctx(){return ctx;},get ready(){return !!(effects.audio||legacy.audio);},_get:get,_resume:resume,_sfxOn:on,sync,nav,roll,cup,land,cardFlip,cardFire,complete,accent,bank,bust,win,coins,
    intro(id){
      if(!on()||document.hidden)return;
      switch(id){
        case 'latch':cut('clasp',.094,.8,.32);break;
        case 'flick':cut('silver',.108,1.06);break;
        case 'palm':cut('coin',.072,.79,.175);break;
        case 'land':hit(pick(woods),.108,1.06*drift());break;
        case 'bounce':hit(pick(pads),.041,.93*drift());break;
      }
    },
    // Air as the banner opens, then the metal of the chalice as it seats.
    champion(){
      if(!allow('champion',2500))return;
      hit('wind',.15,.84);
      hit('charm',.24,.91,.18);
      hit('ding',.15,1.08,.4);
    },
    rescue,speak,hush,arm,arrival,fallback,playFrame,
    glass(again){touch(again?[0,'clasp',.082,1.03,.27]:[0,'crystal',.085,1.01,.62]);},
    mist(far){if(allow('mistDrop',235))touch([0,'wisp',.05,1.24,.423],1,!far);},
    transfer(id){
      const kind=({swap_die:'swap',steal_die:'stride',downgrade_die:'tarnish',
        steal_pct:'debt',steal_low_bank:'debt',halve_big_bank:'cut',halve_first_bank:'cut',
        periodic_drain:'debt',reduce_first_roll:'snuff',block_activations:'sealed',
        limit_activations:'sealed',flat_bonus:'ledger'})[id];
      if(kind)accent(kind);
    },
    strike(kind,far=false){if(sounds.strike[kind]&&allow('strike:'+kind,80))instant(sounds.strike[kind],far);},
    omen(gained,amount){
      if(!amount)return;
      if(gained)hit('deposit',.156,.76*drift());
      else accent('debt');
    },
    select,commitAt:select,commit(){hit('pearl',.16,.85*drift());},release(){last.select=performance.now();hit('pearl',.125,.64*drift(),0,.16);},
    coinToss(far){touch([0,'flick',.153,1.07],1,!far);},
    coinLand(won,far){
      last[won?'heads':'tails']=performance.now();
      touch([0,'coin',.131,won?1:.72],1,!far);
      if(won)touch([0,'ting',.144,.97,.405],1,!far);
    },
    coinScatter(n=4){coins();if(n>4&&!recent('ending',2100))hit('purse',.1,.91,.16);},
    deadAir(){hit('wind',.25,.61);},
    heartLose(){if(allow('heart',1300))outcomes.audio?foreground('heart',.255,.63):hit('pearl',.17,.58);},
    heartGain(){hit('sap',.33,.96);bell(.24,1.21,.084);},
    synergy(){hit('wind',.21,1.08);bell(.22,1.36,.075);},
    sand(){hit('slide',.25,.73);},lastCallFail(){hit('boom',.38,.76);hit('tock',.28,.68,.105);},
    hotDice(far=false,chain=1){
      if(!allow('hot',620))return;
      hush();endRow();
      const lift=Math.min(3,Math.max(0,chain-1))*.055;
      if(outcomes.audio)foreground('kindle',far ? .24 : .44,(far ? .91 : 1)+lift);
      else foreground('charm',.31,1.05+lift);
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
        hush();
        touch([0,'crystal',.104,.95],1,true,'fracture');
        touch([0,'ting',.116,.96],1,true,'fracture');
        touch([0,'ash',.063,.75],1,true,'fracture');
      }
      else if(allow('split',112)){
        const metal=['silver','brass','iron','lead','brutus_shield'].includes(material);
        const gem=['crystal','starstone','obsidian','jade','jade2','jade3','amber'].includes(material);
        touch([0,'smelt',.137,1.14]);
        if(metal)touch([0,'crest',.13,.86,.29]);
        else if(gem||material==='grogs_tooth')touch([0,'peal',.136,.95]);
        else touch([0,'chalk',.154,.82]);
      }
    }
  };
})();
