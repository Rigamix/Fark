// All preferences apply to legal, priced keeps. Speech reads the completed
// decision only. Neither sampling candidates nor speaking can change a throw.
const FarkHabits=(()=>{
'use strict';
const stop=(line,alt)=>({bank:true,line,alt});
const push=(line,alt)=>({bank:false,line,alt});
const styles={
  Twill:['save',s=>s.gap<0&&s.pot<350&&s.left>=4?push('Behind again. One more for tips.','I’m short. Pass the cup.'):
    s.pot>=250&&s.left<=4?stop('That’s supper. I’ll bank it.','These tips go in my apron.'):null],
  Rask:['press',s=>s.lastOwn>=700&&s.left>=2&&s.pot<700?push('Another haul! Roll again.','I’m on a streak. Again!'):
    s.lastBust&&s.pot>=350?stop('Lost the last load. Bank it.','I’m guarding this lot.'):
    s.left>=4&&s.pot<=450?push('Road’s clear. On we go!','I’ll risk another mile.'):null],
  Dunstan:['forge',s=>s.triple?stop('Three good blows. Bank it.','A set! Down goes the hammer.'):
    s.left>=3&&s.pot<650?push('I want a set. Roll on.','Still hunting a triple.'):null],
  Nell:['five',s=>s.roll===1&&s.left>=3&&s.pot<500?push('Fooled you. I’m rolling.','Cup’s still in my hand, love.'):
    s.roll>=2&&s.pot>=400?stop('That’s my lot, love.','I’ll bank before you blink.'):null],
  Corbin:['round',s=>s.pot>=300&&s.pot%100===0?stop('A round sum. Close the book.','No odd fifty. I’ll bank.'):
    s.pot%100===50&&s.left>=4&&s.pot<=450?push('An odd fifty? Roll again.','I’ll try to round that up.'):null],
  Eira:['ones',s=>s.ones>=2?stop('Two ones. I’ll sign off.','A stroke of ink. I’ll bank.'):
    !s.ones&&s.left>=4?push('One little stroke, please.','I’ll roll for a one.'):null],
  Golgoth:['pair',s=>s.left<=2?stop('A glove covers the cup.','The stranger pockets the stake.'):
    s.left>=4&&s.roll<3?push('Two gloves shake the cup.','A finger asks for another roll.'):null],
  Krox:['triple',s=>s.triple&&s.left<=2?stop('A fine set. I’ll take it.','Good hide. Sold!'):
    s.roll<3&&!s.triple&&s.pot<=550&&s.left>=3?push('I’ll stretch it a bit.','Another roll for a set.'):null],
  Mudge:['pair',s=>s.roll===2&&s.pot>=250?stop('Two trips. I’m docking.','There and back. Bank it.'):
    s.roll===1&&s.left>=3&&s.pot<550?push('One more crossing.','Back across we go.'):null],
  Nebb:['ones',s=>s.ones===1&&s.left>=3&&s.pot<500?push('One for me. I’ll try for hers.','Another one for her?'):
    s.ones>=2?stop('One each. I’m done.','Two ones! Seal the letter.'):null],
  Nix:['press',s=>s.gap<0&&s.gap+s.pot<=0&&s.left>=3&&s.pot<850?push('I want the lead. Again.','Still behind. Roll on.'):
    s.gap>=0&&s.left<=3&&s.pot>=400?stop('I’ll guard my lead.','I’ll stand here.'):null],
  Osgood:['save',s=>s.pot>=400&&s.roll>=2?stop('Time to rest these knees.','That’ll do. I’m sitting tight.'):
    s.lastBust&&s.pot>=250?stop('No more falls. Bank it.','I’ll sit this roll out.'):null],
  Pell:['run',s=>s.straight?stop('Straight as a shaft. Bank it.','A straight! That’ll do.'):
    s.left===5&&s.roll<=2?push('Five left. I’ll try a straight.','One more for a straight.'):null],
  Poll:['five',s=>s.roll===3?stop('Three rolls. Hat’s full.','Third throw. I’m done.'):
    s.roll===2&&s.left>=3&&s.pot<=550?push('Once more makes three.','Give me a third throw.'):null],
  Regis:['round',s=>s.pot>=500?stop('Five hundred met! I bank!','Enough! Count it, good folk!'):
    s.left>=3?push('Five hundred or better!','Still shy of five hundred!'):null],
  Remny:['save',s=>s.lastBust&&s.pot>=200?stop('Lost the last lot. Bank it.','I’ll pocket this one fast.'):
    s.left<=2&&s.pot>=350?stop('Best put this away.','Into the purse it goes.'):null],
  Rilla:['press',s=>s.roll===1&&s.left>=3&&s.pot<700?push('Room for one more plum!','First pick? I’ll go again.'):
    s.roll>=2&&s.pot>=600?stop('Basket’s full. Sold!','I’ll take that harvest.'):null],
  Roan:['press',s=>s.left>=4&&s.pot<750?push('Plenty in the barrel. Again!','Next barrel, please!'):
    s.left===1?stop('Last drop’s staying put.','I’ll keep the last drop.'):null],
  Sil:['ones',s=>s.lastBust&&s.roll>=2?stop('Enough after that last bust.','Still recovering. I’ll stop.'):
    s.left<=2&&s.pot>=300?stop('Small doses. I’ll stop.','Best give the cup a rest.'):null],
  Sparr:['save',s=>s.roll===1&&s.pot>=350?stop('Post won’t wait. Bank it.','One throw. I’ve miles to go.'):
    s.roll===1&&s.left>=4?push('Time for a quick one.','Another before I run.'):null],
  Squib:['pair',s=>s.lastPlayer>=250&&s.pot>=s.lastPlayer?stop('Caught your bank! I’ll stop.','As much as you. I’m done.'):
    s.pot<s.lastPlayer&&s.left>=3&&s.pot<650?push('I’ll match your bank yet.','I want what you just got.'):null],
  Thorne:['ones',s=>s.ones>=2?stop('Two hits! Bag them.','Two in the bull. I’m done.'):
    s.ones===1&&s.left>=4?push('One hit. A second shot?','I’ll try for another one.'):null],
  Tuck:['triple',s=>s.triple?stop('Three to a tray. Done.','A batch! Out they come.'):
    s.roll===2&&s.left>=3&&s.pot<=500?push('Needs another minute.','Back in the oven.'):null],
  Vess:['round',s=>s.gap<0&&s.gap+s.pot>0&&s.pot>=300?stop('Just ahead. Cut it there.','A tidy margin. Sold.'):
    s.gap>=0&&s.pot>=500&&s.left<=3?stop('Enough profit. I’ll bank.','I’ll take the profit.'):null],
  Odo:['press',s=>s.roll===2&&s.left>=3&&s.pot<600?push('One last cast.','Let me cast again.'):
    s.roll>=3&&s.pot>=350?stop('Haul it in!','Three casts. I’ll reel in.'):null],
  Ollis:['save',s=>s.left<=2&&s.pot>=150?stop('Every bit buys my shield.','I’ll save even that.'):
    s.pot>=500?stop('That’ll buy the straps.','Enough for the rim. Bank it.'):null],
  Peck:['five',s=>s.left===3&&s.pot>=300?stop('Three left. I see trouble.','Three’s a warning. I stop.'):
    s.left>=4&&s.roll===1?push('I see a second throw.','The cup says roll again.'):null],
  Ferrand:['press',s=>s.pot<750&&s.left>=3&&s.roll<3?push('Once more into the fray!','Another swing!'):
    s.roll>=3&&s.pot>=550?stop('Sheathe the sword.','Three strikes. I’ll bank.'):null],
  Fenn:['pair',s=>s.left===2?stop('These two need sanding.','Two rough edges. I’ll stop.'):
    s.roll===1&&s.left>=4?push('I’ll test the rest.','Another shake for luck.'):null],
  Tam:['five',s=>s.roll>=2&&s.left>=3&&s.pot<550?push('Room for seconds!','Another helping, please.'):
    s.pot>=550&&s.left<=3?stop('Full up. Bank it.','I’ll save that for pudding.'):null],
  grog:['press',s=>s.turn>=4&&s.left>=2&&s.pot<750&&s.dare<Math.min(.72,.28+.055*s.turn)?
    push('Hear ’em cheering? Again!','One more for the room!'):
    s.pot>=500&&s.left<=3?stop('That buys the round!','Right. I’ll drink to that.'):
    s.pot<500&&s.left>=3?push('One more for luck!','Fill the cup back up!'):null],
  mabel:['save',s=>s.pot>=500?stop('A full plate. That’ll do.','Enough to serve, dear.'):
    s.left>=3?push('Room for one more scoop.','Still a little short, dear.'):null],
  finnick:['five',s=>s.gap>=0&&s.pot>=350&&s.left<=3?stop('In my pocket. I’m off!','I’ll slip away with that.'):
    s.left>=4&&s.pot<600?push('Another pocket to try.','One more while you blink.'):null],
  corvus:['round',s=>s.pot>=600&&s.pot%100===0?stop('A tidy sum. Enter it.','Whole hundreds. Book it.'):
    s.pot%100===50&&s.left>=3&&s.pot<750?push('Another fifty, at least.','Let’s round that up.'):null],
  brutus:['triple',s=>s.roll>=3||s.triple&&s.pot>=550?stop('Halt! Count the spoils.','Stand down. I’ll bank.'):
    s.left>=3&&s.pot<750?push('Forward! Shake that cup.','Another volley!'):null],
  aldric:['run',s=>s.gap<0&&s.gap+s.pot>0&&s.pot>=500?stop('A narrow lead. I’ll hold.','Ahead by a nose. I stop.'):
    s.straight?stop('A straight. I’ll take it.','True and straight. Bank it.'):
    s.left>=4&&s.pot<700?push('I can do better.','Allow me one more throw.'):null],
  whisper:['pair',s=>s.pair&&s.pot>=450?stop('I’ll tuck these away.','These are mine now.'):
    !s.pair&&s.left>=3&&s.pot<700?push('I want a matching pair.','Let’s find its twin.'):null],
  ambrose:['save',s=>s.lastPlayer>=400&&s.pot>=s.lastPlayer?stop('Your measure, met. I bank.','I’ve matched you. Enough.'):
    s.pot>=850?stop('Let that be your mark.','Now meet that sum.'):
    s.left>=3&&s.pot<800?push('Raise the offering. Again.','A little more, I think.'):null]
};
// A visible hand tells the player what this boss is likely to try.
function signature(name,s){
  if(!s.cards||s.left<3)return null;
  const card=id=>s.cards.find(c=>c.id===id&&!c.broken);
  const has=id=>!!card(id);
  const ready=id=>card(id)?.charges>0;
  // Read the same kept faces as Honeytrap, including earlier throws. A
  // spent card can never justify gambling on the next throw.
  if(s.honey&&ready('honeytrap')&&s.pot<750){
    if(name==='mabel')return push('A little honey, then.','One sweet spoonful more.');
    if(name==='brutus')return push('Hold that pair. Fire!','Two in line! Again!');
    if(name==='whisper')return push('I know what comes next.','A third would be sweet.');
  }
  switch(name){
    case 'grog':
      if(ready('domino')&&s.pot<600)return push('Line ’em up again!','Another round down the bar!');
      if(card('double_or_nothing')?.state?.armed&&s.pot>=400)return stop('Heads buys the round!','Let the coin decide!');
      if(ready('encore')&&s.pot<550)return push('Again! Louder!','Another for the crowd!');
      if(s.doubled&&s.pot>=500)return stop('That’ll buy the whole round!','I’m keeping this one!');
      if(has('slow_cook')&&s.roll===2&&s.pot<600)return push('Give it another stir!','Not done yet. Roll!');
      break;
    case 'mabel':
      if(ready('lucky_dip')&&s.pot<500)return push('One more spoonful.','There’s more in the pot.');
      if(ready('steady_hand')&&s.roll===1&&s.pot<500)return push('Just a pinch more.','Let me fix that, dear.');
      if(ready('preserve')&&s.savable&&s.pot>=500)return stop('Enough for two plates.','I’ll save the rest for later.');
      if(has('slow_cook')&&s.pot<650)return push('Needs a pinch more.','Let it simmer, dear.');
      break;
    case 'finnick':
      if(ready('juggler')&&s.left>=4&&s.pot<=400)return push('Keep your eye on this one.','Three in the air. Again!');
      if(has('counterfeit')&&s.triple&&s.pot>=400)return stop('Genuine enough for me.','Count them twice!');
      if(has('vanguard_f')&&s.lead&&s.pot>=400)return stop('First one’s mine.','Take it and run!');
      if(has('sleight')&&s.pot<500&&s.left>=4)return push('Watch the other hand.','Keep your eyes open.');
      if(has('pickpocket')&&s.pot>=300)return stop('A little off the top.','Into my pocket it goes.');
      break;
    case 'corvus':
      if(ready('counterfeit')&&s.left>=4&&s.pot<=500)return push('My books need a copy.','I’ll need a second copy.');
      if(has('slow_cook')&&s.pot<700)return push('Interest accrues.','Another roll, plus interest.');
      if(has('pickpocket')&&s.pot>=550&&s.lastPlayer>0)return stop('Plus my commission.','I’ll collect my fee.');
      if(ready('stargazer')&&s.pot<850)return push('I’d like to see the figures.','Let me check the books.');
      if(has('tar_pit')&&s.gap>=0&&s.pot>=450)return stop('My fee. I’ll leave you the bill.','Paid in full. Your turn.');
      if(ready('preserve')&&s.savable&&s.pot>=450&&s.gap>=0)return stop('Carry the rest forward.','A profit is a profit.');
      break;
    case 'brutus':
      if(ready('newtons_cradle')&&s.roll===1&&s.left>=4&&s.pot<=600)return push('Line up the next volley!','Close ranks! Roll!');
      if(has('vanguard_f')&&s.lead&&s.roll===1&&s.pot<650)return push('Front rank, advance!','Keep formation. Again!');
      if(ready('powder_keg')&&s.roll===1&&s.pot<=500)return push('Reload!','Ready the next volley!');
      if(has('short_fuse')&&s.roll===2&&s.pot<700)return push('Light the fuse!','One more volley!');
      break;
    case 'aldric':
      if(ready('magnet')&&s.pot<450&&s.left>=4)return push('Bring the ranks together.','Let them ride together.');
      if(has('reprisal')&&s.gap<=-1000&&s.pot>=600)return stop('I’ll reclaim my share.','A fitting reply.');
      if(has('steady_hand')&&s.roll>=2&&s.pot>=550)return stop('Enough. The field is mine.','Steady wins the day.');
      if(has('vanguard_f')&&s.lead&&s.pot>=500&&s.gap>=0)return stop('First across the line.','I’ll hold the lead.');
      break;
    case 'whisper':
      if(has('cultivate')&&s.triple&&s.pot>=550)return stop('It grows in the dark.','Leave a little for later.');
      if(has('bloom')&&s.triple&&s.pot>=550)return stop('What a lovely set.','Three will do nicely.');
      if(has('counterfeit')&&s.pair&&s.pot>=300)return stop('How very alike.','Keep this between us.');
      if(ready('honeytrap')&&!s.pair&&s.pot<600)return push('Something sweet. One more.','One more, quietly.');
      break;
    case 'ambrose':
      if(has('cultivate')&&s.triple&&s.pot>=750)return stop('Your turn to match it.','There is your mark.');
      if(has('transmute')&&s.triple&&s.pot>=650)return stop('Three witnesses. Enough.','A set. Match it.');
      if(has('falling_star')&&s.left>=4&&s.pot>=700&&s.gap<=0)return push('The stars are close.','I reach a little higher.');
      if(has('slow_cook')&&s.left>=4&&s.roll===1&&s.pot<700)return push('Patience. It will grow.','We have time. Again.');
      break;
  }
  // Familiar faces play to a visible card when its charge can still help.
  // Saving the first small score, chasing a third roll, or nursing a pair
  // only overrides the regular's habits in that particular situation.
  if(ready('preserve')&&s.savable&&s.pot>=350){
    if(name==='Twill')return stop('One for the tip jar.','This one stays in my apron.');
    if(name==='Mudge')return stop('That one rides back with me.','A fare for the return trip.');
    if(name==='Osgood')return stop('I’ll keep one for the road.','Best leave one in the cart.');
    if(name==='Corbin')return stop('One to carry forward.','A little credit for later.');
  }
  if(has('short_fuse')&&s.roll===2&&s.pot<650){
    if(name==='Dunstan')return push('The iron’s hot. One more!','A third blow will do it!');
    if(name==='Roan')return push('Last barrel. Stand clear!','Here comes the heavy one!');
    if(name==='Nix')return push('I like the third throw.','Watch the next throw!');
    if(name==='Rilla')return push('Third basket’s the sweetest.','One more for the basket.');
  }
  if(ready('honeytrap')&&s.honey&&s.pot<=600){
    if(name==='Tam')return push('There’s room for a third!','Pass the honey. Again!');
    if(name==='Nell')return push('I might have another, love.','Can you spot the third?');
    if(name==='Poll')return push('Two of them! Or was it three?','Let me count again.');
    if(name==='Odo')return push('Two bites. Cast again!','I’ve got another nibble.');
  }
  return null;
}
function readKeep(kept,held){
  const seen=new Set();
  let honey=false,savable=false,lead=false;
  for(const d of kept){
    if(d.lane===0)lead=true;
    if(d.val===1||d.val===5)savable=true;
    if(seen.has(d.val))honey=true;
    seen.add(d.val);
  }
  for(const d of held||[]){
    if(d.val===1||d.val===5)savable=true;
    if(seen.has(d.val))honey=true;
    seen.add(d.val);
  }
  return {honey,savable,lead};
}
function choose(name,s,rematch){
  if(!Object.hasOwn(styles,name)||s.final||s.urgent||s.left<1||s.pot<=0||s.pot>=1200||s.gap<-.25*s.target)return null;
  // Giving the opponent half of a bust makes two dice an especially
  // bad gamble. Even the daredevils keep a sizeable pot here.
  if(s.rule==='vulture'&&s.left<=2&&s.pot>=450&&s.gap>=-s.pot&&name!=='Golgoth')
    return stop('No scraps for you.','I’ll keep the lot.');
  const move=rematch||signature(name,s)||styles[name][1](s);
  if(!move)return null;
  // Only two daredevils get to push a short hand, at a modest stake.
  if(!move.bank&&(s.gap>.2*s.target||s.left<3&&
      !(s.left===2&&s.pot<=500&&(name==='grog'||name==='Rask'))))return null;
  return move;
}
function select(name,choices){
  if(!Object.hasOwn(styles,name)||choices.length<2)return choices;
  const style=styles[name][0],top=choices[0].pts;
  // A single five may be traded for a live die. Never break a made set,
  // throw away a sweep or spend a valuable scoring die to act in character.
  if(!choices[0].left)return [choices[0]];
  const pool=choices.filter(k=>!k.splitsGroup&&k.pts>=top-(style==='forge'||style==='press'?100:50));
  if(!pool.length)return choices;
  function rank(k){
    const n=k.sel.length,ones=k.sel.filter(d=>d.val===1).length;
    switch(style){
      case 'forge':return k.isTriple?20+k.left:k.left;
      case 'triple':return k.isTriple?20+n:k.left;
      case 'run':return k.runLen>=5?k.runLen+10:k.left;
      case 'ones':return ones*10+k.left;
      case 'five':return k.sel.filter(d=>d.val===5).length*10+k.left;
      case 'pair':return (n-new Set(k.sel.map(d=>d.val)).size)*10+k.left;
      case 'round':return (k.pts%100===0?10:0)+n;
      case 'press':return k.left;
      case 'save':return k.pts;
    }
  }
  const scores=pool.map(rank),best=Math.max(...scores);
  return pool.filter((k,i)=>scores[i]===best);
}
return Object.freeze({choose,select,readKeep,names:Object.keys(styles)});
})();
if(typeof module!=='undefined')module.exports=FarkHabits;
