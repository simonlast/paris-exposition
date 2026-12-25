# Mannequins with a carved face

23 December 2026 · Bridge shops and the Ganterie

> the faces on the mannequins in the shops look very scary and dystopian. we need nicer mannequins
>
> Simon, 23 December 2026

Twenty figures shared one coarse head: soft solids with staring eyes painted on.

## Worked

- **Four faces after figures of 1925** (added last, it replaces the marble's face and its painted lid below). Thérèse Bonney photographed Siégel's figures about 1925 ([sources](../../../tools/storefront/heads/README.md)). They were openly made things: one even matt tone, simplified planes, small dark eyes, no blush. `face_shape.py` shapes four of them on the scanned skull.
- **A really carved head.** Ears and skull, and at first the face, come from the Smithsonian's open scan of Hiram Powers's Greek Slave ([how it is made](../../../tools/storefront/heads/README.md)). Bun, bands and curls are taken off, the neck is straight. Three ways to wear the hair: waved, slick as on Siégel's figure, and a low knot.
- **A lowered gaze.** Marble eyes have no pupils. The painted lid comes down over the upper half of the carved eye, and the iris shows below it.
- **Thin paint** (`face.py`): cheeks, lips, a shadow on the lid, a thin brow. The carving does the rest.
- **Hats** press the hair flat (`hat: true`), and hats keep their own shape.
- **Head, neck and bust are one surface** (`bust` in `mannequin.mjs`). A first critic called 7 of 14 heads unsettling, most of all because a line under the chin made the head look set on. From the throat down the carved skin now settles onto the neck of the bust, with its normals.
- **Hair as a hairdresser set it.** The bands of the marble always read as a bathing cap. `head_scan.py` now carves a side parting from brow to crown. How far a point lies from it, and by which strand it is combed, is known everywhere, so crests of finger waves run round the head, 3 cm apart, and the strands swing over them. The head file keeps that comb for each point, and the print (`strands` in `face.py`) follows it. The hair has a shine like lacquer. The brow side sweeps low, after Siégel's plate.
- **Rounder and longer faces** (`build`), and each firm its own hair colour, so that the row does not show one girl twenty times.
- **Arms, neck and body in one skin** at Lina Mouton: `bust` takes the whole `body()`. Her mauve and grey dresses are cut flat and fall over it (`worn.mjs`, [real cloth](2026-12-23-real-cloth.md)). Bands and flounces follow the threads of the skirt.

- **Siégel's dark boards show again.** The middle wall of the row ran 40 cm in front of them, so she stood before pale plaster. `core` in `boutiques.ts` can now keep only the river part of that wall (`keep`) behind a deep closed room; Becker's room had the same fault.

- **Lips on the warm side of red.** Behind glass that mirrors the sky a cool dark red turns purple, and the whole face looks dead.
- **MAX's collar in hair, not as a roll.** Smooth white sausages round a neck read as a bone or a bandage. `hide` gives it the fur that already lay on the floor.
- **An arm that comes out of a garment** needs that garment to fall over it: Becker's robe now passes over her elbow. Before, a forearm floated in front of it.

- **Stuff that is not skin.** Siégel's bodice in the silk finish shone like the arm beside it. As woven crêpe it reads as a dress. A sleeve set on a dress starts under the bodice, or a slit shows. The bride's net has threads half as wide.

## Did not work

- A marble's face, however well painted: five critics never found it lovely. It is a living woman with blank eyes, not a shop figure.
- Lashes at the crease of the lid: she squinted. Lids painted fully closed: through the glass two critics read them as blank or as a death mask.
- Light and dark waves in the print of the hair: it looked like wood. Fine strands that follow the comb work, broad ones still look like wood.
- Filling in the marble's bun with an ellipsoid. It is now closed over from its rim, with the strands beside it carried on.

## Open

- Four fresh critics, one question each: lovely or unsettling? The last gave 2 lovely, 8 neutral and 4 unsettling out of 14. With the new hair, a fifth critic gave 0 lovely, 10 neutral and 6 unsettling out of 16, four of the six behind mirroring glass. It named the hard edge of the hair, eyes without a light in them and one face repeated. Short hairs now run out over the brow, and a light sits in each eye. Still named: faces look grey behind glass that mirrors the sky, and the neck under the leopard hat at MAX ends in a torn edge. A sixth critic, on seven pictures of the new faces through the glass, gave 1 lovely, 2 neutral and 4 unsettling, but blamed arms, collars and reflections, no longer the faces. Those were mended. A seventh gave 3 lovely, 10 neutral and 1 unsettling up close, and 2, 2 and 4 through the glass. It named brows that droop in sadness, the bride's veil through her face and Siégel's knee through her skirt, all mended after it, and reflections that cut a face in two or turn it lilac, which are not.
- Clothes at Reine d'Angleterre and Lina's white dress are still the older, stiffer cloth.
- Shoes.
