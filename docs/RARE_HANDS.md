# Fark · Hands worth chasing

Pick the dice you want to score together. You get the biggest matching hand bonus once per keep. The amount is included in the Bank total and itemised in the breakdown. It stays at risk until banked. You can earn another hand on a later roll. This works for either player.

| Hand | Bonus | Score together |
|---|---:|---|
| Six of a Kind | 1,500 | Six matching dice |
| Full Table | 800 | Six scoring dice of different materials. Jade grades count as one |
| Black Sixes | 650 | Three or more 6s including Obsidian |
| Wildfire | 550 | Four or more alike including Amber and a wild Jade |
| Constellation | 500 | A full 1–6 straight with Starstone |
| Crossroads | 350 | Vagabond between two equal faces. All three must score, with no gap in the row |
| Honeycomb | 250 | Four or more alike with Amber |
| Overgrowth | 250 | Four or more alike with a wild Jade |
| Sparks | 250 | Three or more 4s with Flint |
| Loose Change | 250 | Starting on the second roll of the turn, a single 1 and single 5. At least one must be Silver |

These use the scoring groups in the chosen keep. A 1 inside a straight isn't a single. Jade rolling a natural 6 alongside three other 6s doesn't count as wild. A symbol with no points can't complete Full Table. Still Waters suppresses the material bonuses except Flint. Six of a Kind is always available.

The bonus is flat after keep multipliers. Snare cuts the trapped points including the hand bonus. Banking effects such as Double or Nothing still apply, and Hot Dice still works. The existing Rules page lists hands for the equipped materials. A tip on a compatible card gives an example of how to play it. No changes to available faces, random streams, shop odds, legality of keeps or enchant slots.

## How rare?

`node tools/rare-audit.cjs` enumerates the weighted faces of fixed six-die throws using the usual base scorer's keep. Remaining dice are Bone. No cards, movement, shattering, extra throws or deliberately hunting a smaller subset. These are opportunities under those conditions, not observed win rates.

| Equipment | Hand | Throws |
|---|---|---:|
| Six Bone | Six of a Kind | 6 / 46,656 |
| Amber and Jade | Wildfire | 724 / 46,656 |
| Starstone | Constellation | 720 / 46,656 |
| Obsidian | Black Sixes | 1,525 / 46,656 |
| Flint | Sparks | 3,050 / 46,656 |
| Vagabond in lane two | Crossroads | 3,010 / 46,656 |
| Silver, six dice on roll two | Loose Change | 12,320 / 62,208 |
| Silver, Iron, Obsidian, Amber, Starstone, Bone | Full Table | 6,720 / 62,208 |

## Campaign check

Compared with [the previous balance pass](LATE_GAME.md) at dbb3006, 1,000 campaigns per policy, seeds 0–999. The model scores bonuses for either side. It approximates decisions and omits enchant shopping and manual repositioning. The player and bosses have different equipment. These results cannot predict human difficulty.

| Policy | Previous clear | New clear | Bust per turn | Bank 3,000+ per turn |
|---|---:|---:|---:|---:|
| Cautious | 40.3% | 39.5% | 6.63% | 5.72% |
| Steady | 46.6% | 45.8% | 8.60% | 5.75% |
| Push | 60.9% | 57.9% | 14.66% | 9.79% |
| Steady without shopping | 3.8% | 3.3% | 14.90% | 1.91% |

In 170,532 steady player turns, 250 Wildfires and 21 Full Tables were kept, including those later lost on a bust. Rivals got 1,403 Wildfires. Requiring four alike kept Amber-heavy late opponents from earning the combined bonus on ordinary triples. Watch the shop advantage and the late bosses in live play.

Run `node tests/rare-hands.cjs` for positive and negative cases including all ordered Bone throws. Repeat a campaign sample with `node tools/run-audit.cjs steady 1000 steady.json` or substitute cautious, push or noShop.
