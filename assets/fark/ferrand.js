/* An isolated one-hand table. A normal run never reads its save or receives rewards. */
const Ferrand=(()=>{
  'use strict';
  const active=new URLSearchParams(location.search).get('ferrand')==='1';
  const lead=2100,seed=3330710;
  function play(){
    if(S.pendingMatch){resumeMatch();return;}
    S.run={..._freshRun(),gold:0,dice:['bone','bone','bone','bone','bone','amber'],dieEnch:Array(6).fill(null),
      fcards:[{id:'transmute',tier:1}],finv:[],diceInv:[],_famFirstDraft:false};
    _ensureNight();
    const patron={
      "id": -1,
      "name": "FERRAND",
      "key": "patron",
      "icon": "",
      "tier": "THE DREG",
      "target": 2800,
      "gold": 0,
      "buyIn": 0,
      "boss": null,
      "bossDesc": null,
      "agg": 0.6563588918372989,
      "cardRarity": null,
      "wager": false,
      "wagerCount": 0,
      "wagerMode": "none",
      "minBank": 150,
      "diceStop": 3,
      "chaotic": false,
      "adaptive": false,
      "persona": "hoard",
      "dice": [
        "lucky",
        "bone",
        "bone",
        "bone",
        "bone",
        "bone"
      ],
      "cardPool": [],
      "cardCount": 0,
      "cardChance": 1,
      "lucky": {
        "name": "Grandfather"
      },
      "title": "Goodman",
      "gname": "Ferrand",
      "fcards": [
        {
          "id": "preserve",
          "tier": 1
        }
      ],
      "_art": "Ferrand",
      "_dealtCards": []
    };
    S.run.night.roster[0]=patron;
    S.run.night.handicapSeat=-1;
    save();launchSeat(0);
  }
  function invite(result){
    if(!result&&location.hash==='#rematch'){
      history.replaceState(null,'',location.pathname+location.search);
      play();return;
    }
    document.getElementById('ferrand-seat')?.remove();
    const prev=S.ferrandLast,again=!!prev,resume=!!S.pendingMatch;
    const line=result&&prev.tie?'A tie. House takes it.':resume?(S.pendingMatch.ferrandReply?'My throw. Don’t go counting your winnings.':'Still your throw. I kept your seat.'):
      !again?'One hand each. Beat me or hit 2,800 first.':
      prev.fled?'Off so soon?':
      prev.bust?'You lost '+Number(prev.bust).toLocaleString()+' on that throw. Sit.':
      prev.won?(prev.hot?'You had the nerve. I’ll give you that.':prev.trick?'Next time, I’m watching your hands.':'A tidy bank. Another?'):
      prev.trick?'Even that little trick didn’t save you.':'My round. Same stakes?';
    const box=document.createElement('div');box.id='ferrand-seat';box.role='dialog';box.setAttribute('aria-label','Ferrand’s wager');
    box.innerHTML='<section><div class="ptcard fk-portrait" style="--rot:-4deg"><img class="ly" src="Art/Assets/Frames/Patrons/optimized/bg_green_opt.webp" alt=""><img class="ly" src="Art/Assets/Frames/Patrons/optimized/frame_bg_green_opt.webp" alt=""><div class="portrait-window" style="'+_patronFrameStyle('Ferrand')+'"><img class="ly lwho" src="Art/Assets/Frames/Patrons/Characters/optimized/Ferrand_opt.webp" alt=""></div><div class="lfront"><img class="lffg" src="Art/Assets/Frames/Patrons/optimized/frame_fg_green_opt.webp" alt=""><span class="fk-name">Ferrand</span><span class="fk-price">0</span><img class="cseal" src="Art/Assets/traits/optimized/greedy_opt.webp" alt=""></div></div><h1>'+
      (result?(prev.fled?'Seat left empty':prev.won?'You win':'Ferrand wins'):'One last hand')+'</h1>'+
      '<strong>'+(result?'You  '+Number(prev.you).toLocaleString()+' &nbsp; · &nbsp; Ferrand  '+Number(prev.him).toLocaleString():'Ferrand starts on 2,100')+'</strong>'+
      '<p>“'+line+'”</p>'+
      (!result&&again&&!resume?'<small>One hand each. Beat me or hit 2,800 first.</small>':'')+
      '<button>'+(resume?'Resume hand':again?'Deal again':'Sit down')+'</button><a href="fark_proto.html">Back to Fark</a></section>';
    document.body.appendChild(box);
    box.querySelector('button').onclick=()=>{
      box.remove();
      if(result){location.hash='rematch';location.reload();return;}
      play();
    };
  }
  function finish(won,fled=false){
    window.DLG?.hide();
    const rows=FarkTable.snapshot(G).rows;
    S.ferrandLast={won,fled,tie:!fled&&G.pPts===G.oPts,you:G.pPts,him:G.oPts,hot:rows.some(e=>e.kind==='hot'),
      trick:rows.some(e=>e.kind==='transmute'&&e.data.from!==e.data.die.val),
      bust:rows.find(e=>e.kind==='bust')?.data.atRisk||0};
    delete S.pendingMatch;save();
    if(!fled){if(won)SFX.win();else SFX.lose();}
    invite(true);
  }
  function react(game,event){
    if(event.kind==='throw'&&event.roll===1){
      const hand=game.pool.slice();
      _afterRowSettle('#playerDiceRow',150,()=>{
        if(game!==G||game.phase!=='choosing'||game.turnRollCount!==1||game._transArmed||!game.pF[0]?.charges)return;
        if(hand.some(d=>d.val===5))window.DLG?.show(S.ferrandLast?.trick?'That green card again?':'One card. One face. Choose wisely.');
      });
    }
  }
  return Object.freeze({active,seed,lead,invite,finish,react});
})();
