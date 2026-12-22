# Paintings and frescoes

[All expert areas](README.md) · code in `tools/paintings.py` and `tools/sgraffiti.py` · hung by `src/paintings.ts` · each work and its plates in [research/paintings.md](../research/paintings.md)

## Best method

The scene shows the work itself, copied from period photographs. Nothing is redrawn, and no image generator touches it.

1. Name the work and the painter from the official report. Then look through all the plates of the site for every view of that wall, also those where it is small or at an angle.
2. Lay every plate on the wall's true rectangle, and take out the slow bend of the lens.
3. Match the colour of each plate to the others from patches of known paint.
4. Average them, giving most weight to the plate that resolves each spot best. Drop a plate wherever it disagrees with the rest. This removes grain, scratches and whatever stood in front.
5. Smooth the remaining grain lightly, colour more than drawing.
6. Leave a gap where no plate shows the wall, or cover it with what stood there. Continue plain borders only.
7. Look at it in place. Shade can hide a good copy, as it did at Monaco.

Two-tone cut plaster has its own route, `tools/sgraffiti.py`: scale each point between its pale and dark coat, sharpen along the lines and cut them 3 mm deep.

## Test pieces

<!-- pieces -->

### Le Poète, by Jean Adler

| Photograph | 2 · best | 1 · beaten |
| --- | --- | --- |
| ![Le Poète, by Jean Adler, photograph](pictures/le-poete/photo.jpg) | ![Le Poète, by Jean Adler, version 2](pictures/le-poete/2.jpg) | ![Le Poète, by Jean Adler, version 1](pictures/le-poete/1.jpg) |

- **2, 2026-12-22.** Four plates laid over each other and averaged. Shape 0.96, detail 0.72, crisp 0.7. The fresco itself. Faces, folds, the lyre strings and the pencilled contours survive. Nothing was drawn or generated.
- **1, 2026-12-22.** Figures drawn by hand. Shape 0.25, detail 0.19, crisp 0.57. Six invented figures in place of the real painting.

Photograph: Auguste Léon, Musée départemental Albert-Kahn, [A47175S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-galerie-des-sections-etrangeres-l-entree-de-la-section-des-pays-bas/617a7a42cf8b8968b337a5e7), CC0 1.0.

<!-- /pieces -->

## What Simon said

- 22 December 2026, on the earlier mural: “let's try to actually extract and copy the EXACT stuff from the images”. “I don't want to see a childlike facsimile, I want it to be maximally like the real art was, otherwise it ruins the experience.” “Same with the stuff in the walled garden near the Lalique fountain.”
- 22 December 2026: “monaco murals are a prime example of needing to be better”.

- 22 December 2026, on version 2 of Le Poète: “it's getting better”. “I think you did a great job of getting the right, like, actual accurate shapes in there.” “I think it needs to be upscaled a little bit. It's not detailed enough.” “It also looks a bit dirty.” “Maybe I think at the time it would have looked more perfect and a bit more vivid.”

## Tried and dropped

| Tried | Why it was dropped |
|---|---|
| Drawing the figures by hand | Reads as a child's copy, however careful the layout |
| One plate, denoised | Needs twice the smoothing, so faces and hands close up and colour stays blotchy |
| AI upscalers | The sharpest ones invent faces, which cannot be checked |
| The printed colour plate in the report | Its printer retouched flesh and reds. Good only for naming the work |
| A plain sharpening filter on cut plaster | Closes eyes and fine hatching unless mixed with a gentler threshold |

## Next

- Le Poète: more detail, cleaner paint and stronger colour. Drawing it larger must not invent faces, so test any enlargement against the plate that resolves each spot best. Yellowing, mottling and emulsion marks belong to the photographs, not to a fresco painted that year.
- Add Les Sports in the walled garden and one Monaco panel as test pieces, once Monaco's front is lit properly.
- Replace the invented carved panels beside the door under Le Poète, using the [statues and carvings](statues.md) method.
