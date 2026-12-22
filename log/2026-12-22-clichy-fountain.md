# Small marble fountain by Place Clichy

A45568S shows a small white fountain on the lawn beside the woman with the sword: a girl with raised arms, carved in one with a slab, under a rolled scroll of flowers, on a disc over a round basin. The scene had a shrunken copy of the figure before La Maîtrise there. It is now a cast of its own, `clichy-marble`.

## Worked

- The plate cleaned lightly, cut out, and shaped at 1024. The scroll, the flowers, the bowed face and the slab came out at once and needed no drawing.
- `tools/sculpture/plate/fountain.py` mends what was wrong, in one distance field: upper arms that lead to the raised forearms, shoulders back off the pilasters, closed slits in the scroll and hair, ribbed hair over the ears as in the plate, a square slab with its basin.
- Her size cannot be read from one plate alone: small and near looks the same as large and far. The lawn's height settles it. She is 1.13 m high at x 37.53, z 173.0, facing 95 degrees, and her corners fall within two pixels of the plate. The depth is 0.83 of what the model gave.

- A first critic gave 3 of 4: a girl on one leg, a messy niche, warped pier feet, one even tone, and flowers in which no leaf can be read. The first four are mended here. Her second leg is read level by level from a few radii.

## Did not work

- Building a leg from a chain of round limbs leaves a ring at every link.
- `solid2.py` with coarse cells (0.0018 or more) lost the figure, and without a floor plate the base leaked away.

## Inferred

- Her left side and the front of the scroll seen square on. The plate shows only her right side.
- Her second leg. The plate shows one, and she stands on a disc wide enough for two feet.

## Open

- Who made it.
- The flowers and leaves on the scroll are still soft, and her hands have no fingers.
