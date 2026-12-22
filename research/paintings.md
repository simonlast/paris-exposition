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

A learned upscaler was not used. The published ones that look sharpest also invent faces, which cannot be checked here.

### What was restored

- Where the canopy hides the wall in every plate, nothing is painted. The door surround covers it.
- One dark blot on the seated woman’s veil and a few emulsion spots were filled from the paint around them.
- The outermost 5 cm of the border is continued from the border beside it, because a shadow falls there.
- Absolute colour is an estimate. The hues come from A45415 and A46154 with the bare cloud plaster taken as neutral.

## Three sgraffiti · Joseph Bouchon

Cut plaster panels over the doors of the Monaco pavilion. The official report names Bouchon, volume II, plate LXXXIII. The three make one scene of flower and fruit harvest beside a boat, 2.28 by 3.52 m each.

A45403, 6 June 1925, Auguste Léon, CC0 1.0, shows them from the front at 131 scan pixels to the metre. The report plate was laid over it to check the lines. It is coarser and adds nothing that could be used.

`tools/sgraffiti.py` works in this order.

1. One homography from the nine visible corners lays all three panels flat.
2. Sgraffito has two tones. Each point is scaled between the pale coat and the slate coat around it, which removes the shade of the trees.
3. A coherence-enhancing shock filter smooths along each line and sharpens across it. It is mixed with a gentler threshold, because the filter alone closes eyes and fine hatching.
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
