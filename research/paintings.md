# Paintings copied from photographs

Murals and canvases in the scene are the works themselves, taken from period photographs. Nothing is redrawn, and no image generator touches them. `tools/paintings.py` and `tools/sgraffiti.py` write the pictures into `public/paintings`, and `src/paintings.ts` hangs them.

## Le Poète · Jean Adler

Fresco over the Dutch entrance in the sculpture court. The [official report](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.2/0089), volume II, plate II, names the painter and the title. The court was decorated under Paul Baudoüin, with reliefs by Bouchard.

| Plate | Date | Gives |
|---|---|---|
| A47175S | 7 October 1925 | The whole wall, straight on, 99 scan pixels to the metre. Faded and hazy |
| A47176S | 7 October 1925 | A second exposure of the same view, with its own grain |
| A46154 | 28 August 1925 | The left half at up to 156 pixels to the metre, and strong colour |
| A45415 | 10 June 1925 | The left half in sunlight. The best record of the blues |

All four are autochromes by Auguste Léon, Musée départemental Albert-Kahn, CC0 1.0. The colour plate in the report shows the left half again. Its printer retouched the flesh and reds, so it was used only to name the work.

### Method

1. Features matched between the plates give one homography each. `tools/paintings.json` keeps them. The wall measures 15.56 by 6.19 m, from the gable fit in `longGallery.ts`.
2. Optical flow removes the bend of lens and emulsion. Only its slow part is used, with a median of 1 to 3 pixels at 160 pixels to the metre.
3. A colour matrix per plate undoes its cast and haze. It is solved from sixteen patches of known paint. A slow gain field then evens out the daylight.
4. The average is weighted by how finely each plate resolves the wall. A plate that disagrees with the others at one spot loses its weight there. This drops scratches, the bronze columns and the canopy shadow.
5. A light non-local filter takes most of the remaining grain. Colour noise is smoothed along the drawn edges only. Mild sharpening gives back the softness of the scan.

### Tests

| Method | Result |
|---|---|
| A47175S alone, denoised | Faces and hands close up. Blotches of colour remain, since the filter has to be twice as strong |
| Four plates combined | Chosen. Features, folds, the lyre strings and the pencilled contours survive |

### Cleaning, 22 December 2026

`tools/restore.py` starts from the same four plates and writes the picture now on the wall.

1. The grain of the average is measured on flat paint, in twelve upright strips, since it changes across the wall. BM3D then removes only what that grain explains. It runs at three strengths: the lightest on heads and hands, the strongest on open sky.
2. Soft shading 3 to 22 pixels wide is kept only as far as separate plates share it, and never on a drawn contour. That takes out mottling. A fifth of the finest residue goes back, so the paint keeps its own surface.
3. One curve for the whole wall lifts the haze. Hand-drawn lines in `tools/adlerRegions.json` name nine paints, and a random walker grows them to the drawn edges. They set only the hue, the evening of broad stains, and a small lift of sky and flesh. The blue is the June plate's, where the sky is 0.45, 0.52, 0.80 of the cloud beside it.
4. The wall is drawn at 263 pixels to the metre with lines smoothed lightly along their length. A tooth of about 0.5% in lightness is generated and is not evidence.
5. In the scene this wall stands in open shade all day. The picture is given 12 to 20% more light there, as the eye would.

An earlier version kept only what plates share at every scale and gave each area one lightness. It lost the thin contours, faces and hair, and Simon found it blurry and dingy.

A learned upscaler was not used. The published ones that look sharpest also invent faces, which cannot be checked here.

### What was restored

- Where the canopy hides the wall in every plate, nothing is painted. The door surround covers it.
- One dark blot on the seated woman’s veil and a few emulsion spots were filled from the paint around them.
- The outermost 5 cm of the border is continued from the border beside it, because a shadow falls there.
- Absolute colour is an estimate. The hues come from A45415 and A46154 with the bare cloud plaster taken as neutral. Flesh and hair are set a little warmer and darker than the plates measure.
- Stains and streaks that sat on the wall itself by October are evened out too, since the fresco was new that spring.

## Three sgraffiti · Joseph Bouchon

Cut plaster panels over the doors of the Monaco pavilion. The official report names Bouchon, volume II, plate LXXXIII. The three make one scene of flower and fruit harvest beside a boat, 2.28 by 3.52 m each.

A45403, 6 June 1925, Auguste Léon, CC0 1.0, shows them from the front at 131 scan pixels to the metre. The report plate was laid over it to check the lines. It is coarser and adds nothing that could be used.

`tools/sgraffiti.py` works in this order.

1. One homography from the nine visible corners lays all three panels flat.
2. Sgraffito has two tones. Each point is scaled between the pale coat and the slate coat around it, which removes the shade of the trees.
3. A thin black line reaches the plate wide and grey. The tool searches for the crisp two-tone drawing that turns into the photograph when it is blurred as the scan is. Lines get back their width, and noses and lips open up. The slate is measured where it lies in broad areas, up to half a metre away. Hatching finer than the scan keeps part of its half tone, because forcing it to black and white would invent strokes.
4. The scene cuts the lines 3 mm into the wall, so their edges catch the light. The depth is an assumption from the technique.

What was restored:

- The upper left of the first panel stands behind a chestnut in both photographs. It is filled with palm fibre from the same panel and kept soft. A figure may have stood in its lower part. None was invented.
- Two corners behind leaves in the second and third panels continue the sail and the sea beside them.
- Nine spots of mould on the plate were cleared.

## L'Art décoratif · Voguet

Canvas 5.2 m wide and 12 m high on the Porte d'Orsay. The [official report](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.2/0183), volume II, plate XLIX, names the painter and the title.

| Plate | Date | Gives |
|---|---|---|
| A45692S, A45693S | 17 July 1925 | The whole canvas from one tripod, 57 scan pixels to the metre |
| CNAM-II-49 | 1925 | A half-tone from nearer the gate. Used to check shapes only |

`tools/voguet.py` averages the two autochromes, takes the clean one wherever a scratch or fleck makes them differ, removes the grain and brings back the contrast. The words LA SCULPTURE, LA MODE, LE MEUBLE, LE LIVRE, PEINTURE, FER FORGÉ, LES TISSUS, LA CÉRAMIQUE and ARCHITECTURE are as the plates give them. Small letters are at the limit of the plates and were not sharpened by hand. Absolute colour is an estimate: white is set from the lettering.

## The nine paintings of the Cour des Métiers

`tools/metiers.py` with `tools/metiers.json`. All plates are by Léon, CC0, 2000 × 1484. They are the full scans behind the `museum` links in `research/sources/albert-kahn.json`.

| Painting | Plates | Finest detail on the wall |
|---|---|---|
| Les Sports, Marret | A47126S to A47128S, straight on | 4 mm |
| L’Architecture, Marret | A47129S to A47131S, straight on | 4 mm |
| Les Jardins, Guillonnet | A47165S to A47167S, straight on | 4 mm |
| La Parure, Guillonnet | A47168S, A47169S, straight on | 4 mm |
| Les Transports, Marret | A47170 from the side, A47172, A47124XS, A73775XS | 5 mm |
| L’Enseignement, Rapin | A47171, A46175S, A46176S from the side, A46168S, A46169S, A46173S, A46174S | 4 mm |
| Le Théâtre, Guillonnet | A47123S, A47125S, A47173, A47174, A46170S, A46177S, A46178S, distant | 12 mm |
| La Rue, Marret | A47124XS, A73775XS, A47172, distant | 11 mm |
| Le Mobilier, Rapin | A46166S to A46172S, A46177S, A46178S, distant | 14 mm |

The official report gives L’Architecture to Rapin. The canvas in A47131S is signed H. Marret, and the signature decides it here. L’Enseignement is signed Henri Rapin.

**Order on the walls**, read from the views that show a corner (A47174, A46166S, A46178S). East, from the left: L’Enseignement, L’Architecture, Le Mobilier. South: Le Théâtre, La Parure, Les Jardins. West: Les Transports, Les Sports, La Rue.

**Light.** The same patterned border runs round every panel, so its brightness gives the light at every edge. That is spread inward and divided out. A plate then differs from its neighbours only by a colour matrix, fitted to the shared picture.

**Colour check.** The ratio of colour to tone does not change with haze. Measured on L’Architecture, seven plates made on three days agree within 13%, and the four distant ones within 5% of the plate used. White paint matches the plaster under it within 3% in L’Architecture and La Parure.

**Cleaning, 22 December 2026.** Les Sports, L'Architecture, Les Jardins, La Parure and Le Théâtre lose some haze. Their middle tones go down by up to 6% and weak colours gain up to 42%. That amount is set by eye. It is not measured. In Le Théâtre, known only from across the court, three quarters of the lightness is what separate plates share. The other four stay as first drawn, because a blind comparison found the cleaned ones hardly better and Simon had approved these.

**Restored.** One side of the border on two panels, where no plate reaches it, is the same side of Les Sports in that panel’s own colour. Two long scratches in A47170 and one spot in A47171 are filled from the paint beside them. The last centimetres of the lower border stand behind the rail in every straight view. No figure or object was added anywhere.

## Two paintings behind the porches of the Hôtel du Collectionneur

`tools/porch.py`. The painter is not identified yet. Each stands 1.72 m high on the wall behind three columns.

| Plate | Gives |
|---|---|
| A45579S, 22 June 1925 | Both bays of each painting, at 110 to 120 scan pixels to the metre |
| A45580S | The same from the same tripod, darker, with its own grain |
| A45494, 18 June 1925 | From farther east, so it sees behind part of each column and the inner end of the east painting |

The two fitted cameras in `esplanadeSurvey.ts` lay the wall flat with no other help, and the top and bottom edges of both paintings then agree within 3 cm. The width, 2.8 m, joins the inner edge seen in one view to the outer end seen in the other. The oblique plate slides up to 3 cm until it agrees where both see paint.

**Not seen in any plate:** about a quarter of each painting, behind the columns and behind the notice board in front of the east one. The paint beside it is continued there and settles to its mean colour. No figure was added.

**Limit.** The plates resolve about 1 cm. Poses, limbs and drapery are the painter's. Faces are not legible.

## The Twelve Months · Zofia Stryjeńska

`tools/polish_hall.py` with `tools/polishHall.json`. Six of the eight walls of the hall of the Polish pavilion carried two months each, between pilasters of flowers and under garlands and triangles.

| Months | Source | State |
|---|---|---|
| March, April | A73293, Auguste Léon, CC0 | Colour. About a third of the picture is in view |
| May, June | A73293 | Colour. A fifth stands behind a column |
| July, August | A45684S, Auguste Léon, CC0 | Colour. The left sixth stands behind a column |
| November, December and January, February | Photograph credited to garvest.com, CC BY 3.0, on [zpe.gov.pl](https://zpe.gov.pl/a/wazne-dziela-polskiej-sztuki-stosowanej/DwGx7pWKx) | Black and white. 70 to 80% in view |
| September, October | none found | Plain blue, the ground seen on the sliver in A45684S |

1. The flower tiles have one layout on all walls. It gives every plate its camera, to 2 or 3 scan pixels, and with it each wall laid flat.
2. The same tiles were painted in the same yellow, so their brightness measures the light on each wall. That is evened out.
3. Strips behind columns get the plain ground of the picture. No figure is added.
4. November to February stay in one warm grey, because no source records their colours.

The order of the walls round the hall is partly inferred: it follows the months clockwise, and each photograph fixes two neighbours. The upper flower tiles repeat the lower ones, which are better lit. The triangles are redrawn from the photographs.

The passages from the two doors to the hall are plain, because no photograph shows them.
