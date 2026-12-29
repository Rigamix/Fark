# At the bar and the eight tables

## New runs

Every New Run starts at the bar, even for a player who has already won. Existing saves in the numbered tables resume where they were. Choose two different regulars to beat out of three, then play the innkeeper. Both seats use six plain Bone dice. No cards, enchanted faces, special dice, stakes, lives, shop or house rules enter these matches. Losses allow a free retry and keep earlier wins. Only first-time visitors see the extra scoring advice.

| Match | Target | Turns each |
| --- | ---: | ---: |
| First regular | 500 | 3 |
| Second regular | 750 | 3 |
| Innkeeper | 1,200 | 4 |

Her win condition is the ordinary scoring race. Beating her opens the shop and leads straight into the original three starter offers. House rules for previous winners start at that deal. Grog remains table one. A reload at the offer preserves the choices. Progress at the bar lives in `run.bar`. The one-time advice flag is `learnedAtBar`.

The counter, innkeeper portrait and two poses are under `assets/fark/tables` and `assets/fark/inn`. The revised wood has a soft falloff. In the central sample, median brightness was 112 in Edge and 113 in WebKit, close to Grog at 96. The old counter measured about 170. The temporary one- or two-die light still clears on deselection. Check it in `tools/lighting-smoke.cjs`.

## Balance decisions

The early gap between an Amber-focused pilot and a defensive pilot was largely about spending and card preferences. Over 480 runs they cleared 213 and 300 respectively. Giving the defensive pilot an Amber preference still yielded 303 clears. Letting the first pilot buy more enchants and stop forcing favourite cards yielded 313. Amber kept its scoring rule.

- Starstone pays 225 on a successful bank. Obsidian still has a 6% chance to shatter for the match and now pays 2,500. A scoring Vagabond adds 100 at either end of the row. Retort takes 400, 550 or 700 by tier.
- Reward offers can recognise repeated materials in the current hand. The player can still change direction. Bosses adapt their card plays to their rule and have a closer spread between alternate hands.
- High-tier sidegrades cost less to challenge than true upgrades. A cheaper seat remains available when possible. Before paying for a restock, players can see the next offer and cost.
- Deep Pockets gives each rival an extra card as well. Bone Dry starts with 400g for enchants. Scoring and mark feedback follows actual payouts. No change to roll odds.

## Simulation checks

The bar and the numbered tables have separate tests. All numbers describe scripted decisions. The bar pilots recognise scoring combinations and cannot measure the time a new person spends learning.

- `node tools/bar-audit.cjs 2400 12760` runs four policies, 9,600 visits including retries. The steady pilot won 75.6%, 68.4% and 60.5% per attempt. Median visit was four matches and 12 player rolls. The 90th percentiles were six matches and 21 rolls. The singles pilot needed five matches at the median.
- `node tools/build-audit.cjs opening 3000` compares plain dice, die only, card only and both on matched first seats after the bar. In the tuning batch of 3,000 per bundle the six starters went from a 58.3–72.4% range to 63.2–68.3%. Amber won 2,004, Silver 1,895, Obsidian 1,942, Starstone 2,049, Vagabond 1,936 and Jade 2,050. Plain Bone without cards won 1,449.
- `node tools/build-audit.cjs house-classic 760 614103` reproduces one series from the last full pass. Substitute any name in the table below with the house- or marked- prefix. Both groups push for the same banking threshold. The second also shops for enchants. Each value counts clears out of 760 starts at the numbered tables.

| Rule | ID | Push | Push with enchants |
| --- | --- | ---: | ---: |
| Classic | classic | 313 | 512 |
| Generous House | generous | 300 | 498 |
| Closing Time | closing | 375 | 533 |
| Vulture | vulture | 300 | 456 |
| High Roller | high | 288 | 400 |
| Deep Pockets | deep | 395 | 477 |
| Bone Dry | bone | 232 | 444 |
| Spendthrift | spend | 314 | 461 |
| The Collector | collector | 390 | 597 |
| Enchanted | enchanted | 372 | 505 |

The 29 series of 760 starts (22,040 total) include these 20 and bargain, premium, dryPush, guardPress, informedRestock, pairPress, pressEnchants, pushRestock and pushSaver. The pressEnchants baseline repeats marked-classic. They share seeds. Treat the results as comparisons, not independent players.

Premium and bargain seats each produced 332 clears. Lost stakes averaged 834g and 649g per start respectively. The informed pilot bought 148 out of 148 late restocks compared with 236 purchases from 805 blind restocks. Watch for over-reliance on enchants and whether experienced players still enjoy repeating the bar.

## Browser checks

`tools/bar-run-smoke.cjs` plays with ordinary rolls and reloads a live hand. `tools/bar-smoke.cjs` uses controlled rolls for losses, retries, saving the offer, shop access and restarting. `tools/gauntlet-smoke.cjs` checks progression with controlled rolls. The browser tests use disposable saves. Edge and WebKit have both covered the bar and lighting at phone dimensions. A physical iPhone remains untested.
