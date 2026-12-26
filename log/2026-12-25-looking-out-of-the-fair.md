# Looking out of the fair, all along its edge

One picture every 110 m of the outline, at eye level and straight out, 41 in all. Thirteen of them face
a fence or a wall. The houses of the rue Fabert, the Invalides, the Concorde and the river hold up.

## Worked

- The lawns of the Champs-Élysées north of the two palaces were one flat green under the chestnuts, 12 m
  from a visitor. They now have the same blades as the palace gardens (`groves` in
  `src/plants/meadow.ts`) and gravel with stones and fallen leaves beside them. In the shade the turf is
  worn through in patches, as in the palace gardens (A47191S). No photograph shows these lawns up close,
  so the wear is inferred.
- The courts behind the houses of the rue Fabert were flat colour. They have the stones of the paths.
- The reeded walls of the Sèvres halls shimmered in arcs from some 15 m. The contact shade caused them
  (`src/renderer/contact.ts`): on a fillet as wide as a pixel the face it reads off two neighbours tilts,
  and its sixteen turns of samples fall into step with the reeds. It now reads the face over seven
  pixels where they lie on one line, and leaves out what stands out less than a pixel and a half, at
  most 2 cm. The Petit Palais, 60 m off, is the same to within a few pixels.
- The mirror in the ring of Moser's garden was streaked and dotted with orange. The point that it is
  looked round from lay 70 cm from a clump of leaves in the water. A sheet of water can name a better one
  (`seat` in `addWater`), and the ring names the widest gap between its clumps.

## Did not work

- Leading the reeds over to their mean light in the shader of the wall. It took the strips away from
  25 m on and left the arcs.
- The same threshold for the wide samples of the contact shade: corners and columns of the Petit
  Palais lost depth.
- Stripes on the pale fence in small test pictures are no fault of the fair. A window under 600,000 dots
  gets a shadow map of 1024 instead of 4096 (`src/app/world.ts`). Take test pictures at 1280 by 720 or
  more. A softer edge in the shadow shader changed nothing at that size and made the rail's shadow patchy.

## Open

- The four soldiers of the Pont de l'Alma (`src/places/city/landmarks.ts`) are lumps. The nearest stands
  some 13 m from the left end of the fair. They survive, one of them still at the bridge, so a carved
  figure can follow the real ones.
- In the old way of drawing, the paving north of the Grand Palais shows the gravel below it when one looks
  down there. The new way doesn't.
