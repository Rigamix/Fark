# Epic cards and boss hands

The five epic prints use the same artwork in the offer, focus view and hand. Glass is generated once per source from the painted dark lines. A low-contrast window reflection sits behind the tinted panes, below opaque seams and the outside rim. Shards use the same layering. The original image remains the fallback for unavailable canvas reads.

## Playing the five epics

Serve the game locally and run `node -r ./tools/quiet-browser.cjs tools/epic-smoke.cjs http://127.0.0.1:8080/fark_proto.html` with Playwright. Set `BROWSER_CHANNEL=msedge` for installed Edge and `SCREEN_DIR` for optional screenshots. The check uses a disposable mobile browser profile. It schedules the rare rewards and seeds the rolls, then uses the game controls. Reward and match setups are independent so each can be reproduced. `EPIC_PART=offers` or `EPIC_PART=effects` runs just that part.

- The Heist shows the highest-tier revealed card you can use and don’t own. Play it before rolling or while choosing dice. Pull the raven out through the top and the stolen card replaces The Heist at its existing tier for the rest of the night. Touch a seam or trinket and you lose The Heist. Your rival keeps their card. You can lift your finger to pause or get a better grip.
- King’s Ransom doubles a positive purse. Second Sunrise restores one missing heart. Neither spends a card when it cannot help.
- Divine Intervention shows and scores six natural ones. A symbol on the one face returns on that die’s next roll. The test checks the rendered die as well as the score.
- The Last Laugh restarts the same match without another stake or heart loss, even across a reload during the glass break. Fleeing still costs a heart and leaves the card in hand.

Last Chance is an ordinary card with charges. Its separate check rolls a single miss and verifies exactly one automatic retry.

Run `node -r ./tools/quiet-browser.cjs tools/heist-smoke.cjs http://127.0.0.1:8080/fark_proto.html` to play both outcomes by touch. The test reloads during the drag and during the result, checks both players’ cards and the selected dice, rotates the phone, and uses the stolen card. It also checks keyboard controls and an interrupted artwork download. Set `NO_GL=1` for the fallback table or `HEIST_OFFLINE=1` to install the pack and play disconnected. Build the local pack first with `node tools/offline-build.cjs .`.

## Boss reactions

All eight bosses have three matching paintings. The tavern and inspection panel use the same pose. A boss is busy until the player has earned at least half the wins required for a challenge, looks up at that threshold (rounded up), and faces the player when the seat opens. A two-win cursed table can skip the middle pose. A rematch keeps the open seat. The 14 new transparent foregrounds take 1.96 MB combined. Grog's three original poses set the pattern.

Run `node tests/boss-scenes.cjs` to check the assets and progression. With the game served locally, Playwright installed and `BROWSER_CHANNEL` set to an installed browser such as `msedge`, run these checks.

- `node tools/boss-scenes-smoke.cjs http://127.0.0.1:8080/fark_proto.html` sets up each stage directly to inspect both views at three phone sizes, including a lost challenge.
- `node tools/playthrough-smoke.cjs http://127.0.0.1:8080/fark_proto.html` plays from the title through Grog in a fresh browser. Set `TAKE_TROPHY=1` to test the card reward route.

## Five boss hands

Each edit changes one die in one hand. Grog's third hand swaps Amber for Bone because a doubled triple could compound Slow Cook so early in a run. Four bosses had a noticeably easier second hand. Mabel's Preserve and Finnick's Sleight gain Amber, Brutus gains a wild six with Jade, and Whisper gains Starstone. All other hands and the odds on each die stay the same.

Run `node tools/boss-balance.cjs 500 107600` for the comparison. Each strategy plays the same 500 seeds (107600–108099) before and after. At the first visit to each boss in the baseline run, replay the same starting position against the original hand, the revised hand and both unchanged hands using the same random stream. Only the originally dealt encounter advances that run. Separate full runs measure the combined changes. The first five columns of results count player wins in those paired encounters.

| Strategy | Grog 3 | Mabel 2 | Finnick 2 | Brutus 2 | Whisper 2 | Clears out of 500 |
| --- | --- | --- | --- | --- | --- | --- |
| Steady | 219 → 274 of 499 | 346 → 291 of 432 | 338 → 304 of 405 | 273 → 244 of 346 | 219 → 199 of 249 | 196 → 188 |
| Cautious | 220 → 275 of 499 | 336 → 287 of 434 | 327 → 288 of 402 | 260 → 231 of 331 | 206 → 184 of 234 | 184 → 181 |
| Push | 283 → 343 of 500 | 404 → 355 of 469 | 405 → 373 of 458 | 392 → 367 of 431 | 302 → 288 of 330 | 275 → 280 |

For comparison, steady play won 284 and 274 of 499 against Grog's other hands. Across the three strategies, 655 of 1,500 attempts cleared the original gauntlet and 649 cleared the revision. Comebacks after falling 1,000 points behind were 7,598 of 14,737 matches (51.6%) before and 7,742 of 14,953 (51.8%) after. The revised runs included 22,259 banks of 3,000 or more in 213,065 player turns.

Both versions use the live NPC forecast, keep boss specials through retries and follow the same shopping policy. The simulated player takes the boss purse, buys no enchants and has limited card tactics. Treat the results as comparisons between hands. Human difficulty and the strength of late enchanted builds still need playtesting.

## Earlier balance check (historical model)

The earlier build used `node tools/boss-hands.cjs 450`. The same command now tests current hands and updated simulation rules, so counts will differ. For each first encounter, the audit clones the same run for each of the three hands. Each receives the same seed. Only the originally dealt encounter advances the campaign. Wins are player wins. The number reaching each boss can change when an earlier hand changes.

| Boss | First attempts per hand after changes | Hand 1 | Hand 2 | Hand 3 |
| --- | ---: | ---: | ---: | ---: |
| Grog | 450 | 255 | 245 | 197 |
| Mabel | 384 | 254 | 283 | 254 |
| Finnick | 359 | 237 | 297 | 249 |
| Corvus | 332 | 279 | 240 | 284 |
| Brutus | 313 | 243 | 267 | 234 |
| Aldric | 302 | 170 | 165 | 196 |
| Whisper | 262 | 186 | 227 | 196 |
| Ambrose | 259 | 131 | 101 | 110 |

Before the changes, Ambrose's second hand allowed 11 wins in 272 first encounters. Testing the replacement on those same entries gave 105 wins. Falling Star now requires 1,500 points and he pairs it with Stargazer and Preserve. Brutus and Aldric each had a disproportionately easy third hand. Both now carry Retort in that hand.

A separate offer check (`node tools/run-audit.cjs rareOffers 650`, offset 19100 via the fourth argument after an output filename) found 170 eligible runs and 129 offers seen. The bot is not a measure of player win rates. In particular, it does not model enchant purchases or good use of rare cards. Avoid tuning Bone Dry or Enchanted from this sample alone.
