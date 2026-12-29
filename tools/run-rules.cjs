// Import only definitions from the shipped page. No DOM, player save or render loop.
// Fail if a named seam moves, rather than silently using yesterday's prices or AI.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.FARK_RULES_ROOT||path.join(__dirname,'..'));
const html=fs.readFileSync(path.join(root,'fark_proto.html'),'utf8').replace(/\r/g,'');
function block(name,end){
  const start=html.search(new RegExp('^(?:(?:const|let|var) '+name+'\\s*=|function '+name+'\\()','m'));
  if(start<0)throw Error('Missing '+name);
  const text=html.slice(start),suffix=end||(text.startsWith('function ')?(text.split('\n',1)[0].endsWith('}')?'\n':'\n}'):
    text.split('\n',1)[0].match(/=\s*\[\s*$/)?'\n];':text.split('\n',1)[0].match(/=\s*\{\s*$/)?'\n};':';');
  let stop=text.indexOf(suffix);
  if(stop<0)throw Error(name);
  const chunk=text.slice(0,stop+suffix.length);
  try{new Function(chunk)}catch(e){throw Error(name+' '+e.message+' '+chunk.slice(-90))}
  return chunk;
}
const names=(`TURN_CAP_PATRON TURN_CAP_BOSS NIGHT_BUYINS RUNGS TIERS DICE_STORE _boneDice _freshRun _initDiceStock
_shopRollNight _shopMark _shopSpecial _shopOfferMats _shopQuote _shopBuyDie _dicePrice _SEAL_POOL _rollSealTell _RETIRED_RULES _ruleActive LUCKY_NAMES generatePatron _generatePatronInner
NPC_CARDS NPC_CARDS_MAP getCard _archCountIn _useCap getNpcCard
DICE_TYPES DICE_MAP getDie dieRank PERSONAS _PERSONA_KEYS _BOSS_PERSONAS _npcPersona _npcPersonaKey FAMILIES FAM_CARDS _FAM_ALIAS famDef
famMaxTier famUpgradeLabel _isJadeMaterial FAM_RECIPE_REQUIREMENTS famRecipeStatus _bossKey _famInitOpp _famInit
NPC_FAM_READY famOwnedAll famOwnTier _patronTrick famOffer _MAT_FAMS _matFam famOwnedFams famApplyPick _famDeclineGold FARK_STARTERS NPC_MAX_GIVE
_npcDecide _npcChooseKeep _npcEvTable FAM_PLAYER_RETIRED _famDraftable PT_ART_POOL _habitChoice
_stillWaters _famHushed _dieEffect _starstonePay _rollTable _seedText _newRandomStream _randomFloat _hotReward
oppShouldBank NPC_CARD_CAP NPC_SYN_WEIGHTING generateOppCards TITLE_BANDS _NPC_NAMES _titleFor _nightSeats _ensureNight _checkNightFail _heartLossReset _bossLossReset`).split(/\s+/);
if(/^function _rivalIcon\(/m.test(html))names.push('_pCrowsForScore','_planKeep','_legalKeeps','_bornEnch');
if(/^function _nextCounter\(/m.test(html))names.push('_nextCounter');
if(/^function _shopStampPrice\(/m.test(html))names.push('_shopStampPrice');
if(/^function _shopRestock\(/m.test(html))names.push('_shopReserve','_shopRestock','famRuleText','famUseLabel','_rivalFamilyRule');
if(/^function _enchantOffer\(/m.test(html))names.push('_enchantOffer','_iconFaceRoll');
if(/^function _counterFace\(/m.test(html))names.push('_counterFace');
if(/^function _seatUpgrade\(/m.test(html))names.push('_seatUpgrade');
if(/^function _seatOffer\(/m.test(html))names.push('_seatOffer');
if(/^function _seatPrize\(/m.test(html))names.push('_seatPrize','_seatStake');
if(/^function _rematchCard\(/m.test(html))names.push('_rematchCard');
if(/^function _tradeFloor\(/m.test(html))names.push('_tradeFloor');
if(/^function _tradeAlternative\(/m.test(html))names.push('_tradeAlternative','_playsOnTap');
if(/^function _houseRule\(/m.test(html))names.push('_rareDeal','_offerRare','_recordMatch','BOSS_HANDS','_dealBossHands','_bossFor','_handLimit','_openingExtras','_bossPurse','HOUSE_RULES','_houseRule','_houseUnlocked','_houseTurns');
if(/^function _fitPatronHand\(/m.test(html))names.push('_fitPatronHand');
if(/^function _pocketCard\(/m.test(html))names.push('_pocketCard');
if(/^function _restoreCharges\(/m.test(html))names.push(...(`_restoreCharges _quickTarget _dealtEnchant _kindredActive _kindredEffects _seatRule
  _gbEnchantApply _enchDef _iconLive _iconRefused _isIcon _brandSpent _splitIcons _dieIsIcon _faceAltered _iconFaces _enchFaces _wardOwned
  _laneOf _lmMap _lmLive _lmOccupied _lmHit _lmDueList _lmSpend _lmArm _lmEnd _lmBustDisarm _tradeRestore _rivalIcon _spentPrint _iconFire`).split(/\s+/));
const ends={BOSS_FAM:'};',_TRAIT_FAM:'};',FAM_LIVE:'};',_RELIC_FAM:'};'};
if(names.includes('_iconFire'))Object.assign(ends,{ENCHANTS:'\n};',ENCH_ICONS:'\n};',_LM_OCCUPYING:'};'});
const activation=html.match(/^\['transmute'.*FAM_LIVE.*$/m)[0]+'\n'+html.match(/^FAM_LIVE\.\w+=1;.*$/gm).join('\n');
const modules=['Rules','Rescues','Turns','Score','Rolls','Bank','Regulars','Habits','Rivals'];
// Active rewards belong to the separate boss slot. Import only those live rows.
const trophies=html.split('\n').filter(line=>/^  \{id:/.test(line)&&line.includes("type:'active'")&&line.includes("npc:'")).join('\n');
const load=new Function(...modules.map(k=>'Fark'+k),'Math',[
 'let S,G; const CARDS_MAP={};function save(){}function _getS(){}function _enchInit(){}function famLog(){}',
 'const TROPHIES=['+trophies+'];TROPHIES.forEach(c=>CARDS_MAP[c.id]=c);function _updateTellHUD(){}',
 'function _tradeSnap(){} function _tradePaint(d,m,e){d.mat=m;d.ench=e}',
 'const window={},FarkMarks={capture(){}},FarkTable={record(){},die(d){return d}};',
 ...names.map(n=>block(n).replace('FarkRegulars.roster(S,PT_ART_POOL,n)','FarkRegulars.roster(S,PT_ART_POOL,n,Math.random)')),...Object.entries(ends).map(([n,end])=>block(n,end)),activation,
 'NPC_CARDS.forEach(c=>NPC_CARDS_MAP[c.id]=c);DICE_TYPES.forEach(d=>DICE_MAP[d.id]=d);',
 'const score=FarkScore.create({getDie,_archCountIn,_stillWaters,_matFam});',
 'let _npcEvCache=null,_npcEvKey=null;const scoreRoll=score.scoreRoll,resolveSelection=score.resolveSelection;',
 'return {TROPHIES,set(s,g){S=s;G=g},score,'+names.join(',')+',FAM_LIVE,FarkRescues,FarkTurns,FarkBank,FarkRolls,FarkRules,FarkRegulars,FarkHabits,FarkRivals,Math};'
].join('\n'));
module.exports=()=>load(...modules.map(k=>require(path.join(root,'assets/fark',k.toLowerCase()+'.js'))),Object.create(Math));
