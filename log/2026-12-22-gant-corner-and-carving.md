# The Gant corner planted, its carving shaded from two plates

22 December 2026 · Gardens by the bridge · branch claude/project-thread-vrdir4

## Worked

- The small lawn between the avenue and the garden porch is there, with its stepped kerb, one of Lambert's flower boxes, pale-leaved planting and a thin fir in a dark tub (`src/gantCorner.ts`). Outline from the aerial of 24 May 1925, kerb from A47967S, far end from A47096S. It stood empty, with a crated conifer and chairs on bare paving.
- The lamp post behind the shaft in A47967S is the one at the right edge of A47096S. The two sight lines cross at x 47.65, z 140.07, before plot 44. It is the kind before Italy, so `tallLamp` draws it.
- The carved animals take light and shade from A47967S and A47968S, straightened and averaged (`tools/gant/carving_tone.py`). The two agree at 0.85 to 0.90. The cuts are 1.5 cm deep now, not 2.7, so the bodies read as broad planes and not as outlines.
- The letters are thinner and stand 1.4 cm off the wall. The roof globes are 32 cm, not 40: 40 px in the plate against our 51.
- Wall tiles: rounded hollows, softer swells, more spread in the white, and a summer of weather.
- In the windows the skins lie in narrow ridges with flat leather between, and the sleeves crease.

## Did not work

- Casting each tile up to 3 mm deeper or shallower. The far shapes made with `keepTiers` belong to one size only. At any other size they are silently replaced by `simplify()`, which tears the tile apart.

## Still open

- The depth of the carving, the kind of the low plants and the back of the fir are inferred.
- The conifers and clipped shrubs along the avenue are still leafier than in the plate. The trees owner has them.
- The figures' faces come from one model, and the sides away from the camera are guesses.
