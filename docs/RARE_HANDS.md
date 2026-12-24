# Fark scoring and balance

## What players need to know

Regular Farkle hands still pay their usual values. Each extra matching die beyond three doubles the set. Clearing the row and choosing another roll adds 300 to the turn for either side. Banking instead skips that bonus. A bust still risks the turn.

The separate list of named material combinations is gone. A straight, two triples, three pairs or four to six of a kind earns a label showing the value of the keep. There is no second payout for a particular arrangement or mixture of materials.

| Die | Price | What changes |
| --- | ---: | --- |
| Iron | 60 | An extra 5 replaces the 3 |
| Flint | 100 | A single 4 scores 100 |
| Silver | 150 | 1 and 5 each have twice the weight of the other faces |
| Vagabond | 150 | Drag it to another slot |
| Lead | 200 | An extra 1 replaces the 6 |
| Obsidian | 300 | A 6% chance to shatter for 1,500 at risk this turn. Returns next match |
| Amber | 450 | Doubles three or more alike that include it |
| Jade | 650 | A 6 can count as any face, including a natural 6 |
| Starstone | 900 | Score the die and bank for an extra 400 |

Amber doubles a given payout once. Two triples share a single 2,500 payout. A second Amber improves the chance of involving one in a group. It cannot quadruple that payout. Jade takes the best legal face automatically. Existing higher Jade grades keep their identity in saves and use the same rule.

Break always gives 600 for giving up another eligible die for the match. It works on plain Bone too. A natural Obsidian shatter has its own payout. One enchant per die remains the limit.

Vanguard always rewards the leftmost die. Short Fuse always starts on roll three. Ranks increase the reward. Preserve, Powder Keg, Honeytrap, Sleight and Steady Hand increase uses. Tamper breaks one card and has one rank. High Table has the same gold multiplier against all patrons. Corvus charges up to 5 gold per roll until the purse is empty.

## How large turns happen

Five 1s and a Jade 6 make six 1s for 8,000. If one of the 1s is Amber, that same set scores 16,000. Neither die checks for the other. With ordinary Bone alone the six 1s occur once in 46,656 initial throws.

Exhaustive weighted six-die enumeration from `node tools/rare-audit.cjs`. Empty slots are Bone. The percentages describe a single throw before cards, enchantments, a bank, shattering or a follow-up roll. A sweep means a valid keep of all six.

| Dice | Bust | Sweep | Score at least 3,000 |
| --- | ---: | ---: | ---: |
| Bone only | 2.315% | 10.108% | 0.073% |
| Iron, Flint and Lead | 1.022% | 11.360% | 0.126% |
| Amber | 2.315% | 10.108% | 1.417% |
| Jade | 1.736% | 16.484% | 0.131% |
| Amber and Jade | 1.736% | 16.484% | 2.311% |

## Campaign checks

Each row uses the same 1,000 campaign seeds, 0 through 999. The prior version is a460c56. The older shopping preference favours Lead and Silver over Amber. The revised one favours Amber over those two and Flint over Iron. This changes the simulation policy only. The game never makes these purchases for a player.

| Build and policy | Run clears | Busted turns | Banks of 6,000+ per 1,000 turns | Banks of 12,000+ per 1,000 turns |
| --- | ---: | ---: | ---: | ---: |
| Prior, steady | 42.5% | 8.27% | 3.02 | 0.03 |
| Revised, steady, older shopping | 34.1% | 8.15% | 3.10 | 0.12 |
| Revised, steady | 39.1% | 10.27% | 8.76 | 0.61 |
| Prior, push | 59.9% | 13.68% | 5.37 | 0.08 |
| Revised, push, older shopping | 54.4% | 14.29% | 5.47 | 0.11 |
| Revised, push | 58.3% | 16.94% | 14.68 | 0.70 |
| Revised, cautious | 37.1% | 8.09% | 8.34 | 0.56 |
| Revised, steady without shopping | 9.9% | 14.18% | 2.58 | 0.10 |

The revised push policy cleared 249 of the 666 runs that reached one heart. Its highest bank was 21,300. The steady policy recovered 211 of 820 runs from one heart. The final boss still had the lowest first-attempt win rate at 42% for steady play. The previous night was much easier at 75%. Watch that jump in human play, along with the value of Amber relative to Silver and the reliance on shopping.

Run `node tools/run-audit.cjs steady 1000` or substitute `push`, `cautious` or `noShop`. Set `FARK_SHOP_ORDER=classic` to compare older buying priorities. The model uses the shipped scorer, progression and bank rules, with scripted decisions and simplified card play. It does not model enchant purchases or human adaptation. Rare counts vary across seeds. Player win rates and perceived clarity need playtesting.

The browser check at 320 × 568 covered a scripted keep, both owners' score calculations, a patron prize and a Break cash-out. It did not run on physical iPhone hardware.
