# Paintings and frescoes

[All expert areas](README.md) · code in `tools/paintings.py` and `tools/sgraffiti.py` · hung by `src/paintings.ts` · each work and its plates in [research/paintings.md](../research/paintings.md)

## Best method

The scene shows the work itself, copied from period photographs. Nothing is redrawn, and no image generator touches it.

1. Name the work and the painter from the official report. Then look through all the plates of the site for every view of that wall, also those where it is small or at an angle.
2. Lay every plate on the wall's true rectangle, and take out the slow bend of the lens.
3. When something stands in front, look for a plate from another side. Cameras already fitted for photo comparisons lay the wall flat without hand-picked corners (`tools/porch.py`). An ornament that repeats does the same, and its brightness measures the light (`tools/polish_hall.py`).
4. Match the colour of each plate to the others from patches of known paint.
5. Average them, giving most weight to the plate that resolves each spot best. Drop a plate wherever it disagrees with the rest. This removes grain, scratches and whatever stood in front.
6. Take out the grain and nothing else, as `tools/restore.py` does for Le Poète. Measure the grain where the paint is flat, then use BM3D with that measured spectrum. Use half strength on heads and hands. Never sort the lightness into areas or keep only what plates share: thin contours go first.
7. Let one tone curve for the whole wall lift the haze. Areas of paint may set the hue and even out broad stains, but not the lightness of a line. Check each area against the plate, since a wrongly named one erases a figure's clothes. A picture with many colours needs the light evened instead, as in `tools/metiers.py`.
8. Lift the haze of the plate: middle tones down a little, weak colours up. `fresh` in `tools/metiers.py`.
9. Draw it larger, up to about 1.6 times. Sharpen across each line, smooth along it, and add a very faint tooth of brush and plaster.
10. Leave a gap where no plate shows the wall, or cover it with what stood there. Continue plain borders only.
11. Look at it in place. Shade can hide a good copy, as it did at Monaco.

Two-tone cut plaster has its own route, `tools/sgraffiti.py`: scale each point between its pale and dark coat, find the crisp two-tone drawing that blurs into the photograph, and cut it 3 mm deep. Tracing the grey edge of a line instead makes it fat.

## Test pieces

<!-- pieces -->

### Le Poète, by Jean Adler

| Photograph | 4 · best | 3 · beaten | 2 · beaten | 1 · beaten |
| --- | --- | --- | --- | --- |
| ![Le Poète, by Jean Adler, photograph](pictures/le-poete/photo.jpg) | ![Le Poète, by Jean Adler, version 4](pictures/le-poete/4.jpg) | ![Le Poète, by Jean Adler, version 3](pictures/le-poete/3.jpg) | ![Le Poète, by Jean Adler, version 2](pictures/le-poete/2.jpg) | ![Le Poète, by Jean Adler, version 1](pictures/le-poete/1.jpg) |

- **4, 2026-12-22.** Grain alone taken out of the plate average, one tone curve, hue by paint. Shape 0.91, detail 0.71, crisp 0.85. Lost: shape. A fresh judge preferred it clearly without knowing which was new. Profiles, hair, hands and folds are back, and the green skirt has its full width. Close crops are still soft, because the best plate gives a head about 25 pixels. Shape reads 0.03 lower only at the roofline, where the sky behind is now as pale as the wall. Within the painting it holds.
- **3, 2026-12-22.** Only the marks that plates share, one clean colour per paint, drawn larger. Shape 0.94, detail 0.7, crisp 0.82. Simon found it blurry close up and dingy. The cleaning had taken out the thin contours, faces and hair along with the grain.
- **2, 2026-12-22.** Four plates laid over each other and averaged. Shape 0.96, detail 0.72, crisp 0.7. Simon found it accurate but dirty, soft and pale.
- **1, 2026-12-22.** Figures drawn by hand. Shape 0.25, detail 0.19, crisp 0.57. Six invented figures in place of the real painting.

Photograph: Auguste Léon, Musée départemental Albert-Kahn, [A47175S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-galerie-des-sections-etrangeres-l-entree-de-la-section-des-pays-bas/617a7a42cf8b8968b337a5e7), CC0 1.0.

### Les Sports, by Henri Marret

| Photograph | 2 · best | 1 · beaten |
| --- | --- | --- |
| ![Les Sports, by Henri Marret, photograph](pictures/les-sports/photo.jpg) | ![Les Sports, by Henri Marret, version 2](pictures/les-sports/2.jpg) | ![Les Sports, by Henri Marret, version 1](pictures/les-sports/1.jpg) |

- **2, 2026-12-22.** Haze lifted and colour strengthened. Shape 0.96, detail 0.92, crisp 1.29. The same drawing with clean whites, dark shadows and fresher greens and reds.
- **1, 2026-12-22.** Three straight plates averaged, light evened by the patterned border. Shape 0.96, detail 0.92, crisp 1.2. The canvas itself, but still grey with the haze of the plate.

Photograph: Auguste Léon, Musée départemental Albert-Kahn, [A47127S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-cour-des-metiers-esplanade-des-invalides-charles-plumet-panneaux-de-marret-les-sports/617a7a42cf8b8968b337a5b8), CC0 1.0.

<!-- /pieces -->

## What Simon said

- 22 December 2026, on the earlier mural: “let's try to actually extract and copy the EXACT stuff from the images”. “I don't want to see a childlike facsimile, I want it to be maximally like the real art was, otherwise it ruins the experience.” “Same with the stuff in the walled garden near the Lalique fountain.”
- 22 December 2026: “monaco murals are a prime example of needing to be better”.

- 22 December 2026, on version 2 of Le Poète: “it's getting better”. “I think you did a great job of getting the right, like, actual accurate shapes in there.” “I think it needs to be upscaled a little bit. It's not detailed enough.” “It also looks a bit dirty.” “Maybe I think at the time it would have looked more perfect and a bit more vivid.”
- 22 December 2026, on version 3 of Le Poète: “if you look at it close, it's quite blurry”. “You have the shapes right.” “It still looks quite dingy and also not sharp enough.”
- 22 December 2026, on the walled garden paintings as live in release 10: “the walled garden paintings are looking great. This is what we should be shooting for. So it got a lot of detail to it. It looks very real.” **They are the standard for every painting.** A later version must win a blind comparison before it replaces one.

## Tried and dropped

| Tried | Why it was dropped |
|---|---|
| Drawing the figures by hand | Reads as a child's copy, however careful the layout |
| One plate, denoised | Needs twice the smoothing, so faces and hands close up and colour stays blotchy |
| AI upscalers | The sharpest ones invent faces, which cannot be checked |
| The printed colour plate in the report | Its printer retouched flesh and reds. Good only for naming the work |
| Cleaning colour scale by scale like lightness | Colour grain is too strong, so reds and blues wash out |
| Keeping only the lightness that plates share, then repainting by area | Looked clean from afar, but erased contours, profiles and hair, and left flesh like clay |
| Strong smoothing along lines | Turns pencil contours into fat dark strokes |
| Sorting paints by colour alone | Leaves yellow patches on figures and grey ones in the sky |
| Strong generated brush marks | They swirl like another painter's. Keep them near 1% in lightness |
| A plain sharpening filter on cut plaster | Closes eyes and fine hatching unless mixed with a gentler threshold |

## Next

- Find the colours of November to February in the Polish hall, and any view of September and October.
- Find a view behind the columns of the Collectionneur porches.
- Add one Monaco panel as a test piece once its front is lit properly.
- Replace the invented carved panels beside the door under Le Poète, using the [statues and carvings](statues.md) method.
