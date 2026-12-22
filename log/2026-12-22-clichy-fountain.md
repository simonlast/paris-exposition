# The small fountain and the fence of Place Clichy's court

A critic asked for a scrolled head on the carved post of A45590 and for open, lacy rosettes on the fence.

## Worked

- **Reading the post again at full size.** We had a small copy of the nude from La Maîtrise there. A45568S shows a square pillar with a rounded head, a curled horn with leaves in it, a bearded mask and stone water that runs into a round basin. Rays from the two solved cameras meet within 6 cm, which gives its place (37.30, 172.75; set 4 cm back so that its slab clears our kerb) and its height of 1.39 m above the paving.
- **One casting built from distances in a grid**, `tools/sculpture/court_fountain.py`, with the helpers of `arcade_fruit.py`. Drawn from the camera of A45568S after each change and set beside the plate.
- **Rosettes with a thick white bead round every scale** and a flat olive ground. Along the fence the beads hide the ground, so it reads as loops of cord, as in A45590.
- Browner red on the lattice, and a softer grey for the lettering.

## Did not work

- A hood with the face in its shade: it read as a cartoon. The mask has to stand as far out as the brow.
- `pack.py --clean raw` with a shape that is already y up: it turns the shape on its back. Pass the shape itself to `--clean`.
- `setFromCamera` after changing the lens shift by hand: the inverse of the projection must be made again, or every height is wrong by the same angle.

## Inferred

The expression of the mask, the north side of the fountain, and the kind of leaves.
