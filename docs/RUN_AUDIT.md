# Fark · Difficulty, luck and the cost of a run

For the current rules and results see [build balance](BUILD_BALANCE.md). This earlier audit records the baseline and model limitations.

Can a player shape a run through the shop, opponent choice and the decision to push, while a spectacular throw or a bust can still turn the table?

## Running the current model

Use the game checkout that matches the audit tool. Run `node tools/run-audit.cjs steady 320 steady.json 873425` and repeat with the same seed offset for other strategies. The output groups the eight tables under `nights`. Separate streams keep the starting conditions comparable, although different decisions change which dice are rolled later.

| Strategy | Behaviour |
|---|---|
| steady | Bank at 500 points or with at most two dice left |
| sweeps | Same thresholds, with another roll after clearing all dice below 2,000 points |
| push | Bank at 800 or with one die left, with the same Hot Dice exception |
| enchanted | Steady banking, buy Quicksilver, Ward, Snuff, Fog and Snare for preferred materials |
| trophies | Steady banking, take and use each of the seven boss rewards available before the finale |
| builder | Favour Amber, pairs and face changes, shop for marks and keep selected boss cards |
| dash | Favour Starstone, longer turns, aggressive banking and Hot Dice |
| guard | Favour Silver, interference, short turns and insurance |

All strategies can receive marked dice through normal rewards and marked shop stock. Enchant buyers use the live price and drawn face. The simulation records gold staked, stakes lost, mark purchases, marked prizes and activations separately. Cards, trophies and target selection are scripted strategies. A player may make different choices about protecting marks, changing builds and passing on an offer. The model excludes manual Trade and Break purchases, timing and input mistakes, and progression across runs. The current simulator chooses a pair for Transmute and excludes the starting face on Steady Hand. Both sides use the same lane logic and the same visible targets for the 12 active cards in `FarkRivals.choose`. It models one discretionary hand play per rival decision. Additional Reroll enchants, rescues and triggered effects can fire independently. The strategy scripts approximate judgment calls, including when to accept risks. None of these simulations measures how enjoyable a run feels.

## Rival actions and enchant check

Run `node tools/run-audit.cjs steady 520 steady.json 165500` for each strategy in the table. The 4,160 runs covered 116,086 matches. Rivals activated all eight enchants through normal play. These counts measure how often the strategies used them, including repeat uses in a match.

| Strategy | push | dash | steady | trophies | enchanted | cautious | guard | builder |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Clears out of 520 | 203 | 160 | 102 | 90 | 82 | 74 | 43 | 21 |

| Rival enchant | Reroll | Fog | Break | Snuff | Gold | Snare | Ward | Trade |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Activations | 3,120 | 1,522 | 1,503 | 1,490 | 1,466 | 1,439 | 993 | 828 |

Among runs that reached each boss, the player won the first attempt 60%, 64%, 68%, 64%, 52%, 54%, 63% and 36% of the time in table order. The sample shrinks from 4,146 attempts against Grog to 1,199 against Ambrose. These are conditional rates. A strong preference for Pickpocket is common to several strategies. The `varied`, `variedPush`, `variedGuard` and `variedTrophies` policies assign three favourites per run to check how sensitive the results are to the hand.

For matched single-card comparisons, run `node tools/card-impact.cjs 950 1 cards.json o 33100`. Switch `o` to `p` for the player and change the tier to 2 or 3 for upgrades. Each card and the empty hand start from the same deals. The two seats have different banking policies and different activation choices.

## Earlier balance check before Collision

240 runs per strategy with seed offset 873425. The mixed builder prioritises Jade after two Amber dice and caps enchant purchases at two. The noShop player can take prizes but skips the shop.

| Strategy | Gauntlets won out of 240 | Median gold entering table 8 among survivors |
|---|---:|---:|
| push | 138 | 1,997 |
| sweeps | 111 | 2,066 |
| dash | 108 | 868 |
| steady | 73 | 2,040 |
| trophies | 72 | 822 |
| pairBuilder | 54 | 887 |
| guard | 50 | 1,107 |
| enchanted | 37 | 1,133 |
| builder | 23 | 637 |
| noShop | 21 | 4,228 |

Changing just the Hot Dice decision from steady to sweeps improved clears by 38. The mixed builder won 31 more runs than the Amber specialist, though the two strategies differ in shopping as well as dice choices. Aggressive play still leads. Compare players' actual banking decisions and losses before making another change to the opening curve.

## Historical results

The following comparison and reproduction instructions document the earlier rules and model. Run those commands from the corresponding historical checkout.


I compared the previous game (`4b54242`) and this build over **16,000 simulated campaigns, 433,738 matches**. Eight policies each ran seeds 0–999 on each build. A campaign ends on the last heart or the eighth boss. These are strategy comparisons. They do not estimate the fraction of real players who will finish Fark.

| Policy | Old clear | New clear | New median matches | Bust per turn | Bank 3,000+ per turn |
|---|---:|---:|---:|---:|---:|
| Cautious, bank at 300 or ≤3 dice left | 38.9% | 42.1% | 33 | 6.52% | 4.77% |
| Steady, bank at 500 or ≤2 left | 44.4% | 48.9% | 34 | 8.51% | 4.91% |
| Push, bank at 800 or ≤1 left and chase sweeps until 2,000 | 58.8% | 65.9% | 34 | 14.59% | 7.89% |
| Steady, take the cursed seat first at zero wins | 35.5% | 39.2% | 24 | 11.46% | 4.27% |
| Steady, no shop | 9.5% | 9.5% | 25 | 15.17% | 1.62% |
| Steady, skip the optional boss purse | 36.6% | 41.4% | 32 | 9.37% | 3.95% |
| Steady, buy no Starstones | 28.5% | 36.7% | 32 | 8.29% | 3.84% |
| Steady, stop buying at one equipped Starstone | 36.5% | 46.3% | 34 | 8.41% | 4.61% |

**Luck is doing real work.** The push player loses 10.24 million unbanked points to busts across 168,931 turns, against 5.55 million across 168,701 steady turns. That exposure pays off with 13,322 banks of 3,000+ versus 8,288. Under the same steady strategy, the 10th and 90th percentiles of campaign length are 11 and 41 matches. These distributions include roster, starter, shop and reward luck as well as dice.

**Watch for an overly reliable push strategy.** The new steady player wins more campaigns while winning fewer ordinary matches (83.5% → 79.3%). The bottleneck moved and fewer builds stack stars. The number of 3,000+ banks fell from 7.66% to 4.91% of steady turns. Most of that old advantage disappears when the comparison limits both players to one equipped star (3.64% → 4.61%). Keep the large payouts. Test whether strong players find the middle nights repetitive before adding any more difficulty.

### Where runs end

Steady policy. First attempt is conditional on reaching the boss. Exits include running out of hearts in the room or against that boss. Gold is the median on entering the night before shopping, rounded to whole gold.

| Night | Entered now | First attempt old | First attempt now | Exits old → now | Gold old → now |
|---|---:|---:|---:|---:|---:|
| Grog | 1,000 | 61.2% | 61.4% | 95 → 82 | 100 → 100 |
| Mabel | 918 | 67.4% | 64.2% | 69 → 60 | 640 → 540 |
| Finnick | 858 | 70.4% | 68.1% | 57 → 88 | 1,002 → 758 |
| Corvus | 770 | 94.4% | 68.9% | 2 → 52 | 1,255 → 954 |
| Brutus | 718 | 88.8% | 81.5% | 10 → 19 | 1,641 → 1,351 |
| Aldric | 699 | 31.9% | 71.4% | 288 → 50 | 2,466 → 2,216 |
| Whisper | 649 | 74.7% | 45.5% | 33 → 145 | 3,404 → 2,470 |
| Ambrose | 504 | 90.1% | 78.6% | 2 → 15 | 5,971 → 4,144 |

Aldric turned off the player's special materials and kept his own Jade and Starstone. **Still Waters now applies to both sides.** Aldric brings loaded faces and tier I Retort and Reprisal. His Silver rolls evenly too. Corvus brings a Starstone in place of one Flint, so his score can put pressure on someone who wants to keep paying the 5g toll. No changes to the number of lives, boss targets, dice odds or forced outcomes.

Whisper now has the most exits. Kindred rewards two enchants, and these policies never shop for enchants. A suitable follow-up is to play the same late-game hands with and without two useful enchants, and separate Royal Seizure from the random opening bonus. The last boss is still easier for the survivors. Be wary of comparing two nights as if the same players reached both.

### Economy and builds

* In 20,000 fresh seeded shelves, **7,848** offered a die for 100g. At 120g, 14,797 had an affordable item. Lead appeared on zero first shelves. The new opening shop has Iron in all 20,000. Lead and Flint can rotate in and ordinary stock gets a slot on later nights. Existing rolled shelves and remaining stock are preserved. A purchase still competes with paying a stake. After spending, 72% of simulated first-night visits still show nothing affordable, down from 80%.
* The shop now sells **one Starstone per new run**. A starter or a die won from a rival can still add to it. A scoring star keeps its full +500. This leaves the rare stack possible. In a controlled first match, two stars alone won 905/1,000, one won 810 and a bone hand won 462.
* The optional boss purse pays 400g. Base boss winnings and the heart recovery are unchanged. Cash for skipping a draft keeps the existing 75% calculation and floor with a 150g ceiling. The model skips 61.5% of all drafts, and leaves money unspent. That is a reason to measure how humans use enchants and inventory before making gold scarcer. Negative gold from First Strike can no longer generate a negative stake.
* New drafts exclude a card whose required die is missing from both equipment and inventory. In the steady runs, 1,282/21,249 old offers contained a missing Jade requirement, versus 0/21,903 now. Patron hands get checked after budget restrictions. Some later patrons show a compatible passive. Eligible drafts have a 40% chance to consider a partner for equipped dice. Only an ordinary, unprotected choice can change. The final cards are still random.
* A patron's preview names the guaranteed choice or upgrade and links to the card. The house occasionally adds 25g to a close rematch and sets out bread and ale. It happened in 33 of the 20,541 steady patron matches. Twill, Remny, Rask, Ferrand and Nell have specific opening decisions in eligible rematches. The usual last-turn and score-pressure safeguards take priority.
* Hot Dice pays +250, +500, then +750 per subsequent sweep in the same turn. The bonus is at risk until banked. The push policy reached a second sweep on 920 turns, about one in 184. The chance to chain was never increased by modifying rolls.

## Controlled checks

Each row replaces one of six Bone dice. These are exact counts over face slots, including the duplicate slots on loaded dice and Silver. Mean is the game's best immediate roll score plus any bank bonus for a scoring Starstone, before card effects. A sweep uses every die in that scoring result. No shatter, drag, opponent, further throw or bank restriction is included.

| Die | Cost | Blank | Sweep | Mean |
|---|---:|---:|---:|---:|
| Bone | 0 | 2.31% | 10.11% | 442 |
| Iron | 100 | 1.74% | 10.53% | 452 |
| Silver | 120 | 1.74% | 10.46% | 457 |
| Flint | 150 | 2.31% | 10.11% | 448 |
| Amber | 180 | 2.31% | 10.11% | 481 |
| Lead | 200 | 1.74% | 10.53% | 459 |
| Obsidian | 500 | 2.31% | 10.11% | 442 |
| Starstone | 700 | 2.31% | 10.11% | 710 |
| Vagabond | 700 | 2.31% | 10.11% | 442 |
| Jade | 750 | 1.74% | 11.08% | 489 |
| Jade II | 1,800 | 1.74% | 13.66% | 510 |

Flint has two 4s. A single Flint among five Bone dice did **not** increase overall triple frequency. Its description now names the specific trade. Jade II has a clear sweep advantage. The price of Vagabond relies on positioning. Obsidian's 6% shatter gives a nominal 60 points per exposed roll before losing the die and risking the turn. That is a different gamble from a constant flat bonus.

**First ordinary opponent.** Each loadout played the same 1,000 encounter seeds with steady banking. Starter pairs won 81.6% with Starstone, 70.6% with Amber, 69.2% with Vagabond, 55.3% with Obsidian and 52.9% with Silver. In the new full campaign the corresponding clear counts were 115/186, 87/186, 115/206, 76/201 and 96/221. Opening power and staying power differ.

| One tier I card on six Bone | Won / 1,000 | One tier I card on six Bone | Won / 1,000 |
|---|---:|---|---:|
| Vanguard | 664 | Transmute | 654 |
| Pickpocket | 583 | Retort | 533 |
| Double or Nothing | 515 | Fool's Gold | 514 |
| Tamper | 498 | Steady Hand | 496 |
| Powder Keg | 491 | Reprisal | 491 |
| Slow Cook | 487 | Encore | 484 |
| Short Fuse | 475 | Falling Star | 471 |
| Stargazer | 469 | Preserve | 441 |

The cardless control won 462 times. The policy eagerly preserves a scorer, losing a free die. Test more selective play before buffing Preserve. Jade alone won 529, Jade with Bloom 681, and Jade with Cultivate 542. Starstone with Falling Star won 830. The handful of points separating low-ranked cards is inconclusive. Near 50%, 1,000 independent trials imply about ±3 percentage points of sampling uncertainty for a single rate, before modelling error.

## Scope and reproduction

The harness imports the game's live catalog, face tables, patron generation, legal scoring, family recipes, rival choice, bank, rescue, handback, roster, purchase and draft functions. It models the turn loop separately, with seeded streams for each encounter, side, turn, effects and choices. It has no access to a player's save. Policies share starting seeds. Once choices differ the same seed can produce different opportunities.

The starter is uniform across the five pairs, equivalent to choosing randomly from a uniformly sampled offer. The player takes the highest immediate keep including scoring stars, allows game constraints and winning banks to override thresholds, uses a fixed card priority and visits the shop after the opening match, buying at most one preferred upgrade before each match. The shop buyer prioritises Starstone, Jade II, Jade and Lead. A non-purse reward is assigned no tactical benefit. The model estimates rival expected value with 44 samples per hand size rather than the browser's 300. Targeting, lane movement, charge use, interruption timing, wild growth, keep choices and turn-end exceptions are approximations. The model excludes enchanted builds, carried badges, tavern contracts, optional die wagers, persistent cross-run progression, and input or reading errors. No hidden adjustment to the live dice is used.

Run with Node 24 in a trusted checkout. The last argument after the JSON path is an optional starting seed for campaigns.

```sh
node tests/campaign.cjs
node tools/run-audit.cjs steady 1000 steady.json
node tools/run-drills.cjs stock 20000 stock.json
node tools/run-drills.cjs faces 1 faces.json
node tools/run-drills.cjs cards 1000 cards.json
```

Repeat the campaign command with `cautious`, `push`, `curse`, `noShop`, `noPurse`, `single` and `noStars`. For the baseline, set `FARK_RULES_ROOT` to a trusted checkout of 4b54242 and run the same current tools. The regression tests target this build and should run with that variable unset.

**Browser check.** A scripted sequence of four straights produced roll previews of +250, +500, +750 and +750. Three rerolls added 1,500 and the bank paid 7,500. The next turn reset to +250 with zero carried bonus. Ordinary and cursed patron panels opened and the upgrade text led to the matching card at 390×844 and 320×568 in Edge emulation. Physical iPhone and human difficulty checks remain open.
