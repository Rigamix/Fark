# Fark · Enchantments and the last two nights

One enchant per die, from the opening night through Ambrose. You can mix effects across the six dice. Ward is limited to one in the whole collection. Two Reroll dice each get one free reroll per turn. When several Reroll dice are available, the button shows the number of the first one from the left.

## What an enchant costs

A symbol takes the place of a random eligible 1 or 5. Keep it to trigger its effect for zero points. Once used, its ordinary pip is available again if the die comes back through Hot Dice. Reroll leaves every pip intact. No weighting changes, rerolled bad outcomes or hidden help for a losing player were added.

| Enchant | Gold | Why take it |
|---|---:|---|
| Gold | 100 | Keep 20 gold even on a bust. Five activations cover the cost. |
| Ward | 200 | Save half the turn on a bust. Provides some cover for a long turn with Short Fuse. |
| Snare | 150 | Halve a scoring keep that uses the opposite lane. Bank to secure the trap. |
| Fog | 175 | Hide the opposite die on the rival's next roll. |
| Snuff | 300 | Take the opposite die away for a whole turn. Consider Ill Omen if you expect a bust. |
| Trade | 200 | Swap with the opposite die for the match. Check the rival's tray first. |
| Break | 250 | Use the skull to break a die. Transmute can bring up the skull. |
| Reroll | 250 | One more chance with that die. Slow Cook rewards keeping the turn alive. |

Card offers can occasionally point to an existing pairing. A pairing hint describes a use of the two effects and grants no extra modifier. The lesson from a beaten patron still takes priority. Kindred works from the first eligible enchant. Gold pays 40, Ward saves two thirds, Snare leaves a quarter, and Fog and Snuff get a second turn. The table explains the relevant effects for the player's dice.

### How much scoring potential does a symbol give up?

All 46,656 opening rolls of six bone dice, no cards. Average best points available on the opening roll before using a power, continuing or banking. The last column counts rolls that can score all six together.

| Symbols | Average best points | All six |
|---|---:|---:|
| None | 441.55 | 4,716 |
| One on a 1 | 390.67 | 3,880 |
| One on a 5 | 405.12 | 3,760 |
| Three on 1s | 317.09 | 2,604 |
| Three on 5s | 347.83 | 2,316 |

The symbol's utility needs to justify those points. The shop now shows the tradeoff before purchase. This calculation isolates the cost. It cannot establish the overall win rate of an enchanted build.

## Risk and the finale

Score all six dice **in one keep** and press Roll to double the Hot Dice bonus. The ordinary chain pays 250, 500, then 750. A full six on the corresponding step pays 500, 1,000 or 1,500. A bonus can still be lost. Banking immediately pays the ordinary score. A zero-point symbol can finish the row for ordinary Hot Dice.

Patrons from night five onward lean into their preferred hands. Whisper's Quiet Decree takes 25% of the first two banks. Ambrose brings Bloom for his Jade dice. His victory screen leads directly to a run recap with a best bank, Hot Dice count, games played and gold. The trophy and renown settle before the transition. Existing runs can only count stats tracked since the update.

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
