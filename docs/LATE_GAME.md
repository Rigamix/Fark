# Enchantments and the last two tables

A die can have one enchant. A set can have one Ward. You can replace a purchased mark in the shop. Check which die and mark you will give up before buying. Reorder your own dice before sitting down to aim a mark at a particular rival lane.

## What an enchant costs

The seven single-face offers use a mix of 1s and 5s on each table. The shelf shows plain symbols. Tap to see which number is offered before spending gold. That number stays fixed across revisits and reloads. Reroll covers the whole die and has a separate wing control for each eligible die.

Keeping an enchanted number counts the ordinary points and triggers the power if eligible. The print then goes back to pips for the rest of the turn, including Hot Dice. A blocked trap still scores its number. Trade lasts for the match. The same scoring rule applies to both sides.

| Enchant | Gold | Effect |
|---|---:|---|
| Gold | 100 | Keep 20 gold even if you later bust. Five activations cover the cost. |
| Ward | 125 | Save half the turn on a bust. |
| Snare | 250 | If the opposite die scores next roll, halve that roll. |
| Break | 300 | Break a different loose die for 350 points. It stays out through Hot Dice and returns next turn. |
| Trade | 250 | Exchange materials in the opposing lanes for the match. Both marks are cleared for that match. |
| Snuff | 600 | Take the opposite die out for a whole turn. |
| Fog | 450 | The opposing die cannot be used on the next roll. |
| Reroll | 400 | Roll this die again once per turn. |

Under Kindred, Gold pays 40, Ward saves two thirds, Snare leaves a quarter, and Fog and Snuff last a second turn.

### Why just 1 and 5?

On fair Bone dice a 1 or 5 can be kept on its own. It has a one-in-six chance on each throw of that die. A 2, 3, 4 or 6 needs a scoring combination. With the full six dice the chance of keeping that particular other face is 4.94–5.71%, and with one or two dice it is zero.

The base score is unchanged by printing the face. Across 46,656 unassisted opening rolls of six Bone dice, the mean best score before powers is 441.55, and 4,716 rolls can score all six together. Pressing Roll with every available die scoring earns the standard 300 Hot Dice bonus. The current [balance checks](BUILD_BALANCE.md) cover the impact of using the powers.

## Earlier endgame experiments

The historical results below predate scoring marks, current Hot Dice and the revised shop. Keep them only for comparison.

### Simulations

Compared with [the previous balance pass](RUN_AUDIT.md) at `50ac462`. Same seeds 0–999 per policy, same stopping rules. These policies buy dice unless stated otherwise. They do **not** buy enchants. They measure the changed opponents and Hot Dice incentives. See the earlier audit for model limits.

| Strategy | Previous clears | New clears | Median matches | Busts per turn | 3,000+ banks per turn |
|---|---:|---:|---:|---:|---:|
| Cautious | 42.1% | 40.3% | 34 | 6.83% | 5.27% |
| Steady | 48.9% | 46.6% | 35 | 8.78% | 5.41% |
| Push | 65.9% | 60.9% | 35 | 14.85% | 9.27% |
| Steady, skip shop | 9.5% | 3.8% | 26 | 15.03% | 1.77% |

The steady policy saw 1,626 single-keep sixes among 6,026 Hot Dice triggers in 173,299 turns. It reached a second Hot Dice in the same turn 282 times, up from 170 across 168,701 turns. Pushing still wins more often and busts more often. Watch the large gap between shopping and skipping the shop in human playtests.

Of the steady runs reaching each boss, 415/647 beat Whisper on the first attempt (64%, previously 46%) and 298/572 beat Ambrose (52%, previously 79%). Different builds survive to each night. To isolate the encounters, a separate test replayed 2,000 seeds per boss and build version with the same six materials and three tier II cards.

| Fixed hand | Previous player wins | New player wins |
|---|---:|---:|
| Whisper | 577/2,000 | 912/2,000 |
| Whisper when Quiet Decree was drawn | 1.9% of 792 | 41.8% of 792 |
| Ambrose | 1,416/2,000 | 793/2,000 |

These comparisons include all boss hand changes. They are simulations of specific strategies. Human completion rates remain unknown.

### Repeat the checks

- `node tests/late-game.cjs` checks purchases, roll tables, spent charges, duplicate enchants, Kindred, lane effects, Hot Dice and bank limits.
- `node tools/mark-audit.cjs` enumerates unassisted bone throws.
- `node tools/late-audit.cjs 2000` compares the two bosses with fixed equipment.
- `node tools/run-audit.cjs steady 1000 steady.json` runs a campaign policy. Also try `cautious`, `push` or `noShop`. For a baseline set `FARK_RULES_ROOT` to a checkout of the earlier build when running the boss and campaign audits.
