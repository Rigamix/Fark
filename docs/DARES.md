# Patron dares

A paw reaches across the table with a purse. The patron says what earns it. Keep your dice as usual. The purse lights up when pressing **Roll** would take the dare. You can change your selection as often as you like. If you prefer the points in front of you, bank them. Passing costs nothing.

A dare never takes points from a previous bank. An ordinary bust still risks the points you have yet to bank. When a dare asks for a score, any scoring result on that throw earns the reward. A rescue after a miss can save the turn, but the patron has already taken back the purse.

## The twelve offers

| Patron | What earns the prize |
| --- | --- |
| Grog, Roan, Tam, Rilla, Vess, Ollis | Roll the stated number of dice. Any score wins the purse. |
| Dunstan, Krox, Fenn, Tuck | Give up a made triple by rerolling all three marked dice. Any score on that roll wins. |
| Finnick | Roll the named enchant again on the exact die under the arrow. An ordinary scoring face or the same mark on a different die misses. |
| Mudge, Odo, Rask | Score on the first crossing. Bank for the smaller fare or risk that fare and the turn on one more specified roll. A second score pays the larger total. |
| Nell, Squib, Remny | Score with the stated number of dice. The sealed purse holds one of the two amounts the patron names, with equal odds. |
| Thorne, Pell, Eira, Sil, Nebb | Roll just one die. A 1 takes the prize. A 5 can save the turn but misses the prize. |
| Corvus | Score with the stated number of dice for the quoted total, including the allowance for tolls. Ordinary roll fees still apply. |
| Whisper | Score with the stated number of dice to restore one use of the spent card she shows. |
| Brutus | Roll three of a kind on the third throw. The normal roll limit still applies. |
| Ferrand, Nix | Beat their opening bank. Only the first turn on each side counts, including busts as zero. Ties go to the patron. Winning the match immediately also wins the duel. |
| Regis, Poll | Be first to bank at least the stated amount in one turn. |
| Mabel, Osgood, Twill | Bank at least the stated amount on your first turn without playing a card. Inspecting or cancelling a card is free. A voluntary Fool’s Gold reroll counts as playing a card. |

Opening bets use the existing greeting. Mid-turn bets arrive only when a relevant choice occurs. The bar, practice, the extra boss gauntlet and the separate Ferrand challenge stay clear. A full scoring row never starts a dare. The game does not ask players to forgo Hot Dice.

## Pricing

For an ordinary dare with 1,000 points available to bank, the one- and two-die offers are as follows. The game uses the best visible keep to set a single price, then the patron names the exact throw. Selecting fewer scoring dice cannot turn a last-die prize into an easier five-die bet.

| Table | Two dice | One die | One die, only a 1 wins |
| --- | ---: | ---: | ---: |
| 1 | 150 gold | 225 gold | 450 gold |
| 2 | 175 gold | 275 gold | 550 gold |
| 3 | 200 gold | 300 gold | 600 gold |
| 4 | 250 gold | 375 gold | 750 gold |
| 5 | 300 gold | 450 gold | 900 gold |
| 6 | 325 gold | 500 gold | 1,000 gold |
| 7 | 375 gold | 575 gold | 1,150 gold |
| 8 | 600 points | 800 points | 1,600 points |

Smaller hands get smaller offers. The purse grows again at 1,500 and 2,500 points. Finnick pays 450–650 gold for a repeat. Mudge normally offers three times the first fare for a second score, or four times if only one die remains. If the first crossing clears every die or a winning bank is already available, he pays the first fare and stops.

Gold goes straight into the wallet. Table eight and Spendthrift bosses use extra points on this turn’s bank in place of gold. Those points are shown in the bank preview, stay flat through multipliers and disappear on a later bust. Whisper still gives a card use. The three opening gold contests sit out when the house would take the purse.

## Frequency and evidence

There is at most one offer per match. The next numbered match after a visible offer is quiet. A guest with an opening bet has a one-in-four chance of offering it. Other participating guests have a one-in-two chance of watching for the right moment. A match that never reaches that moment can be silent. A separate draw keyed to the match leaves both sets of dice, card outcomes and rival decisions unchanged.

The January audit replayed 460 seeded starts from the numbered tables with the `pressEnchants` policy. Among 15,239 matches the estimated invitation rate was **21.81%** with the quiet match and **28.03%** without it. In 5,917 of 7,298 qualifying mid-turn positions the bot would have banked. In 3,716 of them at least 1,000 points were available. These are estimates based on the bot’s bank quote and legal keeps. They measure opportunities, not how often people accept, how often they win or whether the campaign is easier.

The audit also tried different rewards against the same wallets and shop stock before each first boss attempt. Before the seventh boss, 50 extra gold made a previously unaffordable purchase costing at least 300 gold possible in 48 of 310 shops. With 250 extra gold it was 169 of 310. The check includes a higher-ranked die, a matching stamp or an enchant for an empty slot. It leaves existing enchants alone.

## Speech at the table

Patron remarks and dares use the same paper in `assets/fark/speech.js`. The tip follows the rival’s pennant. The paper fits under the rule and the fanned cards, or alongside the rule in a short window. A purse, seal or card sits on the right. If the row is crowded, the prize can move up beside the rival’s hand. The printed marker follows its die, including after a lane swap.

Give the speaker one line of plain text. The browser wraps the words in the game font and the outline is drawn around them. Dare amounts stay together. The layout also accounts for the actual dice, Reroll labels, phone insets and rotation. A quieter motion setting keeps the same resting positions. Speech never moves a die, consumes a roll or changes an offer.

## Repeating the checks

- `node tests/dares.cjs` checks invitations, ownership, payout rules and recovery decisions.
- `node tests/settlement.cjs` checks bank calculations and projections including flat prizes.
- `node tools/dare-audit.cjs` enumerates ordinary rolls. `node tools/dare-audit.cjs 460 821381 _Local/dare-audit.json pressEnchants` repeats the numbered-table sample.
- With Playwright available and the game served locally, run `node -r ./tools/quiet-browser.cjs tools/dare-smoke.cjs http://127.0.0.1:8080/fark_proto.html`. The suite uses a disposable muted Chromium profile. Set `NO_GL=1` for fallback dice. For a disconnected session, build with `node tools/offline-build.cjs .` and set `DARE_OFFLINE=1`. Never use a player profile for these fixtures.
- `DARE_ONLY=regular,forge,mark,ferry,rotate` restricts the browser suite to a generated roster, target selection, repeat enchant, return crossing and rotation. Scripted rolls check behavior and are excluded from the frequency estimate.
- `node -r ./tools/quiet-browser.cjs tools/speech-smoke.cjs http://127.0.0.1:8080/fark_proto.html` checks the outline, tail, text, prize, markers and controls against the live table. Set `NO_GL=1` for fallback dice or `SCREEN_DIR` to save reference frames and measurements.
