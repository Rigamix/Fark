// Small, dry 48 kHz one-shots from the ElevenLabs sessions. No loops.
// Times for the small-hours reel are in ms. Cue positions below are fractions
// of the actual painted stroke, after the deal, bank and speed adjustments.
const FarkTableSounds=(()=>{
  'use strict';
  const cuts={
    toad:[0,372],croak:[388,368],chuff:[772,365],chirp:[1153,274],
    wee:[1443,278],oink:[1737,298],grunt:[2051,241],ham:[2308,321],
    huff:[2645,213],hoo:[2874,257],hoot:[3147,259],wise:[3422,324],
    prrp:[3762,208],prrow:[3986,200],purr:[4202,377],bleat:[4595,328],
    meh:[4939,315],wool:[5270,213],brum:[5499,363],rumble:[5878,381],
    sniff:[6275,268],twitch:[6559,441],yip:[7016,325],whine:[7357,416],
    yipup:[7789,441],crok:[8246,342],rook:[8604,304],cor:[8924,321],
    cluck:[9261,349],hen:[9626,386],honk:[10028,233],tut:[10277,195],
    tongue:[10488,401],tick:[10905,140],giko:[11061,389],coo:[11466,223],
    dove:[11705,346],sss:[12067,317],ssu:[12400,329],stag:[12745,373],
    snort:[13134,324],thread:[13474,365],pull:[13855,256],dropHoney:[14127,134],
    sapSeal:[14277,187],peel:[14480,299],squelch:[14795,395],wisp:[15206,866],
    flame:[16088,282],smoke:[16386,446],wick:[16848,630],cinder:[17494,374],
    feather:[17884,358],wing:[18258,525],crest:[18799,544],coin:[19359,206],
    silver:[19581,209],paperSlide:[19806,227],ruffle:[20049,259],ivory:[20324,83],
    nick:[20423,94],chalk:[20533,87],ripple:[20636,309],bloom:[20961,365],
    glide:[21342,342],gleam:[21700,283],ash:[21999,1004],peal:[23019,438],
    vellum:[23473,162],smelt:[23651,227],bud:[23894,223],stamp:[24133,69],
    brush:[24218,208],flick:[24442,543],flipEdge:[25001,142],ting:[25159,695],
    lid:[25870,581],toast:[26467,283],mallet:[26766,246],clasp:[27028,388],
    tumble:[27432,252],crystal:[27700,905]
  };
  // If neither lossless decoder works, keep the material of the contact.
  // Animal voices have no equivalent on the original reel and stay silent.
  const fallback={
    thread:'suede',pull:'suede2',dropHoney:'sap',sapSeal:'sap',peel:'sap',squelch:'brew',
    wisp:'wind',flame:'fire',smoke:'wind',wick:'fire',cinder:'fire',feather:'leaf',wing:'wind',
    crest:'ding',coin:'clink',silver:'ping',paperSlide:'paper',ruffle:'slide',ivory:'one',nick:'body',
    chalk:'tock',ripple:'pearl',bloom:'sap',glide:'wind',gleam:'ding',ash:'dust',peal:'fracture',
    vellum:'slide',smelt:'boom',bud:'brew',stamp:'body',brush:'leaf',flick:'ping',flipEdge:'clink',ting:'ding',
    lid:'clink',toast:'body',mallet:'boom',clasp:'spark',tumble:'few',crystal:'fracture'
  };
  // Reactions only. A routine bank can prompt dialogue without making
  // a sound. The threshold follows the increasing targets of later tables.
  function bigReaction(moment,amount,target){
    if(moment==='BIG_BANK'||moment==='OPP_BIG_BANK')
      return amount>=Math.max(1000,Math.min(2000,(target||0)*.2));
    return moment==='PLAYER_SIX_KIND'||moment==='PLAYER_HOT_DICE'||moment==='PRIZE'||moment==='HEIST';
  }
  const voices={
    grog:['chuff chirp',.88],mabel:['oink grunt',.96],finnick:['yip whine',.84],
    corvus:['rook crok',.84],brutus:['rumble brum',.84],aldric:['stag snort',.91],
    whisper:['wee yip',.78],ambrose:['wise hoot',.81],
    corbin:['cor rook',1.06],dunstan:['wool bleat',.95,.78],eira:['hoo wise',1.1],
    fenn:['sss ssu',1.03,.64],ferrand:['giko whine',.73],krox:['rumble snort',.75],
    mudge:['croak toad',1.03],nebb:['tut cluck',.7,.78],nell:['twitch sniff',.95,.72],
    nix:['dropHoney ripple',.85,.78],odo:['chirp chuff',1.14],ollis:['hoot hoo',1.21],
    osgood:['brum stag',.87],peck:['giko tick',.82,.79],pell:['honk tut',.91,.86],
    poll:['tongue croak',.78],rask:['purr prrp',.75],regis:['cluck hen',.97,.79],
    remny:['meh wool',.83,.8],rilla:['bleat wool',1.15,.72],roan:['snort huff',.79],
    sil:['rumble whine',.88,.9],sparr:['coo dove',1.05],squib:['tick tongue',1.08,.8],
    tam:['ham huff',.89],thorne:['purr prrow',.93],tuck:['wee tick',1.04,.76],
    twill:['chirp wee',.89,.73],vess:['prrp prrow',1.04],innkeeper:['toad croak',.84]
  };
  for(const v of Object.values(voices))v[0]=v[0].split(' ');
  // [phase, material, gain, speed, optional length in source seconds].
  // A lead only sounds when a charge has actually been spent. It never
  // pretends that a die has landed. The result owns its own accent.
  const leads={
    transmute:[[0,'glide',.066,1.44,.22]],
    counterfeit:[[0,'paperSlide',.064,1.16]],
    dead_mans_wager:[[0,'pull',.062,.96]],
    preserve:[[0,'dropHoney',.06,1.3]],
    tar_pit:[[0,'bud',.071,.68,.16]],sleight:[[0,'paperSlide',.064,1.23]],
    ill_omen:[[0,'wisp',.072,.96,.55]],tamper:[[0,'ruffle',.06,.9]],
    newtons_cradle:[[0,'pull',.044,1.16,.14]],domino:[[0,'brush',.047,1.03,.14]],
    lucky_dip:[[0,'ruffle',.065,.89]],
    second_wind:[[0,'feather',.078,.91]],gamblers_eye:[[0,'paperSlide',.064,.94]],
  };
  const plays={
    steady_hand:[[.025,'glide',.075,1.62,.23],[.16,'chalk',.125,1.13]],
    transmute:[[0,'ivory',.19,.91],[.025,'ripple',.105,1.25]],
    counterfeit:[[.456,'stamp',.17,.88],[.48,'peel',.072,1.14]],
    magnet:[[.02,'gleam',.057,1.13],[.313,'crest',.128,1.21,.27]],
    lucky_dip:[[.422,'flipEdge',.088,1.08],[.50,'bloom',.126,1.14]],
    juggler:[[.027,'glide',.078,1.15],[.605,'ripple',.114,1.17]],
    powder_keg:[[.042,'smelt',.18,.83],[.107,'flame',.105,.78],[.23,'cinder',.058,.74,.25]],
    encore:[[.01,'glide',.078,1.18],[.21,'tumble',.084,1.25,.20]],
    sacrifice:[[.098,'cinder',.074,.72],[.68,'smelt',.122,1.53]],
    plant_sleight:[[.448,'vellum',.117,.94]],
    sleight:[[.045,'ruffle',.096,1.27],[.39,'nick',.105,1.12]],
    tar_pit:[[.446,'squelch',.14,.76]],
    dead_mans_wager:[], // The bonus die itself owns its one and only landing.
    fools_gold_f:[[.043,'silver',.089,.98],[.489,'flipEdge',.094,.81]],
    last_chance:[[.021,'pull',.094,1.23],[.175,'ripple',.087,.96]],
    short_fuse:[[.048,'wick',.059,1.07,.46],[.646,'mallet',.112,1.43,.19]],
    vanguard_f:[[.187,'stamp',.145,.92],[.195,'feather',.053,.82]],
    cultivate:[[.08,'brush',.068,.97],[.343,'bud',.099,1.27]],
    bloom:[[.105,'brush',.045,1.05],[.344,'bloom',.098,1.33]],
    slow_cook:[[.04,'cinder',.046,.84,.25],[.422,'bud',.093,.86]],
    honeytrap:[[.25,'feather',.048,.94],[.762,'dropHoney',.139,.95]],
    preserve:[[.445,'sapSeal',.134,.8]],
    stargazer:[[.021,'paperSlide',.063,.92],[.177,'ash',.068,1.26,.45]],
    ill_omen:[[.729,'ting',.106,.62,.32]],
    falling_star:[[.04,'ash',.086,1.35,.49],[.639,'ting',.135,1.06]],
    double_or_nothing:[[.006,'flipEdge',.083,1.17,.096],[.644,'ting',.087,1.02,.275]],
    tamper:[[.119,'ruffle',.116,.81],[.423,'vellum',.073,.92]],
    grogs_flask:[[.09,'squelch',.115,1.21],[.141,'bud',.062,.76]],
    frozen_die:[[.055,'crystal',.088,1.16,.61],[.26,'ting',.072,1.12,.35]],
    alchemists_chisel:[[.509,'nick',.157,.91],[.519,'peal',.107,1.23]],
    gamblers_eye:[[.072,'feather',.061,.91],[.321,'ripple',.078,1.37,.21]],
    loan:[[.15,'coin',.084,1.05],[.739,'ting',.122,.88,.35]],
    the_pyre:[[.073,'wick',.077,.91],[.253,'flame',.098,.89]],
    double_down:[[.12,'stamp',.114,.95],[.398,'stamp',.103,1.26]],
    divine_grace:[[.006,'wing',.085,.95],[.465,'ting',.111,1.14]],
    second_sunrise:[[.329,'smelt',.095,1.35],[.753,'bloom',.14,.95]],
    royal_ransom:[[.398,'coin',.11,.93],[.637,'flick',.13,.91]],
    royal_heist:[[.029,'wing',.084,.85],[.842,'vellum',.136,.84]]
  };
  // The flying seal is cut short on purpose. The die's physical fracture
  // handles the impact. Tithe only rings as the coin rolls edge-on.
  const inlays={
    coin:[[.124,'flipEdge',.062,1.11],[.59,'flick',.124,1.1,.335]],
    shield:[[.082,'thread',.043,1.21,.253],[.402,'crest',.156,.89,.36]],
    skull:[[.16,'chalk',.115,.72],[.26,'smoke',.047,.84,.26]],
    rope:[[.167,'thread',.092,1.02]],
    caught:[[.015,'pull',.087,.92],[.334,'stamp',.149,.74]],
    mist:[[.052,'wisp',.062,.93]],
    veiled:[[.046,'smoke',.042,.85]],
    snuff:[[.403,'lid',.091,1.18,.14],[.445,'smoke',.051,1.11]],
    swap:[[.25,'glide',.079,.96],[.761,'nick',.137,1.13]],
    mercury:[[.064,'wing',.064,1.01],[.559,'crystal',.072,1.32,.37]]
  };
  const reactions={
    riposte:[[.312,'clasp',.078,.87,.207],[.371,'crest',.106,1.21,.26]],
    brace:[[.337,'crest',.16,.78],[.357,'chalk',.092,.81]],
    parry:[[.317,'crest',.123,1.12],[.36,'glide',.056,1.45]],
    sew:[[.071,'thread',.069,1.1],[.687,'pull',.063,1.34]],
    net:[[.07,'pull',.082,.96],[.388,'stamp',.103,.75]],
    hide:[[.34,'smelt',.12,.82]],wind:[[.052,'wing',.086,.91],[.31,'wisp',.053,1.21]],
    plume:[[.084,'flame',.09,.81],[.3,'wing',.072,.94]],
    sap:[[.112,'sapSeal',.119,.91]],seed:[[.087,'brush',.086,1.07],[.28,'bud',.089,1.21]],
    flip:[[.124,'flipEdge',.11,1.15]],again:[[.1,'glide',.064,1.36]],
    anvil:[[.336,'mallet',.136,.86],[.389,'crest',.086,.77,.21]],
    pot:[[.34,'lid',.128,.8],[.48,'bud',.09,.87]],
    round:[[.29,'toast',.145,1.09],[.352,'squelch',.068,1.11]],
    rest:[[.035,'feather',.068,.81],[.307,'ting',.09,.86]],
    pluck:[[.207,'pull',.066,1.11],[.348,'silver',.092,.91]],
    hook:[[.272,'flipEdge',.078,.79],[.39,'coin',.087,.87]],
    eclipse:[[.251,'wisp',.056,1.12]] // Actual payment owns the coin.
  };
  const strike={
    nudge:[[0,'chalk',.14,1.1]],slip:[[0,'ruffle',.104,1.15]],
    flask:[[0,'squelch',.128,1.22]],bump:[[0,'smelt',.149,1.02],[0,'ivory',.09,.94]],
    recast:[[0,'wing',.074,1.09],[0,'nick',.116,.88]]
  };
  // Passive print without a separate tabletop stroke.
  const prints={
    retort:[[0,'glide',.045,1.42,.21]],reprisal:[[0,'pull',.053,1.2,.158]],
    pickpocket:[[0,'paperSlide',.052,1.22,.16]],
    double_stakes:[[0,'coin',.112,.88]],for_keeps:[[0,'nick',.118,.91]],
    high_table:[[0,'crest',.114,.86]],marked_table:[[0,'ash',.073,.77,.49]],
    the_tab:[[0,'ruffle',.097,.86]],hair_of_the_dog:[[0,'bud',.124,.81]],
    last_laugh:[[0,'gleam',.092,1.23]],second_wind:leads.second_wind
  };
  const answers={ward:'brace',warded:'parry',aegis:'brace',hold_the_line:'brace',
    safety_net:'net',thick_skin:'hide',mabels_stitch:'sew',loose_thread:'sew',
    the_last_stitch_npc:'sew',second_wind:'wind',iron_stomach:'pot',brutus_grit:'anvil',
    martyr:'plume',one_more_round:'round',sundays_rest:'rest',jade:'seed',amber:'sap',
    fools_gold_f:'flip',encore:'again',retort:'riposte',pickpocket:'pluck',reprisal:'hook',ill_omen:'eclipse'};
  function seal(id,o){
    if(o.loss){
      if(o.mode==='downgrade_best')return [[.301,'chalk',.149,.81],[.339,'peal',.102,.88]];
      if(o.replace)return [[.174,'glide',.075,.92],[.65,'ivory',.125,1.12]];
      return [[.182,'pull',.077,1.1],[.721,'nick',.099,o.pinch?1.15:.9]];
    }
    if(o.block)return [[.21,id==='the_sermon'?'paperSlide':'stamp',.102,.76],[.289,'crest',.089,.85,.18]];
    if(o.hidden)return [[.11,'wing',.082,.93]];
    if(o.guard)return [[.268,id==='family_crest'?'crest':'ting',.13,.93]];
    if(o.opening)return [[.117,'glide',.041,1.24,.21],[.68,({
      her_lucky_coin:'flick',worn_thimble:'crest',beginners_luck:'bloom',severance_npc:'vellum',
      campaign_veteran:'crest',fathers_die:'ivory',the_royal_purse:'coin',communion_wine:'bud'
    })[id]||'stamp',.119,.99]];
    if(o.cut){
      if(['steady_hands','the_verdict_npc','judgment_npc'].includes(id))return [[.391,'smelt',.166,1.11]];
      if(id==='interest_due')return [[.211,'flipEdge',.08,.85]];
      return [[.215,'ruffle',.086,.81]];
    }
    if(o.take)return [[.23,id==='iron_gate_npc'?'crest':id==='the_skim'?'pull':'stamp',.082,.85],[.76,'coin',.088,.9]];
    if(o.gain)return [[.39,({measure_twice:'nick',old_partners_badge:'crest',the_audit:'vellum',
      the_nightshift:'paperSlide'})[id]||'stamp',.107,1.09]];
    return [];
  }
  function scene(id,o={}){
    if(o.signature)return seal(id,o);
    switch(id){
      case 'domino':case 'newtons_cradle':{
        const i=Math.min(5,o.step||0),tile=id==='domino';
        // Six precise, progressively lighter contacts at the chain's own speed.
        return [[0,tile?(i%2?'chalk':'ivory'):(i%2?'ivory':'nick'),.166/(1+.145*i),
          (tile?.87:1.04)+i*.056]];
      }
      case 'dead_mans_wager':
        if(o.value===1)return [[0,'bloom',.098,1.06]];
        if(o.value===6)return [[0,'smelt',.113,.84]];
        break;
      case 'juggler':if(o.stay)return [[.11,'feather',.07,.83],[.572,'pull',.062,.89]];break;
      case 'cultivate':
        if(o.paired)return [[.31,'bud',.086,.89]];
        if(o.earned?.length)return [[.08,'brush',.056,1.1],[.303,'bloom',.105,1.15]];
        break;
      case 'honeytrap':if(o.land)return [[.395,'dropHoney',.138,1.13]];break;
      case 'preserve':if(o.release)return [[.127,'peel',.119,1.13]];break;
      case 'stargazer':if(o.land)return [[.132,'ting',.079,1.16,.298]];break;
      case 'double_or_nothing':if(o.burn)return [[.556,'cinder',.066,.79]];break;
      case 'loan':if(o.repay)return [[.093,'flipEdge',.077,.84],[.775,'stamp',.071,.84]];break;
      case 'last_chance':if(o.stay)return [[0,'ting',.077,1.17,.19]];break;
    }
    return plays[id]||[];
  }
  const strongest=list=>list?.reduce((p,v)=>!p||p[2]<v[2]?v:p,null);
  function strip(item){
    if(item.scene)return scene(item.id,item.scene.opts);
    if(item.reply)return reactions[item.kind];
    if(item.card)return prints[item.id]||plays[item.id];
    if(item.enchant||item.kind==='mercury')return inlays[item.sound];
    return null;
  }
  // Consume once, on the first painted frame crossing each beat. If two
  // frames coalesce, keep the more important sound rather than stacking.
  function advance(item,visible=true){
    if(item.beats===undefined){
      item.beats=strip(item)||null;
      item.cursor=0;
    }
    const list=item.beats;
    if(!list||item.cursor>=list.length)return;
    const t=item.still?1:item.reply?.launch?Math.min(1,item.t*1.38):item.t;
    let main;
    while(item.cursor<list.length&&list[item.cursor][0]<=t){
      const cue=list[item.cursor++];
      if(!main||main[2]<cue[2])main=cue;
    }
    if(visible)return main;
  }
  return {cuts,fallback,voices,bigReaction,leads,plays,inlays,reactions,answers,prints,strike,scene,strongest,advance};
})();
if(typeof module!=='undefined')module.exports=FarkTableSounds;
