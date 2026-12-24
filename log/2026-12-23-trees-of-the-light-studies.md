# Trees of the light studies, and where the planting stopped

## Worked

- The three chestnuts before Provence are traced from A46192S (`tools/plants/provenceTrees.mjs`): limbs as pixels and a depth, and every bunch of leaves as a disc in the plate with nothing between the discs. The third stands where its lines of sight in A46192S and A46128S meet, 60 cm from the plan, and its fork follows both plates.
- The shade on the arcade comes from the row of plan VI behind the camera. The sun is 33 degrees up, so those crowns have to close up to 15 m. At 12 to 13 m the light passed over them.
- The chestnut before the Greek house keeps to the rim in A45553 (`tools/plants/greekChestnut.mjs`).
- The elm of the bird garden has seven small leaves on a hanging twig instead of single large ones.
- Trunks go into the ground almost straight in A46128S, A46192S and A73815X, so their feet flare less.

- The garden of the birds (A45409S). The elm at the left is thinned twig by twig until each part of
  the picture is as closed as in the photograph (`cover` in `tools/plants/hangingElm.mjs`).
- The avenue behind it has a new form, a chestnut built of tufts (`tufted`, form 20). Tall narrow tufts
  read as conifers, so they are now about as wide as they are high. Its
  heights follow the skyline of the photograph.
- Leaves of that form spread flatter (`droop` in `src/treeCrown.ts`). Every other chestnut leaf hangs
  like a half-closed umbrella, and from the side that hid the level tiers of a tuft.
- Drawing only these trees through the camera of the photograph, each leaf as dark as the sky it
  sees, takes 30 seconds and shows whether the shape is right before any light is.

## Did not work

- Eleven regular leaflets on the elm's twig: it looked like a fern.
- Chestnut leaves at the size of the other traced trees: they filled every gap. They are two thirds of that here.

## Open

Stopped at 00:10 UTC, 24 December: shapes and textures wait until one light for all comparisons is settled.
- The hedge on the roof of the garden of the birds (`villeGarden` in `src/outer/ville.ts`) now runs on
  both sides of the corner block, but the wall hides it from the camera. In the photograph it shows
  about 45 cm above the wall, so the boxes need to be about 40 cm higher, still uneven.
- The wall on that roof is drawn too high. The light study has its own patch for it, which should go in first.
- The hedge at the left of A45409S is coarser than in the photograph.
- The last chestnuts were drawn only in A45409S, not from the avenue. Full checks have not run.

Paused on 23 December 2026, when the work was narrowed to the renderer and the light studies.

- Not run on this branch since release 42 was merged: the full tests, `check:own`, the check of trees against buildings, frame time. `lawns.json`, `solids.json` and `treeTrim.json` have to be measured again, because trees moved. The notes of A46192S, A46128S, A45553, A47119S and A45489 are not reread.
- Not looked at in any picture: less green in the light that passes through leaves, darker bark (.42 for .55), darker stems of the creeper on the Greek house. They are one commit of their own. The first two follow A45403: its brightest leaves have red .97 and blue .71 of green, ours had .91 and .51.
- The crowns before Monaco are too full and too low in A45403, and hide the limbs that the plate shows.
- The wine tower's western pergola (A45489) still has too many leaves on its piers.
- A45409S: upright tufts on the chestnuts behind, a finer hedge at the left.
- After that: bark from a better scan, the spire before the Japanese house (A45712S), the branch in the lamp (A46149), Sweden's quay trees (A45526).
