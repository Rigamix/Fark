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
  // Never call a projected hand or a held/refused payment a record.
  // Preserve the receipt when a modifier needs to explain a different amount.
  function milestone(r,before,after){
    if(r.status!=='banked'||r.note||r.flips?.length||r.net!==r.total||r.net<=0)return '';
    if(before.deficit>=Math.max(700,after.target*.18)&&after.pPts>after.oPts)return 'BACK IN FRONT';
    if(before.record>0&&r.net>before.record&&r.net>=800)return 'NEW BEST BANK';
    return '';
  }
  function heat(pts){return pts>=2200?3:pts>=1400?2:pts>=700?1:0;}
  function stake(pts){
    const el=document.getElementById('keptTotal');
    if(!el)return;
    const level=String(heat(pts));
    if(el.dataset.heat!==level)el.dataset.heat=level;
  }
  return {accent,tally,commit,loss,stake,milestone,heat};
})();
if(typeof module!=='undefined')module.exports=FarkScoreInk;
