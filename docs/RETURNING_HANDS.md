# Choosing a different hand late in a run

On a full hand, the first eligible new tiered card in the reward row now comes at least at the rank of the weakest equipped card. Replacing a higher card can still give up a rank. A natural higher draw stands. An upgrade still adds exactly one rank, and a one-off tavern card stays at one. The art, description and replacement all use the offered rank. The rival still plays their own version.

From the second night, one returning patron per room can bring back a card you won from them if it is still in your hand and can improve. Their card count, signature slot, early active limit and dice requirements still apply. The preview and the reward use the same priority. Passing or changing course is free.

## Paired playtests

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
