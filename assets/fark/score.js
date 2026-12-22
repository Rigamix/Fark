/* Fark scoring, independent of the renderer and storage. */
const FarkScore=(()=>{
'use strict';
const SCORING_BASE={
  single1:100,single5:50,
  triple1:1000,tripleMult:100, // triple of face f = f * tripleMult (except 1s = triple1)
  doubleMultiplier:2, // each die beyond triple doubles the base
  straight6:1500,straight5high:750, // 2-3-4-5-6
  straight5low:500, // 1-2-3-4-5
  millersTollTripleBonus:150,millersTollSingle1:75,
  copperPincherSingle1:200,copperPincherSingle5:100,scavengerBonus:300,
  triplesPenalty:50
};
function create({getDie,_archCountIn,_stillWaters,_matFam,gilded=()=>false}){
/* WILD_LEVEL - the first row of the mechanic table, and the smallest honest
   one. mechanic -> how many of a kind the wild can stand in for. Three
   if-arms that differed only by this number; nothing else about them varied,
   which is what makes it data rather than a refactor of behaviour.
   A mechanic absent from this table reads undefined, which is falsy, so the
   chain falls through exactly as an unmatched else-if did. */
var WILD_LEVEL={wild_triple:1,wild_quad:2,wild_straight:3};

function scoreRoll(vals,cards,locked,context,dieMats,dieEnchs){
  cards=cards||[];locked=locked||0;context=context||{};dieMats=dieMats||null;
  /* Multi-pass scoring flag — when set, ladder/ascending blocks run AFTER
     the triples loop instead of before. scoreSelection tries both
     orderings and picks the higher valid total. Lets the engine find
     [1,1,1,2,3,4] = triple-1 (1000) + ladder [2,3,4] (400) = 1400, which
     standard order misses (ladder eats one 1 then triple-1 can't fire). */
  const _triplesFirst=!!(context&&context._triplesFirst);
  const n=vals.length,used=new Array(n).fill(false);let pts=0;
  /* Set when a "consume-extras" pattern card fires (Bookends / Twin Fury /
     Sevens Gift / Lucky Seven / The Ladder / Ascending). scoreSelection
     uses this to relax its all-dice-must-be-used validity check so the
     player can commit selections with leftover non-scoring dice. The
     `used` array stays strictly accurate — NPCs read `used` directly to
     decide which dice to keep, so they're never forced to commit
     leftovers they should reroll. */
  let _bonusFiredFlag=false;
  /* Stage 1: record the patterns the scorer actually consumes. Consumers
     must not infer a second hand from raw faces (a Jade 6 can be a 2 here). */
  const patterns=[],resolvedFaces=vals.slice(),wildUsed=[];
  function recordPattern(type,indices,face){
    patterns.push({type:type,indices:indices.slice(),face:face==null?null:face,
      wildIndices:indices.filter(function(i){return wildUsed.indexOf(i)>=0;})});
  }
  const effects=[];/* track die effect activations for visual feedback */
  const copperPincher=cards.includes('copper_pincher'),millersToll=cards.includes('millers_toll'),scavenger=cards.includes('scavenger'),noSingles=cards.includes('_nosingles'),triplesPenalty=cards.includes('_triplepenalty'),bloodTithe=cards.includes('blood_tithe');
  /* Tavern Tales: graduated Collector boost — 2 cards = small bonus, 3+ = full */
  const _ttColCount=cards.includes('tavern_tales')?_archCountIn(cards,'collector'):0;
  const _tavernTales=_ttColCount>=3;
  const _tavernTalesPartial=_ttColCount===2;

  /* Helper: get die effect for index i */
  /* Still Waters (Aldric): a die of a hushed FAMILY forgets what it was made
     of. The engine used to read the family effect raw, so the badge
     suppressed only Silver's weighting and nothing else - Amber's triple
     bonus, Starstone's bank bonus and the rest all still fired.
     BY FAMILY, NOT BY BRAND, matching _famHushed - dieEnchs[i] is no longer
     read. Gating on the brand meant a plain Amber die kept its triple bonus
     while an enchanted one lost it, the same backwards rule the
     ENCHANT_BADGE_REWORK ruling closes for _dieEffect, _rollTable and Break.
     THE ARRAY IS STILL TESTED, AND THAT IS NOT LEFTOVER - it is the only
     signal this function has for WHOSE dice these are. dieEnchs reaches
     scoreRoll from scoreSelection alone, and scoreSelection is only ever
     called from the player's own selection paths; runOppTurn scores with the
     NPC's mats and no enchs array at all. Drop the test and a boss tell that
     binds the PLAYER only would start hushing the opponent's Jade and Amber
     dice, which is not a power this badge has. A sleeved or a sealed Still
     Waters does bind both sides and would want them hushed - that is a real
     gap, and closing it needs a side argument threaded through scoreRoll
     rather than a guess made from the shape of the arguments here. */
  const dieEff=i=>{
    if(!dieMats||!dieMats[i])return null;
    if(typeof _stillWaters==='function'&&_stillWaters()&&dieEnchs&&typeof _matFam==='function'&&_matFam(dieMats[i]))return null;
    const dt=getDie(dieMats[i]);return dt&&dt.effect?dt.effect:null;};

  /* ── Wild prep (Jade variants): 6s on wild_* dice become -1 (wild marker).
     Per-wild capability tracked in `wildLevel` so the scoring engine can
     gate which wilds can fill which patterns:
       1 = triples only       (legacy wild_triple — no current die uses this)
       2 = triples + quads    (jade L1 — wild_quad)
       3 = triples + quads + straights (jade L2 — wild_straight, plus legacy jade3) */
  const eVals=[...vals];
  const wildLevel={};/* index → level (1/2/3) */
  for(let i=0;i<n;i++){
    const eff=dieEff(i);
    if(!eff||vals[i]!==6)continue;
    /* _noWild: score this pass with the die as the face it SHOWS. A wild was
       substituted unconditionally, so a Jade 6 could only ever be spent as a
       wild and never as a 6 - four Jade 6s scored 600 where four Bone 6s
       score 1200, and a 1-2-3-4-5-6 straight could not complete because its
       6 had been replaced. scoreSelection now runs both ways and keeps the
       better, so the wild is an OPTION rather than a replacement. */
    if(context&&context._noWild){/* natural face: leave eVals[i] alone */}
    /* P464: three arms that differed only by a number, now one lookup.
       STILL AFTER the _noWild arm above - that arm deliberately does nothing so
       a natural face is left alone, and moving this ahead of it would wild a
       die that asked not to be. */
    else if(WILD_LEVEL[eff.mechanic]){eVals[i]=-1;wildLevel[i]=WILD_LEVEL[eff.mechanic];}
  }

  const cnt=f=>{let c=0;for(let i=0;i<n;i++)if(!used[i]&&eVals[i]===f)c++;return c};
  const cntWild=(minLvl)=>{let c=0;for(let i=0;i<n;i++)if(!used[i]&&eVals[i]===-1&&(wildLevel[i]||1)>=(minLvl||1))c++;return c;};
  const mark=(f,k)=>{let l=k,ids=[];for(let i=0;i<n&&l>0;i++)if(!used[i]&&eVals[i]===f){used[i]=true;ids.push(i);l--;}return ids;};
  /* markWild prefers higher-level wilds first (so a L3 jade gets used before
     L1 if both are available, leaving L1 for triples-only). */
  const markWild=(k,minLvl,face)=>{
    let l=k,ids=[];
    /* Iterate by descending wildLevel — highest-tier wilds consumed first */
    const order=[];for(let i=0;i<n;i++)if(!used[i]&&eVals[i]===-1&&(wildLevel[i]||1)>=(minLvl||1))order.push(i);
    order.sort((a,b)=>(wildLevel[b]||1)-(wildLevel[a]||1));
    for(const i of order){if(l<=0)break;used[i]=true;l--;ids.push(i);resolvedFaces[i]=face;if(vals[i]!==face)wildUsed.push(i);effects.push({idx:i,type:'wild_triple',face:vals[i]});}
    return ids;
  };
  /* hasSet/markSet are ONLY used by the straight scoring path. They count
     wilds as "anything" — but per L3-only design, only wild_straight wilds
     should be usable here. Filter by minLvl=3. */
  const hasSet=faces=>{
    const pool=[];for(let i=0;i<n;i++)if(!used[i])pool.push({v:eVals[i],lvl:eVals[i]===-1?(wildLevel[i]||1):0});
    let wilds=pool.filter(p=>p.v===-1&&p.lvl>=3).length;
    const nonWild=pool.filter(p=>p.v!==-1).map(p=>p.v);
    return faces.every(f=>{const j=nonWild.indexOf(f);if(j>=0){nonWild.splice(j,1);return true;}if(wilds>0){wilds--;return true;}return false;});
  };
  const markSet=faces=>{
    const todo=[...faces],before=used.slice();
    /* Two-pass: real dice first, wilds second. The original single-pass
       iterated by die INDEX — when a wild appeared before the real die that
       matched its slot, the wild ate that face off `todo` (todo.splice(0,1))
       and the real die later had nothing to match against, leaving it
       unused. E.g. [J3,2,3,4,5] for the [2,3,4,5,6] straight: J3 at idx 0
       consumed the "2" slot, real "2" at idx 1 had no match → -1 invalid.
       Pass 1 lets every real die claim its matching face first; pass 2
       lets wilds fill whatever's still missing. */
    /* Pass 1: real (non-wild) dice claim matching faces */
    for(let i=0;i<n&&todo.length;i++){
      if(used[i])continue;
      if(eVals[i]===-1)continue;
      const j=todo.indexOf(eVals[i]);
      if(j>=0){used[i]=true;todo.splice(j,1);}
    }
    /* Pass 2: L3 wilds fill remaining missing faces */
    for(let i=0;i<n&&todo.length;i++){
      if(used[i])continue;
      if(eVals[i]===-1&&(wildLevel[i]||1)>=3){
        used[i]=true;
        resolvedFaces[i]=todo[0];if(vals[i]!==todo[0])wildUsed.push(i);
        effects.push({idx:i,type:'wild_triple',face:vals[i]});
        todo.splice(0,1);
      }
    }
    recordPattern(faces.length>=5?'straight':'run',used.map(function(v,i){return v&&!before[i]?i:-1;}).filter(function(i){return i>=0;}));
  };

  /* ── Straights first (highest priority — worth more than scavenger) ── */
  let straightFound=false;
  /* Crow's Luck: each stored use downgrades the opponent's straight by one
     tier. A roll already downgraded THIS roll (crowsLuckFiredThisRoll) keeps
     its downgrade on RESCORES of the same roll (NPC-rescue / quick-hands /
     slippery rescoring paths reuse the same persistent ctx) WITHOUT burning a
     second charge — and without un-downgrading when remaining hit 0 between
     passes. */
  var _crowsCanFire=context.crowsLuck&&(context.crowsLuckFiredThisRoll||
    (context.crowsLuckRemaining===undefined?!context.crowsLuckUsed:context.crowsLuckRemaining>0));
  function _consumeCrows(){
    if(context.crowsLuckFiredThisRoll)return;/* same-roll rescore — no extra charge */
    if(context.crowsLuckRemaining===undefined)context.crowsLuckUsed=true;
    else context.crowsLuckRemaining=Math.max(0,context.crowsLuckRemaining-1);
    context.crowsLuckFiredThisRoll=true;
  }
  if(n>=6&&hasSet([1,2,3,4,5,6])){
    if(_crowsCanFire){_consumeCrows();pts+=SCORING_BASE.straight5high;markSet([2,3,4,5,6]);}
    else{
      var _straightBase=SCORING_BASE.straight6;
      /* Tavern Cheer: full straight +750 bonus */
      if(cards.includes('tavern_cheer')){_straightBase+=750;}
      if(_tavernTales)_straightBase=Math.floor(_straightBase*1.5);
      else if(_tavernTalesPartial)_straightBase=Math.floor(_straightBase*1.2);
      pts+=_straightBase;markSet([1,2,3,4,5,6]);used.fill(true);
    }
    straightFound=true;
  }
  if(!straightFound&&hasSet([2,3,4,5,6])){
    var _ttMult=_tavernTales?1.5:(_tavernTalesPartial?1.2:1);
    if(_crowsCanFire){_consumeCrows();pts+=Math.floor(SCORING_BASE.straight5low*_ttMult);markSet([2,3,4,5,6]);/* high→low value, still consumes the 5 dice */}
    else{pts+=Math.floor(SCORING_BASE.straight5high*_ttMult);markSet([2,3,4,5,6]);}
    straightFound=true;
  }
  if(!straightFound&&hasSet([1,2,3,4,5])){
    if(_crowsCanFire){_consumeCrows();/* low straight fully negated — dice not consumed so they bust or score singles */}
    else{pts+=Math.floor(SCORING_BASE.straight5low*(_tavernTales?1.5:(_tavernTalesPartial?1.2:1)));markSet([1,2,3,4,5]);straightFound=true;}
  }
  /* ── Classic Farkle 6-dice combos (BASE scoring, no card needed) ──
     Two Triplets (2500) and Three Pairs (1500). Checked right after
     straights, before the triples loop, on a full 6-die throw. Both
     consume all 6 dice (used.fill(true)) so nothing double-dips. These
     are mutually exclusive with straights by pattern, hence !straightFound.
     Raw-face counts (vals), not wild-aware — wild fills here are a rare
     edge the triples path still handles if these don't fire. */
  /* _triplesFired is declared HERE (not after the triples loop) so the base
     6-die combos below can record their triple faces. Once Two Triplets claims
     all dice via used.fill(true), the triples loop finds nothing, so without
     this the array stayed empty and every _triplesFired-based card (Heavy Set,
     Full House) silently did nothing on a two-triplets roll. */
  const _triplesFired=[];/* face values that produced a triple this roll (heavy_set/full_house/etc) */
  // A natural two-triple hand takes the combo path before ordinary kinds.
  function materialBonus(face,matching){
    let bonus=0,first=-1;
    if(dieMats)for(let i=0;i<n;i++){
      if(used[i]||!matching(i))continue;
      const e=dieEff(i);
      if(e&&e.mechanic==='triple_bonus'){bonus+=e.amount||100;if(first<0)first=i;}
    }
    if(bonus)effects.push({type:'triple_bonus',face,bonus,idx:first});
    return bonus;
  }
  var _comboFound=false;
  if(!straightFound&&n>=6){
    var _fc=[0,0,0,0,0,0,0];for(var _fci=0;_fci<n;_fci++){if(!used[_fci])_fc[vals[_fci]]++;}
    var _tripFaces=[],_pairFaces=[];
    for(var _ff=1;_ff<=6;_ff++){if(_fc[_ff]>=3)_tripFaces.push(_ff);if(_fc[_ff]===2)_pairFaces.push(_ff);}
    /* Two Triplets: two distinct faces each appearing 3+ (uses all 6). */
    if(_tripFaces.length>=2){
      var _ttBase=2500;
      for(const face of _tripFaces)_ttBase+=materialBonus(face,i=>vals[i]===face);
      if(_tavernTales)_ttBase=Math.floor(_ttBase*1.25);else if(_tavernTalesPartial)_ttBase=Math.floor(_ttBase*1.10);
      pts+=_ttBase;used.fill(true);_comboFound=true;
      /* Record both triple faces so _triplesFired-based cards (Heavy Set
         +100/triple, Full House) still see the two triples the combo just
         consumed. Full House stays correct — it needs a LEFTOVER pair, but
         used.fill(true) leaves none, so cnt() finds nothing and it won't fire. */
      _tripFaces.forEach(function(_tf){_triplesFired.push(_tf);recordPattern('kind',vals.map(function(v,i){return v===_tf?i:-1;}).filter(function(i){return i>=0;}),_tf);});
    }
    /* Three Pairs: exactly three distinct faces each a clean pair. A quad
       counts as 0 pairs here (it's handled by the triples/quad path), so
       three pairs needs three faces at count===2. */
    else if(_pairFaces.length===3){
      /* 1000, not 1500: it used to tie the full straight, which is the rarer
         and harder hand - a straight needs all six faces distinct, while three
         pairs falls out of a lot of rolls that were otherwise going nowhere. */
      var _3pBase=1000;
      if(_tavernTales)_3pBase=Math.floor(_3pBase*1.25);else if(_tavernTalesPartial)_3pBase=Math.floor(_3pBase*1.10);
      pts+=_3pBase;used.fill(true);_comboFound=true;recordPattern('threePairs',vals.map(function(v,i){return i;}));
    }
  }
  /* Helper: would firing this run strand a triple-completable face?
     Returns true if any face in the run has cnt>=3 AND that face is one
     that would be wasted as singles (i.e. NOT 1 or 5, which always score
     as singles). Used to skip ladder/ascending runs that would consume
     a die needed by an inevitable triple — e.g. [1,2,3,4,4,4] with the
     Ladder card: firing [1,2,3,4] eats one 4 and strands the [4,4] pair
     (-1 invalid). Skipping that run lets the triple-4 fire first, then
     the 3-long [1,2,3] ladder run still scores. */
  var _runConflictsWithTriple=function(run){
    var counts=[0,0,0,0,0,0,0];
    for(var _ci=0;_ci<n;_ci++)counts[vals[_ci]]=(counts[vals[_ci]]||0)+1;
    for(var _rj=0;_rj<run.length;_rj++){
      var _f=run[_rj];
      if(counts[_f]>=3&&(_f===2||_f===3||_f===4||_f===6))return true;
    }
    return false;
  };
  /* ── The Ladder + Ascending: standard position (BEFORE triples).
     Skipped when _triplesFirst is set — duplicate block runs after the
     triples loop in that case. */
  if(!_triplesFirst&&!straightFound&&cards.includes('the_ladder')){
    var _ladderRuns=[[1,2,3,4],[2,3,4,5],[3,4,5,6],[1,2,3],[2,3,4],[3,4,5],[4,5,6]];
    for(var _li=0;_li<_ladderRuns.length;_li++){
      var _run=_ladderRuns[_li];
      if(_runConflictsWithTriple(_run))continue;
      if(hasSet(_run)){
        pts+=(_run.length===4?800:400);
        markSet(_run);
        _bonusFiredFlag=true;
        break;/* one ladder run per roll */
      }
    }
  }
  if(!_triplesFirst&&!straightFound&&cards.includes('ascending')){
    var _ascRuns=[[1,2,3],[2,3,4],[3,4,5],[4,5,6]];
    for(var _ai=0;_ai<_ascRuns.length;_ai++){
      if(_runConflictsWithTriple(_ascRuns[_ai]))continue;
      if(hasSet(_ascRuns[_ai])){
        pts+=400;markSet(_ascRuns[_ai]);
        _bonusFiredFlag=true;
        break;
      }
    }
  }
  /* Seven's Gift moved AFTER triples — see comment near line 8700. The
     greedy pair-consumption used to break valid triple selections (e.g.
     [6,6,6,5,1] greedily ate 1+6 = 200 and stranded the [6,6] pair,
     returning -1 invalid; should score triple-6 + single 1 + single 5
     = 750). */
  /* Bookends and Twin Fury moved AFTER the triples loop — they used to
     greedily consume dice that were needed by triples (e.g. bookends on
     [6,1,6,6,5,6] ate idx 0 and 5, leaving the [6,6] pair stranded;
     twin_fury on [3,3,3,4,4,4] consumed 2 pairs and stranded both
     triples). */
  /* ── Scavenger (only if no straight consumed the 1+5) ── */
  let scavengerFired=false;
  if(!straightFound&&scavenger&&!context._scavengerBlocked){
    const ones=vals.filter(v=>v===1).length,fives=vals.filter(v=>v===5).length;
    if(ones===1&&fives===1){pts+=SCORING_BASE.scavengerBonus;mark(1,1);mark(5,1);scavengerFired=true;}
  }

  /* ── Triples (with wild support) ──
     Iteration order: 6, 4, 3, 2, 1, 5  (non-singleton-scoring faces first
     HIGH→LOW, then 1, then 5).
     Why this order:
       - HIGH→LOW prevents the original [6jade,5,5,6,6] bug where forward
         iteration gave triple-5 and stranded the two real 6s (-1 invalid).
       - But pure HIGH→LOW also broke [4,4,jade,5,5]: jade went to triple-5
         (500 pts) and stranded the 4s (-1 invalid), when it could have
         filled triple-4 (400) + two single 5s (100) = 500 valid. The 5s
         survive as singles (50 each) but 4s do not — they're wasted unless
         tripled. So faces that can NOT score as singles (2,3,4,6) MUST get
         first dibs on wilds; only after that do we consider 1 and 5 (which
         survive intact as singles).
       - Among non-singleton faces, HIGH→LOW (6,4,3,2) maximizes pts.
       - 1 comes before 5 so a triple-1 (1000) wins over a triple-5 (500)
         when both could complete.
     Jade L2+ wilds also extend the set — when realC>=3 and a level-2+ wild
     is unused, attach it to bump triple→quad (doubles base). */
  /* _triplesFired declared above the 6-die combo block (so Two Triplets can
     record into it). Do NOT redeclare here. */
  const _hasSixSerpents=cards.includes('six_serpents');
  for(const f of [6,4,3,2,1,5]){
    const realC=cnt(f);const wc=cntWild();const totalC=realC+wc;
    if(totalC>=3){
      let wildsNeeded=Math.max(0,3-realC);
      /* JADE L2+ extension: if we already have a real triple AND there are
         level-2+ wilds available, attach one (or more) to extend the set
         (4-of-a-kind doubles, 5-of-a-kind quadruples per setSize-3 loop). */
      if(realC>=3){
        let _extWc=cntWild(2);/* level-2+ wilds available */
        let _maxExt=Math.min(_extWc,6-realC);/* cap at all 6 dice */
        /* RESERVE a wild when an unfilled pair elsewhere completes a triple
           worth MORE than this extension. Extension gain = current base
           (f×100; 600 for face 6), vs triple-1 = 1000 / triple-5 = 500.
           [2,2,2,jade,1,1] used to extend to quad-2 (400) + two singles
           (600 total) instead of triple-2 + wild→triple-1 (1200). */
        var _extGain=f===1?SCORING_BASE.triple1:(f===6&&_hasSixSerpents?1000:f*SCORING_BASE.tripleMult);
        var _reserve=((f!==1&&cnt(1)===2&&SCORING_BASE.triple1>_extGain)||
                      (f!==5&&cnt(5)===2&&(5*SCORING_BASE.tripleMult)>_extGain))?1:0;
        wildsNeeded=Math.max(0,_maxExt-_reserve);
      }
      const setSize=realC+wildsNeeded;/* total dice consumed: all real + wilds needed */
      /* Six Serpents: triple 6s score 1000 instead of 600 */
      let base=f===1?SCORING_BASE.triple1:(f===6&&_hasSixSerpents?1000:f*SCORING_BASE.tripleMult);
      for(let x=0;x<setSize-3;x++)base*=SCORING_BASE.doubleMultiplier;
      /* TRIPLE THREAT (tin): triples of 2/3/4 double in score (200→400,
         300→600, 400→800). Gated on setSize===3 so it only buffs PURE
         triples — quads/quints already get the doubleMultiplier and
         stacking both would push 4-of-a-kind 3s to 1200, which feels
         disproportionate for a tin card. */
      if(cards.includes('triple_threat')&&setSize===3&&(f===2||f===3||f===4))base*=2;
      /* LUCKY FIVES (tin, id kept 'lucky_threes' for save compat): triple
         5s score 1000 (up from 500). Triple Threat skips 5s, so this is
         the way to make a 5-triple build pop. Pure triples only. */
      if(cards.includes('lucky_threes')&&setSize===3&&f===5)base=Math.max(base,1000);
      if(millersToll&&f>=2&&f<=4)base+=SCORING_BASE.millersTollTripleBonus;
      if(triplesPenalty&&f>=2)base=Math.max(0,base-SCORING_BASE.triplesPenalty);
      base+=materialBonus(f,i=>eVals[i]===f||eVals[i]===-1);
      if(_tavernTales)base=Math.floor(base*1.25);
      else if(_tavernTalesPartial)base=Math.floor(base*1.10);
      pts+=base;var _groupIds=mark(f,realC);
      if(wildsNeeded>0){
        /* If realC>=3 we're EXTENDING (quad+) — need level-2+ wilds.
           Otherwise we're FILLING (triple completion) — any wild works. */
        const _wildMin=(realC>=3)?2:1;
        _groupIds=_groupIds.concat(markWild(wildsNeeded,_wildMin,f));
      }
      recordPattern('kind',_groupIds,f);
      _triplesFired.push(f);
    }
  }
  /* FALSE TRIPLE (silver): a pair of any face 2/3/4/6 plus a single 1
     counts as a three-of-a-kind of that face. The 1 is consumed in the
     fake triple. Scans HIGH→LOW to maximize value. Fires once per roll.
     Skips face 1 (real triple-1 logic already handles it) and face 5
     (single 5 already scores reasonably; doubling it via fake-triple
     felt low-impact for the design point). */
  if(cards.includes('false_triple')&&cnt(1)>=1){
    for(var _ftF=6;_ftF>=2;_ftF--){
      if(_ftF===5)continue;
      if(cnt(_ftF)===2){
        var _ftBase=_ftF===6&&_hasSixSerpents?1000:_ftF*SCORING_BASE.tripleMult;
        if(cards.includes('triple_threat')&&(_ftF===2||_ftF===3||_ftF===4))_ftBase*=2;
        pts+=_ftBase;
        recordPattern('kind',mark(_ftF,2).concat(mark(1,1)),_ftF);
        _triplesFired.push(_ftF);/* TRIPLE HUNTER + twin_flames count this */
        _bonusFiredFlag=true;
        break;
      }
    }
  }
  /* HEAVY SET (tin): +100 for every three-of-a-kind scored this roll
     (counts fake triples too — _triplesFired includes False Triple). */
  if(cards.includes('heavy_set')&&_triplesFired.length>0){
    pts+=_triplesFired.length*100;
  }

  /* ── Ladder + Ascending: alternative position (AFTER triples).
     Only fires when _triplesFirst was set — scoreSelection runs scoreRoll
     a second time with this flag and picks the higher valid total. Catches
     [1,1,1,2,3,4]: standard order ladder eats one 1 → 1000; this order
     fires triple-1 first → ladder [2,3,4] → 1400. Same _runConflictsWith-
     Triple guard applies. */
  if(_triplesFirst&&!straightFound&&cards.includes('the_ladder')){
    var _ladderRunsB=[[1,2,3,4],[2,3,4,5],[3,4,5,6],[1,2,3],[2,3,4],[3,4,5],[4,5,6]];
    for(var _liB=0;_liB<_ladderRunsB.length;_liB++){
      var _runB=_ladderRunsB[_liB];
      if(_runConflictsWithTriple(_runB))continue;
      if(hasSet(_runB)){
        pts+=(_runB.length===4?800:400);
        markSet(_runB);
        _bonusFiredFlag=true;
        break;
      }
    }
  }
  if(_triplesFirst&&!straightFound&&cards.includes('ascending')){
    var _ascRunsB=[[1,2,3],[2,3,4],[3,4,5],[4,5,6]];
    for(var _aiB=0;_aiB<_ascRunsB.length;_aiB++){
      if(_runConflictsWithTriple(_ascRunsB[_aiB]))continue;
      if(hasSet(_ascRunsB[_aiB])){
        pts+=400;markSet(_ascRunsB[_aiB]);
        _bonusFiredFlag=true;
        break;
      }
    }
  }

  /* ── Bookends (silver): leftmost + rightmost die in the roll show the
     same value → +500 once. Works on raw vals (positional). Runs AFTER
     triples so a quad/quint of the same face (which triples already claim
     positionally) doesn't get its positional dice double-claimed.
     PLAYER selections must stamp context._bookendsEligible (computed from
     the actual ROW ends — see _bookendsEligible): scoreRoll only sees the
     selection array, so ANY selected matching pair used to land at
     vals[0]/vals[n-1] and farm +500 every roll. NPC full-roll calls leave
     the flag undefined (their vals ARE the row). */
  if(cards.includes('bookends')&&n>=2&&context._bookendsEligible!==false){
    var _vFirst=vals[0],_vLast=vals[n-1];
    if(_vFirst===_vLast){
      if(!used[0]&&!used[n-1]){
        pts+=500;used[0]=true;used[n-1]=true;
        _bonusFiredFlag=true;
      }
    }
  }
  /* ── Twin Fury (tin): two separate pairs in one roll → +600. Consumes
     four dice. Runs AFTER triples so it claims only leftover pairs and
     never strands a triple. */
  if(cards.includes('twin_fury')){
    var _tfPairFaces=[];
    for(var _tfF=1;_tfF<=6;_tfF++){
      if(cnt(_tfF)>=2)_tfPairFaces.push(_tfF);
      if(_tfPairFaces.length>=2)break;
    }
    if(_tfPairFaces.length>=2){
      pts+=600;
      mark(_tfPairFaces[0],2);
      mark(_tfPairFaces[1],2);
      _bonusFiredFlag=true;
    }
  }
  /* ── Seven's Gift (tin): pairs summing to 7 (1+6, 2+5, 3+4) → +200/pair.
     Runs AFTER triples so it can't strand a triple by greedily consuming
     one of its faces. Pairs only fire on dice that triples didn't claim. */
  if(cards.includes('sevens_gift')){
    var _sgPairs=[[1,6],[2,5],[3,4]];
    _sgPairs.forEach(function(pr){
      while(cnt(pr[0])>=1&&cnt(pr[1])>=1){
        pts+=200;mark(pr[0],1);mark(pr[1],1);_bonusFiredFlag=true;
      }
    });
  }
  /* ── Combo-opening cards (E2) — all resolve here in scoreRoll so the
     player and every NPC use them identically. They run AFTER triples
     and use cnt()/mark() so they only ever claim dice a triple didn't,
     never stranding a triple into an invalid commit. ── */
  /* FULL HOUSE (gold): a triple already fired this roll AND a separate
     pair remains → +500. Claims the leftover pair so it isn't double-
     counted by singles/other pair cards. */
  if(cards.includes('full_house')&&_triplesFired.length>=1){
    for(var _fhF=6;_fhF>=1;_fhF--){
      if(cnt(_fhF)>=2){pts+=500;mark(_fhF,2);_bonusFiredFlag=true;break;}
    }
  }
  /* EVEN ROW (silver): one 2 + one 4 + one 6 committed together → 400. */
  if(cards.includes('even_row')&&cnt(2)>=1&&cnt(4)>=1&&cnt(6)>=1){
    pts+=400;mark(2,1);mark(4,1);mark(6,1);_bonusFiredFlag=true;
  }
  /* ODD ROW (tin): one 1 + one 3 + one 5 committed together → 300.
     Runs before the singles loop so it claims the 1/3/5 itself. */
  if(cards.includes('odd_row')&&cnt(1)>=1&&cnt(3)>=1&&cnt(5)>=1){
    pts+=300;mark(1,1);mark(3,1);mark(5,1);_bonusFiredFlag=true;
  }
  /* BOXCARS (tin): a leftover pair of 6s → +300. After triples, any
     surviving 6s number at most 2, so this naturally fires on a pure
     pair and never eats into a triple-6/quad-6. */
  if(cards.includes('boxcars')&&cnt(6)>=2){
    pts+=300;mark(6,2);_bonusFiredFlag=true;
  }
  /* THE CLIMB (tin): one 3-consecutive run → +200. Runs AFTER triples
     (claims only leftover dice) so it never strands a triple. One run
     per roll. A budget Ascending (+400 silver). */
  if(cards.includes('the_climb')&&!straightFound){
    var _clRuns=[[1,2,3],[2,3,4],[3,4,5],[4,5,6]];
    for(var _cli=0;_cli<_clRuns.length;_cli++){
      var _clR=_clRuns[_cli];
      if(cnt(_clR[0])>=1&&cnt(_clR[1])>=1&&cnt(_clR[2])>=1){
        pts+=200;mark(_clR[0],1);mark(_clR[1],1);mark(_clR[2],1);_bonusFiredFlag=true;break;
      }
    }
  }
  /* THE TROUPE (tin): 4+ DIFFERENT values committed in this selection →
     +150. Reads raw vals (positional), doesn't consume dice — it's a
     property of the whole commit. Rewards the spread that builds toward
     straights. */
  if(cards.includes('the_troupe')){
    var _trU={};for(var _tri=0;_tri<n;_tri++)_trU[vals[_tri]]=1;
    if(Object.keys(_trU).length>=4){pts+=150;_bonusFiredFlag=true;}
  }

  /* ── Singles ── */
  const singleAwards=[];
  var _single1Count=0;
  for(let i=0;i<n;i++){
    if(used[i])continue;const v=eVals[i];
    if(v===1){_single1Count++;
      let single1=millersToll?SCORING_BASE.millersTollSingle1:(bloodTithe?150:(copperPincher?SCORING_BASE.copperPincherSingle1:SCORING_BASE.single1));
      /* Crystal single1_bonus */
      const e=dieEff(i);
      if(e&&e.mechanic==='single1_bonus'){single1+=(e.amount||50);effects.push({idx:i,type:'single1_bonus',bonus:e.amount||50});}
      if(!noSingles){pts+=single1;singleAwards.push({index:i,points:single1});}
      used[i]=true;
    }else if(v===5){
      let single5=copperPincher?SCORING_BASE.copperPincherSingle5:SCORING_BASE.single5;
      /* Crystal-like single5_bonus (future) */
      const e=dieEff(i);
      if(e&&e.mechanic==='single5_bonus'){single5+=(e.amount||25);effects.push({idx:i,type:'single5_bonus',bonus:e.amount||25});}
      if(!noSingles){pts+=single5;singleAwards.push({index:i,points:single5});}
      used[i]=true;
    }
    /* Wild dice (jade 6s) that weren't used in triples: they don't score as singles */
  }
  /* Twin Dice: pair of 1s scored as singles = 300 (bonus +100 over normal 200) */
  if(cards.includes('twin_dice')&&_single1Count>=2)pts+=300;
  /* Lucky Seven: non-scoring dice in the selection total exactly 7 → +400.
     Sets the bonus-fired flag so scoreSelection's validity check accepts
     a commit that includes the 7-summing extras (the dice aren't marked
     `used` here so NPCs reading the `used` array don't auto-keep them). */
  if(cards.includes('lucky_seven')){
    var _nonScoreSum=0;for(var _li=0;_li<n;_li++){if(!used[_li])_nonScoreSum+=vals[_li];}
    if(_nonScoreSum===7){
      pts+=800;_bonusFiredFlag=true;
    }
  }
  var counts={};resolvedFaces.forEach(function(f,i){if(used[i])counts[f]=(counts[f]||0)+1;});
  var uv=Object.keys(counts).map(Number).sort(function(a,b){return a-b;}),run=1,runLen=uv.length?1:0;
  for(var ri=1;ri<uv.length;ri++){run=uv[ri]===uv[ri-1]+1?run+1:1;runLen=Math.max(runLen,run);}
  var hand={faces:vals.slice(),resolvedFaces:resolvedFaces,patterns:patterns,counts:counts,runLen:runLen,
    wildIndices:wildUsed.slice(),usedIndices:used.map(function(v,i){return v?i:-1;}).filter(function(i){return i>=0;}),
    isTriple:patterns.some(function(p){return p.type==='kind'&&p.indices.length>=3;}),
    isStraight:patterns.some(function(p){return p.type==='straight';})};
  return{total:pts,singleAwards,used,context,effects,hand:hand,_triplesFired,_bonusFired:_bonusFiredFlag};
}
/* _scoreRollBest - scoreRoll, but a wild is an OPTION rather than a
   replacement. LAW 6: whatever the player can do, an NPC can do.

   scoreRoll substitutes a wild unconditionally, so a Jade 6 can only ever be
   spent as a wild and never as a 6. The player has never had that problem
   because every player keep goes through scoreSelection, which scores both
   ways and keeps the better. The rival calls scoreRoll directly and so was
   stuck with the substitution - measured, 23456 with a jade 6 scored 50 for
   the rival and 750 for the player off identical dice.

   Returns the WHOLE result of whichever pass scored higher, not just its
   total: `used` decides which dice the rival keeps, so it has to come from
   the pass that won. No validity gate here - scoreSelection needs one because
   a SELECTION must be entirely scoring dice, but a ROLL's `used` is partial by
   nature and that is the point of it. */
function _scoreRollBest(vals,cards,locked,context,dieMats,dieEnchs){
  var r=scoreRoll(vals,cards,locked,context,dieMats,dieEnchs);
  var _hasWild=false;
  try{
    (dieMats||[]).forEach(function(m){
      var dt=getDie(m);
      if(dt&&dt.effect&&/^wild_/.test(dt.effect.mechanic||''))_hasWild=true;
    });
  }catch(e){}
  if(!_hasWild)return r;/* control arm: with no wild this is scoreRoll exactly */
  var _ctxN=Object.assign({},context||{},{_noWild:true});
  var _rN=scoreRoll(vals,cards,locked,_ctxN,dieMats,dieEnchs);
  return (_rN&&_rN.total>r.total)?_rN:r;
}

/* Stage 1: retain the winning evaluation, not just its total. Every pass
   gets its own query context; only the chosen pass is handed back for commit.
   On equal scores prefer natural faces, so a 6 used as a 6 does not grow. */
function resolveSelection(selVals,cards,locked,context,dieMats,dieEnchs){
  cards=cards||[];var ctx=context||{},best=null;
  if(!selVals.length)return {total:0,valid:true,used:[],effects:[],context:Object.assign({},ctx),
    hand:{faces:[],resolvedFaces:[],patterns:[],counts:{},runLen:0,wildIndices:[],usedIndices:[],isTriple:false,isStraight:false}};
  function take(extra,preferTie){
    var r=scoreRoll(selVals,cards,locked,Object.assign({},ctx,extra||{}),dieMats,dieEnchs);
    var valid=!r.used.some(function(u){return !u;})||(r._bonusFired&&r.total>0);
    if(valid&&(!best||r.total>best.total||(preferTie&&r.total===best.total)))best=r;
  }
  take();
  var hasWild=(dieMats||[]).some(function(m){var d=getDie(m);return d&&d.effect&&/^wild_/.test(d.effect.mechanic||'');});
  if(hasWild)take({_noWild:true},true);
  if(cards.includes('the_ladder')||cards.includes('ascending'))take({_triplesFirst:true});
  if(!best){
    best={total:-1,valid:false,used:selVals.map(function(){return false;}),effects:[],context:ctx,
      hand:{faces:selVals.slice(),resolvedFaces:selVals.slice(),patterns:[],counts:{},runLen:0,wildIndices:[],usedIndices:[],isTriple:false,isStraight:false}};
  }else{
    best.valid=true;
    if(selVals.length&&gilded())best.total+=Math.floor(best.total*0.1);
  }
  return best;
}

return Object.freeze({scoreRoll, best:_scoreRollBest, resolveSelection});
}
// Only assign exact individual awards. A shared or modified amount gets one tag.
function awards(count,total,result){
  if(!count||!(total>0))return [];
  const all=Array.from({length:count},(_,i)=>i);
  const one=[{indices:all,points:total}];
  if(!result||!result.hand||result.hand.faces.length!==count||!result.singleAwards)return one;
  const singles=result.singleAwards.filter(a=>a.points>0);
  const group=all.filter(i=>!singles.some(a=>a.index===i));
  const rest=total-singles.reduce((sum,a)=>sum+a.points,0);
  if(rest<0||(!group.length&&rest)||(!rest&&group.length))return one;
  const tags=singles.map(a=>({indices:[a.index],points:a.points}));
  if(rest)tags.push({indices:group,points:rest});
  return tags;
}
return Object.freeze({create,base:Object.freeze(SCORING_BASE),awards});
})();
if(typeof module!=='undefined')module.exports=FarkScore;
