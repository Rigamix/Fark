/* At the bar. Kept outside the eight numbered tables so old runs,
   boss deals and the price curve all start at exactly the same place. */
const FarkOpening=(()=>{
  'use strict';
  const locals=typeof module!=='undefined'&&module.exports?require('./regulars.js'):FarkRegulars;
  const needed=2, seats=3, plain=()=>Array(6).fill('bone');
  function start(state,pool,random=Math.random){
    // This is a new run, never a reload or a retry. Prefer a whole new trio.
    const all=Array.from(new Set(pool)),last=new Set(Array.isArray(state.lastBarGuests)?state.lastBarGuests:[]);
    const fresh=all.filter(a=>!last.has(a)), guests=fresh.length>=seats?fresh:all;
    if(guests.length<seats)throw Error('Three regulars needed at the bar');
    for(let i=0;i<seats;i++){
      const j=i+Math.floor(random()*(guests.length-i));
      [guests[i],guests[j]]=[guests[j],guests[i]];
    }
    const trio=guests.slice(0,seats);
    state.lastBarGuests=trio.slice();
    const bar={guests:trio,won:[]};
    // Only returning players meet the regulars’ usual appetites for risk.
    // Keep the teaching games and the shopkeeper herself unchanged.
    if(state.learnedAtBar)bar.styles=trio.map(a=>locals.persona(state,a)||'ones');
    Object.assign(state.run,{bar,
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
    if(!keeper&&bar.styles){
      rung.persona=bar.styles[index]||'ones';
      if(rung.persona==='hoard')rung.minBank=50;
      if(rung.persona==='aggro')rung.minBank=200+50*bar.won.length;
    }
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
      state.lastBarGuests=bar.guests.slice();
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
  // One tell on meeting them again. No new visit, quest or dialogue history.
  const welcome={
    Corbin:'Let’s see if my sums hold up.',
    Dunstan:'One more while the iron’s hot.',
    Eira:'A quick game before I seal this letter?',
    Golgoth:'A gloved hand guards a tiny pile of coins.',
    Krox:'Tough hide. I can risk a bust.',
    Mudge:'I bank early. Tide won’t wait.',
    Nebb:'Still no post. Time for another throw.',
    Nell:'Watch my eyes this time.',
    Nix:'I like to see how far I can push it.',
    Osgood:'Small wins suit me fine.',
    Pell:'Straight as an arrow, these dice.',
    Poll:'Even a little goes in the hat.',
    Rask:'Let’s give these bones a good run.',
    Regis:'Hear ye! Even fifty will do!',
    Remny:'I bank it before I lose it.',
    Rilla:'Picked these dice myself.',
    Roan:'A full cup and a big bank, eh?',
    Sil:'Steady pulse. Good sign.',
    Sparr:'I can squeeze in one more throw.',
    Squib:'Bank early? That was a bluff.',
    Thorne:'Wait for a clean shot.',
    Tuck:'Quick game. Pies in the oven.',
    Twill:'A few points here, a few there.',
    Vess:'I’ll take the little scraps.',
    Odo:'I’m holding out for a big one.',
    Ollis:'Every little bit buys that shield.',
    Peck:'I see a five in your future.',
    Ferrand:'Fortune favours the bold!',
    Fenn:'Shall we see how these roll?',
    Tam:'I’ll bank before my pie gets cold.'
  };
  function line(g,cat,state=S){
    if(cat!=='MATCH_START'&&cat!=='REMATCH_START')return null;
    const bar=state.run.bar, last=bar?.result;
    if(state.learnedAtBar){
      if(last?.name===g.rung.name)return null;
      return g.rung._barSeat===-1?'Let’s see if you’ve still got it.':welcome[g.rung.name]||null;
    }
    if(g.rung._barSeat===-1)return 'A bust costs you this turn’s points.';
    if(last&&!last.win)return 'Bank early if you’re unsure.';
    return bar?.won.length?'Three alike? Take all three.':'Ones and fives score on their own.';
  }
  // A single 1 or 5 may be a legal keep halfway through a better combination.
  // Keep the same visible goal until finished, without assuming tap order.
  function combination(pool,selected,scores){
    if(selected.length>=pool.length)return '';
    if(pool.length===6&&scores(pool))
      return selected.length?'All six dice score together':'Tap all six dice to score';
    for(const n of [1,2]){
      const straight=Array.from({length:5},(_,i)=>selected.find(d=>d.val===n+i)||pool.find(d=>d.val===n+i));
      if(straight.every(Boolean)&&selected.length<5&&selected.every(d=>straight.includes(d))&&scores(straight))
        return selected.length?n+' through '+(n+4)+' make a straight':'Tap '+n+' through '+(n+4)+' for a straight';
    }
    for(const n of new Set(pool.map(d=>d.val))){
      const group=pool.filter(d=>d.val===n);
      if(group.length>=3&&selected.length<group.length&&selected.every(d=>group.includes(d))&&scores(group))
        return selected.length?['','','','Three','Four','Five','Six'][group.length]+' '+n+'s score together':'Tap all the '+n+'s to score';
    }
    return '';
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
      '<p>'+(ready?'“Beat me and I’ll open the shop.”':last&&!last.win?'No charge. Try again.':'Then face the innkeeper.')+'</p>'+
      (ready?'<button type="button" id="barStart" data-guest="-1"><img src="'+FK_ART.buttons+'optimized/Button_thick_orange_opt.webp" alt=""><span>'+(last&&!last.win?'Play again':'Sit down')+'</span></button>':
        '<div class="bar-guests">'+bar.guests.map((art,i)=>chair(bar,art,i)).join('')+'</div>')+'</div>';
    scene.querySelector('#barHome').onclick=()=>{SFX.nav();showScreen('menu');};
    scene.querySelector('#barBook').onclick=_gbRules;
    for(const btn of scene.querySelectorAll('[data-guest]'))btn.onclick=()=>play(Number(btn.dataset.guest));
    host.replaceChildren(scene);
  }
  return Object.freeze({start,deal,settle,room,line,finish,combination});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=FarkOpening;
