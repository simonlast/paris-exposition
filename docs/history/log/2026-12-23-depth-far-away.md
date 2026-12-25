# Depth that tells things apart far away

New renderer only (`?gpu&core=new`).

**Seen.** On the Mac mini the windows of the wine towers were black holes from the esplanade, with
white dots under the caps. One tower alone, drawn from 150 m, showed why: the glass of a door and
the wall 3 cm behind it took turns from pixel to pixel.

**Cause.** The eye's nearest plane is at 12 cm, so that walls can be walked up to. Depth then has
steps of about 1 cm at 150 m and 2 cm at 200 m, and the leads of those windows stand 1.2 cm before
their panes. Today's renderer has the same steps and gets away with it more often, because both
sheets are two large triangles. Pieces have corners in other places, so the rounding falls out
otherwise.

## Worked

- Depth that no program reads is kept the other way round: near is 1, far is 0. Fractions are finest
  near 0, which undoes how a camera crowds what is far. Steps at 200 m are now far below 1 mm.
- Turning alone gains nothing, because z has already lost the small part when it is worked out. For a
  usual camera the stage takes depth from w instead (`turning` in `src/marquetry/glsl.ts`). What a
  finish adds to `gl_Position.z` is added up on its own.
- Materials, three.js and the scene know nothing of it. `src/marquetry/gl.ts` turns the comparison,
  the clear value and the offsets, and turns depth back when it is copied for a program to read.
  Shadow maps stay as they were.
- One tower at 150 and 220 m: door, ribbon of lights and leads are whole. In today's renderer the
  ribbon is broken in both views.
- What hides now makes no difference to the picture at all in that test. Before, about 2,500 pixels
  changed, because other pieces came first where two were equally deep.

New scenes in `tests/marquetry/scenes.js`: "far away" and "depth of four samples".
