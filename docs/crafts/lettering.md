# Signs and lettering

[All expert areas](README.md) · code in `src/kit/signs/` · tools in `tools/signs/` · Boutique Simultané and the other strip signs of the bridge in `src/places/bridge/shops/stripSign.ts`

## Best method

A sign is a drawing of its own letters. No font and no shared alphabet comes close, because every shop in 1925 had its letters drawn for it.

1. **Straighten the plate on the wall.** Hang a rough sign in the right plane with `inscribe`. Then `node tools/signs/frame.mjs PHOTO sign` and `python3 tools/signs/straighten.py` lay the photograph flat on that wall with a grid in metres. Do it from two plates when there are two.
2. **Read each letter.** Write down its left and right edge, the height, the broad stroke, the thin stroke and every oddity, such as a hyphen, a missing apostrophe or a taller L. Keep the uneven spacing.
3. **Draw the outlines** in metres in `src/kit/signs/`. `pen.ts` has the primitives. Four starting points save time, and each takes your measured edges: `roman.ts` for broad and thin strokes with or without feet, `sticks.ts` for an even strip with round ends, `block.ts` for plain capitals, and `trace` for anything else.
4. **Say how it was made.** `depth` below zero cuts the letters in, above zero they stand off the wall, and zero is paint. `gap` leaves air behind them. Look for the shadow in the plate: its length gives the depth.
5. **Hang it** with `inscribe`. This also draws the shadow. The sun's own shadow map has points of 22 mm or more, wider than most strokes, so letters used to float. `relief.ts` walks through the drawing of the letters towards the sun, and darkens the wall behind them.
6. **Give the ink its place.** A letter is painted unless the plate shows metal: a dark blue was once taken for zinc and brown for timber, so say `finish('metal')` when it is metal. If letters look darker from afar than close up, their shadow lies over them: see `hidden` in `relief.ts`. Compare the ink with a rod or frame of the same colour in the same light.
7. **Look from the photo's camera and from four metres**, in sun and in shade.

Fetch the museum's 2,000 pixel copy before you say that a word cannot be read. The house number of the toy village, the workshop glass of the diamond cutters and the SOUVENIRS board were all legible there. Lay a sign flat from two plates when you can: a camera fitted to one plate alone put JUMEAU in two different places.

Pavilions built off the main thread (`src/places/south/`, `src/places/cours/`) cannot hang signs. Put theirs in `src/kit/signs/places.ts`. Take the place and the size of the wall, board or box from the plan file of the pavilion, never as numbers of your own: Goldscheider's front moved in December, and the letters of its boxes stayed 43 cm behind in the air. `npm run test:slow -- signsRest` looks behind every letter of the finished fair. Letters that stand free in the air, such as RUHLMANN on the roof, use `solid` alone, since there is no wall to darken.

## Test pieces

<!-- pieces -->

### Studium-Louvre, over the door

| Photograph | 2 · best | 1 · beaten |
| --- | --- | --- |
| ![Studium-Louvre, over the door, photograph](pictures/studium-louvre/photo.jpg) | ![Studium-Louvre, over the door, version 2](pictures/studium-louvre/2.jpg) | ![Studium-Louvre, over the door, version 1](pictures/studium-louvre/1.jpg) |

- **2, 2026-12-22.** Outlines read letter by letter from two straightened plates. Shape 0.93, detail 0.53, crisp 0.65. Lost: crisp. The broad and thin strokes, the hooked S, the drooping T and the hyphen are the real ones. The pale colour comes from the plate. Edges look softer than the old bars from this far.
- **1, 2026-12-22.** One stick alphabet for every sign, built from bars. Shape 0.43, detail 0.23, crisp 0.92. Even bars in mustard. The letters lean on nothing and look like railings.

Photograph: Auguste Léon, Musée départemental Albert-Kahn, [A45551](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-des-grands-magasins-du-louvre-studium-louvre/617a7a42cf8b8968b337a394), CC0 1.0.

### Place Clichy, corner window

| Photograph | 3 · best | 2 · beaten | 1 · beaten |
| --- | --- | --- | --- |
| ![Place Clichy, corner window, photograph](pictures/place-clichy/photo.jpg) | ![Place Clichy, corner window, version 3](pictures/place-clichy/3.jpg) | ![Place Clichy, corner window, version 2](pictures/place-clichy/2.jpg) | ![Place Clichy, corner window, version 1](pictures/place-clichy/1.jpg) |

- **3, 2026-12-23.** Thinner strips with air behind them, in dark blue-grey, and no shadow laid over their own faces. Shape 0.83, detail 0.4, crisp 0.91. Lost: shape, crisp. Strokes as thin as in the photograph, in its dark blue-grey. The shadow of each letter falls clear of it on the wall. Our sun grazes this face, which was in shade when the photograph was taken.
- **2, 2026-12-22.** Each letter between its own measured edges, as a raised round-ended strip with its own shadow. Shape 0.88, detail 0.39, crisp 0.8. Lost: crisp, detail. Every letter sits in its place, with the odd spacing of the plate. The strips end round and cast their own shadow. In full sun the shadow still makes each stroke look a little heavy.
- **1, 2026-12-22.** Stick alphabet on an even grid. Shape 0.66, detail 0.43, crisp 1.56. An even grid. M and N ran out of their line, and the letters had no shadow.

Photograph: Roger Dumas, Musée départemental Albert-Kahn, [A45499S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillons-des-magasins-de-la-place-clichy-sur-l-esplanade-des-invalides/617a7a42cf8b8968b337ae4b), CC BY-SA 4.0.

### République Polonaise, over the court gate

| Photograph | 2 · best | 1 · beaten |
| --- | --- | --- |
| ![République Polonaise, over the court gate, photograph](pictures/poland-gate/photo.jpg) | ![République Polonaise, over the court gate, version 2](pictures/poland-gate/2.jpg) | ![République Polonaise, over the court gate, version 1](pictures/poland-gate/1.jpg) |

- **2, 2026-12-22.** Roman capitals with broad and thin strokes, cut and gilded. Shape 0.96, detail 0.67, crisp 1.69. Broad and thin strokes with small feet, sunk 16 mm, gilded and shaded at the edge.
- **1, 2026-12-22.** Even strokes, gilt bars laid on the wall. Shape 0.65, detail 0.33, crisp 1.26. Bright even bars, with none of the drawing of a Roman letter.

Photograph: Auguste Léon, Musée départemental Albert-Kahn, [A45411S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-de-la-pologne-sur-le-cours-la-reine-facade-posterieure/617a7a42cf8b8968b3379f23), CC0 1.0.

<!-- /pieces -->

## What Simon said

- 22 December 2026, on Boutique Simultané: “Something is wrong about the lettering. I think it's because I'm not getting shadows. The material looks a bit too 3D and fake.” “Something looks very fake about the lettering on the storefront that doesn't look fake in the photo.”
- 22 December 2026: “i think we might need to start up an expert area around signs and lettering. lettering looks pretty consistently bad all around”.

## Tried and dropped

| Tried | Why it was dropped |
|---|---|
| One alphabet of bars for every sign | Every sign looked like the same railing. This was the main reason lettering looked bad everywhere |
| Even spacing over the measured length | Signs were set by eye. An even grid looks typed |
| Leaving the shadow to the sun's shadow map | Its points are wider than the strokes, so the letters float |
| A deep letter in place of a shadow | Looks like a toy brick. Most letters stood 2 to 4 cm off the wall |
| Lightening an ink because the letters came out black | The shadow sheet lay over them. Look for the cause before changing a colour |
| One line drawn through a sharp corner | The stroke of M and N shrinks or runs out of the letter. `strip` in `sticks.ts` and in `stripSign.ts` starts a new piece at each corner |
| A little light of its own in a white letter | Unseen in the sun, but in shade the sign glows. No sign is lit by day |

## Next

Every sign, ranked by how visible it is and how wrong it was.

| Sign | Plates | How it was made | State |
|---|---|---|---|
| La Maîtrise | A47095, A45532S | Cut 3 cm into the wall | Done |
| Belgique | A47136S, A47137S | Square letters cut deep. Depth inferred | Done |
| Studium-Louvre, door and eight boards | A45551, A45506, A46181X, A45560S | Pale raised letters on a rail, painted boards | Done |
| Place Clichy | A45499S, A45571X, A45590 | Thin strips with 6.5 mm of air behind them, in dark grey paint, on a wall without a seam. The west face is too oblique to read and repeats another | Done |
| Primavera | A47102S | Raised, pale on pale discs. Over the entrance warm letters 28 cm high on a brown board | Done |
| Poland, front and gate | A45677, A45411S | Dark on the front, cut and gilded on the gate | Done |
| Czechoslovakia | A45401S | Pale raised letters | Done, with the kiosk (A46201) |
| Pavillon du Gant | A47967S, A47968S | Thin plaster letters | Done. The line over the stair is inferred |
| Goldscheider | A47970 | White on black boxes | Done |
| Diamond workshop | A47092S, A47963 | White on glass. Plaques 1925 and SD cut thin and dark in tan plaster, enamel SORTIE plate on the column | Done. Glass in `src/kit/signs/taillerie.ts`: 16 lines measured, one left out, two words partly inferred |
| Ruhlmann | A45579S | Thin tube in a wire frame | Done |
| Pomone, Au Bon Marché | A47152S, A45587S | Channels with a row of small round lamps in every stroke of POMONE and AU BON MARCHE; plain metal for the rest | Done. Depth of the channel inferred |
| Bridge shops except Simultané and Weil | See `src/archive/surveys/bridgeSources.ts` | Mixed | Lina Mouton, Siegel, Ecker, Delza, Gimel, L'Acropole, Batik, Fers Émaillés, MAX, Jourdain, Cécil, Devambez and Paul-René checked |
| Lalique, Musée d'Art contemporain, Art et Décoration | Report plates XXXIII, XLVIII, XL | Paint, and glass or metal at Lalique | Done, every letter measured |
| Concorde gate | A47212S, A47214S | Thin dark boards on the pillars | Done. The lines are measured and carry no words, because none can be read |
| L'Esprit Nouveau | See research/atlas/outer.md | Paint and stencil | Done by the outer pavilions thread, in `src/places/outer/espritNouveau.ts` |
| Wine tower, avenue shops | A46215S | Black blocks on a brown board | Done. GRILL under RESTAURANT is inferred from its first and last letters |
| Tourisme | CNAM-II-6 | Red letters on the board, in `src/kit/signs/tourism.ts` | Done. Finer shapes are inferred |
| Guidepost by the Gant garden | A47096S, A45570, A47977S | Blue paint on ten enamel boards | Done. Three of the ten lines only fit the lengths, and one board stays bare |
| Halte-relais | A45626S, CNAM-II-51 | Pale letters off a brown board, and broad and thin letters on dark tiles | Done, every letter measured. C of CAFE inferred |
| Bretagne | A47993, A45611S | Black letters on the lintel, and a hand-lettered card on a cord | Done. The plate under the loggia stays bare |
| L'Art en Alsace, tower | A45702S | Open troughs with a bulb every 4 cm | Done |
| Porte Fabert | A73233X, A48046S | Pale letters level with the wall in three sunk bands | Done, every letter measured |
| Porte Constantine | A47114 | White on blue enamel boards, red board on the mast, brown paint on the pylon | Done. The back of the second lamp board is inferred |
| Horticulture | A46205 | Dark paint, and raised letters with a cut line round each | Done, name by letter, society by word |
| Christofle and Baccarat | pc-christofle | Cut over the porch, bronze on the end walls, painted lists | Done. Half of each list cannot be read |
| Algeria | A48006S | Dark tile on a cream tile board | Done. Four letters measured, the first three follow them |
| Copenhagen | CNAM-II-74, La Construction moderne plates 137 and 138 | Thin gilt letters on the blue band | Done on the south pavilion. After ROYALE the wording is worked out from its length. The north pavilion's board cannot be read; its name is that of the 1925 report, plate LXXIV of volume 2 |
| Spain | A45542S, the museum's 2048 pixel copy | Glazed letters in bronze and gold, 3.6 cm off the wall, S with two curls | Done. The painted signature of the architect is beside the right column. ARQUITECTO is read from its last five letters |
| Éditions Albert Lévy | A45420S | Heavy pale letters 10 cm deep on a dark board | Done, every letter measured |
| Toy village | A45675S, A47188S, A47198S | Orange paint with a dark edge on the wall, white on the gate plates, brush letters on the shop plates | Done. The show case (A47224S, A47186S) is measured letter by letter, with JUMEAU and the address on its end. Two shop plates carry more words that cannot be read. La Pergola by the outline thread, traced |
| Poiret's carousel, Parc d'Attractions | A45420S | Painted band and board | Done by the river thread, measured |
| Netherlands | A45545, A45546, RP-F-2012-96-157 | Painted blocks on a board | Done, shapes by the Cours-la-Reine thread |
| Library of Reims, Lyon fair | A45647S, A45402 | Paint on cement, dark letters on a yellow board | Done, letters measured. End of the third line on the board inferred |
| Italy | A45523S, A45525, La Construction moderne plate 17 | Cut in the stone, ITALIA in worn red | Done. Feet of the letters inferred |
| Japan | A46150S | Board with a rising sun, dark letters | Done. Shapes of the letters inferred |
| Porte d'Orsay | A45693S | Pale gilt on the dark rim | Done, every letter measured |
| SOUVENIRS, hut by Italy | A47918S, A47919S | Dark paint on a white board | Done |
| Visits stand: VISITE DE PARIS, S.I.P., T C R P | A47136S | Dark paint on pale boxes. The far sides repeat the near ones | Done |
| Nicolas, rue Fabert | A48046S | Printed banner, drawn by `tools/signs/nicolas.py` | Done. A winter notice hides the upper half of the first line, which is drawn on from the lower half |
| Class 7 door | A47983 | Pale gilt, one broad stroke, tall L | Done. Middle of the second word inferred |
| Nancy, Roubaix | A46213S, A46200 | Cut in plaster, and painted with dots on the I | Done, every letter measured |
| Monaco | A45403 | | With the murals thread |
