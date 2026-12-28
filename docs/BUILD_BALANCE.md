# Fark! — risking another throw

## The decision at the table

For ordinary fair Bone dice without modifiers, one die blanks on 4 of 6 faces. Two dice blank on 16 of 36 outcomes. With six, 1,080 of 46,656 outcomes blank (2.31%) after counting scoring sets and three pairs. These are immediate bust odds, not the probability of losing the rest of the turn. A six-die refill should feel like a break. Keep the +300 and the existing rolls.

Candlelight strengthens over 550 ms at two or one loose dice. The effect stays behind the game pieces and clears on bank or refill. Roll has no countdown. The existing Hot Dice reward still appears.

## Builds and the economy

- Each Amber in a qualifying set adds one copy of the base score. Two Ambers give ×3. Starstone pays 325. The first die and theft bonuses are smaller.
- Lucky Dip improves its guaranteed face before gaining a second use. The Counterfeit learns the material before gaining a second use. Slow Cook starts on roll two. Stargazer has more peeks, Cultivate grows faster, and Ill Omen has less downside.
- Bone Dry gives both sides Bone dice. Enchants still work. Opponents replace cards that would require an absent material. This keeps the challenge about playing plain dice. A test granting top-tier cards to the player alone still produced zero clears in 180.
- A seat prices the best currently eligible prize. It never sums mutually exclusive prizes. A cheap seat is reserved, hosted invitations stay free, and a stake cannot exceed the player's purse. The win pot includes the stake. A loss forfeits it.
- Example from tests/market.cjs, table eight with a base of 25g. A Starstone beats a marked Flint for pricing at 805g. After the die prize is spent a first-tier Preserve costs 90g. If Preserve is already tier two the upgrade costs 675g. At max tier there is no premium, so the seat costs 25g.
- Ward, Snare, Fog, Snuff, Trade and Break cost less. Later restocks favour one marked die when possible, with half the enchant cost added.

## Repeatable checks

Run e.g. `node tools/run-audit.cjs steady 180 steady.json 165500` and substitute each policy name. Results count completed gauntlets out of 180 starts per policy. All policies reuse seeds 165500–165679. Different decisions change subsequent events. These are simulated choices, not estimates of human win rates.

| Policy | Clears | Comparison |
|---|---:|---|
| steady | 32 | Bank around 500 or at two dice |
| sweeps | 64 | Same, but take Hot Dice below 2,000 when safe to continue |
| push | 64 | 800 or one die, press Hot Dice |
| guard / guardPress | 8 / 57 | Silver, 350 or three dice vs push |
| pairBuilder / pairPress | 20 / 57 | Mixed Amber, steady vs push |
| dashSafe / dash | 5 / 71 | Starstone, 350 or three dice vs push |
| builder / enchanted | 9 / 22 | Amber stacking / enchant shopper |
| bone / dryPush | 27 / 65 | Bone Dry, second policy also buys enchants |
| collector / markedStart / generous | 42 / 16 / 27 | House rules |
| closing / vulture / high / deep / spend | 48 / 28 / 34 / 59 / 27 | House rules |

The strongest lever was taking the refill. Pushing harder on short throws did not increase total clears beyond sweeps on this seed set. Starstone still led the matched aggressive builds. The mixed Amber build produced more huge turns. Watch whether players learn to take the refill without prompting and whether the marked start or early banking falls behind in real play.

In a separate test of 950 one-card matches per tier (tools/card-impact.cjs, player seat, offset 33100), the empty hand won 407. Top-tier Pickpocket won 554, Vanguard 584, Lucky Dip 592, Counterfeit 636, Slow Cook 495, Preserve 453, Stargazer 443 and Ill Omen 414. These scripted matches omit the value of a hand built around those cards. Watch Counterfeit and Ill Omen particularly.
