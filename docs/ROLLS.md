# Rolls and interrupted hands

Run `node tests/engine.cjs`, `node tests/settlement.cjs` and `node tests/rolls.cjs` from the repository root. These use Node's standard library. The last suite covers every combination of occupied and marked lanes for one to six dice, plus timing, roll ownership, response saves, opening effects and bank choices.

## Adding a rule

- Put decisions shared by both seats in `assets/fark/rolls.js`. Pass in dice, circumstances and a draw function. Return the changes to play. The match adapter owns animation, labels, charges and callbacks.
- Keep the die's lane when filtering the row. A filtered array index is local to that list. Use `_removeDieAt` or `_oRemoveOppDieAt` to shrink a hand. Replacing a material in place must clear the departing die's growth and reservation.
- The opening effects use working copies. Ghost sets a one, Thumb changes blanks, then Hot Streak fills missing scoring faces. Warm Hands extends the effects that were eligible on the first throw through throw three. A frozen face can satisfy a requirement without becoming a target.
- Run rerolls and reactions inside the active turn. Only the current throw can claim a landing. Rerolling selected faces for a card stays inside that throw. A new throw creates a new ticket. End-of-turn presentation can use a finished scope only until another turn begins.
- Landing requires a visible quiet interval. A hidden page, a long pause or renewed motion interrupts that interval. After 6.5 seconds of visible unresolved motion the existing renderer fallback shows the rolled values for the session. Never draw replacement outcomes to fix presentation.

## Patron decisions

Score legal keeps against the visible row and apply Snare before commit bonuses. Carry Fog through all retries. Repricing cannot spend marks, grow a die or use a card. Record the Snare hit when the final scoring selection is known and spend the attempt even on a miss.

Use the bank planner from [Settlement](SETTLEMENT.md) with the candidate's groups, stars, opening count and chain. Fixed draws cover a possible challenge and a possible coin flip. A held score cannot win yet. A refused pot should be played on if legal. A certain win can be banked even on a sweep. A regular sweep allows the free throw beyond Drill Order. The same personality draws are reused for reevaluation within one throw. The patron has no access to future dice outside explicit forecasts.

## Save behaviour

A ready save records the turn after its starting events. An interruption before banking returns to that point. Keep the dice, effects, marks, money and random streams together. Legacy dice-only saves are accepted. A new checkpoint no longer patches one die into an older score.

After banking, save the response window and refresh it when a response card is used. A resume restores the payment and the remaining card uses. A handoff records the next actor. A decided result records the winner before the animation. Store only data in checkpoints. Do not restore running animations, timers or render objects.

## Browser regression cases

Use an isolated profile with controlled faces. Check both the bank history and the final score.

- Snuff lane four, Fog lane two and Snare lane one. Roll 1, 5, 2, 4, 6. Crown changes the one to three. Fog still hides the five, Snare misses and the rival busts.
- Under Last Call, Snare halves a single one. The rival must continue. Three fives on the next throw make a payable 550.
- With 175 left to win, the rival can finish on a one and Opening Shot.
- Close during Pickpocket, after Tithe pays, after arming Quick Hands, and during a winning bank. Check one payment, one charge and one handoff or result.
- Play Ferrand through the face picker, Hot Dice and a bust. Reload during his reply and check that he finishes the same hand.
