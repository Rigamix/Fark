// A single decoded mono reel. Times in milliseconds, including each natural tail.
// A short gap between slices keeps MP3 padding away from the next attack.
const SFX=(()=>{
  const clips={"cup": [0, 315], "dry": [387, 209], "oak": [668, 241], "tick": [980, 103], "tock": [1155, 197], "flick": [1424, 196], "latch": [1692, 259], "boom": [2023, 243], "spill": [2338, 882], "ding": [3292, 1170], "many": [4534, 1207], "pair": [5813, 548], "slap": [6433, 260], "press": [6765, 208], "gold": [7045, 318], "clink": [7436, 197], "crack": [7705, 898], "wind": [8675, 155], "fire": [8902, 1321]};
  const url='assets/Audio/tavern-foley.mp3';
  const playing=new Set(),last=Object.create(null);
  let ctx,bus,buffer,loading=false,retry=0,seed=12345;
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
        bus=ctx.createGain();bus.gain.value=on() ? .83:0;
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
    if(bus)bus.gain.value=on() ? .83:0;
  }
  function allow(key,ms){
    const t=performance.now();
    if(!on()||document.hidden||t-last[key]<ms)return false;
    last[key]=t;return true;
  }
  // The offline install includes the reel. If a first gesture arrives before
  // decoding, give it an immediate short damped wood contact instead of replaying it late.
  function fallback(v,rate,delay){
    const t=ctx.currentTime+delay;
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.type='triangle';o.frequency.setValueAtTime(530*rate,t);
    o.frequency.exponentialRampToValueAtTime(142*rate,t+.045);
    g.gain.setValueAtTime(v*.32,t);g.gain.exponentialRampToValueAtTime(.0001,t+.085);
    o.connect(g);g.connect(bus);track(o,g);o.start(t);o.stop(t+.09);
  }
  function track(o,g){
    playing.add(o);o.onended=()=>{playing.delete(o);o.disconnect();g.disconnect();};
  }
  function hit(key,v=.55,rate=1,delay=0,trim=Infinity){
    if(!on()||document.hidden||playing.size>=16||!clips[key])return;
    try{
      if(!get())return;
      if(!buffer){if(delay<.2)fallback(v,rate,delay);return;}
      const [at,length]=clips[key],dur=Math.min(trim,length/1000);
      const t=ctx.currentTime+delay,end=t+dur/rate;
      const o=ctx.createBufferSource(),g=ctx.createGain();
      o.buffer=buffer;o.playbackRate.value=rate;
      g.gain.setValueAtTime(v,t);g.gain.setValueAtTime(v,Math.max(t,end-.018));
      g.gain.linearRampToValueAtTime(0,end);o.connect(g);g.connect(bus);track(o,g);
      o.start(t,at/1000,dur);
    }catch(e){/* Audio is optional and can never break a turn. */}
  }
  function nav(){
    if(!allow('nav',72)||performance.now()-last.fire<100)return;
    hit('press',.48,1.07*drift());hit('tick',.23,1.25*drift(),.024);
  }
  function select(n=1){
    const p=(.91+Math.min(n,6)*.048)*drift();
    hit('tock',.64,p);hit('tick',.28,p*1.39,.034);
  }
  function coins(){if(allow('coins',85))hit('gold',.54,drift());}
  function bell(v=.23,p=1,t=0){hit('ding',v,p,t,.64);}
  function bank(){
    if(!allow('bank',205))return;
    hit('press',.57,.78);hit('gold',.68,.94,.052);hit('clink',.39,1.13,.185);
    if(G?.pPts>=G?.target*.8)bell(.19,1.1,.22);
  }
  function bust(){
    if(!allow('bust',320))return;
    hit('boom',.87,.78);hit('slap',.55,.69,.012);hit('spill',.55,.9,.081);
  }
  // The cup follows release. Each impact comes from the first contact of
  // one simulated die. A single late die gets a lone wooden tick, never six.
  function cup(n,far){
    const v=(far ? .78:1)*(.35+.058*n);
    hit(n>=4?'cup':n>1?'dry':'oak',v,(n>=4?1.29:1.09)*drift(),0,n===1 ? .105:.235);
    hit('wind',.31*drift(),far?1.15:.98,.012);
  }
  function land(i,n,far,table){
    const power=(far ? .79:1)*(table ? .85:1)/Math.sqrt(Math.max(1,n*.67)),p=drift();
    hit(['tock','tick','press'][i%3],.72*power,(.91+.045*(i%4))*p);
    if(!i){
      hit('slap',.38,p*.75);
      if(n>=4)hit('many',.55*power*Math.sqrt(n/3),1.29*p,0,.76);
      else if(n>1)hit('pair',.34,1.22*p,0,.39);
    }
    if(i<3||n<=3)hit(i%2?'tock':'tick',.36*power,1.14*p,.061+.021*i);
    if(!i)hit('tock',.2*power,1.15*p,.17+.032*p);
  }
  function roll(n=6,far=false){
    // Flat renderer fallback. The 3D path calls cup/land from the playback clock.
    if((window.D3X?.PHYS?.on&&!D3X.fail)||!n)return;
    cup(n,far);land(0,n,far,false);
  }
  function cardFire(id,far=false){
    const v=far ? .65:1;
    last.fire=performance.now();
    hit('flick',.48*v,1.1*drift());hit('slap',.83*v,.92*drift(),.054);
    hit('press',.43*v,.66,.063);
    const k=({double_or_nothing:'gold',ill_omen:'boom',tamper:'latch',sacrifice:'crack',
      encore:'ding',stargazer:'ding',transmute:'clink',honeytrap:'tock',preserve:'latch',powder_keg:'fire'})[id];
    if(k)hit(k,.27*v,k==='ding'?1.3:1,.105,.46);
  }
  function cardFlip(){if(allow('flip',85))hit('flick',.38,.88*drift());}
  function accent(kind,rank=0,volume=1){
    if(!allow('accent',60))return;
    const tones={glass:'crack',skull:'boom',snuff:'wind',rope:'latch',shield:'clink',brace:'press',coin:'gold',mercury:'clink',sprout:'tock',set:'tick',chime:'ding',thud:'slap',shimmer:'clink',bell:'ding',drum:'boom',scratch:'flick',mist:'wind',crack:'crack',polish:'gold',bloom:'ding',prism:'ding',sky:'ding',hook:'latch',stitch:'tick',fang:'tock',riposte:'clink'};
    const k=tones[kind]||'dry',r=Math.min(5,rank);
    hit(k,.31*volume/(1+r*.12),(.9+.078*r)*drift(),0,k==='ding' ? .46:.29);
  }
  const win=()=>{hit('latch',.53,.91);hit('gold',.71,.87,.1);bell(.29,1.1,.22);};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  // Only controls with no bespoke action need the common wooden button.
  document.addEventListener('click',e=>{
    if(!e.target.closest?.('button,.hsBtn,.hsIcon,.go-btn,.menu-btn,.tab-btn,.sbtn,.gm-btn,#matchPause,#setSheet .row,[role=button]')||
       e.target.closest('.fcv,.die,.disabled,:disabled,#btnRoll,#btnBank,[aria-disabled=true]'))return;
    nav();
  });
  return {
    get _ctx(){return ctx;},get ready(){return !!buffer;},_get:get,_sfxOn:on,sync,nav,roll,cup,land,cardFlip,cardFire,accent,bank,bust,win,coins,
    // Interoperability with older score and coin cues. Use actual metal for the two taps.
    _tone(f,type,v,a,d,t=0){hit(f>600?'clink':'tick',v*4,Math.min(1.42,.72+f/1350),t);},
    select,commitAt:select,commit(){hit('oak',.48,1.17*drift());},release(){hit('tick',.46,.85*drift());},
    posCard(){hit('flick',.33,1.24,.06);},
    coinLand(){hit('tock',.58,.83);hit('clink',.63,drift(),.016);},
    coinExplode(){hit('crack',.36,1.18);hit('gold',.52,1.28,.068);},
    coinScatter(n=4){coins();if(n>2)hit('gold',.36,.84,.12);if(n>5)hit('clink',.4,1.31,.255);},
    deadAir(){hit('wind',.29,.55);},
    heartLose(){hit('boom',.63,.8);hit('crack',.39,.74,.064);},
    heartGain(){hit('tock',.48,.79);bell(.27,1.21,.084);},
    synergy(){hit('wind',.32,1.08);bell(.23,1.36,.075);},
    shield(){hit('latch',.51,.95);bell(.3,.74,.042);},
    sand(){hit('spill',.31,.73);},lastCallFail(){hit('boom',.58,.84);hit('latch',.49,.73,.11);},
    hotDice(){hit('fire',.86,.96);hit('cup',.36,1.35,.09);},
    perfectStraight(){hit('dry',.5,1.1);bell(.27,1.34,.105);},angelChoir(){bell(.28,.91);},
    cardTrigger(){if(!(performance.now()-last.fire<170))cardFlip();},
    pop(){hit('tick',.46,1.43);},lose(){hit('boom',.56,.73);hit('spill',.37,.7,.105);},
    err(){if(allow('err',140))hit('latch',.46,.7);},
    combo(n){hit('dry',.36,.93+Math.min(6,n||3)*.08);},crit(){hit('press',.49,.76);bell(.22,1.19,.052);},
    split(glass){hit('crack',.64,glass?1.05:.82);}
  };
})();
