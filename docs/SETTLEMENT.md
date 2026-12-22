# Bank and rescue rules

Run `node tests/engine.cjs` and `node tests/settlement.cjs` from the game root. Both use Node's built-in modules.

## Adding a card

Use `assets/fark/bank.js` for settlement. Add a simple award to the appropriate ordered group in `recipes`. The predicate and value receive the same facts for both seats, including the running total. Keep charges, transfers and other state changes in the planner. Stage writes in the patch or card changes. Pass any random draw into the planner. Never draw randomness, spend a charge or emit a visual from a preview.

Add a test for both seats and the exact boundary where the rule starts paying. If a card persists across turns, check its checkpoint fields in `assets/fark/turns.js` and the match save adapter. Keep runtime callbacks out of saves.

## Order of operations

1. Keep scoring records actual dice, scoring groups and singles. A direct bank includes its pending keep. Three single ones from different rolls do not make a triple.
2. Bank awards use the ordered rules and running pot. Last Call checks the pot after owner awards. Interceptions, handicap rules, later awards and Reckoning follow. Refusal discards the draft. A periodic end-of-turn drain can still apply.
3. Theft can consume an attack without growing the victim's bank streak. A tab holds the pot and defers payment. A bank held on the tab cannot immediately win.
4. A credited bank collects Slow Cook, resolves Double or Nothing and checks Falling Star against the resulting amount. Transfers such as Pickpocket affect saved points separately. The receipt total tracks banked points. The button reflects the net change when known, or the stake before a coin flip. The preview uses fixed draws for alternative outcomes.
5. The match adapter applies one settlement per turn and drives feedback from its result. Late callbacks cannot reopen a closed turn.

## Dead rolls

Wait for the dice to settle before deciding whether a replacement roll or a rescue can claim the result. A continuation refills open lanes. It cannot earn a Hot Dice sweep. A roll cap permits a bank-only rescue only if there are points to bank.

`assets/fark/rescues.js` chooses a claimant and describes the charge to spend. Insurance on a real bust is separate from an ordinary bank. Thick Skin and Aegis each save half, rounded down. Iron Gate can take only the remaining loss. The match adapter still owns animation, lane changes, opponent choices and turn handoff.
