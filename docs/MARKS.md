# Match effects

The scoring and turn engines own the outcome. The painter receives a committed receipt or the result of an accepted action. Never use a visual callback to consume a charge, grant points, or decide a roll.

## Adding an effect

1. Put the material, family card or brand in the maps in `assets/fark/marks.js`. Give it a recognisable silhouette at phone size. Reuse an existing material motif for related abilities.
2. Emit it from the first point where success is known. Card actions use `_familyCue` after a charge is spent. For a targeted action, this is the confirmed pick. Keep bonuses read the scorer's actual indices and the family receipt after preview. Bank bonuses read the settlement. Double or Nothing keeps the separate coin reveal.
3. Capture projected bounds before removing a die. Use a live getter when the art must travel with a reroll or survive a card redraw. Snuff uses the lane renderer's vacant seat. Skip missing or hidden anchors.
4. Keep the artwork independent of random gameplay streams. Draw in local coordinates around a 48-unit die. Test both the moving version and a single still at 45 percent progress. A shared surface exists only while effects are active. The match clock pauses playback, expires stale turns and removes the surface at exit.
5. Run `node tests/marks.cjs` from the project root. The test checks the roster, resolves actual hands, and exercises the drawing paths. Also check the event in a live match. A drawing test cannot tell whether the right card or die was visible.

## Scope

The family roster here is the in-hand set. The old Vanguard aliases use Vanguard. Pre-seat wagers, tavern purchases and run modifiers keep their own presentation. Legacy card events still use their existing cues unless explicitly mapped. Bone, Iron, Flint, Lead and retired Ruby have no special trigger. Silver and Lucky get a small reflection on a characteristic scoring face. Boss relics share shatter, Ward and scoring paths where appropriate.

For manual checks, try a wild Jade plus two matching dice including Amber, two adjacent relic awards, and a branded face alongside a scoring face. Open the menu during a reroll, then leave and resume. Check that cancellation, duplicate Ward, a refused lane and a score preview create no extra reward.

## Timing and placement

Resolve roll promises before starting either throw queue. Stargazer maps a face to each lane and Honeytrap takes precedence on the first free die. Keep the promised values intact while the player changes their selection. The landing callback shows the honeycomb only if the same die landed on the promised face. It must never roll or redraw a second time. The roll adapter test checks both save formats, every free, kept and frozen lane combination, and a stale turn.

Tithe stores a separate receipt for every die. Combine only the visible gold label for the same actor, turn and roll in the same tick. Use the actual score text bounds when the flag has a zero-height container. Leave space under the numerals for the landing.

Check the table at 375 × 568 and 390 × 780 with three rival cards, six forecasts and a long speech bubble. Both turn prompts use the fixed throw line. If space runs out, the speech bubble yields to the prompt. The rival fan can contract while a forecast is visible. Reroll and check that the fan returns to full size and the old previews disappear.
