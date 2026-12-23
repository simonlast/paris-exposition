# Mannequins with a carved face

23 December 2026 · Bridge shops and the Ganterie

> the faces on the mannequins in the shops look very scary and dystopian. we need nicer mannequins
>
> Simon, 23 December 2026

Twenty figures shared one coarse head: soft solids with staring eyes painted on.

## Worked

- **A really carved head.** Face, ears and waves come from the Smithsonian's open scan of Hiram Powers's Greek Slave ([how it is made](../tools/storefront/heads/README.md)). Bun, bands and curls are taken off, the neck is straight. Three ways to wear the hair: waved, slick as on Siégel's figure, and a low knot.
- **Lowered lids.** Marble eyes have no pupils. Painted open they stare. A line of lashes on the lower rim closes them, as on Siégel's figure in the plate.
- **Thin paint** (`face.py`): cheeks, lips, a shadow on the lid, a thin brow. The carving does the rest.
- **Hats** press the hair flat (`hat: true`), and hats keep their own shape.
- **Head, neck and bust are one surface** (`bust` in `mannequin.mjs`). A first critic called 7 of 14 heads unsettling, most of all because a line under the chin made the head look set on. From the throat down the carved skin now settles onto the neck of the bust, with its normals.
- **A soft shade along the hairline** takes away the look of a bathing cap.

## Did not work

- Lashes at the crease of the lid: she squinted.
- Light and dark waves in the print of the hair: it looked like wood. The carving already has the waves.
- Filling in the marble's bun with an ellipsoid. It is now closed over from its rim, with the strands beside it carried on.

## Open

- Clothes are stiff. Another thread works out one way to drape them for all shops.
- Shoes.
