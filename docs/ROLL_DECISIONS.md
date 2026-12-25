# Fark · When to press your luck

**Keep the reward for Hot Dice.** Playing on after scoring all six dice produced most of the benefit of aggressive play with very little extra risk across all turns. In the game, the score bar now previews an exact bank, a close finish shows the gap, and a risky throw briefly draws attention to the points at stake. The player still decides. Dice odds, score rules, opponent behaviour, prices and rewards are unchanged.

## What happened over 13,300 simulated campaigns

The model played 391,542 matches. Each strategy ran the same 500 starting seeds. An additional 300 per starter tested its die and card together. A clear means defeating the eighth boss before running out of hearts. Busts and banks of 3,000 or more are percentages of **all player turns**. A comeback is a win in a match where the player began a turn at least 1,000 points behind.

| Approach | Campaigns cleared | Busts | Banks of 3,000+ | Comebacks |
|---|---:|---:|---:|---:|
| Cautious · bank at 300 or ≤3 dice left | 45.0% | 7.6% | 7.3% | 49.4% |
| Steady · 500 or ≤2 left | 51.2% | 9.5% | 7.7% | 51.9% |
| Hold out · 800 or ≤1 left | 56.2% | 16.2% | 7.9% | 55.3% |
| Steady, continue on Hot Dice below 2,000 | 65.8% | 9.6% | 11.2% | 58.4% |
| Hold out and continue on Hot Dice below 2,000 | 67.8% | 16.3% | 11.6% | 61.7% |

These thresholds yield to match-ending decisions, forced actions and card logic. Continuing on Hot Dice raised the steady player's clears from 256 to 329 out of 500. The additional ten clears from pushing on ordinary rolls as well are too few to conclude that this is consistently better. The all-turn bust rates do not measure the risk of any particular reroll.

The steady player came back in 2,818 of 5,426 qualifying matches. Of 78,998 player turns, 1,036 ended in a bust with at least 1,000 already accumulated. That is a good reason to make a large wager visible without suggesting which button to press.

## How the openings compare

| Starting pair | First match won | First night cleared | Campaign cleared |
|---|---:|---:|---:|
| Amber | 68.0% | 95.3% | 56.7% |
| Jade | 66.7% | 93.7% | 55.0% |
| Obsidian | 56.3% | 86.7% | 42.3% |
| Silver | 48.0% | 80.7% | 47.3% |
| Starstone | 67.3% | 91.7% | 58.3% |
| Vagabond | 60.3% | 90.3% | 46.3% |

**Test Silver and Obsidian with people first.** Silver had the hardest opening. The bot only uses Steady Hand on an available non-scoring die when its best keep scores under 500. Obsidian finished least often. The bot arms Double or Nothing readily on eligible banks from 450, even when the safer bank might be better. Both numbers reflect the bot's timing as well as the starter. A useful next comparison would play the same openings with more selective card use.

## Opponents and the shop

| Change to steady play | Campaigns cleared |
|---|---:|
| Choose the cursed seat first at zero wins | 41.8% |
| Seek an ordinary patron offering an upgrade | 50.8% |
| Compare available prize dice by gain over the outgoing die | 51.0% |
| Skip the shop | 14.6% |
| Limit Starstone purchases to one in the loadout | 51.6% |
| Never buy Starstone | 48.0% |
| Protect the starter die in the shop | 45.8% |
| Give the starter card a strong preference | 36.2% |
| Do both | 32.0% |
| Take the first eligible ranked card when it beats the swap threshold | 32.8% |

Going to the cursed seat early shortened the median campaign from 36 matches to 27. Players who never shop give up a lot of ground under this model. Starstone limits apply only to purchases. Prize dice can still enter the loadout.

| Top priority for shopping and prizes | Amber | Jade | Obsidian | Silver | Starstone | Vagabond |
|---|---:|---:|---:|---:|---:|---:|
| Campaigns cleared | 50.6% | 51.2% | 26.4% | 42.4% | 51.2% | 33.6% |

Starstone repeats the steady priority as a control. Prioritising a material changes which dice the bot replaces and when it takes a prize over a card. The rest of its strategy stays fixed. These results cannot isolate the strength of a single die.

| Boss | Steady runs reaching boss | Won first attempt | Runs clearing night | Drafts passed for gold during night |
|---|---:|---:|---:|---:|
| Grog | 500 | 55.8% | 446 | 5.4% |
| Mabel | 445 | 60.2% | 406 | 21.3% |
| Finnick | 402 | 69.4% | 374 | 21.9% |
| Corvus | 374 | 67.1% | 363 | 52.2% |
| Brutus | 363 | 59.8% | 333 | 77.4% |
| Aldric | 333 | 69.7% | 306 | 90.4% |
| Whisper | 306 | 83.3% | 298 | 92.6% |
| Ambrose | 298 | 50.7% | 256 | 98.4% |

## Do late offers stop mattering?

On nights five through eight, the steady player passed on 89.2% of drafts. Two further runs allowed a same-tier or better replacement to fall slightly below the weakest held card in the bot's own ranking. These are internal preference weights. They have no gameplay cost.

| Swap preference | Drafts | Cards replaced | Took gold | Campaigns cleared |
|---|---:|---:|---:|---:|
| Strict | 5,198 | 174 | 4,638 (89.2%) | 51.2% |
| Allow one point less | 5,114 | 1,886 | 2,811 (55.0%) | 47.4% |
| Allow two points less | 5,055 | 2,858 | 1,728 (34.2%) | 45.2% |

The bot's preferences explain much of the apparent stagnation. Try showing the value of an offered card alongside the card it would replace in the existing choice. Check whether players voluntarily change course. Keep the gold option and leave replacements optional.

## Follow-up on Silver and Obsidian

Seven further comparisons ran 2,100 campaigns and 65,851 matches on the original reward rules at a6fa314. Each used 300 seeds per starter and policy. Steady baselines come from the earlier table.

| Starter and strategy | First match won | First night cleared | Campaign cleared |
|---|---:|---:|---:|
| Silver, steady | 48.0% | 80.7% | 47.3% |
| Silver, aim Steady Hand | 51.7% | 85.7% | 49.3% |
| Silver, continue Hot Dice | 59.7% | 96.7% | 70.0% |
| Silver, continue Hot Dice and time both cards | 64.0% | 97.0% | 68.7% |
| Obsidian, steady | 56.3% | 86.7% | 42.3% |
| Obsidian, selective bets | 52.7% | 83.0% | 41.0% |
| Obsidian, never bet | 48.0% | 79.3% | 38.0% |
| Obsidian, continue Hot Dice | 60.7% | 93.0% | 63.0% |
| Obsidian, continue Hot Dice and time both cards | 56.0% | 92.0% | 59.3% |

The clearest improvement came from continuing with a fresh set of dice. Selective timing alone moved Silver by six clears and Obsidian by four in the opposite direction. Neither justifies changing their payouts. The game now explains Silver’s real chance to roll a 1 or 5 when a plain Silver die is eligible. Still Waters suppresses that hint. Double or Nothing shows both possible net changes to the bank when they can be calculated. A preview neither resolves the coin nor spends the card.

Use the current tool with `FARK_RULES_ROOT` pointing to a checkout of a6fa314. Run `node tools/run-audit.cjs aim 300 result.json 0 silver`. Repeat with `wager` and `fold` on Obsidian, then `sweeps` and `readTable` on both starters.

- `aim` preserves unused pairs and tries a loose die, preferring Silver, when a pair is available or at most two dice remain.
- `wager` estimates whether doubling could reach the goal or a bank of at least 450 would still leave the player behind. On a final reply it risks a tie or deficit. The bot uses the current net bank as an estimate. A real flip applies to the pot before transfers.
- `fold` never plays the wager. `readTable` combines both timing changes with the Hot Dice policy.
- [The subsequent reward comparison](RETURNING_HANDS.md) separately tests increasing the minimum tier across the whole offer.

## Scope and reproduction

The audit uses the game's rules with a separate automated turn driver, fixed card rankings and simplified targeting. It does not buy enchants, model learning across campaigns or test whether people notice the new feedback. Common seeds make comparisons repeatable. Choices alter the matches played and the random draws used. Totals include the repeated control, and small differences can easily reflect chance. These figures describe the model, not a forecast of human completion rates.

For the original results, run these commands from the repository root with Node and set `FARK_RULES_ROOT` to a checkout of a6fa314. The last argument in the second group fixes the starting pair. Each command outputs one JSON file per strategy or starter.

```powershell
$policies = 'steady','cautious','pressLater','sweeps','push','curse','scout','chooseDie','noShop','single','noStars','keepDie','keepCard','loyal','first','flexible','roaming'
$starts = 'amber','jade','obsidian','silver','starstone','vagabond'
foreach ($p in $policies) {
  node tools/run-audit.cjs $p 500 "risk-$p.json" 0
}
foreach ($s in $starts) {
  node tools/run-audit.cjs steady 300 "risk-$s.json" 0 $s
  node tools/run-audit.cjs "buy-$s" 500 "risk-buy-$s.json" 0
}
```

Sum turn counters across nights before dividing. Use the last night's clear count divided by the original sample size for campaign clears. Boss first-attempt rates use the number of first attempts at each boss. See [the earlier model notes](RUN_AUDIT.md) for background.
