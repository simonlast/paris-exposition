# Carving in real depth on Nancy and Roubaix

23 December 2026 · South esplanade

Simon: "make sure all carved reliefs everywhere are actually 3d". On these two pavilions they were photographs on flat boards.

## Worked

- Nancy's ironworkers, traced form by form from A47973. The way is that of the club of architects: outlines that slide to their own shadow, forms laid over each other, fine lines last. It is open where the plate shows daylight.
- Nancy's slabs on the pylons. A46213S and the report's plate LVII, one from the side and one from straight ahead, disagree by 13 cm about the middle of the slab and agree about its rim. So it stands out of the wall. Ours was sunk.
- Letting every leaf grow until it nearly meets its neighbour. Leaves on bare ground look like clip art.
- Roubaix's small stones as shapes in code (`src/south/tulips.ts`), up to 3,000 triangles each, shared by the four gables.
- A new comparison: plate LVII, the whole front of Nancy.
- Roubaix's bricks, counted in A46211S: courses of 6.7 cm instead of 7.3, headers and stretchers by turns instead of one header in five, joints hardly lighter than the brick, and tan, rose and ochre side by side. Beside them the white stones read from the avenue, as in A46200.
- Laying our outline over the plate at eight times the size. It showed that the outlines of the ironworkers had slipped up to 6 plate pixels (4 cm) against the plate's own folds, because the two were straightened in different ways. That, not the tracing, had made the faces blank and broad and the clothes puffy. Check that every layer of a carving lies on the same grid before tuning any of them.
- Planes in cloth from the tone: light falls from above, so a bright patch looks up and a dark one down. Joined into one surface they give flat planes and sharp ridges.

- Nancy's side wing from A46200 (`src/south/nancyWing.ts`): the tall window, the cornice of shells and the drops. The camera of that plate had been 50 px off. Solved again on both pavilions it agrees with the beds of the air photograph to 10 cm, and the old dispute of 1.3 m over Nancy's corner is gone.
- The windows of Roubaix as bent rods (`src/south/roubaixIron.ts`) instead of a photograph on a board. The white reveal of the porch, the notice over the shut door, the tan eaves.
- Two clipped laurels and ten chairs before Roubaix, from A46200.
- The orange band round the foot of the pylon in the Cour des Métiers (A47125S): the mud that splashes up a wall was painted on everything between the street and 30 cm below it, at its full strength. It now stops at the street, so the sides of basins stay clean (`facade.ts`, `scans.ts`).
- The water there mirrors its walls softly and nearly black. The pools of Sèvres mirror the door, the flutes and the hedge of the hall, and the lily trays lie under the water instead of on it.

- Nancy's fountain in `src/south/nancyFountain.ts`: slender pointed uprights in three stages, daylight between the top ones (A47973).
- The hedge by Nancy's rear portal stands at x 32.3, z 396.4 to 415. The air photograph, A47973 and A45594S agree.
- Plaster that does not shine: `tooth` in `src/sculptureSites.ts` gives a carving a coarse dry grain and no highlight, and creases in the men's clothes are rounded in `tools/nancy_frieze.py`. Folds as steep as the plate's shadows had turned to foil in low sun.
- The lily garden: fuller front roses and finer veins in the low wall (A45492).

- White walls. Every white of the esplanade was a cream picked by eye, and in the afternoon sun they all came out one beige. A45494, A46215S, A47957S and seven more show plain white. Measure a wall against the ground beside it in the same plate, never against another plate: their casts differ by half.
- Nancy's gallery windows as dark glass that mirrors the trees (`glazed window` in `kit.ts`), instead of a blurred piece of A46213S.
- The great urns of Sèvres are closed below. The sky showed through between foot and block.
- Slabs after the judging: half the height of the fine work in the garland, shallower discs, a fine line round the plain face. In A46213S the whole slab is hardly darker in its hollows than the wall.
- Cour des Métiers: the lace on the piers is 11 mm deep instead of 21, and the paving and ceiling have one white (A46179S).
- What still gives the esplanade away, ranked: `critique/finds/esplanade-realism.md` in the project's files.

## Did not work

- Gaps between two men cut down to the ground: they turned into pebbles. A groove of 2 cm reads as stone.
- Growing the leaves until no ground was left: they turned into crazy paving. 3 cm is enough.
- Round drilled holes for the dark spots of the slabs, and leaves cut a finger deep: too bold beside the photograph. Now sloping hollows and cuts of half the depth.
- Heights straight from the light and shade of A46213S: the grain is as strong as the carving.

## Inferred

- The whites of the esplanade, about 270 paints, are 45 % as warm as they were. On ten plates white walls are no warmer than the ground beside them; ours were. Read off with the sun and shade mixed, so the last tenth is a guess.
- Backs, far sides and what flowers and a tree hide. See `research/sculpture.md`.

## Open

- A blind judge prefers the new carvings to the old (2.5 against 3 for the frieze, 2.5 against 4 for the slabs), with these to mend: blank faces and a waxy look of the clothes in full sun.
- The discs round the drum of Nancy are blank.
- In A47973: the pictures behind the columns.

## Sèvres, the wall behind the pool

A47088S enlarged shows no flutes beside the doors. They are narrow tiles with raised pale joints, 24 to a field, in three broad swells; A47066 has the same count. The corners carry the same tile up to 2.7 m, with two rows of ledges. Tiles and joints are laid beside each other, not on top, so nothing can flicker. The pool now mirrors wall, hedge, post and vase, worked out per pixel as before. The photograph gets its grey day.

The boy of the air is a cast now (`tools/blondat_reliefs.py`), 10 cm deep, traced on A47088S flattened to the wall. The camera's eye stands on the garden's raised floor, so 0.62 m must be added before flattening. Earth was tried the same way and dropped: seen from the side it has a head, two arms and a body without any drawing, and came out as a peg doll. Fire and water are no better on A47066 and A47087S. All four lost the thick ridge round the oval, which is a hairline on every plate.

Two blind judges preferred the new boy on every picture (3.5 against 4.5 for the drawn one). Still wrong: from steeply beside it the raised hand stands straight out of the ground, the feet are missing, the feathers are too neat for the ragged ones on the plate.
