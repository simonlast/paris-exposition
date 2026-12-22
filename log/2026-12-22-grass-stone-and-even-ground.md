# Real blades on every lawn, worn stone underfoot, and ground that runs on

22 December 2026 · Ground

## Worked
- Mown lawns (`blades`, `sward`) follow A47096S. Long grass that spills over its edge (`roughGrass`) follows A45691 at Sweden. `turfed` covers any outline, and `grassPlot` lays the ground and the blades together.
- Simon, 22 December: grass everywhere must look 3D, without regular patches, flat turf showing through, or flicker on the way in. Three causes, three fixes:
  - Regular patches came from a shade given to each 57 cm tile. It is gone. Tufts and colour now come from one small picture (`tussocks`) read at four sizes, 8 to 211 m.
  - Flicker came from whole plots swapping blades at 4, 9 and 23 m. Every blade now has a rank. With distance the blades sink one by one while the rest widen, and the sparser tiles hold the first ranks of the same blades, so a swap changes nothing. The last sink into the turf between 22 and 40 m.
  - Flat turf showed because it was smooth, and lighter than the blades in shade. It now has short shoots of its own (`shoots`), sees less sky than the blades, and takes their average colour far away.
- `src/meadow.ts` carries blades along with the visitor in the gardens of the two palaces. The city's ground picture says where grass grows, and the tufts give it a ragged edge.
- The old flat `lawn` finish of the Cours-la-Reine is gone. Sweden, Czechoslovakia, L'Esprit Nouveau and the Halte-relais use the shared grass.
- Two blind critics, shown pictures only: most garden views went from 3 or 4 to 5 or 6 out of 10, and neither found a repeating pattern. The second still gave the shaded lawns 1 or 2. Those were reworked afterwards and have not been judged again.
- `npm run test:flicker` now walks towards a lawn. Between 9.5 and 9 m the change from frame to frame rose by 10% before and 1.5% now.
- `fringe` runs longer blades along any outline, right up to the stone. `turfed` calls it.
- Tiles must tilt with the slope. Flat tiles sank into it and left dark bands across A45593S.
- `flagstone` and `moulding` (src/ground/masonry.ts) make each stone a separate piece with worn edges, chips, cracks and dry stains, using the granite scan. The Lambert walk, its kerb, the Clichy threshold and the basin at Sweden use them.
- Measured through the A47096S and A46194S cameras: lawn coping 45 cm, hollow and plinth, then an 86 cm walk behind the street kerb. Street kerbs beside the gardens are at x 9.26 and -9.96. The two photographs agree.
- The aerial of 24 May 1925 shows one even surface from the bridge to the pavilions. A band of setts at each bridgehead, a setts gutter along every kerb and gravel margins were our inventions and are gone. Smooth ground now fades into grit over two metres.
- A45593S (June) has a row of chairs on the Lambert walk and A47096S (September) does not. We follow September, because the clear walk shows its slabs.

## Did not work
- Forty per cent more blades at every distance cost 4 ms on the south esplanade. The extra ones now stand only within 4 m.
- Working out the tuft pattern in the shader for every blade cost 5 ms in the Lambert garden. Read from a texture it costs 0.7 ms.
- The soil of the Lambert lawn rose over its own coping where the kerb steps back, and hid it as a bare strip.
- Value noise for stone looked soft and rippled close up. The scan does not.
- Cracks drawn along the raw wear map looked like scribble. Blur the map first.

## Open
- Within 6 m thin blades still sparkle a little as you walk.
- The forecourt lawn at the Porte d'Honneur ends in a bare straight edge.
- The café-front lawn before La Maîtrise lacks the stone edge in A45572S.
- Lawn outlines from the aerial are next.
