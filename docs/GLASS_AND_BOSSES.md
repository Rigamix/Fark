# Epic cards and boss hands

The five epic prints use the same artwork in the offer, focus view and hand. Glass is generated once per source from the painted dark lines. A low-contrast window reflection sits behind the tinted panes, below opaque seams and the outside rim. Shards use the same layering. The original image remains the fallback for unavailable canvas reads.

## Reproducing the balance check

Run `node tools/boss-hands.cjs 450` from the repository root. For each first encounter, the audit clones the same run for each of the three hands. Each receives the same seed. Only the originally dealt encounter advances the campaign. Wins are player wins. The number reaching each boss can change when an earlier hand changes.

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
