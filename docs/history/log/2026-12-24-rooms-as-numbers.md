# The light of 48 rooms as numbers instead of code

A Mac that hasn't seen the shaders took 3.2 s longer to prepare them and 1.0 s longer to join
(batch F on the Mac mini), before one can walk. The file of shaders of release 48 lists 256 ways
of drawing with 127 fragment shaders, 39.6 MB as the card gets them. 25.7 MB of that was one
function, `indirectLight` in `src/renderer/bounce.ts`, in 76 of them: every room that keeps light
of its own was written out in full, 338 KB each time.

## Worked

- What tells one room from another is now in lists of numbers, and one piece of code reads them.
  The cuts that find the room at a place are a list too. Only what a single room has (a shape of
  its own, the lantern, a porch) is still code. The tables at the top of the file are as before.
- As GLSL 86 to 26 KB, translated 341 to 60. Translating and making a program of this function
  alone took 1.4 to 2.6 s in software, now 0.3. A further room adds 0.3 KB.
- Proof: old and new text side by side for a million places in and round the rooms, each with a
  way it faces, in WebGL and through the new renderer. Light, reflection, edge, air of the room,
  sky of the lantern, porch and `inRoom` agree to 0.0004, and all choices of a room are the same.
  Drawing the million took 3.0 s instead of 6.9 in the new renderer, in software.
- The size of a probe was written with four decimals. In the narrowest room, the Austrian paper
  room, that shifted the light by half a probe, 8 mm, at one wall. It has seven now, and the old
  text got the same for the comparison.

## Did not work

- The first comparison showed other light in half the rooms. That was this rounding, made large
  by the noise that stood in for the stored light.

**Open:** the Mac mini has not timed it. All stored shaders are made anew.
