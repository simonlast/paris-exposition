# Real blades on every lawn, worn stone underfoot, and ground that runs on

22 December 2026 · Ground

## Worked
- Grass is blades in tufts that lean together, out to 23 m, with fewer and broader blades past 4 m. Mown lawns (`blades`, `lawn`) follow A47096S. Long grass that spills over its edge (`roughGrass`) follows A45691 at Sweden. `turfed` covers any outline.
- Simon, 22 December: grass everywhere must look 3D. Blades alone still read as a carpet from eye level. What fixed it is uneven tufts: one small height pattern (`tussocks`) lifts, tilts and shades the blades and darkens the hollows, and also shades the turf beyond the blades. They now reach 34 m.
- `fringe` runs longer blades along any outline, right up to the stone. `turfed` calls it.
- Tiles must tilt with the slope. Flat tiles sank into it and left dark bands across A45593S.
- `flagstone` and `moulding` (src/ground/masonry.ts) make each stone a separate piece with worn edges, chips, cracks and dry stains, using the granite scan. The Lambert walk, its kerb, the Clichy threshold and the basin at Sweden use them.
- Measured through the A47096S and A46194S cameras: lawn coping 45 cm, hollow and plinth, then an 86 cm walk behind the street kerb. Street kerbs beside the gardens are at x 9.26 and -9.96. The two photographs agree.
- The aerial of 24 May 1925 shows one even surface from the bridge to the pavilions. A band of setts at each bridgehead, a setts gutter along every kerb and gravel margins were our inventions and are gone. Smooth ground now fades into grit over two metres.
- A45593S (June) has a row of chairs on the Lambert walk and A47096S (September) does not. We follow September, because the clear walk shows its slabs.

## Did not work
- Working out the tuft pattern in the shader for every blade cost 5 ms in the Lambert garden. Read from a texture it costs 0.7 ms.
- The soil of the Lambert lawn rose over its own coping where the kerb steps back, and hid it as a bare strip.
- Value noise for stone looked soft and rippled close up. The scan does not.
- Cracks drawn along the raw wear map looked like scribble. Blur the map first.

## Open
- The café-front lawn before La Maîtrise lacks the stone edge in A45572S.
- Lawn outlines from the aerial are next.
