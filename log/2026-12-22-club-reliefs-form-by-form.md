# The club's reliefs, built form by form

22 December 2026 · Statues and paintings · branch claude/project-thread-0x0cpd

The third way to cut Silvestre's reliefs over the doors of the Club des architectes. The first two read depth from the photograph and looked smeared, then stamped. Now each leaf, cloud and limb is traced by eye on the straightened plate and laid over the one before.

Scores from different sittings can't be compared closely. Six fresh critics, 0 flawless to 4 broken. The approved mother and child got 1 to 2 from the same critics.

| Panel                       | First cut | Second | Now                                  | Beside it, mother and child |
| --------------------------- | --------- | ------ | ------------------------------------ | --------------------------- |
| Storm                       | 4         | 4      | 1.5, ranked above her                | 1.5                         |
| Flowers                     | 3.5       | 3.5    | 2, "close" to her, ranked just below | 2                           |
| Reclining figure with lions | 2.5       | 3      | 2.5                                  | 2                           |

Storm and flowers go in. The figure still rests: the two animals on the left can't be read, and the limbs look inflated.

## Worked

- **One form at a time, lowest first** (`tools/club_shapes.py`). Each has an outline, a height and a swelling, and is rounded only where nothing lies over it. That overlap is what the two earlier ways lacked.
- **Letting an outline slide to the shadow** on the plate, a few pixels, by the best smooth path. Hand tracing gives the form, the plate gives the exact edge. Watershed borders were ragged.
- **Rows for repeated things**: a roll of cloud as one thick and thin line with crescents, a sunflower as pleats round a point. Traced ring by ring they looked like beads.
- **Hair and fur by streaks.** A filter in 16 directions finds the light and dark strands on the plate and raises them. Lines cut by darkness alone came out as specks.
- **Flat things stay flat.** Lightning with a swelling looked like thorns.
- Laying our outlines over the plate at five times the size before judging a face. The ear had been 15 pixels too far forward.

## Did not work

- Smoothing with an edge-keeping filter alone. The steep sides kept the pixels of the outline as ribs. They get their own blur now.
- Cutting every dark spot of the plate. Specks are grain. Only long marks are cut now.

## Changed for everybody

- `tools/sculpture/pack.py`: shade is measured against an open wall, so a relief is no longer darker than the wall round it.
- `tools/sculpture/round.mjs`: the lamp of the sheet drew false bands and a straight step on flat panels. They came from its shadow, not from the carving. Panels cast from both sides now, with a small bias. A critic marked one panel down for it.
- `tools/statueCheck.mjs`: the club's panels are drawn as walls.
- The curtains behind the club's side doors meet in the middle and end behind the iron frame.

## Open

- The figure with lions. The plate is soft just where the two animals struggle, so tracing them again needs a sharper photograph. The limbs need flat planes instead of one swelling each.
