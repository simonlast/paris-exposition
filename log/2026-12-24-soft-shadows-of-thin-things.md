# Soft shadows of thin things

24 December 2026 · renderer

A post casts a shadow whose edge is ragged close by, and cut off short where it should be soft, at the lantern.

## Found

- The width of the blur is asked at three points 7 cm around a dot (`far` in `sunShadow`, `src/renderer/shadow.ts`). Beside
  a thin post they miss it, so the shadow is soft from within and hard from without. Close by, stairs of the map show, 2.3 cm
  a step.

- The light patch across the shadow of the lamp post at (10, 316), and its ragged lanterns and broken arms, had another cause.
  Every dense painted shape in the south cast its shadow through a copy made on a grid of 10 cm (`shapes[2]` in
  `src/renderer/tiers.ts`), whose faces are torn or turned round where the post steps in. A sun map draws only the backs of
  faces, so light fell through. Drawn from the sun, the third copy of that post shows the very hole of the picture.

## Worked

- The sun gets the whole shape. The renderer takes as much of it as the map can show, so no copy is needed.
  Tools that trace light still read the copy (`userData.masses`), as light thrown back needs only the masses.

- The width is now asked in rings, four points at each of the three distances, each ring as wide as the blur it stands for.
  A lantern's shadow is soft all round and its post runs straight (`sunRing`). Held against the old one on a post, a
  railing, columns under a cornice and a ball. Leaves keep the three points, as they cover most of a picture.

- **Straight edges under ledges.** The map holds a long edge as a stair, 2.3 cm high, and beside a ledge each step runs on for a
  dozen dots: a saw of slanted teeth along whole houses. A blur of a few dots only softens it. `stairLine` follows the
  step on which a dot lies to both its ends, 16 dots each way, and draws the line that the stair stands for. It costs about 25
  looks at the map, only along crisp edges. The strip of light between a ledge and the shadow right under it is gone too.
- Where that is not certain (a face the sun only grazes, a bar as thin as the map can tell) all stays as it was.
- `check:webgpu` now draws the real shadows of the sun on a post and a wall, in both ways. Until now none of its pictures had
  the fair's own shadow in it, so it passed while the Mac refused the ground's shaders.

## Did not work

- One go of 48 samples in which each counts only what stands far enough to blur that wide, as the outermost that meets
  anything tells the width. A post alone came out as a true sun draws it. But where a column, a cornice and a wall cast one
  shadow together, their distances mix and bars of light show in plain shade. The width has to be found first, and all
  samples then taken within it.

## Open

- What stands just about 7 m off lies between two widths, which shows as a faint line inside the rim.

### Leaves are no ledges (11:35 UTC)

- The straight edges of this morning followed every short edge of the map, also round the shadow of a leaf.
  On a wall under trees the flecks of sun got stepped outlines and dark cracks, like a jigsaw. An edge is now
  followed only where its step runs on for several dots, and less surely the shorter it is. A step whose two
  ends turn the same way counts half, as on anything round. All else keeps the soft light of the map.
  Ledges and posts are as straight as before.
- **Why the check missed it:** the scene "the sun on a wall" never told the finish where the sun stands, so
  every face counted as turned away and the new code did not run there at all. It has the sun's place now, and
  leaves beside the wall. A scene for a new piece of shader must be looked at with that piece taken out as well.

### Flecks of sun that end in steps (12:00 UTC)

- On a wall under trees, dim flecks of sun had stepped outlines and thin cracks. In shade 16 of 48 samples are
  taken first, and if none of them met the sun the rest were left out. A gap between leaves as small as one
  dot of the map falls through between those 16, so its fleck ended along the dots. Now two in three have to agree,
  unless the rings that look for what casts the shade met no sun either. Against all 48: 11,949 of 504,000 dots of the test
  picture were off by four or more, now 780.
- Did not work: letting the full count in only as fast as the first 16 brighten. No steps, but mottled shade.
- It costs up to three times the samples in dappled shade, and nothing in full sun or plain shade. To be timed.
