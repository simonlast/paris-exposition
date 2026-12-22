# Paintings and frescoes

[All expert areas](README.md) · code in `tools/paintings.py` and `tools/sgraffiti.py` · hung by `src/paintings.ts` · each work and its plates in [research/paintings.md](../research/paintings.md)

## Best method

The scene shows the work itself, copied from period photographs. Nothing is redrawn, and no image generator touches it.

1. Name the work and the painter from the official report. Then look through all the plates of the site for every view of that wall, also those where it is small or at an angle.
2. Lay every plate on the wall's true rectangle, and take out the slow bend of the lens.
3. When something stands in front, look for a plate from another side. Cameras already fitted for photo comparisons lay the wall flat without hand-picked corners (`tools/porch.py`). An ornament that repeats does the same, and its brightness measures the light (`tools/polish_hall.py`).
4. Look for a repeat. A pattern painted along a whole side may return after a few windows, and then one good stretch covers all of it (`tools/barge.py`). It may also run evenly out from the middle, and then half will do (`tools/carnations.py`).
5. Match the colour of each plate to the others from patches of known paint.
6. Average them, giving most weight to the plate that resolves each spot best. Drop a plate wherever it disagrees with the rest. This removes grain, scratches and whatever stood in front.
7. Take out the film grain and nothing else. `tools/restore.py` measures the grain on flat patches and removes that much, then puts a little back so the paint keeps a surface. Never sharpen, smooth along lines or split the picture into scales. Those turned grain into outlines in two versions of Le Poète.
8. Give each patch of paint one calm hue, found from lightness and hue together. Film speckles the hues far more coarsely than the drawing. Even out slow drifts of light from bare plaster. Hand-drawn lines that name the paints help to calm sky and skin, but must never set a hard edge or replace a colour.
9. Lift the haze of the plate very gently. Stop before it looks darker or harsher than the photograph.
10. Draw it larger without sharpening. The garden paintings look real because nearly all their texture is the photograph's own. Where a plate sees one end at a slant, borrow the finest detail from the same motif nearer the camera, matched after an equal blur (`tools/carnations.py`).
11. Leave a gap where no plate shows the wall, or cover it with what stood there. Continue plain borders only.
12. Look at it in place. Shade can hide a good copy, as it did at Monaco.

Stained glass is photographed from a dark room with the day behind it, so the plate is already the light that comes through. `tools/vitrail.py` squares up two exposures, averages them, and takes the veil off so that the lead is black. Draw it as light, not as paint: unlit, with the iron bars as real bars in front. The colours it throws are traced through the same picture (see [Pavillon du Vitrail](../docs/places/vitrail.md)).

Two-tone cut plaster has its own route, `tools/sgraffiti.py`: scale each point between its pale and dark coat, find the crisp two-tone drawing that blurs into the photograph, and cut it 3 mm deep. Tracing the grey edge of a line instead makes it fat.

## Test pieces

<!-- pieces -->

### Le Poète, by Jean Adler

| Photograph | 6 · waiting | 5 · beaten | 4 · beaten | 3 · best | 2 · beaten | 1 · beaten |
| --- | --- | --- | --- | --- | --- | --- |
| ![Le Poète, by Jean Adler, photograph](pictures/le-poete/photo.jpg) | ![Le Poète, by Jean Adler, version 6](pictures/le-poete/6.jpg) | ![Le Poète, by Jean Adler, version 5](pictures/le-poete/5.jpg) | ![Le Poète, by Jean Adler, version 4](pictures/le-poete/4.jpg) | ![Le Poète, by Jean Adler, version 3](pictures/le-poete/3.jpg) | ![Le Poète, by Jean Adler, version 2](pictures/le-poete/2.jpg) | ![Le Poète, by Jean Adler, version 1](pictures/le-poete/1.jpg) |

- **6, 2026-12-22.** Version 5 with its sky, one bodice and one dress set to the hues of the June plate. Shape 0.93, detail 0.7, crisp 0.76. Only hue changed. A fresh critic gave it 7.5 against 5.5 for version 5 and saw no vivid or sharpened look. No verdict from Simon yet.
- **5, 2026-12-22.** Four plates averaged, film grain taken out, nothing sharpened. Kept soft and matt.. Shape 0.93, detail 0.69, crisp 0.76. A fresh critic chose it over version 3 “by a wide margin” and found no sharpened look. Patchy skin and a cloudy sky it named were then eased. No verdict from Simon yet.
- **4, 2026-12-22.** Grain alone taken out of the plate average, one tone curve, hue by paint. Shape 0.91, detail 0.71, crisp 0.85. Simon found it over-sharpened and wrong, slightly worse than version 3. The filter turned grain into hard outlines and blotches.
- **3, 2026-12-22.** Only the marks that plates share, one clean colour per paint, drawn larger. Shape 0.94, detail 0.7, crisp 0.82. Simon found it blurry close up and dingy, but fine. It is live.
- **2, 2026-12-22.** Four plates laid over each other and averaged. Shape 0.96, detail 0.72, crisp 0.7. Simon found it accurate but dirty, soft and pale.
- **1, 2026-12-22.** Figures drawn by hand. Shape 0.25, detail 0.19, crisp 0.57. Six invented figures in place of the real painting.

Photograph: Auguste Léon, Musée départemental Albert-Kahn, [A47175S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-galerie-des-sections-etrangeres-l-entree-de-la-section-des-pays-bas/617a7a42cf8b8968b337a5e7), CC0 1.0.

### Les Sports, by Henri Marret

| Photograph | 2 · beaten | 1 · best |
| --- | --- | --- |
| ![Les Sports, by Henri Marret, photograph](pictures/les-sports/photo.jpg) | ![Les Sports, by Henri Marret, version 2](pictures/les-sports/2.jpg) | ![Les Sports, by Henri Marret, version 1](pictures/les-sports/1.jpg) |

- **2, 2026-12-22.** Haze lifted and colour strengthened. Shape 0.96, detail 0.92, crisp 1.29. Simon worried it was too vivid and slightly off. Lifting the haze also raised contrast and colour too far.
- **1, 2026-12-22.** Three straight plates averaged, light evened by the patterned border. Shape 0.96, detail 0.92, crisp 1.2. The canvas itself. Simon approved it as the standard for every painting.

Photograph: Auguste Léon, Musée départemental Albert-Kahn, [A47127S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-cour-des-metiers-esplanade-des-invalides-charles-plumet-panneaux-de-marret-les-sports/617a7a42cf8b8968b337a5b8), CC0 1.0.

<!-- /pieces -->

## What Simon said

- 22 December 2026, on the earlier mural: “let's try to actually extract and copy the EXACT stuff from the images”. “I don't want to see a childlike facsimile, I want it to be maximally like the real art was, otherwise it ruins the experience.” “Same with the stuff in the walled garden near the Lalique fountain.”
- 22 December 2026: “monaco murals are a prime example of needing to be better”.

- 22 December 2026, on version 2 of Le Poète: “it's getting better”. “I think you did a great job of getting the right, like, actual accurate shapes in there.” “I think it needs to be upscaled a little bit. It's not detailed enough.” “It also looks a bit dirty.” “Maybe I think at the time it would have looked more perfect and a bit more vivid.”
- 22 December 2026, on version 3 of Le Poète: “if you look at it close, it's quite blurry”. “You have the shapes right.” “It still looks quite dingy and also not sharp enough.”
- 22 December 2026, on the walled garden paintings live in release 10: “the walled garden paintings are looking great. This is what we should be shooting for. So it got a lot of detail to it. It looks very real.” **They are the standard. Do not process them further.**
- 22 December 2026, on version 4 of Le Poète and newer garden paintings: “I think you made the murals slightly worse than before. They look like over-sharpened and wrong, whereas before they were a little bit blurry and not detailed, but fine.” “We're gonna have to go back to the drawing board on that.” Both were withdrawn.
- 22 December 2026, on the newer Les Sports: “I worry a bit that you made it too vivid. Something looks slightly off. It's not as bad as the poetry one though.”

## Before showing a painting

- Any sharpened look, hard outline or blotch that is not in the photograph fails it, whatever a judge prefers. A blind judge twice preferred versions Simon found worse.
- Compare with the photograph and the live version at walking distance and close up.
- Where the photograph holds no more detail, stay soft and matt. Real sharpness has to come from a better photograph.

## Tried and dropped

| Tried | Why it was dropped |
|---|---|
| Drawing the figures by hand | Reads as a child's copy, however careful the layout |
| One plate, denoised | Needs twice the smoothing, so faces and hands close up and colour stays blotchy |
| AI upscalers | The sharpest ones invent faces, which cannot be checked |
| The printed colour plate in the report | Its printer retouched flesh and reds. Good only for naming the work |
| Cleaning colour scale by scale like lightness | Colour grain is too strong, so reds and blues wash out |
| Removing measured grain (BM3D), then a tone curve, sharpening and smoothing along lines | Turned what was left of the grain into hard dark outlines, blotchy skin and faces with gaps |
| Lifting haze and strengthening colour on the garden paintings | Raised contrast and colour too far. Simon found it too vivid |
| Sorting paints by colour alone | Leaves yellow patches on figures and grey ones in the sky |
| Strong generated brush marks | They swirl like another painter's. Keep them near 1% in lightness |
| A plain sharpening filter on cut plaster | Closes eyes and fine hatching unless mixed with a gentler threshold |

## Next

- Find the colours of November to February in the Polish hall, and any view of September and October.
- Get permission for the Musée des Arts décoratifs photographs of Marret's two frescoes at the Collectionneur.
- Add one Monaco panel as a test piece once its front is lit properly.
- Replace the invented carved panels beside the door under Le Poète, using the [statues and carvings](statues.md) method.
