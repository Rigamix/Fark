# Enchant illustrations

The shop, purchase view, lane markers and moving effects use unnumbered artwork. Only a mark applied to a die carries a number. The eight transparent prints live in [assets/fark/signs](../assets/fark/signs). Each print is 320 × 320. The files under assets/ench_icons belong to a previous set.

| File | How it reads during play |
| --- | --- |
| tithe.webp | A worn coin lifts and spins into three. |
| ward.webp | Two strokes travel along the projected die from its lower edge to the base of the shield. |
| snare.webp | A braided loop tightens. The caught lane shows the fraction it will score. |
| break.webp | An ivory skull lifts, cracks and falls in two pieces. |
| trade.webp | Opposite arrows mark the die. Two little painted dice pass each other, tinted to the materials traded. |
| snuff.webp | Wax spreads under a candle. A brass cap closes on the wick, then lifts to release the smoke. A smoking stub marks the vacant seat. |
| fog.webp | A small drifting bank marks the waiting trap. It settles over the die while its roll is hidden. |
| quicksilver.webp | The silver drop and wings share the face with its number. The same wings mark the Reroll control. |

[hearth.webp](../assets/fark/signs/hearth.webp) contains six 256 × 256 cells. The top row holds the candle, bell and flame. The bottom row holds two banks of mist and a wisp of smoke. Keep the anchors in [inlays.js](../assets/fark/inlays.js) on the wick, the inside rim of the bell and the base of the flame. [play.css](../assets/fark/play.css) uses the same sheet for the resting effects. Reduced motion keeps the result covered without drift. When a symbol changes, update the revision on the image paths in the shop, marker and dice code together.

## Printed faces

[Numbered artwork](../assets/fark/signs/numbered) contains 20 transparent 256 × 256 WebPs. Gold, Ward, Snare, Break, Trade, Snuff and Fog each have a 1 and a 5. Reroll has all six numbers. A wild face keeps its question mark. An offer says which face it will mark in text. The artwork on a standalone sign always stays plain.

Use FarkSigns.faces for a loaded die and FarkSigns.url without a face for a sign. Both dice renderers use the same worn surface before and after a mark is applied. On the table, a quarter turn about the face normal makes the number readable while preserving every corner of the landed cube. A tray uses a common angle for all six dice. Replacing the finish must preserve the throw, scale, lane and touch area.

Short screens use a shallower landing area for every material. The camera projects lane effects at the same adjusted point as the cube. A mark may show the name of the opposing die. Where space is tight, the numbered illustration on the die does double duty and only the target name sits above it. Kept dice stay in their lanes in both renderers.

Run tools/printed-smoke.cjs against the game to compare the projected bounds with and without ink, test 726 poses, inspect the edges of each lane, and check a deferred image load, a tray reopening, a save reload and the limit on retained textures. It also tests the shallowest rolls on 320 × 480, 360 × 560 and 375 × 613 screens, including a live Reroll tap and the score after deselection. Run tools/enchant-smoke.cjs with NO_GL=1 to check that fallback dice hold the line through a scoring keep.

## Image generation prompts

### Enchant prints

Single 2:1 transparent game sprite atlas, 4 columns, 2 rows, eight separate spot illustrations of objects in a medieval tavern dice game. Same hand-painted storybook art direction as the die and bottle in the supplied game artwork. No card frames, no backgrounds. Choose bold little silhouettes and draw them by hand. Broad gouache strokes, warm brown broken ink contours, flat two-tone shadows with a few uneven daubs of light and specks of wear. Keep the natural feel of painting on paper even on the tiny symbols. Readable at 40px. No glows, no plastic shine, no tiny ornaments, no shiny 3D or vector gradients.
Exactly four per row in EQUAL SQUARE CELLS. Each object large and centred in its own square with transparent space on every side. No grid lines, no text, no extra objects.
TOP row from left: (1) a thick tilted worn golden coin with a single embossed four-point star. (2) a front-facing dark teal wooden heater shield, aged brass trim, single simple painted gold diamond in centre. (3) a plump lasso loop of brown hemp rope with the knot at its base, short rope ends. (4) an ivory human skull facing forward, large dark eye sockets, one fine jagged crack at the top, no jaw, no crossbones.
BOTTOM row from left: (5) two chunky hand-painted curved arrows pointing in opposite directions one above the other, top arrow terracotta and bottom arrow verdigris. (6) an old brass candle snuffer bell with a short walnut handle angled up to the right, bell facing down. (7) a low bank of soft, curling slate-blue fog with a warm cream wisp, a distinct sweeping S-shaped brush stroke. (8) one bold pear-shaped liquid silver drop with one small ivory wing to each side. Keep the droplet itself big and round, very easy to read.

### Candle and atmosphere

Create a single production sprite atlas for a cozy medieval dice game, transparent background. Use the reference snuffer and shield for the warm hand-inked illustration style, with more natural brushwork. Exactly six separate sprites, 3 columns x 2 rows on a landscape 3:2 sheet. Keep every painting entirely inside its own equal square with empty space around it, no grids, labels, tiny accessories, surroundings, shadows on ground or lettering. Readable, broad opaque shapes, a few irregular dry gouache strokes, dark brown tapering ink contours, soft warm colors. No glossy 3D or flat vector icons.
Top left: short squat half-melted cream beeswax candle stump with drips, top viewed very slightly from above, one short black wick dead center, NO flame, NO smoke, no holder.
Top center: a golden brass candle snuffer like the reference, its tapered hollow bell points directly DOWN, the bottom rim level and horizontal, with short wooden handle going diagonally up to the right. Just the tool. NO smoke.
Top right: one distinct plump, slightly bent orange-gold candle flame with light buttery core, NO wick, no glow.
Bottom left: a low horizontal rolling bank of smoky blue-grey fog, thick and opaque in the centre with irregular curling broken brush edges, like mist drifting along a table. No outline, no ground.
Bottom center: a second different long, low bank of swirling warm grey mist with smoky wisps curling off the top. Painted loose dry brush feathered edges, no outlines.
Bottom right: one delicate ascending S-shaped ribbon of thin ivory-grey candle smoke, painterly tapered ends, transparent around it. No flame.

### Numbered faces

A single WIDE LANDSCAPE 2:1 TRANSPARENT SPRITE ATLAS for Fark, an illustrated tavern dice game. Four columns by two rows in a precise regular grid of 8 equal square cells. No grid lines, no background, no die or frame, just transparent space between the 8 icons. Use the four supplied images as designs. Match their slightly worn painted colours, confident very dark brown ink outlines and hand-painted storybook boardgame look exactly. Keep them simple and bold as they must work at 32px. Every icon contains exactly ONE BIG clear upright Arabic numeral 1 OR 5 crafted INTO the object. Thick solid high contrast numerals with dark ink outline. Digits about half as tall as the object. This must never look like a tiny badge beside an illustration. Make the 1 and 5 versions identical except the number. All numbers should be upright, even on slanted objects. Follow this order precisely from left to right.
Row 1: green wooden shield in brass trim with gold 1 instead of diamond; same shield with gold 5; gold coin with dark brown 1 engraved instead of its star; same coin with dark brown 5.
Row 2: knotted rope loop snugly surrounding a warm ivory 1 outlined in dark brown; same loop around a 5; cracked cream skull with a bold dark 1 on the forehead above the eyes; same skull with 5.
Each cell's silhouette is a complete isolated sprite with a little padding on every side, centered and same size, never touching its neighbours. No text except the individual digits: 1 5 1 5 on each row.

A single WIDE LANDSCAPE 2:1 TRANSPARENT SPRITE ATLAS for Fark, an illustrated tavern dice game. Four columns by two rows in a precise regular grid of 8 equal square cells. No grid lines, no background, no die or frame, just transparent space between the 8 icons. Use the four supplied images as designs. Match their slightly worn painted colours, confident very dark brown ink outlines and hand-painted storybook boardgame look exactly. Keep them simple and bold as they must work at 32px. Every icon contains exactly ONE BIG clear upright Arabic numeral 1 OR 5 crafted INTO the object. Thick solid high contrast numerals with dark ink outline. Digits about half as tall as the object. This must never look like a tiny badge beside an illustration. Make the 1 and 5 versions identical except the number. All numbers should be upright, even on slanted objects. Follow this order precisely from left to right.
Row 1: the two curving red and green trading arrows looping around a large ivory 1 with dark outline; same arrows around a 5; golden handbell with a dark 1 engraved on the brass body; same bell with 5.
Row 2: swirl of blue-grey fog curling around a big ivory 1 with dark outline; same fog with 5; silver droplet with cream wings bearing dark ink 1; same winged droplet with 5.
Each cell's silhouette is a complete isolated sprite with a little padding on every side, centered and same size, never touching its neighbours. No text except the individual digits: 1 5 1 5 on each row.

Single square transparent sprite atlas of four winged silver droplet icons only, 2 columns by 2 rows, same size and center in equally sized square cells. Copy the winged water drop with cream wings and bold ivory numeral in the lower right corner of the reference sprites. Match it exactly with that dark brown ink contour and hand painted ochre shadows. Replace the numeral only. Upper left is 2, upper right 3, lower left 4, lower right 6. One big ivory Arabic numeral outlined in thick dark brown ink centered on the teardrop in each cell. No other digits, no other symbols. Transparent background, a little clear space around each silhouette.
