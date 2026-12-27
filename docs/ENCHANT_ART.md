# Enchant illustrations

Each die, shop offer, lane marker and moving symbol samples the same ink. The eight transparent prints live in [assets/fark/signs](../assets/fark/signs). Each print is 320 × 320. The files under assets/ench_icons belong to a previous set.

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
