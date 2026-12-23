/* Thistleford. Portrait names are permanent identities. The old name for
   a strategy is never an identity. Only the house funds the tier prize.
   Index = stake ceiling before doubles (0 = plays the house limit), early
   style, later specialty, introduction, small confidence, payoff, reaction. */
const FarkRegulars=(()=>{
'use strict';
const voices={
  Corbin:[15,'ones','straights',
    "Pardon the ink. Still on the clock, strictly speaking.",
    "I put our last game down as sundries.",
    "Corvus wants to know why sundries take all evening.",
    "Do that again. I’ve run out of margin."],
  Dunstan:[30,'aggro','triples',
    "Smell burning? Aye. Other sleeve this time.",
    "Made this clasp from the first coin I ever earned.",
    "You can see the king’s nose if I turn it sideways.",
    "Ha! Rang like a hammer on cold iron."],
  Eira:[20,'ones','combo',
    "Tell me if the candle gutters. I’ve letters to finish.",
    "Two love letters today. Same lad, different girls.",
    "Both girls came for replies. I sat them together.",
    "Oh, that deserves a little ink."],
  Golgoth:[25,'hoard','combo',
    "…","…","…","…"],
  Krox:[25,'aggro','triples',
    "Downwind of me, friend. Been in the tan pits.",
    "My wife’s put my boots out by the well.",
    "Found a little nest in one. Keeping the other on.",
    "Well. That woke the little ’uns."],
  Mudge:[0,'hoard','hoard',
    "Heads, I ferry you home. Tails, you get to row.",
    "Bought a second boat. Same leak, other end.",
    "I charge extra for the view through the floor.",
    "All that in one crossing!"],
  Nebb:[12,'aggro','straights',
    "Nebb. No, I don’t write letters. Wrong beak.",
    "Someone shoved a love note under my door.",
    "Turns out it WAS for me. How do you start a reply?",
    "I looked away for half a blink!"],
  Nell:[0,'ones','combo',
    "Sit. Lovely. Now, what do you do with your ears?",
    "Squib’s tongue pokes out when he’s bluffing.",
    "Cured him. Now it’s out the whole game.",
    "Oh, keep that innocent face. It suits you."],
  Nix:[0,'aggro','aggro',
    "Mind the grin. Comes with the teeth.",
    "They pay me to sit beside the other fellow now.",
    "Took both sides’ money. Sat in the middle.",
    "Bet you’re glad I sat here."],
  Osgood:[15,'hoard','triples',
    "Give us the end bench, will you? Knee won’t bend.",
    "Rilla’s made me a cushion. Great pink thing.",
    "Don’t tell the girl I take it everywhere.",
    "Nearly stood up for that."],
  Pell:[12,'ones','straights',
    "Slide over a touch. Glue on that end of the bench.",
    "The baron wants every arrow feathered white.",
    "Sent him a goose. He can pick his own.",
    "Straight to the mark, that."],
  Poll:[10,'hoard','hoard',
    "Hold my hat a tick. Got my stake sewn in the brim.",
    "Peck says I’ll come into money. Or honey.",
    "Bees in the roof. Honey it was.",
    "Peck! Was that the thing you meant?"],
  Rask:[0,'aggro','aggro',
    "Coat’s mine by right of payment. Mind the silk.",
    "Last job paid in hens. Twelve vicious little things.",
    "Kept the mean one. She rides on my shoulder.",
    "Good thing I had my eye on you."],
  Regis:[0,'hoard','straights',
    "Hear ye, hear ye! This chair is taken.",
    "They pay me by the word at weddings. Splendid work.",
    "The bride hired me again. To keep it brief.",
    "Let the record show I nearly applauded!"],
  Remny:[0,'hoard','hoard',
    "I’ve a purse here somewhere. Mind sitting up?",
    "Lost my signet ring. Can’t seal a blessed thing.",
    "Found it in the pie. Now all my letters smell of leek.",
    "Where was I? Ah. Losing."],
  Rilla:[25,'ones','triples',
    "Last plum of the day. Split it with you?",
    "Uncle says his new cushion’s too pink.",
    "Caught him brushing crumbs off it with his good cuff.",
    "Oh, you’d be murder at a market stall."],
  Roan:[8,'aggro','aggro',
    "One quick hand. He’ll want the barrels in soon.",
    "Asked for a raise. Got a taller stool.",
    "Sold the stool. Pint’s on me.",
    "You can carry the next barrel."],
  Sil:[0,'ones','combo',
    "Your hands are shaking. Eat something.",
    "My cure for a sore head? Two cups of water.",
    "I put a leaf in. They’ll pay for it now.",
    "Steady pulse. How do you do it?"],
  Sparr:[10,'aggro','straights',
    "If anyone asks, I’m waiting for a reply.",
    "Walked to the mill and back to deliver a boot.",
    "Other boot came this morning. Of course it did.",
    "I’d like to see that in writing."],
  Squib:[12,'aggro','combo',
    "Nell says to play it cool. Am I doing it?",
    "I practised my face in a spoon all morning.",
    "Nell laughed. Then she lost. Then I laughed.",
    "Hang on. Can you teach me that bit?"],
  Thorne:[0,'ones','straights',
    "Best seat in the house. Back to the wall.",
    "Fox took a glove off my very belt.",
    "Left the other by the den. Might as well match.",
    "Clean as a shot through snow."],
  Tuck:[15,'hoard','triples',
    "Careful. That crust’s holding the stew in.",
    "Tam says it needs more salt. Man eats the shaker.",
    "Baked him a loaf with a salt crust. He wept.",
    "That’s a fine rise."],
  Twill:[5,'ones','straights',
    "Just the tips tonight. I need my wages for thread.",
    "See the little hem on your napkin? My work.",
    "First order for my own linen. Six whole yards!",
    "Oh! I’ve swept up smaller fortunes."],
  Vess:[0,'hoard','combo',
    "Like the collar? My daughter talked him down half.",
    "Sold the hangman six fathoms. For a washing line.",
    "My girl sold him the pegs. At twice the price.",
    "Name your price for that little trick."],
  Odo:[15,'aggro','aggro',
    "Wet through. Pass me the stool by the fire.",
    "Had a bite through the ice. Lost my good mitten.",
    "Caught the brute at dawn. Got the mitten back.",
    "Big one! Both hands, now."],
  Ollis:[8,'hoard','hoard',
    "That pile’s for my shield. This tiny one’s for play.",
    "Tried a shield on today. Couldn’t see over it.",
    "Found one my size. Says ‘pie dish’ on the back.",
    "That would buy the straps as well."],
  Peck:[15,'ones','combo',
    "You’ll sit here. Ah. There.",
    "In a moment the door will open. Don’t look.",
    "It’s odd. I never see what’s on the other side.",
    "That was the other way it could go."],
  Ferrand:[35,'aggro','aggro',
    "HAH! An opponent. My sword arm was getting bored.",
    "I’ve worked out how to beat Grog. Lend me a stool.",
    "The stool was for eye contact. Didn’t help.",
    "HAH! Now there’s a volley!"],
  Fenn:[20,'ones','triples',
    "Hear that click? Good bone.",
    "Carved a pair from the same knuckle. Twins.",
    "Can tell them apart in the dark now. Listen.",
    "Good bone. Good hand."],
  Tam:[0,'hoard','triples',
    "My compliments to the pot. And to the lid.",
    "Had the cook send a bowl up to my rooms.",
    "Went down for seconds. Easier to live here.",
    "A second helping! Excellent."]
};
// Shared little incidents advance only if someone actually tells you.
const room=[
  ["Hear that drip? Right into the fiddler’s hat.",
   "He’s set three mugs under the leak. Different notes.",
   "Rain’s stopped. Someone’s still tapping the mugs."],
  ["See that flour on the floor? Little paw prints.",
   "Cook’s looking for a pie. Cat’s looking very round.",
   "Found the pie on the sill. Cat’s having kittens."],
  ["There’s a wedding upstairs. They’re a chair short.",
   "Hear the stomping? Both families know a different dance.",
   "They’ve sent cake down. Here, take the corner."],
  ["The new lad’s trying to light wet logs. Hush.",
   "Smell apples? Someone gave the lad a crate to burn.",
   "Look at him asleep by his fire. Leave him be."],
  ["Someone’s left a fiddle on the peg by the door.",
   "There goes the cook. Didn’t know she could play.",
   "Fiddler’s come for his supper. Cook’s still playing."],
  ["That dog’s been watching the door since noon.",
   "There’s the miller’s cart! Listen to that tail.",
   "Miller’s gone. Dog’s curled up in his old coat."],
  ["That’s the third sailor to ask for a bit of string.",
   "Look up. They’re racing walnut boats in the gutter.",
   "A walnut just sailed into the soup. Won by a nose."],
  ["Little lad’s measuring the door with a bit of chalk.",
   "He’s marked how tall we are. Hats count, apparently.",
   "See that mark above the door? That’s the cook’s hat."],
  ["Hear that clatter coming down the stairs?",
   "Two lads bringing down a harp. One stair at a time.",
   "Ah. We’ve got a harp on the landing now."]
];
// A friend puts in a word. Each side has its own welcome and payoff.
// [other regular, greeting when sent here, greeting when returning here]
const welcomes={
  Twill:['Dunstan',"Dunstan sent you? Help me stitch his pocket.","Dunstan made me a thimble. Look, it fits!"],
  Dunstan:['Twill',"Twill sent you? Aye, her thimble’s nearly done.","Twill’s sewn me a pocket. Big enough for a hammer."],
  Nell:['Squib',"Squib sent you? He’s been practising in my spoon.","Got my spoon back. He’s polished it bald."],
  Squib:['Nell',"Nell wants her spoon? Just one more game.","Nell gave me a ladle. My head’s upside down!"],
  Osgood:['Rilla',"Rilla sent you? Shh. I love the pink cushion.","Rilla’s done the whole bench. Pick a cushion."],
  Rilla:['Osgood',"Uncle Osgood sent you? How wide’s his bench?","Uncle brought me a cushion. Pink, of course."],
  Tam:['Tuck',"Tuck sent you? Try the heel. All the salt’s there.","Tuck baked us a loaf of nothing but crust!"],
  Tuck:['Tam',"Tam sent you? Tell me which end he eats first.","Tam’s left me a tip. Half a salt cellar."],
  Nebb:['Eira',"Eira sent you? Read this bit after ‘dear’ for me.","Eira says that little mark’s a kiss. Oh."],
  Eira:['Nebb',"Nebb sent you? I’ll put a kiss on the end, then.","Nebb’s learnt to write. Just the one word so far."],
  Poll:['Peck',"Peck sent you? Can you make out that buzzing?","Peck was right. A whole comb under the eaves!"],
  Peck:['Poll',"Poll sent you? There’ll be bees. Best shut the window.","Poll’s brought honey. I do like being right."],
  Corbin:['Regis',"Regis sent you? Count his words for me, would you?","Regis managed a whole wedding in six words."],
  Regis:['Corbin',"Corbin wants a shorter wedding speech? Ahem. ‘Kiss!’","Corbin’s paid me by the breath. A grave error!"],
  Thorne:['Pell',"Pell sent you? Duck. That goose has a temper.","Pell’s got his feathers. I’ve lost a boot."],
  Pell:['Thorne',"Thorne sent you? Hold this sack open. Wider.","Thorne’s put a little bell on the goose. Hear it?"],
  Mudge:['Sparr',"Sparr sent you? I’ll take one boot. Two pay full fare.","Sparr paid the fare. Ought to leak less now."],
  Sparr:['Mudge',"Mudge sent you? Does he take letters as well as boots?","Mudge brought the other boot. Full of river."],
  Odo:['Sil',"Sil sent you? These fingers still work. Watch.","Sil’s knitted me a pair. One’s on a string now."],
  Sil:['Odo',"Odo sent you? Hold this wool. Both hands.","Odo brought me a trout. Still got my hook in it."],
  Rask:['Nix',"Nix sent you? See if that grin scares my hen.","Nix took the job. The hen’s in charge."],
  Nix:['Rask',"Rask sent you? Is that hen still looking at me?","Rask’s hen laid an egg in my hat. We’re friends."],
  Golgoth:['Ollis',"The beak dips. A gloved hand sketches Ollis’s shield.","A tiny pie slides across the table. Two forks."],
  Ollis:['Golgoth',"Golgoth sent you? Does this look like a pie dish?","Golgoth’s made me a crest. Little crossed forks."],
  Vess:['Remny',"Remny sent you? My girl’s selling him a new ring.","Remny bought two. Says one’s bound to go missing."],
  Remny:['Vess',"Vess sent you? I’ve a ring for every finger but one.","Vess found it in my cuff. Sold it back to me."],
  Ferrand:['Fenn',"Fenn sent you? HAH! Pick a fist. Which one’s the die in?","Fenn’s carved my sword on the one. See the hilt?"],
  Fenn:['Ferrand',"Ferrand sent you? How big’s that sword, exactly?","Ferrand wants a matching pair. Two swords. Of course."],
  Krox:['Roan',"Roan sent you? Stand on this scrap. Need a boot size.","Roan paid me in ale. Bootful apiece."],
  Roan:['Krox',"Krox sent you? New boots squeak on the cellar steps.","Krox fixed the squeak. Now I can sneak a pint."]
};
const mates=Object.fromEntries(Object.entries(welcomes).map(([a,[mate]])=>[a,mate]));
function destination(s){
  const note=s.regulars?.invite;
  if(!note||!known(note.from)||!own(s,note.from))return null;
  return note.returning?note.from:mates[note.from];
}
function invitation(s,a){
  if(a!==destination(s))return null;
  const note=s.regulars.invite;
  return {from:note.from,hosted:!!note.returning};
}
function sit(s,pat){
  const a=pat?._art;
  if(!pat?._visit?.invite?.hosted||!invitation(s,a)?.hosted)return;
  // Reserve the house's one free seat at the same point as a normal buy-in.
  own(s,a).hosted=true;
  delete s.regulars.invite;
}
function introduce(s,a,g){
  const book=s.regulars,night=s.run.night;
  if(g.rung._visit?.invite?.hosted)return;
  if(destination(s)){
    if(book.invite.returning||destination(s)!==a)return;
    book.invite.returning=true;
  }else{
    if(!mates[a]||own(s,a).hosted||own(s,mates[a])?.hosted)return;
    book.invite={from:a};
  }
  delete s.run.invitedHere;
  // A friend may already be here. Never change the match or a spent seat.
  night.roster.forEach((pat,i)=>{
    if(!night.seatsPlayed?.[i]&&pat!==g.rung&&pat?._visit)
      pat._visit.invite=invitation(s,pat._art);
  });
}
const whispers={
 Nell:"Squib showed me your grip. Mind if I steal it?",
 Squib:"Nell said you’d be here. She saved me this chair.",
 Rilla:"Uncle Osgood says you gave him a proper game.",
 Osgood:"Rilla told me to go easy on you. Suspicious.",
 Tam:"Tuck talked all through your game. When does he eat?",
 Tuck:"Did Tam leave you any of that pie?",
 Eira:"Nebb wants our game written up. In verse.",
 Nebb:"Eira says you’re good company. She’s picky.",
 Poll:"Peck said you’d sit here. Or was it over there?",
 Peck:"Poll told me the ending. Let’s change it."
};

const known=a=>Object.prototype.hasOwnProperty.call(voices,a);
const own=(s,a)=>s.regulars?.people?.[a];
const local=(s,a)=>s.run.regulars?.[a];
// Keep a recognisable personal set even late in a run. A working
// regular brings a few everyday dice alongside their winnings.
function kit(pat,cap){
  if(!cap||cap>15||!Array.isArray(pat.dice))return;
  const plain=new Set(['bone','iron','lead','flint','lucky']);
  let left=cap<=8?1:2;
  pat.dice=pat.dice.map((m,i)=>{
    if(plain.has(m))return m;
    if(left>0){left--;return m;}
    return i%2?'iron':'bone';
  });
}
function identity(g){
  const a=g?.rung?._art;
  return !g?._practice&&!g?._isBoss&&known(a)?a:null;
}
function shuffle(list,rng){
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [list[j],list[i]]=[list[i],list[j]];
  }
  return list;
}
function roster(s,pool,n,rng=Math.random){
  const list=shuffle([...new Set(pool)],rng);
  const last=s.run.lastRoom||[];
  function weight(a){
    const p=own(s,a),r=local(s,a);
    if(!p)return 0;
    return (r?.claim?12:r?.stake?10:r?.lesson?7:p.close?4:1)
      + (r?2:0) - (last.includes(a)&&!r?.metHere?9:0)
      - Math.min(3,r?.visits||0);
  }
  const familiar=list.filter(a=>own(s,a)).sort((a,b)=>weight(b)-weight(a));
  const next=destination(s);
  const chosen=familiar.filter(a=>a!==next&&weight(a)>0).slice(0,1);
  // Include the guest alongside an old rival. Give an ignored invitation a night off.
  if(next&&list.includes(next)&&s.run.invitedHere!==next)
    chosen.unshift(next);
  if(chosen.length===1&&chosen[0]===familiar[0]&&n>=4&&familiar.length>1&&familiar[1]!==next&&weight(familiar[1])>=7)chosen.push(familiar[1]);
  const mate=mates[chosen[0]];
  if(chosen.length<2&&mate&&mate!==next&&list.includes(mate)&&!last.includes(mate)&&n>2&&rng()<.5)chosen.push(mate);
  // Bias the rest towards discovery. After meeting everyone, rotate the room.
  const rest=list.filter(a=>!chosen.includes(a));
  const cost=a=>(a===next?10:0)+(local(s,a)?7:own(s,a)?2:0)+(last.includes(a)?4:0);
  rest.sort((a,b)=>cost(a)-cost(b));
  return shuffle(chosen.concat(rest).slice(0,n),rng);
}
function seat(s,guests){
  const here=s.run.regulars||{};
  for(const a of Object.keys(here))here[a].metHere=false;
  const next=destination(s);
  s.run.invitedHere=next&&guests.includes(next)?next:null;
  s.run.lastRoom=guests;
}
function persona(s,a){
  if(!known(a))return null;
  const p=own(s,a)?.specialty;
  return s.run.tier<2?voices[a][1]:(p||voices[a][2]);
}
function dress(s,pat){
  const a=pat._art;
  if(!known(a))return;
  const p=own(s,a),r=local(s,a);
  kit(pat,voices[a][0]);
  if(p?.lucky&&pat.lucky)pat.lucky.name=p.lucky;
  pat._visit={invite:invitation(s,a),friend:!!(p?.hosted||own(s,mates[a])?.hosted),byname:p?.byname||pat.persona,cap:voices[a][0],games:p?.games||0,close:p?.close||false,
    claim:r?.claim||null,stake:r?.stake||0,lesson:r?.lesson||
      (p?.trick&&s.run.fcards?.some(c=>c?.id===p.trick)?p.trick:null)};
  if(r?.claim){
    pat.grudge=true;
    pat.agg=Math.min(.95,pat.agg+.08);
  }else if(r?.stake)pat.agg=Math.max(.15,pat.agg-.04);
}
// Short enough for a seat. Tap for the exact condition and any exceptions.
function tell(t,full=false,shared=false){
  if(!t)return '';
  const cost=t.perRoll??5, chance=Math.round((t.chance??.15)*100), floor=t.minBank??500;
  const rule={
    first_strike:['Each roll costs you '+cost+'\u00a0gold.',
      'You still pay if you bust. Keep a Snare, Trade, Snuff or Fog symbol to see both rows of dice for the rest of the match.'],
    last_call:['Bank at least '+floor+' points or score zero.',
      'Below that, keep rolling. Banking too soon ends your turn.'],
    mending:['Roll at least '+(t.minRolls??2)+' times before you bank.',
      'The Bank button unlocks after roll '+(t.minRolls??2)+'. If you can’t roll again, you can bank early.'],
    zero_hour:['Keep an enchant symbol to end your turn.',
      'The enchant fires first. Any points you have are banked automatically.'],
    steeped:['Each extra roll adds '+(t.perRoll??100)+' points to your bank.',
      'The bonus starts on your second roll each turn. Bust and you lose the bonus.'],
    pickpocket:['Each roll has a '+chance+'% chance of losing a die.',
      'A die can disappear from the roll, never from your collection. You always keep a scoring option if you had one.'],
    drill_order:['Up to '+(t.maxRolls??3)+' rolls per turn, plus Hot Dice.',
      'At the limit, keep all your remaining dice to roll again. Otherwise, bank your points.'],
    kindred:['Bring 2 enchanted dice to boost some enchants.',
      'Gold pays double. Ward saves two thirds. Snare halves the score twice. Snuff and Fog last two turns.'],
    reckoning:['Match or beat your rival’s last bank.',
      'Bank less and you score nothing this turn. There’s no minimum until your rival banks.'],
    still_waters:['Special dice lose their powers. Enchants still work.',
      'A Jade six won’t turn wild, for example. Cards still work too.']
  }[t.id];
  if(!rule)return t.desc||'';
  if(!full)return rule[0];
  const both=shared&&!['first_strike','kindred','zero_hour'].includes(t.id);
  return rule.join(' ')+(both?' This applies to both players.':'');
}
function table(a,seed,visit){
  // Use the existing prop sets to put the object in their story on the table.
  if(visit?.invite){
    const set={
      Nell:'supper',Squib:'late_cup',Tam:'bread_and_ale',Tuck:'traveller',
      Twill:'late_cup',Dunstan:'bread_and_ale',Vess:'merchant',Remny:'merchant',
      Mudge:'traveller',Sparr:'merchant',Roan:'bread_and_ale',Krox:'traveller'
    }[a];
    if(set)return 'patron_'+set;
  }
  const pair={
    Twill:'lb',Tuck:'bs',Tam:'sw',Pell:'bl',Poll:'tb',Odo:'tb',Nebb:'tl',Peck:'lt',
    Osgood:'bs',Rilla:'ms',Roan:'lb',Dunstan:'bw',Krox:'bt',Sparr:'mt',Thorne:'wt',
    Regis:'wm',Remny:'ws',Rask:'wm',Vess:'mw',Mudge:'wm',Sil:'ml',Golgoth:'lt',
    Corbin:'ml',Ollis:'lt',Eira:'lm',Nell:'wb',Nix:'bs',Ferrand:'bt',Fenn:'mt',Squib:'tl'
  }[a];
  return pair?'patron_'+({b:'bread_and_ale',s:'supper',t:'traveller',w:'wine',m:'merchant',l:'late_cup'})[pair[seed%3===0?1:0]]:null;
}
function stake(pat,limit,gold,double){
  if(pat?._visit?.invite?.hosted)return 0;
  return Math.min(gold,Math.min(limit,pat?._visit?.cap||limit)*(double?2:1));
}
function bonus(pat){return pat?._visit?.stake||0;}
function hint(pat){
  const v=pat?._visit;
  if(v?.invite&&!v.stake)return v.invite.hosted?'On the house':v.invite.from+' sent you';
  if(!v?.games)return '';
  if(v.claim)return 'Wants a rematch';
  if(v.stake)return 'Win back '+v.stake+'g';
  if(v.lesson)return 'You have their card';
  if(v.close)return 'A close one last time';
  return v.games>2?'Saved you a seat':'Back for another';
}
// Only called by the existing once-only settlement. No mutation on peek or restore.
function finish(s,g,route,buy){
  const a=identity(g);
  if(!a||g._fled||route.isBoss||route.practice||route.seatIdx==null||
     s.run.night?.roster?.[route.seatIdx]?._art!==a||g._metRegular)return;
  g._metRegular=true;
  const book=s.regulars||(s.regulars={});
  const people=book.people||(book.people={});
  const p=people[a]||(people[a]={games:0,wins:0});
  if(g._heardHere?.includes(voices[a][4]))p.story=1;
  if(g._heardHere?.includes(voices[a][5]))p.story=2;
  if(g._heardHere)p.heard=[...(p.heard||[]),...g._heardHere].slice(-7);
  p.games++;
  if(g.rung.lucky?.name)p.lucky=g.rung.lucky.name;
  p.byname=p.byname||g.rung.persona;
  if(route.win)p.wins++;
  p.beat=!!route.win;
  if(s.run.tier>=2)p.specialty=g.rung.persona;
  p.close=Math.abs(g.pPts-g.oPts)<=150;
  p.hot=!!g._featHotDiceCount;
  p.bank=g._featMaxBank||0;
  const here=s.run.regulars||(s.run.regulars={});
  introduce(s,a,g);
  here[a]={visits:(here[a]?.visits||0)+1,metHere:true,stake:route.win?0:buy||0};
}
function claim(s,g,mat){
  const a=identity(g),r=local(s,a);
  if(a&&r&&g._metRegular&&own(s,a)?.beat)r.claim=mat;
}
function learn(s,g,id){
  const a=identity(g),r=local(s,a);
  if(a&&r&&g._metRegular&&own(s,a)?.beat&&id){
    r.lesson=id;
    own(s,a).trick=id; // Recognise it in a later run only while the player carries it.
  }
}
function used(g,actor,id){
  if(identity(g)&&actor==='p'&&id&&g.rung._visit?.lesson===id&&!g._lessonSaid)g._lessonDue=true;
}
const lessons=["That’s my trick! I left out the bit where you beat me.",
 "You kept that little trick of mine. Nicely done.",
 "Ah. I really ought to charge for lessons."];
const grudge=["Still got that die you took? I’ve been practising.",
 "You took my best die. This time I’m pressing my luck.",
 "That die you won off me? I miss the little brute."];
const purse=["Kept your coin separate. Come and win it back.",
 "Your stake’s in the pot again. I’ll sit tight this time.",
 "Recognise those coins? Still warm from your pocket."];
const quiet=['PLAYER_IDLE','OPP_TURN_START','OPP_HESITATE_BANK','EARLY_BANK'];
const opening=cat=>cat==='MATCH_START'||cat==='REMATCH_START';
function line(s,g,cat){
  const a=identity(g);
  if(!a)return null;
  const p=own(s,a),v=g.rung._visit,voice=voices[a],i=p?.games||0;
  const fresh=t=>t&&!g._heardHere?.includes(t)&&!p?.heard?.includes(t);
  const choose=lines=>lines.find(fresh);
  if(opening(cat)){
    if(v?.invite){
      if(v.invite.hosted&&g._placeSetting){
        const welcome={
          Twill:"See that hem? First one with my new thimble.",
          Dunstan:"Sharpened that for you. Mind your thumb!",
          Tuck:"Saved you the crusty bit. Don’t tell Tam.",
          Tam:"Tuck made that loaf for us. Shall I cut it?",
          Rilla:"Uncle gets a cushion. You get the grapes.",
          Nell:"Your own spoon. Squib’s not having this one.",
          Ollis:"My old shield. Just right for your supper.",
          Odo:"Dry cloth for you. Sil’s orders."
        }[a];
        if(welcome)return welcome;
      }
      return welcomes[a][v.invite.hosted?2:1];
    }
    if(a==='Golgoth')return v?.stake?"A gloved finger nudges your coins back into play.":
      v?.claim?"The beak tilts towards your dice. A long pause.":
      ["The mask turns. A chair slides out for you.","A gloved hand dusts off your usual seat.","Two taps on the table. Your turn."][i%3];
    if(!i)return voice[3];
    const why=v?.claim?grudge:v?.stake?purse:null;
    if(why){
      const opener=v.claim?{
        Twill:"That die cost me a week’s tips. Deal me in.",
        Regis:"The court requests the return of one stolen die!",
        Nell:"You’ve got my die, love. Let’s see about your luck.",
        Remny:"I seem to have misplaced a die. Ah. You."
      }[a]:{
        Twill:"I kept your stake in my apron. Fancy it back?",
        Regis:"By special decree, your stake is back in play!",
        Nell:"See those coins, love? Win them back off me.",
        Remny:"Yours, I think? Found them in my other purse.",
        Corbin:"One small sum to your credit. If you win.",
        Rilla:"Kept your coins under the plums. Here we go.",
        Ollis:"Your gold’s here. I won’t spend it just yet."
      }[a];
      const answer=choose([opener,...why]);
      if(answer)return answer;
    }
    if(p.close&&i%2&&i>2)return p.beat?"One throw between us last time. Slide up.":"Nearly had me last time. Been thinking about it?";
    if(!p.story)return voice[4];
    if(p.story===1)return voice[5];
    if(p.hot&&fresh("All six again tonight? I’ll move my cup."))return "All six again tonight? I’ll move my cup.";
    if(p.bank>=1000&&fresh("I’m still counting that great heap you banked."))return "I’m still counting that great heap you banked.";
    if(p.wins*2===i&&fresh("All square. Who gets the good chair tonight?"))return "All square. Who gets the good chair tonight?";
    return null; // longer authored arcs live in the original resolver
  }
  if((cat==='PLAYER_HOT_DICE'||cat==='BIG_BANK'||cat==='PLAYER_SIX_KIND')&&fresh(voice[6]))return voice[6];
  if(!quiet.includes(cat))return null;
  if(g._lessonDue){
    g._lessonDue=false;g._lessonSaid=true;
    if(a==='Golgoth')return i%2?'The beak dips. A slow clap.':'A gloved hand gives you a little bow.';
    const reply={
      Tam:"My own recipe! You’ve added something.",
      Twill:"That one was free. Next lesson costs a tip.",
      Ferrand:"HAH! Now try it left-handed!",
      Fenn:"I know that click. Taught you that one.",
      Regis:"Ahem. Kindly credit your tutor.",
      Vess:"I knew I should’ve charged you for that.",
      Peck:"There. Just like I showed you tomorrow.",
      Ollis:"You remembered! I had to write it down."
    }[a];
    return (fresh(reply)&&reply)||choose(lessons)||lessons[i%3];
  }
  // Keep the game moving. Room stories borrow a quiet line, never a timer.
  if(g._dlgAmbientDone)return null;
  g._dlgAmbientDone=true;
  const book=s.regulars||(s.regulars={});
  const friend=mates[a];
  if(v?.invite&&!v.invite.hosted){
    return a==='Golgoth'?'A note from '+friend+'. Your next stake is paid.':
      friend+' saved you a seat. Your stake there’s paid.';
  }
  if(!v?.invite&&friend&&local(s,friend)){
    const news=own(s,friend);
    const report=news.beat?({
      Nell:"Squib lost to you? He said he’d paid for a lesson.",
      Rilla:"You beat Uncle? Good. He’ll blame the cushion.",
      Tuck:"You beat Tam? Have a bun. No charge.",
      Osgood:"You beat my niece. Mind if I have a go?",
      Eira:"Nebb wants a rematch. He’s asked me to write it.",
      Squib:"You beat Nell? Let me sit a bit closer."
    })[a]:({
      Nell:"Squib won? Oh, I’m going to hear about that.",
      Rilla:"Uncle’s told the whole market how he beat you.",
      Tuck:"Tam won? He’ll order thirds.",
      Osgood:"Rilla beat you? Taught her that grip myself.",
      Squib:"Nell got you too? She made it look so easy."
    })[a];
    const newsLine=choose([report,whispers[a]]);
    if(newsLine)return newsLine;
  }
  if(i&&!p.story&&fresh(voice[4]))return voice[4];
  if(p?.story===1&&fresh(voice[5]))return voice[5];
  const cursor=book.room||0;
  const t=room[Math.floor(cursor/3)%room.length][cursor%3];
  book.room=(cursor+1)%(room.length*3);
  return t;
}
function heard(s,g,t){
  const a=identity(g);
  if(!a||!t)return;
  g._heardHere=[...(g._heardHere||[]),t].slice(-16);

}
function canSpeak(g,cat){
  return identity(g)&&quiet.includes(cat)&&(g._lessonDue||!g._dlgAmbientDone);
}

// A single optional strip on the current portrait. A slow or absent file
// leaves the original portrait intact. A reaction takes precedence over speech.
// Painted eye anchors in a 92-unit square: resting, talking, pleased, startled.
// Scale follows the skull and muzzle, never a hat, ear or open eyelid.
const frames={
 Corbin:[[41,31,.96],[36,36,1.1],[38,33,1.09],[32,36,1.06]],
 Dunstan:[[39,36,1.02],[47,49,1.13],[45,44,1.12],[42,45,1.06]],
 Eira:[[62,34,.99],[48,42,1.06],[46,38,1],[49,42,1]],
 Golgoth:[[62,17,.98],[53,35,1],[48,34,1],[43,35,1]],
 Krox:[[64,12,1],[63,32,1.13],[62,31,1.11],[69,30,1.08]],
 Mudge:[[42,7,.98],[52,30,1.1],[47,28,1.08],[48,30,1.06]],
 Nebb:[[64,21,.97],[55,38,1],[54,36,1],[52,39,1]],
 Nell:[[51,46,1.29],[50,38,1.15],[49,37,1.13],[45,35,1.11]],
 Nix:[[59,11,.96],[45,31,1.06],[43,29,1.06],[42,33,1.04]],
 Osgood:[[31,33,1],[43,43,1.05],[41,39,1.04],[47,42,1.04]],
 Pell:[[54,10,1],[42,34,1.06],[41,35,1.05],[38,34,1.03]],
 Poll:[[44,26,1.14],[50,37,1.11],[48,35,1.12],[46,38,1.1]],
 Rask:[[61,36,1.07],[52,40,1.1],[50,38,1.06],[47,37,1.08]],
 Regis:[[53,42,1.05],[58,46,1.09],[54,40,1.08],[49,40,1.08]],
 Remny:[[68,33,1.05],[57,41,1.1],[53,39,1.08],[51,41,1.08]],
 Rilla:[[33,32,1.1],[43,42,1.18],[43,42,1.09],[46,42,1.08]],
 Roan:[[48,29,1.02],[36,37,1.11],[36,32,1.08],[29,31,1.05]],
 Sil:[[26,33,1.04],[39,38,1.08],[39,37,1.06],[42,38,1.04]],
 Sparr:[[40,17,1],[54,35,1.12],[48,34,1.12],[55,34,1.1]],
 Squib:[[58,16,1],[44,37,1.04],[44,37,1.05],[38,37,1.06]],
 Thorne:[[51,33,1.12],[42,44,1.16],[43,43,1.14],[44,39,1.12]],
 Tuck:[[59,30,1.04],[48,33,1.12],[46,32,1.1],[45,31,1.09]],
 Twill:[[57,23,1.09],[47,34,1.13],[46,34,1.16],[44,35,1.11]],
 Vess:[[56,27,1.07],[51,35,1.1],[49,36,1.1],[49,38,1.1]],
 Odo:[[64,10,1.01],[54,29,1.12],[52,27,1.12],[50,28,1.11]],
 Ollis:[[55,25,1.01],[53,35,1.06],[48,33,1.04],[48,33,1.04]],
 Peck:[[38,34,1.09],[32,37,1.12],[31,34,1.1],[34,37,1.11]],
 Ferrand:[[68,35,1.11],[52,34,1.2],[50,31,1.18],[41,32,1.13]],
 Fenn:[[52,22,1.02],[39,34,1.15],[40,33,1.1],[41,34,1.1]],
 Tam:[[30,21,.95],[29,33,1.21],[28,30,1.2],[31,36,1.16]]
};
function framing(a,index){
  const [x,y,k]=frames[a][index];
  // Front-facing heads sit at centre. A profile needs room in front of its nose.
  const cx=({Corbin:38,Krox:55,Nix:43,Pell:39,Regis:54,Sparr:52,Squib:39,Roan:37,Peck:34,Odo:47,Ferrand:49,Fenn:41,Tam:37})[a]||46;
  return {x:(cx-k*x)/.92,y:(36-k*y)/.92,k};
}
function reply(a){
  if(!Object.hasOwn(frames,a))return '';
  const index=['Dunstan','Tuck','Ferrand','Squib','Nix','Osgood','Rilla','Nell','Remny','Tam','Peck'].includes(a)?1:0;
  const {x,y,k}=framing(a,index+1);
  return 'transform:translate('+x+'%,'+y+'%) scale('+k+');background-position:'+index*50+'% center';
}
function fitRest(a,art){
  if(!frames[a])return;
  const {x,y,k}=framing(a,0);
  // Individual translate and scale act outside the original portrait crop.
  const css=getComputedStyle(art);
  const offset=(u,p)=>u+(k-1)*parseFloat(p);
  art.style.translate=offset(x,css.getPropertyValue('--portrait-face-x')||'50')+'% '+offset(y,css.getPropertyValue('--portrait-face-y')||'39')+'%';
  art.style.scale=String(k);
}
let face=null;
function clear(){
  if(!face)return;
  clearTimeout(face.timer);
  face.image.onload=null;
  face.art.style.visibility='';
  face.layer.remove();
  face=null;
}
function mount(a,node,art){
  if(!known(a))return;
  clear();
  fitRest(a,art);
  const layer=document.createElement('span'),image=new Image();
  layer.style.cssText='position:absolute;inset:0;pointer-events:none;display:none;background-size:300% 100%;background-repeat:no-repeat';
  node.appendChild(layer);
  const f=face={a,layer,art,image,index:-1};
  image.onload=()=>{
    if(face!==f)return;
    layer.style.backgroundImage='url("'+image.src+'")';
    f.ready=true;
    paint(f);
  };
  image.src='assets/fark/regulars/'+a+'.webp';
}
function paint(f){
  if(!f.ready)return;
  if(f.index>=0){
    const {x,y,k}=framing(f.a,f.index+1);
    f.layer.style.transformOrigin='0 0';
    f.layer.style.transform='translate('+x+'%,'+y+'%) scale('+k+')';
  }
  f.layer.style.backgroundPosition=(f.index*50)+'% center';
  f.art.style.visibility=f.index<0?'':'hidden';
  f.layer.style.display=f.index<0?'none':'block';
}
function pose(kind){
  const f=face;
  if(!f)return;
  const index=kind==='talk'?0:kind==='ownBank'?1:
    kind==='yourBust'?(['Nell','Nix','Ferrand','Rask'].includes(f.a)?1:0):
    ['caught','hot','ownBust','yourBank'].includes(kind)?2:-1;
  if(index<0||kind==='talk'&&f.index>0||kind==='talk'&&f.a==='Golgoth')return;
  f.index=index;paint(f);clearTimeout(f.timer);
  f.timer=setTimeout(()=>{if(face===f){f.index=-1;paint(f);}},kind==='talk'?2050:1440);
}
function hush(){if(face?.index===0){face.index=-1;paint(face);}}
return Object.freeze({identity,roster,seat,destination,sit,persona,tell,table,dress,stake,bonus,hint,finish,claim,learn,
  line,heard,used,canSpeak,fitRest,reply,mount,clear,pose,hush});
})();
if(typeof module!=='undefined')module.exports=FarkRegulars;
