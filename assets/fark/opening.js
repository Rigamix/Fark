/* At the bar. Kept outside the eight numbered tables so old runs,
   boss deals and the price curve all start at exactly the same place. */
const FarkOpening=(()=>{
  'use strict';
  const needed=2, seats=3, plain=()=>Array(6).fill('bone');
  function start(state,pool,random=Math.random){
    const guests=Array.from(new Set(pool));
    if(guests.length<seats)throw Error('Three regulars needed at the bar');
    for(let i=0;i<seats;i++){
      const j=i+Math.floor(random()*(guests.length-i));
      [guests[i],guests[j]]=[guests[j],guests[i]];
    }
    Object.assign(state.run,{bar:{guests:guests.slice(0,seats),won:[]},
      dice:plain(),dieEnch:Array(6).fill(null),fcards:[]});
  }
  // Keep the same saved three guests on a retry. Choosing a different
  // opponent never rerolls the room and cannot award a second win.
  const games=[
    {target:500,turns:3,minBank:50},
    {target:750,turns:3,minBank:150},
    {target:1200,turns:4,minBank:300}
  ];
  function deal(bar,index){
    if(!bar||!Number.isInteger(index)||index< -1||index>=bar.guests.length)return null;
    const keeper=bar.won.length>=needed;
    const name=keeper?'Innkeeper':bar.guests[index];
    if(keeper?index!==-1:(!name||bar.won.includes(name)))return null;
    const rung={_bar:true,_barSeat:index,id:-1,key:keeper?'innkeeper':'patron',name,
      _art:keeper?null:name,persona:'ones',agg:keeper ? .35 : .23,
      diceStop:3,...games[bar.won.length],
      dice:plain(),fcards:[],_dealtCards:[],cardPool:[],buyIn:0,gold:0};
    return {rung,pCards:[],oCards:[],pStake:[],oStake:null,buyIn:0,
      effectiveWager:false,isBoss:keeper,isGauntlet:false};
  }
  function settle(state,g,win){
    const run=state.run,bar=run?.bar,r=g.rung;
    if(!bar||!r?._bar||deal(bar,r._barSeat)?.rung.name!==r.name)return false;
    delete state.pendingMatch;
    if(g._fled){delete bar.result;return true;}
    bar.result={win,name:r.name,player:g.pPts,other:g.oPts};
    if(!win)return true;
    if(r._barSeat===-1){
      // One save takes the player straight to the existing three-pair
      // deal. Continue resumes the offer until a choice has been made.
      delete run.bar;
      run._famFirstDraft=true;
      run._earnedDeal=true;
      state.learnedAtBar=true;
    }else bar.won.push(r.name);
    return true;
  }
  function play(index){
    if(_currentScreen!=='gauntlet'||!S.run?.bar||S.pendingMatch)return;
    const next=deal(S.run.bar,index);
    if(next)_queueMatchStart(next);
  }
  function finish(g,win){
    // A restored end boundary can be delivered twice by different timers.
    // Only the first may award a seat or play its result.
    const changed=settle(S,g,win);
    g._endRoute={bar:true};
    save();
    exitMatch();
    if(changed&&!g._fled)win?SFX.win():SFX.lose();
  }
  function line(g,cat){
    if(cat!=='MATCH_START'&&cat!=='REMATCH_START')return null;
    if(g.rung._barSeat===-1)return S.learnedAtBar?null:'A bust costs you this turn’s points.';
    if(S.learnedAtBar)return null;
    if(S.run.bar?.result&&!S.run.bar.result.win)return 'Bank early if you’re unsure.';
    return S.run.bar?.won.length?'Three alike? Take all three.':'Ones and fives score on their own.';
  }
  function chair(bar,art,i){
    const color=['green','blue','red'][i],won=bar.won.includes(art);
    const img=k=>PT_P+'optimized/'+k+'_'+color+'_opt.webp';
    const who='<img class="ly lwho" src="'+PT_CHAR+art+PT_CHAR_EXT+'" alt="">';
    const fit=_patronFrameStyle(art);
    return '<button type="button" class="ptcard bar-seat" data-guest="'+i+'" style="--rot:'+[-4,0,4][i]+'deg" '+
      (won?'disabled ':'')+'aria-label="'+(won?'Beat ':'Play ')+art+'">'+
      '<img class="ly" src="'+img('bg')+'" alt=""><img class="ly" src="'+img('frame_bg')+'" alt="">'+
      '<span class="portrait-window" style="'+fit+'">'+who+'</span>'+
      '<span class="lfront"><img class="lffg" src="'+img('frame_fg')+'" alt=""><span class="bar-name">'+art+'</span><span class="bar-price">Free</span></span>'+
      '<span class="portrait-crown" style="'+fit+'">'+who+'</span>'+
      (won?'<img class="bar-check" src="'+FK_ART.buttons+'optimized/buttons_circle_check_opt.webp" alt="">':'')+'</button>';
  }
  function room(host){
    const bar=S.run.bar, ready=bar.won.length>=needed, last=bar.result;
    const scene=document.createElement('section');
    scene.id='barRoom';
    if(ready)scene.className='keeper-ready';
    const icon=(id,label,asset)=>'<button class="bar-icon" id="'+id+'" aria-label="'+label+'"><img alt="" src="'+FK_ART.icons+'optimized/'+asset+'_opt.webp"></button>';
    const result=last?'<div class="bar-result'+(last.win?' won':'')+'" role="status">'+
      (last.win?'You won':last.name+' won')+'  ·  '+(last.win?last.player:last.other).toLocaleString('en-US')+' – '+(last.win?last.other:last.player).toLocaleString('en-US')+'</div>':'';
    scene.innerHTML='<img class="bar-scene" fetchpriority="high" src="assets/fark/inn/'+(ready?'challenge':'welcome')+'.webp" alt="">'+
      '<div class="bar-rail">'+icon('barHome','Main menu','ale')+'<span>At the bar</span>'+icon('barBook','How to play','book')+'</div>'+
      '<div class="bar-bottom">'+result+
      '<h1>'+(ready?'The Innkeeper':bar.won.length?'One more win':'Beat two regulars')+'</h1>'+
      '<p>'+(ready?'“Beat me and I’ll open the shop.”':last&&!last.win?'No charge. Try again.':'Pick someone to play.')+'</p>'+
      (ready?'<button type="button" id="barStart" data-guest="-1"><img src="'+FK_ART.buttons+'optimized/Button_thick_orange_opt.webp" alt=""><span>'+(last&&!last.win?'Play again':'Sit down')+'</span></button>':
        '<div class="bar-guests">'+bar.guests.map((art,i)=>chair(bar,art,i)).join('')+'</div>')+'</div>';
    scene.querySelector('#barHome').onclick=()=>{SFX.nav();showScreen('menu');};
    scene.querySelector('#barBook').onclick=_gbRules;
    for(const btn of scene.querySelectorAll('[data-guest]'))btn.onclick=()=>play(Number(btn.dataset.guest));
    host.replaceChildren(scene);
  }
  return Object.freeze({start,deal,settle,room,line,finish});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=FarkOpening;
