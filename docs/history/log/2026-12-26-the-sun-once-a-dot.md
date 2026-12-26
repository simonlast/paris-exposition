# The sun is worked out once for each dot

At Moser's garden a dot gets its finish about three times: four samples, triangles of a dot and a half, and
blocks of two by two. The sun is the longest part of most finishes, so it was worked out three times too.

Behind `?sun=NAME` (the sun's own view, see `docs/light.md`) there is now one pass between "what shows" and
the finishes (`src/light/sunPass.ts`). It reads the names of the triangles and the depth, makes the plane of
each dot from its neighbours, does the sums of `sunSeen`, and writes one number: 8 bits of sun, 8 of the way
the face looks, 16 of its distance. A finish takes the answer of its own dot, or of the three others in its
block, if distance and direction fit. If none does it asks the shadow maps as before, so nothing is guessed.

- Any renderer user can look at what shows before the finishes: `joined.watch(({ encoder, names, depth, … }))`.
- Tested in WebGPU in software with a lamp post, leaves, bars, a wall with ledges and a knot of 32,000
  triangles, at 960 x 600, from close, standing and 15 m off: the picture is within 24 of 255 of the slow way
  on 99.96 % of the dots or more. 0.1 to 0.6 % of the dots found no answer.
- Distance alone was not enough: at an edge both faces are equally far off, one lit and one in its own shade,
  and the edge became a dashed line.
- What shows is found out ahead of the rest of a picture, in a hand-over of its own. The answers of the last
  picture have to be emptied before that, or the new ones are.
- WebGPU had no RG32I pictures in `src/marquetry/gl.ts`, so `?sun=NAME` could not run there at all.
- At first a finish could also do the sums itself, which takes two pictures more. On the fair some finishes
  then read 17 and 18 pictures, where many cards allow 16, and Moser's garden came out black. A small scene
  doesn't show that. Now a finish reads one picture more, the answers.
- Leaves close by take it too, for the side that the sun sees. What is finished at its corners (beds from some
  way off) still asks the maps.
- Not timed on a card yet. GitHub's own Macs can't: they give no times of single passes, and the fair is too
  large for their memory (`tools/proof/parts.mjs`, tried on the live site).
