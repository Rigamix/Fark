# Fark! — risking another throw

## The decision at the table

For ordinary fair Bone dice without modifiers, one die blanks on 4 of 6 faces. Two dice blank on 16 of 36 outcomes. With six, 1,080 of 46,656 outcomes blank (2.31%) after counting scoring sets and three pairs. These are immediate bust odds, not the probability of losing the rest of the turn. A six-die refill should feel like a break. Keep the +300 and the existing rolls.

Candlelight strengthens over 550 ms at two or one loose dice. The effect stays behind the game pieces and clears on bank or refill. Roll has no countdown. The existing Hot Dice reward still appears.

## Builds and the economy

- Each Amber in a qualifying set adds one copy of the base score. Two Ambers give ×3. Starstone pays 225 on a successful bank. The first die and theft bonuses are smaller.
- Lucky Dip and The Counterfeit each have one play per match at all three tiers. At tier III, Lucky Dip gives a 1 and a second 1 or 5. The Counterfeit copies the number and material until rerolled and adds 150 this turn. Dead Man’s Hand doubles a bank on a 1 or 5 and busts on a 6. Tier III also doubles it on a 3. Ill Omen checks for a bank under 500.
- Enchanted 1s and 5s score as ordinary numbers, including sets. Keeping the face also triggers an eligible mark once per turn. Reroll is a whole-die ability. See [prices and timing](LATE_GAME.md) and [artwork](ENCHANT_ART.md).
- Bone Dry gives both sides Bone dice. You start with 400g for enchants. Opponents replace cards that would require an absent material. This keeps the challenge about playing plain dice. A test granting top-tier cards to the player alone still produced zero clears in 180.
- A seat prices the best currently eligible prize. It never sums mutually exclusive prizes. A cheap seat is reserved, hosted invitations stay free, and a stake cannot exceed the player's purse. The win pot includes the stake. A loss forfeits it.
- Example from tests/market.cjs, table eight with a base of 25g. A Starstone beats a marked Flint for pricing at 805g. After the die prize is spent a first-tier Preserve costs 90g. If Preserve is already tier two the upgrade costs 675g. At max tier there is no premium, so the seat costs 25g.
- One ordinary bargain is reserved when possible. On that seat, a valuable prize adds at most half the premium, with the total capped at twice the table buy-in before doubling. Higher stakes put the purchase decision before the match. The restock control quotes the actual offer before taking gold.

## Earlier repeatable checks

See [the bar and current balance results](BAR_AND_BALANCE.md) for the latest comparisons.

The following comparisons are scripted. They include different play styles and purchasing choices, so a build result cannot be attributed to a single die. No claim about human difficulty or device performance follows from this model.

The run command is `node tools/run-audit.cjs push 480 results.json 720900`. Replace push with a policy below. Each uses seeds 720900–721379. Later events diverge when choices differ. The comparison covers 26 policies and 12,480 simulated starts, including the classic control twice.

| Policy | Clears out of 480 | What to look for |
|---|---:|---|
| steady | 92 | Banks at 500 or with at most two loose dice |
| sweeps | 173 | Same thresholds, takes a six-die refill below 2,000 |
| push | 211 | Banks around 800 or at one loose die, takes refills |
| pushSaver / pushNoStars / pushRestock | 54 / 196 / 211 | Skip the shop, omit Starstone purchases, or use restocks |
| bargain / premium | 222 / 235 | Prefer cheaper or dearer patrons |
| guardPress / pairPress / dash | 295 / 193 / 265 | Silver, mixed Amber, Starstone preferences |
| markedStart / enchanted / pressEnchants | 119 / 131 / 281 | Marked start, steady enchant shopping, pressing with enchant shopping |
| variedPush / dryPush | 185 / 206 | Changing plans, Bone Dry with Ward and Reroll |
| house-classic / house-generous / house-closing / house-vulture / house-high | 211 / 220 / 249 / 190 / 188 | Same push policy for each rule |
| house-deep / house-bone / house-spend / house-collector / house-enchanted | 362 / 147 / 198 / 263 / 267 | Same comparison |

The six-die refill remains rewarding. The next playtest should check whether players notice the advantage without reading a tutorial. Silver performed well, the mixed Amber plan lagged, and the enchant shopper benefited from pressing. Avoid tuning the dice odds from those totals. Check which cards each player actually keeps. In this sample the median purse at table eight was 1,832g for push, 1,068g for pressEnchants and 4,103g for pushSaver. Only players reaching the table contribute to the median.

For a single-card comparison run `node tools/card-impact.cjs 1500 3 results.json p 411000` at each tier. With the default policy an empty hand won 621 of 1,500 matches. At tier III the changes in win rate were +15.5 percentage points for The Counterfeit, +16.9 for Lucky Dip, +14.9 each for Pickpocket and Vanguard, +6.2 for Preserve, +5.9 for Ill Omen and +4.5 for Dead Man’s Hand. These matches exclude the shop, gifts and boss trophies.

For a purchase paired with the same first attempt at a boss, run `node tools/counter-audit.cjs 600 775009 results.json push`. Late means tables four through eight. In 1,460 eligible late comparisons, Break rescued 119 wins and cost 32, a net gain of 6.0 percentage points. Trade gained 0.6 points in a default lane and 6.5 when aimed. Aimed Fog gained 7.1 and aimed Snuff 8.5. Each directed comparison moved the control die too. This estimates the immediate value of a purchase. It does not include lost future purchasing power or Gold’s later income. Several die offers appeared too rarely to rank.

For direct scoring checks run `node tools/mark-audit.cjs` and `node tests/numbered-marks.cjs`. For earlier results see [the prior audit](RUN_AUDIT.md).
