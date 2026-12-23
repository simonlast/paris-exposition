# The amusement park's hill, the railway cutting and two houses by the quay

23 December 2026 · Outline

## Worked
- Laying the solved cameras of A48037S and A73796X over the coaster showed its second hill 1.0 to 1.6 m too high. Both photographs now agree with it.
- The plaster hill has deep niches, cracks, seams and sheets. The rubble bank is broken stone, not round pebbles. The stairs' platform has its slatted screen.
- Plot 59 was an invented gallery. The slanted air photograph shows the railway's own cutting there, with low platform roofs. It is built as that.
- Plots 85 and 85b were plain halls. They are Bernheim-Jeune, from two photographs of the front, and the Maison des Artistes, from the plan and the air.
- No pavilion is an invented plain hall any more. The stand-in roofs and their test are gone, and `plainRoofs.ts` keeps only the flat roofs of the shopping galleries.

## Did not work
- The report names the two houses the wrong way round. The sign in the photograph settles it.
- The public copy of A-144_0025 is a crop. Full pixels are divided by 1.79 and moved by (84, 86), or every height reads 8 m off.
- A piece of shader without a newline at its end glued itself to a `#define`. The material failed silently and every plant, hedge and blade of grass vanished from the pictures. `tools/locate.mjs` now prints the errors of the page.

- Cutting the railway out of the city's ground alone. The left bank is also one slab ten metres thick (`src/landscape.ts`), which filled the cutting to the brim. It now leaves room for the line.

## Open
- The kiosk and the shed at the west end of the park.
- No photograph of the Maison des Artistes from the ground is known.
