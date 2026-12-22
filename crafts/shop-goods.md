# Clothes, mannequins, shoes and shop goods

[All expert areas](README.md) · code in `tools/storefront` · worked example in [research/storefronts.md](../research/storefronts.md)

## Best method

1. **Place everything with the photograph's camera.** `tools/storefront/camera.mjs` turns a pixel into metres. Find the floor of the window first, then read each object's foot and top.
2. **Name the real objects.** Straighten each flat thing and compare it with museum and library collections. The white “card” in the Simultané window was Sonia Delaunay's own 1925 album.
3. **Read all photographs of a shop together.** Two views showed the same cloths in opposite order, which proved that the shop was open from front to back.
4. **Recover patterns by stacking repeats.** `repeats.py` averages every copy of a motif. Then redraw the clean motif as sharp shapes at the cloth's real size.
5. **Drape cloth, do not model it.** `cloth.mjs` cuts the piece flat, pins it where the photograph shows it held and lets it fall.
6. **Keep the mess.** Copy the crowded, uneven arrangement in the photograph. Do not tidy it.
7. **Say what is known.** List each object as surviving, documented, partly documented or inferred.

There is no proven method yet for mannequins, faces, shoes or fur. For a figure, start from the [statues](statues.md) route and dress it with the cloth solver, then write down here what happened.

## Test pieces

<!-- pieces -->

### Boutique Simultané, quay window

| Photograph | 2 · best | 1 · beaten |
| --- | --- | --- |
| ![Boutique Simultané, quay window, photograph](pictures/simultane/photo.jpg) | ![Boutique Simultané, quay window, version 2](pictures/simultane/2.jpg) | ![Boutique Simultané, quay window, version 1](pictures/simultane/1.jpg) |

- **2, 2026-12-22.** Real album pages, patterns stacked from their repeats, cloth draped by simulation. Shape 0.51, detail 0.27, crisp 1.06. The real cloths, album and arrangement, and a view through to the avenue. The two garments at the back are guesses from their outlines.
- **1, 2026-12-22.** Goods modelled by hand on a stage. Shape 0.23, detail 0.21, crisp 0.74. Tidy, invented goods in a sealed box.

Photograph: Photo Rep, René Herbst, plate 18, [CH-Simultane](https://www.cooperhewitt.org/wp-content/uploads/2011/04/694.jpg), Non-commercial.

<!-- /pieces -->

The low `detail` number has a known cause. The photograph is mostly a reflection of the street, which the scene does not repeat.

## What Simon said

- 22 December 2026, on version 1 of this window: “the stuff inside is more detailed and artfully yet chaotically arranged, we need to preserve that. not a childlike facsimile!”
- 22 December 2026: “we need to take the same treatment for paintings and statues as we do for fashion pieces and shoes etc. it needs to be the real thing, not a facsimile”.
- 22 December 2026: “WEIL needs a strong detail pass, carvings are not right”.

- 22 December 2026, on version 2: “it looks quite a bit better actually”. “Still not quite there in terms of the positioning, but I think you're doing a much better job.” “Something is wrong about the lettering. I think it's because I'm not getting shadows. The material looks a bit too 3D and fake.” It “doesn't look fake in the photo”.

## Tried and dropped

| Tried | Why it was dropped |
|---|---|
| A photograph of the display stretched across the opening | The whole display moved as one sheet, and hats looked enormous |
| Tidy invented goods on a stage | Clean and evenly spaced, so it reads as a toy shop |
| The averaged motif as the cloth's texture | Soft. Redraw it as sharp shapes instead |
| Two closed rooms for the two windows | Contradicted by the second photograph |

## Next

- Simultané: check each object's place against the photograph again. Then the lettering, which needs shadows on the board and a flatter, plainer material.
- Fourrures Weil: fur, garments and the carved front, from the larger plate.
- Then one window with mannequins and one with shoes. Each becomes a test piece here.
