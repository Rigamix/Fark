// One owner per turn. Delayed work expires on match replacement, handoff or end.
const FarkTurns=(()=>{
'use strict';
function create(current){
var _turnScopes=new WeakMap(),_turnOwners=new WeakMap();
function _activeTurn(state){return state&&_turnScopes.get(state);}
function _beginTurn(state,actor){
  if(!state||state._endMatchFired||!['p','o'].includes(actor))return null;
  var previous=_activeTurn(state);
  if(previous&&!previous.finished)return null;
  var scope={actor:actor,sequence:previous?previous.sequence+1:1,finished:false,handback:false};
  _turnScopes.set(state,scope);_turnOwners.set(scope,state);return scope;
}
function _turnCurrent(scope,allowFinished){
  const G=current();
  return !!(scope&&G&&!G._endMatchFired&&_turnOwners.get(scope)===G&&
    _activeTurn(G)===scope&&(allowFinished||!scope.finished));
}
function _finishTurn(scope){
  if(!_turnCurrent(scope,false))return false;
  scope.finished=true;return true;
}
function _turnCallback(scope,fn,allowFinished){
  var used=false;
  return function(){
    if(used||!_turnCurrent(scope,allowFinished))return;
    used=true;return fn.apply(this,arguments);
  };
}
function _turnLater(scope,fn,ms,allowFinished){
  return setTimeout(_turnCallback(scope,fn,allowFinished),ms);
}

// Each throw gets a new identity within its turn. Duplicate renderer
// notifications and late work for an older throw cannot advance the count.
function beginRoll(actor){
  if(!accepts(actor))return;
  const scope=_activeTurn(current());
  if(scope.settled||scope.closing)return;
  const roll={number:(scope.roll?.number||0)+1,claimed:false};
  scope.roll=roll;
  return roll;
}
function ownsRoll(roll){
  const scope=_activeTurn(current());
  return !!roll&&_turnCurrent(scope,false)&&scope.roll===roll&&!scope.settled&&!scope.closing;
}
function claimRoll(roll){
  if(!ownsRoll(roll)||roll.claimed)return false;
  roll.claimed=true;return true;
}
function accepts(actor){
  const scope=_activeTurn(current());
  return _turnCurrent(scope,false)&&scope.actor===actor;
}
function canAct(action){
  const g=current();
  if(!accepts('p')||g._rollLocked||g._breakArmed||g._palmAnimating||g._bankedToWin||g._pyrePickerOpen)return false;
  switch(action){
    case 'roll':return g.phase==='idle'||g.phase==='choosing'||(g.phase==='gamblers_eye'&&!!g._gamblersEyeActive);
    case 'bank':return g.phase==='idle'||g.phase==='choosing';
    case 'card':return g.phase==='idle'||g.phase==='choosing'||g.phase==='yielding';
    case 'die':return g.phase==='choosing';
    default:return false;
  }
}
return Object.freeze({beginRoll,ownsRoll,claimRoll,canAct,_beginTurn,_activeTurn,_turnCurrent,_finishTurn,_turnCallback,_turnLater,accepts});
}
/* Pure handoff decision. Apply its changes before scheduling presentation;
   no delayed callback re-decides the winner from mutable global scores. */
function _resolveHandback(state,cap){
  var changes={},message='',next='player',win=null,delay=800;
  if((state.pTurns||0)>=cap&&(state.oTurns||0)>=cap&&state.pPts<state.target&&state.oPts<state.target){
    if(state.pPts>state.oPts){
      changes._endReason='cap';message='higher';next='end';win=true;delay=900;
    }else if(state.pPts<state.oPts){
      if(!state._finalAnswerUsed){changes._finalAnswerUsed=true;message='lastWord';}
      else{changes._endReason='cap';message='tableTurns';next='end';win=false;delay=900;}
    }else{
      changes._otRounds=(state._otRounds||0)+1;
      if(changes._otRounds>3){changes._endReason='cap';message='decided';next='end';win=true;delay=900;}
      else message='overtime';
    }
    // Cap wins and the trailing player's answer precede a rival bonus turn.
    if(state.pPts!==state.oPts||next==='end')
      return Object.freeze({next:next,win:win,delay:delay,message:message,changes:Object.freeze(changes)});
  }
  if(state._oExtraTurn&&state.pPts<state.target&&state.oPts<state.target){
    changes._oExtraTurn=false;message='extra';next='opponent';delay=1100;
  }
  return Object.freeze({next:next,win:win,delay:delay,message:message,changes:Object.freeze(changes)});
}

// The player's internal counter advances before the rival starts. Read the
// active side's completed turns instead so both halves of round 8 show 8/8.
// A bank animation can refresh the HUD after its turn was marked finished.
function counter(g,scope){
  const rival=g.phase==='opp'||g._oppTurnActive;
  const cap=g.turnCap||0;
  const turn=rival?Math.max(1,(g.oTurns||0)+(scope?.actor==='o'&&scope.finished?0:1)):g.turnNum||1;
  if(!rival&&cap&&g._finalAnswerUsed&&g.pTurns>=cap&&g.oTurns>=cap)return 'FINAL TURN';
  if(cap&&turn>cap)return 'OVERTIME';
  return turn+(cap?'/'+cap:'');
}

// Save game data only. Never persist a live gesture, renderer, timer or DOM reference.
const fields=`_otRounds _finalAnswerUsed _pLastRolls _lastBankAmount _prevBankAmt _oPrevBankAmt _oTithe oppTurnCount
_lastCallDrop _npcDeferredStartBonuses _oTarPit _npcHexArmed _stakesRisingNext _ovDie
_featMaxBank _saidMoves _lastCallTurn _callCount _oExtraTurn _fExtraTurn _extraTurn _ghostDieNext _oLastBank _featHotDiceCount _famTarPit
_consecutiveBusts _oGritUses _arrearsPot _loBankCount _bdBanks _cbInterest _ciMult
_coinJarBanks _estateBanks _ledgerStack _wardBanks _oBakersCount _oCoinJarBanks
_oCorvusInterest _oFortuneCount _estateOppBanks _oLedgerTotal _oSafeBankStreak
_oSafeTurnStreak _oWardCount _hotHandChain _playerGrogsBumpArmed _playerQuickHandsArmed _playerRerollKeptArmed
_snakeOilActive _snakeOilUses _fenceActive
_gritUses _isUsed _thickSkinUsed _bankCount _beggarsBowlUsed _turncoatArmed _oBeggarsUsed
_oAbTypes _abTypes _oCompoundMult _playerWritArmed _silverTongueUsed _badRepUsed _bbHits
_bountyBustLastTurn _hotStreakReady _oHotStreakReady _oLoBankCount _oBbHits _oTurncoatArmed _oMartyrUsed _oIsUsed _oThickSkinUsed
_oStakesRisingNext _oGrudgeStack _grudgeStack _rsBankStreak _rsOppStreak _rsMultiplier _rsOppMultiplier
_firstStrikeOpen _bossFirstEnc _pTurnPts _oGhostDieNext _oEnchArr _againstPlayer _oSleight _pCuts _pStuck _pSnares _pMist
_pTurnBanked _pTurnBankedTurn _lastBankForDlg _bustSavedThisTurn _bankHeldNow _turnScoreBase _bankFlipReceipt`.split(/\s+/);
function copy(from,to){
  for(const k of fields)if(Object.prototype.hasOwnProperty.call(from,k)&&from[k]!==undefined)
    to[k]=JSON.parse(JSON.stringify(from[k]));
  return to;
}
const phases=['ready','player','opponent','yielding','won','lost'];
function snapshot(g,next){
  if(!phases.includes(next))throw Error('Unknown turn boundary');
  const b={version:1,next,state:copy(g,{})};
  if(['yielding','won','lost'].includes(next)){
    b.rolls=g.turnRollCount||0;b.reason=g._endReason||null;
  }
  if(next==='ready'){
    b.pot=g._turnBonusPot||0;
    b.penalty=Math.max(0,g.matchDice.length-g.numDice-(g._famPreserveAtTurnStart?1:0));
  }
  return b;
}
function restore(g,b){
  if(b?.version!==1||!phases.includes(b.next))return;
  copy(b.state||{},g);
  if(['yielding','won','lost'].includes(b.next)){
    g.turnRollCount=Number.isSafeInteger(b.rolls)&&b.rolls>=0?b.rolls:0;
    if(b.reason)g._endReason=b.reason;
  }
  if(b.next==='ready')g._readyTurn={pot:Number.isFinite(b.pot)?b.pot:0,penalty:Number.isInteger(b.penalty)?Math.max(0,b.penalty):0};
  return b.next;
}
return Object.freeze({create,snapshot,restore,counter,handback:_resolveHandback});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=FarkTurns;
