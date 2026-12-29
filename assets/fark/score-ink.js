// Score ink follows the effect that earned the points. No score state here.
const FarkScoreInk=(()=>{
  const inks={
    ember:['#ffbb66','#973313','#fff4ad'],stone:['#e6c2ff','#50305d','#fff2ff'],
    leaf:['#c7ee8a','#31431a','#f5ffb9'],sky:['#aee9ff','#213455','#ecfcff'],
    gold:['#ffd787','#673313','#fff4b4'],loss:['#ff9873','#691f11','#ffd595'],
    silver:['#d9e2ee','#353144','#fff8dc']
  };
  const tones={glass:'stone',sacrifice:'stone',skull:'stone',shatter:'stone',
    luck:'leaf',trellis:'leaf',change:'leaf',bloom:'leaf',sprout:'leaf',prism:'sky',sky:'sky',meteor:'sky',scroll:'sky',ward:'sky',
    shield:'sky',eclipse:'stone',mist:'silver',mercury:'silver',polish:'silver',
    honey:'gold',steam:'ember',fuse:'ember',blast:'ember',hot:'ember',hot_hand:'ember',iron_crown:'ember',
    debt:'loss',riposte:'loss',bust:'loss',brass:'loss',fog:'silver'};
  function tone(key){
    const source=FarkMarks.materials[key]||FarkMarks.cards[key]||FarkMarks.brands[key];
    return tones[key]||tones[source]||(inks[key]?key:'gold');
  }
  function accent(el,key,amount=0,hold=false){
    if(!el)return;
    const name=amount<0?'loss':tone(key),[paper,shadow,lit]=inks[name];
    const moving=!_quietMotion(),strong=Math.min(1,Math.abs(amount)/1000);
    el._inkStop?.();
    const prev=[el.style.color,el.style.textShadow,el.style.scale,el.style.rotate];
    const edge='0 1.6px 0 '+shadow+',0 2px 3px #231209';
    el.dataset.ink=name;
    el.style.color=paper;el.style.textShadow=edge;
    const ms=moving?920:520;
    if(typeof window!=='undefined')window.DLG?.action?.(ms);
    el._inkStop=_cues.play({duration:ms,valid:()=>el.isConnected,
      paint(t){
        if(!moving)return;
        const u=t/ms,k=Math.sin(Math.PI*Math.min(1,u*2.5)),rebound=Math.sin(Math.PI*Math.min(1,u*1.45));
        const v=name==='stone'?Math.sin(18*u)*Math.exp(-5*u):Math.sin(u*8)*(1-u)**3;
        const size=1+k*(.106+.13*strong)+v*.066;
        el.style.scale=size.toFixed(3);
        el.style.rotate=(v*(name==='stone'?6:2)).toFixed(2)+'deg';
        el.style.color=u<.2?lit:paper;
        el.style.textShadow=edge+',0 0 '+(2+rebound*6).toFixed(2)+'px '+shadow;
      },
      cleanup(){
        if(!hold){el.style.color=prev[0];el.style.textShadow=prev[1];delete el.dataset.ink;}
        el.style.scale=prev[2];el.style.rotate=prev[3];el._inkStop=null;
      }});
  }
  function tally(actor,key,value){
    const id=actor==='o'?'oppTotal':'keptTotal';
    const target=document.getElementById(id);
    if(target?.textContent)accent(target,key,value);
  }
  function commit(ev,effects){
    const last=ev._bsEffects?.filter(e=>e.amount).at(-1);
    const mark=last?.source||[...effects.values()].at(-1);
    if(mark)tally(ev.actor,mark,last?.amount||ev.resolved?.pts||0);
  }
  function loss(host,points){
    if(!(points>0))return;
    const node=document.createElement('div');
    node.className='bust-loss';node.textContent='−'+points.toLocaleString();
    host.appendChild(node);accent(node,'loss',-points,true);
    _cues.play({duration:1170,valid:()=>host.classList.contains('flash'),
      paint(t){node.style.opacity=Math.min(1,t/150,(1170-t)/200);},cleanup:()=>node.remove()});
  }
  // A sweep can replace all six dice. Read the printed receipt, including
  // wild groups, even when the roll that made it is no longer on screen.
  function handMoment(keeps=[]){
    let line='',best=0;
    for(const keep of keeps){
      const groups=keep.memory?.groups||keep.groups||[];
      let triples=0;
      for(const group of groups){
        const n=group.lanes?.length||0;
        if(group.kind==='kind'&&n===6)return 'SIX OF A KIND';
        if(group.kind==='kind'&&n===5){line='FIVE OF A KIND';best=5;}
        if(group.kind==='kind'&&n===3)triples++;
        if(group.kind==='straight'&&n===6&&best<3){line='STRAIGHT';best=3;}
        if(group.kind==='kind'&&n>=3&&best<1){line='TRIPLE';best=1;}
      }
      if(triples===2&&best<4){line='TWO TRIPLES';best=4;}
    }
    return line;
  }
  function reaction(amount,hand,saved){
    if(!(amount>0))return '';
    if(!saved&&hand==='SIX OF A KIND')return 'PLAYER_SIX_KIND';
    if(amount>=800)return 'BIG_BANK';
    if(!saved&&hand==='STRAIGHT')return 'PLAYER_STRAIGHT';
    if(!saved&&hand==='TRIPLE')return 'PLAYER_TRIPLE';
    return amount<=200?'EARLY_BANK':'';
  }
  // Never call a projected hand or a held/refused payment a record.
  // Preserve the receipt when a modifier needs to explain a different amount.
  function milestone(r,before,after){
    if(r.status!=='banked'||r.note||r.flips?.length||r.net!==r.total||r.net<=0)return '';
    const answer=after._finalAnswerUsed&&after.turnCap>0&&after.pTurns>=after.turnCap&&after.oTurns>=after.turnCap;
    const won=after.pPts>=after.target||answer&&!after._fExtraTurn&&!after._extraTurn&&after.pPts>after.oPts;
    if(before.deficit>0&&after.pPts>after.oPts&&won&&!(after._sacPot>0)&&!after.bestBank)return 'COMEBACK WIN';
    if(before.hand==='SIX OF A KIND')return before.hand;
    if(before.deficit>=Math.max(700,after.target*.18)&&after.pPts>after.oPts)return 'BACK IN FRONT';
    if(before.hand==='FIVE OF A KIND'||before.hand==='TWO TRIPLES')return before.hand;
    if(after._hotChain>=3)return 'HOT DICE ×'+after._hotChain;
    if(after._hotChain>1)return 'HOT STREAK';
    if(before.record>0&&r.net>before.record&&r.net>=800)return 'NEW BEST BANK';
    if(after._bustSavedThisTurn&&r.net>=500)return 'SAVED FROM A BUST';
    if(before.lastDie&&r.net>=700)return 'LAST DIE';
    if(r.net>=3000)return 'GREAT BANK';
    return '';
  }
  // The same clipped stretch of paint measures saved points and the
  // tentative addition. Keep the portrait size fixed until settlement.
  function extent(edge,end,share,scale=1){
    const start=edge*scale;
    return 2*(start+(end-start)*Math.max(0,Math.min(1,share)));
  }
  function decision(g,q){
    const to=q?.projection;
    if(!to||!q.exact||q.blocked||q.refused||q.held||g.phase!=='choosing'||
      g._endMatchFired||!(g.target>0)||!(to.player>g.pPts)||g.pPts>=g.target||
      g.oPts>=g.target||g._sacPot>0||g._breakThenBank||g._zeroHourEnds)return null;
    const answer=!!(g._finalAnswerUsed&&g.turnCap&&g.pTurns>=g.turnCap&&g.oTurns>=g.turnCap);
    const left=g.target-to.player;
    let hint='';
    if(left>0&&to.rival<g.target){
      if(answer&&!to.extraTurn){
        const gap=to.rival-to.player;
        hint=gap>0?gap.toLocaleString()+' short of a tie':gap===0?'Ties the score':'Takes the lead';
      }else if(left<=Math.min(500,g.target*.12))hint=left.toLocaleString()+' short of goal';
      else if(g.oPts-g.pPts>=Math.max(700,g.target*.18)&&to.player>to.rival)hint='Takes the lead';
    }
    return {share:Math.min(1,to.player/g.target),hint};
  }
  // Never infer a pattern from raw pips. In particular a wild can be
  // assigned to a single, or left outside the group that actually paid.
  function award(result){
    const groups=result?.hand?.patterns||[];
    const sets=groups.filter(p=>p.type==='kind'&&p.indices.length>=3);
    const count=sets[0]?.indices.length;
    const straight=groups.find(p=>p.type==='straight'&&p.indices.length===6);
    const doubles=result?.effects?.some(e=>e.type==='triple_bonus'&&(e.double||e.multiplier>1));
    const wild=groups.some(p=>p.wildIndices?.length);
    const name=sets.length===2?'Two triples':count>=4?['Four','Five','Six'][count-4]+' of a kind':
      groups.some(p=>p.type==='threePairs')?'Three pairs':straight?'Straight':
      count===3&&doubles?'Amber triple':count===3&&wild?'Wild triple':'';
    if(!name)return null;
    return {name,grand:count>=5||sets.length===2||!!straight||count>=4&&doubles,
      color:wild?'leaf':doubles?'ember':'gold'};
  }
  // The pot draws in once as the dice leave the cup. No repeating pulse,
  // gameplay delay or scale animation on the dice themselves.
  function risk(roll,thrown){
    const el=document.getElementById('keptTotal');
    if(!el?.textContent||_quietMotion()||!_turns.ownsRoll(roll))return;
    const node=el.parentElement,urgent=thrown<=2||heat(G.turnPts)>=3;
    if(!urgent&&heat(G.turnPts)<2)return;
    node.classList.add('wagered');
    _cues.play({key:'stake-draw',duration:760,
      valid:()=>_turns.ownsRoll(roll)&&G.phase==='rolling'&&node.isConnected,
      paint(t){
        const u=t/760,k=Math.sin(Math.PI*u),beat=k*k*(.5+.5*Math.cos(4*Math.PI*(u-.35)));
        node.style.scale=String(1+(.038*k+.058*beat)*(urgent?1:.66));
        node.style.setProperty('--tension',(k*(urgent ? .84 : .56)).toFixed(2));
      },
      cleanup(){
        node.classList.remove('wagered');
        node.style.removeProperty('scale');node.style.removeProperty('--tension');
      }});
  }
  function catchCard(id){
    if(_quietMotion())return;
    const print=_liveCard('p',id)?.querySelector('.fcvIn');
    if(!print||!print.animate)return;
    const owner=G,turn=_activeTurn(owner),roll=turn?.roll;
    const anim=print.animate([
      {filter:'brightness(1)'},{filter:'brightness(1.26) saturate(1.14)',offset:.34},
      {filter:'brightness(1)'}
    ],{duration:570,easing:'ease-out'});
    anim.pause();
    _cues.play({key:'score-source:'+id,duration:570,
      valid:()=>print.isConnected&&G===owner&&turn===_activeTurn(G)&&turn?.roll===roll&&
        !turn?.settled&&G.phase==='choosing'&&G._keepSources?.includes(id),
      paint(t){anim.currentTime=t;},cleanup(){anim.cancel();}});
  }
  // One detail stays on the existing result board. Always describe the
  // settled margin, including when the other player took the last throw.
  function finish(g){
    const margin=g.pPts-g.oPts;
    if(margin<0||g._fled)return '';
    if(!margin)return g._otRounds>3?'You win the tie':'';
    const points=margin.toLocaleString();
    if(margin<=150)return g._endReason==='cap'?'Last turn · Won by '+points:'Won by just '+points;
    if(g._sixOfAKind)return 'Six of a kind!';
    if(g._bestHotChain>=2)return g._bestHotChain+' Hot Dice in a row';
    if(g._featMaxBank>=3000)return 'Best bank · '+g._featMaxBank.toLocaleString();
    return g._endReason==='cap'?'Won by '+points+' on the last turn':'';
  }
  function heat(pts){return pts>=2200?3:pts>=1400?2:pts>=700?1:0;}
  function stake(pts){
    const el=document.getElementById('keptTotal');
    if(!el)return;
    const level=String(heat(pts));
    if(el.dataset.heat!==level)el.dataset.heat=level;
  }
  return {accent,tally,commit,loss,stake,handMoment,reaction,milestone,finish,heat,extent,decision,award,risk,catchCard};
})();
if(typeof module!=='undefined')module.exports=FarkScoreInk;
