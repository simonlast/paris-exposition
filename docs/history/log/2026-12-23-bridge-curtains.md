# Closed curtains in the bridge shops nobody photographed

23 December 2026 · Bridge shops

## Worked

- Heavy plain curtains just behind the glass of every shop whose inside no photograph shows, on the avenue and on the river. 27 fronts of the rows, the ends of the blocks and Redfern. They replace the plain rooms and the display cases with museum pieces, which looked big, empty and see-through.
- Folds that are gathered evenly on the rod and then open, close and lean on their way down. A fold is wider than a sine wave, or the cloth looks like corrugated iron.
- The outer edge of each curtain turns forward to the metal frame, and no fold doubles back. A sharp or hidden spine showed as a thin white line, and a straight edge left a dark gap.
- One quiet colour per shop, five patterns of folds, and a meeting line that is never quite in the middle.
- Light from the street only. The depth between two folds is in the vertex colours.

## Hung again as real cloth

The critic of the bridge saw "the same stiff curtain in every closed shop" (`bridge-realism.md`, 23 December).

- `tools/storefront/curtains.mjs` hangs eight curtains with the cloth solver, about 100 seconds each. Each starts half open on its rod and is drawn shut, as by hand. That alone makes the folds uneven: they join and part on their way down.
- Wool, cretonne, velvet and cotton. Some clear the sill, some lie on it, and two fall 5 to 7 cm short of closed.
- `thin.mjs` keeps 5,200 faces for each, 20 per cent more than the old drawn ones. The normals and the shade come from the fine cloth. All eight take 0.5 MB in `src/curtains.bin`.
- Each colour has its own pair, and a right-hand one is the mirror image. No two neighbours hang alike (a test checks it).
- Such a curtain grows by about 10 cm under its own weight in the solver. `foot` in `leaves` allows for it.

## Did not work

- Folds drawn by a formula, however uneven. They stay parallel from rod to hem, and real ones do not.
- Rooms with one real piece each. True to the time, but a visitor saw an empty room.

## Open

- The curtains are inferred. On the river Devambez and Paul-René keep the cloths that the postcard shows.
- D.I.M. (39) keeps its open room, because Rol 753 looks through it to the river.
