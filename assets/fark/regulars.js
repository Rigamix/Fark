/* Thistleford. Portrait names are permanent identities. The old name for
   a strategy is never an identity. Only the house funds the tier prize.
   Index = stake ceiling before doubles (0 = plays the house limit), early
   style, later specialty, introduction, small confidence, payoff, reaction, player win, player loss. */
const FarkRegulars=(()=>{
'use strict';
const voices={
  Corbin:[15,'ones','straights',
    "Mind the ink. I keep the books for this place.",
    "I wrote our last game down as work. We did count money.",
    "My master checked the books. Wants to play next time.",
    "Hold still. I need another column for that.",
    "I owe you. There, in ink.",
    "The books balance! For once."],
  Dunstan:[30,'aggro','triples',
    "Just shut up the forge. Give my ears a minute.",
    "See my buckle? I hammered it out of my first penny.",
    "My new apprentice made this ring. Fits my thumb, near enough.",
    "Ha! Heard that roll over the forge.",
    "You beat me fair. Shake on it?",
    "That’ll buy a sack of coal."],
  Eira:[20,'ones','combo',
    "I write letters for folk here. May I rest my hand?",
    "Wrote two love letters for one lad today. Brave boy.",
    "Both girls came to me for replies. We had a lovely tea.",
    "I’d put that roll in a song.",
    "I’ll write home about your win.",
    "I won! Lend me a scrap of paper."],
  Golgoth:[25,'hoard','combo',
    "A gloved hand pulls out a chair for you.",
    "The masked stranger bows and offers you the dice.",
    "Two cups arrive. One slides towards you.",
    "A slow clap from two black gloves.",
    "A gloved hand slides the pot across.",
    "The masked winner gives a tiny bow."],
  Krox:[25,'aggro','triples',
    "I tan hides. You’ll want the seat by the window.",
    "My boots smell so bad the wife keeps them outside.",
    "A wren’s made a nest in my old boot. Brave little soul.",
    "That score would wake the dead.",
    "You’ve won the window seat too.",
    "A win! New boots for me."],
  Mudge:[0,'hoard','hoard',
    "I run the ferry. Last crossing’s when I finish here.",
    "My new boat leaks a bit. Saves bailing out the old one.",
    "Folk pay extra to fish through the floor of my ferry.",
    "Careful. That haul would sink my boat.",
    "You win. I’ll do the rowing.",
    "That’ll plug a leak or two."],
  Nebb:[12,'aggro','straights',
    "I’m waiting for a letter. Fancy a game till it comes?",
    "Got my first love letter. Read it six times already.",
    "I wrote back to my sweetheart. Took all night. Three words.",
    "I only looked away for a blink!",
    "I’ll write home about that roll.",
    "I won! Where’s my good pen?"],
  Nell:[0,'ones','combo',
    "Sit opposite, love. I like to watch folk bluff.",
    "My friend Squib sticks his tongue out when he bluffs.",
    "I taught Squib to hide a bluff. Now he sits on his hands.",
    "You look so innocent while you do it.",
    "You had me fooled, love.",
    "Your ears gave you away."],
  Nix:[0,'aggro','aggro',
    "Folk hire me to look fierce. Off duty tonight.",
    "Got hired to scare a debt collector. Lovely chap.",
    "The debt collector hired me too. Now I scare myself.",
    "Ooh. That put a dent in my grin.",
    "You make a fine fright yourself.",
    "I can afford a night off!"],
  Osgood:[15,'hoard','triples',
    "Mind my bad knee. Here, have the end of the bench.",
    "My niece Rilla made me a cushion. Pink as a ham.",
    "Carried Rilla’s cushion all the way here. Worth every step.",
    "Nearly got me up on my feet!",
    "Too quick for these old bones.",
    "Still some fight in me, eh?"],
  Pell:[12,'ones','straights',
    "Pell. I make arrows. Mind the glue on my cuffs.",
    "The baron wants white feathers on every arrow I make.",
    "I sent the baron a goose with his arrows. Spare parts.",
    "Right in the bull’s-eye!",
    "Straight through my guard.",
    "That’ll keep me in feathers."],
  Poll:[10,'hoard','hoard',
    "My stake’s sewn in my hat. Give me a tick.",
    "Peck read my palm. Says I’ll come into money. Or honey.",
    "Found bees in my roof. So much for a fortune in gold.",
    "Now that’s what I call a fortune.",
    "I’ll put my hat back on.",
    "Might need a bigger hat."],
  Rask:[0,'aggro','aggro',
    "I guard wagons. Quiet work, till someone wants one.",
    "Last farmer paid me in hens for guarding his cart.",
    "I take a hen on guard duty now. Fiercer than a hound.",
    "I’ll keep my good eye on you.",
    "I’d hire you to watch my purse.",
    "Real coin! Beats getting paid in hens."],
  Regis:[0,'hoard','straights',
    "Hear ye! The town crier is off duty. Sit down.",
    "They pay me by the word at weddings. Splendid work.",
    "A bride paid me extra to keep my speech short. I said “Kiss!”",
    "Let the record show I nearly applauded!",
    "Hear ye! We have a new champion!",
    "Shall I announce my own victory?"],
  Remny:[0,'hoard','hoard',
    "I’ll pay my way. Now, where did I put my purse?",
    "Lost my signet ring at supper. Check your pie for me?",
    "Found my ring in the leek pie. My letters still smell of it.",
    "I’ve lost count. By quite a lot.",
    "Keep the coins. Seen my purse?",
    "I won? Where shall I put it all?"],
  Rilla:[25,'ones','triples',
    "Just closed my fruit stall. Split a plum with me?",
    "I sewed Uncle Osgood a cushion for that hard bench.",
    "Uncle says his cushion’s too pink. Takes it everywhere.",
    "You’d clean me out at the market!",
    "You’ve earned the bigger half.",
    "A win and a plum. Lovely."],
  Roan:[8,'aggro','aggro',
    "I haul the ale in. Time for a hand before the next cart.",
    "Asked for a raise at the bar. Got a taller stool.",
    "Sold the stool they gave me at work. Pint’s on me.",
    "Heavy haul. Need a hand with that?",
    "There goes my beer money.",
    "More than I make hauling ale!"],
  Sil:[0,'ones','combo',
    "I tend the sick round here. Sit by the fire, you look cold.",
    "My cure for a sore head? Two cups of water.",
    "I put mint in my water cure. Now folk pay for it.",
    "How’s your hand so steady?",
    "Beat me without breaking a sweat.",
    "That win did me good."],
  Sparr:[10,'aggro','straights',
    "I carry the post. Have a game while I rest my feet?",
    "Walked ten miles to deliver a single boot today.",
    "Second trip to the mill today. They sent the boots separately.",
    "Tell me that roll again, slowly.",
    "News travels fast. I’ll tell them you won.",
    "A win to write home about!"],
  Squib:[12,'aggro','combo',
    "Nell’s teaching me to bluff. Can you tell?",
    "I practised my bluff in a spoon. Terrifying, upside down.",
    "I finally beat Nell at dice. She wants her spoon back.",
    "Can you teach me that bit?",
    "I hope Nell wasn’t watching.",
    "Wait till I tell Nell!"],
  Thorne:[0,'ones','straights',
    "I hunt in the woods. Best seat here’s by the fire.",
    "A fox stole my glove off my belt while I was hunting.",
    "Left my spare glove by the fox den. Might as well match.",
    "Clean as a shot through snow.",
    "I never saw you coming.",
    "Good hunting tonight."],
  Tuck:[15,'hoard','triples',
    "I bake the pies here. Mind the steam off that crust.",
    "Tam wants more salt in my pies. Man eats the shaker.",
    "Baked Tam a loaf with a salt crust. He nearly wept.",
    "Now that’s a lovely rise!",
    "You’ve earned an extra slice.",
    "That’ll buy a sack of flour."],
  Twill:[5,'ones','straights',
    "I’ve just cleared the tables. Only playing for tips tonight.",
    "I mend linen after work. Pays better than tips.",
    "Got my first order for table linen. Six whole yards!",
    "I’ve swept up smaller fortunes!",
    "There go tonight’s tips.",
    "That’s my thread paid for!"],
  Vess:[0,'hoard','combo',
    "I sell cloth. Like the collar? My girl picked it out.",
    "Sold six yards of silk for a dog’s bed today.",
    "My daughter sold a dog owner silk curtains. For the kennel.",
    "Name your price for that trick.",
    "You drive a hard bargain.",
    "Pleasure doing business."],
  Odo:[15,'aggro','aggro',
    "Been fishing since dawn. Mind if I drip a bit?",
    "Lost a mitten fishing through the ice. Trout took it.",
    "Caught a trout with my mitten inside it. Fits a bit tight now.",
    "Big one! Both hands, now.",
    "You landed quite a catch.",
    "A better haul than this morning!"],
  Ollis:[8,'hoard','hoard',
    "I’m saving up for my first shield. Just a small bet.",
    "Tried on a shield at the smithy. Couldn’t see over it.",
    "Found a shield my size. Says “pie dish” on the back.",
    "That would buy a shield and the straps!",
    "The shield can wait.",
    "One step closer to my shield!"],
  Peck:[15,'ones','combo',
    "I tell fortunes. Yours starts with a seat by the fire.",
    "I saw rain in the landlord’s future. His roof leaks.",
    "The landlord wants tomorrow’s weather. I’m watching the cat.",
    "I saw two futures. I preferred the other.",
    "I saw you win. I hoped I was wrong.",
    "Good. My visions still work."],
  Ferrand:[35,'aggro','aggro',
    "A challenger! Give my sword arm some exercise.",
    "I challenged Grog to a staring match. Had to stand on a stool.",
    "Grog won our staring match. I fell off my stool.",
    "HAH! Now there’s a volley!",
    "A fine duel. I yield!",
    "Victory! Another bout soon?"],
  Fenn:[20,'ones','triples',
    "I carve dice for a living. Hear that little click?",
    "Carved two dice from the same knuckle. Twins.",
    "My twin dice sound different. One’s got a tiny chip.",
    "Good bone. Good hand.",
    "Couldn’t carve a better finish.",
    "Made these dice myself!"],
  Tam:[0,'hoard','triples',
    "I came for the pie. A game while it cools?",
    "Had supper sent up to my room. Missed the company.",
    "I’ve moved back downstairs for supper. Can I join you?",
    "A second helping! Excellent.",
    "You win. Shall we order pie?",
    "That’s pudding paid for!"]
};
// Shared little incidents advance only if someone actually tells you.
const room=[
  ["The roof leaks right into the fiddler’s hat.",
   "The fiddler put mugs under the leak. Three different notes!",
   "Rain’s stopped. The fiddler’s still playing the mugs."],
  ["There are floury paw prints all over the kitchen.",
   "Cook’s missing a pie. The cat looks suspiciously round.",
   "Cook found the pie on the sill. The cat’s expecting kittens."],
  ["There’s a wedding upstairs. They’ve borrowed half our chairs.",
   "Hear that wedding party? Two families, two different dances.",
   "The bride sent us some wedding cake. Want the corner?"],
  ["Poor lad at the hearth’s trying to light wet logs.",
   "Smell apples? They’re burning old cider crates in the hearth.",
   "Look at the lad who lit the fire. Fast asleep beside it."],
  ["The fiddler’s left his fiddle by the kitchen door.",
   "That’s the cook playing the fiddle. She knows all the reels.",
   "The fiddler’s peeling spuds so the cook can keep playing."],
  ["That old dog by the door’s waiting for the miller.",
   "Miller’s cart just pulled up. Hear his dog’s tail thump?",
   "The miller left his coat for the dog to sleep on."],
  ["The sailors are making tiny boats from walnut shells.",
   "There’s a walnut boat race in the rain gutter outside.",
   "A sailor just offered me odds on a walnut shell."],
  ["The landlord’s boy is marking our heights on the door.",
   "That boy with the chalk counts hats when he measures us.",
   "Tallest mark on the door belongs to the cook’s hat."],
  ["Who orders a harp for an upstairs room?",
   "Two lads are hauling a harp upstairs. One note per step.",
   "The harp’s stuck on the landing. Concert’s on the stairs!"],
  ["A hen’s walked in. Straight to the warmest chair.",
   "Nobody’s had the heart to move that hen.",
   "That hen’s paid for her seat. Look, an egg!"],
  ["Someone’s left a mitten by the fire.",
   "Six folk have tried on that mitten. Too big for all of them.",
   "Grog’s back for his mitten. He’s brought the other one."],
  ["Cook’s teaching the pot boy to flip a pancake.",
   "See that pale circle on the beam? Pancake.",
   "The pot boy’s brought us a pancake. Third try, he says."],
  ["The baker’s little girl is drawing us in charcoal.",
   "That little artist’s given you a crown.",
   "They’ve hung our portraits up beside the price of ale."]
];
// A friend puts in a word. Each side has its own welcome and payoff.
// [other regular, greeting when sent here, greeting when returning here]
const welcomes={
  Twill:['Dunstan',"Dunstan sent you? I mend his pockets. He keeps burning holes in them.","Dunstan made me a thimble. This game’s on me."],
  Dunstan:['Twill',"Twill sent you? I’m forging her a thimble for all that sewing.","Twill fixed my coat. I’ve covered your stake."],
  Nell:['Squib',"Squib sent you? He practises his bluff in my good spoon.","Squib returned my spoon. Your seat’s paid for, love."],
  Squib:['Nell',"Nell sent you? Tell her I’ll bring her spoon back tonight.","Nell taught me a new bluff. Free game if I can try it?"],
  Osgood:['Rilla',"Rilla sent you? That girl made me the softest cushion.","Rilla’s padded the bench. I’ve paid your way."],
  Rilla:['Osgood',"Uncle Osgood sent you? How’s his bad knee holding up?","Uncle says you’re good company. This game’s on me."],
  Tam:['Tuck',"Tuck sent you? I’d walk a mile for his bread.","Tuck’s sent us a loaf. Keep your coins, I’ve paid."],
  Tuck:['Tam',"Tam sent you? He’s the reason I bake two batches.","Tam left a tip big enough to cover your stake!"],
  Nebb:['Eira',"Eira sent you? She helped me write my first love letter.","Eira’s love letter worked! This one’s on me."],
  Eira:['Nebb',"Nebb sent you? He spent all morning picking a word for “dear”.","Nebb’s letter worked. Let’s celebrate. I’ll pay."],
  Poll:['Peck',"Peck sent you? Did he see a fortune in your palm too?","Peck found honey in my roof. I sold enough for us both."],
  Peck:['Poll',"Poll sent you? I see bees in that boy’s future.","Poll brought honey, just as I saw. Your stake’s paid."],
  Corbin:['Regis',"Regis sent you? I pay him by the word. Ruinous.","Regis kept his speech short! I can pay for both of us."],
  Regis:['Corbin',"Corbin sent you? He thinks my speeches run long. Imagine!","Corbin paid my fee. Be my guest!"],
  Thorne:['Pell',"Pell sent you? I find him feathers for his arrows.","Pell paid for the feathers. Your stake’s covered."],
  Pell:['Thorne',"Thorne sent you? Best feather hunter in the county.","Thorne brought me goose feathers. This one’s on me."],
  Mudge:['Sparr',"Sparr sent you? I ferry the post across the river.","Sparr paid the ferry bill. This game’s on me."],
  Sparr:['Mudge',"Mudge sent you? His ferry saves me miles on my rounds.","Mudge gave me a free crossing. I’ll pay your stake."],
  Odo:['Sil',"Sil sent you? She’s always fussing over my frozen fingers.","Sil gave me mittens. Take a free seat by the fire."],
  Sil:['Odo',"Odo sent you? That fisherman needs warmer gloves.","Odo brought a trout for supper. You’re my guest."],
  Rask:['Nix',"Nix sent you? We used to guard wagons together.","Nix paid an old debt. Leave your purse shut."],
  Nix:['Rask',"Rask sent you? We scared off bandits together.","Rask says we’re square. I’ve put your stake in."],
  Golgoth:['Ollis',"A gloved hand shows you a note signed by Ollis.","A gloved hand pays both stakes."],
  Ollis:['Golgoth',"Golgoth sent you? We share this bench most nights.","Golgoth left enough for your stake too."],
  Vess:['Remny',"Remny sent you? He buys a new purse every market day.","Remny bought three purses today. I’ll pay for us."],
  Remny:['Vess',"Vess sent you? I buy my purses there. Keep losing them.","Vess found my purse. Let me pay while I have it."],
  Ferrand:['Fenn',"Fenn sent you? Best dice carver in town!","Fenn carved me a new set. First game’s on me!"],
  Fenn:['Ferrand',"Ferrand sent you? I carve a little sword on each of his dice.","Ferrand’s paid for his dice. I’ll cover your game."],
  Krox:['Roan',"Roan sent you? I make his boots. Hard work in that cellar.","Roan paid for his boots. This game’s on me."],
  Roan:['Krox',"Krox sent you? He makes the best boots for hauling ale.","Krox fixed my boots for free. Let me treat you too."]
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
  const a=pat?._art,night=s.run?.night;
  // This is the match copy saved with a suspended hand. A peek cannot
  // consume a story, and a walkout cannot pass it on to a third table.
  if(night?.news&&known(a)){
    if(!night.reported&&a!==night.news.a&&a!=='Golgoth')pat._news=night.news;
    delete night.news;
  }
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
 Peck:"Poll asked if you’d win. I said you’d have fun."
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
  let list=shuffle([...new Set(pool)],rng);
  const next=destination(s);
  // After the warm-up, make room for new faces. Keep any invitation or
  // outstanding challenge, and never shorten a room with a small roster.
  if(!s.run.lastRoom&&s.run.tier===0&&s.lastBarGuests?.length){
    const fresh=list.filter(a=>!s.lastBarGuests.includes(a)||a===next||local(s,a)?.claim||local(s,a)?.stake||local(s,a)?.lesson);
    if(fresh.length>=n)list=fresh;
  }
  const last=s.run.lastRoom||s.regulars?.lastOpening||[];
  function weight(a){
    const p=own(s,a),r=local(s,a);
    if(!p)return 0;
    return (r?.claim?12:r?.stake?10:r?.lesson?7:p.close?4:1)
      + (r?2:0) - (last.includes(a)&&!r?.metHere?9:0)
      - Math.min(3,r?.visits||0);
  }
  const familiar=list.filter(a=>own(s,a)).sort((a,b)=>weight(b)-weight(a));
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
  if(!s.run.lastRoom&&s.run.tier===0)(s.regulars||(s.regulars={})).lastOpening=[...guests];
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
  pat._visit={invite:invitation(s,a),friend:!!(p?.hosted||own(s,mates[a])?.hosted),byname:p?.byname||pat.persona,cap:voices[a][0],games:p?.games||0,close:p?.close||false,sawSweep:!!p?.hot,
    lastThrow:p?.lastThrow||null,clearedThree:!!p?.clearedThree,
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
      'Even busts cost gold. When your purse is empty you roll for free.'],
    last_call:['Banks under '+floor+' score nothing.',
      'Keep rolling until you reach '+floor+' points this turn.'],
    mending:[(t.minRolls??2)===2?'Roll twice before you can bank.':'Roll at least '+t.minRolls+' times before you bank.',
      'The Bank button unlocks after roll '+(t.minRolls??2)+'. If you can’t roll again, you can bank early.'],
    zero_hour:['Using an enchant ends your turn.',
      'You bank your points automatically. Without enchants, play as usual.'],
    steeped:['Each extra roll adds '+(t.perRoll??100)+' points to your bank.',
      'The bonus starts on your second roll each turn. Bust and you lose the bonus.'],
    pickpocket:['Each roll has a '+chance+'% chance of losing a die.',
      'A die can disappear from the roll, never from your collection. You always keep a scoring option if you had one.'],
    drill_order:['Up to '+(t.maxRolls??3)+' rolls per turn, plus Hot Dice.',
      'At the limit, keep all your remaining dice to roll again. Otherwise, bank your points.'],
    kindred:['Your Gold, Ward, Snare, Fog and Snuff are stronger.',
      'Gold pays 40g. Ward saves two thirds. Snare cuts the roll to a quarter. Snuff and Fog last two turns.'],
    reckoning:['Match or beat your rival’s last bank.',
      'Bank less and you score nothing this turn. There’s no minimum until your rival banks.'],
    still_waters:['Both players’ special dice lose their powers.',
      'A Jade six won’t turn wild. Cards and enchants still work.']
  }[t.id];
  if(!rule)return t.desc||'';
  if(!full)return rule[0];
  const both=shared&&!['first_strike','kindred','zero_hour','still_waters'].includes(t.id);
  return rule.join(' ')+(both?' This applies to both players.':'');
}
// Small gestures replace a greeting on an occasional return. The setting
// comes from the fitted table, so a crowded hand can quietly veto the line.
const gestures={
  Corbin:"That key opens the till. Keep it where I can see it.",
  Dunstan:"Try the edge on that knife. Shaved my arm bare testing it.",
  Eira:"That parcel’s for the miller. His love letter took a whole ream.",
  Golgoth:"A black glove turns the fork to face the right way.",
  Krox:"Made that bag myself. Go on, smell the leather.",
  Mudge:"Empty mug for you. We may need it to bail out the ferry.",
  Nebb:"That parcel’s for me. Would you mind if I opened it here?",
  Nell:"Look in the spoon, love. I can see you smiling.",
  Nix:"The crust’s yours. I’ve got a loose tooth. Tell no one.",
  Osgood:"Folded that cloth for your elbow. Hard table, this.",
  Pell:"Split that loaf with me? I’ve been living on windfall apples.",
  Poll:"I washed your mug twice. Last one had a bee in it.",
  Rask:"My mug’s empty. That’s my excuse to stay a bit longer.",
  Regis:"A mug of warm water. Even a town crier gets a sore throat.",
  Remny:"That’s my purse there. Remind me when I get up, will you?",
  Rilla:"Saved you the sweet grapes. The little ones, see?",
  Roan:"That mug came all the way up from the cellar without a spill.",
  Sil:"Both hands round the mug. You’ll feel your fingers again.",
  Sparr:"This parcel’s crossed the river twice. Nobody wants to sign.",
  Squib:"Nell took her spoon back. Can’t see my face in a fork.",
  Thorne:"Cleaned that knife for you. Still smells of wild garlic.",
  Tuck:"I saved you the heel. Best bit for soaking up gravy.",
  Twill:"Feel that hem. Stitched it by candlelight after closing.",
  Vess:"My girl picked that cloth. She’s got a better eye than me.",
  Odo:"Dry your side with that cloth. Sorry. Still dripping.",
  Ollis:"Hold that plate up. Think it’d do for a shield?",
  Peck:"I read your mug. I see another drink in your future.",
  Ferrand:"Careful! I’ve won three duels with that butter knife.",
  Fenn:"I test my dice in a mug like that. A cracked one goes clunk.",
  Tam:"Go on, tear the loaf. I’ll take whichever half’s bigger."
};
// A little news can follow you to the next table. Keep only one incident,
// local to this room, with no extra draw from the gameplay random stream.
// Remember the margin only for a real final answer, never for a quit or
// a seat preview. At most one story can travel to another table.
function lastThrow(g){
  const gap=Math.abs(g.pPts-g.oPts);
  return g._endReason==='cap'&&gap>0&&gap<=50?gap:0;
}
function news(g,won){
  const a=identity(g);
  if(!a)return null;
  const gap=Math.abs(g.pPts-g.oPts);
  if(g._sixOfAKind)return {a,kind:'six'};
  if(g._bestHotChain>=3)return {a,kind:'tripleHot'};
  if(lastThrow(g))return {a,kind:'lastThrow',gap:lastThrow(g),won};
  if(g._featShatterBanked)return {a,kind:'stone'};
  if(won&&g._featMaxDeficit>=1000)return {a,kind:'comeback'};
  if(gap>0&&gap<=100)return {a,kind:'close',gap,won};
  if(g._featHotDiceCount>=2)return {a,kind:'hot'};
  if(g._featMaxBank>=1800)return {a,kind:'bank',amount:g._featMaxBank};
  return null;
}
function overheard(name,n){
  if(!n||!known(n.a)||n.a===name||name==='Golgoth')return;
  const a=n.a;
  switch(n.kind){
    case 'six':
      if(name==='Fenn')return "All six alike? I’d like a look at those dice.";
      if(name==='Corbin')return "Six of a kind! I’ve never had to write that down.";
      if(name==='Squib')return a+" swears you rolled six alike. Is that a bluff?";
      return a+" saw you get six of a kind. So did half the room.";
    case 'tripleHot':
      if(name==='Tuck')return "I missed the first two. Saw the third with my own eyes!";
      if(name==='Twill')return "Three cheers in a row. You woke the baby!";
      if(name==='Mudge')return "Three times! I’d have had those dice on a leash.";
      if(name==='Regis')return "Three lots of Hot Dice! My throat’s gone.";
      return "Three lots of Hot Dice? "+a+" says the rafters shook.";
    case 'lastThrow':
      if(name==='Corbin')return "I checked it for "+a+". Just "+n.gap+" points in it.";
      if(name==='Tuck')return "Last throw. "+n.gap+" points in it. My pies went cold.";
      return n.won?a+" was still counting when you won by "+n.gap+"!":
        "Last throw, and "+a+" took it by "+n.gap+". I felt that.";
    case 'stone':
      return name==='Fenn'?"I heard a die crack. How’d you still bank that roll?":
        "I found a chip of obsidian under "+a+"’s chair. Yours?";
    case 'comeback':
      if(name==='Corbin')return "I’d put "+a+" down as the winner. Pass the ink.";
      if(name==='Peck')return "I foresaw your comeback. Just after it happened.";
      return "You were a thousand behind "+a+" when I left. You won?";
    case 'close':
      if(name==='Regis')return "By a mere "+n.gap+" points! Sorry. Off duty.";
      if(name==='Twill')return "I stopped sweeping to watch you play "+a+". So close!";
      return n.won?a+" lost by "+n.gap+". Even the cook came out to watch.":
        "Only "+n.gap+" points in it with "+a+"! I was rooting for you.";
    case 'hot':
      if(name==='Dunstan')return "Hot Dice again? Even my apprentice stopped hammering!";
      return "Two lots of Hot Dice against "+a+"? I heard the cheers.";
    case 'bank':{
      const amount=n.amount.toLocaleString('en-US');
      if(name==='Eira')return "I’ve written your "+amount+" on a napkin. Sign it?";
      if(name==='Regis')return "Hear ye! A bank of "+amount+"! How’s that for volume?";
      if(name==='Corbin')return amount+" in one bank. I checked the sum twice.";
      if(name==='Twill')return "You banked "+amount+"? I nearly dropped my tray.";
      if(name==='Nell')return "All that fuss over "+amount+"? Move over, love.";
      if(name==='Rask')return "I’d have stopped at half that "+amount+". Well played.";
      if(name==='Tam')return "You banked "+amount+"? That calls for another pie.";
      if(name==='Tuck')return "You banked "+amount+"? I burnt a pie watching.";
      return "Did you really bank "+amount+" in one turn against "+a+"?";
    }
  }
}
function setting(a,v){
  return v&&(v.friend||v.invite?.hosted||v.games%2===1)?a:null;
}
function gesture(g){
  const a=identity(g),v=g?.rung?._visit;
  if(!a||!v?.games||!g._placeSetting||!setting(a,v)||v.invite||v.treat||v.round||
    v.stake||v.claim||v.rematchCard||g._heardHere?.includes(gestures[a]))return null;
  return gestures[a];
}
function table(a,seed,visit){
  // Use the existing prop sets to put the object in their story on the table.
  if(visit?.round||visit?.treat)return 'patron_bread_and_ale';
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
function paid(pat){return !!(pat?._visit?.treat||pat?._visit?.invite?.hosted);}
// Price only rewards the player can take, and only the best one. A
// marked die, a lesson and a second die are alternatives, never a bundle.
function priceValue({choices=[],card}){
  const value={iron:1,flint:2,vagabond:3,silver:3,lead:4,obsidian:5,amber:6,jade:9,starstone:12};
  // A swap at the level of the player's hand is a different gamble from
  // improving a card they already use. Only upgrades carry the full premium.
  const prices=card?.upgrade?[0,1,6,10]:[0,1,3,5];
  let best=card?(prices[card.tier]||1):0;
  const ink={tithe:1,ward:2,snare:3,trade:3,break:4,fog:5,snuff:6,quicksilver:7};
  for(const die of choices)best=Math.max(best,(value[die.mat]||0)+(die.mark?(ink[die.mark.t]||4):0));
  return best;
}
// Reserve the lowest-value ordinary seat when the room is dealt. It
// doesn't jump to a different regular after buying a die or taking a card.
function priceRoom(night,offers){
  const seats=night.roster.map((pat,i)=>{
    const v=pat._visit;
    const reward=offers?.[i]||{choices:pat.dice.map(mat=>({mat,mark:mat===v.prizeMark?.mat})),
      card:pat.fcards.slice().sort((a,b)=>b.tier-a.tier)[0]};
    return {v,i,quality:priceValue(reward),free:paid(pat)};
  }).sort((a,b)=>a.quality-b.quality||(a.v.cap||100)-(b.v.cap||100));
  const easy=seats.find(p=>p.i!==night.handicapSeat&&!p.v.prizeMark&&!p.free);
  for(const p of seats)p.v.budgetSeat=p===easy;
}
function stake(pat,limit,gold,double,offer){
  if(paid(pat))return 0;
  const v=pat?._visit,base=Math.min(limit,v?.cap||limit);
  let price=v?.buyIn??base;
  if(offer&&v){
    const level=[3,6,10,16,24,36,52,65][offer.tier]||0;
    const best=priceValue(offer);
    // Low-tier loot keeps the old low stake. A rich bargain costs half
    // the usual premium at most, capped independently of the player’s wallet.
    if(v.budgetSeat){
      const extra=best<4?0:5*Math.round(level*best/10);
      price=Math.min(base+extra,limit*2);
    }else if(v.budgetSeat===undefined&&price===base){
      price=base; // Older deals already quoted a low price.
    }else price=best?5*Math.round((base+level*best)/5):base;
  }
  return Math.min(Math.max(0,gold),price*(double?2:1));
}
// A second choice for each regular when two first-night seats draw the
// same card. These are real cards the patron must be able to play.
const favourites={
  Corbin:'preserve double_or_nothing',Dunstan:'slow_cook short_fuse',Eira:'vanguard_f encore',
  Golgoth:'reprisal preserve',Krox:'slow_cook retort',Mudge:'preserve encore',
  Nebb:'vanguard_f falling_star',Nell:'honeytrap double_or_nothing',Nix:'retort short_fuse',
  Osgood:'preserve reprisal',Pell:'falling_star stargazer',Poll:'honeytrap slow_cook',
  Rask:'retort double_or_nothing',Regis:'encore vanguard_f',Remny:'preserve encore',
  Rilla:'honeytrap short_fuse',Roan:'short_fuse slow_cook',Sil:'vanguard_f preserve',
  Sparr:'preserve falling_star',Squib:'encore stargazer',Thorne:'vanguard_f falling_star',
  Tuck:'slow_cook preserve',Twill:'preserve reprisal',Vess:'encore honeytrap',
  Odo:'double_or_nothing honeytrap',Ollis:'reprisal retort',Peck:'stargazer falling_star',
  Ferrand:'retort vanguard_f',Fenn:'stargazer encore',Tam:'slow_cook honeytrap'
};
function deal(roster,tier,lesson,playable){
  const taken=new Set(),seats=[];
  for(const pat of roster){
    const hand=pat.fcards,first=lesson(hand,pat._visit?.rematchCard);
    if(!first)continue;
    if(first.upgrade){taken.add(first.id);continue;}
    const ids=[first.id];
    const pool=tier?hand.map(c=>c.id):(favourites[pat._art]||'').split(' ');
    for(const id of pool){
      if(!id||ids.includes(id)||(!tier&&!playable(id,pat)))continue;
      const pick=lesson([{id}]);
      if(!pick||pick.upgrade)continue;
      // Don't displace a card that specifically fits the player's dice.
      if(lesson([{id},{id:first.id}]).id===id)ids.push(id);
    }
    seats.push({hand,ids});
  }
  // Try free choices first. If necessary, move an earlier offer to
  // its next choice. Never reorder a hand or change later opponents.
  const assigned=new Map();
  function place(seat,seen){
    for(const id of seat.ids){
      if(!taken.has(id)&&!assigned.has(id)){assigned.set(id,seat);return true;}
    }
    for(const id of seat.ids){
      if(taken.has(id)||seen.has(id))continue;
      seen.add(id);
      if(place(assigned.get(id),seen)){assigned.set(id,seat);return true;}
    }
    return false;
  }
  for(const seat of seats)place(seat,new Set());
  for(const [id,{hand,ids}] of assigned){
    if(id===ids[0])continue;
    if(!tier)hand[0].id=id;
    else hand.find(c=>c.id===id).prize=true;
  }
}
// One ordinary working die alongside the named lucky die. The second
// line is only heard if a return visitor banks with the won material.
const workDice={
  Corbin:['lead','Lead from the scales. Weighs as much as my ledger.','Still counting on my old die, I see.'],
  Dunstan:['iron','Forged that iron die from a bent horseshoe.','I know that sound. Made that die myself!'],
  Eira:['lead','See that lead die? A printer paid me with it.','My old die writes a fine ending.'],
  Golgoth:['flint','A gloved hand sets a flint die by the candle.','A gloved finger taps the familiar die.'],
  Krox:['flint','I scrape hides with flint. This bit’s for rolling.','Still sharp, that little die of mine.'],
  Mudge:['lead','Cast that die from an old ferry weight.','My old die has changed banks!'],
  Nebb:['lead','My lead die keeps her letters from blowing away.','I’ll write to her about that die we shared.'],
  Nell:['iron','Iron. Makes a fine noise when I’m bluffing.','Still falling for you, that die of mine.'],
  Nix:['iron','My iron die’s older than my helmet.','That die was on my side once.'],
  Osgood:['iron','Iron. I can still hear it land in a full room.','I’d know my old die by ear.'],
  Pell:['flint','One flint too blunt for an arrow. Made a die.','My blunt little flint still hits the mark.'],
  Poll:['iron','I keep that iron die sewn inside my hat.','That die left a little square in my hat.'],
  Rask:['iron','That iron die’s from a broken wagon rim.','My old die’s travelled well.'],
  Regis:['lead','A lead die, cast from last year’s town seal!','Hear ye! My die has gone over to the enemy!'],
  Remny:['iron','I keep my iron die with my keys. Seen my keys?','Oh! That’s where my die went.'],
  Rilla:['lead','My lead die weighs exactly one good plum.','That’s my plum weight earning its keep.'],
  Roan:['iron','Dunstan made my die from a barrel hoop.','My iron die’s still pulling its weight.'],
  Sil:['flint','I light the surgery fire with the other half. This half rolls.','My old flint. Still full of sparks.'],
  Sparr:['flint','Found that flint on the long road home.','My old flint’s come round again.'],
  Squib:['iron','Nell lent me her spare iron die. Wish me luck.','Don’t tell Nell how well you roll my die.'],
  Thorne:['flint','That flint’s from my first hunting trip.','There’s my old flint. Good hunting!'],
  Tuck:['flint','A flint for the oven and one for the table.','My old flint’s hotter than the oven.'],
  Twill:['iron','A smith left me that iron die for a tip.','My tip’s doing well for you!'],
  Vess:['lead','That little lead die holds my patterns flat.','I miss that die every time I cut cloth.'],
  Odo:['lead','That lead die used to hang off my fishing line.','Caught a good one with my old weight!'],
  Ollis:['iron','An iron die’s as close as I’ve got to a shield.','My old iron. Should’ve kept it!'],
  Peck:['flint','Found my flint die in the ashes. A good sign.','I saw my die rolling for you in a dream.'],
  Ferrand:['iron','Same iron as my sword. Rather less polished.','My own iron against me. A fine stroke.'],
  Fenn:['flint','First flint die I ever cut. Only took me a week.','Still rolls true. I’m proud of that one.'],
  Tam:['flint','Traded my last slice of pie for that flint die.','I gave up a fine pie for that die!']
};
function bringDie(night){
  if(night.tier!==0)return;
  // Keep the curse and the invitation separate from this introduction.
  const seats=night.roster.filter((p,i)=>i!==night.handicapSeat&&workDice[p._art]&&
    !p._visit.invite&&!p._visit.round&&!p._visit.stake&&!p._visit.claim&&p.dice.includes('bone'));
  const p=seats.find(p=>!p.dice.includes('iron'))||seats[0];
  if(!p)return;
  const mat=workDice[p._art][0];
  const slot=p.dice.indexOf('iron');
  p.dice[slot<0?p.dice.lastIndexOf('bone'):slot]=mat;
  p._visit.workDie=mat;
}
function discardDie(run,mat){
  for(const r of Object.values(run.regulars||{}))if(r.claim===mat)delete r.claim;
}
function banked(g,keeps){
  const a=identity(g),claim=g?.rung?._visit?.claim;
  if(!a||!claim||g._dieSaid||g._dieDue||g._lessonDue||g._lessonSaid)return;
  if(claim==='bone'||g.matchDice?.filter(m=>m===claim).length!==1)return;
  if(keeps.some(k=>k.pts>0&&(k.memory?.dice||k.dice)?.some(d=>d.mat===claim)))g._dieDue=true;
}
function oldDie(g){
  const a=identity(g),claim=g.rung._visit?.claim;
  if(workDice[a]?.[0]===claim)return workDice[a][2];
  if(a==='Golgoth')return 'A gloved finger taps the familiar die.';
  return ['You never rolled like that for me!','I recognise that die. Better luck at your end.','I see my old die’s found a good home.'][Object.keys(voices).indexOf(a)%3];
}
// The house sweetens one close rematch. Only the seat in this saved
// roster owns the extra gold. The player's buy-in remains unchanged.
function houseRound(roster){
  const guest=roster.find(p=>p._visit?.close&&!p._visit.invite&&!p._visit.claim&&!p._visit.stake);
  if(guest)guest._visit.round=25;
}
function bonus(pat){return (pat?._visit?.stake||0)+(pat?._visit?.round||0)+(pat?._visit?.treat||0);}
// Only the opening throw of a return visit. The same late-turn, win and
// short-hand safety checks apply as for an ordinary decision.
const answering={
  Corbin:[true,"I’ll enter this before you catch up."],
  Dunstan:[false,"A hotter forge this time. Again!"],
  Eira:[true,"Last time was close. I’ll sign here."],
  Golgoth:[false,"A glove slips the dice back in."],
  Krox:[false,"A tight one last time. Stretch it!"],
  Mudge:[true,"Too close last time. I’ll tie up."],
  Nebb:[false,"A longer letter this time. Again!"],
  Nell:[false,"One more, love. I remember last time."],
  Nix:[false,"Too close. I want a clear lead."],
  Osgood:[true,"My knee won’t take another finish like that."],
  Pell:[false,"A hair between us. Another shot."],
  Poll:[true,"This lot goes back in my hat."],
  Rask:[true,"I’ll guard every point this time."],
  Regis:[false,"A resounding win this time! Roll on!"],
  Remny:[true,"I’ll put these somewhere safe."],
  Rilla:[true,"Close again? I’ll take my pick."],
  Roan:[false,"One more barrel for luck."],
  Sil:[true,"No more close shaves. I’ll stop."],
  Sparr:[true,"A quick delivery this time."],
  Squib:[false,"Nell’s watching. I’ll risk it!"],
  Thorne:[false,"One more shot while I’ve got you."],
  Tuck:[true,"Just done. No burnt edges this time."],
  Twill:[true,"Too close last time. Tips away."],
  Vess:[true,"I’ll take a narrow profit."],
  Odo:[false,"Too close to call. One more cast!"],
  Ollis:[true,"Every point counts. I’m keeping it."],
  Peck:[true,"I see another close one. I’ll stop."],
  Ferrand:[false,"No half measures this time. Again!"],
  Fenn:[false,"Hear that click? One more."],
  Tam:[false,"I’ll go back for seconds this time."]
};
function rematch(name,v,s){
  if(!v||s.roll!==1||s.left<3||s.pot<250||s.pot>550)return null;
  if(v.stake&&name==='Twill')return {bank:true,line:"This bit goes straight in my apron."};
  if(v.stake&&name==='Remny')return {bank:true,line:"Before I lose your coins again."};
  if(s.turn===1&&s.left>=4&&v.lastThrow){
    if(name==='Corbin')return {bank:true,line:"Last time came down to pennies. Bank."};
    if(name==='Regis')return {bank:true,line:"I’m calling it early this time!"};
    if(name==='Rask')return {bank:false,line:"No close calls this time. Again!"};
    if(name==='Nell')return {bank:!!v.lastThrow.won,line:v.lastThrow.won?
      "Can’t let you pinch it again, love. Bank.":"Let’s make it a proper lead this time."};
  }
  if(v.clearedThree&&s.turn===1&&s.left>=4){
    if(name==='Dunstan')return {bank:false,line:"Three heats in a row, was it? My turn!"};
    if(name==='Tuck')return {bank:true,line:"No more burnt pies. I’m done."};
    if(name==='Tam')return {bank:false,line:"You had thirds. I want seconds!"};
  }
  if(v.sawSweep&&s.turn===1&&s.left>=4){
    if(name==='Mudge')return {bank:false,line:"You cleared yours. My turn!"};
    if(name==='Regis')return {bank:false,line:"Hot Dice, was it? Observe."};
    if(name==='Twill')return {bank:true,line:"I’ll take the tips. You chase Hot Dice."};
    if(name==='Remny')return {bank:true,line:"I saw that streak. I’m saving mine."};
  }
  if(v.close&&s.turn===1&&s.left>=4&&Object.hasOwn(answering,name)){
    const [bank,line]=answering[name];
    return {bank,line};
  }
  if(!v.claim&&!v.round)return null;
  if(name==='Dunstan'&&s.triple)return {bank:true,line:"A better set this time. Bank it."};
  if(name==='Nebb'&&s.left>=4)return {bank:false,line:"Last time was too close. Again!"};
  if(name==='Peck'&&s.pair)return {bank:true,line:"Two in hand! I won’t risk them."};
  if(name==='Ferrand')return {bank:false,line:"I’ll give you a proper chase this time."};
  if(name==='Rask')return {bank:true,line:"This time I keep what I’ve got."};
  if(name==='Nell')return {bank:false,line:"Thought I’d stop there again, did you?"};
  return null;
}
function hint(pat,hand){
  const v=pat?._visit;
  if(v?.invite&&!v.stake)return v.invite.hosted?'On the house':v.invite.from+' sent you';
  if(!v?.games)return '';
  if(v.claim)return 'Wants a rematch';
  if(v.stake)return 'Win back '+v.stake+'g';
  if(v.lesson&&hand?.some(c=>c.id===v.lesson))return 'You have their card';
  if(v.close)return 'A close one last time';
  return v.games>2?'Saved you a seat':'Back for another';
}
// A crowd-pleasing loss buys one more game. Use the regular stake even
// if the player later doubles the pot. No draw from the dice RNG.
function buyRound(run,g,route,limit){
  if(route.win||route._forKeeps||g._forKeeps||!(g._featHotDiceCount>0)||!(limit>0)||run.roundTier===run.tier)return;
  const n=run.night;
  const guests=n.roster.filter((pat,i)=>{
    const v=pat?._visit;
    return v&&i!==route.seatIdx&&i!==n.handicapSeat&&!n.seatsPlayed?.[i]&&!n.results?.[i]&&
      !v.invite&&!v.round&&!v.treat&&!v.claim&&!v.stake&&!v.rematchCard;
  });
  const guest=guests.find(p=>p._visit.friend)||guests.find(p=>p._visit.games)||guests[0];
  if(!guest)return;
  guest._visit.treat=Math.min(limit,guest._visit.cap||limit);
  run.roundTier=run.tier;
  g._roundGuest=guest._art;
}
// Only called by the existing once-only settlement. No mutation on peek or restore.
function finish(s,g,route,buy,limit){
  const a=identity(g);
  if(!a||g._fled||route.isBoss||route.practice||route.seatIdx==null||
     s.run.night?.roster?.[route.seatIdx]?._art!==a||g._metRegular)return;
  g._metRegular=true;
  const book=s.regulars||(s.regulars={});
  const people=book.people||(book.people={});
  const p=people[a]||(people[a]={games:0,wins:0});
  if(g._heardHere?.includes(voices[a][4]))p.story=Math.max(1,p.story||0);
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
  p.clearedThree=g._bestHotChain>=3;
  const gap=lastThrow(g);
  if(gap)p.lastThrow={won:!!route.win,gap};else delete p.lastThrow;
  p.bank=g._featMaxBank||0;
  // Keep one table story across runs. Only retire it once the patron speaks.
  if(a!=='Golgoth'){
    const amount=p.bank.toLocaleString('en-US');
    if(g._sixOfAKind)p.storyBeat={
      Fenn:"Six of a kind. I’ve been carving you a set ever since.",
      Regis:"Six of a kind! I lost my voice announcing that.",
      Twill:"I had a tray in each hand when you got six alike.",
      Dunstan:"Six of a kind. Never heard the forge go that quiet."
    }[a]||"Six of a kind. They still ask where I was sitting.";
    else if(p.clearedThree)p.storyBeat={
      Tuck:"Three lots of Hot Dice. Cost me a whole tray of pies.",
      Dunstan:"I’ve had cooler days at the forge than those three rolls.",
      Twill:"I had to shush the whole bar on your third Hot Dice.",
      Corbin:"Three clears in one turn. I ran out of margin."
    }[a]||"By your third Hot Dice we were standing on the chairs.";
    else if(gap)p.storyBeat={
      Corbin:"I still have the slip. A gap of "+gap+" on the last throw.",
      Nell:route.win?"You pipped me by "+gap+", love. I’ve counted.":"Just "+gap+" between us last time. Tea?",
      Regis:"Just "+gap+" in it! I nearly called the wrong winner."
    }[a]||"Last throw. Just "+gap+" between us. I can still hear the room.";
    else if(g._bestHotChain>=2)p.storyBeat={
      Twill:"You cleared the table twice. That’s my job!",
      Mudge:"Hot Dice twice running. Nearly rocked the boat.",
      Regis:"Two rounds of Hot Dice! I called for a fan."
    }[a]||"Will I need the tongs again for those dice?";
    else if(route.win&&g._featMaxDeficit>=2000)p.storyBeat={
      Peck:"I saw your comeback coming. A bit late.",
      Rask:"Two thousand up, and I still let you slip away.",
      Twill:"I was spending my winnings when you caught me!"
    }[a]||"Last time I stood up to bow. Then you caught me.";
    else if(p.bank>=5000)p.storyBeat={
      Corbin:"I checked the sum twice. "+amount+". In one turn.",
      Regis:"A toast to your "+amount+"! Mine’s a small one.",
      Tuck:"I burnt a pie watching you bank "+amount+"."
    }[a]||"I carved your "+amount+" here. They sanded it off.";
  }
  const here=s.run.regulars||(s.run.regulars={});
  introduce(s,a,g);
  buyRound(s.run,g,route,limit);
  const note=news(g,route.win);
  if(note&&!s.run.night.reported)s.run.night.news=note;
  else delete s.run.night.news;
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
const recognitionLines={
  Corbin:"My own trick. Which column does that go in?",
  Dunstan:"I showed you that once. Took me a year!",
  Eira:"My card! I recognise the little ink stain.",
  Golgoth:"The beak dips towards the familiar card. A slow clap.",
  Krox:"My own card. Still smells of the tannery, eh?",
  Mudge:"My trick’s come all the way back across the river.",
  Nebb:"You kept my card! Wait till I tell them at home.",
  Nell:"You kept that card, love. I was hoping you would.",
  Nix:"That was my card. Am I meant to look scared?",
  Osgood:"My card! Well, I did say to make good use of it.",
  Pell:"Straight back at me with my own trick. Good aim.",
  Poll:"That’s my card! I kept it in my hat for luck.",
  Rask:"My own trick. Walked right into it.",
  Regis:"Ahem. Kindly credit your tutor.",
  Remny:"Oh! That’s where my card went.",
  Rilla:"My card! I’d know that plum stain anywhere.",
  Roan:"You kept my card dry. Better than I ever did.",
  Sil:"A dose of my own medicine. Fair enough.",
  Sparr:"My own card, delivered right back to me.",
  Squib:"You used my trick! Did Nell see?",
  Thorne:"I set that very trap myself once.",
  Tuck:"You picked all the flour off my card!",
  Twill:"That one was free. Next lesson costs a tip.",
  Vess:"I knew I should’ve charged you for that.",
  Odo:"Caught me on my own hook!",
  Ollis:"You remembered! I had to write it down.",
  Peck:"I knew you’d use my card today.",
  Ferrand:"My own trick! Now try it left-handed!",
  Fenn:"See that nick in the corner? That’s my card.",
  Tam:"My own recipe! You’ve added something."
};
function recognition(a,i,fresh){
  const reply=recognitionLines[a];
  if(a==='Golgoth')return fresh(reply)?reply:'A gloved hand gives you a little bow.';
  return (fresh(reply)&&reply)||lessons.find(fresh)||lessons[i%lessons.length];
}
const grudge=["Still got that die you took? I’ve been practising.",
 "You took my best die. This time I’m pressing my luck.",
 "That die you won off me? I miss the little brute."];
const purse=["Kept your coin separate. Come and win it back.",
 "Your stake’s in the pot again. I’ll sit tight this time.",
 "Recognise those coins? Still warm from your pocket."];
const quiet=['PLAYER_IDLE','OPP_TURN_START','OPP_HESITATE_BANK','EARLY_BANK'];
const opening=cat=>cat==='MATCH_START'||cat==='REMATCH_START';
// A cue may be replaced by a roll before it paints. Keep proposals out
// of the save. Only the bubble that actually opened consumes its turn.
const proposals=new WeakMap();
function line(s,g,cat){
  const text=chooseLine(s,g,cat);
  if(text&&quiet.includes(cat)){
    if(!proposals.has(g))proposals.set(g,new Map());
    proposals.get(g).set(text,g._lessonDue?'lesson':g._dieDue?'die':'room');
  }
  return text;
}
function chooseLine(s,g,cat){
  const a=identity(g);
  if(!a)return null;
  const p=own(s,a),v=g.rung._visit,voice=voices[a],i=p?.games||0;
  const fresh=t=>t&&!g._heardHere?.includes(t)&&!p?.heard?.includes(t);
  const choose=lines=>lines.find(fresh);
  if(opening(cat)){
    if(v?.treat&&!v.invite)return a==='Golgoth'?"The innkeeper puts your stake down. A gloved hand applauds.":
      choose(["Heard the cheers from here. Your stake’s paid!","Hot Dice, eh? Let’s see you do it again."]);
    if(v?.round&&!v.invite)return a==='Golgoth'?"The innkeeper slides a few coins between you.":
      choose(["We were so close last time, the innkeeper’s put in 25 gold.","Hear that? They’ve put 25 gold on our rematch."]);
    if(v?.invite){
      return welcomes[a][v.invite.hosted?2:1];
    }
    if(v?.workDie&&fresh(workDice[a][1]))return workDice[a][1];
    if(!v?.claim&&!v?.stake&&fresh(p?.storyBeat))return p.storyBeat;
    const welcome=gesture(g);
    if(fresh(welcome))return welcome;
    if(a==='Golgoth')return v?.stake?"A gloved finger nudges your coins back into play.":
      v?.claim?"The beak tilts towards your dice. A long pause.":
      ["The mask turns. A chair slides out for you.","A gloved hand dusts off your usual seat.","Two taps on the table. Your turn."][i%3];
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
    if(v?.rematchCard&&s.run.fcards?.some(c=>c.id===v.rematchCard&&c.tier<3)){
      const reply=choose([{
        Twill:"You’ve got my trick. I’ve still got the knack.",
        Nell:"We’ll see which of us plays it better, love.",
        Regis:"A copy of my finest trick! How flattering.",
        Rask:"Same card, same table. No excuses."
      }[a],"Still playing my card? Let’s see what you’ve learnt.","I brought the same card. Mind how I play it."]);
      if(reply)return reply;
    }
    const aside=overheard(a,g.rung._news);
    if(fresh(aside))return aside;
    if(!i)return voice[3];
    if(p.close&&i%2&&i>2)return p.beat?"One throw between us last time. Slide up.":"Nearly had me last time. Been thinking about it?";
    if(!p.story)return voice[4];
    if(p.story===1)return voice[5];
    if(p.hot&&fresh("All six again tonight? I’ll move my cup."))return "All six again tonight? I’ll move my cup.";
    if(p.bank>=1000&&fresh("I’m still counting that great heap you banked."))return "I’m still counting that great heap you banked.";
    if(p.wins*2===i&&fresh("All square. Who gets the good chair tonight?"))return "All square. Who gets the good chair tonight?";
    return choose([voice[4],voice[5],voice[3]])||voice[3+i%3];
  }
  if((cat==='PLAYER_HOT_DICE'||cat==='BIG_BANK'||cat==='PLAYER_SIX_KIND')&&fresh(voice[6]))return voice[6];
  if(!quiet.includes(cat))return null;
  if(g._dieDue&&!g._lessonDue)return oldDie(g);
  if(a==='Golgoth'&&!g._lessonDue&&(!v?.invite||v.invite.hosted))return null;
  if(g._lessonDue){
    return recognition(a,i,fresh);
  }
  // Keep the game moving. Room stories borrow a quiet line, never a timer.
  if(g._dlgAmbientDone)return null;
  const book=s.regulars||{};
  const friend=mates[a];
  if(v?.invite&&!v.invite.hosted){
    return a==='Golgoth'?'A note from '+friend+'. Your next stake is paid.':
      friend+' saved you a seat. Your stake there’s paid.';
  }
  if(!v?.invite&&friend&&local(s,friend)){
    const news=own(s,friend);
    const report=news.beat?({
      Nell:"Squib lost to you? He said he’d paid for a lesson.",
      Rilla:"You beat Uncle Osgood? Good. He’ll blame the cushion.",
      Tuck:"You beat Tam? Have a bun. No charge.",
      Osgood:"You beat my niece Rilla. Mind if I have a go?",
      Eira:"Nebb wants a rematch. He’s asked me to write it.",
      Squib:"You beat Nell? Let me sit a bit closer."
    })[a]:({
      Nell:"Squib won? Oh, I’m going to hear about that.",
      Rilla:"Uncle Osgood told the market how he beat you.",
      Tuck:"Tam won? He’ll order thirds.",
      Osgood:"Rilla beat you? Taught her that grip myself.",
      Squib:"Nell got you too? She made it look so easy."
    })[a];
    const newsLine=choose([report,whispers[a]]);
    if(newsLine)return newsLine;
  }
  const story=overheard(a,g.rung._news);
  if(fresh(story)&&!g._heardHere?.includes(gestures[a]))return story;
  if(i&&!p.story&&fresh(voice[4]))return voice[4];
  if(p?.story===1&&fresh(voice[5]))return voice[5];
  const cursor=book.room||0;
  const t=room[Math.floor(cursor/3)%room.length][cursor%3];
  return t;
}
// Each reaction names the decision or the result. Reserve the longer
// thread about the room for the first quiet moment of the match.
const reactions={
  OPP_BUST:['I should’ve banked.','Ah, all those points gone.','One roll too many for me.','I knew I should’ve stopped!'],
  PLAYER_BUST:['Oof. That was a cruel roll.','Bad luck, friend.','I’d have risked that roll too.','That bust hurt to watch.'],
  OPP_BIG_BANK:['I’ll put that lot away, thanks.','Count those points twice for me!','Best bank I’ve had in a while.'],
  BIG_BANK:['That’s a tidy sum you banked!','You saved all that in one turn?','How am I going to match that?'],
  OPP_HESITATE_PUSH:['One more throw. I can feel it.','I could bank… oh, give me the dice.','Worth the risk. I’ll roll.'],
  OPP_HESITATE_BANK:['I’m keeping those points.','Enough for me. I’ll bank.','I know when to stop.'],
  OPP_TURN_START:['My throw. Wish me luck.','Give the dice a good shake for me.','Let’s see what I can roll.'],
  PLAYER_IDLE:['Take your time. I’ve got a good seat.','Counting the odds?','Still thinking? I’ll stretch my legs.'],
  GRUDGE_TAKEN:['I’ll miss that die. Roll it for me?','That die’s yours now. Treat it well.'],
  PLAYER_HOT_DICE:['All six! You get a fresh handful.','Hot dice! Keep that streak going.'],
  PLAYER_SIX_KIND:['Six of a kind! Fetch a witness.','All six the same! I’ll remember this.'],
  PLAYER_TAKES_LEAD:['You’ve pulled ahead!','I’m chasing you now.'],
  OPP_TAKES_LEAD:['That puts me in front.','I’ve got the lead!'],
  MATCH_CLOSE:['Look at that score. Hardly a gap.','Close game. Even the cook’s watching.']
};
// House regulars get a signature line before dipping into the shared pool.
const tableTalk={
  Corbin:['I’ll cross out that whole turn, then.','That bank gets a page to itself.'],
  Dunstan:['All that work down the drain.','A score to stamp on a shield!'],
  Eira:['I’ll leave that bust out of the letter.','I like the look of that number.'],
  Krox:['Well, that roll stank.','Tuck that score away nice and dry.'],
  Mudge:['Lost the whole boat.','There. Safe on the far bank.'],
  Nebb:['I was thinking about that letter.','I’ll put that score in my next letter!'],
  Nell:['You saw me getting greedy, didn’t you?','Didn’t see me smile till I banked, did you?'],
  Nix:['Can’t scare the dice, it seems.','That’s a score with teeth.'],
  Osgood:['Knew I’d pushed my luck.','Worth getting off the bench for.'],
  Pell:['Missed by a feather.','Straight to the middle of the target!'],
  Poll:['I should’ve kept the dice in my hat.','I’ll sew those points into my hat.'],
  Rask:['Robbed in broad daylight.','I’ll guard that score with my life.'],
  Regis:['I shall announce my bust very quietly.','Hear ye! Count every last point!'],
  Remny:['Where did my points go? Oh.','Count them before I lose them again.'],
  Rilla:['The whole basket, spilled.','A full basket for me!'],
  Roan:['Rolled the barrel right off the cart.','That’s a good day’s work.'],
  Sil:['No cure for greed, I’m afraid.','That ought to settle my nerves.'],
  Sparr:['All that way for nothing!','Safely delivered!'],
  Squib:['Did my face give the bust away?','Nell should’ve seen me bank that!'],
  Thorne:['Came home empty-handed.','Bagged the lot.'],
  Tuck:['Should’ve taken it out sooner.','That’s my turn baked to perfection.'],
  Twill:['All those points to sweep up.','I’d like a tip that size!'],
  Vess:['A poor bargain on my part.','Sold! I’ll take the points.'],
  Odo:['Slipped right off the hook.','Landed a big one!'],
  Ollis:['There’s a hole in my guard.','Even a knight would bank that!'],
  Peck:['Some things I’d rather not foresee.','Just the sum I had in mind.'],
  Ferrand:['HAH! Walked into that one.','A clean hit!'],
  Fenn:['Time to carve a new set.','That’s how good bone rolls.'],
  Tam:['Should’ve stopped at one helping.','Leave room for pudding!']
};
const silent={
  OPP_BUST:'The mask sinks into a pair of black gloves.',
  PLAYER_BUST:'A gloved hand gives your wrist a gentle pat.',
  OPP_BIG_BANK:'Two careful taps on the score board.',
  BIG_BANK:'The mask tilts to study your score.',
  OPP_HESITATE_PUSH:'One finger rises. One more throw.',
  OPP_HESITATE_BANK:'A gloved palm covers the dice.',
  OPP_TURN_START:'The black gloves scoop up the dice.',
  PLAYER_IDLE:'The mask turns to you and waits.',
  GRUDGE_TAKEN:'One last look at the die you won.'
};
function reaction(g,cat){
  const a=identity(g),pool=reactions[cat];
  if(!a)return null;
  if(a==='Golgoth')return silent[cat]||null;
  if(!pool)return null;
  const signature=tableTalk[a]?.[cat==='OPP_BUST'?0:cat==='OPP_BIG_BANK'?1:-1];
  if(signature&&!g._heardHere?.includes(signature))return signature;
  const choices=pool.filter(t=>!g._heardHere?.includes(t));
  return choices[Math.floor(Math.random()*choices.length)]||null;
}
// Reuse the regular's parting line slot if their own trick ended the
// match before a quiet turn. House invitations still take precedence.
function outcome(a,won,g,s){
  if(!known(a))return null;
  if(won&&g?._lessonDue&&!g._lessonSaid&&!g._fled&&a===identity(g)){
    const p=s?.regulars?.people?.[a];
    return recognition(a,p?.games||0,t=>!p?.heard?.includes(t)&&!g._heardHere?.includes(t));
  }
  if(won&&g?._dieDue&&!g._fled&&a===identity(g))return oldDie(g);
  return voices[a][won?7:8];
}
function heard(s,g,t){
  const a=identity(g);
  if(!a||!t)return;
  const record=own(s,a);
  if(record?.storyBeat===t)delete record.storyBeat;
  const pending=proposals.get(g),kind=pending?.get(t);
  if(kind==='die'){
    g._dieDue=false;g._dieSaid=true;g._dlgAmbientDone=true;
  }else if(kind==='lesson'){
    g._lessonDue=false;g._lessonSaid=true;g._dieDue=false;
  }else if(kind==='room'&&!g._dlgAmbientDone){
    g._dlgAmbientDone=true;
    const book=s.regulars||(s.regulars={}),cursor=book.room||0;
    if(t===room[Math.floor(cursor/3)%room.length][cursor%3])book.room=(cursor+1)%(room.length*3);
  }
  pending?.delete(t);
  if(t===gesture(g))g._dlgAmbientDone=true;
  if(t===overheard(a,g.rung._news)){
    g._dlgAmbientDone=true;
    if(s.run?.night)s.run.night.reported=true;
    delete g.rung._news;
  }
  g._heardHere=[...(g._heardHere||[]),t].slice(-16);
}
function canSpeak(g,cat){
  return identity(g)&&quiet.includes(cat)&&(g._lessonDue||g._dieDue||!g._dlgAmbientDone&&
    (identity(g)!=='Golgoth'||g.rung._visit?.invite&&!g.rung._visit.invite.hosted));
}

// A single optional strip on the current portrait. A slow or absent file
// leaves the original portrait intact. A reaction takes precedence over speech.
// Painted eye anchors in a 92-unit square: resting, talking, pleased, startled.
// Scale follows the skull and muzzle, never a hat, ear or open eyelid.
const frames={
 Corbin:[[41,31,.96],[36,36,1.1],[38,33,1.09],[32,36,1.06]],
 Dunstan:[[39,36,1.02],[47,49,1.26],[45,44,1.12],[42,45,1.15]],
 Eira:[[62,34,.99],[48,42,1.08],[46,38,1],[49,42,1.08]],
 Golgoth:[[62,17,.98],[53,35,1],[48,34,1],[43,35,1]],
 Krox:[[64,12,1],[63,32,1.13],[62,31,1.11],[69,30,1.08]],
 Mudge:[[42,7,.98],[52,30,1.1],[47,28,1.08],[48,30,1.06]],
 Nebb:[[64,21,.97],[55,38,1],[54,36,1],[52,39,1.02]],
 Nell:[[51,46,1.29],[50,38,1.15],[49,37,1.13],[45,35,1.11]],
 Nix:[[59,11,.96],[45,31,1.06],[43,29,1.06],[42,33,1.04]],
 Osgood:[[31,33,1],[43,43,1.1],[41,39,1.04],[47,42,1.08]],
 Pell:[[54,10,1],[42,34,1.06],[41,35,1.05],[38,34,1.03]],
 Poll:[[44,26,1.14],[50,37,1.11],[48,35,1.12],[46,38,1.1]],
 Rask:[[61,36,1.07],[52,40,1.1],[50,38,1.06],[47,37,1.08]],
 Regis:[[53,42,1.08],[58,46,1.17],[54,40,1.08],[49,40,1.08]],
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
  face.art.style.opacity='';
  face.art.style.transition=face.oldTransition;
  for(const node of face.layers)node.remove();
  face=null;
}
function mount(a,node,art){
  if(!known(a))return;
  clear();
  fitRest(a,art);
  // Keep each crop locked to the eye line. Swapping the background
  // position of a visible sprite made the nose jump across the ring.
  const image=new Image(),layers=[];
  const f=face={a,layers,art,image,index:-1,oldTransition:art.style.transition};
  image.onload=()=>{
    if(face!==f||!node.isConnected)return;
    for(let i=0;i<3;i++){
      const layer=document.createElement('span'),{x,y,k}=framing(a,i+1);
      layer.style.cssText='position:absolute;inset:0;pointer-events:none;display:block;opacity:0;'+
        'background-size:300% 100%;background-repeat:no-repeat;transform-origin:0 0';
      layer.style.backgroundImage='url("'+image.src+'")';
      layer.style.backgroundPosition=(i*50)+'% center';
      layer.style.transform='translate('+x+'%,'+y+'%) scale('+k+')';
      layer.setAttribute('aria-hidden','true');
      layer.className='patron-expression';
      layers.push(layer);node.appendChild(layer);
    }
    f.ready=true;paint(f);
  };
  image.src='assets/fark/regulars/'+a+'.webp';
}
function paint(f){
  if(!f.ready)return;
  // A brief dissolve softens the cut without moving or stretching the
  // portrait. Never animate a change of crop or uncover the empty disc.
  const still=typeof _quietMotion==='function'&&_quietMotion();
  const index=still?-1:f.index,transition=still?'none':'opacity '+(index<0?115:74)+'ms ease-out';
  const show=(el,on)=>{
    el.style.transition=transition;
    el.style.opacity=on?'1':'0';
  };
  show(f.art,index<0);
  f.layers.forEach((el,i)=>show(el,i===index));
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
function hush(){if(face?.index===0){clearTimeout(face.timer);face.index=-1;paint(face);}}
return Object.freeze({identity,roster,seat,destination,sit,persona,tell,table,dress,deal,bringDie,banked,discardDie,paid,priceRoom,stake,bonus,houseRound,rematch,hint,finish,claim,learn,
  setting,gesture,line,reaction,outcome,heard,used,canSpeak,fitRest,reply,mount,clear,pose,hush});
})();
if(typeof module!=='undefined')module.exports=FarkRegulars;
