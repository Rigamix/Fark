# Match playback

The rules settle the hand and own all draws. Presentation reads the result. A frame callback must never roll, spend a charge, change a payout or decide a winner. Store the next safe turn boundary before leaving the hand.

## Choosing a sequence

- A roll uses the existing turn ticket, the row settlement check and the quiet beat. Opening edits are applied to the rival's faces before the throw. Their rims and card cues appear only when the matching ticket lands.
- A temporary effect uses `_cues.play({duration,valid,start,paint,cleanup})`. Paint receives elapsed milliseconds from its actual start. Returning false releases a finished effect. Use a key for replacement, a track with serial enabled for shared space, and a limit only for disposable queued notices.
- A turn callback uses `_turnLater` with its captured turn or the player and rival wrappers. Use `_afterCenter` for a handoff, response or final result which must wait for the coin. Its minimum runs alongside playback. The optional tail starts once the track clears. A serial track must never wait on itself.
- A paid family action calls `_familyCue(actor,id,slot)` after the cost is committed. A modal choice fires the effect on confirmation. A label resolves its owner again after the hand rebuilds. Use `_effectBounds` for the die's projected hull.
- Save and tithe flights use the actor's side. Controls do not wait for decorative particles. Coin outcomes are committed once and the score display catches up at the last reveal. A response has its full window after the coin leaves.
- A table change clears pending work. Cleanup must tolerate a start that never ran and must not advance the game. The scheduler drops invalid owners, isolates paint failures, freezes on covered tables and caps long frame gaps. Native 3D throw playback and ambient lighting still run on their own render clocks.

## Hot Dice

`hearth.js` samples the ink of the loaded game font, paints shifting bands inside the glyph masks and attaches the tips of fire to their top contours. The heat layer samples only the candlelit wood under the props. A warm wash, embers and the word share the outcome clock. The accessible text stays in the document. With reduced motion or if canvas setup fails, the regular word remains available.

## Verification

Run `node tests/cues.cjs`, `node tests/engine.cjs`, `node tests/settlement.cjs` and `node tests/rolls.cjs` at the repository root.

On a phone-sized table, check a split hand, a paid face change and a cancellation, a full keep into Hot Dice, a dead roll and repeated rescue, a coin paused in the menu and a response after its reveal. Rebuild both card rows with a matching id on each side. Verify that clearing the player's label leaves the rival's label intact. Exit during a toss and confirm the next table has no pending visual or score hold.
