# Scanned stone on the pavilions built from `Form`

22 December 2026 · Materials, Cours-la-Reine, Cours Albert Ier, outer pavilions

> we need to find a way to level up our textures for ultra realism
>
> Simon

## Worked

- The plaster, stone, stucco and roughcast of `src/cours/materials.ts` now show the same scans as the esplanade: grain with relief, stains, rain threads and a splashed foot. One function, `stoneSkin`, serves them and the painted forms.
- Shine is uneven. Pores and stains are duller, rubbed grains and float waves a little smoother.
- Box edges are round. The bevel had a flat normal of its own. Its normal now turns from one face to the next, which costs no triangle, and lets the shader find the edge to wear and chip it.

- A blind judge found the new walls closer to real in 17 of 22 pictures of Spain (A45634S), Alsace (A45702S) and Algeria (A48006S), and called the other five ties.
- After the verdict: grain now changes from pitted to smooth between patches, and the muddy foot is weaker. It stops at the street, so boats, quays and basins stay clean.

## Did not work

- Rain threads as straight lines read as cracks on a bare wall. They now wander, vary in width, and come only where a wall is wet.

- A shader part added in front of a three.js shader without a line break at its end makes every `Form` building vanish, with only an error in the console. Print the page's console when a building is missing.

## Inferred

- Where each stain, rain thread and chip lies. The plates show that they were there, not every place.

## Open

- The judge still sees one tone from piece to piece on columns and newels, and few chips.
