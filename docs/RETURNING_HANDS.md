# Choosing a different hand late in a run

With a full hand, every new tiered card in the reward row comes at least at the rank of the weakest equipped card, up to that card’s cap. Replacing a higher card can still give up a rank. A natural higher draw stands. An upgrade still adds exactly one rank, and a one-off tavern card stays at one. The art, description and replacement all use the offered rank. The rival still plays their own version.

From the second night, one returning patron per room can bring back a card you won from them if it is still in your hand and can improve. Their card count, signature slot, early active limit and dice requirements still apply. The preview and the reward use the same priority. Passing or changing course is free.

The prize label on a patron previews your guaranteed rank. The card itself shows the rival’s actual effect. With a full hand, tap a new reward to fan out the cards you hold and compare their rules directly on the win screen. Keep Hand goes back to all three rewards. Swap commits the selected trade. Dragging onto a specific slot still trades immediately. A cancelled drag changes nothing.

## Comparing all three offers

We tested the new minimum against the [previous strategy audit](ROLL_DECISIONS.md) on a6fa314. Six policies each played 500 campaigns with seeds 0–499, for 3,000 new campaigns and 92,311 matches. Swaps and gold percentages cover nights five to eight. Clears cover all campaigns.

| Strategy | Swaps before → after | Took gold before → after | Clears before → after |
|---|---:|---:|---:|
| Steady | 174 → 236 | 89.2% → 88.1% | 51.2% → 49.0% |
| Flexible | 1,886 → 3,045 | 55.0% → 32.6% | 47.4% → 47.8% |
| Roaming | 2,858 → 3,963 | 34.2% → 14.2% | 45.2% → 46.4% |
| Cautious | 150 → 220 | 89.8% → 88.5% | 45.0% → 45.2% |
| Steady with extra Hot Dice rolls | 223 → 319 | 89.1% → 88.0% | 65.8% → 66.4% |
| Push | 228 → 317 | 88.8% → 87.8% | 67.8% → 68.4% |

The extra choices mattered most for players willing to change cards. Flexible and roaming still require an equal or higher card tier but tolerate one or two points less in the bot’s private card ranking. The strict model still prefers gold on most late nights. These samples give little evidence of a consistent change in difficulty. Differences in survival change the number of opportunities.

Run `node tools/run-audit.cjs steady 500 results.json 0` and substitute `flexible`, `roaming`, `cautious`, `sweeps` and `push`. Use the current audit tool with `FARK_RULES_ROOT` pointing at a6fa314 for the earlier rules. The minimum is applied after drawing the row and spends no extra random draws.

## Earlier paired playtests with one matching offer

Run `node tools/run-audit.cjs steady 200 results.json 6000` and substitute each profile below. Compare to b95277a with the same audit tool and FARK_RULES_ROOT pointing at that checkout. Seeds 6000–6199 per profile. Each campaign has separate shop, room, match and reward streams. The two changes were tested together. A changed pick can alter later opponents and the number of drafts seen.

| Policy | Clears before → after | Card replacements, nights 5–8 | Gold picks, nights 5–8 |
|---|---|---|---|
| steady | 99 → 99 | 38 → 89 | 1919/2151 → 1877/2146 |
| cautious | 89 → 93 | 35 → 74 | 1742/1945 → 1702/1939 |
| push | 125 → 127 | 36 → 87 | 2216/2466 → 2210/2500 |
| loyal | 71 → 71 | 20 → 49 | 1631/1789 → 1600/1775 |
| curse | 80 → 87 | 43 → 75 | 1185/1453 → 1193/1491 |
| noShop | 38 → 33 | 17 → 35 | 718/1075 → 732/1099 |

Late replacements rose from 189 to 409. Gold still dominates. Fixed card rankings favour keeping an established hand indefinitely. The simulator simplifies card play, skips enchant purchases and chooses seats without scouting upgrades. The changes do not establish better human retention or a reliable difference in win rates. Keep an eye on the no-shop route and the gap between aggressive and cautious banking. No change here to roll odds, scoring or boss targets.

A 390 × 844 Edge playthrough exercised actual throws, busts, rerolls and banking. A separate forced win exercised preview, reward focus, replacement and the settled hand. No physical phone test.


## Choosing a seat for an upgrade

A little card with an arrow on a patron shows the upgrade you can win. On ordinary seats this comes from the patron’s hand. If a cursed seat has no matching lesson, one eligible card in your playing hand fills a reward slot. You can still pick the rival’s card or take a different reward. For Keeps uses its own wager. The preview uses no dice rolls and the chosen prize travels with the match.

Run `node tools/run-audit.cjs curse 250 ../cup-after.json 7010` and repeat with `FARK_RULES_ROOT` pointing to a checkout of 6cbf817. Across 250 campaigns per build, the curse-first strategy took 438 of 529 supplemental upgrade offers. Total upgrades rose from 970 to 1,093 and clears from 83 to 93. The comparison uses the same starting seeds. Later decisions can diverge. This suggests a stronger reason to take a risk, with considerable uncertainty about human win rates.

Tests cover 40 tier transitions. In a phone-sized browser a forced victory led to claiming Steady Hand II and retaining it after reload. Opening Whisper’s hidden hand and resuming preserved the two revealed cards, the concealed card and the 3,500-point balance. Physical iPhone testing is still open.
