# Six ways to start a night

Every new run begins [at the bar](BAR_AND_BALANCE.md). Beat two regulars and the innkeeper with plain Bone dice to open the shop and see the three starter pairs. The same three cannot reappear together on the very next run. Reloading before the pick restores the saved choice. There are 20 possible trios. No scoring rule checks the starting choice.

| Die | Card | Decision |
| --- | --- | --- |
| Amber | Transmute | Use the change now or save it for a pair |
| Silver | Steady Hand | Keep a single and try another die |
| Obsidian | Double or Nothing | Decide which bank is worth risking |
| Starstone | Stargazer | See the next roll before risking the bonus |
| Vagabond | Vanguard | Score at either end for +150, or use the left edge for Vanguard too |
| Jade | Bloom | Use a wild six to finish a triple or straight |

The opening die uses one unit of shop supply. A Jade or Starstone start consumes the shop's one copy. Rival prizes still use the usual rules. Existing runs keep their shop stock. A best bank and a full gauntlet win are remembered locally by opening choice, even if the die gets traded away. Earlier saves without a recorded start stay unattributed.

## After a win

The rival's eligible card sits first. Ordinary draws avoid the previous two reward rows. Promised rival cards and cursed upgrades take priority. Tavern cards and For Keeps share a single possible slot so two choices still play at the table. An optional slot can offer an upgrade or support for current gear. The chance of trying that slot is 20% on night one, 35% thereafter and 65% with three cards from night five onwards, provided the rival has not already offered an upgrade or supporting card. Other slots still roll normally. The last draw prefers a new family or can offer a tavern card. Existing caps, Jade requirements and the late For Keeps draw apply.

A card preview shows uses or passive status. Colour stays on the artwork. Only real material requirements appear in the rule. Transmute works on any eligible rolled die. Three 4s pay 400, or 800 if Amber is one of them, regardless of which die changed. The preview shows exactly what an upgrade changes. The player discovers scoring opportunities through play. Switching course costs no special progress.

## Earlier simulation checks

See [the latest balance results](BAR_AND_BALANCE.md) for the current starter comparison.

Run `node tools/run-audit.cjs steady 1000` with each policy below. The model samples starters uniformly, ranks cards and purchases by fixed preferences and uses simplified actions. It does not buy enchantments. The Vagabond policy can now slide the first die aside. The earlier build had five starters. Comparisons include these changes, so they cannot isolate a single rule.

| Policy | Previous clears | New clears | Busts per 100 turns | Banks of 6,000+ per 1,000 turns |
| --- | ---: | ---: | ---: | ---: |
| cautious | 371 | 435 | 7.45 | 9.09 |
| steady | 391 | 466 | 9.54 | 9.34 |
| push | 583 | 627 | 16.37 | 15.76 |
| noShop | 99 | 116 | 13.62 | 2.50 |

A further 1,000 runs with the `loyal` policy, which prioritizes the first card and protects the first material when buying, cleared 317 times. Rigidly keeping the first pair hurt Obsidian, Silver and Starstone most. Those starts rely on timing active cards. Test that decision with players before tuning any payouts. In steady runs the opening material was present on 55% of first attempts at the last boss, up from 42%. The original card fell from 38% to 29%. Either can have been reacquired. The steady player's gold skip rate was unchanged at 57%. The automated player frequently replaces an active card with a high-ranked passive.

The push policy cleared 242 of 615 runs that reached one heart. Its largest bank was 18,450. Its opening choices cleared between 56% and 67%, with 159–174 samples each. These are simulation results, not estimates of human win rates.

Run `node tests/builds.cjs` to check deals, repeat protection, the six companion cards, shop stock, preview values, and 1,800 reward draws. Headless Edge checks covered opening and resuming a deal, each pick, a scripted win, an upgrade claim and end screens at phone dimensions. Physical iPhone performance and player retention remain unmeasured.

## Choosing a patron

Up to four patrons fit on one screen. For five or six, swipe or tap an arrow to browse the same seated guests. No seat is spent by looking. The panel shows a card the patron actually plays. An upgrade arrow on a portrait points to an upgrade already within reach. A cursed seat may add an upgrade alongside the ordinary prize. For Keeps offers a die instead.

New rooms spread prizes between patrons. The first night can substitute one of a regular's favourite playable cards when two seats would otherwise teach the same trick. Later nights keep the hands and their play order. Existing upgrade promises, rematches and equipment requirements take precedence. The choice is saved on the card and is only a tie-break when the player changes their hand.

Ran 400 campaigns per policy with seeds 0 to 399 against 6d0684e and the new deal. The same seeds appear in each policy. Counts below are simulated clears out of 400.

| Policy | Previous | New |
| --- | ---: | ---: |
| Steady | 203 | 204 |
| Scout | 217 | 204 |
| Push | 275 | 278 |
| Flexible | 187 | 181 |

For the steady policy, 250 opening rooms repeated a patron's prize before the change and 12 repeated after. Among 232 final nights reached in each sample, 226 repeated before and 76 after. These are full deals before the first match and exclude extra curse upgrades. Neither human retention nor exact balance follows from these counts.

## Opening room and returning dice

One eligible regular on the first night carries a working die. Their named lucky die stays in place. The player may take the working die through the usual reward choice. A former owner can recognise the die at a quiet moment after a successful bank in a rematch. Recognition requires an unambiguous material. The last opening party also gets a rest on a fresh run, subject to invitations and available seats.

In 300 seeded Amber starts, the featured die was Iron 133 times, Lead 70 and Flint 97. All 30 regulars appeared in that role. The four campaign policies each ran 400 seeds against the previous build and the new deal. Together they cleared the first night 1,466 times before and 1,455 after. Full clears were 867 before and 848 after. The policies share seeds. Treat this as a check for large shifts, not a measurement of player difficulty.

Run `node tests/patron-dice.cjs` for the die selection, claims, replay and recognition checks.

Run `node tests/table-choices.cjs` for saved hands, rematches and reward integrity, and `node tools/run-audit.cjs steady 400` for the campaign model.
