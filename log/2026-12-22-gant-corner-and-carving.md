# The Gant corner planted, its carving shaded from two plates

22 December 2026 · Gardens by the bridge · branch claude/project-thread-vrdir4

## Worked

- The bed by the garden porch (`cornerBed` in `src/lambert.ts`) has more flower heads down the sides of its box, more pale leaves, and a thin fir in a dark tub before the porch, all from A47967S. The crated conifer and chairs that stood in the way moved along the avenue.
- The porch is as deep as one whole tile, 86.5 cm, behind a thin lip, and tiles line its cheeks. In A47967S the leaves run right up to the lip. Ours stopped at a broad smooth reveal.
- Lambert's shafts carry a slimmer, smooth bud and thinner blue lines. The faces of `bar()` in `src/life/seating.ts` were wound inward, so ropes and chair rails were lit from the wrong side. They face out now.
- The lamp post behind the shaft in A47967S is the one at the right edge of A47096S. The two sight lines cross at x 47.65, z 140.07, before plot 44. It is the kind before Italy, so `tallLamp` draws it.
- The carved animals take light and shade from A47967S and A47968S, straightened and averaged (`tools/gant/carving_tone.py`). The two agree at 0.85 to 0.90. The cuts are 1.5 cm deep now, not 2.7, so the bodies read as broad planes and not as outlines.
- The letters are thinner and stand 1.4 cm off the wall. The roof globes are 32 cm, not 40: 40 px in the plate against our 51.
- Wall tiles: rounded hollows, softer swells, more spread in the white, and a summer of weather.
- In the windows the skins lie in narrow ridges with flat leather between, and the sleeves crease.
- The lawn right of the porch hung up to 36 cm over its kerb with nothing under its rim. Its grass now starts at x 16.8, as in the aerial of 24 May 1925, falls gently towards the porch as in A47096S, and has closed sides.
- Any large plant standing alone was invisible, with only its shadow left, since parts are drawn joined (16.1). `joined.ts` cut a refilled set of one plant into runs placed before it had a position. A test holds it now.

## Did not work

- Casting each tile up to 3 mm deeper or shallower. The far shapes made with `keepTiers` belong to one size only. At any other size they are silently replaced by `simplify()`, which tears the tile apart.

## Still open

- In the aerial that lawn runs on north to z 144.2 and up to the pavilion's wall. Ours ends at z 146 and leaves a walk there.
- The depth of the carving, the kind of the low plants and the back of the fir are inferred.
- The conifers and clipped shrubs along the avenue are still leafier than in the plate. The trees owner has them.
- The figures' faces come from one model, and the sides away from the camera are guesses.
