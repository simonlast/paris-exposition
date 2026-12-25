# Clothes, mannequins, shoes and shop goods

[All expert areas](README.md) · code in `tools/storefront` · worked example in [research/storefronts.md](../../research/storefronts.md)

## Best method

1. **Refit the photograph's camera on the shop itself.** Rows of sign letters and the window sill must come out level, with equal letter heights. At the Simultané this cut the error from 1.7 to 0.3 pixels, and most objects then fell into place.
2. **Place everything with that camera.** `tools/storefront/camera.mjs` turns a pixel into metres. Find the floor of the window first, then read each object's foot and top.
3. **Name the real objects.** Straighten each flat thing and compare it with museum and library collections. The white “card” in the Simultané window was Sonia Delaunay's own 1925 album.
4. **Read all photographs of a shop together.** Two views showed the same cloths in opposite order, which proved that the shop was open from front to back.
5. **Recover patterns by stacking repeats.** `repeats.py` averages every copy of a motif. Then redraw the clean motif as sharp shapes at the cloth's real size.
6. **Drape cloth, do not model it.** Use `drape.mjs`: `fall` takes panels cut flat, their seams, the stuff, the solids beneath and what holds them, and returns the garment at rest. Worked examples are `skirt` and `gown` in `dumas.mjs`, and `day_dress.mjs` on a figure.
   - Read the hollows off the plate and give them as `push`. It works only while the cloth falls.
   - Print from the flat pattern (`skin` keeps it), never from the finished shape.
   - Take the shade inside folds from `openness`. Give open edges a turned hem (`turned` in `gown`).
   - Cloth on the floor needs its hem held or tied under, or it spreads flat. Cut long pieces 3 to 4 per cent short, because they give under their weight.
   - Start a garment clear of the arms, its side seams in the hollow of a fold and each fold at least six cells wide. Check `tangles`; if many points are caught away from a gather, change the start.
   - Cloth stretched over a shape that bends two ways, such as knees or a couch, needs its pattern from `flatten`. Rows and columns measured alone leave hard creases across the slant. Example: `siegel_skirt.mjs`.
   - `tailor.mjs` holds what every garment shares: `cut` a shape in space into a flat pattern, `finish` it with its edges, its outer side turned to the street and only as many faces as show (`thin.mjs`). A coat, a cape or a dress is then about 60 lines: `max_cape.mjs`, `batik_dress.mjs`. Fell the inner garment first and give its girth to the outer one as a solid.
   - `coat.mjs` has a coat body, a wide sleeve round any line of an arm, open or drawn in at the wrist, and a standing collar. Give it the girth and lengths read from the plate, and the feet, or a stride pokes through the hem. Fur goes on as `shells` over the fallen hide.
   - An awning is cloth too: `awnings.mjs` hangs the canvas between roller and bar. Threads give about 2 parts in 100 under their weight, so cut a tight one short.
   - A full skirt is a tube, also where nobody sees its back. The hidden half is what makes the front sag and fold as in the plate.
   - To hang a curtain, start it half open and let `hold` draw it shut (`curtains.mjs`).
   - `thin` keeps a few thousand faces with the normals and shade of the fine cloth.
   - `cloth.mjs` is the older, coarser solver.
   - A printed flower or figure too small to trace: read its kind, place and size off the plate, then draw it properly in numbered inks (`dumas_roses.py`). Traced blots look like camouflage.
7. **Keep the mess.** Copy the crowded, uneven arrangement in the photograph. Do not tidy it.
8. **Say what is known.** List each object as surviving, documented, partly documented or inferred.

9. **Fur** is six thin shells over the draped garment, each with fewer hairs than the last (`shells` in `weil.mjs`). Garments under it come from the cloth solver.
10. **Small mannequins** are soft solids melted into one skin (`figure.mjs`). This is good enough at 3 m.
11. **Carved shop panels** are traced part by part over the straightened photograph, each part with its own dome and a cut around it (`weil_carving.py`). Relief from brightness alone came out lumpy.
12. **Pots and vessels** (`enamel.mjs`). Read the width at six or seven heights through the fitted camera and turn that outline. Press it to flat sides where the plate shows facets. Paint each pattern on its own unrolled strip, with the middle facing the photographer.
13. **A flat front** straightens into a picture in metres. Read every bar, joint and letter from it.

14. **Large mannequins** (`mannequin.mjs`: `head`, `legs`, `hand`, `yoke`). Legs, shoes and hands are soft solids, the coat comes from the cloth solver, the head is a really carved one (step 20). Aim each hand along the forearm or it floats off the wrist. Where one garment covers another, sink the lower one by 14 mm.
15. **White fur** is a smooth solid with fine noise in its picture. Shells of strands look like torn paper in white.
16. **Wrought iron and cut letters** are traced once from the straightened photograph (`batik_iron.py`) and cut as metal with a hammered, rounded edge (`wrought.mjs`). Set beads, buds and ties on top as separate solids.
17. **Flat cut figures** come from their outline. Read it off the largest scan with a grid laid over it, one light blur first, and give the outline thickness and soft edges (`sawn` in `herbst.mjs`). Round limbs joined end to end looked like wax. Stripes on cloth go the same way: polygons with sharp corners, never a threshold of the plate, which melts them.
18. **Long timber and boards** need the size of their print (`box(…, print)`). Without it the mirrored print is stretched along the whole length.

19. **Wrought iron** (`kiss.mjs`). Trace the middle line and the width of every rod on the photograph, then sweep a three-sided ridge along it. Straight bars, ribs, scrolls and leaves come from rules measured on the plate. Metal behind glass looks like stone until it has three things: overlapping hammer marks in the print, a sharp lamp baked by the way each face turns (`relief` in `parts.mjs`), and a cloth clearly darker than the bars.

20. **A mannequin's face** copies a mannequin of 1925, not a living woman and not a marble. Siégel's and Imans's figures were openly made things: one even matt tone, simplified planes, a narrow nose, narrow dark eyes, thin brows, a small dark mouth. Ellipsoids with painted eyes looked frightening at every size. `head` in `mannequin.mjs` has four such faces on the skull of an open scan ([how they are made](../../tools/storefront/heads/README.md)). Shape them in `face_shape.py` and paint thinly (`face.py`). Blush, lashes, wet eyes and a carved marble face all looked eerie. Slits that are too thin look shut or dead through glass. For a bare neck use `bust`, which makes head, neck and chest one surface. Any line under the chin looks like a severed head. Hair needs a parting, crests of finger waves, a shine and fine strands that follow the comb, or it looks like a bathing cap. Put a bare-armed dress on a whole `body()` with `worn.mjs`.

Shoes still give a mannequin away within 2 m.

## Test pieces

<!-- pieces -->

### Boutique Simultané, quay window

| Photograph | 3 · best | 2 · beaten | 1 · beaten |
| --- | --- | --- | --- |
| ![Boutique Simultané, quay window, photograph](pictures/simultane/photo.jpg) | ![Boutique Simultané, quay window, version 3](pictures/simultane/3.jpg) | ![Boutique Simultané, quay window, version 2](pictures/simultane/2.jpg) | ![Boutique Simultané, quay window, version 1](pictures/simultane/1.jpg) |

- **3, 2026-12-22.** Every object placed again with a refitted camera, letters as strips on edge with their own shadow. Shape 0.44, detail 0.34, crisp 1.21. Lost: shape. Objects, screen and sign now fall where the photograph has them, and the letters are fine strips with shadows. Shape reads lower because the older window had a bright cloth where the photograph has reflected sky.
- **2, 2026-12-22.** Real album pages, patterns stacked from their repeats, cloth draped by simulation. Shape 0.51, detail 0.27, crisp 1.06. The real cloths, album and arrangement, and a view through to the avenue. The two garments at the back are guesses from their outlines.
- **1, 2026-12-22.** Goods modelled by hand on a stage. Shape 0.23, detail 0.21, crisp 0.74. Tidy, invented goods in a sealed box.

Photograph: Photo Rep, René Herbst, plate 18, [CH-Simultane](https://www.cooperhewitt.org/wp-content/uploads/2011/04/694.jpg), Non-commercial.

### Fourrures Weil, whole front

| Photograph | 2 · best | 1 · beaten |
| --- | --- | --- |
| ![Fourrures Weil, whole front, photograph](pictures/weil/photo.jpg) | ![Fourrures Weil, whole front, version 2](pictures/weil/2.jpg) | ![Fourrures Weil, whole front, version 1](pictures/weil/1.jpg) |

- **2, 2026-12-22.** Panels traced part by part, reeded wood from its profile, fur in shells, figures from soft solids. Shape 0.83, detail 0.41, crisp 0.63. Lost: crisp. Five different carvings, reeded wood and the real sign. Each fur is a mantle on a figure. The plate's print screen counts as crisp detail.
- **1, 2026-12-22.** Hand-modelled case, one running animal repeated in every panel. Shape 0.57, detail 0.31, crisp 0.71. The same running animal five times, and a pale painted case.

Photograph: Rapport général, vol. XI, pl. X, Cnum - Conservatoire numérique des Arts et Métiers - https://cnum.cnam.fr, [CNAM-XI-10](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0085), Non-commercial.

### Fers émaillés, display window

| Photograph | 3 · waiting | 2 · best | 1 · beaten |
| --- | --- | --- | --- |
| ![Fers émaillés, display window, photograph](pictures/emailles/photo.jpg) | ![Fers émaillés, display window, version 3](pictures/emailles/3.jpg) | ![Fers émaillés, display window, version 2](pictures/emailles/2.jpg) | ![Fers émaillés, display window, version 1](pictures/emailles/1.jpg) |

- **3, 2026-12-22.** Curtain to the frame under a higher ceiling, one row of rods behind the pots, shared mirror glass in window and door. Shape 0.34, detail 0.18, crisp 0.88.
- **2, 2026-12-22.** Outline, place and pattern of every pot read through the fitted camera, cloth from the solver. Shape 0.53, detail 0.28, crisp 0.92. All 21 pots stand where the plate has them, with their own outline, facets and pattern, in a rumpled cloth.
- **1, 2026-12-22.** Plain turned pots with striped overlays, flat floor. Shape 0.31, detail 0.2, crisp 0.63. Pots of the right kind in the wrong shapes and places, on a bare floor.

Photograph: Rapport général, vol. XI, pl. XVII, Cnum - Conservatoire numérique des Arts et Métiers - https://cnum.cnam.fr, [CNAM-XI-17](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0099), Non-commercial.

### Fourrures MAX, whole front

| Photograph | 3 · waiting | 2 · best | 1 · beaten |
| --- | --- | --- | --- |
| ![Fourrures MAX, whole front, photograph](pictures/max/photo.jpg) | ![Fourrures MAX, whole front, version 3](pictures/max/3.jpg) | ![Fourrures MAX, whole front, version 2](pictures/max/2.jpg) | ![Fourrures MAX, whole front, version 1](pictures/max/1.jpg) |

- **3, 2026-12-22.** Awning placed from its own mirror image, dark ceiling so the fanlight mirrors the shops opposite, one full fur flounce, leaf carpet read from the straightened floor. Shape 0.7, detail 0.43, crisp 1.11.
- **2, 2026-12-22.** Front, sign and garments read through the fitted camera, open to the river. Shape 0.66, detail 0.42, crisp 1.17. Every main object stands where the plate has it, with real folds, hands and shoes, and the river shows through. The sign is still too thick.
- **1, 2026-12-22.** Railings, cut-out figures and a bare box. Shape 0.31, detail 0.27, crisp 0.71. The right objects as rough lumps, with no interior and no view through.

Photograph: Rapport général, vol. XI, pl. XXIII, Cnam, [CNAM-XI-23](https://cnum.cnam.fr/pgi/fpage.php?4XAE94.11/111/100/314/67/289#ill-24), Non-commercial.

### Le Batik Français, whole front

| Photograph | 3 · waiting | 2 · best | 1 · beaten |
| --- | --- | --- | --- |
| ![Le Batik Français, whole front, photograph](pictures/batik/photo.jpg) | ![Le Batik Français, whole front, version 3](pictures/batik/3.jpg) | ![Le Batik Français, whole front, version 2](pictures/batik/2.jpg) | ![Le Batik Français, whole front, version 1](pictures/batik/1.jpg) |

- **3, 2026-12-22.** Figure measured off a large print, lit crescents on the ironwork, cloth patterns redrawn from the plate, dark prints for dark iron. Shape 0.62, detail 0.42, crisp 1.34.
- **2, 2026-12-22.** Ironwork and letters traced from the frontal photograph, display read through the fitted camera. Shape 0.56, detail 0.43, crisp 1.54. Every bar, flower and letter lies on the plate, and the lady, the cloths and the reflection stand where it shows them. Neck and hanging dress are still simple.
- **1, 2026-12-22.** Drawn bars, stroke letters and stock figures. Shape 0.22, detail 0.25, crisp 1.32. Sign too low, thin ironwork, and a display that is not the one in the plate.

Photograph: Rapport général, vol. XI, pl. XV, Cnum - Conservatoire numérique des Arts et Métiers - https://cnum.cnam.fr, [CNAM-XI-15](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0095), Non-commercial.

### René Herbst, whole front

| Photograph | 2 · best | 1 · beaten |
| --- | --- | --- |
| ![René Herbst, whole front, photograph](pictures/herbst/photo.jpg) | ![René Herbst, whole front, version 2](pictures/herbst/2.jpg) | ![René Herbst, whole front, version 1](pictures/herbst/1.jpg) |

- **2, 2026-12-22.** Porch solved from two plates together, every object placed through the fitted camera, wrap and arms cut from outlines of the plate. Shape 0.79, detail 0.49, crisp 0.99. Figure, striped wrap, lamp, door, chair and bowl stand where the plate has them. The dark mirror image of the lamp in the glass is still missing here, and the wallpaper is clearer than in the plate.
- **1, 2026-12-22.** Shapes placed from the frontal plate 37, with paper and dress left out. Shape 0.32, detail 0.3, crisp 0.75. No figure, no porch lamp panel, a blank room and a black slab for a door.

Photograph: Rapport général, vol. XI, pl. XXX, Cnum - Conservatoire numérique des Arts et Métiers - https://cnum.cnam.fr, [CNAM-XI-30](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0125), Non-commercial.

### Chaussures Cécil, lit case

| Photograph | 1 · best |
| --- | --- |
| ![Chaussures Cécil, lit case, photograph](pictures/cecil/photo.jpg) | ![Chaussures Cécil, lit case, version 1](pictures/cecil/1.jpg) |

- **1, 2026-12-22.** Objects read through the fitted camera, shoes lofted over a last with sole, Louis heel, piping and straps. Shape 0.69, detail 0.25, crisp 0.54. Boot, shoes, card and lamp stand where the plate has them, and read as real leather from every side. Dark leaves behind the boot are left out.

Photograph: Rapport général, vol. XI, pl. XXI, Cnum - Conservatoire numérique des Arts et Métiers - https://cnum.cnam.fr, [CNAM-XI-21](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.11/0107), Non-commercial.

### Francis Jourdain, pottery on the shelves

| Photograph | 1 · best |
| --- | --- |
| ![Francis Jourdain, pottery on the shelves, photograph](pictures/jourdain/photo.jpg) | ![Francis Jourdain, pottery on the shelves, version 1](pictures/jourdain/1.jpg) |

- **1, 2026-12-22.** Each piece turned from its own outline, read off the plate laid flat, then moved along its line of sight to its depth. Shape 0.55, detail 0.24, crisp 0.84. Nearly every piece of the plate can be found, in its place and with its own outline. Black pots look greyer than in the plate.

Photograph: Rapport général, Rue et jardin, XI, pl. XXXI, Cnam, [CNAM-Jourdain](https://cnum.cnam.fr/pgi/fpage.php?4XAE94.11/127/100/314/67/289#ill-32), Non-commercial.

<!-- /pieces -->

The low `detail` number has a known cause. The photograph is mostly a reflection of the street, which the scene does not repeat.

## What Simon said

- 22 December 2026, on version 1 of this window: “the stuff inside is more detailed and artfully yet chaotically arranged, we need to preserve that. not a childlike facsimile!”
- 22 December 2026: “we need to take the same treatment for paintings and statues as we do for fashion pieces and shoes etc. it needs to be the real thing, not a facsimile”.
- 22 December 2026: “WEIL needs a strong detail pass, carvings are not right”.

- 22 December 2026, on version 2: “it looks quite a bit better actually”. “Still not quite there in terms of the positioning, but I think you're doing a much better job.” “Something is wrong about the lettering. I think it's because I'm not getting shadows. The material looks a bit too 3D and fake.” It “doesn't look fake in the photo”.

## Tried and dropped

| Tried                                                    | Why it was dropped                                             |
| -------------------------------------------------------- | -------------------------------------------------------------- |
| A photograph of the display stretched across the opening | The whole display moved as one sheet, and hats looked enormous |
| Tidy invented goods on a stage                           | Clean and evenly spaced, so it reads as a toy shop             |
| The averaged motif as the cloth's texture                | Soft. Redraw it as sharp shapes instead                        |
| Relief read from the brightness of a coarse print        | Lumpy animals. Trace each part instead                         |
| Pushing fur shells inwards                               | They turned grey, because their normals faced the skin         |
| Shoes carved from a distance field                       | Saw-toothed soles and holes. Use `tools/storefront/shoes.mjs`  |
| Two closed rooms for the two windows                     | Contradicted by the second photograph                          |

## Next

- Simultané: brighter light at the front of the window, and a paler reflection of the sky.
- Weil: the ragged white strips high in both windows. They may be hanging tails or reflections.
- Fers émaillés: the word on the largest canister and the flowers on one small pot are too coarse to read.
- Then one window with mannequins as a test piece here.
