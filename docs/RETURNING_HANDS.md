# Choosing a different hand late in a run

With a full hand, every new tiered card in the reward row comes at least at the rank of the weakest equipped card, up to that card’s cap. Replacing a higher card can still give up a rank. A natural higher draw stands. An upgrade still adds exactly one rank, and a one-off tavern card stays at one. The art, description and replacement all use the offered rank. The rival still plays their own version.

From the second table, one returning patron per room can bring back a card you won from them if it is still in your hand and can improve. Their card count, signature slot, early active limit and dice requirements still apply. The preview and the reward use the same priority. Passing or changing course is free.

The prize label on a patron previews your guaranteed rank. The card itself shows the rival’s actual effect. With a full hand, tap a new reward to fan out the cards you hold and compare their rules directly on the win screen. Keep Hand goes back to all three rewards. Swap commits the selected trade. Dragging onto a specific slot still trades immediately. A cancelled drag changes nothing.

## From the fifth table

Once the fourth boss is beaten, a full hand gets one opportunity to switch styles when the eligible pool allows it. With two or three cards you play manually, the alternative triggers automatically. With two or three automatic cards, the alternative is a manual play. Fool’s Gold fires automatically even though it has charges.

The first qualifying new card can match the highest tier in hand. This includes the guaranteed card from a patron, so its seat preview uses the same calculation. If the first two draws lack a qualifying card, the final draw prefers an eligible one. The player still sees three choices. The game respects recent offers, promised upgrades, equipment requirements, existing ownership and card caps. A card requiring a die in storage cannot fill the special role. There is no change to dice probabilities, scoring or the gold option.

## After beating Ambrose

The first victory unlocks the two arrows below the starting dice. Older saves with a recorded clear also qualify. New runs default to Classic. The innkeeper offers three die and card pairs. Picking one locks in a single rule for the whole night, across all eight bosses. The tavern shows the active rule under the table number. Practice and the opening lesson keep their normal rules.

- Generous House doubles the Hot Dice bonus to 600 for either player. The bonus stays at risk until banked.
- Closing Time allows five turns per side at regular tables and seven at boss tables. The usual final reply and tie rules apply.

- Vulture gives half the points lost in a bust to the other side, rounded down.
- High Roller counts only the highest single bank on each side. The dealer omits score transfer cards and gives bosses alternatives.
- Deep Pockets raises your hand limit to four.
- Bone Dry gives you only Bone dice. You can still enchant them.
- Spendthrift takes any positive balance on beating a boss, before the boss pays out.
- The Collector starts you with six different dice including your pick.
- Enchanted puts a different enchant on each die at the start.

## Returning bosses and rare draws

Each boss draws one of three hands for the night. The deal excludes the previous night’s hand for that boss. Revisiting a table keeps the same deal. Older saves without a deal use the original boss.

One night in four on average schedules a single epic offer. The earliest eligible table is randomly chosen from two through six. A patron reward must have an open choice. A promised card, upgrade or curse takes priority. Each epic burns after one use. The Heist takes one eligible revealed card, Second Sunrise restores one heart, King’s Ransom doubles your gold, Divine Intervention turns six free dice into ones and The Last Laugh gives you a rematch on defeat.

Last Chance is a regular card. It automatically rerolls the final die if it misses. Its three ranks give one, two or three tries per match.

## Earlier comparison with 6e538fd

This comparison predates the new boss hands, epic cards and seven additional house rules.

Each strategy played 300 campaigns on seeds 0–299 per version. Use the current `tools/run-audit.cjs` for both versions, setting `FARK_RULES_ROOT` to the baseline checkout for the earlier game. The simulator now advances the night and restores the heart before dealing boss rewards, matching live settlement. Both versions use that correction. Each offer is counted against the night of the match that earned it.

| Strategy | Late offers with an alternative at the best rank | Swaps | Gold picks | Clears out of 300 |
|---|---:|---:|---:|---:|
| Steady | 67.7% → 100% | 115 → 116 | 89.2% → 89.3% | 158 → 158 |
| Flexible | 64.2% → 100% | 1,947 → 1,939 | 30.8% → 32.0% | 144 → 147 |
| Push | 69.0% → 100% | 160 → 156 | 89.0% → 89.2% | 205 → 205 |

The alternative appeared in 10,185 of 10,185 sampled full hands on nights five to eight, up from 6,854 of 10,209. The fixed preferences still favour keeping a strong hand. In the baseline, 2,441 of the steady strategy’s 2,815 gold picks came with a fully upgraded hand. These results show a change in available choices. Actual player interest in switching needs a playtest.

On the same seeds the steady strategy cleared 158 Classic runs, 151 with Generous House and 183 with Closing Time. Matches reaching the turn cap rose from 624 of 9,122 in Classic to 2,082 of 9,170 in Closing Time. Treat Closing Time as a shorter variant. The simulation uses fixed decisions and does not measure real play time.

Run `node tools/run-audit.cjs steady 300` and substitute `flexible`, `push`, `generous` or `closing` for the other policies. The optional third argument writes the per-night counters to a JSON file. The two house variants use the steady policy.

## Earlier comparison of all three offers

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
