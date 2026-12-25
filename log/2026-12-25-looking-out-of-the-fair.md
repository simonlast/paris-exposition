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
- The reeded walls of the Sèvres halls shimmered in arcs from some 20 m: strips of 8.3 cm between fillets
  of 1.5 cm are finer there than a dot of the picture. Close up they stay real shape. From where a strip
  covers fewer than eight dots, `src/renderer/paintedStone.ts` leads its light and slope over to the mean
  light and the face of the wall, which `bond` in `sevresHalls.ts` hands it with each corner.

## Did not work

- Stripes on the pale fence in small test pictures are no fault of the fair. A window under 600,000 dots
  gets a shadow map of 1024 instead of 4096 (`src/app/world.ts`). Take test pictures at 1280 by 720 or
  more. A softer edge in the shadow shader changed nothing at that size and made the rail's shadow patchy.

## Open

- The four soldiers of the Pont de l'Alma (`src/places/city/landmarks.ts`) are lumps. The nearest stands
  some 13 m from the left end of the fair. They survive, one of them still at the bridge, so a carved
  figure can follow the real ones.
- In the old way of drawing, the paving north of the Grand Palais shows the gravel below it when one looks
  down there. The new way doesn't.
