# The shop and patron dice

See [current balance results](BUILD_BALANCE.md) for the latest shop and buy-in tests. The simulations below describe an earlier release.

The first table puts a choice within reach of the starting 100 gold. Buy Iron for another 5, Flint to chase 4s, or save up. Your starting die still matters. The roll tables, bust checks, scoring and one-enchant limit are unchanged.

## What the player sees

- A new first shelf offers Iron and Flint plus two special materials. Later shelves rotate the basic slot. Stock limits and existing saved shelves still apply.
- A gold diamond in the wood below a patron’s die means you can choose it if you win. No minimum bank. Take one prize from the draft. Opening the preview spends nothing.
- You may take one die per table. The preview names the outgoing die and slot. Any occupied lane can be replaced, including a rare or enchanted die. Drag the prize onto the chosen die or tap the slot and confirm. It costs no gold. The ordinary match winnings stay yours.
- The shop shows the cost of a swap. A tap or drag selects the die to replace. Confirm to buy. A named enchant loss takes priority over a combination hint. Dropping a die on the same material does nothing.
- A die description gives the core ability. The scoring sheet lists bonuses for your actual dice. Match cards, reward cards and the loadout use the same wording. Uses are shown separately. Keep risks visible where the decision happens.

On the enchant shelf, tap any item to see its effect. If you cannot buy it, the offer explains why. The offer names the face before purchase. A new mark can replace a bought one. Existing innate powers stay protected. After buying, the tray shows the numbered mark on the die. See [scoring, timing and costs](LATE_GAME.md).

## Economy

| Die | Gold before discount |
|---|---:|
| Iron | 60 |
| Flint | 100 |
| Silver | 150 |
| Vagabond | 150 |
| Lead | 200 |
| Obsidian | 300 |
| Amber | 450 |
| Jade | 650 |
| Starstone | 900 |

The shop can change its offers once per table for 150 gold. The button appears when affordable and at least one different material is available. It shows how many change and asks for a second tap. The purchase does not replenish stock. Unchanged dice may remain when fewer than four alternatives exist. Shop prices are independent of the values used for theft during a match.

The prize comes from the rival’s actual dice. Exclude owned materials, personal Lucky dice and relics. Offer a swap for an unenchanted Bone, Iron, Flint or Lead, in that order. Basic prizes only replace a lower grade. Accepting the die consumes that table’s allowance. A failed room or boss retry does not reset it. For Keeps has its own wager and payout. Bosses retain their existing reward choices.

Brutus, Aldric and Whisper each pay 400 gold before optional spoils. The extra payout for passing on the draft caps at 75. Corvus takes up to 5 gold per roll, including a bust, and cannot create new debt. A regular seat already accepts an empty purse. The shop's test grant is available in debug mode via `?hsdebug`.

## Spending check after the boss changes

Run `node tools/run-audit.cjs steady 400 results.json 228102`, substituting each policy below. The policies use the same 400 seeds, 228102 through 228501. Gold is the middle purse on entry to the eighth table, among runs that got that far.

| Policy | Completed runs | Gold at Ambrose |
|---|---:|---:|
| steady | 168 | 4,119 |
| restock | 165 | 3,691 |
| chooseDie | 167 | 4,119 |
| noPrize | 162 | 4,035 |
| spend (Spendthrift) | 157 | 875 |
| noPurse | 134 | 1,420 |
| noShop | 52 | 6,703 |

The model buys dice and leaves enchants alone. It normally takes the optional 400 gold at each of the first seven bosses. The noPurse check skips that gold without using a trophy card in its place. It still receives normal winnings. These checks measure how much the bot relies on cash. They leave the value of trophy cards and enchants open, so the late surplus alone offers little justification for reducing payouts.

Run `node tools/shop-smoke.cjs http://127.0.0.1:8080/fark_proto.html` with the game served at that address and Playwright installed. Set `BROWSER_CHANNEL=msedge` to choose Edge. The script checks inspection, cancellation, long labels, purchases, Ward limits and a full tray in a fresh profile.

## Earlier baseline

Run `node tools/run-audit.cjs steady 1000 results.json` from the project root. Substitute a policy from the table below. Seeds 0–999, with separate streams for throws, stock and decisions. The model is described in [the campaign audit](RUN_AUDIT.md). It starts visiting the shop after playing one match, buys at most one upgrade per visit, and assumes the optional boss purse except in the noPurse run. It does not budget for enchants or model every possible card, drag or human decision.

| Policy | Finished out of 1,000 | Played on one heart | Finished after reaching one heart |
|---|---:|---:|---:|
| steady | 425 | 776 | 201 |
| restock | 440 | 764 | 204 |
| cautious | 398 | 799 | 197 |
| push | 599 | 614 | 213 |
| noPurse | 393 | 793 | 186 |
| noShop | 147 | 931 | 78 |
| bare (no shop or die prizes) | 33 | 990 | 23 |
| noPrize (shop only) | 430 | 776 | 206 |

Under the previous steady model at 00d7bce, 2,499 of 3,493 opening-night shop visits had nothing affordable. That fell to 1,544 of 3,499. The median purse on entering night eight fell from 4,137 to 2,344 gold, or 1,749 with restocks. The shopping policy now considers Flint. The comparison includes this change. The restock policy waits for 900 gold and no direct upgrade. It bought an upgrade immediately after 646 of 2,146 restocks.

An earlier prototype required a 2,000 bank or a last heart. It finished 126 no-shop runs and 424 steady runs. Removing that rule helped cash-independent play and simplified the decision. Steady players who buy dice have little need for prizes. Aggressive banking still performs much better in this model despite more busts. Check that spread and late gold balances with players before making further adjustments. None of these are measured player win rates.

Run `node tests/market.cjs`, `node tests/campaign.cjs` and `node tests/rare-hands.cjs` for regression coverage. Browser checks used temporary Edge profiles at 320 × 568 and 390 × 844 with scripted match results. Physical iPhone testing is outstanding.
