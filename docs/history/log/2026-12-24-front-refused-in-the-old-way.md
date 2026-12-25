# The gilded front was refused in the old way of drawing

24 December 2026

With `?core=old`, and so in browsers without WebGPU, the front of the Galerie des boutiques was missing in release 44: `'color' : redefinition`.

## Worked

- **Cause.** The old way lays finishes that differ in a few lines into one shader (`src/marquetry/blend.ts`). The front got code of its own for its tone from afar, and with that came close enough to the finish of the city's monuments (`src/backdrop/mass.ts`) to share one with it. That finish declares `color` itself. A shared shader always has it from three.js too, so it was there twice.
- **Mend.** Where numbers come from three.js, the shared shader no longer declares `color` (`finishFrom` in `src/marquetry/joined.ts`). The new way reads tones from its sheets, where nobody declares them, so none of its shaders changed.
- **Seen.** The front with two monuments and the air of the fair, joined the old way: before, the same message in WebGL and in WebGPU with the old way; after, none in both. In WebGL, joined and drawn one by one give the same picture from 5, 40 and 90 m. The whole fair was not opened for this.
- **Lesson.** `npm run check:walkup` draws the new way only. A finish that changes its code can land in another shared shader, so join it once the old way too, as long as that is there.
