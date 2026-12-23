# Scanned stone on the pavilions built from `Form`

22 December 2026 · Materials, Cours-la-Reine, Cours Albert Ier, outer pavilions

> we need to find a way to level up our textures for ultra realism
>
> Simon

## Worked

- The plaster, stone, stucco and roughcast of `src/cours/materials.ts` now show the same scans as the esplanade: grain with relief, stains, rain threads and a splashed foot. One function, `stoneSkin`, serves them and the painted forms.
- Shine is uneven. Pores and stains are duller, rubbed grains and float waves a little smoother.
- Box edges are round. The bevel had a flat normal of its own. Its normal now turns from one face to the next, which costs no triangle, and lets the shader find the edge to wear and chip it.

## Did not work

- A shader part added in front of a three.js shader without a line break at its end makes every `Form` building vanish, with only an error in the console. Print the page's console when a building is missing.

## Inferred

- Where each stain, rain thread and chip lies. The plates show that they were there, not every place.
